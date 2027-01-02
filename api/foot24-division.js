export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=180, stale-while-revalidate=300");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });

  // Utiliser exactement l'iframe fournie par le club : l'ancien endpoint
  // "dames-2-prov-a-7" n'était pas la source de calendrier communiquée.
  const source = "https://www.foot24.be/fr/iframe/r-union-sportive-hensies/1-vrouwen-905?per_page=999";
  try {
    const response = await fetch(source, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MyEleven/1.0)",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "fr-BE,fr;q=0.9,en;q=0.8"
      }
    });
    if (!response.ok) {
      return res.status(502).json({ error: "Foot24 a répondu avec le statut " + response.status + "." });
    }
    const html = await response.text();
    if (!/HENSIES/i.test(html)) {
      return res.status(502).json({ error: "La page Foot24 reçue ne correspond pas à l'iframe RUS Hensies." });
    }
    if (html.length < 1000) {
      return res.status(502).json({ error: "Foot24 a renvoyé une page trop courte pour contenir le calendrier." });
    }
    return res.status(200).json({
      competition: "Dames 2 ProvincieA",
      season: "2026-2027",
      html,
      playedHtml: html,
      upcomingHtml: html,
      fetchedAt: new Date().toISOString(),
      source
    });
  } catch (error) {
    return res.status(502).json({
      error: "Impossible de récupérer l'iframe Foot24.",
      detail: String(error?.message || error)
    });
  }
}