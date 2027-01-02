export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const directLiveUrl = "https://ledirectlive.be/classements?province=hai";
  const foot24Url = "https://www.foot24.be/fr/iframe/r-union-sportive-hensies/1-vrouwen-905?per_page=999";
  const headers = {
    "User-Agent": "Mozilla/5.0 (compatible; MyEleven/1.0)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "fr-BE,fr;q=0.9"
  };
  try {
    const [directLiveResponse, foot24Response] = await Promise.all([
      fetch(directLiveUrl, { headers }),
      fetch(foot24Url, { headers })
    ]);
    if (!directLiveResponse.ok) return res.status(502).json({ error: "LeDirectLive a répondu avec le statut " + directLiveResponse.status + "." });
    const directLiveHtml = await directLiveResponse.text();
    if (!/Dames\s*2\s*Prov\.\s*A/i.test(directLiveHtml) || !/R\.U\.S\.\s*Hensies/i.test(directLiveHtml)) {
      return res.status(502).json({ error: "La page reçue ne correspond pas au classement Dames 2 Prov. A de RUS Hensies." });
    }
    const foot24Html = foot24Response.ok ? await foot24Response.text() : "";
    return res.status(200).json({
      competition: "Dames 2 Prov. A",
      season: "2026-2027",
      directLiveHtml,
      foot24Html,
      foot24Error: foot24Response.ok ? "" : "Foot24 a répondu avec le statut " + foot24Response.status + ".",
      fetchedAt: new Date().toISOString(),
      directLiveUrl,
      foot24Url
    });
  } catch (error) {
    return res.status(502).json({ error: "Impossible de récupérer les deux sources du classement.", detail: String(error?.message || error) });
  }
}