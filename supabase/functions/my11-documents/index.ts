import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const safeName = (s: string) => s.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 100);
const hashKey = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))).map(x => x.toString(16).padStart(2,"0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  try {
    const body = await req.json();
    const { action, teamId } = body;
    if (!teamId || typeof teamId !== "string") return json({ error: "Équipe invalide." }, 400);

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    let coach = false;
    let userId: string | null = null;
    if (token) {
      const { data } = await admin.auth.getUser(token);
      if (data.user) {
        userId = data.user.id;
        const [{ data: membership }, { data: team }] = await Promise.all([
          admin.from("team_members").select("user_id").eq("team_id", teamId).eq("user_id", userId).maybeSingle(),
          admin.from("teams").select("owner_id").eq("id", teamId).maybeSingle(),
        ]);
        coach = !!membership || team?.owner_id === userId;
      }
    }

    const playerId = typeof body.playerId === "string" ? body.playerId : "";
    const lockerKey = typeof body.lockerKey === "string" ? body.lockerKey.trim() : "";
    let playerName = "";
    let sharedOnly = false;
    if (!coach) {
      const { data: teamAccess } = await admin.from("teams").select("player_access_code").eq("id", teamId).maybeSingle();
      const validTeamCode = !!teamAccess && String(teamAccess.player_access_code || "").toUpperCase() === String(body.accessCode || "").trim().toUpperCase();
      if (!validTeamCode) return json({ error: "Code équipe invalide." }, 403);
      if (playerId && lockerKey) {
        const keyHash = await hashKey(lockerKey);
        const { data: keyRow } = await admin.from("player_document_access").select("player_id").eq("team_id", teamId).eq("player_id", playerId).eq("access_key_hash", keyHash).maybeSingle();
        if (keyRow) {
          const { data: player } = await admin.from("players").select("id,first_name,last_name").eq("team_id", teamId).eq("id", playerId).maybeSingle();
          if (player) playerName = [player.first_name, player.last_name].filter(Boolean).join(" ");
        }
      } else if (action === "list") {
        sharedOnly = true;
      }
    }
    if (!coach && !playerName && !sharedOnly) return json({ error: "Code de casier invalide. Demande le code personnel au staff." }, 403);

    const bucket = admin.storage.from("my11-private-documents");
    const ownsCase = async (caseId: string) => {
      const { data } = await admin.from("player_document_cases").select("*").eq("id", caseId).eq("team_id", teamId).maybeSingle();
      if (!data || (!coach && data.player_id !== playerId)) return null;
      return data;
    };
    const sign = async (path: string) => {
      const { data, error } = await bucket.createSignedUrl(path, 90);
      if (error) throw error;
      return data.signedUrl;
    };

    if (action === "list") {
      let data: any[] = [];
      if (!sharedOnly) {
        let q = admin.from("player_document_cases").select("*").eq("team_id", teamId).order("updated_at", { ascending: false });
        if (!coach) q = q.eq("player_id", playerId);
        const result = await q;
        if (result.error) throw result.error;
        data = result.data || [];
      }
      const cases = await Promise.all(data.map(async (c) => ({
        ...c,
        template_url: c.template_path ? await sign(c.template_path) : null,
        player_url: coach && c.player_path ? await sign(c.player_path) : null,
        final_url: c.final_path ? await sign(c.final_path) : null,
      })));
      const { data: folders, error: foldersError } = await admin.from("team_document_folders").select("id,name").eq("team_id", teamId).order("name");
      if (foldersError) throw foldersError;
      const { data: docs, error: docsError } = await admin.from("team_documents").select("*").eq("team_id", teamId).order("pinned", { ascending: false }).order("created_at", { ascending: false });
      if (docsError) throw docsError;
      const shared = await Promise.all((docs || []).map(async d => ({ ...d, url: await sign(d.file_path) })));
      return json({ cases, shared, folders: folders || [] });
    }

    if (action === "create_folder") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const name = String(body.name || "").trim().slice(0, 100);
      if (name.length < 2) return json({ error: "Le nom du dossier est trop court." }, 400);
      const { data, error } = await admin.from("team_document_folders").insert({
        id: crypto.randomUUID(), team_id: teamId, name, created_by: userId
      }).select("id,name").single();
      if (error) throw error;
      return json(data);
    }

    if (action === "issue_locker_key") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const targetId = String(body.playerId || "");
      const { data: target } = await admin.from("players").select("id").eq("team_id", teamId).eq("id", targetId).maybeSingle();
      if (!target) return json({ error: "Joueur introuvable." }, 404);
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const accessKey = Array.from(bytes).map(x => x.toString(16).padStart(2,"0")).join("");
      const { error } = await admin.from("player_document_access").upsert({
        team_id: teamId, player_id: targetId, access_key_hash: await hashKey(accessKey), updated_at: new Date().toISOString()
      });
      if (error) throw error;
      return json({ accessKey });
    }

    if (action === "create_case_from_template") {
      if (coach || !playerName || !playerId || !lockerKey) return json({ error: "Ouvre ton casier personnel avant de déposer un formulaire." }, 403);
      const documentId = String(body.documentId || "");
      const { data: template, error: templateError } = await admin.from("team_documents").select("id,title,category,file_path").eq("id", documentId).eq("team_id", teamId).maybeSingle();
      if (templateError) throw templateError;
      if (!template) return json({ error: "Formulaire modèle introuvable." }, 404);
      const id = crypto.randomUUID();
      const { error } = await admin.from("player_document_cases").insert({
        id, team_id: teamId, player_id: playerId, title: template.title,
        category: template.category || "Général", template_path: template.file_path,
        status: "to_complete"
      });
      if (error) throw error;
      return json({ ok: true, id });
    }

    if (action === "create_case") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const { playerId: targetId, title, category = "Administratif" } = body;
      const { data: target } = await admin.from("players").select("id").eq("team_id", teamId).eq("id", targetId).maybeSingle();
      if (!target || typeof title !== "string" || title.trim().length < 2) return json({ error: "Dossier invalide." }, 400);
      const id = crypto.randomUUID();
      const { error } = await admin.from("player_document_cases").insert({ id, team_id: teamId, player_id: targetId, title: title.trim().slice(0,160), category: String(category).slice(0,60), created_by: userId });
      if (error) throw error;
      return json({ ok: true, id });
    }

    if (action === "upload_url" && body.shared === true) {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const name = safeName(String(body.fileName || "document.pdf"));
      if (!name.toLowerCase().endsWith(".pdf")) return json({ error: "Seuls les PDF sont acceptés." }, 400);
      const path = `${teamId}/shared/${Date.now()}_${name}`;
      const { data, error } = await bucket.createSignedUploadUrl(path, { upsert: false });
      if (error) throw error;
      return json({ path, token: data.token, signedUrl: data.signedUrl });
    }

    if (action === "save_shared") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const path = String(body.path || "");
      if (!path.startsWith(`${teamId}/shared/`)) return json({ error: "Fichier invalide." }, 400);
      const { error } = await admin.from("team_documents").insert({
        id: crypto.randomUUID(), team_id: teamId, title: String(body.title || "Document").slice(0,160),
        category: String(body.category || "Autres").slice(0,60), folder_id: body.folderId || null, file_path: path, pinned: !!body.pinned, created_by: userId
      });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "upload_url") {
      const caseId = String(body.caseId || "");
      const c = await ownsCase(caseId);
      if (!c) return json({ error: "Dossier introuvable." }, 404);
      if (!coach && c.status !== "to_complete") return json({ error: "Ce dossier n'accepte plus de dépôt." }, 409);
      if (coach && c.status === "finalized") return json({ error: "Ce dossier est déjà finalisé." }, 409);
      const name = safeName(String(body.fileName || "document.pdf"));
      if (!name.toLowerCase().endsWith(".pdf")) return json({ error: "Seuls les PDF sont acceptés." }, 400);
      const path = `${teamId}/${c.player_id}/${caseId}/${coach ? "club" : "player"}_${Date.now()}_${name}`;
      const { data, error } = await bucket.createSignedUploadUrl(path, { upsert: false });
      if (error) throw error;
      return json({ path, token: data.token, signedUrl: data.signedUrl });
    }

    if (action === "save_upload") {
      const c = await ownsCase(String(body.caseId || ""));
      if (!c) return json({ error: "Dossier introuvable." }, 404);
      const path = String(body.path || "");
      if (!path.startsWith(`${teamId}/${c.player_id}/${c.id}/`)) return json({ error: "Fichier invalide." }, 400);
      if (!coach && c.status !== "to_complete") return json({ error: "Dossier déjà transmis." }, 409);
      const patch = coach
        ? { template_path: path, updated_at: new Date().toISOString() }
        : { player_path: path, status: "club_processing", player_uploaded_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      const { error } = await admin.from("player_document_cases").update(patch).eq("id", c.id).eq("team_id", teamId);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "finalize") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const c = await ownsCase(String(body.caseId || ""));
      if (!c || !c.player_path) return json({ error: "Aucun document joueur à traiter." }, 400);
      const path = String(body.path || "");
      if (!path.startsWith(`${teamId}/${c.player_id}/${c.id}/club_`)) return json({ error: "Fichier final invalide." }, 400);
      const { error } = await admin.from("player_document_cases").update({ final_path: path, status: "finalized", finalized_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", c.id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "add_shared") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const path = String(body.path || "");
      if (!path.startsWith(`${teamId}/shared/`)) return json({ error: "Fichier invalide." }, 400);
      const { error } = await admin.from("team_documents").insert({ id: crypto.randomUUID(), team_id: teamId, title: String(body.title || "Document").slice(0,160), category: String(body.category || "Autres").slice(0,60), file_path: path, pinned: !!body.pinned, created_by: userId });
      if (error) throw error;
      return json({ ok: true });
    }


    if (action === "delete_shared") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const documentId = String(body.documentId || "");
      const { data: doc, error: docError } = await admin.from("team_documents").select("id,file_path").eq("id", documentId).eq("team_id", teamId).maybeSingle();
      if (docError) throw docError;
      if (!doc) return json({ error: "Document introuvable." }, 404);
      const { data: refs, error: refsError } = await admin.from("player_document_cases").select("id").eq("team_id", teamId).eq("template_path", doc.file_path).limit(1);
      if (refsError) throw refsError;
      const { error: deleteError } = await admin.from("team_documents").delete().eq("id", documentId).eq("team_id", teamId);
      if (deleteError) throw deleteError;
      if (!refs?.length) {
        const { error: storageError } = await bucket.remove([doc.file_path]);
        if (storageError) throw storageError;
      }
      return json({ ok: true, retainedForExistingCases: !!refs?.length });
    }

    if (action === "delete_folder") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const folderId = String(body.folderId || "");
      const { data: folder, error: folderError } = await admin.from("team_document_folders").select("id").eq("id", folderId).eq("team_id", teamId).maybeSingle();
      if (folderError) throw folderError;
      if (!folder) return json({ error: "Dossier introuvable." }, 404);
      const { data: docs, error: docsError } = await admin.from("team_documents").select("id,file_path").eq("team_id", teamId).eq("folder_id", folderId);
      if (docsError) throw docsError;
      const paths = (docs || []).map((d: any) => d.file_path).filter(Boolean);
      let referenced = new Set<string>();
      if (paths.length) {
        const { data: casesWithTemplates, error: casesError } = await admin.from("player_document_cases").select("template_path").eq("team_id", teamId).in("template_path", paths);
        if (casesError) throw casesError;
        referenced = new Set((casesWithTemplates || []).map((c: any) => c.template_path));
      }
      const { error: removeRowsError } = await admin.from("team_documents").delete().eq("team_id", teamId).eq("folder_id", folderId);
      if (removeRowsError) throw removeRowsError;
      const unreferenced = paths.filter((path: string) => !referenced.has(path));
      if (unreferenced.length) {
        const { error: storageError } = await bucket.remove(unreferenced);
        if (storageError) throw storageError;
      }
      const { error: removeFolderError } = await admin.from("team_document_folders").delete().eq("id", folderId).eq("team_id", teamId);
      if (removeFolderError) throw removeFolderError;
      return json({ ok: true, removedDocuments: paths.length, retainedFiles: referenced.size });
    }

    if (action === "pin_shared") {
      if (!coach) return json({ error: "Action réservée au staff." }, 403);
      const { error } = await admin.from("team_documents").update({ pinned: !!body.pinned }).eq("id", body.documentId).eq("team_id", teamId);
      if (error) throw error;
      return json({ ok: true });
    }
    return json({ error: "Action inconnue." }, 400);
  } catch (e) {
    return json({ error: e?.message || "Erreur serveur." }, 500);
  }
});
