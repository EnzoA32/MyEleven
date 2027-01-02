import React,{useEffect,useState} from "react";
import {FileText,Download,Pin,RefreshCw,UploadCloud,Plus,KeyRound,Folder,Trash2,Eye,ArrowLeft,X} from "lucide-react";

export default function DocumentCenter({client,teamId,role,currentPlayer,players=[],accessCode}){
 const [cases,setCases]=useState([]),[shared,setShared]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [target,setTarget]=useState(""),[title,setTitle]=useState(""),[category,setCategory]=useState("Mutuelle"),[folders,setFolders]=useState([]),[folderName,setFolderName]=useState(""),[selectedFolder,setSelectedFolder]=useState(""),[activeFolder,setActiveFolder]=useState(""),[previewDoc,setPreviewDoc]=useState(null);
 const [lockerKey,setLockerKey]=useState(""),[activeLockerKey,setActiveLockerKey]=useState(""),[generatedKey,setGeneratedKey]=useState("");
 const coach=role==="coach";
 async function call(action,extra={}){
  let result;
  try {
   result=await client.functions.invoke("my11-documents",{body:{action,teamId,playerId:currentPlayer?.id||"",lockerKey:activeLockerKey,accessCode,...extra}});
  } catch(e) {
   throw new Error("Impossible de joindre le service Documents. Vérifie que l’Edge Function « my11-documents » est bien déployée sur le projet Supabase.");
  }
  const {data,error:e}=result;
  if(e)throw new Error((e.message||"Erreur Edge Function.")+" — vérifie le déploiement de my11-documents.");
  if(data?.error)throw new Error(data.error);return data;
 }
 async function refresh(){try{const d=await call("list");setCases(d.cases||[]);setShared(d.shared||[]);setFolders(d.folders||[]);setError("");}catch(e){setError(e.message||"Chargement impossible.");}}
 useEffect(()=>{if(teamId)refresh();},[teamId,role,currentPlayer?.id,activeLockerKey]);
 async function upload(file,caseId,kind,docTitle,folder){
  if(!file)return;if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))throw new Error("PDF uniquement.");
  if(file.size>15*1024*1024)throw new Error("Taille maximale : 15 Mo.");
  const d=await call("upload_url",{caseId,shared:kind==="shared",fileName:file.name});
  const {error:e}=await client.storage.from("my11-private-documents").uploadToSignedUrl(d.path,d.token,file,{contentType:"application/pdf"});
  if(e)throw e;
  if(kind==="shared")await call("save_shared",{path:d.path,title:docTitle||file.name,category:folder||"Général",folderId:kind==="shared"?selectedFolder:""});
  else if(kind==="final")await call("finalize",{caseId,path:d.path});
  else await call("save_upload",{caseId,path:d.path});
 }
 async function run(fn){setBusy(true);setError("");try{await fn();await refresh();}catch(e){setError(e.message||"Erreur.");}finally{setBusy(false);}}
 const labels={to_complete:"À compléter",club_processing:"À compléter par le club",finalized:"Finalisé"};
 const uiStyles=<style>{".dc-btn,.dc-upload-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:39px;padding:9px 14px;border:1px solid #DCE7EF;border-radius:11px;background:#fff;color:#29485F;font:700 12px inherit;cursor:pointer;transition:background .16s,border-color .16s;white-space:nowrap}.dc-btn:hover,.dc-upload-btn:hover{border-color:#9BD9EF;background:#F2FAFD}.dc-btn:disabled{opacity:.48;cursor:not-allowed}.dc-btn-primary{border-color:#087EAC;background:#087EAC;color:#fff;box-shadow:0 4px 10px rgba(8,126,172,.14)}.dc-btn-primary:hover{background:#066B94;border-color:#066B94}.dc-btn-light{background:#F5F9FB}.dc-btn-small{min-height:31px;padding:6px 10px;font-size:11px}.dc-upload-btn{border-color:#B9E4F2;background:#EFFAFF;color:#087EAC;margin:4px 0 10px}.dc-form-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.dc-form-row input,.dc-form-row select{min-height:39px;border:1px solid #DCE7EF;border-radius:10px;padding:8px 11px;background:#fff;color:#29485F;font:500 12px inherit;outline:none}.dc-form-row input:focus,.dc-form-row select:focus{border-color:#65CBEA;box-shadow:0 0 0 3px rgba(0,166,226,.09)}.dc-folder-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:10px;margin:12px 0}.dc-folder-card{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:94px;padding:13px;border:1px solid #E1EAF0;border-radius:12px;background:linear-gradient(180deg,#fff,#F8FBFD);color:#29485F;text-align:left;cursor:pointer}.dc-folder-card:hover{border-color:#8ED7EE;background:#F2FAFD;transform:translateY(-1px)}.dc-folder-card strong{font-size:12px}.dc-folder-card small{font-size:10px;color:#8295A4}.dc-file-row{display:flex;align-items:center;gap:10px;padding:11px 9px;border-top:1px solid #EDF1F4;flex-wrap:wrap}.dc-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:1px solid #DCE7EF;border-radius:9px;background:#fff;color:#456278;cursor:pointer}.dc-icon-btn:hover{background:#F2FAFD;border-color:#9BD9EF}.dc-preview-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(12,27,40,.72);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}.dc-preview-panel{position:relative;width:min(820px,100%);height:min(72dvh,680px);max-height:calc(100dvh - 48px);min-height:0;background:#fff;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 18px 60px rgba(0,0,0,.25)}.dc-preview-panel>div:first-child{position:sticky;top:0;z-index:2;flex:0 0 auto;min-height:54px;background:#fff}.dc-preview-panel iframe{display:block;width:100%;height:0;min-height:0;flex:1 1 auto;border:0;background:#EDF2F5}@media(max-width:640px){.dc-form-row>*{width:100%;max-width:none!important}.dc-form-row .dc-btn{width:100%}.dc-upload-btn{width:100%;box-sizing:border-box}.dc-preview-backdrop{padding:18px 12px 30px;align-items:center}.dc-preview-panel{width:100%;max-width:560px;height:58dvh;max-height:560px;min-height:300px;border-radius:12px}.dc-preview-panel>div:first-child{padding:7px 9px!important;gap:6px!important;min-height:46px}.dc-preview-panel>div:first-child b{font-size:11px!important;overflow-wrap:anywhere;min-width:0}.dc-preview-panel .dc-icon-btn{width:34px;height:34px;flex:0 0 34px}}"}</style>;
 return <div style={{maxWidth:1000,margin:"0 auto"}}>
  {uiStyles}
  <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
   <div><h2 style={{fontSize:23,color:"#19334C",margin:"0 0 4px"}}>Documents</h2><p style={{fontSize:13,color:"#7890A2",margin:0}}>Documents de l'équipe et casiers personnels</p></div>
   <button className="dc-btn dc-btn-light" disabled={busy} onClick={()=>run(refresh)}><RefreshCw size={15}/> Actualiser</button>
  </header>
  {error&&<p style={{padding:12,borderRadius:10,background:"#FFF1F0",color:"#A8322A"}}>{error}</p>}
  <section style={{background:"#fff",border:"1px solid #E1EAF0",borderRadius:14,padding:16,marginBottom:16}}>
   <h3 style={{fontSize:15,color:"#19334C"}}>Documents de l'équipe</h3>
   {coach&&<div className="dc-form-row" style={{marginBottom:10}}>
    <input value={folderName} onChange={e=>setFolderName(e.target.value)} placeholder="Nom du nouveau dossier (ex. Mutuelle)"/>
    <button className="dc-btn dc-btn-primary" disabled={busy||folderName.trim().length<2} onClick={()=>run(async()=>{const d=await call("create_folder",{name:folderName.trim()});setSelectedFolder(d.id);setFolderName("");})}><Plus size={15}/> Créer le dossier</button>
    </div>}
   <div className="dc-form-row" style={{marginBottom:12}}>
    <select value={selectedFolder} onChange={e=>setSelectedFolder(e.target.value)}><option value="">Choisir un dossier modèle</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>
    <label className="dc-upload-btn"><UploadCloud size={16}/> Ajouter un PDF dans ce dossier<input hidden type="file" accept="application/pdf,.pdf" disabled={busy||!selectedFolder} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,null,"shared",f.name.replace(/\.pdf$/i,""),folders.find(x=>x.id===selectedFolder)?.name||"Général"));e.target.value="";}}/></label>
   </div>}
   {activeFolder ? <div style={{border:"1px solid #E5EDF2",borderRadius:12,overflow:"hidden",marginTop:12}}>
    <div style={{display:"flex",alignItems:"center",gap:9,padding:"11px 12px",background:"#F3F8FB"}}>
     <button className="dc-icon-btn" title="Retour aux dossiers" onClick={()=>setActiveFolder("")}><ArrowLeft size={16}/></button>
     <Folder size={20} color="#E4AD45"/><b style={{fontSize:13,color:"#29485F",flex:1}}>{folders.find(f=>f.id===activeFolder)?.name||"Dossier"}</b>
     <span style={{fontSize:11,color:"#8295A4"}}>{shared.filter(d=>d.folder_id===activeFolder).length} PDF</span>
    </div>
    {shared.filter(d=>d.folder_id===activeFolder).map(d=><div className="dc-file-row" key={d.id}>
     <FileText size={19} color="#C85D55"/><b style={{flex:1,minWidth:120,fontSize:12,color:"#29485F"}}>{d.title}</b>{d.pinned&&<Pin size={14}/>}
     <button className="dc-icon-btn" title="Prévisualiser" onClick={()=>setPreviewDoc(d)}><Eye size={16}/></button>
     <a className="dc-icon-btn" title="Télécharger" href={d.url} target="_blank" rel="noreferrer"><Download size={16}/></a>
     {coach&&<button className="dc-icon-btn" title="Supprimer le PDF" disabled={busy} onClick={()=>{if(window.confirm("Supprimer ce PDF du dossier ?"))run(()=>call("delete_shared",{documentId:d.id}));}}><Trash2 size={15}/></button>}
     {coach&&<button className="dc-btn dc-btn-light dc-btn-small" onClick={()=>run(()=>call("pin_shared",{documentId:d.id,pinned:!d.pinned}))}>{d.pinned?"Désépingler":"Épingler"}</button>}
     {!coach&&activeLockerKey&&<label className="dc-upload-btn dc-btn-small">Déposer le PDF complété<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(async()=>{const created=await call("create_case_from_template",{documentId:d.id});await upload(f,created.id,"player");});e.target.value="";}}/></label>}
     {!coach&&!activeLockerKey&&<span style={{fontSize:11,color:"#8295A4"}}>Ouvre ton casier pour déposer</span>}
    </div>)}
    {!shared.some(d=>d.folder_id===activeFolder)&&<p style={{padding:14,fontSize:12,color:"#8295A4"}}>Ce dossier ne contient pas encore de PDF.</p>}
   </div> : <div className="dc-folder-grid">
    {folders.map(f=>{const count=shared.filter(d=>d.folder_id===f.id).length;return <div key={f.id} style={{position:"relative"}}>
     <button className="dc-folder-card" style={{width:"100%"}} onClick={()=>setActiveFolder(f.id)}><Folder size={34} fill="#F5C96B" color="#D9A441" strokeWidth={1.5}/><strong>{f.name}</strong><small>{count} document{count>1?"s":""}</small></button>
     {coach&&<button className="dc-icon-btn" title="Supprimer le dossier et ses PDF" disabled={busy} style={{position:"absolute",right:7,top:7,width:27,height:27}} onClick={()=>{if(window.confirm("Supprimer ce dossier et tous les PDF qu’il contient ? Les dossiers personnels déjà créés par les joueuses seront conservés."))run(()=>call("delete_folder",{folderId:f.id}));}}><Trash2 size={13}/></button>}
    </div>;})}
    {!folders.length&&<p style={{fontSize:12,color:"#8A9AA8"}}>Aucun dossier partagé pour le moment.</p>}
   </div>}
  </section>
  <section style={{background:"#fff",border:"1px solid #E1EAF0",borderRadius:14,padding:16}}>
   {!coach&&<div style={{padding:14,background:"#F3F8FB",borderRadius:12,marginBottom:14}}>
    <b style={{display:"block",fontSize:13,color:"#19334C",marginBottom:6}}>Accéder à mon casier</b>
    <p style={{fontSize:12,color:"#7890A2"}}>Entre le code personnel transmis par le staff. Ce code est différent du code de l'équipe.</p>
    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><input value={lockerKey} onChange={e=>setLockerKey(e.target.value.trim())} placeholder="Code personnel du casier" style={{width:"100%",maxWidth:360,padding:10,border:"1px solid #DCE7EF",borderRadius:8}}/><button className="dc-btn dc-btn-primary" disabled={!lockerKey.trim()} onClick={()=>setActiveLockerKey(lockerKey.trim())}><KeyRound size={15}/> Ouvrir mon casier</button></div>
   </div>}
   <h3 style={{fontSize:15,color:"#19334C"}}>{coach?"Documents à traiter":"Mon casier personnel"}</h3>
   {coach&&<div className="dc-form-row" style={{marginBottom:14}}>
    <select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choisir un joueur</option>{players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</select>
    <input value={title} onChange={e=>setTitle(e.target.value)} onKeyDown={e=>e.stopPropagation()} placeholder="Nom du document"/>
    <select value={category} onChange={e=>setCategory(e.target.value)}><option>Mutuelle</option><option>Administratif</option><option>Médical</option><option>Autre</option></select>
    <button className="dc-btn dc-btn-primary" disabled={busy||!target||title.trim().length<2} onClick={()=>run(async()=>{await call("create_case",{playerId:target,title,category});setTarget("");setTitle("");})}><Plus size={15}/> Créer le dossier</button><button className="dc-btn dc-btn-light" disabled={busy||!target} onClick={()=>run(async()=>{const d=await call("issue_locker_key",{playerId:target});setGeneratedKey(d.accessKey||"");})}><KeyRound size={15}/> Générer le code</button>
   </div>}
   {generatedKey&&<div style={{background:"#FFF8E8",border:"1px solid #EBD7A8",borderRadius:10,padding:12,marginBottom:12}}><b style={{fontSize:12,color:"#805A16"}}>Code personnel à transmettre au joueur (affiché une seule fois)</b><div style={{fontFamily:"monospace",fontSize:13,overflowWrap:"anywhere",marginTop:6}}>{generatedKey}</div><button className="dc-btn dc-btn-light dc-btn-small" onClick={()=>{if(navigator.clipboard)navigator.clipboard.writeText(generatedKey);}}>Copier le code</button></div>}
   {(coach || activeLockerKey.trim()) ? (
    cases.length ? cases.map(c=>{const p=players.find(x=>x.id===c.player_id);return <article key={c.id} style={{borderTop:"1px solid #E8EEF2",padding:"13px 0"}}>
     <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><div><b style={{fontSize:13,color:"#19334C"}}>{c.title}</b><div style={{fontSize:11,color:"#8295A4"}}>{coach&&p?p.firstName+" "+p.lastName+" · ":""}{c.category}</div></div><b style={{fontSize:11,color:"#236A9A"}}>{labels[c.status]}</b></div>
     <div style={{display:"flex",gap:14,flexWrap:"wrap",marginTop:10,fontSize:12,fontWeight:700}}>
      {c.template_url&&<a href={c.template_url} target="_blank" rel="noreferrer">Télécharger le formulaire</a>}
      {coach&&c.player_url&&<a href={c.player_url} target="_blank" rel="noreferrer">Ouvrir le dépôt joueur</a>}
      {c.final_url&&<a href={c.final_url} target="_blank" rel="noreferrer">Document final</a>}
      {!coach&&c.status==="to_complete"&&<label className="dc-upload-btn">Déposer mon PDF<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"player"));e.target.value="";}}/></label>}
      {coach&&c.status==="to_complete"&&<label className="dc-upload-btn">Ajouter le formulaire<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"template"));e.target.value="";}}/></label>}
      {coach&&c.status==="club_processing"&&<label className="dc-upload-btn">Déposer le document final<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"final"));e.target.value="";}}/></label>}
     </div>
    </article>;}) : <p style={{fontSize:12,color:"#8A9AA8"}}>Aucun dossier pour le moment.</p>
   ) : null}
  </section>
  {previewDoc&&<div className="dc-preview-backdrop" onClick={()=>setPreviewDoc(null)}><div className="dc-preview-panel" onClick={e=>e.stopPropagation()}><div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderBottom:"1px solid #E8EEF2"}}><FileText size={18}/><b style={{fontSize:13,flex:1,color:"#29485F"}}>{previewDoc.title}</b><a className="dc-icon-btn" href={previewDoc.url} target="_blank" rel="noreferrer" title="Télécharger"><Download size={16}/></a><button className="dc-icon-btn" onClick={()=>setPreviewDoc(null)} title="Fermer"><X size={17}/></button></div><iframe title={previewDoc.title} src={previewDoc.url+"#toolbar=0&navpanes=0&view=FitH&zoom=65"}/></div></div>}
 </div>;
}
