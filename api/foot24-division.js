export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const directLiveUrl = "https://ledirectlive.be/classements?province=hai";
  const foot24Base = "https://www.foot24.be/fr/clubs/r-union-sportive-hensies/1-vrouwen-905";
  const headers = {
    "User-Agent": "Mozilla/5.0 (compatible; MyEleven/1.0)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "fr-BE,fr;q=0.9"
  };
  try {
    const [directLiveResponse, playedResponse, upcomingResponse] = await Promise.all([
      fetch(directLiveUrl, { headers }),
      fetch(foot24Base + "?tab=played", { headers }),
      fetch(foot24Base + "?tab=upcoming", { headers })
    ]);
    if (!directLiveResponse.ok) return res.status(502).json({ error: "LeDirectLive a répondu avec le statut " + directLiveResponse.status + "." });
    const directLiveHtml = await directLiveResponse.text();
    const normalizedDirectLive = directLiveHtml
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ")
      .replace(/[^a-z0-9]+/gi, " ").toLowerCase();
    const isTargetDivision = /dames.*2.*prov.*a/.test(normalizedDirectLive);
    const containsHensies = /hensies/.test(normalizedDirectLive);
    const containsKnownClub = /obigies|ostiches|wasmes|meslin|enghien|wiers|mons nord|baudour|lessines|bievene/.test(normalizedDirectLive);
    if (!isTargetDivision || (!containsHensies && !containsKnownClub)) {
      return res.status(502).json({
        error: "LeDirectLive a renvoyé une page dont la compétition n'a pas pu être confirmée.",
        diagnostic: { isTargetDivision, containsHensies, containsKnownClub, pageTitle: directLiveHtml.match(/<title[^>]*>(.*?)<\/title>/i)?.[1] || "" }
      });
    }
    const foot24PlayedHtml = playedResponse.ok ? await playedResponse.text() : "";
    const foot24UpcomingHtml = upcomingResponse.ok ? await upcomingResponse.text() : "";
    return res.status(200).json({
      competition: "Dames 2 Prov. A",
      season: "2026-2027",
      directLiveHtml,
      foot24PlayedHtml,
      foot24UpcomingHtml,
      foot24Error: !playedResponse.ok || !upcomingResponse.ok
        ? "Foot24 n'a pas fourni les deux calendriers (joués : " + playedResponse.status + ", à venir : " + upcomingResponse.status + ")."
        : "",
      fetchedAt: new Date().toISOString(),
      directLiveUrl,
      foot24PlayedUrl: foot24Base + "?tab=played",
      foot24UpcomingUrl: foot24Base + "?tab=upcoming"
    });
  } catch (error) {
    return res.status(502).json({ error: "Impossible de récupérer les sources du classement et des rencontres.", detail: String(error?.message || error) });
  }
}