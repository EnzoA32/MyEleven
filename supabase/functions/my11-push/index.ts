import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-my11-push-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
const supabaseUrl=Deno.env.get("SUPABASE_URL")!;
const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false}});
const publicKey=Deno.env.get("VAPID_PUBLIC_KEY")||"";
const privateKey=Deno.env.get("VAPID_PRIVATE_KEY")||"";
const subject=Deno.env.get("VAPID_SUBJECT")||"mailto:admin@example.com";

function isSubscription(value:any){
  return value&&typeof value.endpoint==="string"&&value.keys&&typeof value.keys.p256dh==="string"&&typeof value.keys.auth==="string";
}
async function authorizedStaff(teamId:string,request:Request){
  const header=request.headers.get("Authorization")||"";
  const token=header.replace(/^Bearer\s+/i,"");
  if(!token)return null;
  const {data:{user},error}=await admin.auth.getUser(token);
  if(error||!user)return null;
  const [{data:member},{data:team}]=await Promise.all([
    admin.from("team_members").select("user_id").eq("team_id",teamId).eq("user_id",user.id).maybeSingle(),
    admin.from("teams").select("owner_id").eq("id",teamId).maybeSingle()
  ]);
  return member||team?.owner_id===user.id?user.id:null;
}

Deno.serve(async(request)=>{
  if(request.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
  if(request.method!=="POST")return json({error:"Méthode non autorisée."},405);
  let body:any;
  try{body=await request.json();}catch{return json({error:"JSON invalide."},400);}
  const action=String(body.action||"");

  if(action==="dispatch"){
    const secret=Deno.env.get("MY11_PUSH_DISPATCH_SECRET");
    if(!secret||request.headers.get("x-my11-push-secret")!==secret)return json({error:"Non autorisé."},401);
    if(!publicKey||!privateKey)return json({error:"Clés VAPID non configurées."},500);
    webpush.setVapidDetails(subject,publicKey,privateKey);
    const notificationId=Number(body.notification_id);
    const {data:n,error:nError}=await admin.from("my11_notifications").select("*").eq("id",notificationId).maybeSingle();
    if(nError) return json({error:nError.message},500);
    if(!n)return json({ok:true,sent:0});
    let query=admin.from("my11_push_subscriptions").select("id,endpoint,subscription").eq("team_id",n.team_id).eq("recipient_role",n.recipient_role);
    query=n.recipient_role==="player"?query.eq("recipient_player_id",n.recipient_player_id):query.eq("recipient_user_id",n.recipient_user_id);
    const {data:subs,error:subError}=await query;
    if(subError)return json({error:subError.message},500);
    let sent=0;const stale:number[]=[];
    const payload=JSON.stringify({title:n.title,body:n.body,url:"/",tag:"my11-"+n.id});
    await Promise.all((subs||[]).map(async(sub:any)=>{
      try{await webpush.sendNotification(sub.subscription,payload);sent++;}
      catch(error:any){if(error?.statusCode===404||error?.statusCode===410)stale.push(sub.id);else console.error("Push send error",error?.message||error);}
    }));
    if(stale.length)await admin.from("my11_push_subscriptions").delete().in("id",stale);
    return json({ok:true,sent,removed:stale.length});
  }

  if(action==="subscribe"||action==="unsubscribe"){
    const teamId=String(body.team_id||"");
    const role=String(body.role||"");
    if(!teamId||!["player","coach"].includes(role))return json({error:"Équipe ou rôle invalide."},400);
    let recipient:any={team_id:teamId,recipient_role:role,recipient_player_id:null,recipient_user_id:null};
    if(role==="coach"){
      const userId=await authorizedStaff(teamId,request);
      if(!userId)return json({error:"Accès staff refusé."},403);
      recipient.recipient_user_id=userId;
    }else{
      const playerId=String(body.player_id||"");
      const pin=String(body.player_pin||"");
      const accessCode=String(body.access_code||"").toUpperCase();
      const [{data:team},{data:player}]=await Promise.all([
        admin.from("teams").select("id,player_access_code").eq("id",teamId).maybeSingle(),
        admin.from("players").select("id").eq("id",playerId).eq("team_id",teamId).eq("pin",pin).maybeSingle()
      ]);
      if(!team||!player||!pin||String(team.player_access_code||"").toUpperCase()!==accessCode)return json({error:"Code équipe ou PIN invalide."},403);
      recipient.recipient_player_id=playerId;
    }
    const subscription=body.subscription;
    if(action==="subscribe"){
      if(!isSubscription(subscription))return json({error:"Abonnement navigateur invalide."},400);
      const {error}=await admin.from("my11_push_subscriptions").upsert({
        ...recipient,endpoint:subscription.endpoint,subscription,user_agent:request.headers.get("user-agent")||null,updated_at:new Date().toISOString()
      },{onConflict:"endpoint"});
      if(error)return json({error:error.message},500);
      return json({ok:true});
    }
    const endpoint=String(body.endpoint||subscription?.endpoint||"");
    if(!endpoint)return json({error:"Endpoint manquant."},400);
    const {error}=await admin.from("my11_push_subscriptions").delete().eq("endpoint",endpoint).eq("team_id",teamId);
    if(error)return json({error:error.message},500);
    return json({ok:true});
  }
  return json({error:"Action inconnue."},400);
});