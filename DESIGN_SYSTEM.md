# My Eleven — Hybrid Bento Design System

## Product direction
Hybrid interface: dark, high-contrast navigation and selected high-value moments; light, calm management surfaces for operational work. Dense information architecture with compact controls, clear grouping and responsive Bento composition.

## Foundations

### Color
| Token | Value | Use |
|---|---|---|
| midnight | #081626 | Navigation, high-emphasis surfaces |
| deep-surface | #10243A | Dark panels and contrast surfaces |
| electric-cyan | #00A9E8 | Primary action, selected state, data highlight |
| sky | #43C8EF | Secondary accent |
| canvas | #EEF2F7 | Application background |
| surface | #FFFFFF | Cards and forms |
| text-primary | #10243A | Main text |
| text-secondary | #526579 | Supporting text |
| muted | #8192A5 | Metadata |
| line | #E2E9F1 | Dividers and borders |
| success | #37C98B | Positive status |
| warning | #F5B942 | Attention |
| danger | #F05B62 | Error / absence |
| info | #8C83F6 | Informational status |

### Typography
- Display / page headings: Manrope 700–800.
- Interface / body / data: DM Sans 400–700.
- Use tabular numerals for scores, dates and metrics.
- Keep labels short, sentence case, and avoid all-caps except compact metadata.

### Geometry and density
- 8px spacing base.
- Bento gaps: 12px desktop, 9px mobile.
- Large cards: 22px radius; standard cards: 18px; controls: 11–14px.
- Dense layouts should use hierarchy and grouping, not reduce body text below 12px.
- Desktop: 12-column composition; tablet: 6 columns; mobile: 2 columns with priority cards spanning full width.

## Navigation
- Dark navy sidebar; cyan selected item.
- Group navigation by daily operations, team content and administration.
- Mobile uses bottom navigation for frequent destinations and the existing overflow drawer for secondary destinations.
- Keep coach and player permissions and route visibility unchanged.

## Component patterns
- **Hero / next event**: one primary operational item, date, opponent/session, key CTA.
- **Metric tile**: label, tabular value, delta/context; color only when semantic.
- **Roster tile**: number, avatar, name, position, compact performance row.
- **Match tile**: home/away identity, competition/date, score or preparation status.
- **Attendance tile**: present/absent/pending counts and quick action.
- **Calendar tile**: compact month/week view, visible event markers.
- **Activity / announcement tile**: title, date, short preview, destination.
- **Tactical pitch**: green field, high-contrast player markers, accessible slot selection.
- **Form controls**: 44px minimum touch target where practical, visible focus ring, clear labels and validation.
- **Modal**: sticky header, scrollable body, close affordance and mobile bottom-sheet behavior.

## Interaction states
- Hover: subtle lift and border tint, never scale the content.
- Focus-visible: 3px cyan translucent ring.
- Selected: cyan accent with adequate contrast.
- Disabled: reduced contrast and no hover affordance.
- Loading: preserve layout dimensions with skeletons.
- Reduced motion: honor prefers-reduced-motion.

## Accessibility and responsive
- Do not use color as the only status cue; include text/icon labels.
- Keep keyboard focus visible.
- Respect reduced motion.
- Maintain readable contrast for muted text.
- On small screens preserve two-column metric tiles, but let tables and tactical controls scroll or reflow rather than compress.

## Implementation boundary
This initial integration adds the visual foundation as an additive stylesheet imported by main.jsx. It deliberately leaves App.jsx, Supabase queries, authentication, team membership, subscription/payment logic and existing page workflows untouched. It is the first visual-system pass, not a claim that every page has been individually redesigned or that production deployment has occurred.

## Review checklist
- [ ] `npm run build`
- [ ] Coach and player roles
- [ ] Authentication, invite codes and PIN flows
- [ ] Team switcher and subscription gate
- [ ] Dashboard, matches, roster, training, attendance
- [ ] Career, physical programme, collective goal, challenges
- [ ] Announcements, vacations, sessions, settings
- [ ] Mobile navigation and modal behavior
- [ ] Contrast, keyboard focus and reduced motion
