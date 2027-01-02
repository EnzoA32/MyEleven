export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const source = "https://ledirectlive.be/classements?province=hai";
  try {
    const response = await fetch(source, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MyEleven/1.0)",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "fr-BE,fr;q=0.9"
      }
    });
    if (!response.ok) return res.status(502).json({ error: "LeDirectLive a répondu avec le statut " + response.status + "." });
    const html = await response.text();
    if (!/Dames\s*2\s*Prov\.\s*A/i.test(html) || !/R\.U\.S\.\s*Hensies/i.test(html)) {
      return res.status(502).json({ error: "La page reçue ne correspond pas au profil féminin de RUS Hensies." });
    }
    return res.status(200).json({
      competition: "Dames 2 Prov. A",
      sourceName: "LeDirectLive",
      season: "2026-2027",
      html,
      fetchedAt: new Date().toISOString(),
      source
    });
  } catch (error) {
    return res.status(502).json({ error: "Impossible de récupérer le classement LeDirectLive.", detail: String(error?.message || error) });
  }
}