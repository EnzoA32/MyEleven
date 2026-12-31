export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { stats } = req.body || {};
    if (!stats) return res.status(400).json({ error: "stats requis" });

    const prompt = `Tu es un coach de football bienveillant. Écris un message court (2 à 3 phrases maximum), chaleureux et motivant en français, pour une joueuse de football, à partir de ses statistiques de progression physique personnelle ci-dessous.

Règles strictes :
- Ne mentionne JAMAIS un classement ou une comparaison avec d'autres joueuses.
- Valorise uniquement SA progression individuelle, sa régularité et ses efforts.
- Si sa série d'entraînements est à 0, encourage-la gentiment à reprendre, sans être culpabilisant.
- Sois concret : cite un chiffre pertinent de ses statistiques si possible.
- Réponds UNIQUEMENT avec le message final, sans guillemets, sans préambule, sans markdown.

Statistiques de ${stats.prenom || "la joueuse"} :
${JSON.stringify(stats, null, 2)}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 200,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    const text = (data.content || [])
      .map((b) => b.text || "")
      .join("")
      .trim();

    if (!text) {
      console.error("career-message: empty response", data);
      return res.status(500).json({ error: "Réponse vide" });
    }

    return res.status(200).json({ message: text });
  } catch (err) {
    console.error("career-message error:", err);
    return res.status(500).json({ error: err.message || "Erreur serveur" });
  }
}
