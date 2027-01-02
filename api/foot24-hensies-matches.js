export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const base = "https://www.foot24.be/fr/clubs/r-union-sportive-hensies/1-vrouwen-905";
  const headers = {
    "User-Agent": "Mozilla/5.0 (compatible; MyEleven/1.0)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "fr-BE,fr;q=0.9"
  };
  try {
    const [played, upcoming] = await Promise.all([
      fetch(base + "?tab=played", { headers }),
      fetch(base + "?tab=upcoming", { headers })
    ]);
    if (!played.ok && !upcoming.ok) {
      return res.status(502).json({ error: "Foot24 ne fournit actuellement aucune des deux listes de rencontres." });
    }
    return res.status(200).json({
      foot24PlayedHtml: played.ok ? await played.text() : "",
      foot24UpcomingHtml: upcoming.ok ? await upcoming.text() : "",
      foot24Error: !played.ok || !upcoming.ok ? "Une des listes Foot24 est momentanément indisponible." : "",
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    return res.status(502).json({ error: "Impossible de récupérer les rencontres Foot24.", detail: String(error?.message || error) });
  }
}
