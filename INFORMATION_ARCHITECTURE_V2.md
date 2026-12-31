# My Eleven — Information architecture & wireframes (v2)

## Product principle
Organize the product around the coach's recurring jobs, not around the history of feature additions. The primary loop is: understand the team → prepare the next match → run the week → develop players → communicate → administer the club.

## Navigation sitemap

### Coach workspace
1. **Vue d'ensemble**
   - Tableau de bord
   - Prochain rendez-vous / prochain match
   - Présences à confirmer
   - Résultats récents
   - Activité de l'équipe
2. **Jour de match**
   - Matchs (liste, résultats, détails)
   - Préparation de match (convocation, composition, feuille de match)
   - Calendrier (matchs + entraînements)
   - Présences
3. **Mon équipe**
   - Effectif
   - Profils joueurs
   - Carrière / statistiques individuelles
4. **Vie du club**
   - Annonces
   - Objectif collectif
   - Vacances / disponibilités
5. **Développement**
   - Programme physique
   - Bibliothèque d'exercices / séances
   - Défis
6. **Administration**
   - Paramètres de l'équipe
   - Membres, accès, abonnement (selon les droits existants)

### Player workspace
1. **Vue d'ensemble** — dashboard
2. **Jour de match** — matchs, calendrier
3. **Mon équipe** — carrière / progression
4. **Vie du club** — annonces, objectif collectif, vacances
5. **Développement** — programme physique, défis

## Match preparation: target IA
Match detail should become a dedicated preparation workspace with a persistent match context header and clear phases:
- **Vue d'ensemble**: date, venue, opponent, status, key readiness indicators.
- **Convocation**: player selection, position filters, attendance context, publish status.
- **Composition**: formation, pitch, starters, substitutes, unassigned players, drag-and-drop assignment.
- **Consignes**: tactical notes and match plan (only if data model is introduced later).
- **Feuille de match**: after match, score, events and statistics.

Do not create a new database model for this visual pass. Preserve existing lineup/convocation storage and permissions; future tabs requiring new fields must be explicitly scoped as a separate backend change.

## Wireframe A — dashboard (desktop)
- Header: page title, date, team switcher, profile.
- Primary row: large next-match tile (6 columns), compact month calendar (3 columns), attendance snapshot (3 columns).
- Secondary row: recent results (4), squad availability (4), team activity / announcements (4).
- Bottom row: collective goal, upcoming training, quick actions.
- Mobile: next match full width, two-column metrics, compact calendar below; no oversized calendar.

## Wireframe B — calendar
- Compact month navigator with 7-column grid and small day cells.
- Legend uses small status dots, never full-cell fills.
- Event agenda/list sits beside the month on desktop and below it on mobile.
- Selected date highlights with pale cyan surface and dark-blue text.
- The dashboard uses the exact same calendar component in compact mode.

## Wireframe C — match preparation
- Wide modal/page canvas (desktop 900–1100px) with persistent opponent/date/venue context.
- Phase tabs: Résumé · Convocation · Composition · Résultat.
- Convocation: selection summary + search/filter toolbar + dense player tiles + sticky publish action.
- Composition: left tactical pitch (about 58%), right squad rail (about 42%); formation picker and player count above; selected player detail/bench in right rail; drag player onto slot; slot selection remains keyboard accessible.
- Mobile: pitch first, roster/bench below, full-width sticky save action.

## Visual rules
- No pure-black surfaces. Use midnight/navy (#10243A) for selected high-contrast elements, slate-blue (#19334C) for depth, canvas (#EEF2F7), white surfaces, cyan (#00A9E8) only as interaction accent.
- Dense but legible: 12px minimum for supporting text; 8px spacing scale; compact calendar cells.
- Use semantic color sparingly: green for success, amber for attention, coral for destructive states.
- Do not use cyan as a large surface fill; use pale cyan for selection and cyan for focus/markers.
- One shared component for each repeated concept (calendar, player row, status badge, match header).

## Current implementation status
- Navigation sections reorganized for coach and player.
- Shared calendar component compacted and reused on dashboard and calendar page.
- Match modal widened and match-preparation composition arranged as a two-column coach workspace.
- Convocation selection and player filtering retained.
- Existing Supabase schemas and access rules unchanged.
- Remaining implementation: full drag/drop and dedicated substitutes area; replace all inline legacy color literals in every page; test role-based routes, keyboard and mobile; confirm visual output against Vercel Preview.
