import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, Trophy, CalendarDays, Clock3, ExternalLink, AlertCircle, CheckCircle2 } from "lucide-react";

const FOOT24_URL = "https://www.foot24.be/fr/iframe/r-union-sportive-hensies/1-vrouwen-905?per_page=999";
const TEAMS = [
  { name: "CS Pays Vert Ostiches-Ath", aliases: ["CS PAYS VERT OSTICHES-ATH", "CS PAYS VERT OSTICHES ATH"] },
  { name: "RUS Hensies", aliases: ["RUS HENSIES", "R. UNION SPORTIVE HENSIES", "UNION SPORTIVE HENSIES", "R UNION SPORTIVE HENSIES"] },
  { name: "Entente Mons Nord", aliases: ["R. ENTENTE MONS NORD", "ENTENTE MONS NORD"] },
  { name: "Exc. Bievene", aliases: ["R. EXC. BIEVENE", "EXC. BIEVENE"] },
  { name: "RFC Wiersien", aliases: ["RFC. WIERSIEN", "RFC WIERSIEN"] },
  { name: "AS Obigies", aliases: ["AS. OBIGIES", "AS OIGIES", "AS OBIGIES"] },
  { name: "JS Meslin Grand Marais", aliases: ["JS. MESLIN - GRAND MARAIS", "JS MESLIN GRAND MARAIS"] },
  { name: "AS Havinnes", aliases: ["ASS. SP. CLUB HAVINNES", "AS HAVINNES", "SP CLUB HAVINNES", "ASC HAVINNES", "A.S.C. HAVINNES"] },
  { name: "FC Enghien", aliases: ["FC. ENGHIENNOIS", "FC ENGHIENNOIS", "FC ENGHIEN"] },
  { name: "Lessines Acren", aliases: ["ENTENTE ACREN LESSINES", "LESSINES ACREN"] },
  { name: "Baudour ASC", aliases: ["BAUDOUR ASC."] },
  { name: "RSC Wasmes", aliases: ["RSC. WASMES", "RSC WASMES"] }
];
const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function canonicalTeam(raw) {
  const key = normalize(raw);
  return TEAMS.find(team => team.aliases.some(alias => { const candidate = normalize(alias); return candidate === key || (key.length >= 9 && candidate.includes(key)) || (candidate.length >= 9 && key.includes(candidate)); }))?.name || null;
}
function anchorTeam(anchor) {
  const text = (anchor.textContent || "").trim();
  const imageAlt = anchor.querySelector("img")?.getAttribute("alt") || "";
  const title = anchor.getAttribute("title") || "";
  const aria = anchor.getAttribute("aria-label") || "";
  const dataName = anchor.getAttribute("data-team") || anchor.getAttribute("data-club") || "";
  for (const candidate of [text, imageAlt, title, aria, dataName]) {
    const found = canonicalTeam(candidate);
    if (found) return found;
  }
  const href = anchor.getAttribute("href") || "";
  const slug = href.split("?")[0].split("#")[0].split("/").filter(Boolean).pop() || "";
  return canonicalTeam(decodeURIComponent(slug).replace(/[-_]/g, " "));
}
function getDateLabel(doc, node) {
  const headings = [...doc.querySelectorAll("h2,h3,h4,time")];
  let previous = "";
  for (const heading of headings) {
    if (heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) previous = (heading.textContent || "").trim();
    else break;
  }
  const monthYear = previous.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const monthNames = {
    janvier: 1, januari: 1, februari: 2, fevrier: 2, maart: 3, mars: 3,
    avril: 4, april: 4, mei: 5, mai: 5, juni: 6, juin: 6, juli: 7, juillet: 7,
    augustus: 8, aout: 8, september: 9, octobre: 10, oktober: 10,
    novembre: 11, november: 11, decembre: 12, december: 12
  };
  const month = Object.keys(monthNames).find(name => monthYear.includes(name));
  const year = monthYear.match(/20\d{2}/)?.[0];
  const day = (node.textContent || "").match(/\b(?:ma|di|wo|do|vr|sa|su|za|zo|lun|mar|mer|jeu|ven|sam|dim)\.?\s+(\d{1,2})\b/i)?.[1];
  if (month && year && day) return year + "-" + String(monthNames[month]).padStart(2, "0") + "-" + String(Number(day)).padStart(2, "0");
  return previous && !/fixtures|played|upcoming|dames 2|matches/i.test(previous) ? previous : "";
}
function extractScore(container) {
  const scoreElements = [...container.querySelectorAll("[class*='score'],[class*='result'],[data-score]")];
  for (const element of scoreElements) {
    const match = (element.textContent || "").trim().match(/^(\d{1,2})\s*(?:-|–|:)\s*(\d{1,2})$/);
    if (match) return [Number(match[1]), Number(match[2])];
    const leaves = [...element.querySelectorAll("*")].filter(el => el.children.length === 0).map(el => (el.textContent || "").trim()).filter(t => /^\d{1,2}$/.test(t));
    if (leaves.length >= 2) return [Number(leaves[0]), Number(leaves[1])];
  }
  const combined = (container.textContent || "").match(/\b(\d{1,2})\s*[-–]\s*(\d{1,2})\b/);
  if (combined) return [Number(combined[1]), Number(combined[2])];
  const leaves = [...container.querySelectorAll("*")].filter(el => el.children.length === 0).map(el => (el.textContent || "").trim()).filter(t => /^\d{1,2}$/.test(t));
  return leaves.length >= 2 ? [Number(leaves[0]), Number(leaves[1])] : null;
}
function parseMatches(html, mode) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const anchors = [...doc.querySelectorAll("a")];
  const matches = [];
  const seenNodes = new WeakSet();
  for (const anchor of anchors) {
    let container = anchor.parentElement;
    for (let depth = 0; container && depth < 9 && container !== doc.body; depth++, container = container.parentElement) {
      const teamByName = new Map();
      for (const link of container.querySelectorAll("a")) {
        const name = anchorTeam(link);
        if (name && !teamByName.has(name)) teamByName.set(name, link);
      }
      if (teamByName.size > 2) break;
      if (teamByName.size !== 2) continue;
      const teams = [...teamByName.keys()];
      const cardText = (container.textContent || "").replace(/\s+/g, " ");
      const competitionKey = normalize(cardText);
      if (!competitionKey.includes("DAMES2PROVINCIEA")) continue;
      const detectedScore = extractScore(container);
      if (mode === "played" && !detectedScore) continue;
      // The upcoming view may include the previous-leg score in its description.
      // Never interpret that historical score as the score of the upcoming fixture.
      const score = mode === "upcoming" ? null : detectedScore;
      if (seenNodes.has(container)) break;
      seenNodes.add(container);
      const date = getDateLabel(doc, container);
      const item = { home: teams[0], away: teams[1], date, score };
      const key = [date, item.home, item.away, score ? score.join("-") : ""].join("|");
      if (!matches.some(match => match.key === key)) matches.push({ ...item, key });
      break;
    }
  }
  return matches;
}
function parseDirectLiveStandings(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const headings = [...doc.querySelectorAll("h1,h2,h3,h4,[role='heading']")];
  const targetHeading = headings.find(node => normalize(node.textContent) === normalize("Dames 2 Prov. A"));
  const headingFor = node => {
    let previous = "";
    for (const heading of headings) {
      if (heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) previous = normalize(heading.textContent);
      else break;
    }
    return previous;
  };
  const result = [];
  for (const anchor of doc.querySelectorAll("a")) {
    const raw = (anchor.textContent || "").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    if (targetHeading && headingFor(anchor) !== normalize("Dames 2 Prov. A")) continue;
    const team = TEAMS.find(item => item.aliases.some(alias => {
      const candidate = normalize(alias);
      const text = normalize(raw);
      return candidate.length >= 7 && text.includes(candidate);
    }));
    if (!team || result.some(item => item.name === team.name)) continue;
    const positionMatch = raw.match(/^\s*(\d{1,2})\b/);
    const numbers = raw.match(/\d+/g)?.map(Number) || [];
    if (!positionMatch || numbers.length < 6) continue;
    const position = Number(positionMatch[1]);
    const [played, wins, gf, ga, points] = numbers.slice(-5);
    const draws = points - wins * 3;
    const losses = played - wins - draws;
    if (position < 1 || position > 12 || played < 0 || wins < 0 || draws < 0 || losses < 0) continue;
    result.push({ ...team, position, played, wins, draws, losses, gf, ga, gd: gf - ga, points });
  }
  return result.sort((a, b) => a.position - b.position);
}
function matchDateValue(value) {
  const text = String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime();
  const numeric = text.match(/(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})/);
  if (numeric) return new Date(Number(numeric[3]), Number(numeric[2]) - 1, Number(numeric[1])).getTime();
  const named = text.match(/(\d{1,2})\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(\d{4})/);
  if (!named) return NaN;
  const months = ["janvier","fevrier","mars","avril","mai","juin","juillet","aout","septembre","octobre","novembre","decembre"];
  return new Date(Number(named[3]), months.indexOf(named[2]), Number(named[1])).getTime();
}
function mergeStandingsWithNewMatches(baseStandings, matches) {
  const table = new Map(baseStandings.map(team => [team.name, { ...team }]));
  const ordered = matches.filter(match => match.score && table.has(match.home) && table.has(match.away))
    .map(match => ({ ...match, _date: matchDateValue(match.date) }));
  if (!ordered.length || ordered.some(match => !Number.isFinite(match._date))) return baseStandings;
  ordered.sort((a, b) => a._date - b._date);
  const totals = new Map(TEAMS.map(team => [team.name, 0]));
  for (const match of ordered) {
    totals.set(match.home, (totals.get(match.home) || 0) + 1);
    totals.set(match.away, (totals.get(match.away) || 0) + 1);
  }
  if (baseStandings.some(team => (totals.get(team.name) || 0) < team.played)) return baseStandings;
  const baselinePlayed = new Map(baseStandings.map(team => [team.name, team.played]));
  const processed = new Map(TEAMS.map(team => [team.name, 0]));
  for (const match of ordered) {
    const home = table.get(match.home), away = table.get(match.away);
    const alreadyInBaseline = processed.get(match.home) < baselinePlayed.get(match.home) ||
      processed.get(match.away) < baselinePlayed.get(match.away);
    processed.set(match.home, processed.get(match.home) + 1);
    processed.set(match.away, processed.get(match.away) + 1);
    if (alreadyInBaseline) continue;
    const [hg, ag] = match.score;
    home.played++; away.played++;
    home.gf += hg; home.ga += ag; away.gf += ag; away.ga += hg;
    if (hg > ag) { home.wins++; home.points += 3; away.losses++; }
    else if (hg < ag) { away.wins++; away.points += 3; home.losses++; }
    else { home.draws++; away.draws++; home.points++; away.points++; }
    home.gd = home.gf - home.ga; away.gd = away.gf - away.ga;
  }
  return [...table.values()].sort((a, b) =>
    b.points - a.points || b.gd - a.gd || b.gf - a.gf || b.wins - a.wins || a.name.localeCompare(b.name, "fr")
  ).map((team, index) => ({ ...team, position: index + 1 }));
}
export function getHensiesFoot24Matches(playedHtml, upcomingHtml) {
  const all = [...parseMatches(playedHtml || "", "played"), ...parseMatches(upcomingHtml || "", "upcoming")];
  const byKey = new Map();
  for (const match of all) {
    const isHome = match.home === "RUS Hensies", isAway = match.away === "RUS Hensies";
    if (!isHome && !isAway) continue;
    const opponent = isHome ? match.away : match.home;
    // Confirmed January 2027 fixtures supplied by the club.
    const confirmedJanuaryDates = {
      "Lessines Acren": "2027-01-09",
      "FC Enghien": "2027-01-16",
      "Baudour ASC": "2027-01-23"
    };
    const confirmedDate = confirmedJanuaryDates[opponent];
    const timestamp = confirmedDate ? matchDateValue(confirmedDate) : matchDateValue(match.date);
    if (!Number.isFinite(timestamp)) continue;
    const date = new Date(timestamp);
    const isoDate = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
    const key = isoDate + "|" + normalize(opponent);
    const previous = byKey.get(key);
    byKey.set(key, {
      id: "f24_" + isoDate.replace(/-/g, "") + "_" + normalize(opponent).slice(0, 24),
      date: isoDate, opponent, type: "championship", venue: isHome ? "Domicile" : "Extérieur",
      address: "", scoreUs: previous?.scoreUs ?? (match.score ? (isHome ? match.score[0] : match.score[1]) : null),
      scoreThem: previous?.scoreThem ?? (match.score ? (isHome ? match.score[1] : match.score[0]) : null), opponentLogo: ""
    });
  }
  return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date));
}
function buildStandings(matches) {
  const table = new Map(TEAMS.map(team => [team.name, { ...team, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 }]));
  for (const match of matches) {
    if (!match.score || !table.has(match.home) || !table.has(match.away)) continue;
    const home = table.get(match.home), away = table.get(match.away);
    const [hg, ag] = match.score;
    home.played++; away.played++;
    home.gf += hg; home.ga += ag; away.gf += ag; away.ga += hg;
    if (hg > ag) { home.wins++; home.points += 3; away.losses++; }
    else if (hg < ag) { away.wins++; away.points += 3; home.losses++; }
    else { home.draws++; away.draws++; home.points++; away.points++; }
  }
  return [...table.values()].map(team => ({ ...team, gd: team.gf - team.ga }))
    .sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf || b.wins - a.wins || a.name.localeCompare(b.name, "fr"));
}
function shortName(name) {
  return ({ "CS Pays Vert Ostiches-Ath": "CS Pays Vert", "RUS Hensies": "RUS Hensies", "Entente Mons Nord": "Mons Nord", "Exc. Bievene": "Bievene", "RFC Wiersien": "Wiersien", "AS Obigies": "Obigies", "JS Meslin Grand Marais": "JS Meslin", "AS Havinnes": "Havinnes", "FC Enghien": "FC Enghien", "Lessines Acren": "Lessines Acren", "Baudour ASC": "Baudour", "RSC Wasmes": "Wasmes" })[name] || name;
}
export default function LeagueStandings({ teamName }) {
  const [played, setPlayed] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [sourceStandings, setSourceStandings] = useState([]);
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("table");
  const [sourceCount, setSourceCount] = useState(0);
  async function refresh() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/foot24-division");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Erreur de synchronisation Foot24.");
      const html = payload.directLiveHtml || payload.html || "";
      const foot24PlayedHtml = payload.foot24PlayedHtml || payload.foot24Html || "";
      const foot24UpcomingHtml = payload.foot24UpcomingHtml || payload.foot24Html || "";
      const directLiveStandings = parseDirectLiveStandings(html);
      if (directLiveStandings.length !== 12) throw new Error("LeDirectLive a répondu, mais My Eleven n'a pas reconnu les 12 équipes du classement féminin (équipes reconnues : " + directLiveStandings.length + "/12).");
      const hensies = directLiveStandings.find(team => team.name === "RUS Hensies");
      if (!hensies || hensies.played < 1 || hensies.points < 1) {
        throw new Error("Le classement reçu ne contient pas de statistiques valides pour RUS Hensies. Synchronisation interrompue.");
      }
      const playedMatches = foot24PlayedHtml ? parseMatches(foot24PlayedHtml, "played") : [];
      const upcomingMatches = foot24UpcomingHtml ? parseMatches(foot24UpcomingHtml, "upcoming") : [];
      if (!foot24PlayedHtml || !foot24UpcomingHtml) {
        setError(payload.foot24Error || "Le classement officiel est chargé, mais les vues Foot24 des matchs joués et à venir ne sont pas disponibles.");
      } else if (!playedMatches.length && !upcomingMatches.length) {
        setError("Le classement officiel est chargé. Foot24 n'a fourni aucune rencontre exploitable pour Dames 2 Prov. A.");
      } else if (!playedMatches.length) {
        setError("Les prochaines rencontres Foot24 sont chargées, mais aucun résultat passé n'a pu être lu. Le classement officiel LeDirectLive est conservé.");
      } else {
        const matchCounts = new Map(TEAMS.map(team => [team.name, 0]));
        playedMatches.forEach(match => {
          if (matchCounts.has(match.home)) matchCounts.set(match.home, matchCounts.get(match.home) + 1);
          if (matchCounts.has(match.away)) matchCounts.set(match.away, matchCounts.get(match.away) + 1);
        });
        if (playedMatches.some(match => !Number.isFinite(matchDateValue(match.date)))) {
          setError("Les résultats Foot24 sont reçus, mais leurs dates ne sont pas toutes identifiables. Le classement officiel est conservé pour éviter un double comptage.");
        } else if (directLiveStandings.some(team => (matchCounts.get(team.name) || 0) < team.played)) {
          setError("L'historique Foot24 est incomplet pour cette division. Le classement officiel LeDirectLive est conservé jusqu'à ce que tous les matchs déjà comptabilisés puissent être identifiés.");
        }
      }
      setSourceStandings(directLiveStandings);
      setPlayed(playedMatches);
      setUpcoming(upcomingMatches);
      setUpdatedAt(payload.fetchedAt || new Date().toISOString());
      setSourceCount(hensies.played);
    } catch (e) {
      setError(e.message || "Impossible de charger le classement.");
    } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);
  const standings = useMemo(() => sourceStandings.length === 12 ? mergeStandingsWithNewMatches(sourceStandings, played) : [], [sourceStandings, played]);
  const recent = useMemo(() => played.slice(0, 10), [played]);
  const myPosition = standings.findIndex(team => team.name === "RUS Hensies") + 1;
  return <div style={{ maxWidth: 1120, margin: "0 auto", color: "#19334C" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
      <div>
        <p style={{ margin: "0 0 4px", color: "#0785B6", fontSize: 11, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase" }}>Championnat · Saison 2026–2027</p>
        <h1 style={{ margin: 0, fontSize: 27, fontWeight: 900, letterSpacing: -0.7 }}>Classement</h1>
        <p style={{ margin: "5px 0 0", color: "#8295A4", fontSize: 12 }}>{teamName || "RUS Hensies"} · Dames 2 Prov. A</p>
      </div>
      <button onClick={refresh} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 7, border: "1px solid #DCE7EF", background: "#fff", borderRadius: 10, padding: "9px 12px", color: "#29485F", fontWeight: 800, fontSize: 12, cursor: "pointer", opacity: loading ? .6 : 1 }}>
        <RefreshCw size={15} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} /> Actualiser
      </button>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
      <div style={{ padding: "10px 13px", borderRadius: 11, background: "#F1F6F9", minWidth: 105 }}><div style={{ color: "#8295A4", fontSize: 10, fontWeight: 800 }}>ÉQUIPES</div><b style={{ fontSize: 20 }}>{TEAMS.length}</b></div>
      <div style={{ padding: "10px 13px", borderRadius: 11, background: "#F1F6F9", minWidth: 105 }}><div style={{ color: "#8295A4", fontSize: 10, fontWeight: 800 }}>MATCHS JOUÉS (RUS)</div><b style={{ fontSize: 20 }}>{standings.find(team => team.name === "RUS Hensies")?.played ?? sourceCount}</b></div>
      <div style={{ padding: "10px 13px", borderRadius: 11, background: "#F1F6F9", minWidth: 105 }}><div style={{ color: "#8295A4", fontSize: 10, fontWeight: 800 }}>POSITION RUS</div><b style={{ fontSize: 20 }}>{myPosition || "—"}<small style={{ fontSize: 11, color: "#8295A4" }}> / 12</small></b></div>
    </div>
    {error && <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: 12, borderRadius: 11, background: "#FFF4F2", color: "#A8322A", fontSize: 12, marginBottom: 13 }}><AlertCircle size={17} style={{ flexShrink: 0 }} /><span>{error}</span></div>}
    <div style={{ display: "flex", gap: 6, padding: 4, background: "#EEF3F6", borderRadius: 11, width: "fit-content", marginBottom: 13 }}>
      {[["table", "Classement"], ["results", "Résultats"], ["upcoming", "À venir"]].map(([key, label]) => <button key={key} onClick={() => setTab(key)} style={{ border: 0, borderRadius: 8, padding: "8px 12px", background: tab === key ? "#fff" : "transparent", color: tab === key ? "#19334C" : "#7A8E9E", fontWeight: 800, fontSize: 11, cursor: "pointer", boxShadow: tab === key ? "0 1px 4px rgba(20,40,60,.08)" : "none" }}>{label}</button>)}
    </div>
    {loading && !sourceStandings.length ? <div style={{ padding: 30, textAlign: "center", color: "#8295A4" }}><RefreshCw size={20} /> <p>Récupération du classement officiel et des résultats Foot24…</p></div> :
      tab === "table" ? sourceStandings.length !== 12 ? <div style={{ padding: 22, background: "#FFF8EE", border: "1px solid #F3DFC0", borderRadius: 14, color: "#805B24", fontSize: 13, lineHeight: 1.5 }}>Le classement officiel n'a pas pu être lu intégralement depuis LeDirectLive. Aucun point fictif n'est affiché.</div> : <div style={{ background: "#fff", border: "1px solid #E2EAF0", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ padding: "13px 15px", borderBottom: "1px solid #EDF1F4", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}><b style={{ fontSize: 13 }}>Dames 2 Prov. A</b><span style={{ fontSize: 10, color: "#8295A4" }}>3 pts victoire · 1 pt nul</span></div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 0, tableLayout: "auto", fontSize: 11 }}>
          <thead><tr style={{ background: "#F7F9FA", color: "#8295A4", textAlign: "center" }}>{["#", "Équipe", "MJ", "Pts", "Bilan", "Diff"].map(label => <th key={label} style={{ padding: "10px 5px", fontSize: 10, fontWeight: 900, whiteSpace: "nowrap" }}>{label}</th>)}</tr></thead>
          <tbody>{standings.map((team, index) => <tr key={team.name} style={{ background: team.name === "RUS Hensies" ? "#EAF7FC" : "#fff", borderTop: "1px solid #EDF1F4", fontWeight: team.name === "RUS Hensies" ? 900 : 600 }}>
            <td style={{ padding: "11px 5px", textAlign: "center", color: index < 3 ? "#0785B6" : "#8295A4", whiteSpace: "nowrap" }}>{team.position || index + 1}</td>
            <td style={{ padding: "11px 6px", whiteSpace: "nowrap", minWidth: 0 }}>{team.name}{team.name === "RUS Hensies" && <span style={{ marginLeft: 4, fontSize: 8, color: "#0785B6" }}>MON ÉQUIPE</span>}</td>
            <td style={{ padding: "11px 5px", textAlign: "center", fontVariantNumeric: "tabular-nums", color: "#61788A" }}>{team.played}</td>
            <td style={{ padding: "11px 5px", textAlign: "center", fontVariantNumeric: "tabular-nums", color: "#19334C", fontWeight: 900 }}>{team.points}</td>
            <td style={{ padding: "11px 5px", textAlign: "center", fontVariantNumeric: "tabular-nums", color: "#61788A", whiteSpace: "nowrap" }}>{team.wins}-{team.draws}-{team.losses}</td>
            <td style={{ padding: "11px 5px", textAlign: "center", fontVariantNumeric: "tabular-nums", color: "#61788A" }}>{team.gd > 0 ? "+" + team.gd : team.gd}</td>
          </tr>)}</tbody>
        </table></div>
      </div> :
      tab === "results" ? <div style={{ display: "grid", gap: 8 }}>{recent.map((match, index) => <div key={match.key} style={{ background: "#fff", border: "1px solid #E2EAF0", borderRadius: 11, padding: "11px 13px", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, fontWeight: match.home === "RUS Hensies" ? 900 : 650, textAlign: "right" }}>{shortName(match.home)}</span><b style={{ fontSize: 14, background: "#F0F4F7", borderRadius: 8, padding: "6px 9px", fontVariantNumeric: "tabular-nums" }}>{match.score?.[0]} - {match.score?.[1]}</b><span style={{ fontSize: 11, fontWeight: match.away === "RUS Hensies" ? 900 : 650 }}>{shortName(match.away)}</span>
      </div>)}</div> :
      <div style={{ display: "grid", gap: 8 }}>{upcoming.slice(0, 20).map(match => <div key={match.key} style={{ background: "#fff", border: "1px solid #E2EAF0", borderRadius: 11, padding: "11px 13px", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, fontWeight: match.home === "RUS Hensies" ? 900 : 650, textAlign: "right" }}>{shortName(match.home)}</span><span style={{ fontSize: 10, color: "#8295A4" }}>{match.date || "À venir"}</span><span style={{ fontSize: 11, fontWeight: match.away === "RUS Hensies" ? 900 : 650 }}>{shortName(match.away)}</span>
      </div>)}
      {!upcoming.length && <p style={{ color: "#8295A4", fontSize: 12 }}>Le calendrier des prochaines rencontres sera affiché dès que Foot24 publiera les affiches.</p>}</div>}
    <div style={{ marginTop: 14, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", color: "#8295A4", fontSize: 10 }}>
      <span>{updatedAt ? "Mis à jour le " + new Date(updatedAt).toLocaleString("fr-BE") : "Source : LeDirectLive"}</span>
      <a href="https://ledirectlive.be/classements?province=hai" target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#0785B6", textDecoration: "none", fontWeight: 800 }}>Voir LeDirectLive <ExternalLink size={12} /></a>
    </div>
    <p style={{ margin: "8px 0 0", color: "#A0AEB9", fontSize: 10, lineHeight: 1.45 }}>Classement officiel LeDirectLive, actualisé avec les nouveaux résultats Foot24.</p>
  </div>;
}