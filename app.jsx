import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Home, CalendarDays, Users, Activity, Target, Plane, ClipboardCheck,
  BookOpen, Flame, Shield, LogOut, Plus, X, Pencil, Trash2, Search,
  ChevronRight, ChevronLeft, Check, MapPin, Phone, Mail, Clock,
  Footprints, Star, Trophy, ShieldCheck, UserCircle2, Settings,
  AlertCircle, CheckCircle2, XCircle, MinusCircle, Menu, ArrowRight,
} from "lucide-react";

/* ============================================================
   STORAGE HELPERS
   ============================================================ */
const SKEY = {
  trainings: "trainings",
  players: "players",
  weeklyGoals: "weekly_goals",
  kmLogs: "km_logs",
  collectiveGoal: "collective_goal",
  attendanceConfirm: "attendance_confirm",
  attendanceHistory: "attendance_history",
  vacations: "vacations",
  sessions: "sessions",
  challenges: "challenges",
  challengeCompletions: "challenge_completions",
  currentUser: "current_user",
};

async function storageGet(key, fallback, shared = true) {
  try {
    const res = await window.storage.get(key, shared);
    if (!res) return fallback;
    return JSON.parse(res.value);
  } catch (e) {
    return fallback;
  }
}

async function storageSet(key, value, shared = true) {
  try {
    await window.storage.set(key, JSON.stringify(value), shared);
  } catch (e) {
    console.error("storage set failed", key, e);
  }
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/* ============================================================
   SEED DATA
   ============================================================ */
const SEED_PLAYERS = [
  { id: "p1", firstName: "Liam", lastName: "Dubois", number: 7, position: "Attaquant", birthYear: 2012, foot: "Droit", parentPhone: "0470 12 34 56", email: "liam.dubois@example.com", photo: "" },
  { id: "p2", firstName: "Noah", lastName: "Lambert", number: 1, position: "Gardien", birthYear: 2012, foot: "Droit", parentPhone: "0471 22 11 09", email: "noah.lambert@example.com", photo: "" },
  { id: "p3", firstName: "Adam", lastName: "Petit", number: 4, position: "Défenseur", birthYear: 2013, foot: "Gauche", parentPhone: "0472 33 44 55", email: "adam.petit@example.com", photo: "" },
  { id: "p4", firstName: "Mehdi", lastName: "Bensaid", number: 8, position: "Milieu", birthYear: 2012, foot: "Droit", parentPhone: "0473 99 88 77", email: "mehdi.bensaid@example.com", photo: "" },
  { id: "p5", firstName: "Tom", lastName: "Wauters", number: 5, position: "Défenseur", birthYear: 2013, foot: "Droit", parentPhone: "0474 65 43 21", email: "tom.wauters@example.com", photo: "" },
  { id: "p6", firstName: "Ines", lastName: "Marchal", number: 10, position: "Milieu", birthYear: 2012, foot: "Gauche", parentPhone: "0475 11 22 33", email: "ines.marchal@example.com", photo: "" },
];

const POSITIONS = ["Gardien", "Défenseur", "Milieu", "Attaquant"];
const POS_SHORT = { "Gardien": "G", "Défenseur": "D", "Milieu": "M", "Attaquant": "A" };
const THEMES_SEANCE = ["Conservation", "Pressing", "Finition", "Transitions", "Jeu de tete", "Physique", "Infiltration", "Empêcher la finition"];

function isoToday() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function fmtDateLong(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });
}
function fmtDateShort(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("fr-BE", { day: "2-digit", month: "short" });
}
function weekKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset * 7);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function seedTrainings() {
  const today = isoToday();
  return [
    { id: uid("tr"), date: addDays(today, 2), time: "18:00", field: "Terrain A", address: "Rue du Stade 12, Charleroi", info: "Travail technique + match", gear: "Crampons, protege-tibias, gourde" },
    { id: uid("tr"), date: addDays(today, 4), time: "18:00", field: "Terrain B", address: "Rue du Stade 12, Charleroi", info: "Preparation physique", gear: "Crampons, gourde, k-way si pluie" },
    { id: uid("tr"), date: addDays(today, 9), time: "10:00", field: "Terrain A", address: "Rue du Stade 12, Charleroi", info: "Match amical U15", gear: "Maillot exterieur, protege-tibias" },
  ];
}

function seedSessions() {
  return [
    { id: uid("se"), title: "Pressing haut 1-4-3-3", theme: "Pressing", duration: 60, nbPlayers: 14, field: "Terrain A", material: "16 plots, 4 chasubles, 6 ballons", description: "Bloc mediane qui declenche le pressing sur passe laterale, sortie de press coordonnee sur les ailes.", notes: "Insister sur les distances entre lignes." },
    { id: uid("se"), title: "Conservation en losange", theme: "Conservation", duration: 45, nbPlayers: 12, field: "Terrain B", material: "8 plots, 4 chasubles", description: "Rondo a theme avec 2 touches max, progression vers jeu a 3 lignes.", notes: "Variante: 1 touche pour les U15 avances." },
    { id: uid("se"), title: "Finition centres", theme: "Finition", duration: 30, nbPlayers: 10, field: "Terrain A", material: "10 ballons, 2 petits buts", description: "Ateliers de centres tendus et reprises de volee, alternance ailier gauche / droit.", notes: "" },
  ];
}

function seedChallenges() {
  const wk = weekKey(0);
  return [
    { id: uid("ch"), week: wk, title: "100 jongles", description: "Realiser 100 jongles consecutifs (au sol autorise une fois)." },
    { id: uid("ch"), week: wk, title: "10 sprints", description: "10 sprints de 20m a vitesse maximale, recuperation complete entre chaque." },
  ];
}

/* ============================================================
   SMALL UI PRIMITIVES
   ============================================================ */
function ProgressBar({ value, max, height = 10, tone = "green" }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const toneColor = tone === "gold" ? "var(--accent-gold)" : "var(--pitch-light)";
  return (
    <div style={{ width: "100%", background: "rgba(255,255,255,0.08)", borderRadius: 999, height, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: toneColor, borderRadius: 999, transition: "width 0.5s ease" }} />
    </div>
  );
}

function Badge({ children, tone = "default" }) {
  const styles = {
    default: { background: "rgba(255,255,255,0.08)", color: "#C9D4CC" },
    present: { background: "rgba(94,196,124,0.16)", color: "#7BDB9C" },
    absent: { background: "rgba(224,90,90,0.16)", color: "#F09595" },
    waiting: { background: "rgba(229,176,67,0.16)", color: "#F0C766" },
    excused: { background: "rgba(229,176,67,0.16)", color: "#F0C766" },
    gold: { background: "rgba(229,176,67,0.18)", color: "#F0C766" },
  };
  return (
    <span style={{
      ...styles[tone], fontSize: 12, fontWeight: 600, padding: "3px 9px",
      borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

function Card({ children, style, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--surface)", border: "1px solid var(--line)",
        borderRadius: 14, padding: "18px 20px", cursor: onClick ? "pointer" : "default",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, subtitle, action }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {Icon && (
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(94,196,124,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={19} color="var(--pitch-light)" />
          </div>
        )}
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: 0.2 }}>{title}</h1>
          {subtitle && <p style={{ margin: "2px 0 0", color: "var(--text-dim)", fontSize: 13.5 }}>{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", size = "md", style, type = "button", disabled }) {
  const base = {
    fontFamily: "var(--font-ui)", fontWeight: 600, border: "none", cursor: disabled ? "not-allowed" : "pointer",
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7,
    borderRadius: 9, transition: "all 0.15s ease", opacity: disabled ? 0.5 : 1,
  };
  const sizes = { sm: { padding: "6px 12px", fontSize: 12.5 }, md: { padding: "9px 16px", fontSize: 13.5 }, lg: { padding: "12px 22px", fontSize: 14.5 } };
  const variants = {
    primary: { background: "var(--pitch-light)", color: "#08130C" },
    gold: { background: "var(--accent-gold)", color: "#241A04" },
    ghost: { background: "transparent", color: "var(--text)", border: "1px solid var(--line)" },
    danger: { background: "rgba(224,90,90,0.14)", color: "#F09595", border: "1px solid rgba(224,90,90,0.3)" },
    subtle: { background: "rgba(255,255,255,0.06)", color: "var(--text)" },
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} style={{ ...base, ...sizes[size], ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

function Modal({ title, onClose, children, width = 480 }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(5,10,7,0.72)", zIndex: 200,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 16,
          width: "100%", maxWidth: width, maxHeight: "88vh", overflowY: "auto", padding: 24,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, margin: 0, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 8, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-dim)" }}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12.5, color: "var(--text-dim)", marginBottom: 6, fontWeight: 600 }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid var(--line)",
  borderRadius: 8, padding: "9px 12px", color: "var(--text)", fontSize: 13.5, fontFamily: "var(--font-ui)",
  outline: "none", boxSizing: "border-box",
};

function Input(props) { return <input {...props} style={{ ...inputStyle, ...(props.style || {}) }} />; }
function Select(props) { return <select {...props} style={{ ...inputStyle, ...(props.style || {}) }} />; }
function TextArea(props) { return <textarea {...props} style={{ ...inputStyle, resize: "vertical", minHeight: 70, ...(props.style || {}) }} />; }

function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 20px", color: "var(--text-dim)" }}>
      <Icon size={30} style={{ opacity: 0.5, marginBottom: 10 }} />
      <p style={{ fontWeight: 600, color: "var(--text)", margin: "0 0 4px", fontSize: 15 }}>{title}</p>
      <p style={{ fontSize: 13, margin: "0 0 16px" }}>{body}</p>
      {action}
    </div>
  );
}

function Avatar({ player, size = 36 }) {
  const initials = `${player.firstName?.[0] || ""}${player.lastName?.[0] || ""}`.toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: "linear-gradient(160deg, #1B5E3A, #103823)",
      border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.36, fontWeight: 700, color: "#CFE8D8", flexShrink: 0, fontFamily: "var(--font-display)",
    }}>
      {initials}
    </div>
  );
}

/* ============================================================
   LOGIN SCREEN
   ============================================================ */
function LoginScreen({ players, onLogin }) {
  const [mode, setMode] = useState(null); // 'coach' | 'player'
  const [selectedPlayerId, setSelectedPlayerId] = useState("");

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "radial-gradient(ellipse at top, #0F2419 0%, #070D09 60%)", padding: 20,
    }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 58, height: 58, borderRadius: 14, background: "linear-gradient(160deg, #2E8B57, #14492C)",
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
            border: "1px solid rgba(255,255,255,0.12)",
          }}>
            <Shield size={28} color="#E9F5EC" strokeWidth={1.8} />
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, color: "#fff", margin: "0 0 4px", fontWeight: 800, letterSpacing: 0.3 }}>
            FC Vacresse U15
          </h1>
          <p style={{ color: "#8FA899", fontSize: 13.5, margin: 0 }}>My Onze</p>
        </div>

        {!mode && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <button
              onClick={() => setMode("coach")}
              style={{
                background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14,
                padding: "18px 20px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left",
              }}
            >
              <div style={{ width: 42, height: 42, borderRadius: 10, background: "rgba(229,176,67,0.14)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <ClipboardCheck size={20} color="#F0C766" />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ color: "#fff", fontWeight: 700, margin: 0, fontSize: 15 }}>Espace coach</p>
                <p style={{ color: "#8FA899", fontSize: 12.5, margin: "2px 0 0" }}>Gestion complete de l'equipe</p>
              </div>
              <ChevronRight size={18} color="#5A7A66" />
            </button>
            <button
              onClick={() => setMode("player")}
              style={{
                background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14,
                padding: "18px 20px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left",
              }}
            >
              <div style={{ width: 42, height: 42, borderRadius: 10, background: "rgba(94,196,124,0.14)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <UserCircle2 size={20} color="#7BDB9C" />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ color: "#fff", fontWeight: 700, margin: 0, fontSize: 15 }}>Espace joueur</p>
                <p style={{ color: "#8FA899", fontSize: 12.5, margin: "2px 0 0" }}>Mon calendrier, mes objectifs</p>
              </div>
              <ChevronRight size={18} color="#5A7A66" />
            </button>
          </div>
        )}

        {mode === "coach" && (
          <Card style={{ background: "var(--surface)" }}>
            <p style={{ color: "#8FA899", fontSize: 13, margin: "0 0 16px" }}>Connexion a l'espace coach.</p>
            <Btn variant="gold" size="lg" style={{ width: "100%" }} onClick={() => onLogin({ role: "coach" })}>
              Entrer dans l'espace coach <ArrowRight size={15} />
            </Btn>
            <button onClick={() => setMode(null)} style={{ background: "none", border: "none", color: "#5A7A66", fontSize: 12.5, marginTop: 14, cursor: "pointer", width: "100%" }}>
              ← Retour
            </button>
          </Card>
        )}

        {mode === "player" && (
          <Card style={{ background: "var(--surface)" }}>
            <p style={{ color: "#8FA899", fontSize: 13, margin: "0 0 16px" }}>Choisis ton profil pour continuer.</p>
            <Select value={selectedPlayerId} onChange={(e) => setSelectedPlayerId(e.target.value)} style={{ marginBottom: 14 }}>
              <option value="">Selectionner un joueur</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
              ))}
            </Select>
            <Btn
              variant="primary" size="lg" style={{ width: "100%" }}
              disabled={!selectedPlayerId}
              onClick={() => onLogin({ role: "player", playerId: selectedPlayerId })}
            >
              Entrer <ArrowRight size={15} />
            </Btn>
            <button onClick={() => setMode(null)} style={{ background: "none", border: "none", color: "#5A7A66", fontSize: 12.5, marginTop: 14, cursor: "pointer", width: "100%" }}>
              ← Retour
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   NAVIGATION
   ============================================================ */
const NAV_COACH = [
  { id: "dashboard", label: "Tableau de bord", icon: Home },
  { id: "calendar", label: "Calendrier", icon: CalendarDays },
  { id: "physical", label: "Programme physique", icon: Activity },
  { id: "collective", label: "Objectif collectif", icon: Target },
  { id: "roster", label: "Effectif", icon: Users },
  { id: "vacations", label: "Vacances", icon: Plane },
  { id: "attendance", label: "Presences", icon: ClipboardCheck },
  { id: "sessions", label: "Seances", icon: BookOpen },
  { id: "challenges", label: "Defis", icon: Flame },
];
const NAV_PLAYER = [
  { id: "dashboard", label: "Tableau de bord", icon: Home },
  { id: "calendar", label: "Calendrier", icon: CalendarDays },
  { id: "physical", label: "Programme physique", icon: Activity },
  { id: "collective", label: "Objectif collectif", icon: Target },
  { id: "vacations", label: "Mes vacances", icon: Plane },
  { id: "challenges", label: "Defis", icon: Flame },
];

function Sidebar({ role, currentPlayer, page, setPage, onLogout, mobileOpen, setMobileOpen }) {
  const items = role === "coach" ? NAV_COACH : NAV_PLAYER;
  return (
    <>
      {mobileOpen && (
        <div onClick={() => setMobileOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 90, display: "none" }} className="mobile-overlay" />
      )}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "20px 18px 22px" }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: "linear-gradient(160deg, #2E8B57, #14492C)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Shield size={18} color="#E9F5EC" strokeWidth={1.8} />
          </div>
          <div style={{ overflow: "hidden" }}>
            <p style={{ color: "#fff", fontWeight: 700, fontSize: 14, margin: 0, fontFamily: "var(--font-display)" }}>FC Vacresse</p>
            <p style={{ color: "#5A7A66", fontSize: 11, margin: 0 }}>U15</p>
          </div>
        </div>

        <nav style={{ flex: 1, padding: "0 10px", overflowY: "auto" }}>
          {items.map((it) => {
            const Icon = it.icon;
            const active = page === it.id;
            return (
              <button
                key={it.id}
                onClick={() => { setPage(it.id); setMobileOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 11, width: "100%", textAlign: "left",
                  padding: "10px 12px", borderRadius: 9, border: "none", cursor: "pointer", marginBottom: 2,
                  background: active ? "rgba(94,196,124,0.14)" : "transparent",
                  color: active ? "#7BDB9C" : "#A9BFAF", fontSize: 13.5, fontWeight: active ? 700 : 500,
                  fontFamily: "var(--font-ui)",
                }}
              >
                <Icon size={17} strokeWidth={active ? 2.1 : 1.8} />
                {it.label}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 14, borderTop: "1px solid var(--line)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "0 4px" }}>
            {role === "coach" ? (
              <>
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: "rgba(229,176,67,0.16)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <ClipboardCheck size={16} color="#F0C766" />
                </div>
                <div style={{ overflow: "hidden" }}>
                  <p style={{ color: "#fff", fontSize: 13, margin: 0, fontWeight: 600 }}>Coach</p>
                  <p style={{ color: "#5A7A66", fontSize: 11, margin: 0 }}>Acces complet</p>
                </div>
              </>
            ) : currentPlayer ? (
              <>
                <Avatar player={currentPlayer} size={34} />
                <div style={{ overflow: "hidden" }}>
                  <p style={{ color: "#fff", fontSize: 13, margin: 0, fontWeight: 600, whiteSpace: "nowrap" }}>{currentPlayer.firstName} {currentPlayer.lastName}</p>
                  <p style={{ color: "#5A7A66", fontSize: 11, margin: 0 }}>#{currentPlayer.number} · {currentPlayer.position}</p>
                </div>
              </>
            ) : null}
          </div>
          <button onClick={onLogout} style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "9px 12px", borderRadius: 9, border: "1px solid var(--line)", background: "transparent", color: "#A9BFAF", fontSize: 13, cursor: "pointer" }}>
            <LogOut size={15} /> Changer de profil
          </button>
        </div>
      </aside>
    </>
  );
}

function MobileTopbar({ title, onMenuClick }) {
  return (
    <div className="mobile-topbar">
      <button onClick={onMenuClick} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
        <Menu size={18} />
      </button>
      <p style={{ color: "#fff", fontWeight: 700, fontSize: 15, margin: 0, fontFamily: "var(--font-display)" }}>{title}</p>
      <div style={{ width: 36 }} />
    </div>
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function DashboardPage({ role, currentPlayer, state, goTo }) {
  const { trainings, players, weeklyGoals, kmLogs, collectiveGoal, attendanceConfirm, challenges, challengeCompletions } = state;

  const upcoming = useMemo(() => {
    const today = isoToday();
    return [...trainings].filter((t) => t.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  }, [trainings]);

  const confirmCounts = useMemo(() => {
    if (!upcoming) return { present: 0, absent: 0, waiting: 0 };
    let present = 0, absent = 0, waiting = 0;
    players.forEach((p) => {
      const v = attendanceConfirm[`${upcoming.id}_${p.id}`];
      if (v === "present") present++; else if (v === "absent") absent++; else waiting++;
    });
    return { present, absent, waiting };
  }, [upcoming, players, attendanceConfirm]);

  const wk = weekKey(0);
  const goal = weeklyGoals.find((g) => g.week === wk);
  const myKm = currentPlayer && goal ? (kmLogs[`${wk}_${currentPlayer.id}`] || 0) : 0;

  const collectiveTotal = useMemo(() => {
    return Object.entries(kmLogs).filter(([k]) => k.startsWith(wk + "_")).reduce((s, [, v]) => s + v, 0);
  }, [kmLogs, wk]);

  const myConfirmStatus = currentPlayer && upcoming ? attendanceConfirm[`${upcoming.id}_${currentPlayer.id}`] : null;
  const weekChallenges = challenges.filter((c) => c.week === wk);

  return (
    <div>
      <SectionTitle
        icon={Home}
        title={role === "coach" ? "Tableau de bord" : `Salut ${currentPlayer?.firstName || ""}`}
        subtitle={fmtDateLong(isoToday())}
      />

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <Card onClick={() => goTo("calendar")} style={{ background: "linear-gradient(135deg, rgba(46,139,87,0.16), var(--surface))" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ color: "var(--text-dim)", fontSize: 12, margin: "0 0 6px", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>Prochain entrainement</p>
              {upcoming ? (
                <>
                  <p style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, margin: "0 0 4px", textTransform: "capitalize" }}>{fmtDateLong(upcoming.date)}</p>
                  <p style={{ color: "var(--text-dim)", fontSize: 13, margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
                    <Clock size={13} /> {upcoming.time} <span style={{ opacity: 0.4 }}>·</span> <MapPin size={13} /> {upcoming.field}
                  </p>
                </>
              ) : (
                <p style={{ color: "var(--text-dim)", fontSize: 13.5 }}>Aucun entrainement planifie.</p>
              )}
            </div>
            <CalendarDays size={22} color="var(--pitch-light)" />
          </div>
          {upcoming && role === "coach" && (
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <Badge tone="present"><CheckCircle2 size={12} /> {confirmCounts.present} presents</Badge>
              <Badge tone="absent"><XCircle size={12} /> {confirmCounts.absent} absents</Badge>
              <Badge tone="waiting"><MinusCircle size={12} /> {confirmCounts.waiting} en attente</Badge>
            </div>
          )}
          {upcoming && role === "player" && (
            <div style={{ marginTop: 14 }}>
              {myConfirmStatus ? (
                <Badge tone={myConfirmStatus === "present" ? "present" : "absent"}>
                  {myConfirmStatus === "present" ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                  {myConfirmStatus === "present" ? "Tu as confirme ta presence" : "Tu as signale ton absence"}
                </Badge>
              ) : (
                <Badge tone="waiting"><MinusCircle size={12} /> Reponse en attente — clique pour confirmer</Badge>
              )}
            </div>
          )}
        </Card>

        <Card onClick={() => goTo("physical")}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <p style={{ color: "var(--text-dim)", fontSize: 12, margin: "0 0 6px", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
                {role === "coach" ? "Objectif physique de la semaine" : "Mon objectif de la semaine"}
              </p>
              <p style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, margin: 0 }}>
                {goal ? `${goal.targetKm} km` : "Aucun objectif"}
              </p>
            </div>
            <Footprints size={22} color="var(--pitch-light)" />
          </div>
          {role === "player" && goal && (
            <>
              <ProgressBar value={myKm} max={goal.targetKm} />
              <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "8px 0 0" }}>{myKm} / {goal.targetKm} km parcourus</p>
            </>
          )}
          {role === "coach" && goal && (
            <p style={{ fontSize: 12.5, color: "var(--text-dim)", margin: 0 }}>{players.length} joueurs concernes cette semaine.</p>
          )}
        </Card>
      </div>

      <Card onClick={() => goTo("collective")} style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <p style={{ color: "var(--text-dim)", fontSize: 12, margin: 0, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>Objectif collectif de la semaine</p>
          <Trophy size={17} color="var(--accent-gold)" />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800 }}>{Math.round(collectiveTotal)}</span>
          <span style={{ color: "var(--text-dim)", fontSize: 15 }}>/ {collectiveGoal.targetKm} km</span>
        </div>
        <ProgressBar value={collectiveTotal} max={collectiveGoal.targetKm} height={14} tone="gold" />
      </Card>

      <div className="grid-3">
        <button onClick={() => goTo("calendar")} className="quick-action">
          <CalendarDays size={18} color="var(--pitch-light)" /> Calendrier
        </button>
        <button onClick={() => goTo(role === "coach" ? "roster" : "physical")} className="quick-action">
          {role === "coach" ? <Users size={18} color="var(--pitch-light)" /> : <Activity size={18} color="var(--pitch-light)" />}
          {role === "coach" ? "Effectif" : "Mes km"}
        </button>
        <button onClick={() => goTo("challenges")} className="quick-action">
          <Flame size={18} color="var(--pitch-light)" /> Defis {weekChallenges.length > 0 && `(${weekChallenges.length})`}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   CALENDAR / TRAININGS
   ============================================================ */
function TrainingForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || { date: isoToday(), time: "18:00", field: "", address: "", info: "", gear: "" });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
      <div className="grid-2">
        <Field label="Date"><Input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Heure"><Input type="time" required value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
      </div>
      <Field label="Terrain"><Input required placeholder="Terrain A" value={f.field} onChange={(e) => setF({ ...f, field: e.target.value })} /></Field>
      <Field label="Adresse"><Input required placeholder="Rue du Stade 12, Charleroi" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
      <Field label="Informations complementaires"><TextArea placeholder="Travail technique, match amical..." value={f.info} onChange={(e) => setF({ ...f, info: e.target.value })} /></Field>
      <Field label="Materiel a prendre"><Input placeholder="Crampons, protege-tibias, gourde" value={f.gear} onChange={(e) => setF({ ...f, gear: e.target.value })} /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Btn type="submit" variant="primary" style={{ flex: 1 }}>Enregistrer</Btn>
        <Btn type="button" variant="ghost" onClick={onCancel}>Annuler</Btn>
      </div>
    </form>
  );
}

function TrainingCard({ training, role, currentPlayer, players, attendanceConfirm, onConfirm, onEdit, onDelete }) {
  const counts = useMemo(() => {
    let present = 0, absent = 0, waiting = 0;
    players.forEach((p) => {
      const v = attendanceConfirm[`${training.id}_${p.id}`];
      if (v === "present") present++; else if (v === "absent") absent++; else waiting++;
    });
    return { present, absent, waiting };
  }, [training, players, attendanceConfirm]);

  const myStatus = currentPlayer ? attendanceConfirm[`${training.id}_${currentPlayer.id}`] : null;
  const isPast = training.date < isoToday();

  return (
    <Card style={{ opacity: isPast ? 0.6 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16.5, margin: "0 0 3px", textTransform: "capitalize" }}>{fmtDateLong(training.date)}</p>
          <p style={{ color: "var(--text-dim)", fontSize: 13, margin: 0, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <Clock size={13} /> {training.time} <span style={{ opacity: 0.4 }}>·</span> <MapPin size={13} /> {training.field}
          </p>
        </div>
        {role === "coach" && (
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => onEdit(training)} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 7, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-dim)" }}><Pencil size={14} /></button>
            <button onClick={() => onDelete(training.id)} style={{ background: "rgba(224,90,90,0.1)", border: "none", borderRadius: 7, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#F09595" }}><Trash2 size={14} /></button>
          </div>
        )}
      </div>
      <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "0 0 4px" }}>{training.address}</p>
      {training.info && <p style={{ fontSize: 13, margin: "8px 0 4px" }}>{training.info}</p>}
      {training.gear && (
        <p style={{ fontSize: 12.5, color: "var(--text-dim)", margin: "4px 0 12px", display: "flex", gap: 6, alignItems: "flex-start" }}>
          <ShieldCheck size={14} style={{ marginTop: 1, flexShrink: 0 }} /> {training.gear}
        </p>
      )}

      {role === "coach" && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <Badge tone="present"><CheckCircle2 size={12} /> {counts.present} presents</Badge>
          <Badge tone="absent"><XCircle size={12} /> {counts.absent} absents</Badge>
          <Badge tone="waiting"><MinusCircle size={12} /> {counts.waiting} en attente</Badge>
        </div>
      )}

      {role === "player" && !isPast && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <Btn size="sm" variant={myStatus === "present" ? "primary" : "subtle"} style={{ flex: 1 }} onClick={() => onConfirm(training.id, "present")}>
            <Check size={13} /> Je serai present
          </Btn>
          <Btn size="sm" variant={myStatus === "absent" ? "danger" : "subtle"} style={{ flex: 1 }} onClick={() => onConfirm(training.id, "absent")}>
            <X size={13} /> Absent
          </Btn>
        </div>
      )}
    </Card>
  );
}

function CalendarPage({ role, currentPlayer, state, actions }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const sorted = useMemo(() => [...state.trainings].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), [state.trainings]);
  const today = isoToday();
  const futureList = sorted.filter((t) => t.date >= today);
  const pastList = sorted.filter((t) => t.date < today).reverse();

  return (
    <div>
      <SectionTitle
        icon={CalendarDays} title="Calendrier des entrainements" subtitle={`${futureList.length} a venir`}
        action={role === "coach" && (
          <Btn variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={15} /> Ajouter</Btn>
        )}
      />

      {futureList.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Aucun entrainement planifie" body="Ajoute le prochain rendez-vous de l'equipe." />
      ) : (
        <div className="grid-2" style={{ marginBottom: pastList.length ? 28 : 0 }}>
          {futureList.map((t) => (
            <TrainingCard
              key={t.id} training={t} role={role} currentPlayer={currentPlayer} players={state.players}
              attendanceConfirm={state.attendanceConfirm}
              onConfirm={actions.confirmAttendance}
              onEdit={(tr) => { setEditing(tr); setShowForm(true); }}
              onDelete={actions.deleteTraining}
            />
          ))}
        </div>
      )}

      {pastList.length > 0 && (
        <>
          <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Passes</p>
          <div className="grid-2">
            {pastList.slice(0, 6).map((t) => (
              <TrainingCard
                key={t.id} training={t} role={role} currentPlayer={currentPlayer} players={state.players}
                attendanceConfirm={state.attendanceConfirm}
                onConfirm={actions.confirmAttendance}
                onEdit={(tr) => { setEditing(tr); setShowForm(true); }}
                onDelete={actions.deleteTraining}
              />
            ))}
          </div>
        </>
      )}

      {showForm && (
        <Modal title={editing ? "Modifier l'entrainement" : "Nouvel entrainement"} onClose={() => setShowForm(false)}>
          <TrainingForm
            initial={editing}
            onCancel={() => setShowForm(false)}
            onSave={(data) => {
              if (editing) actions.updateTraining({ ...editing, ...data });
              else actions.addTraining(data);
              setShowForm(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

/* ============================================================
   PHYSICAL PROGRAM
   ============================================================ */
function PhysicalPage({ role, currentPlayer, state, actions }) {
  const [newTarget, setNewTarget] = useState("");
  const [kmInput, setKmInput] = useState("");
  const wk = weekKey(0);
  const goal = state.weeklyGoals.find((g) => g.week === wk);

  const rows = useMemo(() => {
    return state.players.map((p) => {
      const km = state.kmLogs[`${wk}_${p.id}`] || 0;
      return { player: p, km };
    }).sort((a, b) => b.km - a.km);
  }, [state.players, state.kmLogs, wk]);

  const myKm = currentPlayer ? (state.kmLogs[`${wk}_${currentPlayer.id}`] || 0) : 0;

  return (
    <div>
      <SectionTitle icon={Activity} title="Programme physique" subtitle="Suivi hebdomadaire des kilometres" />

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
          <div>
            <p style={{ color: "var(--text-dim)", fontSize: 12, margin: "0 0 4px", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>Objectif de la semaine</p>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 800, margin: 0 }}>{goal ? `${goal.targetKm} km` : "Pas encore defini"}</p>
          </div>
          {role === "coach" && (
            <div style={{ display: "flex", gap: 8 }}>
              <Input type="number" min="0" step="0.5" placeholder="Km cible" value={newTarget} onChange={(e) => setNewTarget(e.target.value)} style={{ width: 110 }} />
              <Btn variant="gold" onClick={() => { if (newTarget) { actions.setWeeklyGoal(wk, parseFloat(newTarget)); setNewTarget(""); } }}>Definir</Btn>
            </div>
          )}
        </div>

        {role === "player" && goal && (
          <>
            <ProgressBar value={myKm} max={goal.targetKm} height={12} />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, marginBottom: 16 }}>
              <span style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{myKm} km realises</span>
              <span style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{Math.max(0, goal.targetKm - myKm)} km restants</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Input type="number" min="0" step="0.1" placeholder="Ajouter des km" value={kmInput} onChange={(e) => setKmInput(e.target.value)} />
              <Btn variant="primary" onClick={() => { if (kmInput) { actions.addKm(wk, currentPlayer.id, parseFloat(kmInput)); setKmInput(""); } }}>
                <Plus size={14} /> Ajouter
              </Btn>
            </div>
            {myKm >= goal.targetKm && (
              <p style={{ marginTop: 12, color: "#7BDB9C", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                <Trophy size={15} /> Objectif atteint, bravo !
              </p>
            )}
          </>
        )}
        {role === "coach" && !goal && (
          <p style={{ fontSize: 13, color: "var(--text-dim)", margin: 0 }}>Definis l'objectif de la semaine pour que les joueurs puissent encoder leurs kilometres.</p>
        )}
      </Card>

      <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>
        {role === "coach" ? "Resultats de l'equipe" : "Classement de l'equipe"}
      </p>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {rows.map((r, i) => {
          const reached = goal && r.km >= goal.targetKm;
          return (
            <div key={r.player.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderBottom: i < rows.length - 1 ? "1px solid var(--line)" : "none" }}>
              <span style={{ width: 20, fontSize: 12.5, color: "var(--text-dim)", fontWeight: 700 }}>{i + 1}</span>
              <Avatar player={r.player} size={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.player.firstName} {r.player.lastName}</p>
                {goal && <ProgressBar value={r.km} max={goal.targetKm} height={5} />}
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{r.km} km</p>
              </div>
              {reached && <Trophy size={15} color="var(--accent-gold)" style={{ flexShrink: 0 }} />}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

/* ============================================================
   COLLECTIVE GOAL
   ============================================================ */
function CollectivePage({ state, actions, role }) {
  const [targetInput, setTargetInput] = useState(state.collectiveGoal.targetKm);
  const wk = weekKey(0);
  const total = useMemo(() => {
    return Object.entries(state.kmLogs).filter(([k]) => k.startsWith(wk + "_")).reduce((s, [, v]) => s + v, 0);
  }, [state.kmLogs, wk]);

  const contributors = useMemo(() => {
    return state.players.map((p) => ({ player: p, km: state.kmLogs[`${wk}_${p.id}`] || 0 }))
      .filter((c) => c.km > 0).sort((a, b) => b.km - a.km);
  }, [state.players, state.kmLogs, wk]);

  const pct = Math.min(100, Math.round((total / state.collectiveGoal.targetKm) * 100));

  return (
    <div>
      <SectionTitle icon={Target} title="Objectif collectif" subtitle="Tous les kilometres de l'equipe additionnes" />

      <Card style={{ marginBottom: 20, textAlign: "center", padding: "32px 24px" }}>
        <p style={{ color: "var(--text-dim)", fontSize: 13, margin: "0 0 8px", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>Objectif de l'equipe</p>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 10, marginBottom: 18 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 48, fontWeight: 800, color: "var(--accent-gold)" }}>{Math.round(total)}</span>
          <span style={{ fontSize: 22, color: "var(--text-dim)" }}>/ {state.collectiveGoal.targetKm} km</span>
        </div>
        <ProgressBar value={total} max={state.collectiveGoal.targetKm} height={16} tone="gold" />
        <p style={{ marginTop: 10, fontSize: 13, color: "var(--text-dim)" }}>{pct}% de l'objectif atteint</p>

        {role === "coach" && (
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 20 }}>
            <Input type="number" min="0" step="5" value={targetInput} onChange={(e) => setTargetInput(e.target.value)} style={{ width: 130 }} />
            <Btn variant="gold" onClick={() => actions.setCollectiveTarget(parseFloat(targetInput))}>Mettre a jour l'objectif</Btn>
          </div>
        )}
      </Card>

      <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Contributions de la semaine</p>
      {contributors.length === 0 ? (
        <EmptyState icon={Target} title="Aucune contribution encore" body="Les kilometres encodes par les joueurs apparaitront ici." />
      ) : (
        <Card style={{ padding: 0 }}>
          {contributors.map((c, i) => (
            <div key={c.player.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderBottom: i < contributors.length - 1 ? "1px solid var(--line)" : "none" }}>
              <Avatar player={c.player} size={32} />
              <p style={{ flex: 1, margin: 0, fontSize: 13.5, fontWeight: 600 }}>{c.player.firstName} {c.player.lastName}</p>
              <Badge tone="gold">+{c.km} km</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

/* ============================================================
   ROSTER
   ============================================================ */
function PlayerForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || {
    firstName: "", lastName: "", number: "", position: "Milieu", birthYear: 2012, foot: "Droit", parentPhone: "", email: "",
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, number: parseInt(f.number) || 0, birthYear: parseInt(f.birthYear) || 2012 }); }}>
      <div className="grid-2">
        <Field label="Prenom"><Input required value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} /></Field>
        <Field label="Nom"><Input required value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} /></Field>
      </div>
      <div className="grid-2">
        <Field label="Numero"><Input type="number" min="1" max="99" required value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
        <Field label="Poste">
          <Select value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })}>
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid-2">
        <Field label="Annee de naissance"><Input type="number" min="2008" max="2016" required value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })} /></Field>
        <Field label="Pied fort">
          <Select value={f.foot} onChange={(e) => setF({ ...f, foot: e.target.value })}>
            <option value="Droit">Droit</option><option value="Gauche">Gauche</option><option value="Ambidextre">Ambidextre</option>
          </Select>
        </Field>
      </div>
      <Field label="Numero des parents"><Input placeholder="04XX XX XX XX" value={f.parentPhone} onChange={(e) => setF({ ...f, parentPhone: e.target.value })} /></Field>
      <Field label="Adresse e-mail"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Btn type="submit" variant="primary" style={{ flex: 1 }}>Enregistrer</Btn>
        <Btn type="button" variant="ghost" onClick={onCancel}>Annuler</Btn>
      </div>
    </form>
  );
}

function PlayerDetailModal({ player, onClose, onEdit, onDelete }) {
  return (
    <Modal title="Fiche joueur" onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
        <Avatar player={player} size={58} />
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 700, margin: 0 }}>{player.firstName} {player.lastName}</p>
          <p style={{ color: "var(--text-dim)", fontSize: 13, margin: "3px 0 0" }}>#{player.number} · {player.position}</p>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        <DetailRow icon={Star} label="Annee de naissance" value={player.birthYear} />
        <DetailRow icon={Footprints} label="Pied fort" value={player.foot} />
        <DetailRow icon={Phone} label="Numero des parents" value={player.parentPhone || "—"} />
        <DetailRow icon={Mail} label="E-mail" value={player.email || "—"} />
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <Btn variant="ghost" style={{ flex: 1 }} onClick={() => onEdit(player)}><Pencil size={14} /> Modifier</Btn>
        <Btn variant="danger" style={{ flex: 1 }} onClick={() => onDelete(player.id)}><Trash2 size={14} /> Supprimer</Btn>
      </div>
    </Modal>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
      <Icon size={15} color="var(--text-dim)" style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 12.5, color: "var(--text-dim)", flex: 1 }}>{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function RosterPage({ state, actions }) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.players;
    return state.players.filter((p) => `${p.firstName} ${p.lastName} ${p.number}`.toLowerCase().includes(q));
  }, [state.players, query]);

  return (
    <div>
      <SectionTitle
        icon={Users} title="Effectif" subtitle={`${state.players.length} joueurs`}
        action={<Btn variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={15} /> Ajouter un joueur</Btn>}
      />

      <div style={{ position: "relative", marginBottom: 20 }}>
        <Search size={15} color="var(--text-dim)" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
        <Input placeholder="Rechercher un joueur..." value={query} onChange={(e) => setQuery(e.target.value)} style={{ paddingLeft: 36 }} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Aucun joueur trouve" body="Modifie ta recherche ou ajoute un nouveau joueur." />
      ) : (
        <div className="grid-3">
          {filtered.map((p) => (
            <Card key={p.id} onClick={() => setViewing(p)} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar player={p} size={44} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.firstName} {p.lastName}</p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-dim)" }}>#{p.number} · {POS_SHORT[p.position]}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title={editing ? "Modifier le joueur" : "Ajouter un joueur"} onClose={() => setShowForm(false)}>
          <PlayerForm
            initial={editing}
            onCancel={() => setShowForm(false)}
            onSave={(data) => {
              if (editing) actions.updatePlayer({ ...editing, ...data });
              else actions.addPlayer(data);
              setShowForm(false);
            }}
          />
        </Modal>
      )}

      {viewing && (
        <PlayerDetailModal
          player={viewing}
          onClose={() => setViewing(null)}
          onEdit={(p) => { setViewing(null); setEditing(p); setShowForm(true); }}
          onDelete={(id) => { actions.deletePlayer(id); setViewing(null); }}
        />
      )}
    </div>
  );
}

/* ============================================================
   VACATIONS
   ============================================================ */
function vacationOverlapsWeek(vac, weekStartIso, weekEndIso) {
  return vac.startDate <= weekEndIso && vac.endDate >= weekStartIso;
}
function nextWeeks(n = 4) {
  const today = isoToday();
  const weeks = [];
  for (let i = 0; i < n; i++) {
    const start = addDays(today, i * 7);
    const end = addDays(start, 6);
    weeks.push({ start, end, label: `${fmtDateShort(start)} - ${fmtDateShort(end)}` });
  }
  return weeks;
}

function VacationForm({ onSave, onCancel }) {
  const [startDate, setStartDate] = useState(isoToday());
  const [endDate, setEndDate] = useState(isoToday());
  return (
    <div>
      <Field label="Date de debut">
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      </Field>
      <Field label="Date de fin">
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
      </Field>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Btn variant="ghost" style={{ flex: 1 }} onClick={onCancel}>Annuler</Btn>
        <Btn variant="gold" style={{ flex: 1 }} disabled={endDate < startDate} onClick={() => onSave({ startDate, endDate })}>Enregistrer</Btn>
      </div>
    </div>
  );
}

function VacationsPage({ role, currentPlayer, state, actions }) {
  const [showForm, setShowForm] = useState(false);
  const weeks = useMemo(() => nextWeeks(4), []);

  const myVacations = useMemo(
    () => (currentPlayer ? state.vacations.filter((v) => v.playerId === currentPlayer.id) : []),
    [state.vacations, currentPlayer]
  );

  const sortedAll = useMemo(
    () => [...state.vacations].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [state.vacations]
  );

  if (role === "player") {
    return (
      <div>
        <SectionTitle
          icon={Plane} title="Mes vacances" subtitle="Indique tes periodes d'absence"
          action={<Btn variant="gold" onClick={() => setShowForm(true)}><Plus size={15} /> Declarer une absence</Btn>}
        />
        {myVacations.length === 0 ? (
          <EmptyState icon={Plane} title="Aucune absence declaree" body="Ajoute tes prochaines vacances pour prevenir le coach." />
        ) : (
          <div className="grid-3">
            {[...myVacations].sort((a, b) => a.startDate.localeCompare(b.startDate)).map((v) => (
              <Card key={v.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, margin: "0 0 4px" }}>
                      {fmtDateShort(v.startDate)} → {fmtDateShort(v.endDate)}
                    </p>
                    <p style={{ color: "var(--text-dim)", fontSize: 12.5, margin: 0 }}>
                      {Math.round((new Date(v.endDate) - new Date(v.startDate)) / 86400000) + 1} jours
                    </p>
                  </div>
                  <button onClick={() => actions.deleteVacation(v.id)} style={{ background: "rgba(224,90,90,0.1)", border: "none", borderRadius: 7, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#F09595" }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
        {showForm && (
          <Modal title="Declarer une absence" onClose={() => setShowForm(false)}>
            <VacationForm onCancel={() => setShowForm(false)} onSave={(data) => { actions.addVacation({ ...data, playerId: currentPlayer.id }); setShowForm(false); }} />
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div>
      <SectionTitle icon={Plane} title="Vacances" subtitle="Vue d'ensemble des disponibilites" />

      <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Disponibilite par semaine</p>
      <div className="grid-2" style={{ marginBottom: 28 }}>
        {weeks.map((wk) => {
          const absentPlayers = state.players.filter((p) =>
            state.vacations.some((v) => v.playerId === p.id && vacationOverlapsWeek(v, wk.start, wk.end))
          );
          const availableCount = state.players.length - absentPlayers.length;
          return (
            <Card key={wk.start}>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, margin: "0 0 8px", textTransform: "capitalize" }}>{wk.label}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: absentPlayers.length ? 10 : 0 }}>
                <Badge tone="present">{availableCount} disponibles</Badge>
                {absentPlayers.length > 0 && <Badge tone="absent">{absentPlayers.length} absents</Badge>}
              </div>
              {absentPlayers.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {absentPlayers.map((p) => (
                    <span key={p.id} style={{ fontSize: 12, color: "var(--text-dim)", background: "rgba(255,255,255,0.05)", borderRadius: 999, padding: "3px 9px" }}>
                      {p.firstName} {p.lastName[0]}.
                    </span>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Toutes les absences declarees</p>
      {sortedAll.length === 0 ? (
        <EmptyState icon={Plane} title="Aucune absence declaree" body="Les joueurs n'ont pas encore signale de vacances." />
      ) : (
        <div className="grid-3">
          {sortedAll.map((v) => {
            const p = state.players.find((pl) => pl.id === v.playerId);
            if (!p) return null;
            return (
              <Card key={v.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Avatar player={p} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{p.firstName} {p.lastName}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-dim)" }}>{fmtDateShort(v.startDate)} → {fmtDateShort(v.endDate)}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ATTENDANCE HISTORY
   ============================================================ */
function AttendancePage({ role, currentPlayer, state, actions }) {
  const sortedTrainings = useMemo(
    () => [...state.trainings].filter((t) => t.date <= isoToday()).sort((a, b) => b.date.localeCompare(a.date)),
    [state.trainings]
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState(role === "player" ? currentPlayer?.id : "");

  const targetPlayer = role === "player" ? currentPlayer : state.players.find((p) => p.id === selectedPlayerId);

  const STATUS_CONF = {
    present: { tone: "present", label: "Present", icon: CheckCircle2 },
    absent: { tone: "absent", label: "Absent", icon: XCircle },
    excused: { tone: "excused", label: "Excuse", icon: AlertCircle },
  };

  function cycleStatus(trainingId, playerId) {
    const key = `${trainingId}_${playerId}`;
    const current = state.attendanceConfirm[key];
    const order = [undefined, "present", "absent", "excused"];
    const idx = order.indexOf(current);
    const next = order[(idx + 1) % order.length];
    actions.setAttendanceStatus(trainingId, playerId, next);
  }

  const stats = useMemo(() => {
    if (!targetPlayer) return null;
    let present = 0, absent = 0, excused = 0, total = 0;
    sortedTrainings.forEach((t) => {
      const v = state.attendanceConfirm[`${t.id}_${targetPlayer.id}`];
      if (v === "present") { present++; total++; }
      else if (v === "absent") { absent++; total++; }
      else if (v === "excused") { excused++; total++; }
    });
    return { present, absent, excused, total, rate: total ? Math.round((present / total) * 100) : 0 };
  }, [targetPlayer, sortedTrainings, state.attendanceConfirm]);

  return (
    <div>
      <SectionTitle icon={ClipboardCheck} title="Presences" subtitle="Historique des entrainements" />

      {role === "coach" && (
        <div style={{ marginBottom: 22, maxWidth: 320 }}>
          <Field label="Joueur">
            <Select value={selectedPlayerId} onChange={(e) => setSelectedPlayerId(e.target.value)}>
              <option value="">Tous les joueurs (vue tableau)</option>
              {state.players.map((p) => (
                <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      {targetPlayer && stats && (
        <div className="grid-3" style={{ marginBottom: 24 }}>
          <Card style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 800, margin: "0 0 4px", color: "#7BDB9C" }}>{stats.rate}%</p>
            <p style={{ color: "var(--text-dim)", fontSize: 12, margin: 0 }}>Taux de presence</p>
          </Card>
          <Card style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 800, margin: "0 0 4px" }}>{stats.present}</p>
            <p style={{ color: "var(--text-dim)", fontSize: 12, margin: 0 }}>Presences</p>
          </Card>
          <Card style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 800, margin: "0 0 4px" }}>{stats.absent + stats.excused}</p>
            <p style={{ color: "var(--text-dim)", fontSize: 12, margin: 0 }}>Absences / excuses</p>
          </Card>
        </div>
      )}

      {targetPlayer ? (
        sortedTrainings.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Aucun entrainement passe" body="L'historique apparaitra ici apres le premier entrainement." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {sortedTrainings.map((t) => {
              const v = state.attendanceConfirm[`${t.id}_${targetPlayer.id}`];
              const conf = STATUS_CONF[v];
              return (
                <Card key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}
                  onClick={role === "coach" ? () => cycleStatus(t.id, targetPlayer.id) : undefined}
                >
                  <div>
                    <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, textTransform: "capitalize" }}>{fmtDateLong(t.date)}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-dim)" }}>{t.time} · {t.field}</p>
                  </div>
                  {conf ? (
                    <Badge tone={conf.tone}><conf.icon size={12} /> {conf.label}</Badge>
                  ) : (
                    <Badge tone="waiting"><MinusCircle size={12} /> Non renseigne</Badge>
                  )}
                </Card>
              );
            })}
            {role === "coach" && <p style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 4 }}>Clique sur une ligne pour changer le statut.</p>}
          </div>
        )
      ) : (
        sortedTrainings.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Aucun entrainement passe" body="L'historique apparaitra ici apres le premier entrainement." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "var(--text-dim)", fontWeight: 600, position: "sticky", left: 0, background: "var(--bg)" }}>Joueur</th>
                  {sortedTrainings.slice(0, 8).map((t) => (
                    <th key={t.id} style={{ textAlign: "center", padding: "8px 6px", color: "var(--text-dim)", fontWeight: 600, whiteSpace: "nowrap" }}>{fmtDateShort(t.date)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.players.map((p) => (
                  <tr key={p.id} style={{ borderTop: "1px solid var(--line)" }}>
                    <td style={{ padding: "8px 10px", fontWeight: 600, whiteSpace: "nowrap", position: "sticky", left: 0, background: "var(--bg)" }}>{p.firstName} {p.lastName[0]}.</td>
                    {sortedTrainings.slice(0, 8).map((t) => {
                      const v = state.attendanceConfirm[`${t.id}_${p.id}`];
                      const conf = STATUS_CONF[v];
                      return (
                        <td key={t.id} style={{ textAlign: "center", padding: "8px 6px", cursor: "pointer" }} onClick={() => cycleStatus(t.id, p.id)}>
                          {conf ? <conf.icon size={15} color={conf.tone === "present" ? "#7BDB9C" : conf.tone === "absent" ? "#F09595" : "#F0C766"} /> : <MinusCircle size={15} color="#3D5246" />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 10 }}>Clique sur une cellule pour changer le statut. Selectionne un joueur ci-dessus pour le detail complet.</p>
          </div>
        )
      )}
    </div>
  );
}

/* ============================================================
   SESSION LIBRARY
   ============================================================ */
function SessionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial || {
    title: "", theme: THEMES_SEANCE[0], duration: 45, nbPlayers: 12, field: "Terrain A",
    material: "", description: "", notes: "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div>
      <Field label="Titre"><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex: Pressing haut 1-4-3-3" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Theme">
          <Select value={form.theme} onChange={(e) => set("theme", e.target.value)}>
            {THEMES_SEANCE.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </Field>
        <Field label="Terrain"><Input value={form.field} onChange={(e) => set("field", e.target.value)} /></Field>
        <Field label="Duree (min)"><Input type="number" value={form.duration} onChange={(e) => set("duration", Number(e.target.value))} /></Field>
        <Field label="Nombre de joueurs"><Input type="number" value={form.nbPlayers} onChange={(e) => set("nbPlayers", Number(e.target.value))} /></Field>
      </div>
      <Field label="Materiel necessaire"><Input value={form.material} onChange={(e) => set("material", e.target.value)} placeholder="Plots, chasubles, ballons..." /></Field>
      <Field label="Description des exercices"><TextArea value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
      <Field label="Notes personnelles"><TextArea value={form.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Btn variant="ghost" style={{ flex: 1 }} onClick={onCancel}>Annuler</Btn>
        <Btn variant="gold" style={{ flex: 1 }} disabled={!form.title.trim()} onClick={() => onSave(form)}>Enregistrer</Btn>
      </div>
    </div>
  );
}

function SessionDetailModal({ session, onClose, onEdit, onDelete }) {
  return (
    <Modal title={session.title} onClose={onClose} width={560}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <Badge tone="gold">{session.theme}</Badge>
        <Badge><Clock size={12} /> {session.duration} min</Badge>
        <Badge><Users size={12} /> {session.nbPlayers} joueurs</Badge>
        <Badge><MapPin size={12} /> {session.field}</Badge>
      </div>
      {session.material && (
        <div style={{ marginBottom: 14 }}>
          <p style={{ fontSize: 12, color: "var(--text-dim)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 6px" }}>Materiel</p>
          <p style={{ fontSize: 13.5, margin: 0 }}>{session.material}</p>
        </div>
      )}
      {session.description && (
        <div style={{ marginBottom: 14 }}>
          <p style={{ fontSize: 12, color: "var(--text-dim)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 6px" }}>Description</p>
          <p style={{ fontSize: 13.5, margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{session.description}</p>
        </div>
      )}
      {session.notes && (
        <div style={{ marginBottom: 18 }}>
          <p style={{ fontSize: 12, color: "var(--text-dim)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 6px" }}>Notes personnelles</p>
          <p style={{ fontSize: 13.5, margin: 0, color: "var(--text-dim)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{session.notes}</p>
        </div>
      )}
      <div style={{ display: "flex", gap: 10 }}>
        <Btn variant="ghost" style={{ flex: 1 }} onClick={() => onEdit(session)}><Pencil size={14} /> Modifier</Btn>
        <Btn variant="danger" style={{ flex: 1 }} onClick={() => onDelete(session.id)}><Trash2 size={14} /> Supprimer</Btn>
      </div>
    </Modal>
  );
}

function SessionsPage({ state, actions }) {
  const [query, setQuery] = useState("");
  const [themeFilter, setThemeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.sessions.filter((s) => {
      const matchQ = !q || `${s.title} ${s.description}`.toLowerCase().includes(q);
      const matchTheme = !themeFilter || s.theme === themeFilter;
      return matchQ && matchTheme;
    });
  }, [state.sessions, query, themeFilter]);

  return (
    <div>
      <SectionTitle
        icon={BookOpen} title="Bibliotheque de seances" subtitle={`${state.sessions.length} seances enregistrees`}
        action={<Btn variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={15} /> Nouvelle seance</Btn>}
      />

      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <Search size={15} color="var(--text-dim)" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
          <Input placeholder="Rechercher une seance..." value={query} onChange={(e) => setQuery(e.target.value)} style={{ paddingLeft: 36 }} />
        </div>
        <Select value={themeFilter} onChange={(e) => setThemeFilter(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">Tous les themes</option>
          {THEMES_SEANCE.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={BookOpen} title="Aucune seance trouvee" body="Modifie tes filtres ou cree une nouvelle seance." />
      ) : (
        <div className="grid-3">
          {filtered.map((s) => (
            <Card key={s.id} onClick={() => setViewing(s)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <Badge tone="gold">{s.theme}</Badge>
                <span style={{ color: "var(--text-dim)", fontSize: 12 }}>{s.duration} min</span>
              </div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, margin: "0 0 6px" }}>{s.title}</p>
              <p style={{ fontSize: 12.5, color: "var(--text-dim)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                {s.description || "Aucune description."}
              </p>
            </Card>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title={editing ? "Modifier la seance" : "Nouvelle seance"} onClose={() => setShowForm(false)} width={560}>
          <SessionForm
            initial={editing}
            onCancel={() => setShowForm(false)}
            onSave={(data) => {
              if (editing) actions.updateSession({ ...editing, ...data });
              else actions.addSession(data);
              setShowForm(false);
            }}
          />
        </Modal>
      )}

      {viewing && (
        <SessionDetailModal
          session={viewing}
          onClose={() => setViewing(null)}
          onEdit={(s) => { setViewing(null); setEditing(s); setShowForm(true); }}
          onDelete={(id) => { actions.deleteSession(id); setViewing(null); }}
        />
      )}
    </div>
  );
}

/* ============================================================
   WEEKLY CHALLENGES
   ============================================================ */
function ChallengeForm({ onSave, onCancel }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  return (
    <div>
      <Field label="Titre du defi"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: 100 jongles" /></Field>
      <Field label="Description"><TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details et consignes du defi" /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Btn variant="ghost" style={{ flex: 1 }} onClick={onCancel}>Annuler</Btn>
        <Btn variant="gold" style={{ flex: 1 }} disabled={!title.trim()} onClick={() => onSave({ title, description })}>Publier</Btn>
      </div>
    </div>
  );
}

function ChallengesPage({ role, currentPlayer, state, actions }) {
  const [showForm, setShowForm] = useState(false);
  const wk = weekKey(0);
  const weekChallenges = useMemo(() => state.challenges.filter((c) => c.week === wk), [state.challenges, wk]);
  const pastChallenges = useMemo(() => state.challenges.filter((c) => c.week !== wk), [state.challenges, wk]);

  function completionCount(challengeId) {
    return state.challengeCompletions.filter((c) => c.challengeId === challengeId).length;
  }
  function isCompletedBy(challengeId, playerId) {
    return state.challengeCompletions.some((c) => c.challengeId === challengeId && c.playerId === playerId);
  }

  return (
    <div>
      <SectionTitle
        icon={Flame} title="Defis hebdomadaires" subtitle="Cette semaine"
        action={role === "coach" && <Btn variant="gold" onClick={() => setShowForm(true)}><Plus size={15} /> Nouveau defi</Btn>}
      />

      {weekChallenges.length === 0 ? (
        <EmptyState icon={Flame} title="Aucun defi cette semaine" body={role === "coach" ? "Propose un defi pour motiver le groupe." : "Le coach n'a pas encore publie de defi."} />
      ) : (
        <div className="grid-3" style={{ marginBottom: 28 }}>
          {weekChallenges.map((c) => {
            const count = completionCount(c.id);
            const mine = currentPlayer && isCompletedBy(c.id, currentPlayer.id);
            return (
              <Card key={c.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(229,176,67,0.14)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Flame size={17} color="#F0C766" />
                  </div>
                  <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, margin: 0, flex: 1 }}>{c.title}</p>
                </div>
                {c.description && <p style={{ fontSize: 12.5, color: "var(--text-dim)", margin: "0 0 12px", lineHeight: 1.5 }}>{c.description}</p>}

                {role === "player" ? (
                  <Btn size="sm" variant={mine ? "primary" : "subtle"} style={{ width: "100%" }} onClick={() => actions.toggleChallengeCompletion(c.id, currentPlayer.id)}>
                    <Check size={13} /> {mine ? "Defi termine" : "Marquer comme termine"}
                  </Btn>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Badge tone="present"><Trophy size={12} /> {count} / {state.players.length} termine</Badge>
                    <button onClick={() => actions.deleteChallenge(c.id)} style={{ background: "rgba(224,90,90,0.1)", border: "none", borderRadius: 7, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#F09595" }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {role === "coach" && weekChallenges.length > 0 && (
        <>
          <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Suivi des joueurs</p>
          <div className="grid-3" style={{ marginBottom: 28 }}>
            {state.players.map((p) => {
              const done = weekChallenges.filter((c) => isCompletedBy(c.id, p.id)).length;
              return (
                <Card key={p.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Avatar player={p} size={36} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{p.firstName} {p.lastName}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-dim)" }}>{done} / {weekChallenges.length} defis</p>
                  </div>
                  {done === weekChallenges.length && weekChallenges.length > 0 && <Trophy size={16} color="#F0C766" />}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {pastChallenges.length > 0 && (
        <>
          <p style={{ color: "var(--text-dim)", fontSize: 12.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 14px" }}>Defis precedents</p>
          <div className="grid-3">
            {pastChallenges.slice(0, 6).map((c) => (
              <Card key={c.id} style={{ opacity: 0.65 }}>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, margin: "0 0 4px" }}>{c.title}</p>
                <p style={{ fontSize: 12, color: "var(--text-dim)", margin: 0 }}>{completionCount(c.id)} joueurs ont termine</p>
              </Card>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <Modal title="Nouveau defi" onClose={() => setShowForm(false)}>
          <ChallengeForm onCancel={() => setShowForm(false)} onSave={(data) => { actions.addChallenge({ ...data, week: wk }); setShowForm(false); }} />
        </Modal>
      )}
    </div>
  );
}

/* ============================================================
   GLOBAL STYLES
   ============================================================ */
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');

    :root {
      --bg: #0A130D;
      --surface: #101B14;
      --surface-2: #15221A;
      --pitch-light: #5EC47C;
      --pitch-deep: #1B4D32;
      --accent-gold: #E5B043;
      --line: rgba(255,255,255,0.08);
      --text: #E9F2EC;
      --text-dim: #8FA899;
      --danger: #E05A5A;
      --font-display: 'Oswald', 'Arial Narrow', sans-serif;
      --font-ui: 'Inter', system-ui, sans-serif;
    }

    * { box-sizing: border-box; }
    html, body, #root { height: 100%; margin: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-ui);
      -webkit-font-smoothing: antialiased;
    }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 8px; }

    .app-shell { display: flex; min-height: 100vh; background: var(--bg); }
    .sidebar {
      width: 232px; flex-shrink: 0; background: linear-gradient(180deg, #0D1810, #081009);
      border-right: 1px solid var(--line); display: flex; flex-direction: column;
      position: sticky; top: 0; height: 100vh; z-index: 100;
    }
    .main-content { flex: 1; min-width: 0; padding: 28px 32px 60px; max-width: 1180px; }
    .mobile-overlay { display: none; }
    .mobile-topbar { display: none; }

    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }

    .quick-action {
      display: flex; align-items: center; justify-content: center; gap: 9px;
      background: var(--surface); border: 1px solid var(--line); border-radius: 12px;
      padding: 14px 12px; color: var(--text); font-family: var(--font-ui); font-weight: 600;
      font-size: 13px; cursor: pointer; transition: background 0.15s, border-color 0.15s;
    }
    .quick-action:hover { background: var(--surface-2); border-color: rgba(255,255,255,0.16); }

    @media (max-width: 980px) {
      .grid-3 { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 720px) {
      .app-shell { display: block; }
      .main-content { padding: 16px 16px 80px; max-width: 100%; }
      .grid-2, .grid-3 { grid-template-columns: 1fr; }
      .sidebar {
        position: fixed; left: -260px; top: 0; transition: left 0.22s ease; width: 240px;
      }
      .sidebar-open { left: 0; }
      .mobile-overlay { display: block !important; }
      .mobile-topbar {
        display: flex; align-items: center; gap: 12px; padding: 14px 16px;
        border-bottom: 1px solid var(--line); position: sticky; top: 0;
        background: var(--bg); z-index: 50;
      }
    }
  `}</style>
);

/* ============================================================
   APP ROOT
   ============================================================ */
const initialState = {
  trainings: [],
  players: [],
  weeklyGoals: [],
  kmLogs: {},
  collectiveGoal: { targetKm: 250 },
  attendanceConfirm: {},
  vacations: [],
  sessions: [],
  challenges: [],
  challengeCompletions: [],
};

function App() {
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState(initialState);
  const [session, setSession] = useState(null); // { role, playerId? }
  const [page, setPage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const [trainings, players, weeklyGoals, kmLogs, collectiveGoal, attendanceConfirm, vacations, sessions, challenges, challengeCompletions, currentUser] = await Promise.all([
        storageGet(SKEY.trainings, null),
        storageGet(SKEY.players, null),
        storageGet(SKEY.weeklyGoals, null),
        storageGet(SKEY.kmLogs, {}),
        storageGet(SKEY.collectiveGoal, { targetKm: 250 }),
        storageGet(SKEY.attendanceConfirm, {}),
        storageGet(SKEY.vacations, []),
        storageGet(SKEY.sessions, null),
        storageGet(SKEY.challenges, null),
        storageGet(SKEY.challengeCompletions, []),
        storageGet(SKEY.currentUser, null, false),
      ]);

      const finalPlayers = players && players.length ? players : SEED_PLAYERS;
      const finalTrainings = trainings && trainings.length ? trainings : seedTrainings();
      const finalSessions = sessions && sessions.length ? sessions : seedSessions();
      const finalChallenges = challenges && challenges.length ? challenges : seedChallenges();
      const wk = weekKey(0);
      const finalWeeklyGoals = weeklyGoals && weeklyGoals.length ? weeklyGoals : [{ week: wk, targetKm: 10 }];

      setState({
        trainings: finalTrainings,
        players: finalPlayers,
        weeklyGoals: finalWeeklyGoals,
        kmLogs,
        collectiveGoal,
        attendanceConfirm,
        vacations,
        sessions: finalSessions,
        challenges: finalChallenges,
        challengeCompletions,
      });

      if (!players || !players.length) storageSet(SKEY.players, finalPlayers);
      if (!trainings || !trainings.length) storageSet(SKEY.trainings, finalTrainings);
      if (!sessions || !sessions.length) storageSet(SKEY.sessions, finalSessions);
      if (!challenges || !challenges.length) storageSet(SKEY.challenges, finalChallenges);
      if (!weeklyGoals || !weeklyGoals.length) storageSet(SKEY.weeklyGoals, finalWeeklyGoals);

      if (currentUser) setSession(currentUser);
      setLoaded(true);
    })();
  }, []);

  function patch(key, updater) {
    setState((prev) => {
      const next = typeof updater === "function" ? updater(prev[key]) : updater;
      storageSet(SKEY[key], next);
      return { ...prev, [key]: next };
    });
  }

  const actions = useMemo(() => ({
    // trainings
    addTraining: (data) => patch("trainings", (list) => [...list, { id: uid("tr"), ...data }]),
    updateTraining: (t) => patch("trainings", (list) => list.map((x) => (x.id === t.id ? t : x))),
    deleteTraining: (id) => patch("trainings", (list) => list.filter((x) => x.id !== id)),
    // attendance status setter used by all pages
    setAttendanceStatus: (trainingId, playerId, status) =>
      patch("attendanceConfirm", (m) => {
        const next = { ...m };
        const key = `${trainingId}_${playerId}`;
        if (status === undefined) delete next[key];
        else next[key] = status;
        return next;
      }),
    // players
    addPlayer: (data) => patch("players", (list) => [...list, { id: uid("p"), ...data }]),
    updatePlayer: (p) => patch("players", (list) => list.map((x) => (x.id === p.id ? p : x))),
    deletePlayer: (id) => patch("players", (list) => list.filter((x) => x.id !== id)),
    // physical / km
    setWeeklyGoal: (week, targetKm) => patch("weeklyGoals", (list) => {
      const idx = list.findIndex((g) => g.week === week);
      if (idx >= 0) {
        const next = [...list];
        next[idx] = { ...next[idx], targetKm };
        return next;
      }
      return [...list, { week, targetKm }];
    }),
    addKm: (week, playerId, km) => patch("kmLogs", (logs) => ({ ...logs, [`${week}_${playerId}`]: km })),
    setCollectiveTarget: (targetKm) => patch("collectiveGoal", { targetKm }),
    // vacations
    addVacation: (data) => patch("vacations", (list) => [...list, { id: uid("vac"), ...data }]),
    deleteVacation: (id) => patch("vacations", (list) => list.filter((x) => x.id !== id)),
    // sessions
    addSession: (data) => patch("sessions", (list) => [...list, { id: uid("se"), ...data }]),
    updateSession: (s) => patch("sessions", (list) => list.map((x) => (x.id === s.id ? s : x))),
    deleteSession: (id) => patch("sessions", (list) => list.filter((x) => x.id !== id)),
    // challenges
    addChallenge: (data) => patch("challenges", (list) => [...list, { id: uid("ch"), ...data }]),
    deleteChallenge: (id) => {
      patch("challenges", (list) => list.filter((x) => x.id !== id));
      patch("challengeCompletions", (list) => list.filter((x) => x.challengeId !== id));
    },
    toggleChallengeCompletion: (challengeId, playerId) =>
      patch("challengeCompletions", (list) => {
        const exists = list.some((c) => c.challengeId === challengeId && c.playerId === playerId);
        if (exists) return list.filter((c) => !(c.challengeId === challengeId && c.playerId === playerId));
        return [...list, { id: uid("cc"), challengeId, playerId }];
      }),
  }), []);

  function handleLogin(payload) {
    setSession(payload);
    storageSet(SKEY.currentUser, payload, false);
    setPage("dashboard");
  }
  function handleLogout() {
    setSession(null);
    storageSet(SKEY.currentUser, null, false);
  }

  if (!loaded) {
    return (
      <>
        <GlobalStyles />
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
          <Shield size={32} color="#3D5246" />
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <GlobalStyles />
        <LoginScreen players={state.players} onLogin={handleLogin} />
      </>
    );
  }

  const currentPlayer = session.role === "player" ? state.players.find((p) => p.id === session.playerId) : null;
  const role = session.role;

  const pageMap = {
    dashboard: <DashboardPage role={role} currentPlayer={currentPlayer} state={state} goTo={setPage} />,
    calendar: <CalendarPage role={role} currentPlayer={currentPlayer} state={state} actions={{
      ...actions,
      confirmAttendance: (trainingId, status) => actions.setAttendanceStatus(trainingId, currentPlayer?.id, status),
    }} />,
    physical: <PhysicalPage role={role} currentPlayer={currentPlayer} state={state} actions={actions} />,
    collective: <CollectivePage role={role} state={state} actions={actions} />,
    roster: role === "coach" ? <RosterPage state={state} actions={actions} /> : null,
    vacations: <VacationsPage role={role} currentPlayer={currentPlayer} state={state} actions={actions} />,
    attendance: <AttendancePage role={role} currentPlayer={currentPlayer} state={state} actions={actions} />,
    sessions: role === "coach" ? <SessionsPage state={state} actions={actions} /> : null,
    challenges: <ChallengesPage role={role} currentPlayer={currentPlayer} state={state} actions={actions} />,
  };

  const activeItems = role === "coach" ? NAV_COACH : NAV_PLAYER;
  const activeLabel = activeItems.find((i) => i.id === page)?.label || "";

  return (
    <>
      <GlobalStyles />
      <div className="app-shell">
        <Sidebar
          role={role} currentPlayer={currentPlayer} page={page} setPage={(p) => { setPage(p); setMobileOpen(false); }}
          onLogout={handleLogout} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <MobileTopbar title={activeLabel} onMenuClick={() => setMobileOpen(true)} />
          <main className="main-content">
            {pageMap[page] || pageMap.dashboard}
          </main>
        </div>
      </div>
    </>
  );
}

export default App;
