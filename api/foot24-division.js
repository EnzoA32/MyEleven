export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });

  const base = "https://www.foot24.be/fr/iframe/dames-2-prov-a-7?per_page=999";
  try {
    const [playedResponse, upcomingResponse] = await Promise.all([
      fetch(base + "&tab=played", { headers: { "User-Agent": "Mozilla/5.0 MyEleven/1.0", "Accept-Language": "fr-BE,fr;q=0.9,en;q=0.8" } }),
      fetch(base + "&tab=upcoming", { headers: { "User-Agent": "Mozilla/5.0 MyEleven/1.0", "Accept-Language": "fr-BE,fr;q=0.9,en;q=0.8" } })
    ]);
    if (!playedResponse.ok || !upcomingResponse.ok) {
      return res.status(502).json({ error: "Foot24 ne répond pas correctement pour le moment." });
    }
    const [playedHtml, upcomingHtml] = await Promise.all([playedResponse.text(), upcomingResponse.text()]);
    if (!playedHtml.includes("HENSIES") || !upcomingHtml.includes("HENSIES")) {
      return res.status(502).json({ error: "La page Foot24 reçue ne correspond pas au championnat attendu." });
    }
    return res.status(200).json({
      competition: "Dames 2 ProvincieA",
      season: "2026-2027",
      playedHtml,
      upcomingHtml,
      fetchedAt: new Date().toISOString(),
      source: "https://www.foot24.be/fr/iframe/dames-2-prov-a-7?per_page=999"
    });
  } catch (error) {
    return res.status(502).json({ error: "Impossible de récupérer les données Foot24.", detail: String(error?.message || error) });
  }
}