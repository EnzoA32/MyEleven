import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const supabaseAdmin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { teamId } = req.body || {};
    if (!teamId) return res.status(400).json({ error: "teamId requis" });

    const { data: profile } = await supabaseAdmin
      .from("teams")
      .select("stripe_customer_id")
      .eq("id", teamId)
      .maybeSingle();

    if (!profile?.stripe_customer_id) {
      return res.status(400).json({ error: "Aucun abonnement trouvé pour ce compte." });
    }

    const origin = req.headers.origin || `https://${req.headers.host}`;

    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${origin}/`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("create-portal-session error:", err);
    return res.status(500).json({ error: err.message || "Erreur serveur" });
  }
}
