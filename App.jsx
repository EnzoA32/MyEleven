import React,{useState,useEffect,useMemo,useRef}from"react";
import{createClient}from"@supabase/supabase-js";
import DocumentCenter from "./DocumentCenter.jsx";
import LeagueStandings, { getHensiesFoot24Matches } from "./LeagueStandings.jsx";
import{Home,CalendarDays,Users,UserRound,Activity,Target,Plane,ClipboardCheck,BookOpen,Flame,Shield,LogOut,Plus,X,Pencil,Trash2,Search,ChevronRight,ChevronDown,Check,MapPin,Phone,Mail,Clock,Footprints,Star,Trophy,AlertCircle,CheckCircle2,XCircle,MinusCircle,Menu,Swords,Settings,Building2,Key,Users2,Repeat,Megaphone,CreditCard,Eye,EyeOff,Download,Maximize2,Award,Zap,TrendingUp,Sparkles,Calendar,Package,Ticket,Timer,FileText,Image as ImageIcon,CircleDot,Dumbbell,Rocket,Gem,Crown,Medal,Clipboard,PartyPopper,RotateCcw,MessageCircle,Send,Pin,Archive,Bell}from"lucide-react";

/* SUPABASE */
// "Rester connecté" : la session est écrite dans localStorage (persiste
// après fermeture du navigateur) si activé, sinon dans sessionStorage
// (effacée à la fermeture de l'onglet). La préférence elle-même est un
// simple indicateur, toujours en localStorage.
const REMEMBER_KEY="u14_remember_me";
function getRememberPref(){try{return localStorage.getItem(REMEMBER_KEY)!=="0";}catch{return true;}}
function setRememberPref(v){try{localStorage.setItem(REMEMBER_KEY,v?"1":"0");}catch{}}
const authStorage={
  getItem:(key)=>{try{return getRememberPref()?localStorage.getItem(key):sessionStorage.getItem(key);}catch{return null;}},
  setItem:(key,value)=>{try{if(getRememberPref()){localStorage.setItem(key,value);sessionStorage.removeItem(key);}else{sessionStorage.setItem(key,value);localStorage.removeItem(key);}}catch{}},
  removeItem:(key)=>{try{localStorage.removeItem(key);sessionStorage.removeItem(key);}catch{}},
};
const supabase=createClient("https://ofuaupksihcaalnlbavx.supabase.co","sb_publishable_JIxnUDcSKzXF8j1ZEeUjzA_4rI1IyFD",{auth:{storage:authStorage,persistSession:true,autoRefreshToken:true}});
function uid(p="id"){return`${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;}

/* Supabase plafonne chaque requête à 1000 lignes : on pagine pour tout récupérer */
async function fetchAllRows(build){
  const size=1000;let all=[];
  for(let from=0;;from+=size){
    const{data,error}=await build().range(from,from+size-1);
    if(error)return{data:null,error};
    all=all.concat(data||[]);
    if(!data||data.length<size)break;
  }
  return{data:all,error:null};
}

/* DB LAYER */
const db={
  async getPlayers(teamId="default"){const{data,error}=await supabase.from("players").select("*").eq("team_id",teamId);if(error){console.error("getPlayers:",error);return[];}return data.map(p=>({id:p.id,firstName:p.first_name,lastName:p.last_name,number:p.number,position:p.position,birthYear:p.birth_year,birthDate:p.birth_date||"",bio:p.bio||"",foot:p.foot,parentPhone:p.parent_phone,email:p.email,photo:p.photo||"",pin:p.pin||"",aiMessage:p.ai_message||"",aiMessageDate:p.ai_message_date||""}));},
  async addPlayer(d,teamId="default"){const r=await supabase.from("players").insert({id:d.id||uid("p"),team_id:teamId,first_name:d.firstName,last_name:d.lastName,number:d.number!==null&&d.number!==""?parseInt(d.number,10):0,position:d.position,birth_year:d.birthDate?parseInt(d.birthDate.slice(0,4),10):(d.birthYear?parseInt(d.birthYear,10):2012),birth_date:d.birthDate||null,bio:d.bio||"",foot:d.foot,parent_phone:d.parentPhone,email:d.email,photo:d.photo||"",pin:d.pin||""});if(r.error)console.error("addPlayer error:",r.error);return r;},
  async updatePlayer(p){const payload={first_name:p.firstName,last_name:p.lastName,number:p.number!==null&&p.number!==""?parseInt(p.number,10):0,position:p.position,foot:p.foot,parent_phone:p.parentPhone,email:p.email,photo:p.photo||"",pin:p.pin||""};if(p.birthDate){payload.birth_year=parseInt(p.birthDate.slice(0,4),10);payload.birth_date=p.birthDate;}else if(p.birthYear)payload.birth_year=parseInt(p.birthYear,10);if(p.bio)payload.bio=p.bio;const r=await supabase.from("players").update(payload).eq("id",p.id);if(r.error)console.error("updatePlayer error:",r.error);return r;},
  async deletePlayer(id){await supabase.from("players").delete().eq("id",id);},
  async getTrainings(teamId="default"){const{data,error}=await supabase.from("trainings").select("*").eq("team_id",teamId);if(error)return[];return data.map(t=>({id:t.id,date:t.date,time:t.time,field:t.field,address:t.address,info:t.info,gear:t.gear,recurringId:t.recurring_id||null}));},
  async addTraining(d,teamId="default"){const r=await supabase.from("trainings").insert({id:d.id||uid("tr"),team_id:teamId,date:d.date,time:d.time,field:d.field,address:d.address,info:d.info,gear:d.gear,recurring_id:d.recurringId||null});if(r.error)console.error("addTraining error:",r.error);return r;},
  async addTrainingsBulk(list,teamId="default"){const rows=list.map(d=>({id:d.id||uid("tr"),team_id:teamId,date:d.date,time:d.time,field:d.field,address:d.address,info:d.info,gear:d.gear,recurring_id:d.recurringId||null}));const r=await supabase.from("trainings").insert(rows);if(r.error)console.error("addTrainingsBulk error:",r.error);return r;},
  async updateTraining(t){await supabase.from("trainings").update({date:t.date,time:t.time,field:t.field,address:t.address,info:t.info,gear:t.gear}).eq("id",t.id);},
  async deleteTraining(id){await supabase.from("trainings").delete().eq("id",id);await supabase.from("attendance").delete().eq("training_id",id);},
  async deleteRecurringSeries(recurringId,fromDate){const{data}=await supabase.from("trainings").select("id").eq("recurring_id",recurringId).gte("date",fromDate);const ids=(data||[]).map(r=>r.id);if(ids.length){await supabase.from("attendance").delete().in("training_id",ids);await supabase.from("trainings").delete().in("id",ids);}return ids;},
  async getAnnouncements(teamId="default"){const{data,error}=await supabase.from("announcements").select("*").eq("team_id",teamId);if(error)return[];return data.map(a=>({id:a.id,title:a.title,description:a.description,location:a.location,date:a.date,endDate:a.end_date,time:a.time,image:a.image||"",createdAt:a.created_at,isPinned:!!a.is_pinned}));},
  async addAnnouncement(d,teamId="default"){const r=await supabase.from("announcements").insert({id:d.id||uid("an"),team_id:teamId,title:d.title,description:d.description||"",location:d.location||"",date:d.date,end_date:d.endDate||null,time:d.time||"",image:d.image||null});if(r.error)console.error("addAnnouncement error:",r.error);return r;},
  async updateAnnouncement(a){const r=await supabase.from("announcements").update({title:a.title,description:a.description||"",location:a.location||"",date:a.date,end_date:a.endDate||null,time:a.time||"",image:a.image||null}).eq("id",a.id);if(r.error)console.error("updateAnnouncement error:",r.error);return r;},
  async setAnnouncementPinned(id,isPinned){const r=await supabase.from("announcements").update({is_pinned:isPinned}).eq("id",id);if(r.error)console.error("setAnnouncementPinned error:",r.error);return r;},
  async deleteAnnouncement(id){await supabase.from("announcements").delete().eq("id",id);},
  async getTimeTrials(teamId="default"){const{data,error}=await supabase.from("time_trials").select("*").eq("team_id",teamId).order("date",{ascending:true});if(error)return[];return data.map(t=>({id:t.id,playerId:t.player_id,date:t.date,timeSeconds:t.time_seconds,note:t.note||"",status:t.status||"approved",submittedBy:t.submitted_by||"coach"}));},
  async addTimeTrial(d,teamId="default"){const r=await supabase.from("time_trials").insert({id:d.id||uid("tt"),team_id:teamId,player_id:d.playerId,date:d.date,time_seconds:d.timeSeconds,note:d.note||"",status:d.status||"approved",submitted_by:d.submittedBy||"coach"});if(r.error)console.error("addTimeTrial error:",r.error);return r;},
  async approveTimeTrial(id){const r=await supabase.from("time_trials").update({status:"approved"}).eq("id",id);if(r.error)console.error("approveTimeTrial error:",r.error);return r;},
  async getManualBadges(teamId="default"){const{data,error}=await supabase.from("manual_badges").select("*").eq("team_id",teamId);if(error)return[];return data.map(m=>({playerId:m.player_id,badgeKey:m.badge_key}));},
  async addManualBadge(playerId,badgeKey,teamId="default"){const r=await supabase.from("manual_badges").insert({id:uid("mb"),team_id:teamId,player_id:playerId,badge_key:badgeKey});if(r.error)console.error("addManualBadge error:",r.error);return r;},
  async removeManualBadge(playerId,badgeKey){const r=await supabase.from("manual_badges").delete().eq("player_id",playerId).eq("badge_key",badgeKey);if(r.error)console.error("removeManualBadge error:",r.error);return r;},
  async deleteTimeTrial(id){await supabase.from("time_trials").delete().eq("id",id);},
  async getObjectiveHistory(teamId="default"){const{data,error}=await supabase.from("objective_history").select("*").eq("team_id",teamId).order("set_at",{ascending:true});if(error)return[];return data.map(o=>({id:o.id,playerId:o.player_id,targetSeconds:o.target_seconds,setAt:o.set_at,achievedAt:o.achieved_at,achievedTimeSeconds:o.achieved_time_seconds}));},
  async addObjective(d,teamId="default"){const r=await supabase.from("objective_history").insert({id:d.id||uid("obj"),team_id:teamId,player_id:d.playerId,target_seconds:d.targetSeconds});if(r.error)console.error("addObjective error:",r.error);return r;},
  async markObjectiveAchieved(id,achievedTimeSeconds){await supabase.from("objective_history").update({achieved_at:new Date().toISOString(),achieved_time_seconds:achievedTimeSeconds}).eq("id",id);},
  async setAiMessage(playerId,message,dateStr){await supabase.from("players").update({ai_message:message,ai_message_date:dateStr}).eq("id",playerId);},
  async getAttendance(){const{data,error}=await fetchAllRows(()=>supabase.from("attendance").select("*").order("training_id").order("player_id"));if(error)return{confirm:{},reasons:{}};const confirm={},reasons={};data.forEach(a=>{const k=`${a.training_id}_${a.player_id}`;confirm[k]=a.status;if(a.reason)reasons[k]=a.reason;});return{confirm,reasons};},
  async setAttendanceStatus(tid,pid,status,reason){
    if(status===undefined){return await supabase.from("attendance").delete().eq("training_id",tid).eq("player_id",pid);}
    const payload={training_id:tid,player_id:pid,status,reason:status==="absent"?(reason||null):null};
    return await supabase.from("attendance").upsert(payload,{onConflict:"training_id,player_id"});
  },
  async getWeeklyGoals(teamId="default"){const{data,error}=await supabase.from("weekly_goals").select("*").eq("team_id",teamId);if(error)return[];return data.map(g=>({week:g.week,targetKm:Number(g.target_km)}));},
  async setWeeklyGoal(week,targetKm,teamId="default"){return await supabase.from("weekly_goals").upsert({week,target_km:targetKm,team_id:teamId},{onConflict:"team_id,week"});},
  async getKmLogs(teamId="default"){const{data,error}=await supabase.from("km_logs").select("*").eq("team_id",teamId);if(error)return{logs:{},proofs:{}};const logs={},proofs={};data.forEach(l=>{const k=`${l.week}_${l.player_id}`;logs[k]=Number(l.km);if(l.proof)proofs[k]=l.proof;});return{logs,proofs};},
  async addKm(week,pid,km,proof,teamId="default"){return await supabase.from("km_logs").upsert({week,player_id:pid,km,proof:proof||null,team_id:teamId},{onConflict:"week,player_id"});},
  async getCollectiveGoal(teamId="default"){const{data,error}=await supabase.from("collective_goal").select("*").eq("team_id",teamId).maybeSingle();if(error||!data)return{targetKm:250};return{targetKm:Number(data.target_km)};},
  async setCollectiveTarget(t,teamId="default"){await supabase.from("collective_goal").upsert({team_id:teamId,target_km:t},{onConflict:"team_id"});},
  async getVacations(){const{data,error}=await fetchAllRows(()=>supabase.from("vacations").select("*").order("id"));if(error)return[];return data.map(v=>({id:v.id,playerId:v.player_id,startDate:v.start_date,endDate:v.end_date}));},
  async addVacation(d){return await supabase.from("vacations").insert({id:d.id||uid("v"),player_id:d.playerId,start_date:d.startDate,end_date:d.endDate});},
  async deleteVacation(id){return await supabase.from("vacations").delete().eq("id",id);},
  async getSessions(teamId="default"){const{data,error}=await supabase.from("sessions").select("*").eq("team_id",teamId);if(error)return[];return data.map(s=>({id:s.id,title:s.title,theme:s.theme,duration:s.duration,nbPlayers:s.nb_players,field:s.field,material:s.material,description:s.description,notes:s.notes}));},
  async addSession(d,teamId="default"){return await supabase.from("sessions").insert({id:d.id||uid("s"),team_id:teamId,title:d.title,theme:d.theme,duration:d.duration,nb_players:d.nbPlayers,field:d.field,material:d.material,description:d.description,notes:d.notes});},
  async updateSession(s){return await supabase.from("sessions").update({title:s.title,theme:s.theme,duration:s.duration,nb_players:s.nbPlayers,field:s.field,material:s.material,description:s.description,notes:s.notes}).eq("id",s.id);},
  async deleteSession(id){return await supabase.from("sessions").delete().eq("id",id);},
  async getChallenges(teamId="default"){const{data,error}=await supabase.from("challenges").select("*").eq("team_id",teamId);if(error)return[];return data.map(c=>({id:c.id,week:c.week,title:c.title,description:c.description}));},
  async addChallenge(d,teamId="default"){return await supabase.from("challenges").insert({id:d.id||uid("c"),team_id:teamId,week:d.week,title:d.title,description:d.description});},
  async deleteChallenge(id){const r=await supabase.from("challenges").delete().eq("id",id);await supabase.from("challenge_completions").delete().eq("challenge_id",id);return r;},
  async getChallengeCompletions(){const{data,error}=await fetchAllRows(()=>supabase.from("challenge_completions").select("*").order("challenge_id").order("player_id"));if(error)return[];return data.map(c=>({challengeId:c.challenge_id,playerId:c.player_id}));},
  async toggleChallengeCompletion(cid,pid){const{data}=await supabase.from("challenge_completions").select("*").eq("challenge_id",cid).eq("player_id",pid).maybeSingle();if(data){return await supabase.from("challenge_completions").delete().eq("challenge_id",cid).eq("player_id",pid);}return await supabase.from("challenge_completions").insert({challenge_id:cid,player_id:pid});},
  async getMatches(teamId="default"){const{data,error}=await supabase.from("matches").select("*").eq("team_id",teamId);if(error)return[];return data.map(m=>({id:m.id,date:m.date,time:m.time||"",opponent:m.opponent,type:m.type,venue:m.venue,address:m.address||"",scoreUs:m.score_us,scoreThem:m.score_them,opponentLogo:m.opponent_logo||""}));},
  async addMatch(d,teamId="default"){const r=await supabase.from("matches").insert({id:d.id||uid("m"),team_id:teamId,date:d.date,time:d.time||null,opponent:d.opponent,type:d.type,venue:d.venue,address:d.address||null,score_us:d.scoreUs??null,score_them:d.scoreThem??null,opponent_logo:d.opponentLogo||null});if(r.error)console.error("addMatch error:",r.error);return r;},
  async updateMatch(m){await supabase.from("matches").update({date:m.date,time:m.time||null,opponent:m.opponent,type:m.type,venue:m.venue,address:m.address||null,score_us:m.scoreUs??null,score_them:m.scoreThem??null,opponent_logo:m.opponentLogo||null}).eq("id",m.id);},
  async deleteMatch(id){await supabase.from("matches").delete().eq("id",id);await supabase.from("match_events").delete().eq("match_id",id);},
  async getMatchEvents(){const{data,error}=await fetchAllRows(()=>supabase.from("match_events").select("*").order("id"));if(error)return[];return data.map(e=>({id:e.id,matchId:e.match_id,playerId:e.player_id,type:e.type,minute:e.minute,assistPlayerId:e.assist_player_id||null}));},
  async addMatchEvent(d){await supabase.from("match_events").insert({id:d.id||uid("ev"),match_id:d.matchId,player_id:d.playerId,type:d.type,minute:d.minute??null,assist_player_id:d.assistPlayerId||null});},
  async deleteMatchEvent(id){await supabase.from("match_events").delete().eq("id",id);},
  async getLineups(teamId="default"){const{data,error}=await supabase.from("lineups").select("*").eq("team_id",teamId);if(error)return{};const map={};data.forEach(l=>{map[l.match_id]=l.player_ids||[];map[l.match_id+"_formation"]=l.formation||"4-4-2";});return map;},
  async saveLineup(matchId,playerIds,formation,teamId="default"){return await supabase.from("lineups").upsert({match_id:matchId,team_id:teamId,player_ids:playerIds,formation:formation||"4-4-2"},{onConflict:"match_id"});},
  async getConvocations(teamId="default"){const{data,error}=await supabase.from("convocations").select("*").eq("team_id",teamId);if(error)return{};const map={};data.forEach(c=>{map[c.match_id]={image:c.image||null,playerIds:c.player_ids||[]};});return map;},
  async saveConvocation(matchId,d,teamId="default"){return await supabase.from("convocations").upsert({match_id:matchId,team_id:teamId,image:d.image||null,player_ids:d.playerIds||[]},{onConflict:"match_id"});},
};


/* État local sûr utilisé avant le premier chargement et lors de la déconnexion.
   Toutes les collections ont une valeur neutre afin que les pages puissent
   être rendues sans attendre les données Supabase. */
const initialState={
  trainings:[],
  players:[],
  weeklyGoals:[],
  kmLogs:{},
  kmProofs:{},
  collectiveGoal:{targetKm:250},
  attendanceConfirm:{},
  attendanceReasons:{},
  vacations:[],
  sessions:[],
  challenges:[],
  challengeCompletions:[],
  matches:[],
  matchEvents:[],
  announcements:[],
  timeTrials:[],
  objectiveHistory:[],
  manualBadges:[],
  lineups:{},
  convocations:{},
};

function loadSession(teamId){try{const r=localStorage.getItem(`u14_sess_${teamId}`);return r?JSON.parse(r):null;}catch{return null;}}
function saveSession(teamId,p){try{p?localStorage.setItem(`u14_sess_${teamId}`,JSON.stringify(p)):localStorage.removeItem(`u14_sess_${teamId}`);}catch{}}
function getCoachPin(){try{return localStorage.getItem("u14_coach_pin")||"1234";}catch{return"1234";}}
function setCoachPin(pin){try{localStorage.setItem("u14_coach_pin",pin);}catch{}}
function loadSelectedTeamId(userId){try{return localStorage.getItem(`u14_team_${userId}`);}catch{return null;}}
function saveSelectedTeamId(userId,teamId){try{teamId?localStorage.setItem(`u14_team_${userId}`,teamId):localStorage.removeItem(`u14_team_${userId}`);}catch{}}
function loadGuestSession(){try{const r=localStorage.getItem("u14_guest");return r?JSON.parse(r):null;}catch{return null;}}
function saveGuestSession(v){try{v?localStorage.setItem("u14_guest",JSON.stringify(v)):localStorage.removeItem("u14_guest");}catch{}}

// ── Supabase teams helpers (un compte peut coacher plusieurs équipes) ──
function defaultSeasonLabel(){
  const d=new Date();const y=d.getFullYear();
  // saison européenne type août→mai : avant juillet on est encore dans la saison qui a commencé l'an dernier
  return d.getMonth()>=6?`${y}-${y+1}`:`${y-1}-${y}`;
}
function mapTeamRow(t,role,label,name){
  return{
    id:t.id,name:t.name,ownerId:t.owner_id||null,category:t.category,coachPin:t.coach_pin||"1234",logoUrl:t.logo_url||"",
    seasonLabel:t.season_label||defaultSeasonLabel(),
    role:role||"owner",
    label:label||(role==="owner"?"Entraîneur principal (T1)":"Entraîneur adjoint (T2)"),
    memberName:name||"",
    playerAccessCode:t.player_access_code||"",
    stripeCustomerId:t.stripe_customer_id||null,
    stripeSubscriptionId:t.stripe_subscription_id||null,
    subscriptionStatus:t.subscription_status||"trialing",
    trialEndsAt:t.trial_ends_at||null,
    currentPeriodEnd:t.current_period_end||null,
  };
}
async function fetchMyTeams(userId){
  // Les comptes T1 historiques peuvent avoir owner_id sur teams sans ligne
  // correspondante dans team_members. On récupère les deux sources afin
  // qu'un propriétaire retrouve son équipe sans passer par un code d'invitation.
  const [membersResult, ownedResult] = await Promise.all([
    supabase.from("team_members").select("role,label,name,teams(*)").eq("user_id",userId),
    supabase.from("teams").select("*").eq("owner_id",userId),
  ]);

  const byId = new Map();
  for(const row of membersResult.data||[]){
    if(!row.teams) continue;
    const isActualOwner=row.teams.owner_id===userId;
    byId.set(row.teams.id,mapTeamRow(row.teams,isActualOwner?"owner":row.role,isActualOwner?"Entraîneur principal (T1)":row.label,row.name));
  }
  for(const team of ownedResult.data||[]){
    if(!byId.has(team.id)){
      byId.set(team.id,mapTeamRow(team,"owner","Entraîneur principal (T1)"));
    }
  }
  if(membersResult.error && ownedResult.error){
    console.error("fetchMyTeams:",membersResult.error,ownedResult.error);
    return [];
  }
  return [...byId.values()];
}
async function createTeam(userId,email,personName,{name,category}){
  const id=uid("team");
  const playerCode=genInviteCode();
  const{error}=await supabase.from("teams").insert({id,name:name||"Mon équipe",category:category||"U14",owner_id:userId,player_access_code:playerCode});
  if(error)return{error:"Impossible de créer l'équipe."};
  const{error:memErr}=await supabase.from("team_members").insert({team_id:id,user_id:userId,role:"owner",label:"Entraîneur principal (T1)",email:email||null,name:personName||null});
  if(memErr)return{error:"Impossible de créer l'équipe."};
  return{id};
}
// Recherche publique d'un code (avant toute connexion Supabase) : nom/logo
// de l'équipe pour affichage, sans exposer de données sensibles.
async function lookupInvite(rawCode){
  const code=(rawCode||"").trim().toUpperCase();
  if(!code)return{error:"Entre un code d'invitation."};
  const{data,error}=await supabase.from("team_invites").select("*,teams(*)").eq("code",code).maybeSingle();
  if(error||!data)return{error:"Code invalide."};
  if(data.expires_at&&new Date(data.expires_at)<new Date())return{error:"Ce code a expiré."};
  if(data.max_uses!=null&&data.use_count>=data.max_uses)return{error:"Ce code a atteint sa limite d'utilisation."};
  if(!data.teams)return{error:"Cette équipe n'existe plus."};
  return{code,team:mapTeamRow(data.teams,"guest")};
}
// Code permanent (non expirant) : accès direct "Se connecter en tant
// que joueur/joueuse", ré-utilisable indéfiniment tant qu'il n'est pas
// régénéré par le coach.
async function lookupPlayerAccessCode(rawCode){
  const code=(rawCode||"").trim().toUpperCase();
  if(!code)return{error:"Entre le code de ton équipe."};
  const{data,error}=await supabase.from("teams").select("*").eq("player_access_code",code).maybeSingle();
  if(error||!data)return{error:"Code invalide."};
  return{team:mapTeamRow(data,"guest")};
}
async function regeneratePlayerAccessCode(teamId){
  const code=genInviteCode();
  const{error}=await supabase.from("teams").update({player_access_code:code}).eq("id",teamId);
  if(error)return{error:"Impossible de régénérer le code."};
  return{code};
}
async function redeemInviteCode(userId,email,personName,rawCode,label){
  const code=(rawCode||"").trim().toUpperCase();
  if(!code)return{error:"Entre un code d'invitation."};
  const{data:invite,error}=await supabase.from("team_invites").select("*").eq("code",code).maybeSingle();
  if(error||!invite)return{error:"Code invalide."};
  if(invite.expires_at&&new Date(invite.expires_at)<new Date())return{error:"Ce code a expiré."};
  if(invite.max_uses!=null&&invite.use_count>=invite.max_uses)return{error:"Ce code a atteint sa limite d'utilisation."};
  const{error:memErr}=await supabase.from("team_members").upsert({team_id:invite.team_id,user_id:userId,role:"coach",label:label||"Entraîneur adjoint (T2)",email:email||null,name:personName||null});
  if(memErr)return{error:"Impossible de rejoindre cette équipe."};
  await supabase.from("team_invites").update({use_count:(invite.use_count||0)+1}).eq("code",invite.code);
  return{teamId:invite.team_id};
}
async function updateTeamProfile(teamId,profile){
  return supabase.from("teams").update({
    name:profile.name||"Mon équipe",
    category:profile.category||"U14",
    coach_pin:profile.coachPin||"1234",
    logo_url:profile.logoUrl||null,
    season_label:profile.seasonLabel||null
  }).eq("id",teamId);
}
// Traduit les erreurs Supabase Auth en messages compréhensibles, sans
// jamais masquer la vraie cause (ex: email non confirmé) derrière un
// message générique trompeur.
function authErrorMessage(err){
  const msg=(err?.message||"").toLowerCase();
  if(msg.includes("email not confirmed"))
    return"Ce compte doit d'abord être confirmé par email. Si la confirmation par email n'est pas censée être utilisée dans cette application, demande à l'administrateur de la désactiver dans les réglages Supabase (Authentication > Providers > Email > \"Confirm email\").";
  if(msg.includes("already registered")||msg.includes("already exists")||msg.includes("user already"))
    return"Un compte existe déjà avec cet email — connecte-toi plutôt avec ce compte et son mot de passe.";
  if(msg.includes("invalid login credentials"))
    return"Email ou mot de passe incorrect.";
  if(msg.includes("rate limit"))
    return"Trop de tentatives, réessaie dans quelques instants.";
  return err?.message||"Une erreur est survenue.";
}
function genInviteCode(){
  const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans caractères ambigus (0/O, 1/I)
  return Array.from({length:7},()=>chars[Math.floor(Math.random()*chars.length)]).join("");
}
async function createInviteCode(teamId){
  const code=genInviteCode();
  const expires_at=new Date(Date.now()+30*86400000).toISOString();
  const{error}=await supabase.from("team_invites").insert({code,team_id:teamId,expires_at});
  if(error)return{error:"Impossible de générer un code."};
  return{code,expiresAt:expires_at};
}
async function getActiveInviteCode(teamId){
  const{data}=await supabase.from("team_invites").select("*").eq("team_id",teamId).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(!data)return null;
  if(data.expires_at&&new Date(data.expires_at)<new Date())return null;
  if(data.max_uses!=null&&data.use_count>=data.max_uses)return null;
  return{code:data.code,expiresAt:data.expires_at};
}
async function fetchTeamCoaches(teamId){
  const{data,error}=await supabase.from("team_members").select("*").eq("team_id",teamId).order("joined_at",{ascending:true});
  if(error)throw error;
  return (data||[]).map(m=>({userId:m.user_id,role:m.role,label:m.label||(m.role==="owner"?"Entraîneur principal (T1)":"Entraîneur adjoint (T2)"),email:m.email||"",name:m.name||"",joinedAt:m.joined_at}));
}
async function updateCoachRole(teamId,userId,level){
  const labels={T1:"Entraîneur principal (T1)",T2:"Entraîneur adjoint (T2)",T3:"Troisième entraîneur (T3)"};
  if(!labels[level])return{error:{message:"Rôle non valide."}};
  const{data,error}=await supabase.from("team_members").update({label:labels[level]}).eq("team_id",teamId).eq("user_id",userId).select("user_id,label").maybeSingle();
  if(error)return{error};
  if(!data)return{error:{message:"Aucun membre modifié. Vérifie les droits d'accès au staff dans Supabase."}};
  return{data};
}
async function removeCoach(teamId,userId){
  return supabase.from("team_members").delete().eq("team_id",teamId).eq("user_id",userId);
}
async function updateMemberName(teamId,userId,name){
  return supabase.from("team_members").update({name:name||null}).eq("team_id",teamId).eq("user_id",userId);
}
// Supprime une équipe et TOUTES ses données liées (joueurs, matchs,
// entraînements, stats, annonces, staff...) via une fonction Postgres qui
// fait tout en une seule transaction côté serveur — plus sûr et plus
// simple que d'enchaîner des dizaines de .delete() côté client.
async function deleteTeamCascade(teamId){
  const{error}=await supabase.rpc("delete_team_cascade",{p_team_id:teamId});
  if(error)return{error:"Impossible de supprimer l'équipe : "+(error.message||"erreur inconnue")};
  return{};
}
// ── Stripe subscription status ──
function isSubscriptionActive(team){
  if(!team)return false;
  if(team.subscriptionStatus==="active"||team.subscriptionStatus==="trialing"&&!team.trialEndsAt)return true;
  if(team.subscriptionStatus==="trialing")return new Date(team.trialEndsAt)>new Date();
  return false;
}
function trialDaysLeft(team){
  if(!team?.trialEndsAt)return null;
  const ms=new Date(team.trialEndsAt)-new Date();
  return Math.max(0,Math.ceil(ms/86400000));
}


/* CONSTANTS */
const POSITIONS=["Gardien","Défenseur","Milieu","Attaquant"];
const POSITION_COLORS={
  "Gardien":{bg:"#fff1e0",text:"#c2650a",ring:"#f59e0b"},
  "Défenseur":{bg:"#E5F7FD",text:"#0876A7",ring:"#00A9E8"},
  "Milieu":{bg:"#e6faec",text:"#16803c",ring:"#22c55e"},
  "Attaquant":{bg:"#ffe7e7",text:"#c0281f",ring:"#ef4444"},
};
function positionColor(pos){return POSITION_COLORS[pos]||{bg:"#f3f3f5",text:"#6b6b7a",ring:"#a0a0ab"};}
const THEMES_SEANCE=["Conservation","Pressing","Finition","Transitions","Jeu de tête","Physique"];
const EVENT_TYPES=[{id:"goal",label:"But",color:"#16a34a"},{id:"penalty",label:"But (pen.)",color:"#16a34a"},{id:"assist",label:"Passe déc.",color:"#0876A7"},{id:"yellow",label:"Carton jaune",color:"#ca8a04"},{id:"red",label:"Carton rouge",color:"#dc2626"}];

function toLocalISODate(d){const y=d.getFullYear();const m=String(d.getMonth()+1).padStart(2,"0");const day=String(d.getDate()).padStart(2,"0");return`${y}-${m}-${day}`;}
function isoToday(){return toLocalISODate(new Date());}
const MATCH_TYPES={championship:{label:"Championnat"},cup:{label:"Coupe"},friendly:{label:"Amical"}};
function matchTypeLabel(type){return MATCH_TYPES[type]?.label||"Amical";}
function addDays(iso,n){const d=new Date(iso+"T00:00:00");d.setDate(d.getDate()+n);return toLocalISODate(d);}
function fmtDateLong(iso){return new Date(iso+"T00:00:00").toLocaleDateString("fr-BE",{weekday:"long",day:"numeric",month:"long"});}
function fmtDateShort(iso){return new Date(iso+"T00:00:00").toLocaleDateString("fr-BE",{day:"2-digit",month:"short"});}
function weekKey(offset=0){const d=new Date();d.setDate(d.getDate()+offset*7);const j=new Date(d.getFullYear(),0,1);return`${d.getFullYear()}-W${Math.ceil((((d-j)/86400000)+j.getDay()+1)/7)}`;}
function weekKeyOf(iso){const d=new Date(iso+"T00:00:00");const j=new Date(d.getFullYear(),0,1);return`${d.getFullYear()}-W${Math.ceil((((d-j)/86400000)+j.getDay()+1)/7)}`;}

/* ── MA CARRIÈRE : moteur de gamification ── */
function fmtMinSec(totalSeconds){
  if(totalSeconds==null||isNaN(totalSeconds))return"--:--";
  const m=Math.floor(totalSeconds/60);const s=Math.round(totalSeconds%60);
  return`${m}:${String(s).padStart(2,"0")}`;
}
function parseMinSec(str){
  const m=String(str||"").trim().match(/^(\d{1,3})[:.\s](\d{1,2})$/);
  if(!m)return null;
  const min=parseInt(m[1],10),sec=parseInt(m[2],10);
  if(sec>59||min<0)return null;
  return min*60+sec;
}
const RANKS=[
  {key:"bronze",label:"Bronze",icon:Medal,min:0,color:"#b08d57"},
  {key:"argent",label:"Argent",icon:Medal,min:2,color:"#9ca3af"},
  {key:"or",label:"Or",icon:Award,min:5,color:"#eab308"},
  {key:"platine",label:"Platine",icon:Gem,min:8,color:"#38bdf8"},
  {key:"diamant",label:"Diamant",icon:Crown,min:12,color:"#a855f7"},
];
function rankFromProgress(pct){let r=RANKS[0];for(const rk of RANKS){if(pct>=rk.min)r=rk;}return r;}
function nextRank(rankKey){const i=RANKS.findIndex(r=>r.key===rankKey);return i>=0&&i<RANKS.length-1?RANKS[i+1]:null;}

function levelFromXp(xp){
  let level=1,threshold=0,step=150;
  while(xp>=threshold+step&&level<200){threshold+=step;level++;step+=60;}
  return{level,xpIntoLevel:xp-threshold,xpForNext:step,progressPct:Math.max(0,Math.min(100,Math.round(((xp-threshold)/step)*100)))};
}

const BADGE_DEFS=[
  {key:"first5k",icon:Footprints,label:"Premier 5 km",check:s=>s.trialsCount>=1},
  {key:"firstPb",icon:Rocket,label:"Premier record personnel",check:s=>s.pbCount>=1},
  {key:"streak4",icon:Flame,label:"4 semaines consécutives",check:s=>s.streakLongest>=4},
  {key:"streak12",icon:Flame,label:"12 semaines consécutives",check:s=>s.streakLongest>=12},
  {key:"phys10",icon:Dumbbell,label:"10 km cumulés",check:s=>s.totalKm>=10},
  {key:"phys50",icon:Dumbbell,label:"50 km cumulés",check:s=>s.totalKm>=50},
  {key:"gain1min",icon:Zap,label:"Gain d'1 minute",check:s=>s.gainSeconds>=60},
  {key:"gain3min",icon:Award,label:"Gain de 3 minutes",check:s=>s.gainSeconds>=180},
  {key:"obj1",icon:Target,label:"Premier objectif atteint",check:s=>s.objectivesReached>=1},
  {key:"obj5",icon:Star,label:"5 objectifs atteints",check:s=>s.objectivesReached>=5},
  {key:"trials5",icon:TrendingUp,label:"5 tests chronométrés",check:s=>s.trialsCount>=5},
  {key:"present10",icon:CheckCircle2,label:"10 entraînements suivis",check:s=>s.presentCount>=10},
  {key:"present25",icon:Trophy,label:"25 entraînements suivis",check:s=>s.presentCount>=25},
];

function computeStreak(trainings,attendanceConfirm,playerId){
  const weeksMap=new Map();
  trainings.filter(t=>t.date<=isoToday()).forEach(t=>{
    const wk=weekKeyOf(t.date);
    if(!weeksMap.has(wk))weeksMap.set(wk,[]);
    weeksMap.get(wk).push(t);
  });
  const weeks=[...weeksMap.keys()].sort();
  let longest=0,run=0;
  for(const wk of weeks){
    const present=weeksMap.get(wk).some(t=>attendanceConfirm[`${t.id}_${playerId}`]==="present");
    if(present){run++;longest=Math.max(longest,run);}else{run=0;}
  }
  return{current:run,longest};
}

function computeXp({presentCount,totalKm,trialsCount,pbCount,objectivesReached,badgesCount,streakLongest}){
  return presentCount*50
    +Math.round(totalKm)*10
    +trialsCount*100
    +pbCount*250
    +objectivesReached*300
    +badgesCount*100
    +Math.floor(streakLongest/4)*150;
}

function computeCareerStats(player,{trainings,attendanceConfirm,kmLogs,timeTrials,objectiveHistory,manualBadges}){
  const pid=player.id;
  const myTrials=timeTrials.filter(t=>t.playerId===pid&&t.status!=="rejected"&&t.status!=="pending").sort((a,b)=>a.date.localeCompare(b.date));
  const myPendingTrials=timeTrials.filter(t=>t.playerId===pid&&t.status==="pending").sort((a,b)=>a.date.localeCompare(b.date));
  const myObjectives=objectiveHistory.filter(o=>o.playerId===pid).sort((a,b)=>new Date(a.setAt)-new Date(b.setAt));
  const presentCount=trainings.filter(t=>attendanceConfirm[`${t.id}_${pid}`]==="present").length;
  const totalKm=Object.entries(kmLogs).filter(([k])=>k.endsWith(`_${pid}`)).reduce((s,[,v])=>s+v,0);

  let bestSoFar=Infinity,pbCount=0;
  const trialsWithPb=myTrials.map((t,i)=>{
    const isPb=t.timeSeconds<bestSoFar;
    if(isPb)bestSoFar=t.timeSeconds;
    const counted=isPb&&i>0; // le tout premier test n'est pas un "record battu"
    return{...t,isPb:counted};
  });
  pbCount=trialsWithPb.filter(t=>t.isPb).length;

  const firstTime=myTrials.length?myTrials[0].timeSeconds:null;
  const bestTime=myTrials.length?Math.min(...myTrials.map(t=>t.timeSeconds)):null;
  const currentTime=myTrials.length?myTrials[myTrials.length-1].timeSeconds:null;
  const objectivesReached=myObjectives.filter(o=>o.achievedAt).length;
  const currentObjective=myObjectives.find(o=>!o.achievedAt)||null;
  const streak=computeStreak(trainings,attendanceConfirm,pid);
  const gainSeconds=firstTime!=null&&bestTime!=null?Math.max(0,firstTime-bestTime):0;
  const progressPct=firstTime?Math.round((gainSeconds/firstTime)*1000)/10:0;

  const monthStart=isoToday().slice(0,7)+"-01";
  const beforeMonth=myTrials.filter(t=>t.date<monthStart);
  const bestBeforeMonth=beforeMonth.length?Math.min(...beforeMonth.map(t=>t.timeSeconds)):firstTime;
  const monthGain=bestBeforeMonth!=null&&bestTime!=null?Math.max(0,bestBeforeMonth-bestTime):0;

  const myManualKeys=new Set((manualBadges||[]).filter(m=>m.playerId===pid).map(m=>m.badgeKey));
  const statsForBadges={trialsCount:myTrials.length,pbCount,streakLongest:streak.longest,totalKm,gainSeconds,objectivesReached,presentCount};
  const badges=BADGE_DEFS.filter(b=>b.check(statsForBadges)||myManualKeys.has(b.key)).map(b=>({...b,manual:!b.check(statsForBadges)&&myManualKeys.has(b.key)}));
  const xp=computeXp({presentCount,totalKm,trialsCount:myTrials.length,pbCount,objectivesReached,badgesCount:badges.length,streakLongest:streak.longest});
  const levelInfo=levelFromXp(xp);
  const rank=rankFromProgress(progressPct);

  return{
    xp,level:levelInfo.level,levelProgressPct:levelInfo.progressPct,xpIntoLevel:levelInfo.xpIntoLevel,xpForNext:levelInfo.xpForNext,
    rank,progressPct,streak,
    firstTime,bestTime,currentTime,gainSeconds,monthGain,
    trials:trialsWithPb,objectives:myObjectives,currentObjective,objectivesReached,
    badges,totalKm,presentCount,pendingTrials:myPendingTrials,
  };
}

/* UI PRIMITIVES */
const YC=()=><span style={{display:"inline-block",width:10,height:14,background:"#f59e0b",borderRadius:2,flexShrink:0}}/>;
const RC=()=><span style={{display:"inline-block",width:10,height:14,background:"#ef4444",borderRadius:2,flexShrink:0}}/>;
function EventIcon({type}){if(type==="goal")return<CircleDot size={13} color="#172B40"/>;if(type==="penalty")return<CircleDot size={13} color="#172B40"/>;if(type==="assist")return<Target size={12} color="#0876A7"/>;if(type==="yellow")return<YC/>;if(type==="red")return<RC/>;return null;}
function ProgressBar({value,max,height=5,color="#e02020"}){const pct=max>0?Math.min(100,Math.round((value/max)*100)):0;return<div style={{width:"100%",background:"#f0f0f2",borderRadius:999,height,overflow:"hidden"}}><div style={{width:`${pct}%`,height:"100%",background:color,borderRadius:999,transition:"width 0.5s ease"}}/></div>;}
function SectionTitle({title,subtitle,action}){
  return(
    <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:18,flexWrap:"wrap",gap:10}}>
      <div>
        <h2 style={{fontSize:28,fontWeight:800,margin:0,color:"#10243A",letterSpacing:-0.3}}>{title}</h2>
        {subtitle&&<p style={{margin:"3px 0 0",color:"#8e8e99",fontSize:12.5,fontWeight:500}}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Badge({children,tone="default"}){const S={default:{bg:"#f3f3f5",color:"#6b6b7a"},present:{bg:"#dcfce7",color:"#16a34a"},absent:{bg:"#fee2e2",color:"#dc2626"},waiting:{bg:"#fef9c3",color:"#92400e"},excused:{bg:"#fef9c3",color:"#92400e"},accent:{bg:"rgba(0,169,232,0.12)",color:"#10243A"},blue:{bg:"#E5F7FD",color:"#0876A7"},dark:{bg:"#19334C",color:"#00A9E8"}};const s=S[tone]||S.default;return<span style={{background:s.bg,color:s.color,fontSize:11,fontWeight:700,padding:"3px 8px",borderRadius:6,display:"inline-flex",alignItems:"center",gap:3,whiteSpace:"nowrap"}}>{children}</span>;}
function Card({children,style,onClick,dark=false,accent=false}){
  const base={borderRadius:22,padding:"18px 20px",cursor:onClick?"pointer":"default",transition:"all 0.15s",position:"relative",overflow:"hidden"};
  const theme=dark
    ?{background:"#10243A",color:"#fff",boxShadow:"0 4px 20px rgba(0,0,0,0.15)"}
    :accent
    ?{background:"#00A9E8",color:"#19334C",boxShadow:"0 4px 16px rgba(64,98,228,0.3)"}
    :{background:"#fff",boxShadow:"0 2px 10px rgba(13,13,13,.06)"};
  return<div onClick={onClick} style={{...base,...theme,...style}}>{children}</div>;
}


function Btn({children,onClick,variant="primary",size="md",style,type="button",disabled}){
  const base={fontFamily:"inherit",fontWeight:700,border:"none",cursor:disabled?"not-allowed":"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,transition:"all 0.12s",opacity:disabled?0.4:1,whiteSpace:"nowrap"};
  const sizes={sm:{padding:"7px 15px",fontSize:12.5,borderRadius:999},md:{padding:"10px 20px",fontSize:14,borderRadius:999},lg:{padding:"13px 26px",fontSize:15,borderRadius:999}};
  const variants={
    primary:{background:"#19334C",color:"#fff"},
    accent:{background:"#00A9E8",color:"#fff"},
    ghost:{background:"transparent",color:"#19334C",border:"1.5px solid #e0e0e5"},
    danger:{background:"#fff0f0",color:"#dc2626",border:"1.5px solid #fecaca"},
    subtle:{background:"#f4f4f6",color:"#3c3c43"},
    green:{background:"rgba(0,169,232,0.12)",color:"#10243A",border:"1.5px solid rgba(64,98,228,0.25)"},
  };
  return<button type={type} disabled={disabled} onClick={onClick} style={{...base,...sizes[size],...(variants[variant]||variants.primary),...style}}>{children}</button>;
}
function Modal({title,onClose,children,width=480}){
  useEffect(()=>{
    const onKey=e=>{if(e.key==="Escape")onClose?.();};
    window.addEventListener("keydown",onKey);
    return()=>window.removeEventListener("keydown",onKey);
  },[onClose]);
  const hasTitle=!!title;
  return<div className="modal-overlay" onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(7,22,38,0.48)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:"max(14px, env(safe-area-inset-top)) 12px max(14px, env(safe-area-inset-bottom))",backdropFilter:"blur(8px)",overflowY:"auto",WebkitOverflowScrolling:"touch"}}>
    <div role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} className="modal-panel" style={{position:"relative",background:"#fff",borderRadius:22,width:"100%",maxWidth:width,maxHeight:"calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 28px)",minHeight:0,margin:"auto",boxShadow:"0 24px 64px rgba(0,0,0,0.18)",display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <div className="modal-panel-head" style={{position:"sticky",top:0,zIndex:5,display:"flex",justifyContent:hasTitle?"space-between":"flex-end",alignItems:"center",padding:hasTitle?"18px 20px 12px":"8px 12px 0",minHeight:hasTitle?54:48,flexShrink:0,background:"#fff"}}>
        {hasTitle&&<h2 style={{fontSize:16,margin:0,fontWeight:700,color:"#172B40"}}>{title}</h2>}
        <button type="button" aria-label="Fermer la fenêtre" onClick={onClose} style={{position:"static",zIndex:6,background:"#F1F4F7",border:"1px solid #E1E8EE",borderRadius:12,width:40,height:40,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#19334C",flexShrink:0,touchAction:"manipulation"}}><X size={18}/></button>
      </div>
      <div className="modal-panel-body" style={{padding:"0 20px 20px",overflowY:"auto",minHeight:0,WebkitOverflowScrolling:"touch",overscrollBehavior:"contain",touchAction:"pan-y"}}>
        {children}
      </div>
    </div>
  </div>;
}

function ImageLightbox({src,alt,fileName,onClose}){
  useEffect(()=>{
    const onKey=e=>{if(e.key==="Escape")onClose();};
    window.addEventListener("keydown",onKey);
    return()=>window.removeEventListener("keydown",onKey);
  },[]);
  return<div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(10,10,11,0.94)",zIndex:1200,display:"flex",alignItems:"center",justifyContent:"center",padding:"calc(env(safe-area-inset-top, 0px) + 72px) 16px calc(env(safe-area-inset-bottom, 0px) + 24px)"}}>
    <button type="button" aria-label="Fermer l’aperçu" onClick={e=>{e.stopPropagation();onClose();}} style={{position:"fixed",top:"calc(env(safe-area-inset-top, 0px) + 12px)",right:16,zIndex:1201,background:"#19334C",border:"1px solid rgba(255,255,255,.35)",borderRadius:14,width:48,height:48,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff",boxShadow:"0 4px 18px rgba(0,0,0,.35)",touchAction:"manipulation"}}><X size={22}/></button>
    {fileName&&<a href={src} download={fileName} onClick={e=>e.stopPropagation()} style={{position:"absolute",top:20,left:20,background:"rgba(255,255,255,0.1)",border:"none",borderRadius:10,padding:"9px 14px",display:"flex",alignItems:"center",gap:7,cursor:"pointer",color:"#fff",fontSize:12.5,fontWeight:700,textDecoration:"none",fontFamily:"inherit"}}><Download size={15}/> Télécharger</a>}
    <img src={src} alt={alt||""} onClick={e=>e.stopPropagation()} style={{maxWidth:"92vw",maxHeight:"88vh",objectFit:"contain",borderRadius:10,boxShadow:"0 24px 80px rgba(0,0,0,0.5)"}}/>
  </div>;
}
function Field({label,children}){return<div style={{marginBottom:13}}><label style={{display:"block",fontSize:11,color:"#8e8e99",marginBottom:5,fontWeight:700,textTransform:"uppercase",letterSpacing:0.6}}>{label}</label>{children}</div>;}
const iS={width:"100%",background:"#f7f7f9",border:"1px solid #e8e8ec",borderRadius:9,padding:"9px 12px",color:"#172B40",fontSize:13.5,fontFamily:"inherit",outline:"none",boxSizing:"border-box"};
function Input(props){return<input {...props} style={{...iS,...(props.style||{})}}/>;}
function PasswordInput({style,...props}){
  const[show,setShow]=useState(false);
  return<div style={{position:"relative"}}>
    <input {...props} type={show?"text":"password"} style={{...iS,paddingRight:38,...style}}/>
    <button type="button" onClick={()=>setShow(s=>!s)} tabIndex={-1} style={{position:"absolute",right:9,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#a0a0ab",padding:4,display:"flex",alignItems:"center"}}>
      {show?<EyeOff size={15}/>:<Eye size={15}/>}
    </button>
  </div>;
}
function Select(props){return<select {...props} style={{...iS,...(props.style||{})}}/>;}
function TextArea(props){return<textarea {...props} style={{...iS,resize:"vertical",minHeight:72,...(props.style||{})}}/>;}
function EmptyState({icon:Icon,title,body}){return<div style={{textAlign:"center",padding:"48px 20px"}}><div style={{width:52,height:52,borderRadius:13,background:"#f3f3f5",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}><Icon size={22} color="#c0c0cc"/></div><p style={{fontWeight:700,color:"#172B40",margin:"0 0 4px",fontSize:15}}>{title}</p><p style={{fontSize:13,margin:0,color:"#8e8e99"}}>{body}</p></div>;}
function Avatar({player,size=36}){
  const i=`${player.firstName?.[0]||""}${player.lastName?.[0]||""}`.toUpperCase();
  if(player.photo)return<img src={player.photo} alt="" style={{width:size,height:size,borderRadius:"50%",objectFit:"cover",flexShrink:0}}/>;
  const pc=player.position?positionColor(player.position):null;
  const bg=pc?pc.bg:`hsl(${(player.firstName?.charCodeAt(0)||65)*5%360},55%,90%)`;
  const color=pc?pc.text:`hsl(${(player.firstName?.charCodeAt(0)||65)*5%360},45%,38%)`;
  return<div style={{width:size,height:size,borderRadius:"50%",background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.36,fontWeight:700,color,flexShrink:0}}>{i}</div>;
}

/* NAV */
const NAV_COACH=[
 {id:"dashboard",label:"Accueil",icon:Home},
 {id:"matches",label:"Matchs",icon:Swords},
 {id:"standings",label:"Classement",icon:Medal},
 {id:"chat",label:"Vestiaire",icon:MessageCircle},
 {id:"calendar",label:"Calendrier",icon:CalendarDays},
 {id:"roster",label:"Effectif",icon:Users},
 {id:"attendance",label:"Présences",icon:ClipboardCheck},
 {id:"profile",label:"Mon profil",icon:Users},
 {id:"career",label:"Statistiques",icon:Trophy},
 {id:"sessions",label:"Séances",icon:BookOpen},
 {id:"physical",label:"Préparation physique",icon:Activity},
 {id:"challenges",label:"Défis",icon:Flame},
 {id:"announcements",label:"Actualités",icon:Megaphone},
 {id:"documents",label:"Documents",icon:FileText},
 {id:"collective",label:"Objectif collectif",icon:Target},
 {id:"vacations",label:"Absences",icon:Plane},
 {id:"settings",label:"Paramètres",icon:Settings}
];
const NAV_PLAYER=[
 {id:"dashboard",label:"Accueil",icon:Home},
 {id:"matches",label:"Matchs",icon:Swords},
 {id:"standings",label:"Classement",icon:Medal},
 {id:"roster",label:"Effectif",icon:Users},
 {id:"chat",label:"Vestiaire",icon:MessageCircle},
 {id:"calendar",label:"Calendrier",icon:CalendarDays},
 {id:"career",label:"Ma progression",icon:Trophy},
 {id:"physical",label:"Préparation physique",icon:Activity},
 {id:"challenges",label:"Défis",icon:Flame},
 {id:"announcements",label:"Actualités",icon:Megaphone},
 {id:"documents",label:"Documents",icon:FileText},
 {id:"collective",label:"Objectif collectif",icon:Target},
 {id:"vacations",label:"Mes disponibilités",icon:Plane},
 {id:"settings",label:"Paramètres",icon:Settings}
];

// Logo géré dynamiquement — stocké en localStorage
function useClubLogo(teamProfile, teamId, onProfileUpdate){
  const logo = teamProfile?.logoUrl || "";
  async function setLogo(dataUrl){
    if(!teamId) return;
    const updated = {...(teamProfile||{}), logoUrl: dataUrl};
    if(onProfileUpdate) onProfileUpdate(updated);
    await supabase.from("teams").update({logo_url: dataUrl||null}).eq("id", teamId);
  }
  return {logo, setLogo};
}


const NAV_SECTIONS_COACH=[
 {id:"home",section:"",items:["dashboard"]},
 {id:"matchday",section:"LE TERRAIN",items:["matches","standings","calendar","sessions","attendance"]},
 {id:"communication",section:"COMMUNICATION",items:["chat"]},
 {id:"squad",section:"L'ÉQUIPE",items:["roster","announcements","vacations","documents"]},
 {id:"performance",section:"PROGRESSION",items:["career","physical","challenges","collective"]},
 {id:"admin",section:"PARAMÈTRES",items:["settings"]}
];
const NAV_SECTIONS_PLAYER=[
 {id:"home",section:"",items:["dashboard"]},
 {id:"matchday",section:"LE TERRAIN",items:["matches","standings","calendar"]},
 {id:"communication",section:"COMMUNICATION",items:["chat"]},
 {id:"squad",section:"L'ÉQUIPE",items:["roster","announcements","vacations","documents"]},
 {id:"performance",section:"MA PROGRESSION",items:["career","physical","challenges","collective"]},
 {id:"admin",section:"PARAMÈTRES",items:["settings"]}
];

function Sidebar({role,currentPlayer,page,setPage,onSignOut,mobileOpen,setMobileOpen,clubLogo,onLogoChange,currentTeam,teamsCount,onSwitchTeam,memberName,memberLabel,unreadChatCount=0,unreadAnnouncementCount=0}){
  const allNav=role==="coach"?NAV_COACH:NAV_PLAYER;
  const visibleNav=allNav.filter(item=>item.id!=="standings"||/hensies/i.test(currentTeam?.name||""));
  const sections=role==="coach"?NAV_SECTIONS_COACH:NAV_SECTIONS_PLAYER;
  const activeSection=sections.find(g=>g.items.includes(page))?.id||"home";
  const [expanded,setExpanded]=useState("all");
  useEffect(()=>{setExpanded("all");},[activeSection]);
  return(
    <>
      {mobileOpen&&<div className="mobile-overlay" onClick={()=>setMobileOpen(false)} style={{position:"fixed",inset:0,background:"rgba(16,36,58,0.42)",zIndex:199,backdropFilter:"blur(4px)"}}/>}
      <aside className={`sidebar${mobileOpen?" sidebar-open":""}`}>
        {/* Logo area */}
        <div className="sidebar-logo-area">
          <div style={{position:"relative",flexShrink:0}}>
            {clubLogo
              ? <img src={clubLogo} alt="Logo" style={{width:40,height:40,borderRadius:11,objectFit:"cover"}}/>
              : <div style={{width:40,height:40,borderRadius:11,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center"}}><Shield size={19} color="#00A9E8" strokeWidth={2}/></div>
            }
            {role==="coach"&&<input type="file" accept="image/*" title="Changer le logo" onChange={e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>onLogoChange(ev.target.result);r.readAsDataURL(f);}} style={{position:"absolute",inset:0,opacity:0,cursor:"pointer",width:"100%",height:"100%"}}/>}
          </div>
          <div>
            <p style={{fontWeight:800,fontSize:14,color:"#F4F8FC",letterSpacing:-0.3,lineHeight:1.2}}>{currentTeam?.name||"Mon équipe"}</p>
            <p style={{fontSize:11,color:"#A8BACB",fontWeight:500,marginTop:1}}>{currentTeam?.category||"U14"}</p>
          </div>
        </div>

        <button type="button" className={`sidebar-profile-cta${page==="profile"?" active":""}`} onClick={()=>setPage("profile")}>
          {currentPlayer?.photo?<Avatar player={currentPlayer} size={34}/>:<span className="sidebar-profile-placeholder"><UserRound size={19}/></span>}
          <span className="sidebar-profile-copy"><b>{role==="coach"?(memberName||"Mon profil"):(currentPlayer?currentPlayer.firstName+" "+currentPlayer.lastName:"Mon profil")}</b><small>Mon profil personnel</small></span>
          <ChevronRight size={15}/>
        </button>

        {/* Nav */}
        <nav className="sidebar-nav">
          {sections.map(group=>{
            const navItems=visibleNav.filter(n=>group.items.includes(n.id));
            if(!navItems.length)return null;
            const open=true;
            const active=group.items.includes(page);
            const GroupIcon=({home:Home,matchday:CalendarDays,squad:Users,performance:TrendingUp,club:Megaphone,admin:Settings})[group.id]||Package;
            if(group.id==="home"){
              const item=navItems[0],Icon=item.icon;
              return <button key={group.id} onClick={()=>setPage(item.id)} className={`snav-item nav-home${page===item.id?" active":""}`}><Icon size={17}/><span>{item.label}</span></button>;
            }
            return <div key={group.id} className={`sidebar-group${open?" is-open":""}`}>
              {group.section&&<div className="sidebar-group-heading"><span>{group.section}</span>{active&&<i className="sidebar-group-dot"/>}</div>}
              {open&&<div className="sidebar-group-items">{navItems.map(it=>{
                const Icon=it.icon,isActive=page===it.id;const hasUnread=it.id==="chat"?unreadChatCount>0:it.id==="announcements"?unreadAnnouncementCount>0:false;
                return <button key={it.id} onClick={()=>setPage(it.id)} className={`snav-item${isActive?" active":""}`}><span style={{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Icon size={16} strokeWidth={isActive?2.2:1.8}/>{hasUnread&&<i aria-label="Nouveautés non lues" title="Nouveautés non lues" style={{position:"absolute",width:8,height:8,borderRadius:"50%",background:"#EF4444",border:"2px solid #071F35",right:-5,top:-4}}/>}</span><span>{it.label}</span></button>;
              })}</div>}
            </div>;
          })}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          {role==="coach"&&memberName&&<div style={{padding:"6px 10px 10px"}}>
            <p style={{margin:0,fontSize:12.5,fontWeight:800,color:"#F4F8FC",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{memberName}</p>
            <p style={{margin:0,fontSize:10.5,color:"#00A9E8",fontWeight:700}}>{memberLabel}</p>
          </div>}
          {role==="coach"&&<button onClick={onSwitchTeam} className="snav-item" style={{color:"#A8BACB"}}>
            <Repeat size={17} style={{flexShrink:0}}/>
            <span>{teamsCount>1?"Changer d'équipe":"Ajouter une équipe"}</span>
          </button>}
          <button onClick={onSignOut} className="snav-item" style={{color:"#8e8e99"}}>
            <LogOut size={17} style={{flexShrink:0}}/>
            <span>{role==="coach"?"Se déconnecter":"Quitter"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}


function MobileTopbar({title,onMenuClick}){
  return<div className="mobile-topbar">
    <button onClick={onMenuClick} style={{background:"rgba(64,98,228,0.1)",border:"none",borderRadius:9,width:35,height:35,display:"flex",alignItems:"center",justifyContent:"center",color:"#10243A",cursor:"pointer"}}><Menu size={16}/></button>
    <p style={{color:"#172B40",fontWeight:800,fontSize:15,margin:0,flex:1,textAlign:"center",letterSpacing:-0.3}}>{title}</p>
    <div style={{width:35}}/>
  </div>;
}

// ── Main Header (MyOnze-style top bar inside white panel) ──
function MainHeader({currentTeam,currentPlayer,role,clubLogo,page,allNav,onGoSettings,onGoProfile,onSignOut,memberFirstName,unreadCount,onGoNotifications}){
  const label=allNav.find(i=>i.id===page)?.label||"";
  const today=new Date().toLocaleDateString("fr-BE",{weekday:"long",day:"numeric",month:"long"});
  const todayCap=today.charAt(0).toUpperCase()+today.slice(1);
  const[showMenu,setShowMenu]=useState(false);
  return(
    <div className="main-header">
      <div>
        <p style={{fontSize:13,color:"#00A9E8",fontWeight:700,margin:"0 0 3px",letterSpacing:0.2}}>{todayCap}</p>
        <h1 style={{fontSize:28,fontWeight:900,color:"#19334C",letterSpacing:-0.6,lineHeight:1}}>{label}</h1>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:9}}>
        {/* Team chip → settings */}
        <button onClick={onGoSettings} style={{display:"flex",alignItems:"center",gap:9,padding:"0 16px",height:38,borderRadius:999,background:"#19334C",border:"none",cursor:"pointer",fontFamily:"inherit",transition:"opacity 0.12s",boxSizing:"border-box"}}>
          <span style={{width:20,height:20,borderRadius:6,overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            {clubLogo
              ? <img src={clubLogo} alt="" style={{width:20,height:20,objectFit:"cover"}}/>
              : <Shield size={14} color="#00A9E8"/>
            }
          </span>
          <span style={{fontSize:14,fontWeight:700,color:"#fff",lineHeight:1,whiteSpace:"nowrap"}}>{currentTeam?.name||"Mon équipe"}</span>
        </button>
        {/* Profile chip → dropdown */}
        <div style={{position:"relative"}}>
          <button onClick={()=>setShowMenu(m=>!m)} style={{display:"flex",alignItems:"center",gap:9,padding:"0 16px",height:38,borderRadius:999,background:"#00A9E8",border:"none",cursor:"pointer",fontFamily:"inherit",transition:"opacity 0.12s",boxSizing:"border-box"}}>
            <span style={{width:20,height:20,borderRadius:role==="coach"?6:"50%",overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              {role==="coach"
                ? <UserRound size={16} color="#19334C"/>
                : currentPlayer?<Avatar player={currentPlayer} size={20}/>:<UserRound size={16} color="#19334C"/>
              }
            </span>
            {role==="coach"
              ? <span style={{fontSize:14,fontWeight:700,color:"#19334C",lineHeight:1,whiteSpace:"nowrap"}}>{memberFirstName||"Mon profil"}</span>
              : currentPlayer?<span style={{fontSize:14,fontWeight:700,color:"#19334C",lineHeight:1,whiteSpace:"nowrap"}}>{currentPlayer.firstName} {currentPlayer.lastName[0]}.</span>:null
            }
          </button>
          {showMenu&&<>
            <div onClick={()=>setShowMenu(false)} style={{position:"fixed",inset:0,zIndex:49}}/>
            <div style={{position:"absolute",right:0,top:"calc(100% + 8px)",background:"#fff",borderRadius:16,boxShadow:"0 8px 40px rgba(0,0,0,0.12),0 0 0 1px rgba(0,0,0,0.05)",padding:"6px",minWidth:210,zIndex:50}}>
              <button onClick={()=>{setShowMenu(false);onGoProfile();}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:10,border:"none",background:"transparent",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:700,color:"#172B40",textAlign:"left"}}>
                {currentPlayer?<Avatar player={currentPlayer} size={22}/>:<UserRound size={17} color="#00A6E2"/>}Mon profil
              </button>
              {role==="coach"&&<button onClick={()=>{setShowMenu(false);onGoSettings();}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:10,border:"none",background:"transparent",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:600,color:"#172B40",textAlign:"left"}}>
                <Settings size={15} color="#8e8e99"/>Paramètres équipe
              </button>}
              <div style={{height:1,background:"#f0f0f2",margin:"4px 0"}}/>
              <button onClick={async()=>{setShowMenu(false);if(onSignOut)onSignOut();}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:10,border:"none",background:"transparent",cursor:"pointer",fontFamily:"inherit",fontSize:13,fontWeight:600,color:"#dc2626",textAlign:"left"}}>
                <LogOut size={15}/>{role==="coach"?"Déconnexion complète":"Quitter"}
              </button>
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}


function ResetPasswordScreen({onDone}){
  const[password,setPassword]=useState("");
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  async function submit(){
    if(password.length<6){setError("Minimum 6 caractères.");return;}
    setLoading(true);setError("");
    const{error:e}=await supabase.auth.updateUser({password});
    setLoading(false);
    if(e){setError(e.message);return;}
    await supabase.auth.signOut();
    onDone();
  }
  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{width:54,height:54,borderRadius:14,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px"}}><Key size={22} color="#00A9E8"/></div>
          <h1 style={{fontSize:19,fontWeight:800,margin:"0 0 4px",color:"#172B40"}}>Nouveau mot de passe</h1>
          <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Choisis un nouveau mot de passe pour ton compte</p>
        </div>
        <Field label="Nouveau mot de passe"><PasswordInput value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimum 6 caractères"/></Field>
        {error&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{error}</p>}
        <Btn variant="primary" style={{width:"100%",marginTop:6}} disabled={loading} onClick={submit}>{loading?"...":"Enregistrer et me connecter"}</Btn>
      </div>
    </div>
  );
}

function AuthScreen({onAuth,onWantInvite,onWantPlayerLogin}){
  const[screen,setScreen]=useState("select"); // select | auth
  const[mode,setMode]=useState("login"); // login | register | forgot
  const[email,setEmail]=useState("");
  const[password,setPassword]=useState("");
  const[remember,setRemember]=useState(getRememberPref());
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const[success,setSuccess]=useState("");

  async function handleLogin(){
    if(!email||!password){setError("Remplis tous les champs.");return;}
    setLoading(true);setError("");
    setRememberPref(remember);
    const{data,error:e}=await supabase.auth.signInWithPassword({email,password});
    setLoading(false);
    if(e){setError(authErrorMessage(e));return;}
    onAuth(data.user);
  }

  async function handleRegister(){
    if(!email||!password){setError("Remplis tous les champs.");return;}
    if(password.length<6){setError("Mot de passe minimum 6 caractères.");return;}
    setLoading(true);setError("");
    setRememberPref(remember);
    const{data,error:e}=await supabase.auth.signUp({email,password});
    setLoading(false);
    if(e){
      setError(authErrorMessage(e));
      if((e.message||"").toLowerCase().includes("already"))setMode("login");
      return;
    }
    if(data.session){
      // Confirmation email désactivée : session déjà active, direction création d'équipe
      onAuth(data.user);
    }else{
      setSuccess("Compte créé ! Tu peux maintenant te connecter.");
      setMode("login");
    }
  }

  async function handleForgot(){
    if(!email){setError("Entre ton email.");return;}
    setLoading(true);setError("");
    const{error:e}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});
    setLoading(false);
    if(e){setError(authErrorMessage(e));return;}
    setSuccess("Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé. Vérifie aussi tes spams.");
  }

  // ── Étape 1 : à quel titre viens-tu ? (obligatoire, évite les comptes créés par erreur) ──
  if(screen==="select")return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{width:54,height:54,borderRadius:14,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",boxShadow:"0 8px 24px rgba(0,0,0,0.2)"}}><Shield size={24} color="#00A9E8"/></div>
          <h1 style={{fontSize:21,fontWeight:800,margin:"0 0 3px",color:"#172B40",letterSpacing:-0.4}}>My Eleven</h1>
          <p style={{color:"#8e8e99",fontSize:12.5,margin:0}}>Tu es ici en tant que...</p>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <button onClick={()=>setScreen("auth")} style={{display:"flex",alignItems:"center",gap:13,padding:"15px 16px",borderRadius:14,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
            <div style={{width:38,height:38,borderRadius:10,background:"#eefaf1",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Shield size={17} color="#10243A"/></div>
            <div><p style={{margin:0,fontSize:14,fontWeight:800,color:"#172B40"}}>Coach principal (T1)</p><p style={{margin:0,fontSize:11.5,color:"#a0a0ab"}}>Je gère le club — compte email requis</p></div>
          </button>
          <button onClick={onWantInvite} style={{display:"flex",alignItems:"center",gap:13,padding:"15px 16px",borderRadius:14,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
            <div style={{width:38,height:38,borderRadius:10,background:"#f3f3f5",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Ticket size={17} color="#6b6b7a"/></div>
            <div><p style={{margin:0,fontSize:14,fontWeight:800,color:"#172B40"}}>Staff (coach adjoint, délégué·e)</p><p style={{margin:0,fontSize:11.5,color:"#a0a0ab"}}>J'ai un code du club</p></div>
          </button>
          <button onClick={onWantPlayerLogin} style={{display:"flex",alignItems:"center",gap:13,padding:"15px 16px",borderRadius:14,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
            <div style={{width:38,height:38,borderRadius:10,background:"#f3f3f5",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><CircleDot size={17} color="#6b6b7a"/></div>
            <div><p style={{margin:0,fontSize:14,fontWeight:800,color:"#172B40"}}>Joueur / joueuse</p><p style={{margin:0,fontSize:11.5,color:"#a0a0ab"}}>J'ai un code du club — pas d'email</p></div>
          </button>
        </div>
      </div>
    </div>
  );

  if(mode==="forgot")return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        <button onClick={()=>{setMode("login");setError("");setSuccess("");}} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
        <div style={{textAlign:"center",marginBottom:24}}>
          <h1 style={{fontSize:19,fontWeight:800,margin:"0 0 4px",color:"#172B40"}}>Mot de passe oublié</h1>
          <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>On t'envoie un lien de réinitialisation par email</p>
        </div>
        {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",borderRadius:9,padding:"10px 14px",marginBottom:14,fontSize:12.5,color:"#dc2626",fontWeight:600}}>{error}</div>}
        {success&&<div style={{background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:9,padding:"10px 14px",marginBottom:14,fontSize:12.5,color:"#16a34a",fontWeight:600,lineHeight:1.5}}>{success}</div>}
        <Field label="Email"><Input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="coach@example.com"/></Field>
        <Btn variant="primary" style={{width:"100%",marginTop:6}} disabled={loading} onClick={handleForgot}>{loading?"...":"Envoyer le lien"}</Btn>
      </div>
    </div>
  );

  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        <button onClick={()=>{setScreen("select");setError("");setSuccess("");}} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{width:54,height:54,borderRadius:14,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",boxShadow:"0 8px 24px rgba(0,0,0,0.2)"}}><Shield size={24} color="#00A9E8"/></div>
          <h1 style={{fontSize:21,fontWeight:800,margin:"0 0 3px",color:"#172B40",letterSpacing:-0.4}}>Espace coach principal</h1>
          <p style={{color:"#8e8e99",fontSize:12.5,margin:0}}>{mode==="login"?"Connexion à ton espace":"Créer ton compte gérant"}</p>
        </div>

        {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",borderRadius:9,padding:"10px 14px",marginBottom:14,fontSize:12.5,color:"#dc2626",fontWeight:600}}>{error}</div>}
        {success&&<div style={{background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:9,padding:"10px 14px",marginBottom:14,fontSize:12.5,color:"#16a34a",fontWeight:600}}>{success}</div>}

        <Field label="Email"><Input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="coach@example.com"/></Field>
        <Field label="Mot de passe"><PasswordInput value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="register"?"Minimum 6 caractères":"••••••••"}/></Field>

        <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",margin:"2px 0 4px"}}>
          <input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} style={{width:15,height:15,accentColor:"#00A9E8",cursor:"pointer"}}/>
          <span style={{fontSize:12.5,color:"#6b6b7a",fontWeight:500}}>Rester connecté sur cet appareil</span>
        </label>
        {mode==="login"&&<button onClick={()=>{setMode("forgot");setError("");setSuccess("");}} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12,cursor:"pointer",fontFamily:"inherit",padding:0,margin:"0 0 4px"}}>Mot de passe oublié ?</button>}

        <Btn variant="primary" style={{width:"100%",marginTop:8,padding:"12px"}} disabled={loading} onClick={mode==="login"?handleLogin:handleRegister}>
          {loading?"Chargement...":mode==="login"?"Se connecter":"Créer mon compte"}
        </Btn>
        {mode==="register"&&<p style={{fontSize:11.5,color:"#a0a0ab",margin:"10px 0 0",textAlign:"center",lineHeight:1.5}}>Tu pourras ensuite créer ton profil et ta première équipe.</p>}

        <div style={{textAlign:"center",marginTop:16}}>
          {mode==="login"
            ? <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Pas encore de compte ? <button onClick={()=>{setMode("register");setError("");}} style={{background:"none",border:"none",color:"#00A9E8",fontWeight:700,cursor:"pointer",fontFamily:"inherit",fontSize:12.5}}>Créer un compte</button></p>
            : <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Déjà un compte ? <button onClick={()=>{setMode("login");setError("");}} style={{background:"none",border:"none",color:"#00A9E8",fontWeight:700,cursor:"pointer",fontFamily:"inherit",fontSize:12.5}}>Se connecter</button></p>
          }
        </div>
      </div>
    </div>
  );
}

function TeamPicker({teams,authUser,onSelect,onChanged,onSignOut}){
  const[mode,setMode]=useState("list"); // list | create | join
  // Après le login, la liste des équipes arrive de façon asynchrone.
  // Si le composant a d’abord été monté avec teams=[], revenir automatiquement
  // à la liste dès que les équipes du compte sont chargées.
  useEffect(()=>{if(teams.length>0)setMode("list");},[teams.length]);
  const[personName,setPersonName]=useState("");
  const[name,setName]=useState("");
  const[category,setCategory]=useState("U14");
  const[code,setCode]=useState("");
  const[joinFn,setJoinFn]=useState("coach"); // coach | delegue
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");

  async function handleCreate(){
    if(!personName.trim()){setError("Indique ton prénom et ton nom.");return;}
    if(!name.trim()){setError("Donne un nom à ton équipe.");return;}
    setLoading(true);setError("");
    const res=await createTeam(authUser.id,authUser.email,personName.trim(),{name:name.trim(),category:category.trim()||"U14"});
    setLoading(false);
    if(res.error){setError(res.error);return;}
    await onChanged(res.id);
  }
  async function handleJoin(){
    if(!personName.trim()){setError("Indique ton prénom et ton nom.");return;}
    setLoading(true);setError("");
    const label=joinFn==="delegue"?"Délégué(e)":"Entraîneur adjoint (T2)";
    const res=await redeemInviteCode(authUser.id,authUser.email,personName.trim(),code,label);
    setLoading(false);
    if(res.error){setError(res.error);return;}
    await onChanged(res.teamId);
  }

  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#E4E5E7",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,maxWidth:420,width:"100%",boxShadow:"0 8px 32px rgba(0,0,0,0.10)"}}>
        {mode==="list"&&<>
          <h2 style={{fontSize:19,fontWeight:900,margin:"0 0 4px",color:"#19334C",textAlign:"center"}}>Choisis ton équipe</h2>
          <p style={{fontSize:12.5,color:"#8e8e99",margin:"0 0 20px",textAlign:"center"}}>{authUser.email}</p>
          {teams.length>0?<div style={{display:"flex",flexDirection:"column",gap:9,marginBottom:16}}>
            {teams.map(t=>(
              <button key={t.id} onClick={()=>onSelect(t.id)} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:14,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
                {t.logoUrl
                  ? <img src={t.logoUrl} alt="" style={{width:38,height:38,borderRadius:10,objectFit:"cover",flexShrink:0}}/>
                  : <div style={{width:38,height:38,borderRadius:10,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Shield size={17} color="#00A9E8"/></div>
                }
                <div style={{flex:1,minWidth:0}}>
                  <p style={{margin:0,fontSize:14,fontWeight:800,color:"#172B40"}}>{t.name}</p>
                  <p style={{margin:0,fontSize:11.5,color:"#a0a0ab"}}>{t.category} · {t.label||"Entraîneur adjoint (T2)"}</p>
                </div>
                <ChevronRight size={16} color="#c0c0cc"/>
              </button>
            ))}
          </div>:<p style={{fontSize:12.5,color:"#7b8792",textAlign:"center",padding:"12px 4px 18px",lineHeight:1.5}}>Aucune équipe n'est encore rattachée à ce compte. Tu peux en créer une ou rejoindre une équipe avec un code d'invitation.</p>}
          <Btn variant="ghost" style={{width:"100%"}} onClick={()=>{setMode("create");setError("");}}><Plus size={14}/> Ajouter une équipe</Btn>
        </>}
        {mode!=="list"&&<>
          <h2 style={{fontSize:19,fontWeight:900,margin:"0 0 18px",color:"#19334C",textAlign:"center"}}>{mode==="create"?"Nouvelle équipe":"Rejoindre une équipe"}</h2>
          <div style={{display:"flex",gap:3,background:"#f3f3f5",padding:3,borderRadius:21,marginBottom:18}}>
            <button onClick={()=>{setMode("create");setError("");}} style={{flex:1,padding:"8px",borderRadius:18,border:"none",fontSize:12.5,fontWeight:700,cursor:"pointer",background:mode==="create"?"#19334C":"transparent",color:mode==="create"?"#00A9E8":"#8e8e99",fontFamily:"inherit"}}>Créer</button>
            <button onClick={()=>{setMode("join");setError("");}} style={{flex:1,padding:"8px",borderRadius:18,border:"none",fontSize:12.5,fontWeight:700,cursor:"pointer",background:mode==="join"?"#19334C":"transparent",color:mode==="join"?"#00A9E8":"#8e8e99",fontFamily:"inherit"}}>J'ai un code</button>
          </div>
          <Field label="Ton prénom et nom"><Input value={personName} onChange={e=>setPersonName(e.target.value)} placeholder="Ex: Enzo Martin"/></Field>
          {mode==="create"?<>
            <Field label="Nom de l'équipe"><Input value={name} onChange={e=>setName(e.target.value)} placeholder="FC Hensies"/></Field>
            <Field label="Catégorie"><Input value={category} onChange={e=>setCategory(e.target.value)} placeholder="U14, U16, U18..."/></Field>
            <p style={{fontSize:11.5,color:"#a0a0ab",margin:"-6px 0 12px",lineHeight:1.5}}>Une nouvelle équipe démarre son propre essai gratuit de 30 jours, avec son propre abonnement ensuite.</p>
          </>:<>
            <Field label="Code d'invitation"><Input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Ex: A3F9K2Q" style={{textAlign:"center",letterSpacing:3,fontWeight:700}}/></Field>
            <Field label="Ta fonction">
              <div style={{display:"flex",gap:8}}>
                {[{id:"coach",l:"Coach adjoint (T2)"},{id:"delegue",l:"Délégué(e)"}].map(o=>(
                  <button key={o.id} onClick={()=>setJoinFn(o.id)} style={{flex:1,padding:"9px 10px",borderRadius:10,border:`1.5px solid ${joinFn===o.id?"#00A9E8":"#ebebed"}`,background:joinFn===o.id?"#f0fdf4":"#fff",color:"#172B40",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{o.l}</button>
                ))}
              </div>
            </Field>
            <p style={{fontSize:11.5,color:"#a0a0ab",margin:"-2px 0 12px",lineHeight:1.5}}>Tu rejoindras cette équipe déjà payée, sans nouvel abonnement. Demande ce code à l'entraîneur principal, dans ses Paramètres.</p>
          </>}
          {error&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{error}</p>}
          <div style={{display:"flex",gap:10,marginTop:6}}>
            {teams.length>0&&<Btn variant="ghost" style={{flex:1}} onClick={()=>{setMode("list");setError("");}}>Annuler</Btn>}
            <Btn variant="primary" style={{flex:1}} disabled={loading} onClick={mode==="create"?handleCreate:handleJoin}>{loading?"...":mode==="create"?"Créer":"Rejoindre"}</Btn>
          </div>
        </>}
        <button onClick={onSignOut} style={{marginTop:18,background:"none",border:"none",color:"#a0a0ab",fontSize:12,cursor:"pointer",fontFamily:"inherit",width:"100%",textAlign:"center"}}>Se déconnecter</button>
      </div>
    </div>
  );
}


function PlayerJoinFlow({team,onBack,onJoined}){
  const[players,setPlayers]=useState(null); // null = chargement
  const[step,setStep]=useState("select"); // select | pin | create
  const[pid,setPid]=useState("");
  const[pinError,setPinError]=useState("");
  const[form,setForm]=useState({firstName:"",lastName:"",position:"",number:"",pin:""});
  const[creating,setCreating]=useState(false);
  const[createError,setCreateError]=useState("");

  useEffect(()=>{db.getPlayers(team.id).then(setPlayers);},[team.id]);

  const list=players||[];
  const selectedPlayer=list.find(p=>p.id===pid);

  function checkPin(entered){
    const player=list.find(p=>p.id===pid);
    if(!player)return;
    const expected=player.pin||"0000";
    if(entered===expected){onJoined(pid);}
    else{setPinError("PIN incorrect, réessaie.");setTimeout(()=>setPinError(""),1800);}
  }
  async function createProfile(){
    if(!form.firstName.trim()||!form.lastName.trim()){setCreateError("Prénom et nom requis.");return;}
    if(form.pin.length!==4){setCreateError("Choisis un code à 4 chiffres.");return;}
    setCreating(true);setCreateError("");
    const id=uid("p");
    const r=await db.addPlayer({id,firstName:form.firstName.trim(),lastName:form.lastName.trim(),position:form.position,number:form.number,pin:form.pin},team.id);
    setCreating(false);
    if(r&&r.error){setCreateError(r.error.message||"Une erreur est survenue.");return;}
    onJoined(id);
  }

  return(
    <div>
      <button onClick={onBack} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 14px",fontFamily:"inherit"}}>← Retour</button>
      {players===null?<p style={{fontSize:12.5,color:"#a0a0ab",textAlign:"center",padding:"20px 0"}}>Chargement...</p>:<>
        {step==="select"&&<>
          <Field label="Sélectionne ton profil dans l'effectif">
            <Select value={pid} onChange={e=>{setPid(e.target.value);setPinError("");}}>
              <option value="">Choisir...</option>
              {list.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </Select>
          </Field>
          <Btn variant="primary" style={{width:"100%",marginTop:4}} disabled={!pid} onClick={()=>setStep("pin")}>Continuer</Btn>
          <div style={{textAlign:"center",margin:"16px 0 4px"}}><span style={{fontSize:11.5,color:"#c0c0cc"}}>ou</span></div>
          <Btn variant="ghost" style={{width:"100%"}} onClick={()=>setStep("create")}>Je ne suis pas encore dans la liste</Btn>
        </>}
        {step==="pin"&&<PinPad name={selectedPlayer?`${selectedPlayer.firstName} ${selectedPlayer.lastName}`:"Joueur"} onBack={()=>setStep("select")} error={pinError} onConfirm={checkPin}/>}
        {step==="create"&&<>
          <div className="grid-2">
            <Field label="Prénom"><Input value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})}/></Field>
            <Field label="Nom"><Input value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})}/></Field>
            <Field label="Poste"><Input value={form.position} onChange={e=>setForm({...form,position:e.target.value})} placeholder="Attaquant..."/></Field>
            <Field label="Numéro"><Input value={form.number} onChange={e=>setForm({...form,number:e.target.value})}/></Field>
          </div>
          <Field label="Choisis un code à 4 chiffres">
            <Input type="password" inputMode="numeric" maxLength={4} value={form.pin} onChange={e=>setForm({...form,pin:e.target.value.replace(/[^0-9]/g,"").slice(0,4)})} style={{textAlign:"center",letterSpacing:8,fontSize:20,maxWidth:140}}/>
            <p style={{fontSize:11,color:"#a0a0ab",margin:"5px 0 0"}}>Il te sera redemandé à chaque connexion</p>
          </Field>
          {createError&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{createError}</p>}
          <div style={{display:"flex",gap:10,marginTop:6}}>
            <Btn variant="ghost" style={{flex:1}} onClick={()=>setStep("select")}>Retour</Btn>
            <Btn variant="primary" style={{flex:1}} disabled={creating} onClick={createProfile}>{creating?"...":"Créer mon profil"}</Btn>
          </div>
        </>}
      </>}
    </div>
  );
}

function PlayerLoginEntry({onBack,onGuestJoin}){
  const[code,setCode]=useState("");
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const[team,setTeam]=useState(null);

  async function lookup(){
    setLoading(true);setError("");
    const res=await lookupPlayerAccessCode(code);
    setLoading(false);
    if(res.error){setError(res.error);return;}
    setTeam(res.team);
  }

  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        {!team?<>
          <button onClick={onBack} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
          <div style={{textAlign:"center",marginBottom:22}}>
            <div style={{width:52,height:52,borderRadius:13,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px"}}><CircleDot size={22} color="#00A9E8"/></div>
            <h1 style={{fontSize:19,fontWeight:800,margin:"0 0 4px",color:"#172B40"}}>Espace joueur / joueuse</h1>
            <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Entre le code de ton équipe (donné par ton coach)</p>
          </div>
          <Field label="Code de l'équipe"><Input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Ex: A3F9K2Q" style={{textAlign:"center",letterSpacing:3,fontWeight:700}}/></Field>
          {error&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{error}</p>}
          <Btn variant="primary" style={{width:"100%"}} disabled={loading} onClick={lookup}>{loading?"...":"Continuer"}</Btn>
        </>:<>
          <button onClick={()=>setTeam(null)} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
          <div style={{textAlign:"center",marginBottom:22}}>
            {team.logoUrl
              ? <img src={team.logoUrl} alt="" style={{width:52,height:52,borderRadius:13,objectFit:"cover",margin:"0 auto 10px"}}/>
              : <div style={{width:52,height:52,borderRadius:13,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 10px"}}><Shield size={22} color="#00A9E8"/></div>
            }
            <p style={{fontSize:16,fontWeight:800,margin:"0 0 2px",color:"#172B40"}}>{team.name}</p>
            <p style={{fontSize:12,color:"#8e8e99",margin:0}}>{team.category}</p>
          </div>
          <PlayerJoinFlow team={team} onBack={()=>setTeam(null)} onJoined={pid=>onGuestJoin(team.id,{role:"player",playerId:pid})}/>
        </>}
      </div>
    </div>
  );
}

function InviteEntryScreen({onBack,onStaffAuth,onGuestJoin}){
  const[code,setCode]=useState("");
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const[invite,setInvite]=useState(null); // {code,team}
  const[fn,setFn]=useState(null); // coach | delegue | player
  const[authMode,setAuthMode]=useState("login");
  const[name,setName]=useState("");
  const[email,setEmail]=useState("");
  const[password,setPassword]=useState("");
  const[remember,setRemember]=useState(getRememberPref());
  const[authLoading,setAuthLoading]=useState(false);
  const[authError,setAuthError]=useState("");
  const[forgotMode,setForgotMode]=useState(false);
  const[forgotSent,setForgotSent]=useState(false);

  async function lookup(){
    setLoading(true);setError("");
    const res=await lookupInvite(code);
    setLoading(false);
    if(res.error){setError(res.error);return;}
    setInvite(res);
  }

  async function handleForgot(){
    if(!email){setAuthError("Entre ton email d'abord.");return;}
    setAuthLoading(true);setAuthError("");
    const{error:e}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});
    setAuthLoading(false);
    if(e){setAuthError(authErrorMessage(e));return;}
    setForgotSent(true);
  }

  async function handleStaffSubmit(){
    if(!name.trim()){setAuthError("Indique ton prénom et ton nom.");return;}
    if(!email||!password){setAuthError("Remplis tous les champs.");return;}
    setAuthLoading(true);setAuthError("");
    setRememberPref(remember);
    let user;
    if(authMode==="login"){
      const{data,error:e}=await supabase.auth.signInWithPassword({email,password});
      if(e){setAuthLoading(false);setAuthError(authErrorMessage(e));return;}
      user=data.user;
    }else{
      if(password.length<6){setAuthLoading(false);setAuthError("Mot de passe minimum 6 caractères.");return;}
      const{data,error:e}=await supabase.auth.signUp({email,password});
      if(e){
        setAuthLoading(false);
        setAuthError(authErrorMessage(e));
        if((e.message||"").toLowerCase().includes("already"))setAuthMode("login");
        return;
      }
      if(!data.session){setAuthLoading(false);setAuthError("Compte créé ! Reviens sur cet écran te connecter avec ce même code pour rejoindre l'équipe.");setAuthMode("login");return;}
      user=data.user;
    }
    setAuthLoading(true);
    const res=await onStaffAuth(user,{code:invite.code,label:fn==="delegue"?"Délégué(e)":"Entraîneur adjoint (T2)",name:name.trim()});
    setAuthLoading(false);
    if(res&&res.error)setAuthError(res.error);
  }

  const fnLabel={coach:"Entraîneur adjoint (T2)",delegue:"Délégué(e)",player:"Joueur / joueuse"};

  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:380,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        {!invite?<>
          <button onClick={onBack} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
          <h1 style={{fontSize:19,fontWeight:800,margin:"0 0 4px",color:"#172B40",textAlign:"center"}}>Code d'invitation</h1>
          <p style={{fontSize:12.5,color:"#8e8e99",margin:"0 0 20px",textAlign:"center"}}>Entre le code donné par ton club</p>
          <Field label="Code"><Input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Ex: A3F9K2Q" style={{textAlign:"center",letterSpacing:3,fontWeight:700}}/></Field>
          {error&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{error}</p>}
          <Btn variant="primary" style={{width:"100%"}} disabled={loading} onClick={lookup}>{loading?"...":"Continuer"}</Btn>
        </>:!fn?<>
          <button onClick={()=>setInvite(null)} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
          <div style={{textAlign:"center",marginBottom:22}}>
            {invite.team.logoUrl
              ? <img src={invite.team.logoUrl} alt="" style={{width:52,height:52,borderRadius:13,objectFit:"cover",margin:"0 auto 10px"}}/>
              : <div style={{width:52,height:52,borderRadius:13,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 10px"}}><Shield size={22} color="#00A9E8"/></div>
            }
            <p style={{fontSize:16,fontWeight:800,margin:"0 0 2px",color:"#172B40"}}>{invite.team.name}</p>
            <p style={{fontSize:12,color:"#8e8e99",margin:0}}>{invite.team.category}</p>
          </div>
          <p style={{fontSize:12.5,color:"#6b6b7a",margin:"0 0 12px",fontWeight:700,textAlign:"center"}}>Quelle est ta fonction ?</p>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <button onClick={()=>setFn("player")} style={{padding:"12px 14px",borderRadius:12,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit",fontSize:13.5,fontWeight:700,color:"#172B40",display:"flex",alignItems:"center",gap:9}}><CircleDot size={15} color="#8e8e99"/> Joueur / joueuse</button>
            <button onClick={()=>setFn("delegue")} style={{padding:"12px 14px",borderRadius:12,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit",fontSize:13.5,fontWeight:700,color:"#172B40",display:"flex",alignItems:"center",gap:9}}><Clipboard size={15} color="#8e8e99"/> Délégué(e)</button>
            <button onClick={()=>setFn("coach")} style={{padding:"12px 14px",borderRadius:12,border:"1.5px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit",fontSize:13.5,fontWeight:700,color:"#172B40",display:"flex",alignItems:"center",gap:9}}><Shield size={15} color="#8e8e99"/> Entraîneur adjoint (T2)</button>
          </div>
        </>:fn==="player"?
          <PlayerJoinFlow team={invite.team} onBack={()=>setFn(null)} onJoined={pid=>onGuestJoin(invite.team.id,{role:"player",playerId:pid})}/>
        :<>
          <button onClick={()=>setFn(null)} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit"}}>← Retour</button>
          <h1 style={{fontSize:18,fontWeight:800,margin:"0 0 4px",color:"#172B40",textAlign:"center"}}>{fnLabel[fn]}</h1>
          <p style={{fontSize:12,color:"#8e8e99",margin:"0 0 20px",textAlign:"center"}}>{invite.team.name}</p>
          <Field label="Prénom et nom"><Input value={name} onChange={e=>setName(e.target.value)} placeholder="Ex: Julie Dupont"/></Field>
          <Field label="Email"><Input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field>
          <Field label="Mot de passe"><PasswordInput value={password} onChange={e=>setPassword(e.target.value)} placeholder={authMode==="register"?"Minimum 6 caractères":"••••••••"}/></Field>
          <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",margin:"2px 0 4px"}}>
            <input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} style={{width:15,height:15,accentColor:"#00A9E8",cursor:"pointer"}}/>
            <span style={{fontSize:12.5,color:"#6b6b7a",fontWeight:500}}>Rester connecté sur cet appareil</span>
          </label>
          {authMode==="login"&&<button onClick={handleForgot} disabled={authLoading} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12,cursor:"pointer",fontFamily:"inherit",padding:0,margin:"0 0 12px"}}>Mot de passe oublié ?</button>}
          {forgotSent&&<p style={{fontSize:12,color:"#16a34a",fontWeight:600,margin:"0 0 10px",lineHeight:1.5}}>Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé.</p>}
          {authError&&<p style={{fontSize:12,color:authError.includes("créé")?"#16a34a":"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{authError}</p>}
          <Btn variant="primary" style={{width:"100%"}} disabled={authLoading} onClick={handleStaffSubmit}>{authLoading?"...":authMode==="login"?"Se connecter et rejoindre":"Créer mon compte et rejoindre"}</Btn>
          <div style={{textAlign:"center",marginTop:14}}>
            {authMode==="login"
              ? <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Pas encore de compte ? <button onClick={()=>{setAuthMode("register");setAuthError("");}} style={{background:"none",border:"none",color:"#00A9E8",fontWeight:700,cursor:"pointer",fontFamily:"inherit",fontSize:12.5}}>En créer un</button></p>
              : <p style={{fontSize:12.5,color:"#8e8e99",margin:0}}>Déjà un compte ? <button onClick={()=>{setAuthMode("login");setAuthError("");}} style={{background:"none",border:"none",color:"#00A9E8",fontWeight:700,cursor:"pointer",fontFamily:"inherit",fontSize:12.5}}>Se connecter</button></p>
            }
          </div>
        </>}
      </div>
    </div>
  );
}

function PinPad({onConfirm,onBack,error,name}){
  const[pin,setPin]=useState("");
  function press(v){if(pin.length<4)setPin(p=>p+v);}
  function del(){setPin(p=>p.slice(0,-1));}
  React.useEffect(()=>{if(pin.length===4)onConfirm(pin);},[pin]);
  return(
    <div>
      <button onClick={onBack} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 16px",fontFamily:"inherit",display:"flex",alignItems:"center",gap:4}}>← Retour</button>
      <p style={{textAlign:"center",fontWeight:700,fontSize:15,color:"#172B40",margin:"0 0 6px"}}>{name}</p>
      <p style={{textAlign:"center",fontSize:12,color:"#8e8e99",margin:"0 0 20px"}}>Entre ton code PIN</p>
      {/* PIN dots */}
      <div style={{display:"flex",justifyContent:"center",gap:14,marginBottom:8}}>
        {[0,1,2,3].map(i=><div key={i} style={{width:14,height:14,borderRadius:"50%",background:i<pin.length?"#19334C":"#e0e0e5",transition:"background 0.12s"}}/>)}
      </div>
      {error&&<p style={{textAlign:"center",fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 12px"}}>{error}</p>}
      {/* Numpad */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginTop:16}}>
        {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((v,i)=>(
          <button key={i} onClick={()=>v==="⌫"?del():v!==""?press(String(v)):null}
            style={{height:52,borderRadius:11,border:"1px solid #e8e8ec",background:v===""?"transparent":"#fff",fontSize:v==="⌫"?18:20,fontWeight:700,color:"#172B40",cursor:v===""?"default":"pointer",fontFamily:"inherit",transition:"background 0.08s",opacity:v===""?0:1}}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function StaffPinScreen({team,onUnlock,onSignOut}){
  const[error,setError]=useState("");
  function checkPin(entered){
    const expected=team?.coachPin||getCoachPin();
    if(entered===expected){onUnlock({role:"coach"});}
    else{setError("PIN incorrect, réessaie.");setTimeout(()=>setError(""),1800);}
  }
  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#F1F5F9",padding:20}}>
      <div style={{background:"#FFFFFF",border:"1px solid #DCE7EF",borderRadius:22,padding:30,width:"100%",maxWidth:360,boxShadow:"0 12px 40px rgba(7,31,53,.09)"}}>
        <div style={{textAlign:"center",marginBottom:20}}>
          <div style={{width:52,height:52,borderRadius:15,background:"#071F35",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px"}}><Shield size={23} color="#00A6E2"/></div>
          <h1 style={{fontSize:20,fontWeight:800,margin:"0 0 4px",color:"#10263D"}}>{team?.name||"Mon équipe"}</h1>
          <p style={{fontSize:12.5,color:"#8298AA",margin:0}}>Vérification du code PIN entraîneur</p>
        </div>
        <PinPad name="Espace entraîneur" onBack={onSignOut} error={error} onConfirm={checkPin}/>
      </div>
    </div>
  );
}

function LoginScreen({players,onLogin,clubLogo,team}){
  const[step,setStep]=useState("choose"); // choose | coach-pin | player-select | player-pin
  const[pid,setPid]=useState("");
  const[pinError,setPinError]=useState("");

  const selectedPlayer=players.find(p=>p.id===pid);

  function checkCoachPin(entered){
    const expected=team?.coachPin||getCoachPin();
    if(entered===expected){onLogin({role:"coach"});}
    else{setPinError("PIN incorrect, réessaie.");setTimeout(()=>setPinError(""),1800);}
  }
  function checkPlayerPin(entered){
    const player=players.find(p=>p.id===pid);
    if(!player)return;
    const expected=player.pin||"0000";
    if(entered===expected){onLogin({role:"player",playerId:pid});}
    else{setPinError("PIN incorrect, réessaie.");setTimeout(()=>setPinError(""),1800);}
  }

  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9",padding:20}}>
      <div style={{background:"#fff",borderRadius:20,padding:32,width:"100%",maxWidth:360,boxShadow:"0 8px 40px rgba(0,0,0,0.08)"}}>
        <div style={{textAlign:"center",marginBottom:26}}>
          {clubLogo
            ? <img src={clubLogo} alt="Logo" style={{width:60,height:60,borderRadius:14,objectFit:"cover",margin:"0 auto 12px",display:"block",boxShadow:"0 8px 24px rgba(0,0,0,0.12)"}}/>
            : <div style={{width:54,height:54,borderRadius:14,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",boxShadow:"0 8px 24px rgba(0,0,0,0.12)"}}><Shield size={24} color="#00A9E8"/></div>
          }
          <h1 style={{fontSize:21,fontWeight:800,margin:"0 0 3px",color:"#172B40",letterSpacing:-0.4}}>{team?.name||"FC Jeunesse"}</h1>
          <p style={{color:"#8e8e99",fontSize:12.5,margin:0}}>{team?.category||"U14"} · Saison {team?.seasonLabel||defaultSeasonLabel()}</p>
        </div>

        {step==="choose"&&<div style={{display:"flex",flexDirection:"column",gap:9}}>
          {[{id:"coach",label:"Espace coach",sub:"Gestion complète",icon:Shield,c:"#00A9E8",bg:"#19334C"},{id:"player",label:"Espace joueur",sub:"Mon profil et suivi",icon:Footprints,c:"#0876A7",bg:"#EFFAFF"}].map(it=>(
            <button key={it.id} onClick={()=>setStep(it.id==="coach"?"coach-pin":"player-select")} style={{display:"flex",alignItems:"center",gap:13,padding:"13px 15px",borderRadius:12,border:"1px solid #ebebed",background:"#fff",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
              <div style={{width:36,height:36,borderRadius:9,background:it.bg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><it.icon size={17} color={it.c}/></div>
              <div style={{flex:1}}><p style={{margin:0,fontWeight:700,fontSize:13.5,color:"#172B40"}}>{it.label}</p><p style={{margin:0,fontSize:11.5,color:"#8e8e99"}}>{it.sub}</p></div>
              <ChevronRight size={15} color="#c0c0cc"/>
            </button>
          ))}
        </div>}

        {step==="coach-pin"&&<PinPad name="Coach" onBack={()=>setStep("choose")} error={pinError} onConfirm={checkCoachPin}/>}

        {step==="player-select"&&<div>
          <button onClick={()=>setStep("choose")} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 12px",fontFamily:"inherit"}}>← Retour</button>
          <Field label="Sélectionne ton profil">
            <Select value={pid} onChange={e=>{setPid(e.target.value);setPinError("");}}>
              <option value="">Choisir...</option>
              {players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </Select>
          </Field>
          <Btn variant="primary" style={{width:"100%",marginTop:8}} disabled={!pid} onClick={()=>setStep("player-pin")}>Continuer</Btn>
        </div>}

        {step==="player-pin"&&<PinPad name={selectedPlayer?`${selectedPlayer.firstName} ${selectedPlayer.lastName}`:"Joueur"} onBack={()=>setStep("player-select")} error={pinError} onConfirm={checkPlayerPin}/>}
      </div>
    </div>
  );
}

/* DASHBOARD */
function CircleGauge({pct,size=60,stroke=5,color="#00A9E8",bg="#f0f0f2",children}){
  const r=(size-stroke)/2;const c=2*Math.PI*r;const dash=pct/100*c;
  return(
    <div style={{position:"relative",width:size,height:size,flexShrink:0}}>
      <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={bg} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
          style={{transition:"stroke-dasharray 0.6s ease"}}/>
      </svg>
      <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}>{children}</div>
    </div>
  );
}

function SharedMonthCalendar({trainings=[],matches=[],selectedDate=isoToday(),onSelect,compact=false}){
  const [visibleMonth,setVisibleMonth]=useState(()=>new Date(selectedDate+"T00:00:00"));
  const year=visibleMonth.getFullYear(),month=visibleMonth.getMonth();
  const firstOffset=(new Date(year,month,1).getDay()+6)%7;
  const count=new Date(year,month+1,0).getDate();
  const pad=n=>String(n).padStart(2,"0");
  const toIso=d=>`${year}-${pad(month+1)}-${pad(d)}`;
  const shift=n=>{const next=new Date(year,month+n,1);setVisibleMonth(next);onSelect?.(`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,"0")}-01`);};
  const trainingDates=new Set(trainings.map(t=>t.date));
  const matchDates=new Set(matches.map(m=>m.date));
  return <section className={`shared-calendar ${compact?"is-compact":""}`} aria-label="Calendrier mensuel">
    <header className="shared-calendar-head">
      <strong>{visibleMonth.toLocaleDateString("fr-BE",{month:"long",year:"numeric"})}</strong>
      <div className="shared-calendar-controls">
        <button type="button" aria-label="Mois précédent" onClick={e=>{e.stopPropagation();shift(-1);}}>‹</button>
        <button type="button" aria-label="Aujourd'hui" onClick={e=>{e.stopPropagation();setVisibleMonth(new Date(isoToday()+"T00:00:00"));onSelect?.(isoToday());}}>Aujourd'hui</button>
        <button type="button" aria-label="Mois suivant" onClick={e=>{e.stopPropagation();shift(1);}}>›</button>
      </div>
    </header>
    <div className="shared-calendar-grid">
      {["L","M","M","J","V","S","D"].map((d,i)=><span className="shared-calendar-weekday" key={d+i}>{d}</span>)}
      {Array.from({length:firstOffset},(_,i)=><span className="shared-calendar-empty" key={"empty"+i}/>)}
      {Array.from({length:count},(_,i)=>{
        const date=toIso(i+1),hasTraining=trainingDates.has(date),hasMatch=matchDates.has(date);
        return <button type="button" key={date} className={`shared-calendar-day ${hasTraining?"is-training":""} ${hasMatch?"is-match":""} ${date===selectedDate?"is-selected":""} ${date===isoToday()?"is-today":""}`} aria-label={`${date}${hasTraining?", entraînement":""}${hasMatch?", match":""}`} onClick={e=>{e.stopPropagation();onSelect?.(date);}}>
          <span>{i+1}</span><i className="calendar-markers">{hasTraining&&<b className="training-marker"/>}{hasMatch&&<b className="match-marker"/>}</i>
        </button>;
      })}
    </div>
    <footer className="shared-calendar-legend"><span><i className="training-marker"/> Entraînement</span><span><i className="match-marker"/> Match</span></footer>
  </section>;
}

function DashboardPage({role,currentPlayer,state,goTo}){
  const{trainings,players,weeklyGoals,kmLogs,collectiveGoal,attendanceConfirm,challenges,challengeCompletions,matches,matchEvents,announcements}=state;
  const upcoming=useMemo(()=>[...trainings].filter(t=>t.date>=isoToday()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0],[trainings]);
  const wk=weekKey(0);
  const goal=weeklyGoals.find(g=>g.week===wk);
  const myKm=currentPlayer&&goal?(kmLogs[`${wk}_${currentPlayer.id}`]||0):0;
  const collectiveTotal=useMemo(()=>Object.entries(kmLogs).filter(([k])=>k.startsWith(wk+"_")).reduce((s,[,v])=>s+v,0),[kmLogs,wk]);
  const confirmCounts=useMemo(()=>{if(!upcoming)return{p:0,a:0,w:0};let p=0,a=0,w=0;players.forEach(pl=>{const v=attendanceConfirm[`${upcoming.id}_${pl.id}`];if(v==="present")p++;else if(v==="absent")a++;else w++;});return{p,a,w};},[upcoming,players,attendanceConfirm]);
  const myStatus=currentPlayer&&upcoming?attendanceConfirm[`${upcoming.id}_${currentPlayer.id}`]:null;
  const weekChallenges=challenges.filter(c=>c.week===wk);
  const played=matches.filter(m=>m.scoreUs!=null&&m.scoreThem!=null&&m.date<=isoToday());
  const wins=played.filter(m=>m.scoreUs>m.scoreThem).length;
  const draws=played.filter(m=>m.scoreUs===m.scoreThem).length;
  const losses=played.filter(m=>m.scoreUs<m.scoreThem).length;
  const gf=played.reduce((s,m)=>s+(m.scoreUs||0),0);
  const ga=played.reduce((s,m)=>s+(m.scoreThem||0),0);
  const nextMatch=useMemo(()=>[...matches].filter(m=>m.date>=isoToday()&&m.scoreUs==null).sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")))[0],[matches]);
  const collPct=collectiveGoal.targetKm>0?Math.min(100,Math.round(collectiveTotal/collectiveGoal.targetKm*100)):0;
  const challengesDone=currentPlayer?weekChallenges.filter(c=>challengeCompletions.some(cc=>cc.challengeId===c.id&&cc.playerId===currentPlayer.id)).length:0;
  const upcomingAnnouncements=useMemo(()=>[...announcements].filter(a=>(a.endDate||a.date)>=isoToday()).sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||""))).slice(0,3),[announcements]);

  const now=new Date();
  const day=d=>d?new Date(d+"T00:00:00").toLocaleDateString("fr-BE",{weekday:"short",day:"numeric",month:"short"}):"";
  const news=upcomingAnnouncements[0];
  const answered=players.length?Math.round(confirmCounts.p/players.length*100):0;
  const T=({c="",to,label,children})=><button className={`tile b ${c}`} onClick={()=>goTo(to)}><span className="b-label">{label}</span>{children}</button>;
  return<div className="bento">
    <T c="w2 dark" to="matches" label="Prochain match">
      <b className="b-title">{nextMatch?nextMatch.opponent:"Aucun match prévu"}</b>
      <div className="b-row"><span><small>Date</small><b>{day(nextMatch?.date)||"—"}</b></span><span><small>Heure</small><b>{nextMatch?.time||"—"}</b></span></div>
    </T>
    <T to="calendar" label="Entraînement">
      <b className="b-big">{upcoming?upcoming.time:"—"}</b>
      <small>{upcoming?day(upcoming.date):"Rien de prévu"}{role==="player"&&myStatus?`, ${myStatus==="present"?"présente":"absente"}`:""}</small>
    </T>
    <T to="calendar" label="Présences">
      <CircleGauge pct={answered} size={76} stroke={7} color="#00A9E8"><b>{confirmCounts.p}</b></CircleGauge>
      <small>sur {players.length}</small>
    </T>
    <div className="tile b w2 h2 dashboard-calendar-tile" role="button" tabIndex={0} onClick={()=>goTo("calendar")} onKeyDown={e=>e.key==="Enter"&&goTo("calendar")}>
      <span className="b-label">Calendrier du club</span>
      <SharedMonthCalendar trainings={trainings} matches={matches} selectedDate={isoToday()} onSelect={()=>goTo("calendar")} compact/>
      <small>Entraînements et matchs · Ouvrir le calendrier ↗</small>
    </div>
    <T c="w2" to="matches" label="Saison">
      <div className="b-row">{[[wins,"Victoires"],[draws,"Nuls"],[losses,"Défaites"],[`${gf}-${ga}`,"Buts"]].map(([v,l])=><span key={l}><small>{l}</small><b className="b-title">{v}</b></span>)}</div>
      <div className="b-bar">{[[wins,"#00A9E8"],[draws,"#B8DCEB"],[losses,"#19334C"]].map(([v,c])=><i key={c} style={{flex:v,background:c}}/>)}</div>
    </T>
    <T c="w2 blue" to="collective" label="Objectif collectif">
      <b className="b-big">{collPct}%</b>
      <div className="b-bar"><i style={{width:`${collPct}%`,background:"#fff"}}/></div>
      <small>{Math.round(collectiveTotal)} sur {collectiveGoal.targetKm||0} km</small>
    </T>
    <T c="w2" to="announcements" label="À la une">
      <b className="b-title">{news?news.title:"Aucune annonce"}</b>
      <small>{news?day(news.date):""}</small>
    </T>
    <T to="career" label="Carrière"><b className="b-title">Mes chronos</b></T>
    <T to="challenges" label="Défis"><b className="b-big">{currentPlayer?`${challengesDone}/${weekChallenges.length}`:weekChallenges.length}</b><small>cette semaine</small></T>
  </div>;
}

/* MATCHES MODULE */
function MatchForm({initial,onSave,onCancel}){
  const[f,setF]=useState(initial||{date:isoToday(),time:"",opponent:"",type:"championship",venue:"Domicile",address:"",scoreUs:"",scoreThem:"",opponentLogo:""});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  function handleLogo(e){const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){alert("Image trop lourde (max 2 Mo)");return;}const r=new FileReader();r.onload=ev=>s("opponentLogo",ev.target.result);r.readAsDataURL(file);}
  return<div>
    <Field label="Logo de l'équipe adverse (optionnel)">
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <ClubCrest logo={f.opponentLogo} size={48}/>
        <div style={{flex:1,display:"flex",gap:8}}>
          <label style={{flex:1}}>
            <input type="file" accept="image/*" onChange={handleLogo} style={{display:"none"}}/>
            <span style={{display:"block",textAlign:"center",padding:"9px 12px",borderRadius:10,border:"1.5px dashed #e0e0e5",background:"#fafafa",cursor:"pointer",fontSize:12,fontWeight:600,color:"#6b6b7a"}}>{f.opponentLogo?"Changer":"Importer un logo"}</span>
          </label>
          {f.opponentLogo&&<button onClick={()=>s("opponentLogo","")} style={{background:"#fee2e2",border:"none",borderRadius:10,width:36,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626"}}><X size={13}/></button>}
        </div>
      </div>
    </Field>
    <div className="grid-2">
      <Field label="Date"><Input type="date" value={f.date} onChange={e=>s("date",e.target.value)}/></Field>
      <Field label="Heure"><Input type="time" value={f.time} onChange={e=>s("time",e.target.value)}/></Field>
      <Field label="Adversaire"><Input value={f.opponent} onChange={e=>s("opponent",e.target.value)} placeholder="FC Exemple"/></Field>
      <Field label="Compétition"><Select value={f.type} onChange={e=>s("type",e.target.value)}><option value="championship">Championnat</option><option value="cup">Coupe</option><option value="friendly">Amical</option></Select></Field>
      <Field label="Lieu"><Select value={f.venue} onChange={e=>s("venue",e.target.value)}><option value="Domicile">Domicile</option><option value="Extérieur">Extérieur</option></Select></Field>
      <Field label="Adresse (optionnel)"><Input value={f.address} onChange={e=>s("address",e.target.value)} placeholder="Rue, ville..."/></Field>
    </div>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 10px"}}>Score (optionnel)</p>
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
      <Field label="Nous" style={{flex:1,margin:0}}><Input type="number" min="0" value={f.scoreUs} onChange={e=>s("scoreUs",e.target.value)} placeholder="—" style={{textAlign:"center",fontSize:22,fontWeight:800,padding:"10px 8px"}}/></Field>
      <span style={{fontSize:20,color:"#c0c0cc",marginTop:18}}>—</span>
      <Field label="Eux" style={{flex:1,margin:0}}><Input type="number" min="0" value={f.scoreThem} onChange={e=>s("scoreThem",e.target.value)} placeholder="—" style={{textAlign:"center",fontSize:22,fontWeight:800,padding:"10px 8px"}}/></Field>
    </div>
    <div style={{display:"flex",gap:10}}>
      <Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn>
      <Btn variant="primary" style={{flex:1}} disabled={!f.opponent.trim()} onClick={()=>onSave({...f,scoreUs:f.scoreUs!==""?Number(f.scoreUs):null,scoreThem:f.scoreThem!==""?Number(f.scoreThem):null})}>{initial?"Enregistrer":"Ajouter"}</Btn>
    </div>
  </div>;
}

function ConvocationTab({players,role,convocation,onSave}){
  const[image,setImage]=useState(convocation.image||null);
  const[selected,setSelected]=useState(convocation.playerIds||[]);
  const[saved,setSaved]=useState(false);
  const[lightbox,setLightbox]=useState(false);
  const[query,setQuery]=useState("");
  const[filter,setFilter]=useState("Tous");
  const groups=["Tous","Gardiens","Défenseurs","Milieux","Attaquants"];
  const positionGroup=p=>{const v=(p.position||"").toLowerCase();return v.includes("gard")?"Gardiens":v.includes("déf")?"Défenseurs":v.includes("mil")?"Milieux":v.includes("atta")?"Attaquants":"Autres";};
  const visible=players.filter(p=>{const name=`${p.firstName} ${p.lastName}`.toLowerCase();return name.includes(query.toLowerCase())&&(filter==="Tous"||positionGroup(p)===filter);}).sort((a,b)=>a.lastName.localeCompare(b.lastName));
  const chosen=players.filter(p=>selected.includes(p.id));
  function handleFile(e){const file=e.target.files?.[0];if(!file)return;if(file.size>4*1024*1024){alert("Image trop lourde (max 4 Mo)");return;}const reader=new FileReader();reader.onload=ev=>setImage(ev.target.result);reader.readAsDataURL(file);}
  function toggle(pid){setSelected(prev=>prev.includes(pid)?prev.filter(x=>x!==pid):[...prev,pid]);}
  function save(){onSave({image,playerIds:selected});setSaved(true);setTimeout(()=>setSaved(false),1800);}
  if(role!=="coach"){
    if(!image&&selected.length===0)return <div className="convocation-empty"><Users size={24}/><b>Convocation non publiée</b><span>La liste apparaîtra ici dès qu'elle sera disponible.</span></div>;
    return <div className="convocation-viewer">
      {image&&<button type="button" className="convocation-image-preview" onClick={()=>setLightbox(true)}><img src={image} alt="Convocation publiée"/><span><Maximize2 size={14}/> Agrandir</span></button>}
      <div className="convocation-list-head"><div><span className="lineup-eyebrow">LISTE OFFICIELLE</span><b>{selected.length} joueur(s) convoqué(s)</b></div></div>
      <div className="convocation-selected-list">{chosen.map(p=><div key={p.id}><Avatar player={p} size={34}/><span><b>{p.firstName} {p.lastName}</b><small>{p.position} · #{p.number}</small></span><Badge tone="success">Convoqué</Badge></div>)}</div>
      {lightbox&&<ImageLightbox src={image} alt="Convocation" fileName="convocation.jpg" onClose={()=>setLightbox(false)}/>}
    </div>;
  }
  return <div className="convocation-editor">
    <div className="convocation-summary"><div><span className="lineup-eyebrow">SÉLECTION DU GROUPE</span><strong>{selected.length}<small> / {players.length}</small></strong><span>joueurs convoqués</span></div><div className="convocation-summary-actions"><button type="button" onClick={()=>setSelected(players.map(p=>p.id))}>Tout sélectionner</button><button type="button" onClick={()=>setSelected([])}>Tout retirer</button></div></div>
    <label className="convocation-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un joueur..."/>{query&&<button type="button" onClick={()=>setQuery("")}><X size={14}/></button>}</label>
    <div className="convocation-filters">{groups.map(g=><button type="button" key={g} className={filter===g?"is-active":""} onClick={()=>setFilter(g)}>{g}</button>)}</div>
    <div className="convocation-player-grid">{visible.map(p=>{const isSelected=selected.includes(p.id);return <button type="button" key={p.id} className={isSelected?"is-selected":""} onClick={()=>toggle(p.id)}><Avatar player={p} size={38}/><span><b>{p.firstName} {p.lastName}</b><small>{p.position} · #{p.number}</small></span><i>{isSelected?<Check size={14}/>:<Plus size={14}/>}</i></button>;})}</div>
    {visible.length===0&&<p className="convocation-empty">Aucun joueur ne correspond à cette recherche.</p>}
    <div className="convocation-upload">
      <div><ImageIcon size={17}/><span><b>Document de convocation</b><small>Ajouter une image officielle (4 Mo maximum)</small></span></div>
      <label>{image?"Remplacer l'image":"Importer une image"}<input type="file" accept="image/*" onChange={handleFile}/></label>
      {image&&<button type="button" onClick={()=>setLightbox(true)}>Aperçu</button>}
    </div>
    <div className="convocation-savebar"><span>{selected.length} joueur(s) sélectionné(s)</span><Btn variant="primary" onClick={save}>{saved?<><Check size={14}/> Enregistré</>:<><Check size={14}/> Publier la convocation</>}</Btn></div>
    {lightbox&&<ImageLightbox src={image} alt="Convocation" fileName="convocation.jpg" onClose={()=>setLightbox(false)}/>}
  </div>;
}
function MatchAvailabilityPanel({match,teamId,role,currentPlayer,accessCode,players}){
  const [rows,setRows]=useState([]),[reason,setReason]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const load=async()=>{const{data,error:err}=await supabase.rpc("my11_match_availability_list",{p_team_id:teamId,p_match_id:match.id,p_access_code:role==="player"?accessCode:null});if(err){setError(err.message||"Disponibilités indisponibles");return;}setRows(Array.isArray(data)?data:[]);};
  useEffect(()=>{let alive=true;(async()=>{const{data,error:err}=await supabase.rpc("my11_match_availability_list",{p_team_id:teamId,p_match_id:match.id,p_access_code:role==="player"?accessCode:null});if(!alive)return;if(err){setError(err.message||"Disponibilités indisponibles");return;}setRows(Array.isArray(data)?data:[]);})();return()=>{alive=false;};},[teamId,match.id,role,accessCode]);
  const mine=rows.find(r=>r.player_id===currentPlayer?.id);
  const counts={available:rows.filter(r=>r.status==="available").length,unavailable:rows.filter(r=>r.status==="unavailable").length,maybe:rows.filter(r=>r.status==="maybe").length};
  async function answer(status){if(!currentPlayer)return;setBusy(true);setError("");const{error:err}=await supabase.rpc("my11_match_availability_set",{p_team_id:teamId,p_match_id:match.id,p_player_id:currentPlayer.id,p_status:status,p_reason:status==="unavailable"?reason:null,p_player_pin:currentPlayer.pin||null,p_access_code:accessCode});setBusy(false);if(err){setError(err.message||"Enregistrement impossible");return;}await load();}
  if(match.date<isoToday())return null;
  return <div style={{background:"#F5FAFD",border:"1px solid #DCEBF3",borderRadius:14,padding:14,marginBottom:15,textAlign:"left"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:10}}><b style={{fontSize:13,color:"#17364F"}}>Disponibilités pour ce match</b>{role==="coach"&&<span style={{fontSize:10.5,color:"#7890A2"}}>{counts.available} disponibles · {counts.unavailable} absentes · {counts.maybe} à confirmer</span>}</div>
    {role==="player"&&currentPlayer&&<><p style={{fontSize:11.5,color:"#6F8495",margin:"0 0 9px"}}>Indique au staff si tu peux participer. Tu pourras modifier ta réponse.</p><div style={{display:"flex",gap:7,flexWrap:"wrap"}}>{[["available","Disponible","#E9F8F0","#16834A"],["unavailable","Indisponible","#FFF0EF","#C53E38"],["maybe","À confirmer","#FFF8E8","#A36A00"]].map(([v,l,bg,c])=><button key={v} disabled={busy} onClick={()=>answer(v)} style={{border:mine?.status===v?"2px solid "+c:"1px solid #DCE7EF",background:mine?.status===v?bg:"#fff",color:c,borderRadius:999,padding:"8px 13px",fontSize:11.5,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div>{mine?.status==="unavailable"&&<div style={{display:"flex",gap:7,marginTop:9}}><input value={reason||mine.reason||""} onChange={e=>setReason(e.target.value)} placeholder="Motif facultatif" maxLength={120} style={{flex:1,minWidth:0,border:"1px solid #E1EAF0",borderRadius:9,padding:"8px 10px",fontSize:11.5}}/><button disabled={busy} onClick={()=>answer("unavailable")} style={{border:0,borderRadius:9,padding:"8px 10px",background:"#19334C",color:"#fff",fontSize:10.5,fontWeight:700}}>Enregistrer</button></div>}{error&&<p style={{fontSize:11,color:"#B42318",margin:"8px 0 0"}}>{error}</p>}</>}
    {role==="coach"&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:rows.length?10:0}}>{rows.map(r=><span key={r.player_id} style={{display:"inline-flex",alignItems:"center",gap:5,background:"#fff",border:"1px solid #E1EAF0",borderRadius:999,padding:"5px 8px",fontSize:10.5,color:"#31516A"}}><i style={{width:7,height:7,borderRadius:"50%",background:r.status==="available"?"#16A34A":r.status==="unavailable"?"#DC554D":"#D69A28"}}/>{r.first_name} {r.last_name?.[0]||""}. · {r.status==="available"?"OK":r.status==="unavailable"?"Absente":"À confirmer"}</span>)}</div>}
    {role==="coach"&&<p style={{fontSize:10.5,color:"#7D91A1",margin:0}}>{players.length-rows.length} réponse{players.length-rows.length===1?"":"s"} attendue{players.length-rows.length===1?"":"s"}.</p>}
    {error&&role==="coach"&&<p style={{fontSize:11,color:"#B42318",margin:"8px 0 0"}}>{error}</p>}
  </div>;
}

function MatchDetailModal({match,players,matchEvents,lineups,role,currentPlayer,teamId,teamAccessCode,teamName,convocation,onSaveConvocation,onClose,onAddEvent,onDeleteEvent,onSaveLineup,onEdit,onDelete,onResetScore}){
  const[tab,setTab]=useState("timeline");
  const[confirmDel,setConfirmDel]=useState(false);
  const events=matchEvents.filter(e=>e.matchId===match.id).sort((a,b)=>(a.minute||99)-(b.minute||99));
  const lineup=lineups[match.id]||[];
  const formation=lineups[match.id+"_formation"]||"4-4-2";
  const[selP,setSelP]=useState(lineup);
  const[selFormation,setSelFormation]=useState(formation);
  const[evType,setEvType]=useState("goal");
  const[evPid,setEvPid]=useState("");
  const[evAssistPid,setEvAssistPid]=useState("");
  const[evMin,setEvMin]=useState("");
  const played=match.scoreUs!=null&&match.scoreThem!=null&&match.date<=isoToday();
  const won=played&&match.scoreUs>match.scoreThem;
  const draw=played&&match.scoreUs===match.scoreThem;
  const rc=won?"#16a34a":draw?"#ca8a04":"#ef4444";
  const rl=won?"Victoire":draw?"Match nul":"Défaite";

  const FORMATIONS=["4-4-2","4-3-3","3-4-3","3-5-2","4-2-3-1","4-1-4-1","5-3-2","4-5-1"];
  // Rows go from GK (bottom) to attackers (top) — rendered left=GK right=ATT (horizontal)
  const FORMATION_ROWS={"4-4-2":[1,4,4,2],"4-3-3":[1,4,3,3],"3-4-3":[1,3,4,3],"3-5-2":[1,3,5,2],"4-2-3-1":[1,4,2,3,1],"4-1-4-1":[1,4,1,4,1],"5-3-2":[1,5,3,2],"4-5-1":[1,4,5,1]};
  const[openSlot,setOpenSlot]=useState(null); // which slot dropdown is open
  const[dragPid,setDragPid]=useState(null);   // dragging player id

  function assignPlayer(slotIdx,pid){
    setSelP(prev=>{
      let arr=[...prev];
      while(arr.length<=slotIdx)arr.push(null);
      // retire cette joueuse de son éventuel autre poste, SANS compresser
      // le tableau (sinon tous les postes suivants se décalent)
      arr=arr.map(id=>id===pid?null:id);
      arr[slotIdx]=pid;
      return arr;
    });
    setOpenSlot(null);
  }
  function removeSlot(slotIdx){
    setSelP(prev=>{
      const arr=[...prev];
      if(slotIdx<arr.length)arr[slotIdx]=null;
      return arr;
    });
  }


  // Flashscore-style goal lines for header summary
  const goalLines=events.filter(e=>e.type==="goal"||e.type==="penalty").map(ev=>{
    const scorer=players.find(p=>p.id===ev.playerId);
    if(!scorer)return null;
    const assist=ev.assistPlayerId?players.find(p=>p.id===ev.assistPlayerId):null;
    return{id:ev.id,scorer,assist,minute:ev.minute,isPen:ev.type==="penalty"};
  }).filter(Boolean);

  const Pill=({id,l})=><button onClick={()=>setTab(id)} style={{padding:"6px 14px",borderRadius:20,border:"none",fontSize:12,fontWeight:600,cursor:"pointer",background:tab===id?"#19334C":"transparent",color:tab===id?"#00A9E8":"#8e8e99",fontFamily:"inherit",transition:"all 0.12s"}}>{l}</button>;

  return<Modal title="" onClose={onClose} width={940}>
    <div style={{position:"sticky",top:0,zIndex:20,display:"flex",justifyContent:"flex-end",padding:"0 0 8px",background:"#fff"}}><button type="button" aria-label="Fermer le détail du match" onClick={onClose} style={{width:42,height:42,borderRadius:13,border:"1px solid #DCE5EC",background:"#F1F4F7",color:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",touchAction:"manipulation",boxShadow:"0 2px 8px rgba(20,40,60,.08)"}}><X size={20}/></button></div>
    {/* HEADER */}
    <div style={{textAlign:"center",paddingBottom:18,borderBottom:"1px solid #ebebed",marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"center",gap:5,marginBottom:9}}>
        <Badge tone={match.type==="championship"?"dark":match.type==="cup"?"accent":"default"}>{matchTypeLabel(match.type)}</Badge>
        <Badge>{match.venue}</Badge>
      </div>
      <p style={{fontSize:11,color:"#a0a0ab",margin:"0 0 5px",fontWeight:500,textTransform:"capitalize"}}>{fmtDateLong(match.date)}{match.time?` · ${match.time}`:""}</p>
      <p style={{fontSize:17,fontWeight:800,margin:"0 0 14px",color:"#172B40",letterSpacing:-0.3}}>{match.venue==="Extérieur"?<>{match.opponent} <span style={{color:"#c0c0cc",fontWeight:400,fontSize:13}}>vs</span> {teamName||"Notre équipe"}</>:<>{teamName||"Notre équipe"} <span style={{color:"#c0c0cc",fontWeight:400,fontSize:13}}>vs</span> {match.opponent}</>}</p>
      {match.address&&<p style={{fontSize:11.5,color:"#a0a0ab",margin:"4px 0 14px",display:"flex",alignItems:"flex-start",justifyContent:"center",gap:4,flexWrap:"wrap",lineHeight:1.4,padding:"0 8px"}}><MapPin size={11} style={{marginTop:2,flexShrink:0}}/><span>{match.address}</span></p>}
      {played?<div>
        <div style={{display:"inline-flex",alignItems:"center",gap:14,padding:"11px 28px",background:"#19334C",borderRadius:13}}>
          <span style={{fontSize:44,fontWeight:900,lineHeight:1,color:"#fff"}}>{match.scoreUs}</span>
          <span style={{fontSize:15,color:"rgba(255,255,255,0.25)",fontWeight:300}}>—</span>
          <span style={{fontSize:44,fontWeight:900,lineHeight:1,color:"rgba(255,255,255,0.35)"}}>{match.scoreThem}</span>
        </div>
        <div style={{marginTop:9,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <span style={{fontSize:11.5,fontWeight:700,color:rc,background:`${rc}15`,padding:"3px 11px",borderRadius:999,textTransform:"uppercase",letterSpacing:0.4}}>{rl}</span>
        </div>
        {/* Flashscore-style goal summary */}
        {goalLines.length>0&&<div style={{marginTop:12,textAlign:"left",display:"inline-block",minWidth:260}}>
          {goalLines.map((gl,i)=><div key={gl.id} style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
            <span style={{fontSize:11,color:"#a0a0ab",minWidth:22,textAlign:"right",fontWeight:600}}>{gl.minute?`${gl.minute}'`:""}</span>
            <CircleDot size={13} color="#172B40"/>
            <span style={{fontSize:13,fontWeight:700,color:"#172B40"}}>{gl.scorer.firstName} {gl.scorer.lastName}</span>
            {gl.isPen&&<span style={{fontSize:11,color:"#6b6b7a",fontStyle:"italic"}}>pen.</span>}
            {gl.assist&&<span style={{fontSize:11.5,color:"#6b6b7a"}}>({gl.assist.firstName} {gl.assist.lastName[0].toUpperCase()}.</span>}
            {gl.assist&&<span style={{fontSize:11.5,color:"#6b6b7a"}}>)</span>}
          </div>)}
        </div>}
      </div>:<span style={{fontSize:12.5,color:"#a0a0ab",fontStyle:"italic"}}>Match à venir</span>}
      {role==="coach"&&<div style={{display:"flex",justifyContent:"center",gap:7,marginTop:12,flexWrap:"wrap"}}>
        <Btn size="sm" variant="ghost" onClick={onEdit}><Pencil size={12}/> Modifier</Btn>
        {played&&<Btn size="sm" variant="ghost" onClick={onResetScore}><RotateCcw size={12}/> Annuler le résultat</Btn>}
        {!confirmDel
          ? <Btn size="sm" variant="danger" onClick={()=>setConfirmDel(true)}><Trash2 size={12}/> Supprimer</Btn>
          : <div style={{display:"flex",gap:5,alignItems:"center",background:"#fff0f0",borderRadius:9,padding:"4px 10px",border:"1px solid #fecaca"}}>
              <span style={{fontSize:11.5,color:"#dc2626",fontWeight:600}}>Confirmer ?</span>
              <Btn size="sm" variant="danger" onClick={onDelete}>Oui</Btn>
              <Btn size="sm" variant="ghost" onClick={()=>setConfirmDel(false)}>Non</Btn>
            </div>
        }
      </div>}
    </div>
    {!played&&<MatchAvailabilityPanel match={match} teamId={teamId} role={role} currentPlayer={currentPlayer} accessCode={teamAccessCode} players={players}/>}
    {/* TABS */}
    <div style={{display:"flex",gap:2,marginBottom:16,background:"#f3f3f5",padding:3,borderRadius:22,width:"fit-content",margin:"0 auto 16px"}}>
      {played&&<Pill id="timeline" l="Résumé"/>}
      <Pill id="lineup" l="Compos"/>
      <Pill id="convocation" l="Convocation"/>
      {played&&<Pill id="stats" l="Stats"/>}
    </div>

    {/* TIMELINE — Flashscore style */}
    {tab==="timeline"&&played&&<div>
      {events.length===0?<p style={{textAlign:"center",color:"#a0a0ab",fontSize:13,padding:"16px 0"}}>Aucun fait de match encodé</p>:
        <div style={{marginBottom:14}}>
          {events.map(ev=>{
            const pl=players.find(p=>p.id===ev.playerId);
            const cfg=EVENT_TYPES.find(t=>t.id===ev.type);
            const assistPl=ev.assistPlayerId?players.find(p=>p.id===ev.assistPlayerId):null;
            const isPen=ev.type==="penalty";
            return<div key={ev.id} style={{display:"flex",alignItems:"center",gap:9,padding:"7px 0",borderBottom:"1px solid #f7f7f9"}}>
              <span style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,minWidth:26,textAlign:"right"}}>{ev.minute?`${ev.minute}'`:""}</span>
              <EventIcon type={ev.type}/>
              <div style={{flex:1}}>
                <span style={{fontSize:13,fontWeight:700,color:"#172B40"}}>{pl?`${pl.firstName} ${pl.lastName}`:""}</span>
                {isPen&&<span style={{fontSize:11,color:"#6b6b7a",marginLeft:5,fontStyle:"italic"}}>pen.</span>}
                {assistPl&&<span style={{fontSize:11.5,color:"#6b6b7a",marginLeft:5}}>({assistPl.firstName} {assistPl.lastName[0]}. — passe déc.)</span>}
                {!isPen&&ev.type!=="goal"&&ev.type!=="assist"&&<span style={{fontSize:11,color:"#a0a0ab",marginLeft:5}}>{cfg?.label}</span>}
              </div>
              {role==="coach"&&<button onClick={()=>onDeleteEvent(ev.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#c0c0cc",padding:3,display:"flex"}}><X size={11}/></button>}
            </div>;
          })}
        </div>
      }
      {role==="coach"&&<div style={{background:"#f7f7f9",borderRadius:11,padding:"12px 14px",marginTop:4}}>
        <p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Ajouter un fait de match</p>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
          <Select value={evType} onChange={e=>setEvType(e.target.value)} style={{fontSize:12}}>{EVENT_TYPES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</Select>
          <Input placeholder="min" value={evMin} onChange={e=>setEvMin(e.target.value)} style={{textAlign:"center",fontSize:12}}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:7}}>
          <Select value={evPid} onChange={e=>setEvPid(e.target.value)} style={{fontSize:12}}><option value="">Joueur...</option>{players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</Select>
          {(evType==="goal"||evType==="penalty")&&<Select value={evAssistPid} onChange={e=>setEvAssistPid(e.target.value)} style={{fontSize:12}}><option value="">Passeur déc. (opt.)</option>{players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</Select>}
        </div>
        <Btn size="sm" variant="primary" style={{width:"100%"}} disabled={!evPid} onClick={()=>{onAddEvent({matchId:match.id,playerId:evPid,type:evType,minute:evMin?Number(evMin):null,assistPlayerId:evAssistPid||null});setEvPid("");setEvAssistPid("");setEvMin("");}}><Plus size={12}/> Ajouter</Btn>
      </div>}
    </div>}

    {/* COMPOSITION — Atelier tactique */}
    {tab==="lineup"&&<div className="lineup-editor">
      {role==="coach"?<>
        <div className="lineup-toolbar">
          <div><span className="lineup-eyebrow">DISPOSITIF TACTIQUE</span><strong>{selFormation}</strong></div>
          <div className="formation-picker">{FORMATIONS.map(f=><button type="button" key={f} className={selFormation===f?"is-active":""} onClick={()=>{setSelFormation(f);setOpenSlot(null);}}>{f}</button>)}</div>
        </div>
        <div className="lineup-summary">
          <div><b>{selP.filter(Boolean).length}</b><span>/ 11 titulaires</span></div>
          <div><b>{players.length-selP.filter(Boolean).length}</b><span>joueurs disponibles</span></div>
          <span className={selP.filter(Boolean).length===11?"lineup-ready":"lineup-incomplete"}>{selP.filter(Boolean).length===11?"Composition complète":"Composition en cours"}</span>
        </div>
        <Pitch rows={FORMATION_ROWS[selFormation]||[1,4,4,2]} ids={selP} players={players} active={openSlot} onSlot={i=>setOpenSlot(openSlot===i?null:i)} onDrop={(slot,pid)=>assignPlayer(slot,pid)}/>
        {openSlot!=null&&<div className="lineup-slot-panel">
          <div className="lineup-panel-head"><div><span className="lineup-eyebrow">POSTE SÉLECTIONNÉ</span><strong>Choisir un joueur</strong></div><button type="button" onClick={()=>setOpenSlot(null)} aria-label="Fermer"><X size={16}/></button></div>
          <div className="lineup-player-options">{players.map(p=><button type="button" key={p.id} className={selP[openSlot]===p.id?"is-picked":selP.includes(p.id)?"is-used":""} onClick={()=>assignPlayer(openSlot,p.id)}><Avatar player={p} size={34}/><span><b>{p.firstName} {p.lastName}</b><small>{p.position} · #{p.number}</small></span>{selP[openSlot]===p.id?<Check size={16}/>:selP.includes(p.id)?<span className="lineup-used-label">Ailleurs</span>:<Plus size={16}/>}</button>)}</div>
          {selP[openSlot]&&<Btn size="sm" variant="danger" onClick={()=>{removeSlot(openSlot);setOpenSlot(null);}}>Retirer du poste</Btn>}
        </div>}
        <div className="lineup-bench">
          <div className="lineup-panel-head"><div><span className="lineup-eyebrow">GESTION DE L'EFFECTIF</span><strong>Joueurs sélectionnés et remplaçants</strong></div><span>{selP.filter(Boolean).length} titulaires</span></div>
          <div className="lineup-player-options">{players.map(p=>{const selected=selP.includes(p.id);return <button type="button" key={p.id} draggable onDragStart={e=>{e.dataTransfer.setData("text/player-id",p.id);e.dataTransfer.effectAllowed="move";setDragPid(p.id);}} onDragEnd={()=>setDragPid(null)} className={selected?"is-picked":""} onClick={()=>{if(selected){setSelP(prev=>prev.map(id=>id===p.id?null:id));}else{const empty=selP.findIndex(x=>!x);if(empty>=0)assignPlayer(empty,p.id);else setSelP(prev=>[...prev,p.id]);}}}><Avatar player={p} size={34}/><span><b>{p.firstName} {p.lastName}</b><small>{p.position} · #{p.number}</small></span><i className={selected?"lineup-check checked":"lineup-check"}>{selected&&<Check size={11}/>}</i></button>;})}</div>
        </div>
        <div className="lineup-savebar"><span>{selP.filter(Boolean).length} joueur(s) positionné(s)</span><Btn variant="primary" onClick={()=>{onSaveLineup(match.id,selP,selFormation);onClose();}}><Check size={14}/> Enregistrer la composition</Btn></div>
      </>:<div className="lineup-readonly">
        <div className="lineup-toolbar"><div><span className="lineup-eyebrow">COMPOSITION OFFICIELLE</span><strong>{formation}</strong></div><Badge tone="accent">{lineup.filter(Boolean).length} joueurs</Badge></div>
        <Pitch rows={FORMATION_ROWS[formation]||[1,4,4,2]} ids={lineup} players={players}/>
        {lineup.filter(Boolean).length===0&&<p className="lineup-empty">La composition n'a pas encore été publiée.</p>}
      </div>}
    </div>}

    {/* CONVOCATION */}
    {tab==="convocation"&&<ConvocationTab players={players} role={role} convocation={convocation} onSave={onSaveConvocation}/>}

    {/* STATS match */}
    {tab==="stats"&&played&&<div>
      {players.map(p=>{
        const pe=events.filter(e=>e.playerId===p.id);
        const inGame=lineup.includes(p.id);
        if(pe.length===0&&!inGame)return null;
        const g=pe.filter(e=>e.type==="goal"||e.type==="penalty").length;
        const a=pe.filter(e=>e.type==="assist").length+events.filter(e=>(e.type==="goal"||e.type==="penalty")&&e.assistPlayerId===p.id).length;
        const y=pe.filter(e=>e.type==="yellow").length;
        const r=pe.filter(e=>e.type==="red").length;
        return<div key={p.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:"1px solid #f3f3f5"}}>
          <Avatar player={p} size={32}/>
          <div style={{flex:1}}><p style={{margin:0,fontSize:13,fontWeight:700}}>{p.firstName} {p.lastName}</p><p style={{margin:0,fontSize:10.5,color:"#a0a0ab"}}>{p.position}</p></div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {g>0&&<span style={{display:"flex",alignItems:"center",gap:2,fontSize:12.5,fontWeight:700,color:"#16a34a"}}><CircleDot size={11}/>{g}</span>}
            {a>0&&<span style={{display:"flex",alignItems:"center",gap:2,fontSize:12.5,fontWeight:700,color:"#0876A7"}}><Target size={11}/>{a}</span>}
            {y>0&&<span style={{display:"flex",alignItems:"center",gap:2}}><YC/><span style={{fontSize:11,fontWeight:700,color:"#ca8a04"}}>{y}</span></span>}
            {r>0&&<span style={{display:"flex",alignItems:"center",gap:2}}><RC/><span style={{fontSize:11,fontWeight:700,color:"#dc2626"}}>{r}</span></span>}
            {g===0&&a===0&&y===0&&r===0&&<span style={{fontSize:10.5,color:"#c0c0cc"}}>Titulaire</span>}
          </div>
        </div>;
      })}
    </div>}
  </Modal>;
}

function ClubCrest({logo,size=44}){
  return logo
    ? <img src={logo} alt="" style={{width:size,height:size,borderRadius:size*0.24,objectFit:"cover",flexShrink:0}}/>
    : <div style={{width:size,height:size,borderRadius:"50%",background:"#f3f3f5",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Shield size={size*0.52} color="#c0c0cc" strokeWidth={1.6}/></div>;
}

function Pitch({rows,ids,players,active,onSlot,onDrop}){
  let n=0;
  return <div className="pitch">
    <svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="rgba(255,255,255,.38)" strokeWidth="1.2">
      <rect x="8" y="8" width="184" height="284"/><path d="M8 150H192"/><circle cx="100" cy="150" r="30"/>
      <rect x="48" y="8" width="104" height="44"/><rect x="48" y="248" width="104" height="44"/>
      <rect x="76" y="8" width="48" height="16"/><rect x="76" y="276" width="48" height="16"/>
    </svg>
    {rows.flatMap((count,r)=>Array.from({length:count},(_,k)=>{
      const slot=n++,p=players.find(x=>x.id===ids[slot]);
      return <button key={slot} type="button" disabled={!onSlot} className={`pitch-slot ${active===slot?"is-active":""} ${p?"has-player":"is-empty"}`}
        style={{left:`${(k+.5)/count*100}%`,top:`${90-r*(80/(rows.length-1))}%`}} onClick={()=>onSlot(slot)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const pid=e.dataTransfer.getData("text/player-id");if(pid)onDrop?.(slot,pid);}}>
        <span className="pitch-avatar">{p?.photo?<img src={p.photo} alt=""/>:<span className="pitch-user-glyph" aria-hidden="true"/>}</span>
        {p?<span className="pitch-player-name">{p.lastName}</span>:<span className="pitch-empty-label">Ajouter</span>}
      </button>;
    }))}
  </div>;
}

function MatchCard({match,players,matchEvents,lineups,onOpen,clubLogo,teamName}){
  const played=match.scoreUs!=null&&match.scoreThem!=null&&match.date<=isoToday();
  const won=played&&match.scoreUs>match.scoreThem;
  const draw=played&&match.scoreUs===match.scoreThem;
  const events=matchEvents.filter(e=>e.matchId===match.id);
  const goalEvs=events.filter(e=>e.type==="goal"||e.type==="penalty");
  const yellows=events.filter(e=>e.type==="yellow");
  const reds=events.filter(e=>e.type==="red");
  const dotColor=won?"#00A9E8":draw?"#fbbf24":"#f87171";
  const isChamp=match.type==="championship";
  const isCup=match.type==="cup";
  const isHome=match.venue!=="Extérieur";
  const d=new Date(match.date+"T00:00:00");
  const home={name:isHome?teamName:match.opponent,logo:isHome?clubLogo:match.opponentLogo};
  const away={name:isHome?match.opponent:teamName,logo:isHome?match.opponentLogo:clubLogo};
  const team=t=><span className="mt"><i><ClubCrest logo={t.logo} size={40}/></i>{t.name}</span>;
  return<button className="tile match" onClick={onOpen}>
    <div className="match-body">
      {team(home)}
      <span className="match-mid"><b>{isChamp?"Championnat":isCup?"Coupe":"Amical"}</b><small>{d.toLocaleDateString("fr-BE",{day:"numeric",month:"short",year:"numeric"})}</small><small>{match.time}</small></span>
      {team(away)}
    </div>
    <div className="match-foot">
      <b>{played?(isHome?match.scoreUs:match.scoreThem):"–"}</b>
      <span className={played?(won?"w":draw?"n":"l"):""}>{played?(won?"Victoire":draw?"Nul":"Défaite"):"Préparer"}</span>
      <b>{played?(isHome?match.scoreThem:match.scoreUs):"–"}</b>
    </div>
  </button>;
}

function PlayerUsageCard({player,matches,matchEvents,lineups}){
  const played=matches.filter(m=>m.scoreUs!=null&&m.scoreThem!=null&&m.date<=isoToday());
  const inLineup=played.filter(m=>(lineups[m.id]||[]).includes(player.id));
  const pct=played.length?Math.round((inLineup.length/played.length)*100):0;
  const wins=inLineup.filter(m=>m.scoreUs>m.scoreThem).length;
  const events=matchEvents.filter(e=>e.playerId===player.id);
  const goals=events.filter(e=>e.type==="goal"||e.type==="penalty").length;
  const directAssists=events.filter(e=>e.type==="assist").length;
  const creditedAssists=matchEvents.filter(e=>(e.type==="goal"||e.type==="penalty")&&e.assistPlayerId===player.id).length;
  const assists=directAssists+creditedAssists;
  const yellows=events.filter(e=>e.type==="yellow").length;
  const reds=events.filter(e=>e.type==="red").length;
  const barColor=pct>=70?"#16a34a":pct>=40?"#f59e0b":"#e02020";
  return<Card>
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:11}}>
      <Avatar player={player} size={36}/>
      <div style={{flex:1,minWidth:0}}>
        <p style={{margin:0,fontSize:13.5,fontWeight:700,color:"#172B40"}}>{player.firstName} {player.lastName}</p>
        <p style={{margin:0,fontSize:11,color:"#a0a0ab"}}>{player.position} · #{player.number}</p>
      </div>
      <div style={{textAlign:"right"}}>
        <p style={{margin:0,fontSize:20,fontWeight:900,color:barColor,lineHeight:1}}>{pct}%</p>
        <p style={{margin:0,fontSize:10,color:"#a0a0ab"}}>temps de jeu</p>
      </div>
    </div>
    <ProgressBar value={inLineup.length} max={played.length||1} height={5} color={barColor}/>
    <p style={{fontSize:11,color:"#a0a0ab",margin:"4px 0 9px"}}>{inLineup.length} / {played.length} matchs</p>
    <div style={{display:"flex",borderTop:"1px solid #f3f3f5",paddingTop:9}}>
      {[{v:goals,l:"Buts"},{v:assists,l:"Passes"},{v:wins,l:"Victoires",c:"#16a34a"},{v:yellows,l:"Jaunes"},{v:reds,l:"Rouges"}].map((s,i)=>(
        <div key={i} style={{flex:1,textAlign:"center"}}>
          <p style={{margin:"0 0 1px",fontSize:15,fontWeight:800,color:s.c||"#172B40"}}>{s.v}</p>
          <p style={{margin:0,fontSize:9.5,color:"#a0a0ab",fontWeight:600,textTransform:"uppercase",letterSpacing:0.3}}>{s.l}</p>
        </div>
      ))}
    </div>
  </Card>;
}

function MatchesPage({state,actions,role,currentPlayer,teamId,clubLogo,teamName,seasonLabel,teamAccessCode}){
  const [foot24Syncing, setFoot24Syncing] = useState(false);
  const [foot24SyncMessage, setFoot24SyncMessage] = useState("");
  const foot24SyncStarted = useRef(false);
  const isHensiesTeam = /hensies/i.test(teamName || "");
  async function syncHensiesFixtures() {
    if (!isHensiesTeam || foot24Syncing) return;
    setFoot24Syncing(true); setFoot24SyncMessage("");
    try {
      const response = await fetch("/api/foot24-hensies-matches");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Foot24 est momentanément indisponible.");
      const imported = getHensiesFoot24Matches(payload.foot24PlayedHtml, payload.foot24UpcomingHtml);
      if (!imported.length) throw new Error("Aucun match de RUS Hensies n'a pu être identifié dans les données Foot24.");
      let created = 0, scoresUpdated = 0;
      for (const fixture of imported) {
        const normalizeName = value => String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const existing = state.matches.find(match => match.date === fixture.date && normalizeName(match.opponent) === normalizeName(fixture.opponent));
        if (!existing) { actions.addMatch(fixture); created++; }
        else if (existing.scoreUs == null && existing.scoreThem == null && fixture.scoreUs != null) {
          actions.updateMatch({ ...existing, scoreUs: fixture.scoreUs, scoreThem: fixture.scoreThem }); scoresUpdated++;
        }
      }
      setFoot24SyncMessage(created || scoresUpdated
        ? created + " match(s) ajouté(s), " + scoresUpdated + " score(s) actualisé(s)."
        : imported.length + " match(s) déjà présent(s) — aucune modification nécessaire.");
    } catch (error) {
      setFoot24SyncMessage(error.message || "Échec de la synchronisation Foot24.");
    } finally { setFoot24Syncing(false); }
  }
  useEffect(() => {
    if (role !== "coach" || !isHensiesTeam || foot24SyncStarted.current) return;
    foot24SyncStarted.current = true;
    syncHensiesFixtures();
  }, [role, isHensiesTeam, teamId]);

  const[showForm,setShowForm]=useState(false);
  const[editing,setEditing]=useState(null);
  const[viewing,setViewing]=useState(null);
  const[tab,setTab]=useState("matches");
  const[typeFilter,setTypeFilter]=useState("all");
  const lineups=state.lineups||{};
  const convocations=state.convocations||{};
  const sorted=useMemo(()=>{
    const today=isoToday();
    const upcoming=[...state.matches].filter(m=>m.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
    const finished=[...state.matches].filter(m=>m.date<today).sort((a,b)=>b.date.localeCompare(a.date));
    return[...upcoming,...finished];
  },[state.matches]);
  const played=sorted.filter(m=>m.scoreUs!=null&&m.scoreThem!=null&&m.date<=isoToday());
  const filtered=useMemo(()=>typeFilter==="all"?sorted:sorted.filter(m=>m.type===typeFilter),[sorted,typeFilter]);
  const wins=played.filter(m=>m.scoreUs>m.scoreThem).length;
  const draws=played.filter(m=>m.scoreUs===m.scoreThem).length;
  const losses=played.filter(m=>m.scoreUs<m.scoreThem).length;
  const gf=played.reduce((s,m)=>s+(m.scoreUs||0),0);
  const ga=played.reduce((s,m)=>s+(m.scoreThem||0),0);
  const champ=played.filter(m=>m.type==="championship");
  const cup=played.filter(m=>m.type==="cup");
  const friendly=played.filter(m=>m.type==="friendly");
  const TabBtn=({id,l})=><button onClick={()=>setTab(id)} style={{padding:"7px 17px",borderRadius:20,border:"none",fontSize:12.5,fontWeight:600,cursor:"pointer",background:tab===id?"#19334C":"transparent",color:tab===id?"#00A9E8":"#8e8e99",fontFamily:"inherit",transition:"all 0.12s"}}>{l}</button>;
  const TypeBtn=({id,l})=><button onClick={()=>setTypeFilter(id)} style={{padding:"5px 12px",borderRadius:20,border:`1.5px solid ${typeFilter===id?"#172B40":"#ebebed"}`,fontSize:12,fontWeight:600,cursor:"pointer",background:typeFilter===id?"#19334C":"transparent",color:typeFilter===id?"#00A9E8":"#6b6b7a",fontFamily:"inherit"}}>{l}</button>;
  return<div>
    <SectionTitle title="Matchs" subtitle={`Saison ${seasonLabel||defaultSeasonLabel()} · ${played.length} joué${played.length!==1?"s":""}`}
      action={<div style={{display:"flex",gap:7,flexWrap:"wrap",justifyContent:"flex-end"}}>
        {role==="coach"&&isHensiesTeam&&<Btn variant="secondary" onClick={syncHensiesFixtures} disabled={foot24Syncing}><Repeat size={13}/>{foot24Syncing?"Synchronisation…":"Sync Foot24"}</Btn>}
        {role==="coach"&&<Btn variant="primary" onClick={()=>{setEditing(null);setShowForm(true);}}><Plus size={14}/> Ajouter</Btn>}
      </div>}
    />
    {isHensiesTeam&&foot24SyncMessage&&<p style={{fontSize:11.5,color:foot24SyncMessage.includes("Aucun")||foot24SyncMessage.includes("Échec")?"#b45309":"#688096",margin:"-5px 0 12px"}}>{foot24SyncMessage}</p>}
    {played.length>0&&<div style={{background:"#19334C",borderRadius:14,padding:"18px 22px",marginBottom:14,color:"#fff"}}>
      <p style={{fontSize:10,fontWeight:700,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 13px"}}>Bilan saison</p>
      <div style={{display:"flex",gap:0,marginBottom:14}}>
        {[{v:wins,l:"Victoires",c:"#4ade80"},{v:draws,l:"Nuls",c:"#fbbf24"},{v:losses,l:"Défaites",c:"#f87171"}].map((s,i)=>(
          <div key={i} style={{flex:1,textAlign:"center",borderRight:i<2?"1px solid rgba(255,255,255,0.07)":"none"}}>
            <p style={{fontSize:34,fontWeight:900,margin:"0 0 1px",color:s.c,lineHeight:1}}>{s.v}</p>
            <p style={{fontSize:9.5,color:"rgba(255,255,255,0.35)",margin:0,fontWeight:600,textTransform:"uppercase",letterSpacing:0.3}}>{s.l}</p>
          </div>
        ))}
      </div>
      <div style={{borderTop:"1px solid rgba(255,255,255,0.07)",paddingTop:12,display:"flex",gap:16,flexWrap:"wrap",alignItems:"center"}}>
        {[{v:gf,l:"Marqués",c:"#4ade80"},{v:ga,l:"Encaissés",c:"#f87171"},{v:`${gf-ga>=0?"+":""}${gf-ga}`,l:"Différence",c:gf-ga>=0?"#4ade80":"#f87171"}].map((s,i)=>(
          <div key={i}><span style={{fontSize:20,fontWeight:900,color:s.c}}>{s.v}</span><span style={{fontSize:10.5,color:"rgba(255,255,255,0.35)",marginLeft:4}}>{s.l}</span></div>
        ))}
        <div style={{marginLeft:"auto"}}>
          {champ.length>0&&<p style={{fontSize:10.5,color:"rgba(255,255,255,0.5)",margin:"0 0 1px",textAlign:"right"}}><span style={{fontWeight:700,color:"#fff"}}>{champ.filter(m=>m.scoreUs>m.scoreThem).length}V/{champ.filter(m=>m.scoreUs===m.scoreThem).length}N/{champ.filter(m=>m.scoreUs<m.scoreThem).length}D</span> champ.</p>}
          {cup.length>0&&<p style={{fontSize:10.5,color:"rgba(255,255,255,0.5)",margin:"0 0 1px",textAlign:"right"}}><span style={{fontWeight:700,color:"#fff"}}>{cup.filter(m=>m.scoreUs>m.scoreThem).length}V/{cup.filter(m=>m.scoreUs===m.scoreThem).length}N/{cup.filter(m=>m.scoreUs<m.scoreThem).length}D</span> coupe</p>}
          {friendly.length>0&&<p style={{fontSize:10.5,color:"rgba(255,255,255,0.5)",margin:0,textAlign:"right"}}><span style={{fontWeight:700,color:"#fff"}}>{friendly.filter(m=>m.scoreUs>m.scoreThem).length}V/{friendly.filter(m=>m.scoreUs===m.scoreThem).length}N/{friendly.filter(m=>m.scoreUs<m.scoreThem).length}D</span> amical</p>}
        </div>
      </div>
    </div>}
    <div style={{display:"flex",gap:3,background:"#f3f3f5",padding:3,borderRadius:21,width:"fit-content",marginBottom:14}}>
      <TabBtn id="matches" l="Matchs"/>{role==="coach"&&<TabBtn id="players" l="Joueurs"/>}<TabBtn id="saison" l="Stats saison"/>
    </div>
    {tab==="matches"&&<>
      <div style={{display:"flex",gap:5,marginBottom:12,flexWrap:"wrap"}}>
        <TypeBtn id="all" l="Tous"/><TypeBtn id="championship" l="Championnat"/><TypeBtn id="cup" l="Coupe"/><TypeBtn id="friendly" l="Amicaux"/>
      </div>
      {filtered.length===0?<EmptyState icon={Swords} title="Aucun match" body={role==="coach"?"Ajoute le premier match.":"Aucun match enregistré."}/>:
        <div className="match-grid">
          {filtered.map(m=><MatchCard key={m.id} match={m} players={state.players} matchEvents={state.matchEvents} lineups={lineups} onOpen={()=>setViewing(m)} clubLogo={clubLogo} teamName={teamName}/>)}
        </div>
      }
    </>}
    {tab==="players"&&role==="coach"&&(played.length===0?<EmptyState icon={Users} title="Aucun match joué" body="Encode des matchs avec compositions pour voir les stats."/>:
      <div className="grid-2">{state.players.map(p=><PlayerUsageCard key={p.id} player={p} matches={state.matches} matchEvents={state.matchEvents} lineups={lineups}/>)}</div>
    )}
    {tab==="saison"&&(()=>{
      if(played.length===0)return<EmptyState icon={Trophy} title="Aucun match joué" body="Les stats saison apparaîtront ici."/>;
      const allEvents=state.matchEvents.filter(e=>played.some(m=>m.id===e.matchId));
      const playerStats=state.players.map(p=>{
        const evs=allEvents.filter(e=>e.playerId===p.id);
        const goals=evs.filter(e=>e.type==="goal"||e.type==="penalty").length;
        const directAssists=evs.filter(e=>e.type==="assist").length;
        const creditedAssists=allEvents.filter(e=>(e.type==="goal"||e.type==="penalty")&&e.assistPlayerId===p.id).length;
        const assists=directAssists+creditedAssists;
        const yellows=evs.filter(e=>e.type==="yellow").length;
        const reds=evs.filter(e=>e.type==="red").length;
        const inLineup=played.filter(m=>(lineups[m.id]||[]).includes(p.id));
        const wins=inLineup.filter(m=>m.scoreUs>m.scoreThem).length;
        const pct=played.length?Math.round((inLineup.length/played.length)*100):0;
        return{player:p,goals,assists,yellows,reds,played:inLineup.length,wins,pct};
      });
      const topScorers=[...playerStats].sort((a,b)=>b.goals-a.goals||b.assists-a.assists).filter(s=>s.goals>0||s.assists>0);
      const topAssists=[...playerStats].sort((a,b)=>b.assists-a.assists||b.goals-a.goals).filter(s=>s.assists>0);
      const topTime=[...playerStats].sort((a,b)=>b.played-a.played||b.pct-a.pct).filter(s=>s.played>0);
      const Rank=({title,rows,cols})=><Card style={{marginBottom:12}}>
        <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px"}}>{title}</p>
        {rows.length===0?<p style={{color:"#a0a0ab",fontSize:12.5,textAlign:"center",padding:"8px 0"}}>Aucune donnée</p>:rows.map((s,i)=><div key={s.player.id} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:i<rows.length-1?"1px solid #f7f7f9":"none"}}>
          <span style={{fontSize:13,fontWeight:800,color:i===0?"#00A9E8":"#c0c0cc",minWidth:18,textAlign:"center"}}>{i+1}</span>
          <Avatar player={s.player} size={28}/>
          <div style={{flex:1}}><p style={{margin:0,fontSize:13,fontWeight:700}}>{s.player.firstName} {s.player.lastName}</p><p style={{margin:0,fontSize:10.5,color:"#a0a0ab"}}>{s.player.position}</p></div>
          {cols(s)}
        </div>)}
      </Card>;
      return<div>
        <div className="grid-2">
          <Rank title={<span style={{display:"flex",alignItems:"center",gap:5}}><CircleDot size={12}/> Buteurs</span>} rows={topScorers.slice(0,5)} cols={s=><><span style={{fontSize:18,fontWeight:900,color:"#172B40",minWidth:20,textAlign:"right"}}>{s.goals}</span><span style={{fontSize:11,color:"#a0a0ab",marginLeft:3}}>buts</span>{s.assists>0&&<span style={{display:"inline-flex",alignItems:"center",gap:2,fontSize:11,color:"#0876A7",marginLeft:8}}><Target size={10}/>{s.assists}</span>}</>}/>
          <Rank title={<span style={{display:"flex",alignItems:"center",gap:5}}><Target size={12}/> Passeurs</span>} rows={topAssists.slice(0,5)} cols={s=><><span style={{fontSize:18,fontWeight:900,color:"#172B40",minWidth:20,textAlign:"right"}}>{s.assists}</span><span style={{fontSize:11,color:"#a0a0ab",marginLeft:3}}>passes</span></>}/>
        </div>
        {role==="coach"&&<Rank title={<span style={{display:"flex",alignItems:"center",gap:5}}><Timer size={12}/> Temps de jeu & victoires</span>} rows={topTime.slice(0,8)} cols={s=><div style={{textAlign:"right"}}>
          <p style={{margin:0,fontSize:13,fontWeight:800,color:s.pct>=70?"#00A9E8":s.pct>=40?"#fbbf24":"#f87171"}}>{s.pct}%</p>
          <p style={{margin:0,fontSize:10,color:"#a0a0ab"}}>{s.played}j · {s.wins}V</p>
        </div>}/>}
        {playerStats.some(s=>s.yellows>0||s.reds>0)&&<Card>
          <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px"}}>Cartons</p>
          {playerStats.filter(s=>s.yellows>0||s.reds>0).sort((a,b)=>b.reds-a.reds||b.yellows-a.yellows).map((s,i)=><div key={s.player.id} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:"1px solid #f7f7f9"}}>
            <Avatar player={s.player} size={28}/>
            <div style={{flex:1}}><p style={{margin:0,fontSize:13,fontWeight:700}}>{s.player.firstName} {s.player.lastName}</p></div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              {s.yellows>0&&<span style={{display:"flex",alignItems:"center",gap:3}}><YC/><span style={{fontSize:12,fontWeight:700,color:"#ca8a04"}}>{s.yellows}</span></span>}
              {s.reds>0&&<span style={{display:"flex",alignItems:"center",gap:3}}><RC/><span style={{fontSize:12,fontWeight:700,color:"#dc2626"}}>{s.reds}</span></span>}
            </div>
          </div>)}
        </Card>}
      </div>;
    })()}
    {viewing&&<MatchDetailModal match={viewing} players={state.players} matchEvents={state.matchEvents} lineups={lineups} role={role} currentPlayer={currentPlayer} teamId={teamId} teamAccessCode={teamAccessCode} teamName={teamName}
      convocation={convocations[viewing.id]||{playerIds:[],image:null}}
      onSaveConvocation={data=>actions.saveConvocation(viewing.id,data)}
      onClose={()=>setViewing(null)}
      onAddEvent={e=>{actions.addMatchEvent(e);setViewing(v=>v?{...v}:null);}}
      onDeleteEvent={id=>{actions.deleteMatchEvent(id);setViewing(v=>v?{...v}:null);}}
      onSaveLineup={(mid,pids,formation)=>actions.saveLineup(mid,pids,formation)}
      onEdit={()=>{setEditing(viewing);setViewing(null);setShowForm(true);}}
      onDelete={()=>{actions.deleteMatch(viewing.id);setViewing(null);}}
      onResetScore={()=>{actions.updateMatch({...viewing,scoreUs:null,scoreThem:null});setViewing(v=>v?{...v,scoreUs:null,scoreThem:null}:null);}}
    />}
    {showForm&&<Modal title={editing?"Modifier le match":"Nouveau match"} onClose={()=>setShowForm(false)}>
      <MatchForm initial={editing} onCancel={()=>setShowForm(false)} onSave={d=>{editing?actions.updateMatch({...editing,...d}):actions.addMatch(d);setShowForm(false);setEditing(null);}}/>
    </Modal>}
  </div>;
}

/* CALENDAR */
function TrainingForm({initial,onSave,onCancel}){
  const[f,setF]=useState(initial||{date:isoToday(),time:"18:00",field:"",address:"",info:"",gear:""});
  const[recurring,setRecurring]=useState(false);
  const[recurUntil,setRecurUntil]=useState("");
  function handleSave(){
    if(!recurring||initial){onSave(f);return;}
    // Génère une occurrence chaque semaine (même jour) de f.date jusqu'à recurUntil inclus
    const recurringId=uid("rec");
    const dates=[];
    let d=new Date(f.date+"T00:00:00");
    const end=new Date(recurUntil+"T00:00:00");
    while(d<=end){dates.push(toLocalISODate(d));d.setDate(d.getDate()+7);}
    onSave({...f,recurring:true,recurringId,dates});
  }
  return<div>
    <div className="grid-2">
      <Field label="Date"><Input type="date" value={f.date} onChange={e=>setF({...f,date:e.target.value})}/></Field>
      <Field label="Heure"><Input type="time" value={f.time} onChange={e=>setF({...f,time:e.target.value})}/></Field>
      <Field label="Terrain"><Input value={f.field} onChange={e=>setF({...f,field:e.target.value})} placeholder="Terrain A"/></Field>
      <Field label="Adresse"><Input value={f.address} onChange={e=>setF({...f,address:e.target.value})}/></Field>
    </div>
    <Field label="Informations"><TextArea value={f.info} onChange={e=>setF({...f,info:e.target.value})}/></Field>
    <Field label="Matériel"><Input value={f.gear} onChange={e=>setF({...f,gear:e.target.value})} placeholder="Crampons, gourde..."/></Field>
    {!initial&&<div style={{marginTop:4,marginBottom:recurring?10:0}}>
      <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",padding:"9px 0"}}>
        <input type="checkbox" checked={recurring} onChange={e=>setRecurring(e.target.checked)} style={{width:16,height:16,accentColor:"#00A9E8",cursor:"pointer"}}/>
        <span style={{fontSize:13,fontWeight:600,color:"#172B40"}}>Entraînement récurrent (chaque semaine)</span>
      </label>
      {recurring&&<Field label="Répéter jusqu'au"><Input type="date" value={recurUntil} min={f.date} onChange={e=>setRecurUntil(e.target.value)}/></Field>}
    </div>}
    <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!f.date||(recurring&&!initial&&!recurUntil)} onClick={handleSave}>{initial?"Enregistrer":"Ajouter"}</Btn></div>
  </div>;
}

const ABSENCE_REASONS=["École","Travail","Malade","Blessée","Autre"];

function TrainingCard({training,role,currentPlayer,players,attendanceConfirm,attendanceReasons,onConfirm,onEdit,onDelete,onDeleteSeries,onEditAttendance}){
  const pres=players.filter(p=>attendanceConfirm[`${training.id}_${p.id}`]==="present");
  const abs=players.filter(p=>attendanceConfirm[`${training.id}_${p.id}`]==="absent");
  const myStatus=currentPlayer?attendanceConfirm[`${training.id}_${currentPlayer.id}`]:null;
  const myKey=currentPlayer?`${training.id}_${currentPlayer.id}`:null;
  const myReason=myKey?attendanceReasons?.[myKey]:null;
  const isPast=training.date<isoToday();
  const[confirmSeries,setConfirmSeries]=useState(false);
  const[showReasonPicker,setShowReasonPicker]=useState(false);
  return<Card style={{opacity:isPast?0.65:1}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:9}}>
      <div>
        <p style={{fontSize:10.5,color:"#a0a0ab",margin:"0 0 3px",fontWeight:600,textTransform:"capitalize",letterSpacing:0.4,display:"flex",alignItems:"center",gap:6}}>
          {fmtDateLong(training.date)}
          {training.recurringId&&<span style={{display:"inline-flex",alignItems:"center",gap:3,background:"#eef9f1",color:"#10243A",fontWeight:700,fontSize:9.5,padding:"2px 7px",borderRadius:999,textTransform:"none"}}><Repeat size={9}/> Récurrent</span>}
        </p>
        <p style={{fontSize:15,fontWeight:700,margin:"0 0 2px",color:"#172B40",display:"flex",alignItems:"center",gap:5}}><Clock size={12} color="#00A9E8"/>{training.time}{training.field&&<> · {training.field}</>}</p>
        {training.address&&<p style={{fontSize:11.5,color:"#a0a0ab",margin:0,display:"flex",alignItems:"center",gap:3}}><MapPin size={10}/>{training.address}</p>}
      </div>
      {role==="coach"&&!isPast&&!confirmSeries&&<div style={{display:"flex",gap:4}}>
        <button onClick={()=>onEdit(training)} style={{background:"#f3f3f5",border:"none",borderRadius:7,width:27,height:27,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#6b6b7a"}}><Pencil size={11}/></button>
        {training.recurringId
          ? <button onClick={()=>setConfirmSeries(true)} style={{background:"#fff0f0",border:"none",borderRadius:7,width:27,height:27,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626"}}><Trash2 size={11}/></button>
          : <button onClick={()=>onDelete(training.id)} style={{background:"#fff0f0",border:"none",borderRadius:7,width:27,height:27,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626"}}><Trash2 size={11}/></button>
        }
      </div>}
    </div>
    {confirmSeries&&<div style={{background:"#fff8f0",border:"1px solid #fde3c4",borderRadius:10,padding:"9px 10px",marginBottom:9,display:"flex",flexDirection:"column",gap:7}}>
      <p style={{fontSize:11.5,color:"#8a5a1a",margin:0,fontWeight:600}}>Entraînement récurrent : que supprimer ?</p>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        <Btn size="sm" variant="ghost" onClick={()=>{onDelete(training.id);setConfirmSeries(false);}}>Uniquement cette date</Btn>
        <Btn size="sm" variant="danger" onClick={()=>{onDeleteSeries(training.recurringId,training.date);setConfirmSeries(false);}}>Cette date et les suivantes</Btn>
        <Btn size="sm" variant="ghost" onClick={()=>setConfirmSeries(false)}>Annuler</Btn>
      </div>
    </div>}
    {training.info&&<p style={{fontSize:12,color:"#6b6b7a",margin:"0 0 9px",lineHeight:1.5}}>{training.info}</p>}
    {role==="coach"&&<button onClick={()=>onEditAttendance(training)} style={{display:"flex",gap:4,flexWrap:"wrap",background:"none",border:"none",padding:0,cursor:"pointer"}}>
      <Badge tone="present"><CheckCircle2 size={10}/> {pres.length}</Badge>
      <Badge tone="absent"><XCircle size={10}/> {abs.length}</Badge>
      <Badge tone="waiting"><MinusCircle size={10}/> {players.length-pres.length-abs.length}</Badge>
      <Badge><Pencil size={9}/></Badge>
    </button>}
    {role==="player"&&!isPast&&<div>
      <div style={{display:"flex",gap:6}}>
        {["present","absent"].map(s=><button key={s} onClick={()=>{
          if(myStatus===s){onConfirm(training.id,undefined);setShowReasonPicker(false);return;}
          if(s==="absent"){setShowReasonPicker(true);return;}
          setShowReasonPicker(false);onConfirm(training.id,s);
        }} style={{flex:1,padding:"7px",borderRadius:8,border:`1.5px solid ${myStatus===s?(s==="present"?"#16a34a":"#dc2626"):"#ebebed"}`,background:myStatus===s?(s==="present"?"#f0fdf4":"#fff0f0"):"transparent",color:myStatus===s?(s==="present"?"#16a34a":"#dc2626"):"#6b6b7a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{s==="present"?"Présent":"Absent"}</button>)}
      </div>
      {myStatus==="absent"&&myReason&&!showReasonPicker&&<button onClick={()=>setShowReasonPicker(true)} style={{marginTop:7,background:"#fff0f0",border:"none",borderRadius:7,padding:"4px 10px",fontSize:11,fontWeight:700,color:"#dc2626",cursor:"pointer",fontFamily:"inherit"}}>Motif : {myReason} <Pencil size={9} style={{marginLeft:3,verticalAlign:-1}}/></button>}
      {showReasonPicker&&<div style={{marginTop:8,background:"#fff8f8",border:"1px solid #fde0e0",borderRadius:10,padding:"9px 10px"}}>
        <p style={{fontSize:11,color:"#a0362f",fontWeight:700,margin:"0 0 7px"}}>Motif de l'absence</p>
        <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
          {ABSENCE_REASONS.map(r=><button key={r} onClick={()=>{onConfirm(training.id,"absent",r);setShowReasonPicker(false);}} style={{padding:"5px 11px",borderRadius:999,border:`1.5px solid ${myReason===r?"#dc2626":"#f0d0d0"}`,background:myReason===r?"#dc2626":"#fff",color:myReason===r?"#fff":"#a0362f",fontSize:11.5,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{r}</button>)}
        </div>
      </div>}
    </div>}
  </Card>;
}

function AttendanceEditModal({training,players,attendanceConfirm,attendanceReasons,onSetStatus,onClose}){
  const SC={present:{tone:"present",label:"Présent",icon:CheckCircle2,color:"#16a34a"},absent:{tone:"absent",label:"Absent",icon:XCircle,color:"#dc2626"},excused:{tone:"excused",label:"Excusé",icon:AlertCircle,color:"#ca8a04"}};
  return<Modal title={`Présences · ${fmtDateLong(training.date)}`} onClose={onClose} width={460}>
    <p style={{fontSize:12,color:"#a0a0ab",margin:"0 0 14px",lineHeight:1.5}}>Clique sur une joueuse pour faire défiler son statut. Ça fonctionne aussi pour un entraînement déjà passé.</p>
    <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:420,overflowY:"auto"}}>
      {players.map(p=>{
        const k=`${training.id}_${p.id}`;
        const v=attendanceConfirm[k];
        const reason=attendanceReasons?.[k];
        const c=SC[v];
        return<button key={p.id} onClick={()=>{const order=[undefined,"present","absent","excused"];const i=order.indexOf(v);onSetStatus(training.id,p.id,order[(i+1)%order.length]);}}
          style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:10,border:"none",background:"transparent",cursor:"pointer",fontFamily:"inherit",textAlign:"left"}}>
          <Avatar player={p} size={30}/>
          <span style={{flex:1,fontSize:13,fontWeight:600,color:"#172B40"}}>{p.firstName} {p.lastName}{v==="absent"&&reason&&<span style={{display:"block",fontSize:10.5,color:"#a0a0ab",fontWeight:500}}>{reason}</span>}</span>
          {c?<Badge tone={c.tone}><c.icon size={10}/> {c.label}</Badge>:<Badge tone="waiting"><MinusCircle size={10}/> —</Badge>}
        </button>;
      })}
    </div>
  </Modal>;
}

function CalendarPage({role,currentPlayer,state,actions}){
  const[showForm,setShowForm]=useState(false);const[editing,setEditing]=useState(null);
  const[editingAttendance,setEditingAttendance]=useState(null);
  const today=isoToday();
  const sorted=useMemo(()=>[...state.trainings].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),[state.trainings]);
  const future=sorted.filter(t=>t.date>=today);
  const[sel,setSel]=useState(today);
  const pad=n=>String(n).padStart(2,"0"),toIso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const shift=(iso,n)=>{const d=new Date(iso+"T00:00:00");d.setDate(d.getDate()+n);return toIso(d);};
  const monday=shift(sel,-((new Date(sel+"T00:00:00").getDay()+6)%7));
  const week=Array.from({length:7},(_,k)=>shift(monday,k));
  const shown=sorted.filter(t=>week.includes(t.date));
  const ref=new Date(sel+"T00:00:00"),lead=(new Date(ref.getFullYear(),ref.getMonth(),1).getDay()+6)%7;
  const monthDays=Array.from({length:new Date(ref.getFullYear(),ref.getMonth()+1,0).getDate()},(_,k)=>toIso(new Date(ref.getFullYear(),ref.getMonth(),k+1)));
  const moveMonth=n=>setSel(toIso(new Date(ref.getFullYear(),ref.getMonth()+n,1)));
  return<div>
    <SectionTitle title="Entraînements" subtitle={`${future.length} à venir`} action={role==="coach"&&<Btn variant="primary" onClick={()=>{setEditing(null);setShowForm(true);}}><Plus size={14}/> Ajouter</Btn>}/>
    <SharedMonthCalendar trainings={state.trainings} matches={state.matches} selectedDate={sel} onSelect={setSel}/>
    <div className="week-nav">
      <Btn size="sm" variant="subtle" onClick={()=>setSel(shift(sel,-7))}>Précédente</Btn>
      <Btn size="sm" variant="subtle" onClick={()=>setSel(today)}>Aujourd'hui</Btn>
      <Btn size="sm" variant="subtle" onClick={()=>setSel(shift(sel,7))}>Suivante</Btn>
    </div>
    <div className="week">{week.map(d=>{const x=new Date(d+"T00:00:00");return<button key={d} className={d===sel?"on":""} onClick={()=>setSel(d)}>
      <span className="week-day-label">{x.toLocaleDateString("fr-BE",{weekday:"short"})}</span><b>{x.getDate()}</b>{sorted.some(t=>t.date===d)?<em className="week-training-label"><i/>Séance</em>:<span className="week-empty-label">—</span>}</button>;})}</div>
    {shown.length===0?<EmptyState icon={CalendarDays} title="Rien cette semaine" body="Passe à la semaine suivante."/>:
      <div className="grid-2">{[...shown].sort((a,b)=>(b.date===sel)-(a.date===sel)).map(t=><TrainingCard key={t.id} training={t} role={role} currentPlayer={currentPlayer} players={state.players} attendanceConfirm={state.attendanceConfirm} attendanceReasons={state.attendanceReasons} onConfirm={actions.confirmAttendance} onEdit={tr=>{setEditing(tr);setShowForm(true);}} onDelete={actions.deleteTraining} onDeleteSeries={actions.deleteRecurringSeries} onEditAttendance={setEditingAttendance}/>)}</div>}
    {showForm&&<Modal title={editing?"Modifier":"Nouvel entraînement"} onClose={()=>setShowForm(false)}>
      <TrainingForm initial={editing} onCancel={()=>setShowForm(false)} onSave={d=>{
        if(editing){actions.updateTraining({...editing,...d});}
        else if(d.recurring&&d.dates?.length){actions.addRecurringTrainings(d);}
        else{actions.addTraining(d);}
        setShowForm(false);
      }}/>
    </Modal>}
    {editingAttendance&&<AttendanceEditModal training={editingAttendance} players={state.players} attendanceConfirm={state.attendanceConfirm} attendanceReasons={state.attendanceReasons} onSetStatus={actions.setAttendanceStatus} onClose={()=>setEditingAttendance(null)}/>}
  </div>;
}

/* ANNOUNCEMENTS */
function AnnouncementForm({initial,onSave,onCancel}){
  const[f,setF]=useState(initial||{title:"",description:"",location:"",date:isoToday(),endDate:"",time:"",image:""});
  function handleFile(e){
    const file=e.target.files[0];if(!file)return;
    if(file.size>4*1024*1024){alert("Image trop lourde (max 4 Mo)");return;}
    const r=new FileReader();r.onload=ev=>setF(p=>({...p,image:ev.target.result}));r.readAsDataURL(file);
  }
  return<div>
    <Field label="Titre"><Input value={f.title} onChange={e=>setF({...f,title:e.target.value})} placeholder="Souper du club, tournoi..."/></Field>
    <Field label="Image (optionnel)">
      <div style={{border:"1.5px dashed #e0e0e5",borderRadius:12,padding:f.image?0:"18px 12px",background:f.image?"transparent":"#fafafa",cursor:"pointer",overflow:"hidden",position:"relative"}} onClick={()=>!f.image&&document.getElementById("announce-file-input").click()}>
        <input id="announce-file-input" type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>
        {f.image?<>
          <img src={f.image} alt="" style={{width:"100%",display:"block",maxHeight:200,objectFit:"cover"}}/>
          <button onClick={e=>{e.stopPropagation();setF(p=>({...p,image:""}));}} style={{position:"absolute",top:8,right:8,background:"rgba(220,38,38,0.85)",border:"none",borderRadius:7,width:28,height:28,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",cursor:"pointer"}}><Trash2 size={13}/></button>
        </>:<p style={{margin:0,fontSize:12.5,color:"#a0a0ab",textAlign:"center"}}><ImageIcon size={18} style={{display:"block",margin:"0 auto 6px",color:"#c0c0cc"}}/>Clique pour ajouter une image · max 4 Mo</p>}
      </div>
    </Field>
    <Field label="Description"><TextArea value={f.description} onChange={e=>setF({...f,description:e.target.value})} placeholder="Détails de l'événement..."/></Field>
    <div className="grid-2">
      <Field label="Lieu"><Input value={f.location} onChange={e=>setF({...f,location:e.target.value})} placeholder="Salle des fêtes, club house..."/></Field>
      <Field label="Heure"><Input type="time" value={f.time} onChange={e=>setF({...f,time:e.target.value})}/></Field>
      <Field label="Date"><Input type="date" value={f.date} onChange={e=>setF({...f,date:e.target.value})}/></Field>
      <Field label="Date de fin (optionnel)"><Input type="date" value={f.endDate} min={f.date} onChange={e=>setF({...f,endDate:e.target.value})}/></Field>
    </div>
    <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!f.title||!f.date} onClick={()=>onSave(f)}>{initial?"Enregistrer":"Publier"}</Btn></div>
  </div>;
}

const ANNOUNCE_COLORS=[positionColor("Défenseur"),positionColor("Attaquant"),positionColor("Milieu"),positionColor("Gardien")];
function fmtAnnounceBadge(a){
  const today=isoToday();
  const isToday=a.date===today&&(!a.endDate||a.endDate===a.date);
  const isRange=a.endDate&&a.endDate!==a.date;
  const dd=iso=>new Date(iso+"T00:00:00");
  const MOIS=["JANV","FÉVR","MARS","AVR","MAI","JUIN","JUIL","AOÛT","SEPT","OCT","NOV","DÉC"];
  let small;
  if(isToday)small="AUJOURD'HUI";
  else if(isRange)small=`${dd(a.date).getDate()} - ${dd(a.endDate).getDate()} ${MOIS[dd(a.endDate).getMonth()]}`;
  else small=`${dd(a.date).getDate()} ${MOIS[dd(a.date).getMonth()]}`;
  const big=a.time||String(dd(a.date).getDate()).padStart(2,"0");
  return{small,big};
}

function AnnouncementCard({a,role,idx,onEdit,onDelete,onTogglePin}){
  const[confirmDel,setConfirmDel]=useState(false);
  const[lightbox,setLightbox]=useState(false);
  const[open,setOpen]=useState(false);
  const isPast=(a.endDate||a.date)<isoToday();
  const c=ANNOUNCE_COLORS[idx%ANNOUNCE_COLORS.length];
  const{small,big}=fmtAnnounceBadge(a);
  const long=(a.description||"").length>160;
  return<article className="tile" style={{opacity:isPast?0.6:1,border:a.isPinned?"1.5px solid #e6b84b":undefined,position:"relative"}}>
    {a.image&&<img src={a.image} alt="" onClick={()=>setLightbox(true)} style={{width:"100%",height:open?"auto":180,objectFit:"cover",display:"block",cursor:"pointer"}}/>}
    <div style={{padding:20}}>
      {a.isPinned&&<p style={{margin:"0 0 8px",fontSize:10,fontWeight:800,color:"#9a6b0a",textTransform:"uppercase",letterSpacing:.6,display:"flex",alignItems:"center",gap:5}}><Pin size={12}/> Annonce épinglée</p>}
      <p style={{margin:0,fontSize:12,color:"#10243A",fontWeight:700}}>{small.toLowerCase()}{a.time?`, ${a.time}`:""}{a.location?`, ${a.location}`:""}</p>
      <h3 style={{fontSize:20,fontWeight:800,letterSpacing:-0.4,lineHeight:1.25,margin:"6px 0 8px"}}>{a.title}</h3>
      {a.description&&<p style={{fontSize:14,color:"#55555f",lineHeight:1.6,margin:0,whiteSpace:"pre-line",...(open?{}:{overflow:"hidden",display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical"})}}>{a.description}</p>}
      <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
        {long&&<Btn size="sm" variant="accent" onClick={()=>setOpen(!open)}>{open?"Réduire":"Lire la suite"}</Btn>}
        {role==="coach"&&(!confirmDel?<><Btn size="sm" variant="ghost" onClick={()=>onTogglePin(a)}><Pin size={12}/>{a.isPinned?"Désépingler":"Épingler"}</Btn><Btn size="sm" variant="ghost" onClick={()=>onEdit(a)}>Modifier</Btn><Btn size="sm" variant="danger" onClick={()=>setConfirmDel(true)}>Supprimer</Btn></>
        :<><Btn size="sm" variant="danger" onClick={()=>onDelete(a.id)}>Confirmer la suppression</Btn><Btn size="sm" variant="ghost" onClick={()=>setConfirmDel(false)}>Annuler</Btn></>)}
      </div>
    </div>
    {lightbox&&<ImageLightbox src={a.image} alt={a.title} fileName={`${a.title}.jpg`} onClose={()=>setLightbox(false)}/>}
  </article>;
}

function AnnouncementsPage({role,state,actions}){
  const[showForm,setShowForm]=useState(false);const[editing,setEditing]=useState(null);
  const today=isoToday();
  const sorted=useMemo(()=>[...state.announcements].sort((a,b)=>Number(!!b.isPinned)-Number(!!a.isPinned)||(a.date+(a.time||"")).localeCompare(b.date+(b.time||""))),[state.announcements]);
  const upcoming=sorted.filter(a=>(a.endDate||a.date)>=today);
  const past=sorted.filter(a=>(a.endDate||a.date)<today);
  return<div>
    <SectionTitle title="Annonces" subtitle={`${upcoming.length} à venir`} action={role==="coach"&&<Btn variant="primary" onClick={()=>{setEditing(null);setShowForm(true);}}><Plus size={14}/> Publier</Btn>}/>
    {upcoming.length===0?<EmptyState icon={Megaphone} title="Aucune annonce" body={role==="coach"?"Publie un événement, un souper, un tournoi...":"Aucune annonce du club pour le moment."}/>:
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:past.length?26:0}}>{upcoming.map((a,i)=><AnnouncementCard key={a.id} a={a} idx={i} role={role} onEdit={x=>{setEditing(x);setShowForm(true);}} onDelete={actions.deleteAnnouncement} onTogglePin={a=>actions.setAnnouncementPinned(a.id,!a.isPinned)}/>)}</div>
    }
    {past.length>0&&<><p style={{color:"#a0a0ab",fontSize:10.5,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 10px"}}>Passées</p>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>{past.slice(0,6).map((a,i)=><AnnouncementCard key={a.id} a={a} idx={i} role={role} onEdit={x=>{setEditing(x);setShowForm(true);}} onDelete={actions.deleteAnnouncement} onTogglePin={a=>actions.setAnnouncementPinned(a.id,!a.isPinned)}/>)}</div>
    </>}
    {showForm&&<Modal title={editing?"Modifier l'annonce":"Nouvelle annonce"} onClose={()=>setShowForm(false)}>
      <AnnouncementForm initial={editing} onCancel={()=>setShowForm(false)} onSave={d=>{editing?actions.updateAnnouncement({...editing,...d}):actions.addAnnouncement(d);setShowForm(false);}}/>
    </Modal>}
  </div>;
}

/* PHYSICAL */
/* MA CARRIÈRE */
function MiniLineChart({values,height=90,color="#00A9E8"}){
  if(!values||values.length<2){
    return<div style={{height,display:"flex",alignItems:"center",justifyContent:"center",color:"#c0c0cc",fontSize:12}}>Pas encore assez de données</div>;
  }
  const w=100;const min=Math.min(...values);const max=Math.max(...values);const range=max-min||1;
  const pts=values.map((v,i)=>{
    const x=(i/(values.length-1))*w;
    const y=height-((v-min)/range)*height;
    return[x,y];
  });
  const path=pts.map((p,i)=>`${i===0?"M":"L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area=`${path} L${w},${height} L0,${height} Z`;
  return(
    <svg viewBox={`0 0 ${w} ${height}`} style={{width:"100%",height,display:"block"}} preserveAspectRatio="none">
      <path d={area} fill={color} opacity={0.08}/>
      <path d={path} fill="none" stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke"/>
      {pts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r={1.8} fill={color}/>)}
    </svg>
  );
}

function XpBar({xpIntoLevel,xpForNext,color="#00A9E8"}){
  const pct=Math.max(4,Math.min(100,Math.round((xpIntoLevel/xpForNext)*100)));
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
        <span style={{fontSize:11,fontWeight:700,color:"#8e8e99"}}>XP</span>
        <span style={{fontSize:11,fontWeight:700,color:"#8e8e99"}}>{xpIntoLevel} / {xpForNext}</span>
      </div>
      <div style={{width:"100%",height:10,background:"#e8e8ec",borderRadius:999,overflow:"hidden"}}>
        <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${color},#10243A)`,borderRadius:999,transition:"width 0.8s cubic-bezier(.2,.9,.3,1)"}}/>
      </div>
    </div>
  );
}

function TimeTrialForm({players,forPlayerId,onSave,onCancel}){
  const[playerId,setPlayerId]=useState(forPlayerId||"");
  const[date,setDate]=useState(isoToday());
  const[timeStr,setTimeStr]=useState("");
  const[note,setNote]=useState("");
  const[err,setErr]=useState("");
  function submit(){
    if(!playerId){setErr("Sélectionne une joueuse.");return;}
    const secs=parseMinSec(timeStr);
    if(secs==null){setErr("Format attendu : minutes:secondes, ex. 24:35");return;}
    onSave({playerId,date,timeSeconds:secs,note});
  }
  return<div>
    {!forPlayerId&&<Field label="Joueuse"><Select value={playerId} onChange={e=>setPlayerId(e.target.value)}>
      <option value="">Choisir...</option>
      {players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
    </Select></Field>}
    <div className="grid-2">
      <Field label="Date"><Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
      <Field label="Temps sur 5 km (min:sec)"><Input value={timeStr} onChange={e=>setTimeStr(e.target.value)} placeholder="Ex: 24:35"/></Field>
    </div>
    <Field label="Note (optionnel)"><Input value={note} onChange={e=>setNote(e.target.value)} placeholder="Conditions, ressenti..."/></Field>
    {err&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{err}</p>}
    <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} onClick={submit}>Enregistrer le chrono</Btn></div>
  </div>;
}

function AiMessageCard({player,stats,actions}){
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const today=isoToday();
  const cached=player.aiMessageDate===today?player.aiMessage:"";
  useEffect(()=>{
    if(!cached&&!loading)generate();
    // eslint-disable-next-line
  },[player.id]);
  async function generate(){
    setLoading(true);setError("");
    try{
      const payload={
        prenom:player.firstName,
        niveau:stats.level,
        rang:stats.rank.label,
        progressionPct:stats.progressPct,
        gainSecondes:stats.gainSeconds,
        serieSemaines:stats.streak.current,
        meilleurTemps:fmtMinSec(stats.bestTime),
        tempsActuel:fmtMinSec(stats.currentTime),
        objectifSecondes:stats.currentObjective?.targetSeconds||null,
        badgesDebloques:stats.badges.length,
      };
      const res=await fetch("/api/career-message",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({stats:payload})});
      const data=await res.json();
      if(data.message){actions.setAiMessage(player.id,data.message,today);}
      else setError("Message indisponible pour le moment.");
    }catch(e){setError("Message indisponible pour le moment.");}
    setLoading(false);
  }
  return(
    <Card dark style={{marginBottom:14}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:11}}>
        <div style={{width:34,height:34,borderRadius:10,background:"rgba(64,98,228,0.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Star size={16} color="#00A9E8"/></div>
        <div style={{flex:1,minWidth:0}}>
          <p style={{fontSize:10.5,color:"#00A9E8",fontWeight:800,textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 6px"}}>Message du coach virtuel</p>
          {loading?<p style={{fontSize:13,color:"#a0a0ab",margin:0}}>Génération en cours...</p>
            :error?<p style={{fontSize:13,color:"#f87171",margin:0}}>{error}</p>
            :<p style={{fontSize:13.5,color:"#fff",margin:0,lineHeight:1.6}}>{cached}</p>
          }
        </div>
      </div>
      <button onClick={generate} disabled={loading} style={{marginTop:10,background:"none",border:"none",color:"#00A9E8",fontSize:11.5,fontWeight:700,cursor:"pointer",fontFamily:"inherit",padding:0}}>↻ Régénérer</button>
    </Card>
  );
}

function CareerAvatar({player,size=190,mood="run"}){
  const moodClass=mood==="sleep"?"pxl-sleep":mood==="walk"?"pxl-walk":"pxl-run";
  if(player.photo)return<img src={player.photo} alt="" style={{width:size*0.62,height:size*0.62,objectFit:"cover",borderRadius:size*0.16,flexShrink:0}}/>;
  return<div style={{position:"relative",display:"flex",justifyContent:"center",flexShrink:0}}>
    {mood==="sleep"&&<div className="pxl-zzz" style={{right:"28%",top:"6%",fontSize:size*0.09}}><span>z</span><span>z</span><span>z</span></div>}
    <svg className={moodClass} width={size*0.58} height={size*0.58*1.641} viewBox="0 0 171.81 281.94" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>{`.cls-1{fill:#bab6db;}.cls-2{fill:#4c497c;}`}</style>
      </defs>
      <ellipse className="pxl-shadow" cx="84.79" cy="273.76" rx="84.79" ry="8.19"/>
      <g className="pxl-body">
        <rect x="45.76" width="94.65" height="15.25"/>
        <rect x="124.49" y="63.47" width="79.39" height="15.25" transform="translate(235.29 -93.09) rotate(90)"/>
        <rect x="-17.72" y="63.47" width="79.39" height="15.25" transform="translate(93.08 49.12) rotate(90)"/>
        <rect x="140.41" y="15.25" width="16.15" height="16.15"/>
        <rect x="29.61" y="15.25" width="16.15" height="16.15"/>
        <rect x="29.61" y="110.8" width="16.15" height="16.15"/>
        <rect x="45.76" y="126.94" width="16.15" height="16.15"/>
        <rect x="61.46" y="63.02" width="16.15" height="31.63"/>
        <rect x="125.61" y="63.02" width="16.15" height="31.63"/>
        <rect x="140.41" y="110.8" width="16.15" height="16.15" transform="translate(296.97 237.74) rotate(180)"/>
        <rect x="123.81" y="126.94" width="16.6" height="16.15" transform="translate(264.22 270.04) rotate(180)"/>
        <rect className="cls-1" x="140.41" y="31.4" width="16.15" height="79.39"/>
        <rect className="cls-1" x="124.26" y="110.8" width="16.15" height="16.15"/>
        <rect className="cls-1" x="84.11" y="119.09" width="16.15" height="31.85" transform="translate(227.21 42.83) rotate(90)"/>
        <rect className="cls-2" x="61.91" y="126.94" width="16.15" height="16.15"/>
        <rect className="cls-2" x="107.66" y="126.94" width="16.15" height="16.15"/>
      </g>
      <g className="pxl-legL">
        <rect x="-26.25" y="199.85" width="128.76" height="15.25" transform="translate(245.6 169.34) rotate(90)"/>
        <rect x="60.56" y="240.22" width="16.15" height="16.15"/>
        <rect x="45.76" y="255.7" width="30.95" height="16.15"/>
        <rect className="cls-1" x="45.76" y="240.22" width="14.8" height="15.48"/>
      </g>
      <g className="pxl-legR">
        <rect x="99.36" y="184.15" width="97.35" height="15.25" transform="translate(339.81 43.73) rotate(90)"/>
        <rect x="124.26" y="239.55" width="16.15" height="16.15"/>
        <rect x="76.71" y="224.3" width="16.15" height="16.15"/>
        <rect x="92.86" y="208.15" width="16.15" height="47.55"/>
        <rect x="92.86" y="255.7" width="31.85" height="16.15"/>
        <rect className="cls-1" x="124.71" y="143.09" width="15.7" height="49.8"/>
        <rect className="cls-1" x="108.56" y="224.3" width="16.15" height="31.4" transform="translate(233.27 480) rotate(180)"/>
        <rect className="cls-2" x="124.26" y="192.9" width="16.15" height="16.15"/>
        <rect className="cls-1" x="108.56" y="192.9" width="16.15" height="15.25"/>
        <rect className="cls-1" x="124.26" y="208.15" width="16.15" height="32.07" transform="translate(264.67 448.37) rotate(180)"/>
        <rect className="cls-2" x="108.56" y="208.15" width="16.15" height="16.15"/>
      </g>
    </svg>
  </div>;
}

function RunSummary({trials}){
  if(!trials.length)return<p style={{textAlign:"center",color:"#6b6b7a",padding:"20px 0"}}>Enregistre ton premier 5 km pour voir ton allure et ta progression.</p>;
  const sorted=[...trials].sort((a,b)=>a.date.localeCompare(b.date)).slice(-8);
  const last=sorted[sorted.length-1],prev=sorted[sorted.length-2];
  const best=Math.min(...trials.map(t=>t.timeSeconds));
  const diff=prev?last.timeSeconds-prev.timeSeconds:0;
  return<div className="run">
    <p style={{margin:0,fontSize:12,opacity:0.7}}>Dernier 5 km, {new Date(last.date+"T00:00:00").toLocaleDateString("fr-BE")}</p>
    <p style={{margin:"2px 0 12px",fontSize:46,fontWeight:900,fontVariantNumeric:"tabular-nums"}}>{fmtMinSec(last.timeSeconds)}</p>
    <div className="player-stats"><span><b>{fmtMinSec(Math.round(last.timeSeconds/5))} /km</b>Allure</span><span><b>{fmtMinSec(best)}</b>Record</span><span><b>{!prev?"—":`${diff<=0?"−":"+"}${fmtMinSec(Math.abs(diff))}`}</b>Écart</span></div>
    <div style={{display:"flex",alignItems:"flex-end",gap:6,height:70,marginTop:16}}>
      {sorted.map((t,i)=><div key={i} title={fmtMinSec(t.timeSeconds)} style={{flex:1,borderRadius:6,height:`${Math.pow(best/t.timeSeconds,3)*100}%`,background:t.timeSeconds===best?"#fff":"#00A9E8"}}/>)}
    </div>
    <p style={{margin:"6px 0 0",fontSize:11,opacity:0.7}}>Plus la barre est haute, plus le chrono est rapide.</p>
  </div>;
}

function CareerPage({player,role,state,actions,onBack,onAddTrial}){
  const stats=useMemo(()=>computeCareerStats(player,state),[player,state.trainings,state.attendanceConfirm,state.kmLogs,state.timeTrials,state.objectiveHistory,state.manualBadges]);
  const nr=nextRank(stats.rank.key);
  const chartValues=stats.trials.map(t=>t.timeSeconds);
  const RankIcon=stats.rank.icon;

  return<div>
    {onBack&&<button onClick={onBack} style={{background:"none",border:"none",color:"#8e8e99",fontSize:12.5,cursor:"pointer",padding:"0 0 14px",fontFamily:"inherit",display:"flex",alignItems:"center",gap:4}}><ChevronRight size={13} style={{transform:"rotate(180deg)"}}/> Retour à l'effectif</button>}

    <p style={{fontSize:13,color:"#00A9E8",fontWeight:700,margin:"0 0 3px"}}>{player.firstName} {player.lastName}</p>
    <h1 style={{fontSize:28,fontWeight:900,color:"#19334C",letterSpacing:-0.6,margin:"0 0 16px"}}>Ma carrière</h1>

    {/* Carte héros : niveau / rang / avatar / xp */}
    <Card style={{marginBottom:16,padding:"22px 22px 20px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
        <div>
          <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 2px"}}>Niveau</p>
          <p style={{fontSize:32,fontWeight:900,color:"#172B40",margin:0,letterSpacing:-1}}>{String(stats.level).padStart(2,"0")}</p>
        </div>
        <div style={{textAlign:"right"}}>
          <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 6px"}}>Rang</p>
          <div style={{width:38,height:38,borderRadius:999,border:`2px solid ${stats.rank.color}`,display:"flex",alignItems:"center",justifyContent:"center",marginLeft:"auto"}}>
            <RankIcon size={17} color={stats.rank.color}/>
          </div>
        </div>
      </div>

      {role==="player"&&<PhotoPicker value={player.photo} onChange={v=>actions.updatePlayer({...player,photo:v})}/>}
      <RunSummary trials={stats.trials}/>

      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{fontSize:11.5,color:"#8e8e99",fontWeight:600}}>prochain niveau dans</span>
        <span style={{fontSize:11.5,color:"#8e8e99",fontWeight:700}}>{stats.xpForNext-stats.xpIntoLevel} XP</span>
      </div>
      <div style={{width:"100%",height:8,background:"#e8e8ec",borderRadius:999,overflow:"hidden",marginBottom:18}}>
        <div style={{width:`${Math.max(4,Math.round((stats.xpIntoLevel/stats.xpForNext)*100))}%`,height:"100%",background:"linear-gradient(90deg,#00A9E8,#10243A)",borderRadius:999,transition:"width 0.8s cubic-bezier(.2,.9,.3,1)"}}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",background:"#f7f7f9",borderRadius:14,overflow:"hidden"}}>
        <div style={{padding:"12px 8px",textAlign:"center",borderRight:"1px solid #ebebed"}}>
          <p style={{fontSize:20,fontWeight:900,color:"#172B40",margin:"0 0 2px"}}>{stats.xp}</p>
          <p style={{fontSize:9,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:0}}>XP obtenus</p>
        </div>
        <div style={{padding:"12px 8px",textAlign:"center",borderRight:"1px solid #ebebed"}}>
          <p style={{fontSize:20,fontWeight:900,color:"#172B40",margin:"0 0 2px"}}>{stats.badges.length}</p>
          <p style={{fontSize:9,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:0}}>Badge{stats.badges.length!==1?"s":""} validé{stats.badges.length!==1?"s":""}</p>
        </div>
        <div style={{padding:"12px 8px",textAlign:"center"}}>
          <p style={{fontSize:20,fontWeight:900,color:"#172B40",margin:"0 0 2px"}}>{stats.objectivesReached}</p>
          <p style={{fontSize:9,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:0}}>Objectifs atteints</p>
        </div>
      </div>
    </Card>

    {role==="coach"&&<AiMessageCardWrap player={player} stats={stats} actions={actions}/>}
    {role==="player"&&<AiMessageCard player={player} stats={stats} actions={actions}/>}

    {/* Série + progression vers rang suivant */}
    <div className="grid-2" style={{marginBottom:16,alignItems:"stretch"}}>
      <Card>
        <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px",display:"flex",alignItems:"center",gap:5}}><Flame size={12}/>Série d'entraînements</p>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
          <div style={{width:38,height:38,borderRadius:11,background:"#fff7ed",display:"flex",alignItems:"center",justifyContent:"center"}}><Flame size={18} color="#fb923c"/></div>
          <div><span style={{fontSize:22,fontWeight:900,color:"#172B40"}}>{stats.streak.current}</span><span style={{fontSize:12,color:"#a0a0ab",marginLeft:5}}>semaine{stats.streak.current!==1?"s":""}</span></div>
        </div>
        <p style={{fontSize:11.5,color:"#a0a0ab",margin:0}}>Record perso : {stats.streak.longest} semaine{stats.streak.longest!==1?"s":""}</p>
      </Card>
      <Card>
        <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px"}}>Prochain rang</p>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:38,height:38,borderRadius:999,border:`2px solid ${nr?nr.color:stats.rank.color}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,opacity:nr?1:0.4}}>
            {nr?<nr.icon size={16} color={nr.color}/>:<stats.rank.icon size={16} color={stats.rank.color}/>}
          </div>
          <p style={{fontSize:11.5,color:"#a0a0ab",margin:0,lineHeight:1.5}}>{nr?<>Encore <strong style={{color:"#172B40"}}>{Math.max(0,(nr.min-stats.progressPct)).toFixed(1)}%</strong> de progression pour atteindre <strong style={{color:"#172B40"}}>{nr.label}</strong></>:"Rang maximum atteint — bravo !"}</p>
        </div>
      </Card>
    </div>

    {/* Objectif actuel */}
    <Card style={{marginBottom:16}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px",display:"flex",alignItems:"center",gap:5}}><Target size={12}/>Objectif actuel</p>
      {stats.currentObjective?<>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:9}}>
          <span style={{fontSize:24,fontWeight:900,color:"#172B40"}}>{fmtMinSec(stats.currentObjective.targetSeconds)}</span>
          <span style={{fontSize:12,color:"#a0a0ab"}}>actuel : {fmtMinSec(stats.currentTime)}</span>
        </div>
        <ProgressBar value={stats.firstTime?Math.max(0,stats.firstTime-(stats.currentTime||stats.firstTime)):0} max={stats.firstTime?Math.max(1,stats.firstTime-stats.currentObjective.targetSeconds):1} height={8} color="#00A9E8"/>
        <p style={{fontSize:11.5,color:"#a0a0ab",margin:"8px 0 0",display:"flex",alignItems:"center",gap:5}}>{stats.currentTime&&stats.currentTime<=stats.currentObjective.targetSeconds?<><PartyPopper size={12} color="#00A9E8"/> Objectif atteint au prochain enregistrement !</>:"Continue, tu approches de ton objectif."}</p>
      </>:<p style={{color:"#a0a0ab",fontSize:13}}>Objectif généré après le premier chrono enregistré.</p>}
    </Card>

    {/* Mes records / évolution du chrono */}
    <Card style={{marginBottom:16}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
        <h2 style={{fontSize:28,fontWeight:800,color:"#172B40",margin:0}}>Mes records</h2>
        {role==="coach"&&onAddTrial&&<Btn size="sm" variant="ghost" onClick={onAddTrial}><Plus size={12}/> Chrono</Btn>}
        {role==="player"&&onAddTrial&&<Btn size="sm" variant="ghost" onClick={onAddTrial}><Plus size={12}/> Proposer un chrono</Btn>}
      </div>
      <div className="grid-2" style={{margin:"12px 0"}}>
        <div style={{background:"#f7f7f9",borderRadius:12,padding:"12px 14px"}}>
          <p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:"0 0 4px"}}>Chrono actuel</p>
          <p style={{fontSize:19,fontWeight:900,margin:0,color:"#172B40"}}>{fmtMinSec(stats.currentTime)}</p>
        </div>
        <div style={{background:"#eefaf1",borderRadius:12,padding:"12px 14px"}}>
          <p style={{fontSize:10,color:"#10243A",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:"0 0 4px"}}>Meilleur chrono</p>
          <p style={{fontSize:19,fontWeight:900,margin:0,color:"#10243A"}}>{fmtMinSec(stats.bestTime)}</p>
        </div>
      </div>
      {stats.pendingTrials.length>0&&<div style={{background:"#fffaf0",border:"1px solid #fde3c4",borderRadius:10,padding:"10px 12px",marginBottom:14}}>
        <p style={{fontSize:10.5,color:"#c2650a",fontWeight:700,textTransform:"uppercase",letterSpacing:0.4,margin:"0 0 8px",display:"flex",alignItems:"center",gap:5}}><Clock size={11}/> En attente de validation par le coach</p>
        {stats.pendingTrials.map(t=>(
          <div key={t.id} style={{display:"flex",justifyContent:"space-between",padding:"4px 0"}}>
            <span style={{fontSize:12,color:"#8a5a1a"}}>{fmtDateShort(t.date)}</span>
            <span style={{fontSize:12.5,fontWeight:700,color:"#8a5a1a"}}>{fmtMinSec(t.timeSeconds)}</span>
          </div>
        ))}
      </div>}
      <MiniLineChart values={chartValues}/>
      {stats.trials.length>0&&<div style={{display:"flex",flexDirection:"column",gap:6,marginTop:14}}>
        {[...stats.trials].reverse().slice(0,6).map(t=>(
          <div key={t.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #f3f3f5"}}>
            <span style={{fontSize:12,color:"#8e8e99"}}>{fmtDateShort(t.date)}</span>
            <span style={{fontSize:13,fontWeight:700,color:"#172B40"}}>{fmtMinSec(t.timeSeconds)}</span>
            {t.isPb&&<Badge tone="accent"><Rocket size={10}/> Record</Badge>}
          </div>
        ))}
      </div>}
    </Card>

    {/* Historique objectifs */}
    {stats.objectives.length>0&&<Card style={{marginBottom:16}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px"}}>Historique des objectifs</p>
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {[...stats.objectives].reverse().map(o=>(
          <div key={o.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #f3f3f5"}}>
            <span style={{fontSize:12.5,color:"#172B40",fontWeight:600}}>Objectif : {fmtMinSec(o.targetSeconds)}</span>
            {o.achievedAt?<Badge tone="present"><Check size={10}/> Atteint</Badge>:<Badge tone="waiting">En cours</Badge>}
          </div>
        ))}
      </div>
    </Card>}

    {/* Badges */}
    <h2 style={{fontSize:19,fontWeight:900,color:"#172B40",margin:"0 0 12px",letterSpacing:-0.3}}>Badges</h2>
    <Card>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 4px"}}>{stats.badges.length}/{BADGE_DEFS.length} débloqués{role==="coach"&&" · clique pour attribuer/retirer manuellement"}</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(96px,1fr))",gap:10,marginTop:12}}>
        {BADGE_DEFS.map(b=>{
          const earned=stats.badges.find(x=>x.key===b.key);
          const unlocked=!!earned;
          const isManual=earned?.manual;
          const BIcon=b.icon;
          const clickable=role==="coach"&&(!unlocked||isManual);
          return<div key={b.key} title={b.label+(isManual?" (attribué manuellement)":"")}
            onClick={clickable?()=>(unlocked?actions.revokeBadge(player.id,b.key):actions.awardBadge(player.id,b.key)):undefined}
            style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",gap:7,padding:"14px 8px",borderRadius:14,background:unlocked?"#00A9E8":"#f7f7f9",cursor:clickable?"pointer":"default",border:isManual?"2px dashed #10243A":"2px solid transparent"}}>
            <BIcon size={22} color={unlocked?"#19334C":"#c0c0cc"}/>
            <span style={{fontSize:9.5,fontWeight:700,textAlign:"center",color:unlocked?"#19334C":"#a0a0ab",lineHeight:1.25}}>{b.label}</span>
            {isManual&&<span style={{position:"absolute",top:5,right:5,width:6,height:6,borderRadius:"50%",background:"#19334C"}}/>}
          </div>;
        })}
      </div>
    </Card>
  </div>;
}
function AiMessageCardWrap({player,stats,actions}){
  // Sur la vue coach, pas de génération automatique (évite les appels API en boucle en survolant l'effectif)
  const today=isoToday();
  const cached=player.aiMessageDate===today?player.aiMessage:"";
  if(!cached)return null;
  return<Card dark style={{marginBottom:16}}>
    <p style={{fontSize:10.5,color:"#00A9E8",fontWeight:800,textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 6px"}}>Message du jour</p>
    <p style={{fontSize:13.5,color:"#fff",margin:0,lineHeight:1.6}}>{cached}</p>
  </Card>;
}

function PendingTrialsCard({state,actions}){
  const pending=useMemo(()=>state.timeTrials.filter(t=>t.status==="pending").sort((a,b)=>a.date.localeCompare(b.date)),[state.timeTrials]);
  if(pending.length===0)return null;
  return<Card style={{marginBottom:16,background:"#fffaf0",border:"1px solid #fde3c4"}}>
    <p style={{fontSize:10.5,color:"#c2650a",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px",display:"flex",alignItems:"center",gap:6}}><Clock size={13}/> Chronos à valider ({pending.length})</p>
    <div style={{display:"flex",flexDirection:"column",gap:2}}>
      {pending.map(t=>{
        const p=state.players.find(x=>x.id===t.playerId);
        if(!p)return null;
        return<div key={t.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:"1px solid #fde3c4"}}>
          <Avatar player={p} size={30}/>
          <div style={{flex:1,minWidth:0}}>
            <p style={{margin:0,fontSize:13,fontWeight:700,color:"#172B40"}}>{p.firstName} {p.lastName}</p>
            <p style={{margin:0,fontSize:11.5,color:"#8a5a1a"}}>{fmtDateShort(t.date)} · <strong>{fmtMinSec(t.timeSeconds)}</strong>{t.note?` · ${t.note}`:""}</p>
          </div>
          <div style={{display:"flex",gap:6,flexShrink:0}}>
            <Btn size="sm" variant="ghost" onClick={()=>actions.rejectTimeTrial(t.id)}><X size={12}/></Btn>
            <Btn size="sm" variant="primary" onClick={()=>approvePendingTrial(state,actions,t)}><Check size={12}/> Valider</Btn>
          </div>
        </div>;
      })}
    </div>
  </Card>;
}

function CareerListPage({state,actions}){
  const[viewingId,setViewingId]=useState(null);
  const[showTrialForm,setShowTrialForm]=useState(false);
  const sorted=useMemo(()=>{
    return[...state.players].map(p=>({p,stats:computeCareerStats(p,state)})).sort((a,b)=>b.stats.xp-a.stats.xp);
  },[state.players,state.trainings,state.attendanceConfirm,state.kmLogs,state.timeTrials,state.objectiveHistory]);
  const viewingPlayer=viewingId?state.players.find(p=>p.id===viewingId):null;

  if(viewingPlayer){
    return<>
      <CareerPage player={viewingPlayer} role="coach" state={state} actions={actions} onBack={()=>setViewingId(null)} onAddTrial={()=>setShowTrialForm(true)}/>
      {showTrialForm&&<Modal title="Ajouter un chrono 5 km" onClose={()=>setShowTrialForm(false)}>
        <TimeTrialForm players={state.players} forPlayerId={viewingPlayer.id} onCancel={()=>setShowTrialForm(false)} onSave={submitTrialWithObjective(state,actions,()=>setShowTrialForm(false))}/>
      </Modal>}
    </>;
  }

  return<div>
    <SectionTitle title="Ma Carrière" subtitle="Progression individuelle de chaque joueuse" action={<Btn variant="primary" onClick={()=>setShowTrialForm(true)}><Plus size={14}/> Ajouter un chrono</Btn>}/>
    <PendingTrialsCard state={state} actions={actions}/>
    {sorted.length===0?<EmptyState icon={Trophy} title="Aucune joueuse" body="Ajoute des joueuses dans l'effectif pour voir leur carrière."/>:
      <div className="grid-3">
        {sorted.map(({p,stats})=>{
          const RankIcon=stats.rank.icon;
          const hasPending=state.timeTrials.some(t=>t.playerId===p.id&&t.status==="pending");
          return<Card key={p.id} onClick={()=>setViewingId(p.id)}>
            <div style={{display:"flex",alignItems:"center",gap:11,marginBottom:10}}>
              <div style={{position:"relative",flexShrink:0}}>
                <Avatar player={p} size={42}/>
                <div style={{position:"absolute",bottom:-3,right:-3,background:"#19334C",color:"#00A9E8",fontSize:9.5,fontWeight:900,borderRadius:999,padding:"1px 5px",border:"2px solid #fff"}}>{stats.level}</div>
              </div>
              <div style={{flex:1,minWidth:0}}>
                <p style={{margin:0,fontSize:13.5,fontWeight:700,color:"#172B40",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.firstName} {p.lastName}</p>
                <p style={{margin:0,fontSize:11.5,color:"#a0a0ab",display:"flex",alignItems:"center",gap:4}}><RankIcon size={11} color={stats.rank.color}/>{stats.rank.label}</p>
              </div>
              {hasPending&&<span title="Chrono en attente de validation" style={{width:9,height:9,borderRadius:"50%",background:"#f59e0b",flexShrink:0}}/>}
            </div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              <Badge>{stats.xp} XP</Badge>
              {stats.streak.current>0&&<Badge tone="accent"><Flame size={10}/> {stats.streak.current}</Badge>}
              <Badge>{stats.badges.length} badges</Badge>
            </div>
          </Card>;
        })}
      </div>
    }
    {showTrialForm&&<Modal title="Ajouter un chrono 5 km" onClose={()=>setShowTrialForm(false)}>
      <TimeTrialForm players={state.players} onCancel={()=>setShowTrialForm(false)} onSave={submitTrialWithObjective(state,actions,()=>setShowTrialForm(false))}/>
    </Modal>}
  </div>;
}

// Encode un chrono puis gère automatiquement l'historique des objectifs
// (objectif atteint → nouvel objectif généré, sinon création du 1er objectif)
function applyObjectiveLogicForTrial(state,actions,playerId,timeSeconds){
  const myObjectives=state.objectiveHistory.filter(o=>o.playerId===playerId);
  const active=myObjectives.find(o=>!o.achievedAt);
  if(active){
    if(timeSeconds<=active.targetSeconds){
      actions.markObjectiveAchieved(active.id,timeSeconds);
      actions.addObjective(playerId,Math.max(60,timeSeconds-20));
    }
  }else{
    actions.addObjective(playerId,Math.max(60,timeSeconds-30));
  }
}

// Chrono encodé par le coach : compte immédiatement (source de vérité).
function submitTrialWithObjective(state,actions,onDone){
  return(d)=>{
    actions.addTimeTrial(d.playerId,{date:d.date,timeSeconds:d.timeSeconds,note:d.note,status:"approved",submittedBy:"coach"});
    applyObjectiveLogicForTrial(state,actions,d.playerId,d.timeSeconds);
    onDone();
  };
}

// Chrono proposé par une joueuse : reste "en attente" tant que le coach
// ne l'a pas validé — aucun XP/badge/objectif tant que ce n'est pas fait,
// pour éviter l'auto-déclaration non contrôlée.
function submitPendingTrial(state,actions,onDone){
  return(d)=>{
    actions.addTimeTrial(d.playerId,{date:d.date,timeSeconds:d.timeSeconds,note:d.note,status:"pending",submittedBy:"player"});
    onDone();
  };
}

function approvePendingTrial(state,actions,trial){
  actions.approveTimeTrial(trial.id);
  applyObjectiveLogicForTrial(state,actions,trial.playerId,trial.timeSeconds);
}

function CareerSoloPage({currentPlayer,state,actions}){
  const[showTrialForm,setShowTrialForm]=useState(false);
  if(!currentPlayer)return<EmptyState icon={Trophy} title="Profil introuvable" body="Reconnecte-toi pour accéder à ta carrière."/>;
  return<>
    <CareerPage player={currentPlayer} role="player" state={state} actions={actions} onAddTrial={()=>setShowTrialForm(true)}/>
    {showTrialForm&&<Modal title="Proposer un chrono 5 km" onClose={()=>setShowTrialForm(false)}>
      <p style={{fontSize:12,color:"#a0a0ab",margin:"0 0 14px",lineHeight:1.5}}>Ton chrono sera visible par ton coach et compté officiellement une fois validé.</p>
      <TimeTrialForm players={state.players} forPlayerId={currentPlayer.id} onCancel={()=>setShowTrialForm(false)} onSave={submitPendingTrial(state,actions,()=>setShowTrialForm(false))}/>
    </Modal>}
  </>;
}

function PhysicalPage({role,currentPlayer,state,actions,teamId}){
  const[newTarget,setNewTarget]=useState("");const[kmInput,setKmInput]=useState("");
  const[kmProofFile,setKmProofFile]=useState(null);
  const[showPhysForm,setShowPhysForm]=useState(false);
  const[physSessions,setPhysSessions]=useState(()=>{try{return JSON.parse(localStorage.getItem(`u14_phys_sessions_${teamId}`)||"[]");}catch{return[];}});
  const[viewingPhys,setViewingPhys]=useState(null);
  const[lightbox,setLightbox]=useState(null);
  const wk=weekKey(0);const goal=state.weeklyGoals.find(g=>g.week===wk);
  const rows=useMemo(()=>state.players.map(p=>({player:p,km:state.kmLogs[`${wk}_${p.id}`]||0,proof:state.kmProofs[`${wk}_${p.id}`]||null})).sort((a,b)=>b.km-a.km),[state.players,state.kmLogs,state.kmProofs,wk]);
  const myKm=currentPlayer?(state.kmLogs[`${wk}_${currentPlayer.id}`]||0):0;
  const myProof=currentPlayer?(state.kmProofs[`${wk}_${currentPlayer.id}`]||null):null;

  function handleKmProofFile(e){
    const input=e.target;
    const file=input.files[0];if(!file){input.value="";return;}
    if(file.size>3*1024*1024){alert("Image trop lourde (max 3 Mo)");input.value="";return;}
    const r=new FileReader();
    r.onload=ev=>setKmProofFile(ev.target.result);
    r.onloadend=()=>{input.value="";};
    r.readAsDataURL(file);
  }

  function savePhysSessions(list){setPhysSessions(list);try{localStorage.setItem(`u14_phys_sessions_${teamId}`,JSON.stringify(list));}catch{}}
  function addPhysSession(d){savePhysSessions([...physSessions,{id:uid("ps"),...d}]);}
  function deletePhysSession(id){savePhysSessions(physSessions.filter(s=>s.id!==id));}

  const PhysForm=({onSave,onCancel})=>{
    const[f,setF]=useState({title:"",duration:"",description:"",fileData:null,fileName:null,fileType:null});
    const s=(k,v)=>setF(p=>({...p,[k]:v}));
    function handleFile(e){const file=e.target.files[0];if(!file)return;if(file.size>4*1024*1024){alert("Fichier trop lourd (max 4 Mo)");return;}const r=new FileReader();r.onload=ev=>s("fileData",ev.target.result);r.readAsDataURL(file);s("fileName",file.name);s("fileType",file.type);}
    return<div>
      <Field label="Titre"><Input value={f.title} onChange={e=>s("title",e.target.value)} placeholder="Ex: Gainage + sprints"/></Field>
      <Field label="Durée (min)"><Input type="number" value={f.duration} onChange={e=>s("duration",e.target.value)}/></Field>
      <Field label="Description"><TextArea value={f.description} onChange={e=>s("description",e.target.value)} placeholder="Détails des exercices..."/></Field>
      <Field label="Fichier PDF ou image (optionnel)">
        <div style={{border:"1.5px dashed #e0e0e5",borderRadius:9,padding:"10px 12px",background:"#fafafa",cursor:"pointer"}} onClick={()=>document.getElementById("phys-file-input").click()}>
          <input id="phys-file-input" type="file" accept=".pdf,image/*" style={{display:"none"}} onChange={handleFile}/>
          {f.fileName?<div style={{display:"flex",alignItems:"center",gap:7}}>
            {f.fileType?.includes("pdf")?<FileText size={16} color="#8e8e99"/>:<ImageIcon size={16} color="#8e8e99"/>}
            <span style={{fontSize:12,fontWeight:600,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.fileName}</span>
            <button onClick={e=>{e.stopPropagation();s("fileData",null);s("fileName",null);s("fileType",null);}} style={{background:"#fee2e2",border:"none",borderRadius:5,width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626"}}><X size={9}/></button>
          </div>:<p style={{margin:0,fontSize:12,color:"#a0a0ab",textAlign:"center"}}>Clique pour ajouter un PDF ou une image · max 4 Mo</p>}
        </div>
      </Field>
      <div style={{display:"flex",gap:9,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!f.title.trim()} onClick={()=>onSave(f)}>Enregistrer</Btn></div>
    </div>;
  };

  return<div>
    <SectionTitle title="Programme physique" subtitle={`Semaine ${wk}`}/>
    {role==="coach"&&<Card style={{marginBottom:12}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Objectif de la semaine</p>
      <div style={{display:"flex",gap:9}}><Input type="number" placeholder="km" value={newTarget} onChange={e=>setNewTarget(e.target.value)} style={{flex:1,fontSize:15,fontWeight:700}}/><Btn variant="primary" disabled={!newTarget} onClick={()=>{actions.setWeeklyGoal(wk,parseFloat(newTarget));setNewTarget("");}}>Définir</Btn></div>
      {goal&&<p style={{fontSize:11.5,color:"#00A9E8",margin:"7px 0 0",fontWeight:600}}>Objectif actuel : {goal.targetKm} km</p>}
    </Card>}
    {role==="player"&&currentPlayer&&<Card style={{marginBottom:12}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Ma progression</p>
      {goal?<><div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:7}}><span style={{fontSize:27,fontWeight:900,color:"#172B40"}}>{myKm} km</span><span style={{color:"#a0a0ab",fontSize:13.5}}>/ {goal.targetKm} km</span></div>
        <ProgressBar value={myKm} max={goal.targetKm} height={7}/>
        <div style={{display:"flex",gap:9,marginTop:11}}><Input type="number" placeholder="Ajouter km" value={kmInput} onChange={e=>setKmInput(e.target.value)} style={{flex:1}}/><Btn variant="primary" disabled={!kmInput} onClick={()=>{actions.addKm(wk,currentPlayer.id,parseFloat(kmInput),kmProofFile!==null?kmProofFile:undefined);setKmInput("");setKmProofFile(null);}}>Encoder</Btn></div>
        <div style={{marginTop:9}}>
          {(kmProofFile||myProof)?<div style={{position:"relative",display:"inline-block"}}>
            <img src={kmProofFile||myProof} alt="Justificatif" style={{width:74,height:74,borderRadius:10,objectFit:"cover",cursor:"pointer"}} onClick={()=>setLightbox({fileData:kmProofFile||myProof,title:"Justificatif km",fileName:"justificatif.jpg"})}/>
            <button onClick={()=>setKmProofFile("")} title="Retirer" style={{position:"absolute",top:-6,right:-6,background:"#dc2626",border:"2px solid #fff",borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",cursor:"pointer"}}><X size={10}/></button>
          </div>:<label style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:9,border:"1.5px dashed #e0e0e5",background:"#fafafa",cursor:"pointer",fontSize:11.5,fontWeight:600,color:"#6b6b7a"}}>
            <input type="file" accept="image/*" onChange={handleKmProofFile} style={{display:"none"}}/>
            <ImageIcon size={13}/> Ajouter une capture (Strava...)
          </label>}
          <p style={{fontSize:10.5,color:"#a0a0ab",margin:"6px 0 0"}}>Optionnel — pour justifier tes km auprès du coach.</p>
        </div>
      </>:<p style={{color:"#a0a0ab",fontSize:13}}>Aucun objectif défini.</p>}
    </Card>}

    {/* Séances physiques */}
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"16px 0 10px"}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:0}}>Séances physiques</p>
      {role==="coach"&&<Btn size="sm" variant="primary" onClick={()=>setShowPhysForm(true)}><Plus size={12}/> Ajouter</Btn>}
    </div>
    {physSessions.length===0?<Card style={{marginBottom:14}}><p style={{color:"#a0a0ab",fontSize:13,textAlign:"center",margin:"8px 0"}}>{role==="coach"?"Ajoute ta première séance physique.":"Aucune séance physique partagée."}</p></Card>:
      <div className="grid-3" style={{marginBottom:14}}>
        {physSessions.map(s=>{
          const isImg=s.fileData&&!s.fileType?.includes("pdf");
          return<Card key={s.id} onClick={()=>setViewingPhys(s)} style={isImg?{padding:0}:undefined}>
            {isImg&&<div style={{position:"relative"}}>
              <img src={s.fileData} alt="" style={{width:"100%",height:112,objectFit:"cover",display:"block"}}/>
              <button onClick={e=>{e.stopPropagation();setLightbox(s);}} title="Voir en plein écran" style={{position:"absolute",top:8,right:8,background:"rgba(10,10,11,0.55)",border:"none",borderRadius:7,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff"}}><Maximize2 size={12}/></button>
            </div>}
            <div style={isImg?{padding:"14px 16px"}:undefined}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{background:"rgba(0,169,232,0.12)",color:"#10243A",fontSize:11,fontWeight:700,padding:"2px 7px",borderRadius:5}}>Physique</span>
                {s.duration&&<span style={{fontSize:11,color:"#a0a0ab"}}>{s.duration} min</span>}
              </div>
              <p style={{fontSize:13.5,fontWeight:700,margin:"0 0 4px",color:"#172B40"}}>{s.title}</p>
              {s.fileData&&<p style={{fontSize:11,color:"#00A9E8",margin:0,display:"flex",alignItems:"center",gap:4}}>{s.fileType?.includes("pdf")?<FileText size={11}/>:<ImageIcon size={11}/>}{s.fileName}</p>}
              {!s.fileData&&s.description&&<p style={{fontSize:11.5,color:"#a0a0ab",margin:0,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{s.description}</p>}
            </div>
          </Card>;
        })}
      </div>
    }

    <Card>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 11px"}}>Classement km</p>
      {rows.length===0?<p style={{color:"#a0a0ab",fontSize:13}}>Aucun km encodé.</p>:
        <div style={{display:"flex",flexDirection:"column",gap:8}}>{rows.map((r,i)=><div key={r.player.id} style={{display:"flex",alignItems:"center",gap:11}}>
          <span style={{width:18,fontSize:11.5,fontWeight:700,color:i<3?"#00A9E8":"#c0c0cc",textAlign:"center"}}>{i+1}</span>
          <Avatar player={r.player} size={29}/>
          <div style={{flex:1,minWidth:0}}>
            <p style={{margin:"0 0 3px",fontSize:13,fontWeight:600,color:"#172B40"}}>{r.player.firstName} {r.player.lastName}</p>
            {goal&&<ProgressBar value={r.km} max={goal.targetKm} height={4} color={i===0?"#00A9E8":"#e8e8ec"}/>}
          </div>
          {r.proof&&<button onClick={()=>setLightbox({fileData:r.proof,title:`Justificatif · ${r.player.firstName}`,fileName:"justificatif.jpg"})} title="Voir le justificatif" style={{background:"#f7f7f9",border:"none",borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#6b6b7a",flexShrink:0}}><ImageIcon size={12}/></button>}
          <span style={{fontSize:13,fontWeight:700,color:i===0?"#00A9E8":"#6b6b7a",minWidth:42,textAlign:"right"}}>{r.km} km</span>
        </div>)}</div>
      }
    </Card>

    {/* Modal viewing séance physique */}
    {viewingPhys&&<Modal title={viewingPhys.title} onClose={()=>setViewingPhys(null)} width={480}>
      {viewingPhys.duration&&<p style={{fontSize:12,color:"#a0a0ab",margin:"0 0 10px",display:"flex",alignItems:"center",gap:5}}><Clock size={12}/> {viewingPhys.duration} min</p>}
      {viewingPhys.description&&<div style={{marginBottom:12}}><p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 4px"}}>Description</p><p style={{fontSize:13,margin:0,whiteSpace:"pre-wrap",lineHeight:1.6}}>{viewingPhys.description}</p></div>}
      {viewingPhys.fileData&&<div style={{marginBottom:12}}>
        <p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 7px"}}>Fichier joint</p>
        {viewingPhys.fileType?.includes("pdf")
          ? <a href={viewingPhys.fileData} download={viewingPhys.fileName} style={{display:"flex",alignItems:"center",gap:9,padding:"10px 13px",background:"#f7f7f9",borderRadius:9,textDecoration:"none",color:"#172B40"}}>
              <FileText size={20} color="#8e8e99"/>
              <div style={{flex:1,minWidth:0}}><p style={{margin:0,fontSize:13,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{viewingPhys.fileName}</p><p style={{margin:0,fontSize:11,color:"#a0a0ab"}}>Cliquer pour télécharger</p></div>
            </a>
          : <div style={{position:"relative",cursor:"pointer"}} onClick={()=>setLightbox(viewingPhys)}>
              <img src={viewingPhys.fileData} alt={viewingPhys.fileName} style={{width:"100%",borderRadius:9,border:"1px solid #ebebed",maxHeight:260,objectFit:"contain",background:"#f7f7f9",display:"block"}}/>
              <div style={{position:"absolute",top:8,right:8,background:"rgba(10,10,11,0.55)",borderRadius:7,width:28,height:28,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}><Maximize2 size={13}/></div>
            </div>
        }
      </div>}
      {role==="coach"&&<Btn variant="danger" style={{width:"100%"}} onClick={()=>{deletePhysSession(viewingPhys.id);setViewingPhys(null);}}><Trash2 size={13}/> Supprimer</Btn>}
    </Modal>}

    {lightbox&&<ImageLightbox src={lightbox.fileData} alt={lightbox.title} fileName={lightbox.fileName} onClose={()=>setLightbox(null)}/>}
    {showPhysForm&&<Modal title="Nouvelle séance physique" onClose={()=>setShowPhysForm(false)}>
      <PhysForm onCancel={()=>setShowPhysForm(false)} onSave={d=>{addPhysSession(d);setShowPhysForm(false);}}/>
    </Modal>}
  </div>;
}

/* COLLECTIVE */
function CollectivePage({state,actions,role}){
  const[targetInput,setTargetInput]=useState("");
  const wk=weekKey(0);
  const total=useMemo(()=>Object.entries(state.kmLogs).filter(([k])=>k.startsWith(wk+"_")).reduce((s,[,v])=>s+v,0),[state.kmLogs,wk]);
  const pct=Math.min(100,state.collectiveGoal.targetKm>0?Math.round((total/state.collectiveGoal.targetKm)*100):0);
  const rows=useMemo(()=>state.players.map(p=>({player:p,km:state.kmLogs[`${wk}_${p.id}`]||0})).sort((a,b)=>b.km-a.km),[state.players,state.kmLogs,wk]);
  return<div>
    <SectionTitle title="Objectif collectif" subtitle="Tous ensemble"/>
    <div style={{background:"#19334C",borderRadius:14,padding:"22px",marginBottom:12,color:"#fff",textAlign:"center"}}>
      <p style={{fontSize:10,fontWeight:700,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:0.6,margin:"0 0 7px"}}>Total semaine</p>
      <div style={{display:"flex",alignItems:"baseline",gap:9,justifyContent:"center",margin:"0 0 14px"}}>
        <span style={{fontSize:50,fontWeight:900,color:"#fff",lineHeight:1}}>{Math.round(total)}</span>
        <span style={{color:"rgba(255,255,255,0.4)",fontSize:20}}>/ {state.collectiveGoal.targetKm} km</span>
      </div>
      <div style={{background:"rgba(255,255,255,0.1)",borderRadius:999,height:7,overflow:"hidden",marginBottom:7}}>
        <div style={{width:`${pct}%`,height:"100%",background:"#4ade80",borderRadius:999,transition:"width 0.5s ease"}}/>
      </div>
      <p style={{color:"rgba(255,255,255,0.4)",fontSize:12.5,margin:0}}>{pct}% de l'objectif</p>
    </div>
    {role==="coach"&&<Card style={{marginBottom:12}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Modifier l'objectif</p>
      <div style={{display:"flex",gap:9}}><Input type="number" placeholder="250" value={targetInput} onChange={e=>setTargetInput(e.target.value)} style={{flex:1}}/><Btn variant="primary" disabled={!targetInput} onClick={()=>{actions.setCollectiveTarget(parseFloat(targetInput));setTargetInput("");}}>Mettre à jour</Btn></div>
    </Card>}
    <Card>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 11px"}}>Contribution par joueur</p>
      {rows.map((r,i)=><div key={r.player.id} style={{display:"flex",alignItems:"center",gap:11,marginBottom:9}}>
        <span style={{width:18,fontSize:11,fontWeight:700,color:i===0?"#e02020":"#c0c0cc",textAlign:"center"}}>{i+1}</span>
        <Avatar player={r.player} size={28}/>
        <div style={{flex:1,minWidth:0}}>
          <p style={{margin:"0 0 3px",fontSize:13,fontWeight:600,color:"#172B40"}}>{r.player.firstName} {r.player.lastName}</p>
          <ProgressBar value={r.km} max={state.collectiveGoal.targetKm} height={4} color={i===0?"#e02020":"#e8e8ec"}/>
        </div>
        <span style={{fontSize:13,fontWeight:700,color:i===0?"#e02020":"#6b6b7a",minWidth:42,textAlign:"right"}}>{r.km} km</span>
      </div>)}
    </Card>
  </div>;
}

/* ROSTER */
function PlayerForm({initial,onSave,onCancel}){
  const[f,setF]=useState(initial||{firstName:"",lastName:"",number:"",position:POSITIONS[0],birthYear:2012,birthDate:"",bio:"",foot:"Droit",parentPhone:"",email:"",photo:"",pin:""});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  return<div>
    <PhotoPicker value={f.photo} onChange={v=>s("photo",v)}/>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
      <Field label="Prénom"><Input value={f.firstName} onChange={e=>s("firstName",e.target.value)}/></Field>
      <Field label="Nom"><Input value={f.lastName} onChange={e=>s("lastName",e.target.value)}/></Field>
      <Field label="Numéro"><Input type="number" value={f.number} onChange={e=>s("number",Number(e.target.value))}/></Field>
      <Field label="Poste"><Select value={f.position} onChange={e=>s("position",e.target.value)}>{POSITIONS.map(p=><option key={p}>{p}</option>)}</Select></Field>
      <Field label="Date de naissance"><Input type="date" value={f.birthDate||""} onChange={e=>s("birthDate",e.target.value)}/></Field>
      <Field label="Pied fort"><Select value={f.foot} onChange={e=>s("foot",e.target.value)}><option>Droit</option><option>Gauche</option><option>Les deux</option></Select></Field>
    </div>
    <Field label="Téléphone parents"><Input value={f.parentPhone} onChange={e=>s("parentPhone",e.target.value)}/></Field>
    <Field label="Email"><Input type="email" value={f.email} onChange={e=>s("email",e.target.value)}/></Field>
    <Field label="Bio / Présentation"><TextArea value={f.bio||""} onChange={e=>s("bio",e.target.value)} placeholder="Quelques mots sur la joueuse..." rows={3}/></Field>
    <Field label="PIN joueur (4 chiffres)">
      <Input type="password" inputMode="numeric" maxLength={4} value={f.pin} onChange={e=>s("pin",e.target.value.replace(/\D/g,"").slice(0,4))} placeholder="0000" style={{letterSpacing:6,fontSize:18,textAlign:"center"}}/>
      <p style={{fontSize:10.5,color:"#a0a0ab",margin:"4px 0 0"}}>Le joueur utilisera ce code pour se connecter. Défaut : 0000</p>
    </Field>
    <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!f.firstName.trim()||!f.lastName.trim()} onClick={()=>onSave(f)}>Enregistrer</Btn></div>
  </div>;
}

function StaffModal({teamId,isOwner,authUser,coachPin,onClose}){
  const[coaches,setCoaches]=useState(null);
  const[viewCoach,setViewCoach]=useState(null);
  const[error,setError]=useState("");
  const[confirmId,setConfirmId]=useState(null);
  const[roleTarget,setRoleTarget]=useState(null);
  const[roleLevel,setRoleLevel]=useState("T2");
  const[enteredPin,setEnteredPin]=useState("");
  const[roleError,setRoleError]=useState("");
  const[busy,setBusy]=useState(false);
  useEffect(()=>{
    let alive=true;
    setCoaches(null);setError("");
    fetchTeamCoaches(teamId).then(list=>{if(alive)setCoaches(list);})
      .catch(e=>{if(alive){setError(e?.message||"Impossible de charger le staff.");setCoaches([]);}});
    return()=>{alive=false;};
  },[teamId]);
  async function remove(userId){
    setBusy(true);setError("");
    const{error:e}=await removeCoach(teamId,userId);
    setBusy(false);
    if(e){setError(e.message||"Impossible de retirer ce membre.");return;}
    setCoaches(list=>list.filter(c=>c.userId!==userId));setConfirmId(null);
  }
  async function saveRole(){
    setRoleError("");
    if(!enteredPin||enteredPin!==(coachPin||"1234")){setRoleError("Code PIN incorrect.");return;}
    setBusy(true);
    const{error:e}=await updateCoachRole(teamId,roleTarget.userId,roleLevel);
    setBusy(false);
    if(e){setRoleError(e.message||"Modification impossible.");return;}
    const labels={T1:"Entraîneur principal (T1)",T2:"Entraîneur adjoint (T2)",T3:"Troisième entraîneur (T3)"};
    setCoaches(list=>list.map(c=>c.userId===roleTarget.userId?{...c,label:labels[roleLevel]}:c));
    setRoleTarget(null);setEnteredPin("");
  }
  return <Modal title="Staff de l'équipe" onClose={onClose} width={480}>
    <div style={{width:"100%",display:"flex",flexDirection:"column",gap:10,color:"#19334C"}}>
      <div style={{fontSize:12,color:"#688096",lineHeight:1.45}}>Entraîneurs et responsabilités de l'équipe.</div>
      {error&&<div role="alert" style={{width:"100%",boxSizing:"border-box",fontSize:12,color:"#B42318",background:"#FFF1F0",padding:11,borderRadius:10,overflowWrap:"anywhere"}}>{error}</div>}
      {coaches===null?<div style={{padding:18,textAlign:"center",fontSize:13,color:"#52677B"}}>Chargement des entraîneurs…</div>:
       coaches.length===0?<div style={{padding:18,textAlign:"center",border:"1px dashed #D9E2EA",borderRadius:12}}>
         <Shield size={22} color="#8291A1" style={{marginBottom:8}}/>
         <div style={{fontSize:13,fontWeight:700,color:"#19334C"}}>Aucun entraîneur trouvé</div>
         <div style={{fontSize:11,color:"#688096",marginTop:4}}>Vérifie les membres associés à cette équipe.</div>
       </div>:
       <div style={{width:"100%",display:"flex",flexDirection:"column",gap:0}}>
        {coaches.map(c=><div key={c.userId} style={{width:"100%",boxSizing:"border-box",display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",alignItems:"center",columnGap:10,padding:"12px 2px",borderBottom:"1px solid #E8EEF2",color:"#19334C"}}>
          <button type="button" onClick={()=>setViewCoach(c)} style={{display:"flex",alignItems:"center",gap:10,minWidth:0,width:"100%",textAlign:"left",border:0,padding:0,background:"transparent",cursor:"pointer",fontFamily:"inherit"}}>
            <div style={{width:36,height:36,borderRadius:18,background:"#EEF5F9",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Shield size={16} color="#19334C"/></div>
            <div style={{minWidth:0,display:"block",color:"#19334C"}}>
              <div style={{fontSize:13,fontWeight:800,lineHeight:1.35,color:"#19334C",overflowWrap:"anywhere"}}>{c.name||c.email||"Entraîneur"}</div>
              <div style={{fontSize:11,fontWeight:700,lineHeight:1.4,color:"#0876A7",marginTop:2}}>{c.label||"Membre du staff"}</div>
              {c.email&&c.name&&<div style={{fontSize:10,lineHeight:1.35,color:"#8291A1",overflowWrap:"anywhere"}}>{c.email}</div>}
            </div>
          </button>
          <div style={{display:"flex",flexDirection:"row",alignItems:"center",justifyContent:"flex-end",flexWrap:"wrap",gap:5,minWidth:0}}>
            <Btn size="sm" variant="ghost" onClick={()=>{setRoleTarget(c);setRoleLevel(c.label?.includes("(T3)")?"T3":c.label?.includes("(T1)")?"T1":"T2");setEnteredPin("");setRoleError("");}}>{c.userId===authUser?.id?"Mon rôle":"Rôle"}</Btn>
            {isOwner&&c.userId!==authUser?.id&&c.role!=="owner"&&(confirmId===c.userId?<Btn size="sm" variant="danger" disabled={busy} onClick={()=>remove(c.userId)}>Confirmer</Btn>:<Btn size="sm" variant="ghost" onClick={()=>setConfirmId(c.userId)}>Retirer</Btn>)}
            {c.userId===authUser?.id&&<span style={{fontSize:10,color:"#8291A1",fontWeight:700}}>Toi</span>}
          </div>
        </div>)}
       </div>}
      {viewCoach&&<Modal title="Profil du staff" onClose={()=>setViewCoach(null)} width={520}>
        <div style={{display:"flex",alignItems:"center",gap:13,marginBottom:15}}>
          <div style={{width:64,height:64,borderRadius:32,background:"#EEF5F9",display:"flex",alignItems:"center",justifyContent:"center"}}><Shield size={27} color="#19334C"/></div>
          <div style={{minWidth:0}}><div style={{fontSize:18,fontWeight:800,color:"#19334C"}}>{viewCoach.name||"Entraîneur"}</div><div style={{fontSize:12,fontWeight:700,color:"#0876A7",marginTop:3}}>{viewCoach.label||"Membre du staff"}</div></div>
        </div>
        <div style={{display:"grid",gap:9}}>
          <div style={{padding:12,borderRadius:10,background:"#F5F8FA"}}><div style={{fontSize:10,color:"#8291A1",fontWeight:700}}>EMAIL</div><div style={{fontSize:13,color:"#19334C",marginTop:3,overflowWrap:"anywhere"}}>{viewCoach.email||"Non renseigné"}</div></div>
          <div style={{padding:12,borderRadius:10,background:"#F5F8FA"}}><div style={{fontSize:10,color:"#8291A1",fontWeight:700}}>RÔLE DANS L'ÉQUIPE</div><div style={{fontSize:13,color:"#19334C",marginTop:3}}>{viewCoach.label||"Membre du staff"}</div></div>
        </div>
      </Modal>}
      {roleTarget&&<div style={{marginTop:5,padding:13,background:"#F3F7FA",border:"1px solid #E4EBF0",borderRadius:12}}>
        <div style={{fontSize:13,fontWeight:800,color:"#19334C",marginBottom:10}}>Modifier le rôle de {roleTarget.name||"cet entraîneur"}</div>
        <Field label="Nouveau rôle"><Select value={roleLevel} onChange={e=>setRoleLevel(e.target.value)}><option value="T1">T1 — Entraîneur principal</option><option value="T2">T2 — Entraîneur adjoint</option><option value="T3">T3 — Troisième entraîneur</option></Select></Field>
        <Field label="PIN entraîneur"><Input type="password" inputMode="numeric" value={enteredPin} onChange={e=>setEnteredPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} placeholder="Code à 4 chiffres"/></Field>
        {roleError&&<div role="alert" style={{fontSize:11,color:"#B42318",marginBottom:8}}>{roleError}</div>}
        <div style={{display:"flex",gap:7}}><Btn size="sm" disabled={busy||enteredPin.length!==4} onClick={saveRole}>{busy?"Enregistrement…":"Valider"}</Btn><Btn size="sm" variant="ghost" onClick={()=>setRoleTarget(null)}>Annuler</Btn></div>
      </div>}
    </div>
  </Modal>;
}

function playerStats(p,state){
  const played=state.matches.filter(m=>m.scoreUs!=null&&m.date<=isoToday());
  const ids=new Set(played.map(m=>m.id));
  const ev=state.matchEvents.filter(e=>ids.has(e.matchId));
  const own=ev.filter(e=>e.playerId===p.id);
  const goal=e=>e.type==="goal"||e.type==="penalty";
  const past=state.trainings.filter(t=>t.date<=isoToday()).map(t=>state.attendanceConfirm[`${t.id}_${p.id}`]).filter(Boolean);
  return{matches:played.filter(m=>(state.lineups[m.id]||[]).includes(p.id)).length,
    goals:own.filter(goal).length,
    assists:own.filter(e=>e.type==="assist").length+ev.filter(e=>goal(e)&&e.assistPlayerId===p.id).length,
    yellows:own.filter(e=>e.type==="yellow").length,reds:own.filter(e=>e.type==="red").length,
    rate:past.length?Math.round(past.filter(v=>v==="present").length/past.length*100):null};
}
function PhotoPicker({value,onChange}){
  const[img,setImg]=useState(null);const[c,setC]=useState({z:1,x:50,y:50});
  const ref=React.useRef(null);
  useEffect(()=>{if(!img||!ref.current)return;const side=Math.min(img.width,img.height)/c.z;
    ref.current.getContext("2d").drawImage(img,(img.width-side)*c.x/100,(img.height-side)*c.y/100,side,side,0,0,400,400);},[img,c]);
  function pick(e){
    const file=e.target.files[0];e.target.value="";if(!file)return;
    const url=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{setC({z:1,x:50,y:50});setImg(im);URL.revokeObjectURL(url);};
    im.onerror=()=>alert("Image illisible, essaie un JPG ou un PNG.");
    im.src=url;
  }
  return<div className="photo-pick">
    {img?<>
      <canvas ref={ref} width={400} height={400}/>
      {[["z","Zoom",1,4,0.05],["x","Gauche / droite",0,100,1],["y","Haut / bas",0,100,1]].map(([k,l,min,max,step])=>
        <label key={k}>{l}<input type="range" min={min} max={max} step={step} value={c[k]} onChange={e=>setC({...c,[k]:Number(e.target.value)})}/></label>)}
      <div style={{display:"flex",gap:8}}><Btn size="sm" variant="ghost" onClick={()=>setImg(null)}>Annuler</Btn><Btn size="sm" variant="accent" onClick={()=>{onChange(ref.current.toDataURL("image/jpeg",0.8));setImg(null);}}>Valider le cadrage</Btn></div>
    </>:<>
      {value&&<img src={value} alt=""/>}
      <label className="pick">{value?"Changer la photo":"Ajouter une photo"}<input type="file" accept="image/*" onChange={pick} hidden/></label>
    </>}
  </div>;
}
function PlayerSelfProfile({player,actions}){
  const[form,setForm]=useState({photo:player?.photo||"",position:player?.position||"",number:player?.number??"",phone:player?.parentPhone||"",foot:player?.foot||"Droit",birthDate:player?.birthDate||"",bio:player?.bio||""});
  const[msg,setMsg]=useState("");
  useEffect(()=>{if(player)setForm({photo:player.photo||"",position:player.position||"",number:player.number??"",phone:player.parentPhone||"",foot:player.foot||"Droit",birthDate:player.birthDate||"",bio:player.bio||""});},[player?.id]);
  if(!player)return <EmptyState icon={UserRound} title="Profil indisponible" body="Aucun profil joueur associé à cette session."/>;
  const update=(key,value)=>setForm(f=>({...f,[key]:value}));
  return <div><SectionTitle title="Mon profil" subtitle="Ta fiche personnelle au sein de l'équipe"/><Card>
    <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:18,flexWrap:"wrap"}}><Avatar player={{...player,...form}} size={82}/><div><h2 style={{margin:"0 0 4px",fontSize:21,color:"#071F35"}}>{player.firstName} {player.lastName}</h2><p style={{margin:0,color:"#688096",fontSize:13}}>Ton espace personnel · #{player.number||"—"} · {player.position||"Poste à définir"}</p></div></div>
    <PhotoPicker value={form.photo} onChange={v=>update("photo",v)}/>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,marginTop:16}}>
      <Field label="Poste"><Select value={form.position} onChange={e=>update("position",e.target.value)}>{POSITIONS.map(p=><option key={p}>{p}</option>)}</Select></Field>
      <Field label="Numéro de maillot"><Input type="number" value={form.number} onChange={e=>update("number",e.target.value)}/></Field>
      <Field label="Pied fort"><Select value={form.foot} onChange={e=>update("foot",e.target.value)}><option>Droit</option><option>Gauche</option><option>Les deux</option></Select></Field>
      <Field label="Téléphone"><Input value={form.phone} onChange={e=>update("phone",e.target.value)}/></Field>
      <Field label="Date de naissance"><Input type="date" value={form.birthDate} onChange={e=>update("birthDate",e.target.value)}/></Field>
    </div>
    <Field label="Bio / Présentation"><TextArea value={form.bio} onChange={e=>update("bio",e.target.value)} placeholder="Quelques mots pour te présenter..." rows={3}/></Field>
    <Btn variant="primary" onClick={async()=>{setMsg("Enregistrement...");const result=await actions.updatePlayer({...player,...form,number:form.number===""?null:Number(form.number),parentPhone:form.phone});setMsg(result?.error?"Échec : "+result.error.message:"Profil mis à jour.");}}>Enregistrer mon profil</Btn>
    <p role="status" style={{fontSize:12,color:"#0876A7",marginTop:8}}>{msg}</p>
  </Card></div>;
}


function CoachProfile({authUser,name,state}){
  const[f,setF]=useState({photo:"",role:"",phone:"",bio:"",position:"",preferredNumber:""});
  const[msg,setMsg]=useState("");const[ready,setReady]=useState(false);
  useEffect(()=>{if(!authUser)return;supabase.from("coach_profiles").select("data").eq("user_id",authUser.id).maybeSingle().then(({data,error})=>{
    if(error)setMsg("Impossible de charger le profil.");else{if(data)setF(x=>({...x,...data.data}));setReady(true);}});},[authUser]);
  async function save(){const{error}=await supabase.from("coach_profiles").upsert({user_id:authUser.id,data:f});setMsg(error?"Échec de l'enregistrement.":"Profil enregistré.");}
  const played=state.matches.filter(m=>m.scoreUs!=null&&m.date<=isoToday()),w=played.filter(m=>m.scoreUs>m.scoreThem).length,d=played.filter(m=>m.scoreUs===m.scoreThem).length;
  const pct=played.length?Math.round(w/played.length*100):0;
  return<div>
    <SectionTitle title="Mon profil" subtitle="Ton identité et ton parcours dans le football"/>
    <div className="att-grid">
      <Card><div style={{display:"flex",alignItems:"center",gap:13,marginBottom:15}}><Avatar player={{firstName:name||"Coach",photo:f.photo}} size={68}/><div><b style={{color:"#071F35",fontSize:17}}>{name||"Coach"}</b><p style={{margin:0,fontSize:12,color:"#688096"}}>{f.role||"Staff technique"}</p></div></div>
        <CircleGauge pct={pct} size={120} stroke={11} color="#00A6E2"><b style={{fontSize:24}}>{pct}%</b></CircleGauge>
        <div className="stat-grid" style={{marginTop:14}}>{[["Victoires",w],["Nuls",d],["Défaites",played.length-w-d]].map(([l,v])=><span key={l}><b>{v}</b>{l}</span>)}</div>
      </Card>
      <Card><PhotoPicker value={f.photo} onChange={v=>setF({...f,photo:v})}/>
        {[["role","Fonction dans l'équipe"],["phone","Téléphone"],["position","Poste préféré / spécialité"],["preferredNumber","Numéro préféré"]].map(([k,l])=><Field key={k} label={l}><Input value={f[k]||""} onChange={e=>setF({...f,[k]:e.target.value})}/></Field>)}
        <Field label="Mon parcours / À propos"><TextArea value={f.bio} onChange={e=>setF({...f,bio:e.target.value})}/></Field>
        <Btn disabled={!ready} onClick={save}>Enregistrer mon profil</Btn><p role="status" style={{fontSize:12}}>{msg}</p></Card>
    </div>
  </div>;
}

function RosterPage({state,actions,teamId,isOwner,authUser,coachPin,role="coach"}){
  const[q,setQ]=useState("");const[posFilter,setPosFilter]=useState("");const[showForm,setShowForm]=useState(false);const[editing,setEditing]=useState(null);const[viewing,setViewing]=useState(null);const[showStaff,setShowStaff]=useState(false);const[staff,setStaff]=useState([]);const[viewCoach,setViewCoach]=useState(null);
  useEffect(()=>{let alive=true;(async()=>{try{const list=await fetchTeamCoaches(teamId);const ids=list.map(c=>c.userId).filter(Boolean);let profiles=[];if(ids.length){const{data}=await supabase.from("coach_profiles").select("user_id,data").in("user_id",ids);profiles=data||[];}const merged=list.map(c=>({...c,profile:profiles.find(p=>p.user_id===c.userId)?.data||{}}));if(alive)setStaff(merged);}catch(e){console.warn("Chargement staff:",e.message);}})();return()=>{alive=false;};},[teamId]);
  const filtered=useMemo(()=>state.players.filter(p=>(!posFilter||posFilter==="staff"||p.position===posFilter)&&`${p.firstName} ${p.lastName} ${p.number} ${p.position}`.toLowerCase().includes(q.toLowerCase())),[state.players,q,posFilter]);
  return<div>
    <SectionTitle title="Effectif" subtitle={`${state.players.length} joueuses`} action={<div style={{display:"flex",gap:8}}>{role==="coach"&&<><Btn variant="ghost" onClick={()=>setShowStaff(true)}><Shield size={13}/> Staff</Btn><Btn variant="primary" onClick={()=>{setEditing(null);setShowForm(true);}}><Plus size={14}/> Ajouter</Btn></>}</div>}/>
    <div style={{position:"relative",marginBottom:11}}><Search size={13} color="#a0a0ab" style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)"}}/><Input placeholder="Rechercher..." value={q} onChange={e=>setQ(e.target.value)} style={{paddingLeft:32}}/></div>
    <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"}}>
      <button onClick={()=>setPosFilter("")} style={{padding:"6px 13px",borderRadius:999,border:`1.5px solid ${!posFilter?"#19334C":"#ebebed"}`,background:!posFilter?"#19334C":"#fff",color:!posFilter?"#fff":"#6b6b7a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Tous ({state.players.length})</button>
      <button onClick={()=>setPosFilter(posFilter==="staff"?"":"staff")} style={{padding:"6px 13px",borderRadius:999,border:`1.5px solid ${posFilter==="staff"?"#19334C":"#ebebed"}`,background:posFilter==="staff"?"#19334C":"#fff",color:posFilter==="staff"?"#fff":"#6b6b7a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Staff ({staff.length})</button>
      {POSITIONS.map(pos=>{
        const pc=positionColor(pos);const count=state.players.filter(p=>p.position===pos).length;const active=posFilter===pos;
        return<button key={pos} onClick={()=>setPosFilter(active?"":pos)} style={{display:"flex",alignItems:"center",gap:6,padding:"6px 13px",borderRadius:999,border:`1.5px solid ${active?pc.ring:"#ebebed"}`,background:active?pc.bg:"#fff",color:active?pc.text:"#6b6b7a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
          <span style={{width:7,height:7,borderRadius:"50%",background:pc.ring,flexShrink:0}}/>{pos} ({count})
        </button>;
      })}
    </div>
    {posFilter==="staff"?(
      staff.filter(c=>`${c.name||""} ${c.email||""} ${c.label||""}`.toLowerCase().includes(q.toLowerCase())).length===0?<EmptyState icon={Shield} title="Aucun membre du staff" body="Les entraîneurs de l'équipe apparaîtront ici."/>:
      <div className="cards">{staff.filter(c=>`${c.name||""} ${c.email||""} ${c.label||""}`.toLowerCase().includes(q.toLowerCase())).map(c=><button key={c.userId} className="tile player" onClick={()=>setViewCoach(c)} style={{textAlign:"left"}}>
        <div className="player-top" style={{display:"flex",alignItems:"center",justifyContent:"center",background:"#EEF5F9"}}>{c.profile?.photo?<img src={c.profile.photo} alt="" style={{width:82,height:82,borderRadius:50,objectFit:"cover",border:"3px solid white"}}/>:<div style={{width:76,height:76,borderRadius:40,display:"flex",alignItems:"center",justifyContent:"center",background:"#fff"}}><Shield size={34} color="#19334C"/></div>}</div>
        <div style={{padding:"12px 14px"}}><p style={{margin:0,fontSize:17,fontWeight:800,color:"#19334C"}}>{c.name||"Entraîneur"}</p><p style={{margin:"4px 0 0",fontSize:11,fontWeight:700,color:"#0876A7"}}>{c.label||"Membre du staff"}</p><p style={{margin:"7px 0 0",fontSize:11,color:"#8291A1"}}>Consulter le profil →</p></div>
      </button>)}</div>
    ):filtered.length===0?<EmptyState icon={Users} title="Aucun joueur" body="Ajoute tes joueurs."/>:
      <div className="cards">
        {filtered.map(p=><button key={p.id} className="tile player" onClick={()=>setViewing(p)}>
          <div className="player-top">
            <span className="player-num">{p.number}</span>
            <Avatar player={p} size={84}/>
          </div>
          <div style={{padding:"12px 14px"}}>
            <p style={{margin:0,fontSize:12,color:"#6b6b7a"}}>{p.firstName}</p>
            <p style={{margin:"0 0 8px",fontSize:17,fontWeight:800}}>{p.lastName}</p>
            <p style={{margin:"0 0 10px",fontSize:11,color:"#6b6b7a"}}>{[p.position,p.foot,p.birthYear].filter(Boolean).join(", ")}</p>
            {(()=>{const x=playerStats(p,state);return<div className="player-stats"><span><b>{x.matches}</b>Matchs</span><span><b>{x.goals}</b>Buts</span><span><b>{x.assists}</b>Passes D.</span><span><b>{x.rate==null?"—":x.rate+"%"}</b>Présence</span></div>;})()}
          </div>
        </button>)}
      </div>
    }
    {viewing&&<Modal title="" width={680} onClose={()=>setViewing(null)}>
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20,padding:"8px 0 16px",borderBottom:"1px solid #E8EEF2"}}>
        <Avatar player={viewing} size={88}/>
        <div style={{minWidth:0}}><p style={{fontSize:19,fontWeight:800,margin:"0 0 5px",color:"#172B40",letterSpacing:-0.3}}>{viewing.firstName} {viewing.lastName}</p>
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}><Badge tone="accent">#{viewing.number}</Badge><span style={{display:"inline-flex",alignItems:"center",fontSize:11,fontWeight:700,color:positionColor(viewing.position).text,background:positionColor(viewing.position).bg,padding:"3px 8px",borderRadius:6}}>{viewing.position}</span><Badge>{role==="player"?(viewing.birthYear?"Née en "+viewing.birthYear:"Date non renseignée"):(viewing.birthDate?new Date(viewing.birthDate+"T12:00:00").toLocaleDateString("fr-BE"):(viewing.birthYear?"Née en "+viewing.birthYear:"Date non renseignée"))}</Badge></div>
        </div>
      </div>
      {viewing.bio&&<div style={{padding:"13px 14px",borderRadius:13,background:"#F3F7FA",marginBottom:14}}><p style={{fontSize:10.5,fontWeight:800,color:"#688096",textTransform:"uppercase",letterSpacing:.5,margin:"0 0 6px"}}>À propos</p><p style={{fontSize:13,color:"#19334C",lineHeight:1.55,whiteSpace:"pre-wrap",margin:0}}>{viewing.bio}</p></div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:9,marginBottom:14}}>{[["Numéro",viewing.number?"#"+viewing.number:"—"],["Poste",viewing.position||"—"],["Naissance",role==="player"?(viewing.birthYear?"Année "+viewing.birthYear:"—"):(viewing.birthDate?new Date(viewing.birthDate+"T12:00:00").toLocaleDateString("fr-BE"):(viewing.birthYear?"Année "+viewing.birthYear:"—"))],["Pied fort",viewing.foot||"—"]].map(([label,value])=><div key={label} style={{padding:11,borderRadius:11,background:"#F7F9FB"}}><small style={{display:"block",fontSize:10,color:"#8291A1",fontWeight:700,marginBottom:3}}>{label}</small><b style={{fontSize:13,color:"#19334C"}}>{value}</b></div>)}</div>
      {(()=>{const x=playerStats(viewing,state);return <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,marginBottom:14}}>{[["Matchs",x.matches],["Buts",x.goals],["Passes D.",x.assists],["Présence",x.rate==null?"—":x.rate+"%"]].map(([label,value])=><div key={label} style={{background:"#F3F7FA",borderRadius:10,padding:"9px 5px",textAlign:"center"}}><div style={{fontSize:16,fontWeight:800,color:"#19334C"}}>{value}</div><div style={{fontSize:9,color:"#688096",fontWeight:700,marginTop:2}}>{label}</div></div>)}</div>;})()}
      {role==="coach"&&[[Phone,viewing.parentPhone,"Téléphone"],[Mail,viewing.email,"Email"]].map(([Icon,val,label])=>val&&<div key={label} style={{display:"flex",alignItems:"center",gap:9,padding:"9px 0",borderTop:"1px solid #f3f3f5"}}><Icon size={13} color="#a0a0ab"/><span style={{fontSize:13,color:"#3c3c43"}}>{label} : {val}</span></div>)}
      {role==="coach"&&<div style={{display:"flex",gap:7,marginTop:15}}>
        <Btn variant="ghost" style={{flex:1}} onClick={()=>{setViewing(null);setEditing(viewing);setShowForm(true);}}><Pencil size={12}/> Modifier</Btn>
        <Btn variant="danger" style={{flex:1}} onClick={()=>{actions.deletePlayer(viewing.id);setViewing(null);}}><Trash2 size={12}/> Supprimer</Btn>
      </div>}
    </Modal>}
    {role==="coach"&&showForm&&<Modal title={editing?"Modifier le joueur":"Nouveau joueur"} onClose={()=>setShowForm(false)} width={500}>
      <PlayerForm initial={editing} onCancel={()=>setShowForm(false)} onSave={d=>{editing?actions.updatePlayer({...editing,...d}):actions.addPlayer(d);setShowForm(false);}}/>
    </Modal>}
    {viewCoach&&<Modal title="Profil du staff" width={560} onClose={()=>setViewCoach(null)}>
      <div style={{display:"flex",alignItems:"center",gap:15,padding:"6px 0 16px",borderBottom:"1px solid #E8EEF2",marginBottom:15}}>
        {viewCoach.profile?.photo?<img src={viewCoach.profile.photo} alt="" style={{width:76,height:76,borderRadius:40,objectFit:"cover"}}/>:<div style={{width:76,height:76,borderRadius:40,background:"#EEF5F9",display:"flex",alignItems:"center",justifyContent:"center"}}><Shield size={32} color="#19334C"/></div>}
        <div style={{minWidth:0}}><div style={{fontSize:20,fontWeight:800,color:"#19334C"}}>{viewCoach.name||"Entraîneur"}</div><div style={{fontSize:12,fontWeight:700,color:"#0876A7",marginTop:4}}>{viewCoach.label||"Membre du staff"}</div>{viewCoach.profile?.role&&<div style={{fontSize:11,color:"#688096",marginTop:3}}>{viewCoach.profile.role}</div>}</div>
      </div>
      <div style={{display:"grid",gap:9}}>
        <div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>RÔLE</div><div style={{fontSize:13,color:"#19334C"}}>{viewCoach.label||"Membre du staff"}</div></div>
        <div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>EMAIL</div><div style={{fontSize:13,color:"#19334C",overflowWrap:"anywhere"}}>{role==="coach"?(viewCoach.email||"Non renseigné"):"Masqué"}</div></div>
        {viewCoach.profile?.position&&<div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>SPÉCIALITÉ</div><div style={{fontSize:13,color:"#19334C"}}>{viewCoach.profile.position}</div></div>}
        {viewCoach.profile?.preferredNumber&&<div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>NUMÉRO PRÉFÉRÉ</div><div style={{fontSize:13,color:"#19334C"}}>{viewCoach.profile.preferredNumber}</div></div>}
        {viewCoach.profile?.bio&&<div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>À PROPOS</div><div style={{fontSize:13,color:"#19334C",whiteSpace:"pre-wrap",lineHeight:1.5}}>{viewCoach.profile.bio}</div></div>}
        {role==="coach"&&viewCoach.profile?.phone&&<div style={{padding:13,borderRadius:11,background:"#F5F8FA"}}><div style={{fontSize:10,fontWeight:800,color:"#8291A1",marginBottom:4}}>TÉLÉPHONE</div><div style={{fontSize:13,color:"#19334C"}}>{viewCoach.profile.phone}</div></div>}
      </div>
    </Modal>}
    {showStaff&&<StaffModal teamId={teamId} isOwner={isOwner} authUser={authUser} coachPin={coachPin} onClose={()=>setShowStaff(false)}/>}
  </div>;
}

/* VACATIONS */
function VacationsPage({role,currentPlayer,state,actions}){
  const[showForm,setShowForm]=useState(false);const[sd,setSd]=useState(isoToday());const[ed,setEd]=useState(isoToday());
  const myVac=currentPlayer?state.vacations.filter(v=>v.playerId===currentPlayer.id):[];
  const weeks=useMemo(()=>{const today=isoToday();return[0,1,2,3].map(i=>{const s=addDays(today,i*7);const e=addDays(s,6);return{s,e,label:`${fmtDateShort(s)} – ${fmtDateShort(e)}`};});},[]);
  if(role==="player")return<div>
    <SectionTitle title="Mes vacances" subtitle="Tes périodes d'absence" action={<Btn variant="primary" onClick={()=>setShowForm(true)}><Plus size={14}/> Ajouter</Btn>}/>
    {myVac.length===0?<EmptyState icon={Plane} title="Aucune absence déclarée" body="Ajoute tes prochaines vacances."/>:
      <div className="grid-3">{myVac.sort((a,b)=>a.startDate.localeCompare(b.startDate)).map(v=><Card key={v.id}>
        <p style={{fontSize:13.5,fontWeight:700,margin:"0 0 2px",color:"#172B40"}}>{fmtDateShort(v.startDate)} → {fmtDateShort(v.endDate)}</p>
        <p style={{fontSize:11.5,color:"#a0a0ab",margin:"0 0 9px"}}>{Math.round((new Date(v.endDate)-new Date(v.startDate))/86400000)+1} jours</p>
        <button onClick={()=>actions.deleteVacation(v.id)} style={{background:"#fff0f0",border:"none",borderRadius:7,padding:"4px 9px",fontSize:11.5,color:"#dc2626",cursor:"pointer",fontFamily:"inherit",fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Trash2 size={10}/> Supprimer</button>
      </Card>)}</div>
    }
    {showForm&&<Modal title="Déclarer une absence" onClose={()=>setShowForm(false)}>
      <Field label="Début"><Input type="date" value={sd} onChange={e=>setSd(e.target.value)}/></Field>
      <Field label="Fin"><Input type="date" value={ed} onChange={e=>setEd(e.target.value)}/></Field>
      <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={()=>setShowForm(false)}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={ed<sd} onClick={()=>{actions.addVacation({playerId:currentPlayer.id,startDate:sd,endDate:ed});setShowForm(false);}}>Enregistrer</Btn></div>
    </Modal>}
  </div>;
  return<div>
    <SectionTitle title="Vacances" subtitle="Disponibilités de l'équipe"/>
    <div className="grid-2" style={{marginBottom:18}}>
      {weeks.map(wk=>{const abs=state.players.filter(p=>state.vacations.some(v=>v.playerId===p.id&&v.startDate<=wk.e&&v.endDate>=wk.s));return<Card key={wk.s}>
        <p style={{fontSize:13,fontWeight:700,margin:"0 0 7px",color:"#172B40"}}>{wk.label}</p>
        <div style={{display:"flex",gap:4,marginBottom:abs.length?7:0}}><Badge tone="present">{state.players.length-abs.length} dispo</Badge>{abs.length>0&&<Badge tone="absent">{abs.length} absent{abs.length>1?"s":""}</Badge>}</div>
        {abs.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:4}}>{abs.map(p=><span key={p.id} style={{fontSize:11,color:"#6b6b7a",background:"#f3f3f5",borderRadius:999,padding:"2px 7px"}}>{p.firstName} {p.lastName[0]}.</span>)}</div>}
      </Card>;})}
    </div>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Toutes les absences</p>
    {state.vacations.length===0?<EmptyState icon={Plane} title="Aucune absence" body="Les joueurs peuvent déclarer leurs vacances depuis leur espace."/>:
      <div className="grid-3">{state.vacations.sort((a,b)=>a.startDate.localeCompare(b.startDate)).map(v=>{const p=state.players.find(pl=>pl.id===v.playerId);return p?<Card key={v.id} style={{display:"flex",alignItems:"center",gap:9}}><Avatar player={p} size={32}/><div><p style={{margin:0,fontSize:13.5,fontWeight:700}}>{p.firstName} {p.lastName}</p><p style={{margin:0,fontSize:11,color:"#a0a0ab"}}>{fmtDateShort(v.startDate)} → {fmtDateShort(v.endDate)}</p></div></Card>:null;})}</div>
    }
  </div>;
}

/* ATTENDANCE */
function AttendancePage({role,currentPlayer,state,actions}){
  const sorted=useMemo(()=>[...state.trainings].filter(t=>t.date<=isoToday()).sort((a,b)=>b.date.localeCompare(a.date)),[state.trainings]);
  const[selPid,setSelPid]=useState(role==="player"?currentPlayer?.id:"");
  const target=role==="player"?currentPlayer:state.players.find(p=>p.id===selPid);
  const SC={present:{tone:"present",label:"Présent",icon:CheckCircle2},absent:{tone:"absent",label:"Absent",icon:XCircle},excused:{tone:"excused",label:"Excusé",icon:AlertCircle}};
  const stats=useMemo(()=>{if(!target)return null;let p=0,a=0,e=0;sorted.forEach(t=>{const v=state.attendanceConfirm[`${t.id}_${target.id}`];if(v==="present")p++;else if(v==="absent")a++;else if(v==="excused")e++;});return{p,a,e,rate:p+a+e>0?Math.round(p/(p+a+e)*100):0};},[target,sorted,state.attendanceConfirm]);
  return<div>
    <SectionTitle title="Présences" subtitle="Historique des entraînements"/>
    {role==="coach"&&<div style={{marginBottom:13,maxWidth:280}}><Field label="Joueur"><Select value={selPid} onChange={e=>setSelPid(e.target.value)}><option value="">Tous (vue tableau)</option>{state.players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</Select></Field></div>}
    {sorted.length===0?<EmptyState icon={ClipboardCheck} title="Aucun entraînement passé" body="L'historique apparaîtra ici."/>:
    <div className={target?"":"att-grid"}>
      {(target?[target]:state.players).map(p=>{
        const vals=sorted.map(t=>state.attendanceConfirm[`${t.id}_${p.id}`]);
        const n=vals.filter(Boolean).length,pr=vals.filter(v=>v==="present").length,rate=n?Math.round(pr/n*100):0;
        return<div key={p.id} className="tile att">
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <Avatar player={p} size={44}/>
            <div style={{flex:1}}><b>{p.firstName} {p.lastName}</b><small>{pr} présences sur {n}</small></div>
            <CircleGauge pct={rate} size={58} stroke={6} color="#00A9E8"><b style={{fontSize:12}}>{n?rate+"%":"—"}</b></CircleGauge>
          </div>
          <div className="dots">{sorted.slice(0,target?40:8).reverse().map(t=>{
            const v=state.attendanceConfirm[`${t.id}_${p.id}`];
            const label={present:"Présent",absent:"Absent",excused:"Excusé"}[v]||"Non renseigné";
            return<button key={t.id} disabled={role!=="coach"} className={v||""} aria-label={`${fmtDateShort(t.date)} : ${label}`} title={label}
              onClick={()=>{const o=[undefined,"present","absent","excused"];actions.setAttendanceStatus(t.id,p.id,o[(o.indexOf(v)+1)%o.length]);}}>
              <i>{v==="present"?"✓":v==="absent"?"✕":v==="excused"?"E":""}</i>{fmtDateShort(t.date)}</button>;})}
          </div>
        </div>;})}
    </div>}
  </div>;
}

/* SESSIONS */
function SessionForm({initial,onSave,onCancel}){
  const[f,setF]=useState(initial||{title:"",theme:THEMES_SEANCE[0],duration:45,nbPlayers:12,field:"Terrain A",material:"",description:"",notes:"",fileData:null,fileName:null,fileType:null});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  function handleFile(e){
    const file=e.target.files[0];
    if(!file)return;
    if(file.size>4*1024*1024){alert("Fichier trop lourd (max 4 Mo)");return;}
    const reader=new FileReader();
    reader.onload=ev=>s("fileData",ev.target.result);
    reader.readAsDataURL(file);
    s("fileName",file.name);
    s("fileType",file.type);
  }
  return<div>
    <Field label="Titre"><Input value={f.title} onChange={e=>s("title",e.target.value)} placeholder="Ex: Pressing haut 1-4-3-3"/></Field>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
      <Field label="Thème"><Select value={f.theme} onChange={e=>s("theme",e.target.value)}>{THEMES_SEANCE.map(t=><option key={t}>{t}</option>)}</Select></Field>
      <Field label="Terrain"><Input value={f.field} onChange={e=>s("field",e.target.value)}/></Field>
      <Field label="Durée (min)"><Input type="number" value={f.duration} onChange={e=>s("duration",Number(e.target.value))}/></Field>
      <Field label="Nb joueurs"><Input type="number" value={f.nbPlayers} onChange={e=>s("nbPlayers",Number(e.target.value))}/></Field>
    </div>
    <Field label="Matériel"><Input value={f.material} onChange={e=>s("material",e.target.value)} placeholder="Plots, chasubles..."/></Field>
    <Field label="Description"><TextArea value={f.description} onChange={e=>s("description",e.target.value)}/></Field>
    <Field label="Notes"><TextArea value={f.notes} onChange={e=>s("notes",e.target.value)}/></Field>
    <Field label="Fichier PDF ou image (optionnel)">
      <div style={{border:"1.5px dashed #e0e0e5",borderRadius:9,padding:"12px 14px",background:"#fafafa",cursor:"pointer"}} onClick={()=>document.getElementById("session-file-input").click()}>
        <input id="session-file-input" type="file" accept=".pdf,image/*" style={{display:"none"}} onChange={handleFile}/>
        {f.fileName?<div style={{display:"flex",alignItems:"center",gap:8}}>
          {f.fileType?.includes("pdf")?<FileText size={17} color="#8e8e99"/>:<ImageIcon size={17} color="#8e8e99"/>}
          <span style={{fontSize:12.5,fontWeight:600,color:"#172B40",flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.fileName}</span>
          <button onClick={e=>{e.stopPropagation();s("fileData",null);s("fileName",null);s("fileType",null);}} style={{background:"#fee2e2",border:"none",borderRadius:6,width:22,height:22,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626",flexShrink:0}}><X size={10}/></button>
        </div>:<div style={{textAlign:"center"}}>
          <p style={{margin:0,fontSize:12.5,color:"#a0a0ab",fontWeight:500}}>Clique pour ajouter un PDF ou une image</p>
          <p style={{margin:"2px 0 0",fontSize:11,color:"#c0c0cc"}}>PDF, PNG, JPG · max 4 Mo</p>
        </div>}
      </div>
    </Field>
    <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={onCancel}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!f.title.trim()} onClick={()=>onSave(f)}>Enregistrer</Btn></div>
  </div>;
}

function SessionsPage({state,actions}){
  const[q,setQ]=useState("");const[tf,setTf]=useState("");const[showForm,setShowForm]=useState(false);const[editing,setEditing]=useState(null);const[viewing,setViewing]=useState(null);
  const[lightbox,setLightbox]=useState(null);
  const filtered=useMemo(()=>state.sessions.filter(s=>(!q||`${s.title} ${s.description}`.toLowerCase().includes(q.toLowerCase()))&&(!tf||s.theme===tf)),[state.sessions,q,tf]);
  return<div>
    <SectionTitle title="Bibliothèque de séances" subtitle={`${state.sessions.length} séances`} action={<Btn variant="primary" onClick={()=>{setEditing(null);setShowForm(true);}}><Plus size={14}/> Nouvelle</Btn>}/>
    <div style={{display:"flex",gap:7,marginBottom:14,flexWrap:"wrap"}}>
      <div style={{position:"relative",flex:1,minWidth:170}}><Search size={13} color="#a0a0ab" style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)"}}/><Input placeholder="Rechercher..." value={q} onChange={e=>setQ(e.target.value)} style={{paddingLeft:31}}/></div>
      <Select value={tf} onChange={e=>setTf(e.target.value)} style={{maxWidth:155}}><option value="">Tous les thèmes</option>{THEMES_SEANCE.map(t=><option key={t}>{t}</option>)}</Select>
    </div>
    {filtered.length===0?<EmptyState icon={BookOpen} title="Aucune séance" body="Crée ta première séance."/>:
      <div className="grid-3">{filtered.map(s=>{
        const isImg=s.fileData&&!s.fileType?.includes("pdf");
        return<Card key={s.id} onClick={()=>setViewing(s)} style={isImg?{padding:0}:undefined}>
          {isImg&&<div style={{position:"relative"}}>
            <img src={s.fileData} alt="" style={{width:"100%",height:112,objectFit:"cover",display:"block"}}/>
            <button onClick={e=>{e.stopPropagation();setLightbox(s);}} title="Voir en plein écran" style={{position:"absolute",top:8,right:8,background:"rgba(10,10,11,0.55)",border:"none",borderRadius:7,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff"}}><Maximize2 size={12}/></button>
          </div>}
          <div style={isImg?{padding:"14px 16px"}:undefined}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}><Badge tone="accent">{s.theme}</Badge><span style={{fontSize:11,color:"#a0a0ab"}}>{s.duration} min</span></div>
            <p style={{fontSize:13.5,fontWeight:700,margin:"0 0 4px",color:"#172B40"}}>{s.title}</p>
            <p style={{fontSize:11.5,color:"#a0a0ab",margin:0,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{s.description||"Aucune description."}</p>
          </div>
        </Card>;
      })}</div>
    }
    {viewing&&<Modal title={viewing.title} onClose={()=>setViewing(null)} width={520}>
      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:13}}><Badge tone="accent">{viewing.theme}</Badge><Badge><Clock size={10}/> {viewing.duration} min</Badge><Badge><Users size={10}/> {viewing.nbPlayers}</Badge></div>
      {viewing.material&&<div style={{marginBottom:11}}><p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 3px"}}>Matériel</p><p style={{fontSize:13,margin:0}}>{viewing.material}</p></div>}
      {viewing.description&&<div style={{marginBottom:11}}><p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 3px"}}>Exercices</p><p style={{fontSize:13,margin:0,whiteSpace:"pre-wrap",lineHeight:1.6}}>{viewing.description}</p></div>}
      {viewing.notes&&<div style={{marginBottom:11}}><p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 3px"}}>Notes</p><p style={{fontSize:12.5,margin:0,color:"#6b6b7a",whiteSpace:"pre-wrap"}}>{viewing.notes}</p></div>}
      {viewing.fileData&&<div style={{marginBottom:13}}>
        <p style={{fontSize:10,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 8px"}}>Fichier joint</p>
        {viewing.fileType?.includes("pdf")
          ? <div style={{width:"100%",minWidth:0,boxSizing:"border-box"}}>
              <div style={{width:"100%",height:"min(62dvh,620px)",minHeight:260,maxHeight:620,overflow:"hidden",border:"1px solid #E1E8EE",borderRadius:10,background:"#F3F6F8"}}>
                <iframe title={viewing.fileName||"Aperçu PDF"} src={viewing.fileData+"#toolbar=1&navpanes=0&view=FitH"} style={{display:"block",width:"100%",height:"100%",border:0}}/>
              </div>
              <a href={viewing.fileData} download={viewing.fileName} style={{display:"inline-flex",alignItems:"center",gap:7,marginTop:8,fontSize:12,fontWeight:700,color:"#0876A7",textDecoration:"none"}}><Download size={14}/> Télécharger le PDF</a>
            </div>
          : <div style={{cursor:"pointer",position:"relative"}} onClick={()=>setLightbox(viewing)}>
              <img src={viewing.fileData} alt={viewing.fileName} style={{width:"100%",borderRadius:9,border:"1px solid #ebebed",maxHeight:280,objectFit:"contain",background:"#f7f7f9",display:"block"}}/>
              <div style={{position:"absolute",top:8,right:8,background:"rgba(10,10,11,0.55)",borderRadius:7,width:28,height:28,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}><Maximize2 size={13}/></div>
              <p style={{fontSize:11,color:"#a0a0ab",margin:"5px 0 0",textAlign:"center"}}>{viewing.fileName}</p>
            </div>
        }
      </div>}
      <div style={{display:"flex",gap:7}}>
        <Btn variant="ghost" style={{flex:1}} onClick={()=>{setViewing(null);setEditing(viewing);setShowForm(true);}}><Pencil size={12}/> Modifier</Btn>
        <Btn variant="danger" style={{flex:1}} onClick={()=>{actions.deleteSession(viewing.id);setViewing(null);}}><Trash2 size={12}/> Supprimer</Btn>
      </div>
    </Modal>}
    {showForm&&<Modal title={editing?"Modifier":"Nouvelle séance"} onClose={()=>setShowForm(false)} width={510}>
      <SessionForm initial={editing} onCancel={()=>setShowForm(false)} onSave={d=>{editing?actions.updateSession({...editing,...d}):actions.addSession(d);setShowForm(false);}}/>
    </Modal>}
    {lightbox&&<ImageLightbox src={lightbox.fileData} alt={lightbox.title} fileName={lightbox.fileName} onClose={()=>setLightbox(null)}/>}
  </div>;
}

/* CHALLENGES */
function ChallengesPage({role,currentPlayer,state,actions}){
  const[showForm,setShowForm]=useState(false);const[title,setTitle]=useState("");const[desc,setDesc]=useState("");
  const wk=weekKey(0);
  const weekCh=useMemo(()=>state.challenges.filter(c=>c.week===wk),[state.challenges,wk]);
  const pastCh=useMemo(()=>state.challenges.filter(c=>c.week!==wk),[state.challenges,wk]);
  const isDone=(cid,pid)=>state.challengeCompletions.some(c=>c.challengeId===cid&&c.playerId===pid);
  const countDone=(cid)=>state.challengeCompletions.filter(c=>c.challengeId===cid).length;
  return<div>
    <SectionTitle title="Défis hebdomadaires" subtitle="Cette semaine" action={role==="coach"&&<Btn variant="primary" onClick={()=>setShowForm(true)}><Plus size={14}/> Nouveau défi</Btn>}/>
    {weekCh.length===0?<EmptyState icon={Flame} title="Aucun défi cette semaine" body={role==="coach"?"Propose un défi pour motiver le groupe.":"Aucun défi publié."}/>:
      <div className="grid-3" style={{marginBottom:18}}>
        {weekCh.map(c=>{const mine=currentPlayer&&isDone(c.id,currentPlayer.id);const count=countDone(c.id);return<Card key={c.id}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:7}}>
            <div style={{width:30,height:30,borderRadius:8,background:"#fefce8",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Flame size={14} color="#ca8a04"/></div>
            <p style={{fontSize:13.5,fontWeight:700,margin:0,color:"#172B40"}}>{c.title}</p>
          </div>
          {c.description&&<p style={{fontSize:11.5,color:"#6b6b7a",margin:"0 0 9px",lineHeight:1.5}}>{c.description}</p>}
          {role==="player"?<button onClick={()=>actions.toggleChallengeCompletion(c.id,currentPlayer.id)} style={{width:"100%",padding:"7px",borderRadius:8,border:`1.5px solid ${mine?"#16a34a":"#ebebed"}`,background:mine?"#f0fdf4":"transparent",color:mine?"#16a34a":"#6b6b7a",fontWeight:700,fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:5,fontFamily:"inherit"}}>
            <Check size={12}/> {mine?"Terminé":"Marquer comme terminé"}
          </button>:<div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <Badge tone="present"><Trophy size={10}/> {count}/{state.players.length}</Badge>
            <button onClick={()=>actions.deleteChallenge(c.id)} style={{background:"#fff0f0",border:"none",borderRadius:7,width:25,height:25,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#dc2626"}}><Trash2 size={11}/></button>
          </div>}
        </Card>;})}
      </div>
    }
    {role==="coach"&&weekCh.length>0&&<><p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Suivi joueurs</p>
      <div className="grid-3" style={{marginBottom:18}}>{state.players.map(p=>{const done=weekCh.filter(c=>isDone(c.id,p.id)).length;return<Card key={p.id} style={{display:"flex",alignItems:"center",gap:9}}>
        <Avatar player={p} size={30}/>
        <div style={{flex:1}}><p style={{margin:0,fontSize:13,fontWeight:700}}>{p.firstName} {p.lastName}</p><p style={{margin:"1px 0 0",fontSize:10.5,color:"#a0a0ab"}}>{done}/{weekCh.length} défis</p></div>
        {done===weekCh.length&&weekCh.length>0&&<Trophy size={13} color="#ca8a04"/>}
      </Card>;})}</div>
    </>}
    {pastCh.length>0&&<><p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 9px"}}>Défis passés</p>
      <div className="grid-3">{pastCh.slice(0,6).map(c=><Card key={c.id} style={{opacity:0.6}}><p style={{fontSize:13.5,fontWeight:700,margin:"0 0 2px"}}>{c.title}</p><p style={{fontSize:11,color:"#a0a0ab",margin:0}}>{countDone(c.id)} joueurs ont terminé</p></Card>)}</div>
    </>}
    {showForm&&<Modal title="Nouveau défi" onClose={()=>setShowForm(false)}>
      <Field label="Titre"><Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex: 100 jongles"/></Field>
      <Field label="Description"><TextArea value={desc} onChange={e=>setDesc(e.target.value)}/></Field>
      <div style={{display:"flex",gap:10,marginTop:6}}><Btn variant="ghost" style={{flex:1}} onClick={()=>setShowForm(false)}>Annuler</Btn><Btn variant="primary" style={{flex:1}} disabled={!title.trim()} onClick={()=>{actions.addChallenge({title,description:desc,week:wk});setShowForm(false);setTitle("");setDesc("");}}>Publier</Btn></div>
    </Modal>}
  </div>;
}

/* GLOBAL STYLES + APP ROOT */
function PlayerAccessCard({team,teamId,isOwner,onTeamUpdate}){
  const[copied,setCopied]=useState(false);
  const[loading,setLoading]=useState(false);
  function copy(){
    if(navigator.clipboard)navigator.clipboard.writeText(team.playerAccessCode);
    setCopied(true);setTimeout(()=>setCopied(false),1500);
  }
  async function regenerate(){
    setLoading(true);
    const res=await regeneratePlayerAccessCode(teamId);
    setLoading(false);
    if(res.code)onTeamUpdate({...team,playerAccessCode:res.code});
  }
  return<Card style={{marginBottom:14}}>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><CircleDot size={13}/> Accès joueurs / joueuses</p>
    <p style={{fontSize:12.5,color:"#6b6b7a",margin:"0 0 14px",lineHeight:1.5}}>Ce code ne change jamais (sauf si tu le régénères). Donne-le à tes joueuses : depuis l'écran de connexion, elles cliquent sur "Se connecter en tant que joueur", entrent ce code, puis leur prénom et leur PIN personnel — à chaque fois, sur n'importe quel appareil.</p>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <div style={{flex:1,background:"#f7f7f9",borderRadius:10,padding:"11px 14px",fontSize:19,fontWeight:800,letterSpacing:4,textAlign:"center",color:"#172B40"}}>{team.playerAccessCode||"—"}</div>
      <Btn variant="ghost" onClick={copy}>{copied?"Copié !":"Copier"}</Btn>
    </div>
    {isOwner&&<Btn variant="ghost" size="sm" style={{marginTop:10}} onClick={regenerate} disabled={loading}>{loading?"...":"Régénérer le code (invalide l'ancien)"}</Btn>}
  </Card>;
}

function InviteCard({teamId,isOwner}){
  const[invite,setInvite]=useState(null);
  const[loading,setLoading]=useState(false);
  const[copied,setCopied]=useState(false);
  const[loaded,setLoaded]=useState(false);
  useEffect(()=>{
    let alive=true;
    if(!teamId){setLoaded(true);return;}
    getActiveInviteCode(teamId).then(inv=>{if(alive){setInvite(inv);setLoaded(true);}});
    return()=>{alive=false;};
  },[teamId]);
  async function generate(){
    setLoading(true);
    const res=await createInviteCode(teamId);
    setLoading(false);
    if(res.code)setInvite({code:res.code,expiresAt:res.expiresAt});
  }
  function copy(){
    if(navigator.clipboard)navigator.clipboard.writeText(invite.code);
    setCopied(true);setTimeout(()=>setCopied(false),1500);
  }
  if(!isOwner)return null;
  return<Card style={{marginBottom:14}}>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Users2 size={13}/> Inviter un adjoint (T2)</p>
    <p style={{fontSize:12.5,color:"#6b6b7a",margin:"0 0 14px",lineHeight:1.5}}>Ce code est réservé au staff de ton équipe (entraîneur adjoint, T2...). La personne qui le saisit rejoint cette équipe précise, sans payer un nouvel abonnement. Tu restes le seul à gérer la facturation, et tu peux retirer son accès à tout moment ci-dessous.</p>
    {!loaded?null:invite?<>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <div style={{flex:1,background:"#f7f7f9",borderRadius:10,padding:"11px 14px",fontSize:19,fontWeight:800,letterSpacing:4,textAlign:"center",color:"#172B40"}}>{invite.code}</div>
        <Btn variant="ghost" onClick={copy}>{copied?"Copié !":"Copier"}</Btn>
      </div>
      <Btn variant="ghost" size="sm" style={{marginTop:10}} onClick={generate} disabled={loading}>{loading?"...":"Générer un nouveau code"}</Btn>
    </>:<Btn variant="primary" onClick={generate} disabled={loading}>{loading?"...":"Générer un code"}</Btn>}
  </Card>;
}

function CoachesCard({teamId,isOwner,authUser}){
  const[coaches,setCoaches]=useState([]);
  const[loaded,setLoaded]=useState(false);
  const[confirmId,setConfirmId]=useState(null);
  useEffect(()=>{
    let alive=true;
    if(!teamId){setLoaded(true);return;}
    fetchTeamCoaches(teamId).then(l=>{if(alive){setCoaches(l);setLoaded(true);}});
    return()=>{alive=false;};
  },[teamId]);
  async function remove(userId){
    await removeCoach(teamId,userId);
    setCoaches(l=>l.filter(c=>c.userId!==userId));
    setConfirmId(null);
  }
  if(!isOwner||!loaded||coaches.length<2)return null; // rien à gérer s'il n'y a que le T1
  return<Card style={{marginBottom:14}}>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Users2 size={13}/> Staff de l'équipe</p>
    <div style={{display:"flex",flexDirection:"column",gap:2}}>
      {coaches.map(c=>(
        <div key={c.userId} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"9px 0",borderBottom:"1px solid #f3f3f5"}}>
          <div style={{minWidth:0}}>
            <p style={{margin:0,fontSize:13,fontWeight:700,color:"#172B40"}}>{c.name||c.label}</p>
            {c.name&&<p style={{margin:0,fontSize:11,color:"#00A9E8",fontWeight:700}}>{c.label}</p>}
            <p style={{margin:0,fontSize:11.5,color:"#a0a0ab",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.email||"—"}</p>
          </div>
          {c.role!=="owner"&&c.userId!==authUser?.id&&(confirmId===c.userId
            ? <div style={{display:"flex",gap:6,flexShrink:0}}><Btn size="sm" variant="danger" onClick={()=>remove(c.userId)}>Confirmer</Btn><Btn size="sm" variant="ghost" onClick={()=>setConfirmId(null)}>Annuler</Btn></div>
            : <Btn size="sm" variant="ghost" onClick={()=>setConfirmId(c.userId)}>Retirer l'accès</Btn>
          )}
        </div>
      ))}
    </div>
  </Card>;
}

function CoachRolesSettingsCard({teamId,isOwner,authUser,coachPin}){
  const[coaches,setCoaches]=useState(null);
  const[editing,setEditing]=useState(null);
  const[level,setLevel]=useState("T2");
  const[pin,setPin]=useState("");
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  useEffect(()=>{
    let alive=true;
    fetchTeamCoaches(teamId).then(list=>{if(alive)setCoaches(list);}).catch(e=>{if(alive){setCoaches([]);setMessage(e?.message||"Impossible de charger le staff.");}});
    return()=>{alive=false;};
  },[teamId]);
  async function save(){
    setMessage("");
    if(pin.length!==4||pin!==(coachPin||"1234")){setMessage("Code PIN incorrect.");return;}
    setBusy(true);
    const result=await updateCoachRole(teamId,editing.userId,level);
    setBusy(false);
    if(result.error){setMessage(result.error.message||"Le rôle n'a pas pu être enregistré.");return;}
    const labels={T1:"Entraîneur principal (T1)",T2:"Entraîneur adjoint (T2)",T3:"Troisième entraîneur (T3)"};
    setCoaches(list=>list.map(c=>c.userId===editing.userId?{...c,label:labels[level]}:c));
    setEditing(null);setPin("");setMessage("Rôle enregistré.");
  }
  return <Card style={{marginBottom:14}}>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:.5,margin:"0 0 7px",display:"flex",alignItems:"center",gap:6}}><Users2 size={13}/> Rôles du staff</p>
    <p style={{fontSize:12,color:"#6b6b7a",lineHeight:1.5,margin:"0 0 12px"}}>Définis la fonction de chaque entraîneur. Le rôle T1, T2 ou T3 décrit sa fonction et ne change pas les droits de propriétaire du compte.</p>
    {message&&<p role="status" style={{fontSize:11.5,color:message==="Rôle enregistré."?"#18794E":"#B42318",margin:"0 0 10px",overflowWrap:"anywhere"}}>{message}</p>}
    {coaches===null?<p style={{fontSize:12,color:"#8291A1"}}>Chargement du staff…</p>:coaches.length===0?<p style={{fontSize:12,color:"#8291A1"}}>Aucun membre du staff trouvé.</p>:
      coaches.map(c=><div key={c.userId} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"10px 0",borderBottom:"1px solid #EEF1F4"}}>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13,fontWeight:700,color:"#19334C"}}>{c.name||c.email||"Entraîneur"}</div>
          <div style={{fontSize:11,color:"#0876A7",fontWeight:700,marginTop:2}}>{c.label||"Membre du staff"}</div>
        </div>
        <Btn size="sm" variant="ghost" onClick={()=>{setEditing(c);setLevel(c.label?.includes("(T3)")?"T3":c.label?.includes("(T1)")?"T1":"T2");setPin("");setMessage("");}}>{c.userId===authUser?.id?"Modifier mon rôle":"Modifier le rôle"}</Btn>
      </div>)}
    {editing&&<div style={{marginTop:13,padding:12,borderRadius:12,background:"#F3F7FA"}}>
      <div style={{fontSize:13,fontWeight:800,color:"#19334C",marginBottom:8}}>Rôle de {editing.name||editing.email||"l'entraîneur"}</div>
      <Field label="Fonction"><Select value={level} onChange={e=>setLevel(e.target.value)}><option value="T1">T1 — Entraîneur principal</option><option value="T2">T2 — Entraîneur adjoint</option><option value="T3">T3 — Troisième entraîneur</option></Select></Field>
      <Field label="PIN de l'équipe"><Input type="password" inputMode="numeric" value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} placeholder="4 chiffres"/></Field>
      <div style={{display:"flex",gap:7}}><Btn size="sm" disabled={busy||pin.length!==4} onClick={save}>{busy?"Enregistrement…":"Confirmer"}</Btn><Btn size="sm" variant="ghost" onClick={()=>{setEditing(null);setPin("");}}>Annuler</Btn></div>
    </div>}
  </Card>;
}

function DeleteTeamCard({team,teamId,onDeleted}){
  const[confirming,setConfirming]=useState(false);
  const[confirmText,setConfirmText]=useState("");
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const expected=(team?.name||"").trim();
  async function doDelete(){
    setLoading(true);setError("");
    const res=await deleteTeamCascade(teamId);
    setLoading(false);
    if(res.error){setError(res.error);return;}
    onDeleted();
  }
  return<Card style={{marginBottom:14,border:"1.5px solid #fecaca"}}>
    <p style={{fontSize:10.5,color:"#dc2626",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><AlertCircle size={13}/> Zone de danger</p>
    {!confirming?<>
      <p style={{fontSize:12.5,color:"#6b6b7a",margin:"0 0 14px",lineHeight:1.5}}>Supprime définitivement cette équipe : joueuses, matchs, entraînements, statistiques, annonces, séances, défis... Tout sera perdu, sans possibilité de retour. Le staff (T2, délégué·e) perdra aussi son accès.</p>
      <Btn variant="danger" onClick={()=>{setConfirming(true);setConfirmText("");setError("");}}><Trash2 size={13}/> Supprimer cette équipe</Btn>
    </>:<>
      <p style={{fontSize:12.5,color:"#dc2626",margin:"0 0 10px",fontWeight:600,lineHeight:1.5}}>Action irréversible. Pour confirmer, tape le nom exact de l'équipe :</p>
      <p style={{fontSize:13,fontWeight:800,color:"#172B40",margin:"0 0 10px",background:"#f7f7f9",borderRadius:8,padding:"7px 11px",display:"inline-block"}}>{expected}</p>
      <Input value={confirmText} onChange={e=>setConfirmText(e.target.value)} placeholder={expected} style={{marginBottom:10}}/>
      {error&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{error}</p>}
      <div style={{display:"flex",gap:10}}>
        <Btn variant="ghost" style={{flex:1}} onClick={()=>{setConfirming(false);setConfirmText("");setError("");}}>Annuler</Btn>
        <Btn variant="danger" style={{flex:1}} disabled={confirmText.trim()!==expected||loading} onClick={doDelete}>{loading?"Suppression...":"Supprimer définitivement"}</Btn>
      </div>
    </>}
  </Card>;
}

function PushNotificationSettings({teamId,session,player,accessCode}){
  const[pushState,setPushState]=useState("idle");
  const[pushMessage,setPushMessage]=useState("");
  useEffect(()=>{
    if(!("serviceWorker" in navigator))return;
    navigator.serviceWorker.getRegistration("/").then(reg=>reg?.pushManager.getSubscription()).then(sub=>{if(sub)setPushState("enabled");}).catch(()=>{});
  },[]);
  async function enablePush(){
    try{
      setPushState("working");setPushMessage("");
      const vapidKey=import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if(!vapidKey)throw new Error("La clé publique push n'est pas configurée.");
      if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))throw new Error("Ce navigateur ne prend pas en charge les notifications push.");
      if(!teamId||!session)throw new Error("Connecte-toi à ton équipe avant d'activer les notifications.");
      if(session.role==="player"&&!player?.pin)throw new Error("Le profil joueuse n'est pas chargé. Reconnecte-toi puis réessaie.");
      const permission=await Notification.requestPermission();
      if(permission!=="granted")throw new Error("Autorisation refusée dans les réglages du navigateur.");
      const registration=await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(vapidKey)});
      const{error}=await supabase.functions.invoke("my11-push",{body:{action:"subscribe",team_id:teamId,role:session.role,player_id:player?.id||null,player_pin:player?.pin||null,access_code:accessCode||null,subscription:subscription.toJSON()}});
      if(error)throw error;
      setPushState("enabled");setPushMessage("Notifications activées sur cet appareil.");
    }catch(error){setPushState("error");setPushMessage(error?.message||"Impossible d'activer les notifications.");}
  }
  async function disablePush(){
    try{
      setPushState("working");setPushMessage("");
      const registration=await navigator.serviceWorker.getRegistration("/");
      const subscription=await registration?.pushManager.getSubscription();
      if(subscription){
        const{error}=await supabase.functions.invoke("my11-push",{body:{action:"unsubscribe",team_id:teamId,role:session.role,player_id:player?.id||null,player_pin:player?.pin||null,access_code:accessCode||null,endpoint:subscription.endpoint}});
        if(error)throw error;
        await subscription.unsubscribe();
      }
      setPushState("idle");setPushMessage("Notifications désactivées sur cet appareil.");
    }catch(error){setPushState("error");setPushMessage(error?.message||"Impossible de désactiver les notifications.");}
  }
  return <Card style={{marginBottom:14}}>
    <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:.5,margin:"0 0 8px",display:"flex",alignItems:"center",gap:6}}><Bell size={13}/> Notifications push</p>
    <p style={{fontSize:12.5,color:"#6b6b7a",lineHeight:1.5,margin:"0 0 12px"}}>Reçois les alertes de My Eleven même lorsque l'application est fermée. L'autorisation est propre à cet appareil.</p>
    <Btn variant={pushState==="enabled"?"ghost":"primary"} onClick={pushState==="enabled"?disablePush:enablePush} disabled={pushState==="working"}>{pushState==="working"?"Patiente…":pushState==="enabled"?"Désactiver sur cet appareil":"Activer les notifications"}</Btn>
    {pushMessage&&<p style={{fontSize:11.5,color:pushState==="error"?"#B42318":"#18794E",margin:"9px 0 0",lineHeight:1.4}}>{pushMessage}</p>}
  </Card>;
}

function PlayerSettingsPage({teamId,session,player,accessCode}){
  return <div><SectionTitle title="Paramètres" subtitle="Préférences de ton espace"/><PushNotificationSettings teamId={teamId} session={session} player={player} accessCode={accessCode}/></div>;
}

function SettingsPage({team,teamId,isOwner,authUser,memberName:initialMemberName,onTeamUpdate,onMemberNameUpdate,onSignOut,onTeamDeleted,session,currentPlayer,accessCode}){
  const[name,setName]=useState(team?.name||"Mon équipe");
  const[category,setCategory]=useState(team?.category||"U14");
  const[season,setSeason]=useState(team?.seasonLabel||defaultSeasonLabel());
  const[coachPin,setCoachPin]=useState(team?.coachPin||"1234");
  const[myName,setMyName]=useState(initialMemberName||"");
  const[saved,setSaved]=useState(false);
  const[myNameSaved,setMyNameSaved]=useState(false);
  const[newPwd,setNewPwd]=useState("");
  const[pwdMsg,setPwdMsg]=useState("");
  const[portalLoading,setPortalLoading]=useState(false);
  const[portalError,setPortalError]=useState("");

  function save(){
    const updated={...team,name:name.trim()||"Mon équipe",category:category.trim()||"U14",seasonLabel:season.trim()||defaultSeasonLabel(),coachPin:coachPin||"1234"};
    onTeamUpdate(updated);setSaved(true);setTimeout(()=>setSaved(false),2000);
  }
  function saveMyName(){
    onMemberNameUpdate(myName.trim());setMyNameSaved(true);setTimeout(()=>setMyNameSaved(false),2000);
  }
  async function changePassword(){
    if(newPwd.length<6){setPwdMsg("Minimum 6 caractères.");return;}
    const{error}=await supabase.auth.updateUser({password:newPwd});
    if(error){setPwdMsg("Erreur : "+error.message);}else{setPwdMsg("Mot de passe mis à jour !");setNewPwd("");}
    setTimeout(()=>setPwdMsg(""),3000);
  }
  async function openPortal(){
    setPortalLoading(true);setPortalError("");
    try{
      const res=await fetch("/api/create-portal-session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teamId})});
      const data=await res.json();
      if(data.url)window.location.href=data.url;
      else setPortalError(data.error||"Une erreur est survenue.");
    }catch(e){setPortalError("Impossible de contacter le service de paiement.");}
    setPortalLoading(false);
  }
  const active=isSubscriptionActive(team);
  const trialing=team?.subscriptionStatus==="trialing";
  const daysLeft=trialDaysLeft(team);

  return<div>
    <SectionTitle title="Paramètres" subtitle="Gestion de ton espace"/>

    <Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Shield size={13}/> Ton profil</p>
      <Field label="Ton prénom et nom"><Input value={myName} onChange={e=>setMyName(e.target.value)} placeholder="Ex: Enzo Martin"/></Field>
      <Btn variant="primary" onClick={saveMyName}>{myNameSaved?"Sauvegardé !":"Enregistrer"}</Btn>
    </Card>

    <PushNotificationSettings teamId={teamId} session={session} player={currentPlayer} accessCode={accessCode}/>

    {isOwner?<Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><CreditCard size={13}/> Abonnement</p>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12,marginBottom:14}}>
        <div>
          <p style={{margin:"0 0 3px",fontSize:14,fontWeight:800,color:"#172B40"}}>
            {trialing&&active?`Essai gratuit — ${daysLeft} jour${daysLeft!==1?"s":""} restant${daysLeft!==1?"s":""}`:active?"Abonnement actif":"Abonnement inactif"}
          </p>
          <p style={{margin:0,fontSize:12,color:"#a0a0ab"}}>15€ / mois · sans engagement</p>
        </div>
        <Badge tone={active?"present":"absent"}>{active?"Actif":"Inactif"}</Badge>
      </div>
      {portalError&&<p style={{fontSize:12,color:"#dc2626",fontWeight:600,margin:"0 0 10px"}}>{portalError}</p>}
      {team?.stripeCustomerId
        ? <Btn variant="ghost" onClick={openPortal} disabled={portalLoading}>{portalLoading?"Redirection...":"Gérer mon abonnement"}</Btn>
        : <p style={{fontSize:12,color:"#a0a0ab",margin:0}}>Aucun moyen de paiement enregistré pour l'instant.</p>
      }
    </Card>:<Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 10px",display:"flex",alignItems:"center",gap:6}}><CreditCard size={13}/> Abonnement</p>
      <p style={{fontSize:12.5,color:"#6b6b7a",margin:0,lineHeight:1.5}}>Géré par le coach principal du compte. {active?"L'abonnement de cette équipe est actif.":"L'abonnement de cette équipe est actuellement inactif."}</p>
    </Card>}

    <PlayerAccessCard team={team} teamId={teamId} isOwner={isOwner} onTeamUpdate={onTeamUpdate}/>
    <InviteCard teamId={teamId} isOwner={isOwner}/>
    <CoachRolesSettingsCard teamId={teamId} isOwner={isOwner} authUser={authUser} coachPin={team?.coachPin}/>

    <Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Building2 size={13}/> Identité de l'équipe</p>
      <Field label="Nom de l'équipe"><Input value={name} onChange={e=>setName(e.target.value)} placeholder="FC Jeunesse"/></Field>
      <Field label="Catégorie"><Input value={category} onChange={e=>setCategory(e.target.value)} placeholder="U14"/></Field>
      <Field label="Saison"><Input value={season} onChange={e=>setSeason(e.target.value)} placeholder="2025-2026"/></Field>
      <Btn variant="primary" onClick={save}>{saved?"Sauvegardé !":"Enregistrer"}</Btn>
    </Card>

    <Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Key size={13}/> PIN Coach</p>
      <Field label="Code PIN (4 chiffres)">
        <Input type="password" inputMode="numeric" maxLength={4} value={coachPin} onChange={e=>setCoachPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} style={{textAlign:"center",letterSpacing:8,fontSize:22,maxWidth:160}}/>
        <p style={{fontSize:11,color:"#a0a0ab",margin:"5px 0 0"}}>Utilisé à chaque connexion coach</p>
      </Field>
      <Btn variant="primary" onClick={save}>{saved?"Sauvegardé !":"Mettre à jour"}</Btn>
    </Card>

    <Card style={{marginBottom:14}}>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px",display:"flex",alignItems:"center",gap:6}}><Shield size={13}/> Compte gérant</p>
      <p style={{fontSize:12,color:"#6b6b7a",margin:"0 0 12px"}}>Email : <strong>{authUser?.email}</strong></p>
      <Field label="Nouveau mot de passe">
        <PasswordInput value={newPwd} onChange={e=>setNewPwd(e.target.value)} placeholder="Minimum 6 caractères"/>
      </Field>
      {pwdMsg&&<p style={{fontSize:12,color:pwdMsg.includes("jour")?"#16a34a":"#dc2626",fontWeight:600,margin:"0 0 8px"}}>{pwdMsg}</p>}
      <Btn variant="ghost" onClick={changePassword} disabled={!newPwd}>Changer le mot de passe</Btn>
    </Card>

    <Card>
      <p style={{fontSize:10.5,color:"#a0a0ab",fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 10px",display:"flex",alignItems:"center",gap:6}}><LogOut size={13}/> Déconnexion</p>
      <p style={{fontSize:12.5,color:"#6b6b7a",margin:"0 0 12px"}}>Déconnecte-toi complètement de ton espace gérant.</p>
      <Btn variant="danger" onClick={onSignOut} style={{width:"100%"}}>Se déconnecter</Btn>
    </Card>

    {isOwner&&<DeleteTeamCard team={team} teamId={teamId} onDeleted={onTeamDeleted}/>}
  </div>;
}

const GlobalStyles=()=>(
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    .tile{background:#fff;border:0;border-radius:22px;overflow:hidden;box-shadow:0 2px 10px rgba(13,13,13,.06);font-family:inherit;color:#19334C;text-align:left;padding:0}
    .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:10px}
    .menu{display:flex;flex-direction:column;gap:6px;padding:16px;cursor:pointer}
    .menu:first-child{background:#10243A;color:#fff}
    .menu small{opacity:.7}
    .player{cursor:pointer}
    .player-top{background:#10243A;display:flex;justify-content:center;padding:18px;position:relative}
    .player-num{position:absolute;left:12px;top:6px;color:#fff;font-size:30px;font-weight:900}
    .player-stats{display:flex;justify-content:space-between;gap:6px;font-size:10px}
    .player-stats b{display:block;font-size:12px}
    .run{background:#19334C;color:#fff;border-radius:22px;padding:20px;margin:12px 0 16px}

    .bento{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(150px,auto);gap:12px}
    .bento .b{display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;gap:10px;padding:18px;cursor:pointer}
    .bento .w2{grid-column:span 2}.bento .h2{grid-row:span 2}
    .bento .dark{background:#19334C;color:#fff}.bento .blue{background:#10243A;color:#fff}
    .bento small{font-size:11px;opacity:.65;display:block}
    .b-label{font-size:12px;font-weight:600;text-transform:capitalize}
    .b-title{font-size:21px;font-weight:800;letter-spacing:-.4px;display:block}
    .b-big{font-size:40px;font-weight:800;letter-spacing:-1.5px}
    .b-row{display:flex;justify-content:space-between;gap:8px;font-size:14px}
    .b-bar{display:flex;height:8px;border-radius:9px;overflow:hidden;background:rgba(128,128,128,.2)}
    .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;justify-items:center}
    .cal i{font-style:normal;font-size:11px;width:100%;max-width:34px;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center}
    @media(max-width:800px){.bento{grid-template-columns:repeat(2,minmax(0,1fr))}}

    .att-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
    .att{padding:16px}.att small{display:block;font-size:11px;color:#6b6b7a}
    .dots{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
    .dots button{background:none;border:0;padding:0;width:40px;font:600 9px inherit;color:#6b6b7a;cursor:pointer}
    .dots button:disabled{cursor:default}
    .dots i{display:flex;width:32px;height:32px;margin:0 auto 3px;border-radius:50%;background:#eee;align-items:center;justify-content:center;font-style:normal;font-size:13px;font-weight:800}
    .dots .present i{background:#00A9E8;color:#fff}.dots .absent i{background:#19334C;color:#fff}.dots .excused i{background:#B8DCEB}
    .photo-pick{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 14px;font-size:13px;font-weight:700;color:#10243A;cursor:pointer}
    .photo-pick img{width:56px;height:56px;border-radius:50%;object-fit:cover}
    .stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
    .stat-grid span{background:#f4f4f6;border-radius:14px;padding:10px;font-size:11px}.stat-grid b{display:block;font-size:22px}

    .poster{display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px;cursor:pointer;width:100%;text-align:center}
    .poster.next{background:#10243A;color:#fff}.poster small{font-size:12px;opacity:.7}
    .vs{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;width:100%}
    .vs span{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;font-weight:700}
    .vs>b{font-size:38px;letter-spacing:-1px}
    .week-nav{display:flex;justify-content:space-between;margin-bottom:8px}
    .week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:16px}
    .week button{border:0;background:#fff;border-radius:16px;padding:9px 0;font:600 11px inherit;color:#19334C;cursor:pointer}
    .week b{display:block;font-size:18px}.week i{display:block;width:6px;height:6px;border-radius:50%;background:#00A9E8;margin:4px auto 0}
    .week .on{background:#10243A;color:#fff}
    /* Sur mobile, le menu hamburger remplace la barre inférieure.
       La cloche reste indépendante et tient compte de la zone sûre iOS. */
    .tabbar{display:none!important}
    @media(max-width:768px){
      .tabbar{display:none!important}
      .main-content{padding-bottom:40px!important}
      .notification-dock{right:16px!important;top:calc(env(safe-area-inset-top,0px) + 8px)!important;bottom:auto!important}\n      body:has(.modal-overlay) .notification-dock{display:none!important}
    }

    .app-shell,.main-panel,.main-content{background:#EEF2F7!important}
    .main-content h2{margin:0!important}
    .main-content div:has(>div>h2){background:#10243A;border-radius:22px;padding:20px;align-items:center!important}
    .main-content div:has(>div>h2) h2,.main-content div:has(>div>h2) p{color:#fff!important}
    .main-content div:has(>div>h2) button{background:#fff!important;color:#10243A!important}
    .match-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
    @media(max-width:700px){.match-grid{grid-template-columns:1fr}}
    @media(max-width:760px){.main-content section:has(>aside.card){grid-template-columns:1fr!important}.main-content section:has(>aside.card)>aside{width:100%}}
    .match{width:100%;cursor:pointer;padding:14px;display:flex;flex-direction:column;gap:14px}
    .match-body{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:start}
    .mt{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:#55555f;text-align:center}
    .mt i{width:58px;height:58px;border-radius:50%;background:#fff;box-shadow:0 3px 12px rgba(28,34,168,.14);display:flex;align-items:center;justify-content:center}
    .match-mid{text-align:center;padding-top:6px}.match-mid b,.match-mid small{display:block;font-size:12px}.match-mid b{font-size:14px;margin-bottom:6px}
    .match-foot{display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:6px;text-align:center}
    .match-foot>*{border-radius:12px;padding:11px 0;font-weight:800;font-size:14px}
    .match-foot b{background:#00A9E8;color:#fff;font-size:18px}
    .match-foot span{background:#E8EAF4;color:#10243A}
    .match-foot .w{background:#10243A;color:#fff}.match-foot .l{background:#19334C;color:#fff}
    .pitch{position:relative;width:100%;max-width:400px;aspect-ratio:2/3;margin:0 auto 14px;background:repeating-linear-gradient(#10243A 0 10%,#1B7658 10% 20%);border-radius:22px;overflow:hidden}
    .pitch svg{position:absolute;inset:0;width:100%;height:100%}
    .spot{position:absolute;transform:translate(-50%,-50%);width:19%;background:none;border:0;padding:0;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;font-family:inherit}
    .spot:disabled{cursor:default}
    .spot i{width:46px;height:46px;border-radius:16px;background:linear-gradient(145deg,#FFFFFF,#DDF5FF);color:#071F35;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:850;overflow:hidden;border:2px solid rgba(255,255,255,.92);box-shadow:0 5px 14px rgba(3,25,42,.22);transition:transform .16s ease,box-shadow .16s ease}
    .spot img{width:100%;height:100%;object-fit:cover}
    .spot.on i{outline:3px solid #00A6E2;outline-offset:2px;background:#071F35;color:#fff;transform:translateY(-2px);box-shadow:0 7px 18px rgba(0,166,226,.28)}
    .spot span{max-width:112%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(7,31,53,.88);color:#F4FAFF;font-size:10px;font-weight:750;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:3px 8px;box-shadow:0 2px 7px rgba(3,25,42,.16)}
    .chooser{background:#fff;border-radius:18px;padding:14px;margin-bottom:14px}
    .chooser>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;margin:10px 0;max-height:220px;overflow-y:auto}
    .chooser>div button{display:flex;align-items:center;gap:7px;border:0;background:#E8EAF4;border-radius:12px;padding:7px;font:600 12px inherit;cursor:pointer;text-align:left}
    .chooser>div .used{opacity:.45}
    .month{background:#19334C;color:#fff;border-radius:22px;padding:16px;margin-bottom:14px}
    .month-head{display:flex;justify-content:space-between;align-items:center;text-transform:capitalize;margin-bottom:12px}
    .month-head button{background:#19334C;color:#fff;border:0;border-radius:50%;width:34px;height:34px;font-size:20px;cursor:pointer}
    .month-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center}
    .month-grid em{font-style:normal;font-size:11px;opacity:.6}
    .month-grid button{background:#19334C;color:#fff;border:0;border-radius:12px;min-height:48px;font:700 13px inherit;cursor:pointer}
    .month-grid small{display:block;font-size:9px}
    .month-grid .has{background:#00A9E8}.month-grid .on{outline:2px solid #fff}
    .photo-pick{flex-direction:column}
    .photo-pick canvas{width:200px;height:200px;border-radius:50%}
    .photo-pick label{width:100%;max-width:240px;font-size:12px}.photo-pick input[type=range]{width:100%}
    .photo-pick .pick{text-align:center;cursor:pointer}

    /* ── MODAL ── en-tête collant + défilement interne fiable sur mobile */
    .modal-panel{max-height:min(88vh,88dvh);}
    .modal-panel-head{position:sticky;top:0;background:#fff;z-index:2;border-radius:18px 18px 0 0;}
    .modal-panel-body{overscroll-behavior:contain;scroll-padding-top:14px;padding-top:2px;}
    .modal-panel-body :focus{scroll-margin-top:14px;}
    /* Les styles de titres de page ne doivent jamais blanchir le texte des modales. */
    .modal-panel-head h2,.modal-panel-body p{color:#172B40!important;}
    @media(max-width:640px){
      .modal-overlay{padding:0!important;align-items:flex-end!important;}
      .modal-panel{max-width:100%!important;width:100%!important;border-radius:18px 18px 0 0!important;max-height:min(85vh,85dvh);}
      .modal-panel-head{padding:16px 20px 10px!important;}
      .modal-panel-body{padding:0 20px 26px!important;}
      .modal-panel-body :focus{scroll-margin-top:64px;}
      /* Empêche le zoom automatique iOS au focus d'un champ (qui rendait
         certains champs, comme le titre d'une annonce, inaccessibles) */
      .modal-panel-body input,.modal-panel-body select,.modal-panel-body textarea{font-size:16px!important;}
    }
    /* Avatar pixel "Ma carrière" — dort / marche / court */
    @keyframes pxlBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
    @keyframes pxlBobSoft{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5px)}}
    @keyframes pxlLegA{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
    @keyframes pxlLegB{0%,100%{transform:rotate(9deg)}50%{transform:rotate(-9deg)}}
    @keyframes pxlLegASoft{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
    @keyframes pxlLegBSoft{0%,100%{transform:rotate(4deg)}50%{transform:rotate(-4deg)}}
    @keyframes pxlShadow{0%,100%{transform:scaleX(1);opacity:0.5}50%{transform:scaleX(0.78);opacity:0.3}}
    @keyframes pxlShadowSoft{0%,100%{transform:scaleX(1);opacity:0.45}50%{transform:scaleX(0.92);opacity:0.35}}
    @keyframes pxlDoze{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(-3deg) translateY(-2px)}}
    @keyframes pxlZzz{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(14px,-26px);opacity:0}}
    /* Course */
    .pxl-run .pxl-body{animation:pxlBob 0.62s ease-in-out infinite;transform-origin:86px 150px;}
    .pxl-run .pxl-legL{animation:pxlLegA 0.62s ease-in-out infinite;transform-origin:38px 146px;}
    .pxl-run .pxl-legR{animation:pxlLegB 0.62s ease-in-out infinite;transform-origin:132px 146px;}
    .pxl-run .pxl-shadow{animation:pxlShadow 0.62s ease-in-out infinite;transform-origin:85px 274px;}
    /* Marche */
    .pxl-walk .pxl-body{animation:pxlBobSoft 1.05s ease-in-out infinite;transform-origin:86px 150px;}
    .pxl-walk .pxl-legL{animation:pxlLegASoft 1.05s ease-in-out infinite;transform-origin:38px 146px;}
    .pxl-walk .pxl-legR{animation:pxlLegBSoft 1.05s ease-in-out infinite;transform-origin:132px 146px;}
    .pxl-walk .pxl-shadow{animation:pxlShadowSoft 1.05s ease-in-out infinite;transform-origin:85px 274px;}
    /* Sommeil */
    .pxl-sleep .pxl-body{animation:pxlDoze 2.6s ease-in-out infinite;transform-origin:86px 260px;}
    .pxl-sleep .pxl-legL,.pxl-sleep .pxl-legR{animation:none;}
    .pxl-sleep .pxl-shadow{animation:pxlShadowSoft 2.6s ease-in-out infinite;transform-origin:85px 274px;}
    .pxl-zzz{position:absolute;font-weight:900;color:#bab6db;pointer-events:none;}
    .pxl-zzz span{display:inline-block;animation:pxlZzz 2.4s ease-in infinite;}
    .pxl-zzz span:nth-child(2){animation-delay:0.6s;}
    .pxl-zzz span:nth-child(3){animation-delay:1.2s;}
    :root{
      --bg:#E4E5E7;
      --white:#ffffff;
      --black:#19334C;
      --accent:#00A9E8;
      --accent-dark:#10243A;
      --line:#e8e8ec;
      --text-1:#19334C;
      --text-2:#3c3c43;
      --text-3:#8e8e99;
      --shadow-sm:0 1px 3px rgba(0,0,0,0.06),0 1px 2px rgba(0,0,0,0.04);
      --shadow-card:0 2px 12px rgba(0,0,0,0.06),0 0 0 1px rgba(0,0,0,0.04);
      --shadow-lg:0 8px 32px rgba(0,0,0,0.10);
      --r:18px;
      --r-sm:12px;
    }
    *{box-sizing:border-box;margin:0;padding:0;}
    html,body,#root{height:100%;overflow:hidden;overscroll-behavior:none;}
    body{background:var(--bg);color:var(--text-1);font-family:'Inter',system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-size:15px;overscroll-behavior:none;touch-action:pan-y;-webkit-text-size-adjust:100%;}
    #root{overflow:hidden;}
    ::-webkit-scrollbar{width:4px;height:4px;}
    ::-webkit-scrollbar-track{background:transparent;}
    ::-webkit-scrollbar-thumb{background:#d0d0d8;border-radius:4px;}

    /* ── APP SHELL ── */
    .app-shell{display:flex;height:100vh;height:100dvh;background:var(--bg);padding:12px;gap:10px;overflow:hidden;}

    /* ── SIDEBAR — maquette style: white, rounded, icon+label ── */
    .sidebar{
      width:250px;flex-shrink:0;
      background:var(--white);
      border-radius:20px;
      display:flex;flex-direction:column;
      padding:22px 14px;
      position:sticky;top:12px;
      height:calc(100vh - 24px);height:calc(100dvh - 24px);
      box-shadow:var(--shadow-card);
      overflow:hidden;
      transition:width 0.22s ease;
    }
    .sidebar-logo-area{display:flex;align-items:center;gap:11px;padding:0 6px;margin-bottom:28px;}
    .sidebar-nav{flex:1;display:flex;flex-direction:column;gap:3px;overflow-y:auto;overflow-x:hidden;}
    .sidebar-nav::-webkit-scrollbar{width:0;}
    .sidebar-section-label{
      font-size:10.5px;font-weight:800;color:var(--text-3);
      text-transform:uppercase;letter-spacing:0.9px;
      padding:16px 10px 6px;
    }
    /* Nav item — maquette: black text, black hover, mint-green active */
    .snav-item{
      display:flex;align-items:center;gap:11px;
      width:100%;padding:11px 14px;
      border-radius:12px;border:none;cursor:pointer;
      background:transparent;color:var(--text-1);
      font-family:inherit;font-size:14px;font-weight:500;
      transition:all 0.12s;text-align:left;white-space:nowrap;
    }
    .snav-item:hover{background:var(--black);color:#fff;}
    .snav-item.active{background:var(--accent);color:var(--black);font-weight:700;}
    .sidebar-footer{flex-shrink:0;padding-top:10px;border-top:1px solid var(--line);margin-top:10px;}

    /* ── MAIN PANEL ── */
    .main-panel{
      flex:1;min-width:0;
      background:var(--white);
      border-radius:20px;
      display:flex;flex-direction:column;
      overflow:hidden;
      box-shadow:var(--shadow-card);
    }
    .main-header{
      display:flex;align-items:center;justify-content:space-between;
      padding:22px 28px 18px;
      flex-shrink:0;
    }
    .main-content{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 24px 32px;}
    .main-content::-webkit-scrollbar{width:4px;}

    /* ── Grids ── */
    .grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;}
    .grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
    .grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;}

    /* Mobile */
    .mobile-overlay{display:none;}
    .mobile-topbar{display:none;}

    @media(max-width:1024px){
      .sidebar{width:76px;}
      .sidebar .snav-item span{display:none;}
      .sidebar .snav-item{justify-content:center;padding:11px;}
      .sidebar .sidebar-section-label{display:none;}
      .sidebar .sidebar-logo-area p{display:none;}
      .sidebar:hover{width:250px;}
      .sidebar:hover .snav-item span{display:inline;}
      .sidebar:hover .snav-item{justify-content:flex-start;padding:11px 14px;}
      .sidebar:hover .sidebar-section-label{display:block;}
      .sidebar:hover .sidebar-logo-area p{display:block;}
    }
    @media(max-width:640px){ .rt-col-pos{display:none!important;} }
    @media(max-width:520px){ .rt-col-foot{display:none!important;} }
    @media(max-width:700px){
      .app-shell{padding:0;gap:0;}
      .sidebar{display:none;position:fixed;left:0;top:0;width:250px;height:100vh;height:100dvh;border-radius:0;z-index:200;box-shadow:var(--shadow-lg);}
      .sidebar.sidebar-open{display:flex;}
      .sidebar.sidebar-open .snav-item span{display:inline;}
      .sidebar.sidebar-open .snav-item{justify-content:flex-start;padding:11px 14px;}
      .sidebar.sidebar-open .sidebar-section-label{display:block;}
      .sidebar.sidebar-open .sidebar-logo-area p{display:block;}
      .main-panel{border-radius:0;box-shadow:none;}
      .main-header{display:none;}
      .main-content{padding:0 16px 40px;}
      .grid-2,.grid-3,.grid-4{grid-template-columns:1fr;}
      .mobile-topbar{display:flex;align-items:center;gap:12px;padding:13px 16px;padding-top:max(13px,env(safe-area-inset-top));border-bottom:1px solid var(--line);flex-shrink:0;}
      .mobile-overlay{display:block!important;}
      .sidebar.sidebar-open{padding-top:max(22px,env(safe-area-inset-top));}
      /* Empêche le zoom automatique iOS au focus d'un champ, qui cassait
         l'affichage (titres, espacement) et rendait certains champs
         inaccessibles tant qu'on n'avait pas re-dézoomé manuellement */
      input,select,textarea{font-size:16px!important;}
    }
    /* My Eleven — navigation compacte, hiérarchie claire et marine conservé */
    .sidebar{width:270px!important;flex:0 0 270px!important;background:#071F35!important;color:#EAF3FA!important;border:1px solid rgba(255,255,255,.055);padding:16px 12px!important;box-shadow:0 18px 48px rgba(4,22,39,.18)!important;min-height:0!important}
    .sidebar-logo-area{margin-bottom:14px!important;padding:0 7px!important;min-height:44px;flex-shrink:0}
    .sidebar-logo-area p{margin-bottom:0}
    .sidebar-nav{flex:1 1 auto!important;min-height:0!important;gap:4px!important;padding:0 1px 8px;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(143,169,189,.35) transparent}
    .sidebar-nav::-webkit-scrollbar{width:4px!important}
    .sidebar-nav::-webkit-scrollbar-thumb{background:rgba(143,169,189,.35)!important;border-radius:8px}
    .sidebar-group{display:flex;flex-direction:column;gap:3px;margin:0 0 7px}
    .sidebar-group-heading{display:flex;align-items:center;justify-content:space-between;min-height:25px;padding:4px 10px 3px;color:#8FA9BD;font-size:9px;font-weight:800;letter-spacing:1.05px;line-height:1.2;text-transform:uppercase;white-space:nowrap}
    .sidebar-group-dot{width:5px;height:5px;flex-shrink:0;border-radius:50%;background:#00A6E2;box-shadow:0 0 9px rgba(0,166,226,.65)}
    .sidebar .snav-item{min-height:39px;padding:9px 11px!important;gap:10px!important;border-radius:11px!important;color:#B7C9D8!important;font-size:12.5px!important;font-weight:550!important;line-height:1.25!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background .16s ease,color .16s ease,transform .16s ease}
    .sidebar .snav-item svg{flex:0 0 17px;color:#8EA9BE}
    .sidebar .snav-item span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sidebar .snav-item:hover{background:#123A55!important;color:#F5FAFF!important}
    .sidebar .snav-item:hover svg{color:#54C8F2}
    .sidebar .snav-item.active{background:#164762!important;color:#FFFFFF!important;box-shadow:inset 3px 0 #00A6E2!important;font-weight:750!important}
    .sidebar .snav-item.active svg{color:#65D1F6}
    .sidebar-footer{border-color:rgba(207,229,243,.12)!important}
    .sidebar-footer .snav-item{color:#91A9BC!important}
    .sidebar-group-items{display:flex;flex-direction:column;gap:2px}
    .week{gap:7px!important;margin:10px 0 18px!important}
    .week button{min-width:0;min-height:75px;border:1px solid #DCE7EF!important;background:#FFFFFF!important;border-radius:15px!important;padding:9px 3px 7px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#486176!important;font-size:10px!important;font-weight:700!important;box-shadow:0 3px 10px rgba(12,40,62,.035);transition:transform .16s,border-color .16s,background .16s}
    .week button b{font-size:20px!important;line-height:1.1;color:#102D45}
    .week button .week-empty-label{font-size:9px;color:#B2C0CB;font-weight:500;line-height:13px}
    .week button .week-training-label{display:flex;align-items:center;gap:3px;margin-top:3px;padding:3px 5px;border-radius:999px;background:#DDF5FF;color:#0876A7;font-size:8px;font-style:normal;font-weight:800;line-height:1.1;white-space:nowrap}
    .week button .week-training-label i{width:5px;height:5px;border-radius:50%;background:#00A6E2}
    .week button:has(.week-training-label){border-color:#9ADCF5!important;background:linear-gradient(180deg,#F0FBFF,#FFFFFF)!important}
    .week button.on{background:#0D304A!important;border-color:#0D304A!important;color:#D8F4FF!important;box-shadow:0 7px 17px rgba(7,31,53,.16)}
    .week button.on b{color:#FFFFFF}
    .week button.on .week-training-label{background:#164E6B;color:#CFF3FF}
    @media(max-width:768px){.week{gap:4px!important}.week button{min-height:68px;border-radius:12px!important}.week button .week-training-label{font-size:7px;padding:3px 4px}}
    /* Profil personnel en tête de navigation */
    .sidebar-profile-cta{width:100%;display:flex;align-items:center;gap:10px;padding:9px 10px;margin:0 0 15px;border:1px solid rgba(133,190,220,.2);border-radius:14px;background:rgba(24,70,97,.58);color:#F5FAFF;text-align:left;cursor:pointer;font-family:inherit;transition:background .16s,border-color .16s}
    .sidebar-profile-cta:hover,.sidebar-profile-cta.active{background:#164762;border-color:rgba(0,166,226,.5)}
    .sidebar-profile-placeholder{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:#DDF5FF;color:#0876A7}
    .sidebar-profile-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}
    .sidebar-profile-copy b{font-size:12px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .sidebar-profile-copy small{font-size:9.5px;color:#A9C6D8;line-height:1.2}
    .week button .week-day-label{color:#00A6E2!important;font-size:11px;font-weight:850;letter-spacing:.25px;text-transform:uppercase;line-height:1.2}
    .week button.on .week-day-label{color:#54C8F2!important}
    .spot{width:15%!important;gap:4px!important}
    .spot i{width:42px!important;height:42px!important;border-radius:50%!important;background:#E6F7FD!important;color:#0876A7!important;border:2px solid #FFFFFF!important;box-shadow:0 3px 10px rgba(7,31,53,.2)!important}
    .spot i img{width:100%;height:100%;border-radius:50%;object-fit:cover}
    .spot.on i{background:#C9F0FF!important;border:2px solid #00A6E2!important;outline:2px solid rgba(0,166,226,.35)!important;outline-offset:2px;transform:scale(1.06);color:#075B7E!important}
    .spot span{max-width:100%;font-size:9px!important;padding:3px 7px!important;border-radius:999px!important}
    @media(max-width:768px){.sidebar-profile-cta{margin-bottom:10px}.spot{width:18%!important}.spot i{width:36px!important;height:36px!important}}
    /* Calendrier : les séances doivent être visibles au premier regard */
    .shared-calendar{width:100%;background:#FFFFFF;border:1px solid #DCE7EF;border-radius:20px;padding:16px;margin:0 0 14px;box-shadow:0 5px 18px rgba(7,31,53,.045)}
    .shared-calendar-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
    .shared-calendar-head strong{font-size:16px;font-weight:800;color:#102D45;text-transform:capitalize}
    .shared-calendar-controls{display:flex;align-items:center;gap:6px}
    .shared-calendar-controls button{border:1px solid #DCE7EF;background:#F5F8FB;color:#19334C;border-radius:9px;min-width:32px;height:32px;padding:0 9px;font:700 12px inherit;cursor:pointer}
    .shared-calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
    .shared-calendar-weekday{display:flex;align-items:center;justify-content:center;height:25px;color:#00A6E2;font-size:10px;font-weight:850;letter-spacing:.5px}
    .shared-calendar-empty{min-height:54px}
    .shared-calendar-day{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;min-height:54px;border:1px solid transparent;border-radius:12px;background:#F2F6F9;color:#24445D;font:650 12px inherit;cursor:pointer;transition:background .15s,border-color .15s,transform .15s}
    .shared-calendar-day>span{font-size:12px;line-height:1}
    .shared-calendar-day.is-training{background:#DDF5FF;border:1px solid #8DDCF7;color:#075B7E;font-weight:850;box-shadow:inset 0 0 0 1px rgba(0,166,226,.08)}
    .shared-calendar-day.is-training>span{color:#007EAE}
    .shared-calendar-day.is-training::after{content:"SÉANCE";font-size:7px;letter-spacing:.35px;font-weight:900;color:#0876A7;line-height:1}
    .shared-calendar-day.is-match{box-shadow:inset 0 -3px 0 #19334C}
    .shared-calendar-day.is-selected{background:#0D304A;border-color:#00A6E2;color:#FFFFFF;box-shadow:0 4px 12px rgba(7,31,53,.17)}
    .shared-calendar-day.is-selected>span,.shared-calendar-day.is-selected::after{color:#FFFFFF}
    .shared-calendar-day.is-selected.is-training{background:#087BA8;border-color:#00A6E2}
    .shared-calendar-day.is-today:not(.is-selected){outline:1px solid #00A6E2;outline-offset:-2px}
    .calendar-markers{display:flex;align-items:center;justify-content:center;gap:3px;height:5px}
    .calendar-markers .training-marker{width:5px;height:5px;border-radius:50%;background:#00A6E2}
    .calendar-markers .match-marker{width:5px;height:5px;border-radius:50%;background:#19334C}
    .shared-calendar-legend{display:flex;gap:14px;align-items:center;margin-top:11px;color:#6D8395;font-size:10px}
    .shared-calendar-legend span{display:flex;align-items:center;gap:5px}
    .shared-calendar-legend .training-marker,.shared-calendar-legend .match-marker{display:inline-block;width:7px;height:7px;border-radius:50%}
    .shared-calendar-legend .training-marker{background:#00A6E2}.shared-calendar-legend .match-marker{background:#19334C}
    .shared-calendar.is-compact{padding:12px;border-radius:16px}
    .shared-calendar.is-compact .shared-calendar-day{min-height:38px;border-radius:9px}
    .shared-calendar.is-compact .shared-calendar-day.is-training::after{content:"";width:5px;height:5px;border-radius:50%;background:#00A6E2}
    .pitch{max-width:350px!important;border-radius:24px!important;background:repeating-linear-gradient(180deg,#218064 0%,#218064 16.66%,#1B7658 16.66%,#1B7658 33.33%)!important;box-shadow:0 12px 28px rgba(7,31,53,.16);border:1px solid rgba(255,255,255,.2)}
    /* Composition : neutraliser les styles globaux des boutons et garantir de vrais avatars ronds */
    .pitch button.pitch-slot,.pitch button.pitch-slot:focus,.pitch button.pitch-slot:hover{appearance:none!important;-webkit-appearance:none!important;position:absolute!important;transform:translate(-50%,-50%)!important;width:62px!important;height:auto!important;min-width:0!important;min-height:0!important;max-height:none!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;gap:4px!important;padding:0!important;margin:0!important;background:transparent!important;background-image:none!important;border:0!important;border-radius:0!important;outline:0!important;box-shadow:none!important;color:#FFFFFF!important;font:inherit!important;line-height:1!important;text-align:center!important;cursor:pointer!important;z-index:2}
    .pitch button.pitch-slot:disabled{opacity:1!important;cursor:default!important}
    .pitch .pitch-avatar{box-sizing:border-box!important;display:flex!important;flex:0 0 42px!important;align-items:center!important;justify-content:center!important;width:42px!important;height:42px!important;min-width:42px!important;max-width:42px!important;min-height:42px!important;max-height:42px!important;padding:0!important;margin:0!important;border-radius:50%!important;overflow:hidden!important;background:#EAF8FD!important;color:#0876A7!important;border:2px solid #FFFFFF!important;box-shadow:0 3px 9px rgba(3,25,42,.2)!important;transition:transform .16s,background .16s,border-color .16s}
    /* Silhouette CSS : indépendante des règles SVG globales du terrain */
    .pitch .pitch-avatar .pitch-user-glyph{position:relative!important;display:block!important;width:23px!important;height:25px!important;flex:0 0 23px!important}
    .pitch .pitch-avatar .pitch-user-glyph::before{content:"";position:absolute;top:1px;left:7px;width:9px;height:9px;border:2px solid currentColor;border-radius:50%;box-sizing:border-box}
    .pitch .pitch-avatar .pitch-user-glyph::after{content:"";position:absolute;left:2px;bottom:1px;width:19px;height:11px;border:2px solid currentColor;border-bottom:0;border-radius:13px 13px 0 0;box-sizing:border-box}
    .pitch .pitch-avatar{position:relative!important;isolation:isolate!important;}
    .pitch .pitch-avatar img{display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}
    .pitch .pitch-slot.is-empty .pitch-avatar{background:#EAF8FD!important;color:#0876A7!important;border:1.5px dashed #7CCDEB!important}
    .pitch .pitch-slot.is-active .pitch-avatar{background:#BDEEFF!important;border-color:#00A6E2!important;transform:scale(1.08);box-shadow:0 0 0 3px rgba(0,166,226,.28),0 4px 12px rgba(3,25,42,.22)!important}
    .pitch .pitch-player-name{display:block!important;box-sizing:border-box!important;max-width:76px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;padding:3px 7px!important;margin:0!important;border-radius:999px!important;background:#092D43!important;border:1px solid rgba(255,255,255,.35)!important;color:#FFFFFF!important;font-size:9px!important;font-weight:800!important;line-height:1.2!important}
    .pitch .pitch-empty-label{display:block!important;color:#FFFFFF!important;font-size:8px!important;font-weight:750!important;line-height:1!important;text-shadow:0 1px 3px rgba(0,0,0,.35)!important}
    @media(max-width:768px){.shared-calendar{padding:11px}.shared-calendar-day{min-height:45px}.shared-calendar-day.is-training::after{font-size:6px}.pitch{max-width:310px!important}.pitch .pitch-avatar{width:36px!important;height:36px!important;min-width:36px!important;max-width:36px!important;min-height:36px!important;max-height:36px!important;flex-basis:36px!important}.pitch button.pitch-slot{width:56px!important}}

    /* Responsive navigation : drawer hamburger sur desktop compact et tablette */
    @media (min-width:701px) and (max-width:1024px){
      .app-shell{padding:0!important;gap:0!important}
      .sidebar{display:none!important;position:fixed!important;inset:0 auto 0 0!important;width:min(300px,86vw)!important;height:100vh!important;height:100dvh!important;max-height:100dvh!important;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain!important;z-index:200!important;border-radius:0 20px 20px 0!important;padding:22px 14px!important}
      .sidebar.sidebar-open{display:flex!important;flex-direction:column!important}
      .sidebar.sidebar-open .sidebar-logo-area p{display:block!important}
      .sidebar.sidebar-open .snav-item span{display:inline!important}
      .sidebar.sidebar-open .snav-item{justify-content:flex-start!important;padding:11px 14px!important}
      .sidebar.sidebar-open .sidebar-profile-cta{display:flex!important}
      .sidebar.sidebar-open .sidebar-group-heading{display:flex!important}
      .sidebar.sidebar-open .sidebar-footer{margin-top:auto!important;position:sticky!important;bottom:-22px!important;padding-top:10px!important;background:#071F35!important}
      .main-panel{min-width:0!important;width:100%!important;border-radius:0!important}
      .main-header{display:none!important}
      .mobile-topbar{display:flex!important;align-items:center;gap:12px;padding:13px 18px;padding-top:max(13px,env(safe-area-inset-top));border-bottom:1px solid var(--line);flex-shrink:0;background:#FFFFFF}
      .mobile-overlay{display:block!important}
      .main-content{min-width:0;padding:20px 22px 42px!important}
      .sidebar-nav{min-height:0}
    }
    @media (max-width:700px){
      .sidebar{overflow-y:auto!important;overscroll-behavior:contain!important}
      .sidebar.sidebar-open{width:min(300px,86vw)!important;max-height:100dvh!important}
      .sidebar.sidebar-open .sidebar-footer{margin-top:auto!important}
    }
    /* Navigation: le menu central défile indépendamment du profil et du footer. */
    .sidebar{min-height:0!important}
    .sidebar-nav{
      display:flex!important;flex:1 1 0!important;min-height:0!important;
      height:0!important;overflow-y:scroll!important;overflow-x:hidden!important;
      overscroll-behavior:contain!important;scrollbar-width:thin!important;
      scrollbar-color:rgba(143,169,189,.55) rgba(255,255,255,.06)!important;
      padding-bottom:14px!important;
    }
    .sidebar-nav::-webkit-scrollbar{width:7px!important}
    .sidebar-nav::-webkit-scrollbar-track{background:rgba(255,255,255,.05)!important;border-radius:8px}
    .sidebar-nav::-webkit-scrollbar-thumb{background:rgba(143,169,189,.55)!important;border-radius:8px}
    .sidebar-group,.sidebar-group-items{flex-shrink:0!important}
    .sidebar-footer{flex-shrink:0!important;position:relative!important}
  `}</style>
);


function CommunicationPage({teamId,team,role,currentPlayer,memberName}){
 const[rooms,setRooms]=useState([]),[activeId,setActiveId]=useState(null),[messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[showCreate,setShowCreate]=useState(false),[title,setTitle]=useState(""),[roomType,setRoomType]=useState("event"),[eventType,setEventType]=useState("training"),[eventDate,setEventDate]=useState(""),[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[error,setError]=useState(""),[mobileRoomOpen,setMobileRoomOpen]=useState(false);
 const accessCode=role==="player"?(team?.playerAccessCode||""):null,activeRoom=rooms.find(r=>r.id===activeId)||null,canCreate=role==="coach";
 const readKey=id=>"my11_chat_read_"+teamId+"_"+id;
 const readAt=id=>{try{return Number(localStorage.getItem(readKey(id)))||0;}catch{return 0;}};
 const unread=room=>!!room.last_message_at&&room.id!==activeId&&new Date(room.last_message_at).getTime()>readAt(room.id);
 const refreshRooms=async()=>{const{data,error:err}=await supabase.rpc("my11_chat_list_rooms",{p_team_id:teamId,p_access_code:accessCode});if(err){setError(err.message||"Impossible de charger les discussions.");return;}const list=Array.isArray(data)?data:[];setRooms(list);setActiveId(cur=>cur&&list.some(r=>r.id===cur)?cur:(list.find(r=>r.room_type==="lobby")?.id||list[0]?.id||null));setLoading(false);};
 useEffect(()=>{let alive=true;const load=async()=>{const{data,error:err}=await supabase.rpc("my11_chat_list_rooms",{p_team_id:teamId,p_access_code:accessCode});if(!alive)return;if(err){setError(err.message||"Accès au chat impossible.");setLoading(false);return;}const list=Array.isArray(data)?data:[];setRooms(list);setActiveId(list.find(r=>r.room_type==="lobby")?.id||list[0]?.id||null);setLoading(false);};load();const t=setInterval(()=>{if(alive)refreshRooms();},15000);return()=>{alive=false;clearInterval(t);};},[teamId,accessCode]);
 useEffect(()=>{if(!activeId){setMessages([]);return;}let alive=true;const load=async()=>{const{data,error:err}=await supabase.rpc("my11_chat_get_messages",{p_team_id:teamId,p_room_id:activeId,p_access_code:accessCode});if(!alive)return;if(err){setError(err.message||"Impossible de charger les messages.");return;}setMessages(Array.isArray(data)?data:[]);try{localStorage.setItem(readKey(activeId),String(Date.now()));}catch{}setRooms(old=>old.map(r=>r.id===activeId?{...r,_readRefresh:Date.now()}:r));};load();const t=setInterval(load,5000);return()=>{alive=false;clearInterval(t);};},[teamId,activeId,accessCode]);
 async function sendMessage(e){e?.preventDefault();const body=draft.trim();if(!body||!activeRoom||activeRoom.archived_at)return;setSending(true);setError("");const{data,error:err}=await supabase.rpc("my11_chat_send_message",{p_team_id:teamId,p_room_id:activeId,p_body:body,p_author_name:memberName||"Staff",p_player_id:currentPlayer?.id||null,p_player_pin:currentPlayer?.pin||null,p_access_code:accessCode});setSending(false);if(err){setError(err.message||"Envoi impossible.");return;}setMessages(old=>[...old,data]);setDraft("");try{localStorage.setItem(readKey(activeId),String(Date.now()));}catch{}refreshRooms();}
 async function createRoom(e){e.preventDefault();if(!title.trim())return;const{data,error:err}=await supabase.rpc("my11_chat_create_room",{p_team_id:teamId,p_title:title.trim(),p_room_type:roomType,p_event_date:roomType==="event"&&eventDate?eventDate:null,p_event_type:roomType==="event"?eventType:null});if(err){setError(err.message||"Création impossible.");return;}setRooms(old=>[data,...old]);setActiveId(data.id);setMessages([]);setMobileRoomOpen(true);setTitle("");setShowCreate(false);}
 async function togglePin(m){const{error:err}=await supabase.rpc("my11_chat_pin_message",{p_team_id:teamId,p_message_id:m.id,p_pinned:!m.pinned});if(err){setError(err.message||"Action impossible.");return;}setMessages(old=>old.map(x=>x.id===m.id?{...x,pinned:!x.pinned}:x));}
 async function deleteRoom(room){if(!room||room.room_type==="lobby")return;if(!window.confirm(`Supprimer la discussion « ${room.title} » et tous ses messages ? Cette action est définitive.`))return;const{error:err}=await supabase.rpc("my11_chat_delete_room",{p_team_id:teamId,p_room_id:room.id});if(err){setError(err.message||"Suppression impossible.");return;}const remaining=rooms.filter(r=>r.id!==room.id);setRooms(remaining);const next=remaining.find(r=>r.room_type==="lobby")||remaining[0]||null;setActiveId(next?.id||null);setMessages([]);setMobileRoomOpen(false);setError("");}
 const fmtTime=v=>v?new Date(v).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"}):"";
 const fmtDate=v=>v?new Date(v+"T12:00:00").toLocaleDateString("fr-BE",{weekday:"long",day:"numeric",month:"long"}):"";
 const dayKey=v=>v?new Date(v).toLocaleDateString("fr-CA"):"";
 const dayLabel=v=>{const d=new Date(v),t=new Date();t.setHours(0,0,0,0);const y=new Date(t);y.setDate(y.getDate()-1);const x=new Date(d);x.setHours(0,0,0,0);return x.getTime()===t.getTime()?"Aujourd'hui":x.getTime()===y.getTime()?"Hier":d.toLocaleDateString("fr-BE",{weekday:"long",day:"numeric",month:"long"});};
 const initials=n=>(n||"").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"ME";
 const Avatar=({name,photo,coach=false,small=false})=><span className={"chat-avatar"+(small?" chat-avatar-small":"")+(coach?" chat-avatar-coach":"")}>{photo?<img src={photo} alt=""/>:coach?<UserRound size={small?15:19}/>:<b>{initials(name)}</b>}</span>;
 const pinned=messages.filter(m=>m.pinned);
 return <section className="communication-layout chat-shell">
  <aside className={"card chat-inbox"+(mobileRoomOpen?" chat-mobile-hidden":"")}>
   <div className="chat-inbox-head"><div><div className="chat-eyebrow">MY ELEVEN · COMMUNAUTÉ</div><b className="chat-inbox-title">Le Vestiaire</b><div className="chat-subtitle">Les échanges de l'équipe</div></div>{canCreate&&<button className="chat-new-btn" onClick={()=>setShowCreate(true)} title="Créer une discussion"><Plus size={19}/></button>}</div>
   <div className="chat-room-list">{loading?<div className="chat-loading">Chargement des discussions…</div>:rooms.map(room=><button key={room.id} onClick={()=>{setActiveId(room.id);setMobileRoomOpen(true);}} className={"chat-room"+(activeId===room.id?" chat-room-active":"")}>
    <span className="chat-room-icon">{room.room_type==="lobby"?<Users2 size={18}/>:room.event_type==="match"?<Swords size={18}/>:room.event_type==="training"?<CalendarDays size={18}/>:<MessageCircle size={18}/>}</span>
    <span className="chat-room-copy"><b>{room.title}</b><small>{room.last_message||(room.room_type==="lobby"?"La discussion de toute l'équipe":"Aucun message pour le moment")}</small><em>{room.event_date?fmtDate(room.event_date):room.room_type==="lobby"?"Toujours ouvert":room.archived_at?"Discussion archivée":"Discussion d'équipe"}</em></span>
    <span className="chat-room-meta">{unread(room)&&<i className="chat-unread-dot"/>}{room.last_message_at&&<small>{fmtTime(room.last_message_at)}</small>}{room.archived_at&&<Archive size={12}/>}</span>
   </button>)}{!loading&&!rooms.length&&<div className="chat-empty-inbox">Aucune discussion disponible.</div>}</div>
   {canCreate&&<div className="chat-coach-note"><Shield size={14}/> Seuls les coachs peuvent créer des espaces.</div>}
  </aside>
  <div className={"card chat-conversation"+(!mobileRoomOpen?" chat-mobile-hidden":"")}>
   {activeRoom?<><header className="chat-conversation-head"><button className="chat-back-btn" onClick={()=>setMobileRoomOpen(false)} aria-label="Retour aux discussions"><ChevronRight size={19}/></button><Avatar name={activeRoom.title} coach={activeRoom.room_type==="lobby"}/><div className="chat-conversation-title"><b>{activeRoom.title}</b><small>{activeRoom.room_type==="lobby"?"Discussion de l'équipe":activeRoom.event_date?fmtDate(activeRoom.event_date):"Discussion thématique"}{activeRoom.archived_at?" · Archivée":""}</small></div>{activeRoom.archived_at&&<span className="chat-archived-pill">ARCHIVÉE</span>}{canCreate&&activeRoom.room_type!=="lobby"&&<button type="button" className="chat-delete-room-btn" onClick={()=>deleteRoom(activeRoom)} title="Supprimer cette discussion" aria-label="Supprimer cette discussion"><Trash2 size={16}/></button>}</header>
    {pinned.length>0&&<div className="chat-pinned-strip"><Pin size={14}/><span><b>Message épinglé</b> · {pinned[pinned.length-1].body}</span></div>}
    <div className="chat-message-list">{messages.length===0&&<div className="chat-welcome"><span><MessageCircle size={25}/></span><b>Bienvenue dans {activeRoom.title}</b><p>Les échanges de l'équipe commencent ici.</p></div>}
     {messages.map((m,i)=>{const mine=role==="coach"?m.author_role==="coach":m.author_player_id===currentPlayer?.id;const prev=messages[i-1],next=messages[i+1];const first=!prev||prev.author_player_id!==m.author_player_id||prev.author_role!==m.author_role||new Date(m.created_at)-new Date(prev.created_at)>300000;const last=!next||next.author_player_id!==m.author_player_id||next.author_role!==m.author_role||new Date(next.created_at)-new Date(m.created_at)>300000;const dateChanged=!prev||dayKey(prev.created_at)!==dayKey(m.created_at);return <React.Fragment key={m.id}>{dateChanged&&<div className="chat-date-separator"><span>{dayLabel(m.created_at)}</span></div>}<div className={"chat-message-row"+(mine?" chat-message-mine":"")+(first?" chat-message-first":"")}>
      {!mine&&<Avatar name={m.author_name} photo={m.author_photo} coach={m.author_role==="coach"} small/>}
      <div className="chat-message-content">{first&&<b className="chat-author-name">{m.author_name}{m.author_role==="coach"&&<span>STAFF</span>}</b>}<div className={"chat-bubble"+(mine?" chat-bubble-mine":"")}>{m.pinned&&<span className="chat-pin-label"><Pin size={10}/> Épinglé</span>}<div>{m.body}</div><div className="chat-bubble-foot"><time>{fmtTime(m.created_at)}</time>{mine&&<Check size={12}/>}</div></div>{canCreate&&<button className="chat-pin-action" onClick={()=>togglePin(m)}>{m.pinned?"Désépingler":"Épingler"}</button>}</div>
      {mine&&last&&<Avatar name={m.author_name} photo={m.author_photo||(role==="player"?currentPlayer?.photo:null)} coach={role==="coach"} small/>}
     </div></React.Fragment>;})}
    </div>
    <form onSubmit={sendMessage} className="chat-composer">{activeRoom.archived_at?<div className="chat-archived-notice"><Archive size={15}/> Cette discussion est archivée. Les messages restent consultables.</div>:<><div className="chat-composer-inner"><input value={draft} onChange={e=>setDraft(e.target.value)} disabled={sending} placeholder="Écrire un message…" maxLength={3000}/><button type="submit" disabled={!draft.trim()||sending} aria-label="Envoyer le message"><Send size={18}/></button></div><small>Les messages sont visibles par les membres de l'équipe.</small></>}</form>
   </>:<div className="chat-no-selection"><MessageCircle size={32}/><b>Choisis une discussion</b><span>Retrouve les échanges de ton équipe ici.</span></div>}
  </div>
  {error&&<div className="chat-error">{error}</div>}
  {showCreate&&<div className="chat-modal-backdrop"><form onSubmit={createRoom} className="chat-create-modal"><div className="chat-modal-head"><div><span className="chat-eyebrow">COMMUNAUTÉ</span><b>Nouvelle discussion</b></div><button type="button" onClick={()=>setShowCreate(false)} aria-label="Fermer"><X size={19}/></button></div>
   <label>TYPE D'ESPACE</label><div className="chat-choice-row">{[["event","Événement"],["topic","Sujet"]].map(([v,l])=><button type="button" onClick={()=>setRoomType(v)} className={roomType===v?"selected":""}>{l}</button>)}</div>
   <label>TITRE</label><input required minLength={3} value={title} onChange={e=>setTitle(e.target.value)} placeholder={roomType==="event"?"Ex. Entraînement du 17 janvier":"Ex. Organisation du tournoi"}/>
   {roomType==="event"&&<><label>ÉVÉNEMENT</label><select value={eventType} onChange={e=>setEventType(e.target.value)}><option value="training">Entraînement</option><option value="match">Match</option><option value="other">Autre</option></select><label>DATE</label><input type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)} required/></>}
   <button className="chat-create-submit" type="submit">Créer l'espace <ChevronRight size={16}/></button>
  </form></div>}
  <style>{'.chat-shell{display:grid;grid-template-columns:minmax(260px,310px) minmax(0,1fr);gap:14px;min-height:640px;height:min(760px,calc(100dvh - 190px))}.chat-inbox,.chat-conversation{padding:0!important;min-width:0;overflow:hidden;display:flex;flex-direction:column;border:1px solid #DCE7EF;background:#fff;border-radius:20px;box-shadow:0 8px 26px rgba(7,31,53,.045)}.chat-inbox-head{padding:20px 17px 15px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EAF0F4}.chat-eyebrow{font-size:9px;font-weight:900;letter-spacing:1.15px;color:#00A6E2;margin-bottom:5px}.chat-inbox-title{display:block;color:#102D45;font-size:21px;letter-spacing:-.5px}.chat-subtitle{font-size:11px;color:#8294A3;margin-top:3px}.chat-new-btn{width:37px;height:37px;border:0;border-radius:12px;background:#00A6E2;color:white;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 12px rgba(0,166,226,.2)}.chat-room-list{overflow-y:auto;min-height:0;flex:1;padding:8px}.chat-room{width:100%;display:flex;align-items:center;gap:10px;text-align:left;padding:12px 9px;margin:2px 0;border:1px solid transparent;border-radius:14px;background:#fff;cursor:pointer;font-family:inherit;transition:background .15s,border-color .15s}.chat-room:hover{background:#F5FAFD}.chat-room-active{background:#EAF8FE;border-color:#C8EDFA}.chat-room-icon{width:39px;height:39px;flex:0 0 39px;border-radius:13px;background:#E9F7FC;color:#0789BD;display:grid;place-items:center}.chat-room-copy{display:flex;flex-direction:column;min-width:0;flex:1;gap:3px}.chat-room-copy b{font-size:12px;color:#18364F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-room-copy small{font-size:10.5px;color:#8293A2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-room-copy em{font-size:9px;color:#00A0D8;font-style:normal}.chat-room-meta{align-self:flex-start;display:flex;align-items:center;gap:5px;color:#91A0AC}.chat-room-meta small{font-size:9px}.chat-unread-dot{width:8px;height:8px;background:#00A6E2;border-radius:50%;box-shadow:0 0 0 3px #DFF5FD}.chat-coach-note{border-top:1px solid #EDF2F5;padding:12px 14px;display:flex;align-items:center;gap:7px;font-size:10px;line-height:1.4;color:#8394A2}.chat-coach-note svg{color:#00A6E2;flex-shrink:0}.chat-loading,.chat-empty-inbox{padding:18px 12px;text-align:center;color:#8A9AA7;font-size:11px}.chat-conversation-head{height:72px;flex:0 0 72px;padding:0 19px;display:flex;align-items:center;gap:11px;border-bottom:1px solid #EAF0F4;background:#fff}.chat-avatar{width:42px;height:42px;flex:0 0 42px;border-radius:50%;background:#E4F6FC;color:#087EAC;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #CDECF7}.chat-avatar img{width:100%;height:100%;object-fit:cover}.chat-avatar b{font-size:12px;font-weight:900}.chat-avatar-coach{background:#173650;color:#fff;border-color:#173650}.chat-avatar-small{width:32px;height:32px;flex-basis:32px}.chat-conversation-title{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.chat-conversation-title b{font-size:14px;color:#17364F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-conversation-title small{font-size:10px;color:#8293A2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-delete-room-btn{width:34px;height:34px;flex:0 0 34px;border:1px solid #F3D6D4;border-radius:10px;background:#FFF7F6;color:#C2413A;display:grid;place-items:center;cursor:pointer}.chat-delete-room-btn:hover{background:#FDECEA}.chat-archived-pill{font-size:9px;font-weight:900;letter-spacing:.5px;color:#718293;background:#EEF3F6;border-radius:99px;padding:6px 9px}.chat-pinned-strip{display:flex;align-items:center;gap:8px;padding:9px 16px;background:#F0FAFE;color:#1683AA;border-bottom:1px solid #DDF2FA;font-size:10.5px;min-width:0}.chat-pinned-strip svg{flex-shrink:0}.chat-pinned-strip span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-message-list{flex:1;min-height:0;overflow-y:auto;padding:17px 20px 20px;background:radial-gradient(ellipse at top,#F8FCFE 0%,#F3F8FB 100%);display:flex;flex-direction:column;gap:4px;overscroll-behavior:contain}.chat-date-separator{display:flex;justify-content:center;align-items:center;margin:14px 0 12px}.chat-date-separator span{padding:5px 11px;background:#E7EFF4;border-radius:99px;color:#758B9B;font-size:9px;font-weight:800;text-transform:capitalize}.chat-message-row{display:flex;align-items:flex-end;gap:8px;max-width:88%;align-self:flex-start;margin-top:2px}.chat-message-row.chat-message-mine{align-self:flex-end;justify-content:flex-end}.chat-message-row:not(.chat-message-first){margin-top:0}.chat-message-content{min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:flex-start}.chat-message-mine .chat-message-content{align-items:flex-end}.chat-author-name{font-size:10px;color:#557187;margin:0 0 4px 3px}.chat-author-name span{font-size:8px;color:#00A0D8;letter-spacing:.5px;margin-left:4px}.chat-bubble{position:relative;max-width:100%;padding:10px 12px 7px;background:#fff;border:1px solid #E2EBF1;border-radius:15px 15px 15px 5px;box-shadow:0 2px 7px rgba(16,45,69,.035);color:#244258;font-size:12.5px;line-height:1.5;overflow-wrap:anywhere}.chat-bubble-mine{background:#DDF4FD;border-color:#C6EAF8;color:#123C56;border-radius:15px 15px 5px 15px}.chat-bubble-foot{display:flex;align-items:center;justify-content:flex-end;gap:4px;margin-top:4px;color:#91A4B1;font-size:9px}.chat-bubble-mine .chat-bubble-foot svg{color:#078DBE}.chat-pin-label{display:flex;align-items:center;gap:4px;color:#078DBE;font-size:9px;font-weight:800;margin-bottom:4px}.chat-pin-action{border:0;background:transparent;color:#91A0AC;font-size:9px;padding:3px 4px;cursor:pointer;opacity:0}.chat-message-content:hover .chat-pin-action{opacity:1}.chat-composer{padding:12px 15px 10px;background:#fff;border-top:1px solid #E9F0F4}.chat-composer-inner{display:flex;align-items:center;gap:9px;padding:5px 5px 5px 14px;border:1px solid #DDE8EF;border-radius:16px;background:#F9FBFC}.chat-composer-inner:focus-within{border-color:#65CBEA;box-shadow:0 0 0 3px rgba(0,166,226,.08)}.chat-composer-inner input{flex:1;min-width:0;border:0;outline:0;background:transparent;padding:8px 0;font:inherit;font-size:13px;color:#18364F}.chat-composer-inner button{width:39px;height:39px;flex:0 0 39px;border:0;border-radius:12px;background:#00A6E2;color:#fff;display:grid;place-items:center;cursor:pointer}.chat-composer-inner button:disabled{opacity:.42;cursor:default}.chat-composer>small{display:block;margin:7px 4px 0;color:#9AA8B3;font-size:9px}.chat-archived-notice{display:flex;align-items:center;justify-content:center;gap:7px;color:#81919E;font-size:11px;padding:10px}.chat-welcome,.chat-no-selection{margin:auto;display:flex;flex-direction:column;align-items:center;text-align:center;color:#8395A3;gap:7px}.chat-welcome>span{width:52px;height:52px;border-radius:17px;background:#E5F7FD;color:#0796CC;display:grid;place-items:center;margin-bottom:5px}.chat-welcome b,.chat-no-selection b{font-size:13px;color:#25445B}.chat-welcome p,.chat-no-selection span{font-size:11px;margin:0}.chat-no-selection{padding:30px}.chat-no-selection>svg{color:#00A6E2;margin-bottom:6px}.chat-back-btn{display:none;width:35px;height:35px;border:0;border-radius:10px;background:#EFF8FC;color:#087EAC;align-items:center;justify-content:center;transform:rotate(180deg);cursor:pointer}.chat-error{grid-column:1/-1;font-size:12px;color:#B42318;background:#FFF1F0;padding:10px 12px;border-radius:10px}.chat-modal-backdrop{position:fixed;inset:0;z-index:600;background:rgba(4,20,34,.56);display:grid;place-items:center;padding:18px}.chat-create-modal{width:min(440px,100%);background:#fff;border-radius:22px;padding:23px;box-shadow:0 24px 70px rgba(0,0,0,.24);display:flex;flex-direction:column;gap:9px}.chat-modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.chat-modal-head>div{display:flex;flex-direction:column}.chat-modal-head>div>b{font-size:18px;color:#17364F}.chat-modal-head>button{border:0;background:#F2F6F8;color:#597286;border-radius:10px;width:34px;height:34px;display:grid;place-items:center;cursor:pointer}.chat-create-modal label{font-size:10px;font-weight:900;letter-spacing:.5px;color:#788D9D;margin-top:5px}.chat-create-modal input,.chat-create-modal select{width:100%;box-sizing:border-box;border:1px solid #DCE7EF;border-radius:11px;padding:11px 12px;font:inherit;font-size:12px;color:#18364F;background:#fff}.chat-choice-row{display:flex;gap:8px}.chat-choice-row button{flex:1;border:1px solid #DCE7EF;border-radius:11px;background:#fff;color:#25445B;padding:10px;font-weight:800;cursor:pointer}.chat-choice-row button.selected{border-color:#00A6E2;background:#EAF8FE;color:#087EAC}.chat-create-submit{margin-top:10px;border:0;border-radius:12px;background:#00A6E2;color:#fff;padding:12px;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer}@media(max-width:760px){.chat-shell{display:block!important;height:calc(100dvh - 150px);min-height:480px;max-height:850px}.chat-inbox,.chat-conversation{height:100%;border-radius:18px}.chat-mobile-hidden{display:none!important}.chat-conversation-head{height:64px;flex-basis:64px;padding:0 12px}.chat-back-btn{display:flex}.chat-message-list{padding:12px 10px 16px}.chat-message-row{max-width:94%;gap:6px}.chat-avatar-small{width:28px;height:28px;flex-basis:28px}.chat-bubble{font-size:13px;padding:10px 11px 7px}.chat-composer{padding:9px 9px max(9px,env(safe-area-inset-bottom))}.chat-composer>small{display:none}.chat-inbox-head{padding:17px 15px}.chat-room{padding:13px 10px}.chat-room-icon{width:42px;height:42px;flex-basis:42px}.chat-create-modal{padding:19px;border-radius:20px}.chat-pin-action{opacity:1}}'}</style>
 </section>;
}

function SubscriptionGate({isOwner,teamId,team,authUser,onSignOut}){
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const trialExpired=team?.subscriptionStatus==="trialing";
  async function startCheckout(){
    setLoading(true);setError("");
    try{
      const res=await fetch("/api/create-checkout-session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teamId,email:authUser.email})});
      const data=await res.json();
      if(data.url)window.location.href=data.url;
      else setError(data.error||"Une erreur est survenue. Réessaie dans un instant.");
    }catch(e){setError("Impossible de contacter le service de paiement.");}
    setLoading(false);
  }
  return<div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#E4E5E7",padding:20}}>
    <div style={{background:"#fff",borderRadius:20,padding:34,maxWidth:420,width:"100%",textAlign:"center",boxShadow:"0 8px 32px rgba(0,0,0,0.10)"}}>
      <div style={{width:52,height:52,borderRadius:14,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 18px"}}><CreditCard size={24} color="#00A9E8"/></div>
      <h2 style={{fontSize:19,fontWeight:900,margin:"0 0 8px",color:"#19334C"}}>{trialExpired?"Ton essai gratuit est terminé":"Abonnement inactif"}</h2>
      {isOwner?<>
        <p style={{fontSize:13.5,color:"#6b6b7a",margin:"0 0 22px",lineHeight:1.6}}>Active l'abonnement du club pour continuer à utiliser l'application — 15€/mois, sans engagement, résiliable à tout moment.</p>
        {error&&<p style={{fontSize:12.5,color:"#dc2626",margin:"0 0 12px"}}>{error}</p>}
        <Btn variant="primary" size="lg" style={{width:"100%"}} disabled={loading} onClick={startCheckout}>{loading?"Redirection...":"S'abonner — 15€/mois"}</Btn>
        <button onClick={onSignOut} style={{marginTop:16,background:"none",border:"none",color:"#a0a0ab",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>Se déconnecter</button>
      </>:<>
        <p style={{fontSize:13.5,color:"#6b6b7a",margin:"0 0 22px",lineHeight:1.6}}>L'abonnement de cette équipe n'est plus actif. Contacte le coach principal du compte pour réactiver l'accès à l'application.</p>
        <Btn variant="ghost" style={{width:"100%"}} onClick={onSignOut}>Se déconnecter</Btn>
      </>}
    </div>
  </div>;
}

function NotificationCenter({notifications,onOpen,onMarkAllRead}){
  const unread=notifications.filter(n=>!n.read_at);
  return <div>
    <SectionTitle title="Notifications" subtitle={unread.length?`${unread.length} non lue${unread.length>1?"s":""}`:"Tout est à jour"} action={unread.length>0&&<Btn size="sm" variant="ghost" onClick={onMarkAllRead}>Tout marquer comme lu</Btn>}/>
    {!notifications.length?<EmptyState icon={Bell} title="Aucune notification" body="Les nouveaux messages, entraînements, annonces et rappels apparaîtront ici."/>:
      <div style={{display:"flex",flexDirection:"column",gap:9}}>{notifications.map(n=>{
        const Icon=n.kind==="message"?MessageCircle:n.kind==="training"?CalendarDays:n.kind==="announcement"?Megaphone:n.kind==="attendance_reminder"?ClipboardCheck:Bell;
        return <button key={n.id} onClick={()=>onOpen(n)} style={{width:"100%",display:"flex",gap:12,alignItems:"flex-start",padding:15,borderRadius:15,border:"1px solid #E8EDF2",background:n.read_at?"#fff":"#F1F8FC",textAlign:"left",cursor:"pointer",fontFamily:"inherit"}}>
          <span style={{width:38,height:38,flexShrink:0,borderRadius:12,background:"#E6F4FA",color:"#1687B8",display:"flex",alignItems:"center",justifyContent:"center"}}><Icon size={18}/></span>
          <span style={{flex:1,minWidth:0}}><span style={{display:"flex",alignItems:"center",gap:7}}><b style={{fontSize:13.5,color:"#19334C"}}>{n.title}</b>{!n.read_at&&<i style={{width:7,height:7,borderRadius:"50%",background:"#00A9E8",flexShrink:0}}/>}</span><span style={{display:"block",fontSize:12.5,color:"#64748B",lineHeight:1.5,marginTop:4}}>{n.body}</span><span style={{display:"block",fontSize:10.5,color:"#94A3B8",marginTop:6}}>{new Date(n.created_at).toLocaleString("fr-BE",{dateStyle:"medium",timeStyle:"short"})}</span></span>
          <ChevronRight size={16} color="#94A3B8"/>
        </button>;
      })}</div>}
  </div>;
}


function urlBase64ToUint8Array(base64String){
  const padding="=".repeat((4-base64String.length%4)%4);
  const base64=(base64String+padding).replace(/-/g,"+").replace(/_/g,"/");
  const raw=window.atob(base64);
  return Uint8Array.from([...raw].map(char=>char.charCodeAt(0)));
}

function FloatingNotificationBell({notifications,onOpen,teamId,session,player,accessCode}){
  const[open,setOpen]=useState(false);
  const[toast,setToast]=useState(null);
  const[pushState,setPushState]=useState("idle");
  const[pushMessage,setPushMessage]=useState("");
  const seenRef=useRef(null);
  const unread=notifications.filter(n=>!n.read_at);
  useEffect(()=>{if(!("serviceWorker" in navigator))return;navigator.serviceWorker.getRegistration("/").then(reg=>reg?.pushManager.getSubscription()).then(sub=>{if(sub)setPushState("enabled");}).catch(()=>{});},[]);
  useEffect(()=>{
    const ids=new Set(notifications.map(n=>String(n.id)));
    if(seenRef.current===null){seenRef.current=ids;return;}
    const fresh=notifications.find(n=>!n.read_at&&!seenRef.current.has(String(n.id)));
    seenRef.current=ids;
    if(fresh){
      setToast(fresh);
      const timer=setTimeout(()=>setToast(current=>current?.id===fresh.id?null:current),6500);
      return()=>clearTimeout(timer);
    }
  },[notifications]);
  const iconFor=n=>n?.kind==="message"?MessageCircle:n?.kind==="training"?CalendarDays:n?.kind==="announcement"?Megaphone:n?.kind==="attendance_reminder"?ClipboardCheck:n?.kind==="attendance_summary"?ClipboardCheck:Bell;
  const openNotification=n=>{setToast(null);setOpen(false);onOpen(n);};
  async function enablePush(){
    try{
      setPushState("working");setPushMessage("");
      const vapidKey=import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if(!vapidKey) throw new Error("La clé publique push n'est pas encore configurée.");
      if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)) throw new Error("Ce navigateur ne prend pas en charge les notifications push.");
      if(!teamId||!session) throw new Error("Connecte-toi à ton équipe avant d'activer les notifications.");
      if(session.role==="player"&&!player?.pin) throw new Error("Le profil joueuse n'est pas chargé. Reconnecte-toi puis réessaie.");
      const permission=await Notification.requestPermission();
      if(permission!=="granted") throw new Error("Autorisation refusée dans les réglages du navigateur.");
      const registration=await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription) subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(vapidKey)});
      const{error}=await supabase.functions.invoke("my11-push",{body:{
        action:"subscribe",team_id:teamId,role:session.role,player_id:player?.id||null,
        player_pin:player?.pin||null,access_code:accessCode||null,subscription:subscription.toJSON()
      }});
      if(error) throw error;
      setPushState("enabled");setPushMessage("Notifications activées sur cet appareil.");
    }catch(error){
      setPushState("error");setPushMessage(error?.message||"Impossible d'activer les notifications.");
    }
  }
  async function disablePush(){
    try{
      setPushState("working");setPushMessage("");
      const registration=await navigator.serviceWorker.getRegistration("/");
      const subscription=await registration?.pushManager.getSubscription();
      if(subscription){
        const{error}=await supabase.functions.invoke("my11-push",{body:{
          action:"unsubscribe",team_id:teamId,role:session.role,player_id:player?.id||null,
          player_pin:player?.pin||null,access_code:accessCode||null,endpoint:subscription.endpoint
        }});
        if(error)throw error;
        await subscription.unsubscribe();
      }
      setPushState("idle");setPushMessage("Notifications désactivées sur cet appareil.");
    }catch(error){setPushState("error");setPushMessage(error?.message||"Impossible de désactiver les notifications.");}
  }
  return <div className="notification-dock" style={{position:"fixed",right:22,bottom:"calc(18px + env(safe-area-inset-bottom, 0px))",zIndex:150,display:"flex",flexDirection:"column",alignItems:"flex-end",gap:10,fontFamily:"inherit"}}>
    {toast&&!open&&<button onClick={()=>openNotification(toast)} style={{width:"min(340px,calc(100vw - 32px))",display:"flex",gap:11,alignItems:"flex-start",padding:"13px 15px",borderRadius:16,border:"1px solid #DCE7EF",background:"#fff",boxShadow:"0 12px 36px rgba(20,45,65,.18)",textAlign:"left",cursor:"pointer",color:"#19334C"}}>
      <span style={{width:34,height:34,borderRadius:11,background:"#E8F6FC",color:"#1687B8",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{React.createElement(iconFor(toast),{size:17})}</span>
      <span style={{minWidth:0,flex:1}}><b style={{display:"block",fontSize:12.5,marginBottom:3}}>{toast.title}</b><span style={{fontSize:12,color:"#64748B",lineHeight:1.4,display:"block"}}>{toast.body}</span></span>
      <span onClick={e=>{e.stopPropagation();setToast(null);}} style={{fontSize:17,color:"#94A3B8",lineHeight:1}}>×</span>
    </button>}
    {open&&<div style={{width:"min(360px,calc(100vw - 32px))",maxHeight:"min(520px,70vh)",overflow:"hidden",borderRadius:18,border:"1px solid #E2E8F0",background:"#fff",boxShadow:"0 16px 48px rgba(20,45,65,.2)",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",borderBottom:"1px solid #EEF2F6"}}>
        <div><b style={{fontSize:14,color:"#19334C"}}>Notifications</b><div style={{fontSize:11,color:"#8291A1",marginTop:2}}>{unread.length?unread.length+" non lue"+(unread.length>1?"s":""):"Tout est à jour"}</div></div>
        <button onClick={()=>setOpen(false)} aria-label="Fermer" style={{border:0,background:"#F3F6F8",borderRadius:9,width:29,height:29,fontSize:18,color:"#64748B",cursor:"pointer"}}>×</button>
      </div>
      <div style={{padding:"12px 14px",borderBottom:"1px solid #EEF2F6",background:"#FAFCFD"}}>
        <button onClick={pushState==="enabled"?disablePush:enablePush} disabled={pushState==="working"} style={{width:"100%",padding:"10px 12px",border:0,borderRadius:11,background:pushState==="enabled"?"#E8F7EF":"#19334C",color:pushState==="enabled"?"#18794E":"#fff",fontWeight:700,fontSize:12,cursor:"pointer",opacity:pushState==="working"?0.7:1}}>
          {pushState==="working"?"Patiente…":pushState==="enabled"?"Désactiver les notifications sur cet appareil":"Activer les notifications sur cet appareil"}
        </button>
        {pushMessage&&<div style={{fontSize:11,color:pushState==="error"?"#B42318":"#64748B",marginTop:7,lineHeight:1.4}}>{pushMessage}</div>}
        <div style={{fontSize:10.5,color:"#8291A1",marginTop:6}}>Autorise les notifications dans ton navigateur pour recevoir les alertes même lorsque My Eleven est fermé.</div>
      </div>
      <div style={{overflowY:"auto",padding:9}}>
        {!notifications.length?<div style={{padding:24,textAlign:"center",fontSize:12,color:"#8291A1"}}>Aucune notification pour le moment.</div>:notifications.slice(0,12).map(n=>{
          const Icon=iconFor(n);
          return <button key={n.id} onClick={()=>openNotification(n)} style={{width:"100%",display:"flex",gap:10,alignItems:"flex-start",padding:"11px 9px",border:0,borderRadius:12,background:n.read_at?"#fff":"#F1F8FC",textAlign:"left",cursor:"pointer",marginBottom:3}}>
            <span style={{width:32,height:32,flexShrink:0,borderRadius:10,background:"#E6F4FA",color:"#1687B8",display:"flex",alignItems:"center",justifyContent:"center"}}><Icon size={16}/></span>
            <span style={{flex:1,minWidth:0}}><span style={{display:"flex",alignItems:"center",gap:6}}><b style={{fontSize:12.5,color:"#19334C"}}>{n.title}</b>{!n.read_at&&<i style={{width:6,height:6,borderRadius:9,background:"#00A9E8",flexShrink:0}}/>}</span><span style={{display:"block",fontSize:11.5,color:"#64748B",lineHeight:1.4,marginTop:3}}>{n.body}</span><span style={{display:"block",fontSize:10,color:"#94A3B8",marginTop:5}}>{new Date(n.created_at).toLocaleString("fr-BE",{dateStyle:"short",timeStyle:"short"})}</span></span>
          </button>;
        })}
      </div>
      <button onClick={()=>{setOpen(false);onOpen({target_page:"notifications",read_at:"seen"});}} style={{border:0,borderTop:"1px solid #EEF2F6",background:"#FAFCFD",padding:12,fontSize:12,fontWeight:700,color:"#1687B8",cursor:"pointer"}}>Voir toutes les notifications</button>
    </div>}
    <button onClick={()=>{setOpen(v=>!v);setToast(null);}} aria-label="Ouvrir les notifications" title="Notifications" style={{position:"relative",width:54,height:54,borderRadius:18,border:"1px solid rgba(255,255,255,.2)",background:"#19334C",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:"0 8px 26px rgba(20,45,65,.25)"}}>
      <Bell size={22}/>
      {unread.length>0&&<span style={{position:"absolute",top:-5,right:-5,minWidth:20,height:20,padding:"0 5px",borderRadius:99,background:"#E5484D",color:"#fff",fontSize:10,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",border:"2px solid #fff"}}>{unread.length>99?"99+":unread.length}</span>}
    </button>
  </div>;
}
function App(){
  const[loaded,setLoaded]=useState(false);
  const[authUser,setAuthUser]=useState(null);        // Supabase auth user (staff only)
  const[isGuest,setIsGuest]=useState(false);          // joueur arrivé via code, sans compte
  const[entryMode,setEntryMode]=useState("login");    // login | invite | player (écran pré-connexion)
  const[passwordRecovery,setPasswordRecovery]=useState(false);
  const[myTeams,setMyTeams]=useState([]);             // équipes accessibles à ce compte
  const[teamId,setTeamId]=useState(null);             // équipe actuellement sélectionnée
  const[teamProfile,setTeamProfile]=useState(null);   // {name,category,coachPin,...} de l'équipe sélectionnée
  const[state,setState]=useState(initialState);
  const[session,setSession]=useState(null);          // {role, playerId?}
  const[page,setPage]=useState("dashboard");
  const[mobileOpen,setMobileOpen]=useState(false);
  const[dbError,setDbError]=useState("");
  const[notifications,setNotifications]=useState([]);
  useEffect(()=>{if(!dbError)return;const t=setTimeout(()=>setDbError(""),6000);return()=>clearTimeout(t);},[dbError]);
  async function refreshNotifications(){
    if(!teamId||!session)return;
    const player=session.role==="player"?state.players.find(p=>p.id===session.playerId):null;
    if(session.role==="player"&&!player?.pin)return;
    const{data,error}=await supabase.rpc("my11_notifications_list",{p_team_id:teamId,p_player_id:player?.id||null,p_player_pin:player?.pin||null,p_access_code:teamProfile?.playerAccessCode||null});
    if(error){console.warn("Notifications:",error.message);return;}
    setNotifications(Array.isArray(data)?data:[]);
  }
  useEffect(()=>{
    if(!teamId||!session){setNotifications([]);return;}
    refreshNotifications();
    const timer=setInterval(refreshNotifications,30000);
    return()=>clearInterval(timer);
  },[teamId,session?.role,session?.playerId,teamProfile?.playerAccessCode,state.players]);
  async function markNotificationRead(id){
    const player=session?.role==="player"?state.players.find(p=>p.id===session.playerId):null;
    const{error}=await supabase.rpc("my11_notifications_mark_read",{p_team_id:teamId,p_notification_id:id,p_player_id:player?.id||null,p_player_pin:player?.pin||null,p_access_code:teamProfile?.playerAccessCode||null});
    if(error){setDbError("Impossible de mettre à jour cette notification.");return;}
    await refreshNotifications();
  }
  async function markAllNotificationsRead(){
    const unread=notifications.filter(n=>!n.read_at);
    for(const n of unread) await markNotificationRead(n.id);
  }
  const{logo:clubLogo,setLogo:setClubLogo}=useClubLogo(teamProfile, teamId, (updated)=>{
    setTeamProfile(updated);
    setMyTeams(list=>list.map(t=>t.id===teamId?{...t,...updated}:t));
  });

  async function loadTeamData(tid){
    const[trainings,players,weeklyGoals,kmData,collectiveGoal,attendance,vacations,sessions,challenges,challengeCompletions,matches,matchEvents,announcements,timeTrials,objectiveHistory,manualBadges,lineups,convocations]=await Promise.all([
      db.getTrainings(tid),db.getPlayers(tid),db.getWeeklyGoals(tid),db.getKmLogs(tid),
      db.getCollectiveGoal(tid),db.getAttendance(),db.getVacations(),db.getSessions(tid),
      db.getChallenges(tid),db.getChallengeCompletions(),db.getMatches(tid),db.getMatchEvents(),
      db.getAnnouncements(tid),db.getTimeTrials(tid),db.getObjectiveHistory(tid),db.getManualBadges(tid),
      db.getLineups(tid),db.getConvocations(tid),
    ]);
    const wk=weekKey(0);
    const finalGoals=weeklyGoals.length?weeklyGoals:[{week:wk,targetKm:10}];
    if(!weeklyGoals.length)db.setWeeklyGoal(wk,10,tid);
    setState({trainings,players,weeklyGoals:finalGoals,kmLogs:kmData.logs,kmProofs:kmData.proofs,collectiveGoal,attendanceConfirm:attendance.confirm,attendanceReasons:attendance.reasons,vacations,sessions,challenges,challengeCompletions,matches,matchEvents,announcements,timeTrials,objectiveHistory,manualBadges,lineups,convocations});
  }

  // Sélectionne une équipe déjà connue localement (staff) — accès direct, plus de PIN
  async function selectTeam(id,teamsList,userIdOverride){
    const list=teamsList||myTeams;
    const t=list.find(x=>x.id===id);
    if(!t)return;
    const uidUser=userIdOverride||authUser?.id;
    setTeamId(id);
    setTeamProfile(t);
    if(uidUser)saveSelectedTeamId(uidUser,id);
    // Après l'authentification email/mot de passe, demander le PIN de l'équipe.
    // Le rattachement à une équipe ne doit jamais nécessiter un code d'invitation
    // pour un propriétaire déjà reconnu.
    setSession(null);
    setPage("dashboard");
    await loadTeamData(id);
  }

  // Après création ou adhésion à une équipe (TeamPicker) : recharge la liste puis sélectionne
  async function handleTeamChanged(id){
    if(!authUser)return;
    const teams=await fetchMyTeams(authUser.id);
    setMyTeams(teams);
    await selectTeam(id,teams);
  }

  // Un joueur/joueuse rejoint via un code d'invitation, sans compte Supabase
  async function handleGuestJoin(tid,sessionObj){
    const{data}=await supabase.from("teams").select("*").eq("id",tid).maybeSingle();
    if(data)setTeamProfile(mapTeamRow(data,"guest"));
    setTeamId(tid);
    setSession(sessionObj);
    setIsGuest(true);
    setEntryMode("login");
    saveGuestSession({teamId:tid,session:sessionObj});
    setPage("dashboard");
    await loadTeamData(tid);
    setLoaded(true);
  }

  // Un membre du staff (T2/délégué) crée son compte ou se connecte puis rejoint via un code
  async function handleStaffInviteAuth(user,{code,label,name}){
    setAuthUser(user);
    const res=await redeemInviteCode(user.id,user.email,name,code,label);
    if(res.error){setLoaded(true);return{error:res.error};}
    const teams=await fetchMyTeams(user.id);
    setMyTeams(teams);
    await selectTeam(res.teamId,teams,user.id);
    setEntryMode("login");
    setLoaded(true);
  }

  // ── On mount: check existing Supabase auth session, sinon session invité persistée ──
  useEffect(()=>{
    supabase.auth.getSession().then(async({data:{session:s}})=>{
      if(s?.user){
        setAuthUser(s.user);
        const teams=await fetchMyTeams(s.user.id);
        setMyTeams(teams);
        // Toujours laisser le coach choisir son équipe après connexion,
        // même si une équipe avait été sélectionnée lors d'une session précédente.
        setTeamId(null);
        setTeamProfile(null);
        setSession(null);
      }else{
        const g=loadGuestSession();
        if(g){
          const{data}=await supabase.from("teams").select("*").eq("id",g.teamId).maybeSingle();
          if(data){
            setTeamProfile(mapTeamRow(data,"guest"));
            setTeamId(g.teamId);
            setSession(g.session);
            setIsGuest(true);
            await loadTeamData(g.teamId);
          }else{
            saveGuestSession(null);
          }
        }
      }
      setLoaded(true);
    });
    const{data:{subscription}}=supabase.auth.onAuthStateChange(async(event,s)=>{
      if(event==="SIGNED_OUT"){setAuthUser(null);setMyTeams([]);setTeamId(null);setTeamProfile(null);setSession(null);setState(initialState);}
      if(event==="PASSWORD_RECOVERY"){setPasswordRecovery(true);}
    });
    return()=>subscription.unsubscribe();
  },[]);

  // ── Handle return from Stripe Checkout: poll briefly for webhook update ──
  useEffect(()=>{
    if(!authUser||!teamId)return;
    const params=new URLSearchParams(window.location.search);
    if(params.get("checkout")!=="success")return;
    window.history.replaceState({},"","/");
    let tries=0;
    const interval=setInterval(async()=>{
      tries++;
      const teams=await fetchMyTeams(authUser.id);
      const t=teams.find(x=>x.id===teamId);
      if(t){setTeamProfile(t);setMyTeams(teams);}
      if((t&&isSubscriptionActive(t))||tries>=6)clearInterval(interval);
    },1500);
    return()=>clearInterval(interval);
  },[authUser,teamId]);

  // Called after successful Supabase login/register (compte staff classique)
  async function handleAuth(user){
    setAuthUser(user);
    const teams=await fetchMyTeams(user.id);
    setMyTeams(teams);
    // Après identification, afficher systématiquement les équipes rattachées
    // au compte afin que le coach choisisse celle qu'il souhaite ouvrir.
    setTeamId(null);
    setTeamProfile(null);
    setSession(null);
    setLoaded(true);
  }

  function patch(key,updater,dbCall){
    let prevValue;
    setState(prev=>{prevValue=prev[key];const next=typeof updater==="function"?updater(prevValue):updater;return{...prev,[key]:next};});
    if(dbCall)dbCall().then(r=>{
      if(r&&r.error){
        console.error("DB error on",key,":",r.error.message);
        setState(cur=>({...cur,[key]:prevValue}));
        setDbError(`Échec de l'enregistrement (${r.error.message||"erreur inconnue"}) — la modification a été annulée.`);
      }
    }).catch(e=>{
      console.error("DB exception:",e);
      setState(cur=>({...cur,[key]:prevValue}));
      setDbError(`Échec de l'enregistrement (${e?.message||"erreur inconnue"}) — la modification a été annulée.`);
    });
  }

  const actions=useMemo(()=>({
    addTraining:(d)=>{const id=uid("tr");patch("trainings",l=>[...l,{id,...d}],()=>db.addTraining({...d,id},teamId));},
    addRecurringTrainings:(d)=>{
      const rows=d.dates.map(date=>({id:uid("tr"),date,time:d.time,field:d.field,address:d.address,info:d.info,gear:d.gear,recurringId:d.recurringId}));
      patch("trainings",l=>[...l,...rows],()=>db.addTrainingsBulk(rows,teamId));
    },
    updateTraining:(t)=>patch("trainings",l=>l.map(x=>x.id===t.id?t:x),()=>db.updateTraining(t)),
    deleteTraining:(id)=>patch("trainings",l=>l.filter(x=>x.id!==id),()=>db.deleteTraining(id)),
    deleteRecurringSeries:(recurringId,fromDate)=>patch("trainings",l=>l.filter(x=>!(x.recurringId===recurringId&&x.date>=fromDate)),()=>db.deleteRecurringSeries(recurringId,fromDate)),
    setAttendanceStatus:(tid,pid,status,reason)=>{
      const k=`${tid}_${pid}`;
      let prevConfirm,prevReason;
      setState(prev=>{
        prevConfirm=prev.attendanceConfirm;prevReason=prev.attendanceReasons;
        const nc={...prev.attendanceConfirm};const nr={...prev.attendanceReasons};
        if(status===undefined)delete nc[k];else nc[k]=status;
        if(status==="absent"&&reason)nr[k]=reason;else delete nr[k];
        return{...prev,attendanceConfirm:nc,attendanceReasons:nr};
      });
      db.setAttendanceStatus(tid,pid,status,reason).then(r=>{
        if(r&&r.error){setState(cur=>({...cur,attendanceConfirm:prevConfirm,attendanceReasons:prevReason}));setDbError(`Échec de l'enregistrement (${r.error.message||"erreur inconnue"}) — la modification a été annulée.`);}
      }).catch(e=>{setState(cur=>({...cur,attendanceConfirm:prevConfirm,attendanceReasons:prevReason}));setDbError(`Échec de l'enregistrement (${e?.message||"erreur inconnue"}) — la modification a été annulée.`);});
    },
    confirmAttendance:(tid,status,reason)=>{
      const pid=session?.playerId;const k=`${tid}_${pid}`;
      let prevConfirm,prevReason;
      setState(prev=>{
        prevConfirm=prev.attendanceConfirm;prevReason=prev.attendanceReasons;
        const nc={...prev.attendanceConfirm,[k]:status};const nr={...prev.attendanceReasons};
        if(status==="absent"&&reason)nr[k]=reason;else delete nr[k];
        return{...prev,attendanceConfirm:nc,attendanceReasons:nr};
      });
      db.setAttendanceStatus(tid,pid,status,reason).then(r=>{
        if(r&&r.error){setState(cur=>({...cur,attendanceConfirm:prevConfirm,attendanceReasons:prevReason}));setDbError(`Échec de l'enregistrement (${r.error.message||"erreur inconnue"}) — la modification a été annulée.`);}
      }).catch(e=>{setState(cur=>({...cur,attendanceConfirm:prevConfirm,attendanceReasons:prevReason}));setDbError(`Échec de l'enregistrement (${e?.message||"erreur inconnue"}) — la modification a été annulée.`);});
    },
    addPlayer:(d)=>{const id=uid("p");patch("players",l=>[...l,{id,...d}],()=>db.addPlayer({...d,id},teamId));},
    updatePlayer:(p)=>patch("players",l=>l.map(x=>x.id===p.id?p:x),()=>db.updatePlayer(p)),
    deletePlayer:(id)=>patch("players",l=>l.filter(x=>x.id!==id),()=>db.deletePlayer(id)),
    setWeeklyGoal:(week,targetKm)=>patch("weeklyGoals",l=>{const i=l.findIndex(g=>g.week===week);if(i>=0){const n=[...l];n[i]={...n[i],targetKm};return n;}return[...l,{week,targetKm}];},()=>db.setWeeklyGoal(week,targetKm,teamId)),
    addKm:(week,pid,km,proof)=>{
      patch("kmLogs",logs=>({...logs,[`${week}_${pid}`]:km}));
      if(proof!==undefined)patch("kmProofs",p=>({...p,[`${week}_${pid}`]:proof}));
      db.addKm(week,pid,km,proof,teamId).then(r=>{if(r&&r.error)setDbError(`Échec de l'enregistrement (${r.error.message||"erreur inconnue"}).`);}).catch(()=>{});
    },
    setCollectiveTarget:(t)=>patch("collectiveGoal",{targetKm:t},()=>db.setCollectiveTarget(t,teamId)),
    addVacation:(d)=>{const id=uid("v");patch("vacations",l=>[...l,{id,...d}],()=>db.addVacation({...d,id}));},
    deleteVacation:(id)=>patch("vacations",l=>l.filter(x=>x.id!==id),()=>db.deleteVacation(id)),
    addSession:(d)=>{const id=uid("s");patch("sessions",l=>[...l,{id,...d}],()=>db.addSession({...d,id},teamId));},
    updateSession:(s)=>patch("sessions",l=>l.map(x=>x.id===s.id?s:x),()=>db.updateSession(s)),
    deleteSession:(id)=>patch("sessions",l=>l.filter(x=>x.id!==id),()=>db.deleteSession(id)),
    addChallenge:(d)=>{const id=uid("c");patch("challenges",l=>[...l,{id,...d}],()=>db.addChallenge({...d,id},teamId));},
    deleteChallenge:(id)=>{patch("challenges",l=>l.filter(x=>x.id!==id));patch("challengeCompletions",l=>l.filter(x=>x.challengeId!==id),()=>db.deleteChallenge(id));},
    toggleChallengeCompletion:(cid,pid)=>patch("challengeCompletions",l=>{const e=l.some(c=>c.challengeId===cid&&c.playerId===pid);return e?l.filter(c=>!(c.challengeId===cid&&c.playerId===pid)):[...l,{challengeId:cid,playerId:pid}];},()=>db.toggleChallengeCompletion(cid,pid)),
    addMatch:(d)=>{const id=d.id||uid("m");patch("matches",l=>[...l,{id,...d}],()=>db.addMatch({...d,id},teamId));},
    updateMatch:(m)=>patch("matches",l=>l.map(x=>x.id===m.id?m:x),()=>db.updateMatch(m)),
    deleteMatch:(id)=>{patch("matches",l=>l.filter(x=>x.id!==id));patch("matchEvents",l=>l.filter(x=>x.matchId!==id),()=>db.deleteMatch(id));},
    addMatchEvent:(d)=>{const id=uid("ev");patch("matchEvents",l=>[...l,{id,...d}],()=>db.addMatchEvent({...d,id}));},
    deleteMatchEvent:(id)=>patch("matchEvents",l=>l.filter(x=>x.id!==id),()=>db.deleteMatchEvent(id)),
    saveLineup:(matchId,playerIds,formation)=>patch("lineups",l=>({...l,[matchId]:playerIds,[matchId+"_formation"]:formation||"4-4-2"}),()=>db.saveLineup(matchId,playerIds,formation,teamId)),
    saveConvocation:(matchId,d)=>patch("convocations",c=>({...c,[matchId]:d}),()=>db.saveConvocation(matchId,d,teamId)),
    addAnnouncement:(d)=>{const id=uid("an");patch("announcements",l=>[{id,...d},...l],()=>db.addAnnouncement({...d,id},teamId));},
    updateAnnouncement:(a)=>patch("announcements",l=>l.map(x=>x.id===a.id?a:x),()=>db.updateAnnouncement(a)),
    deleteAnnouncement:(id)=>patch("announcements",l=>l.filter(x=>x.id!==id),()=>db.deleteAnnouncement(id)),
    setAnnouncementPinned:(id,isPinned)=>patch("announcements",l=>l.map(x=>x.id===id?{...x,isPinned}:x),()=>db.setAnnouncementPinned(id,isPinned)),
    addTimeTrial:(playerId,d)=>{const id=uid("tt");patch("timeTrials",l=>[...l,{id,playerId,...d}],()=>db.addTimeTrial({id,playerId,...d},teamId));},
    deleteTimeTrial:(id)=>patch("timeTrials",l=>l.filter(x=>x.id!==id),()=>db.deleteTimeTrial(id)),
    approveTimeTrial:(id)=>patch("timeTrials",l=>l.map(x=>x.id===id?{...x,status:"approved"}:x),()=>db.approveTimeTrial(id)),
    awardBadge:(playerId,badgeKey)=>patch("manualBadges",l=>[...l,{playerId,badgeKey}],()=>db.addManualBadge(playerId,badgeKey,teamId)),
    revokeBadge:(playerId,badgeKey)=>patch("manualBadges",l=>l.filter(m=>!(m.playerId===playerId&&m.badgeKey===badgeKey)),()=>db.removeManualBadge(playerId,badgeKey)),
    rejectTimeTrial:(id)=>patch("timeTrials",l=>l.filter(x=>x.id!==id),()=>db.deleteTimeTrial(id)),
    addObjective:(playerId,targetSeconds)=>{const id=uid("obj");patch("objectiveHistory",l=>[...l,{id,playerId,targetSeconds,setAt:new Date().toISOString(),achievedAt:null,achievedTimeSeconds:null}],()=>db.addObjective({id,playerId,targetSeconds},teamId));},
    markObjectiveAchieved:(objId,achievedTimeSeconds)=>patch("objectiveHistory",l=>l.map(o=>o.id===objId?{...o,achievedAt:new Date().toISOString(),achievedTimeSeconds}:o),()=>db.markObjectiveAchieved(objId,achievedTimeSeconds)),
    setAiMessage:(playerId,message,dateStr)=>patch("players",l=>l.map(p=>p.id===playerId?{...p,aiMessage:message,aiMessageDate:dateStr}:p),()=>db.setAiMessage(playerId,message,dateStr)),
  }),[teamId,session]);

  function handleSwitchTeam(){setSession(null);setTeamId(null);setTeamProfile(null);setPage("dashboard");}
  async function handleDeleteTeam(){
    const deletedId=teamId;
    const remaining=myTeams.filter(t=>t.id!==deletedId);
    setMyTeams(remaining);
    if(authUser)saveSelectedTeamId(authUser.id,null);
    setSession(null);setTeamId(null);setTeamProfile(null);setState(initialState);setPage("dashboard");
  }
  async function handleSignOut(){
    if(isGuest){
      saveGuestSession(null);
      setIsGuest(false);setTeamId(null);setTeamProfile(null);setSession(null);setState(initialState);setPage("dashboard");
      return;
    }
    await supabase.auth.signOut().catch(()=>{});
    setAuthUser(null);setMyTeams([]);setTeamId(null);setTeamProfile(null);setSession(null);setState(initialState);
  }

  // Recovery de mot de passe : prioritaire sur tout le reste
  if(passwordRecovery)return(<><GlobalStyles/><ResetPasswordScreen onDone={()=>{setPasswordRecovery(false);setAuthUser(null);setMyTeams([]);setTeamId(null);setTeamProfile(null);setSession(null);setState(initialState);}}/></>);

  // Loading spinner
  if(!loaded)return(<><GlobalStyles/><div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f7f9"}}><div style={{width:36,height:36,borderRadius:9,background:"#19334C",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 16px rgba(0,0,0,0.25)"}}><Shield size={17} color="#00A9E8"/></div></div></>);

  // Step 1 : pas connecté et pas invité → connexion staff, code staff, ou espace joueur
  if(!authUser&&!isGuest){
    return(<><GlobalStyles/>{entryMode==="invite"
      ? <InviteEntryScreen onBack={()=>setEntryMode("login")} onStaffAuth={handleStaffInviteAuth} onGuestJoin={handleGuestJoin}/>
      : entryMode==="player"
      ? <PlayerLoginEntry onBack={()=>setEntryMode("login")} onGuestJoin={handleGuestJoin}/>
      : <AuthScreen onAuth={handleAuth} onWantInvite={()=>setEntryMode("invite")} onWantPlayerLogin={()=>setEntryMode("player")}/>
    }</>);
  }

  // Step 2 : staff connecté mais aucune équipe choisie → créer / rejoindre
  if(authUser&&!teamId){
    return(<><GlobalStyles/><TeamPicker teams={myTeams} authUser={authUser} onSelect={id=>selectTeam(id)} onChanged={handleTeamChanged} onSignOut={handleSignOut}/></>);
  }

  const myMembership=myTeams.find(t=>t.id===teamId);
  const isOwner=!isGuest&&myMembership?.role==="owner";

  // Step 3 : abonnement de l'équipe actif (essai ou payant)
  if(!isSubscriptionActive(teamProfile))return(<><GlobalStyles/><SubscriptionGate isOwner={isOwner} teamId={teamId} team={teamProfile} authUser={authUser} onSignOut={handleSignOut}/></>);

  // Filet de sécurité : évite un plantage (page blanche) si un rendu
  // transitoire survient avec une équipe chargée mais pas encore de session
  if(!session)return(<><GlobalStyles/><StaffPinScreen team={teamProfile} onUnlock={setSession} onSignOut={handleSignOut}/></>);

  const currentPlayer=session.role==="player"?state.players.find(p=>p.id===session.playerId):null;
  const role=session.role;

  const pageMap={
    settings:role==="coach"?<SettingsPage
      team={teamProfile}
      teamId={teamId}
      isOwner={isOwner}
      authUser={authUser}
      memberName={myMembership?.memberName}
      onTeamUpdate={async(updated)=>{
        setTeamProfile(updated);
        setMyTeams(list=>list.map(t=>t.id===teamId?{...t,...updated}:t));
        if(teamId)await updateTeamProfile(teamId,updated);
      }}
      onMemberNameUpdate={async(newName)=>{
        setMyTeams(list=>list.map(t=>t.id===teamId?{...t,memberName:newName}:t));
        if(teamId&&authUser)await updateMemberName(teamId,authUser.id,newName);
      }}
      onSignOut={handleSignOut}
      onTeamDeleted={handleDeleteTeam}
      session={session}
      currentPlayer={currentPlayer}
      accessCode={teamProfile?.playerAccessCode}
    />:<PlayerSettingsPage teamId={teamId} session={session} player={currentPlayer} accessCode={teamProfile?.playerAccessCode}/>,
    profile:role==="coach"?<CoachProfile authUser={authUser} name={myMembership?.memberName} state={state}/>:<PlayerSelfProfile player={currentPlayer} actions={actions}/>,
    dashboard:<DashboardPage role={role} currentPlayer={currentPlayer} state={state} goTo={setPage}/>,
    matches:<MatchesPage role={role} currentPlayer={currentPlayer} state={state} actions={actions} teamId={teamId} clubLogo={clubLogo} teamName={teamProfile?.name} seasonLabel={teamProfile?.seasonLabel} teamAccessCode={teamProfile?.playerAccessCode}/>,
    standings:/hensies/i.test(teamProfile?.name||"")?<LeagueStandings teamName={teamProfile?.name}/>:<div style={{padding:20,color:"#8295A4"}}>Ce classement est réservé à l'équipe RUS Hensies.</div>,
    chat:<CommunicationPage teamId={teamId} team={teamProfile} role={role} currentPlayer={currentPlayer} memberName={myMembership?.memberName}/>,
    notifications:<NotificationCenter notifications={notifications} onOpen={n=>{if(!n.read_at)markNotificationRead(n.id);setPage(n.target_page||"dashboard");}} onMarkAllRead={markAllNotificationsRead}/>,
    calendar:<CalendarPage role={role} currentPlayer={currentPlayer} state={state} actions={actions}/>,
    announcements:<AnnouncementsPage role={role} state={state} actions={actions}/>,
    career:role==="coach"?<CareerListPage state={state} actions={actions}/>:<CareerSoloPage currentPlayer={currentPlayer} state={state} actions={actions}/>,
    physical:<PhysicalPage role={role} currentPlayer={currentPlayer} state={state} actions={actions} teamId={teamId}/>,
    collective:<CollectivePage role={role} state={state} actions={actions}/>,
    roster:<RosterPage state={state} actions={actions} teamId={teamId} isOwner={isOwner} authUser={authUser} coachPin={teamProfile?.coachPin} role={role}/>,
    vacations:<VacationsPage role={role} currentPlayer={currentPlayer} state={state} actions={actions}/>,
    attendance:<AttendancePage role={role} currentPlayer={currentPlayer} state={state} actions={actions}/>,
    sessions:role==="coach"?<SessionsPage state={state} actions={actions}/>:null,
    challenges:<ChallengesPage role={role} currentPlayer={currentPlayer} state={state} actions={actions}/>,
    documents:<DocumentCenter client={supabase} teamId={teamId} role={role} currentPlayer={currentPlayer} players={state.players} accessCode={teamProfile?.playerAccessCode}/>,
  };
  const allNav=[...NAV_COACH,...NAV_PLAYER];

  const allNavItems=[...NAV_COACH,...NAV_PLAYER];
  const activeLabel=allNavItems.find(i=>i.id===page)?.label||(page==="notifications"?"Notifications":"");

  return(
    <>
      <GlobalStyles/>
      <div className="app-shell">
        <Sidebar role={role} currentPlayer={currentPlayer} page={page}
          setPage={p=>{if(p==="chat"||p==="announcements"){const kind=p==="chat"?"message":"announcement";notifications.filter(n=>n.kind===kind&&!n.read_at).forEach(n=>markNotificationRead(n.id));}setPage(p);setMobileOpen(false);}}
          onSignOut={handleSignOut} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}
          clubLogo={clubLogo} onLogoChange={setClubLogo} currentTeam={teamProfile}
          teamsCount={myTeams.length} onSwitchTeam={handleSwitchTeam}
          memberName={myMembership?.memberName} memberLabel={myMembership?.label}
          unreadChatCount={notifications.filter(n=>n.kind==="message"&&!n.read_at).length}
          unreadAnnouncementCount={notifications.filter(n=>n.kind==="announcement"&&!n.read_at).length}
        />
        <div className="main-panel">
          <div className="mobile-topbar">
            <button onClick={()=>setMobileOpen(true)} style={{background:"#f4f4f6",border:"none",borderRadius:9,width:34,height:34,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><Menu size={15} color="#172B40"/></button>
            <p style={{fontWeight:800,fontSize:15,color:"#19334C",flex:1,textAlign:"center",letterSpacing:-0.3}}>{activeLabel}</p>
            <div style={{width:34}}/>
          </div>
          <MainHeader
            currentTeam={teamProfile} currentPlayer={currentPlayer} role={role}
            clubLogo={clubLogo} page={page} allNav={allNavItems}
            onGoSettings={()=>setPage("settings")}
            onGoProfile={()=>setPage("profile")}
            onSignOut={handleSignOut}
            memberFirstName={myMembership?.memberName?.split(" ")[0]}
            unreadCount={notifications.filter(n=>!n.read_at).length}
            onGoNotifications={()=>setPage("notifications")}
          />
          <main className="main-content">{pageMap[page]||pageMap.dashboard}</main>
          <nav className="tabbar">
            {[["dashboard","Accueil",Home],["matches","Matchs",Swords],["calendar","Séances",CalendarDays],["announcements","Annonces",Megaphone]].map(([id,l,Icon])=>
              <button key={id} aria-current={page===id?"page":undefined} onClick={()=>setPage(id)}><Icon size={20}/>{l}</button>)}
            <button onClick={()=>setMobileOpen(true)}><Plus size={20}/>Plus</button>
          </nav>
        </div>
      </div>
      <FloatingNotificationBell notifications={notifications} onOpen={n=>{if(n.id&&!n.read_at)markNotificationRead(n.id);setPage(n.target_page||"dashboard");}} teamId={teamId} session={session} player={session?.role==="player"?state.players.find(p=>p.id===session.playerId):null} accessCode={teamProfile?.playerAccessCode}/>
      {dbError&&<div style={{position:"fixed",left:"50%",bottom:22,transform:"translateX(-50%)",background:"#19334C",color:"#fff",padding:"12px 20px",borderRadius:12,boxShadow:"0 8px 32px rgba(0,0,0,0.3)",fontSize:13,fontWeight:600,zIndex:500,maxWidth:"90vw",display:"flex",alignItems:"center",gap:10}}>
        <AlertCircle size={16} color="#f87171" style={{flexShrink:0}}/>
        <span>{dbError}</span>
        <button onClick={()=>setDbError("")} style={{background:"none",border:"none",color:"#a0a0ab",cursor:"pointer",padding:0,marginLeft:4,flexShrink:0}}><X size={14}/></button>
      </div>}
    </>
  );
}

export default App;
