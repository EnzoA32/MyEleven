import React,{useEffect,useState} from "react";
import {FileText,Download,Pin,RefreshCw} from "lucide-react";

export default function DocumentCenter({client,teamId,role,currentPlayer,players=[],accessCode}){
 const [cases,setCases]=useState([]),[shared,setShared]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [target,setTarget]=useState(""),[title,setTitle]=useState(""),[category,setCategory]=useState("Mutuelle");
 const [lockerKey,setLockerKey]=useState(""),[activeLockerKey,setActiveLockerKey]=useState(""),[generatedKey,setGeneratedKey]=useState("");
 const coach=role==="coach";
 async function call(action,extra={}){
  const {data,error:e}=await client.functions.invoke("my11-documents",{body:{action,teamId,playerId:currentPlayer?.id||"",lockerKey:activeLockerKey,accessCode,...extra}});
  if(e)throw e;if(data?.error)throw new Error(data.error);return data;
 }
 async function refresh(){try{const d=await call("list");setCases(d.cases||[]);setShared(d.shared||[]);setError("");}catch(e){setError(e.message||"Chargement impossible.");}}
 useEffect(()=>{if(teamId)refresh();},[teamId,role,currentPlayer?.id,activeLockerKey]);
 async function upload(file,caseId,kind,docTitle){
  if(!file)return;if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))throw new Error("PDF uniquement.");
  if(file.size>15*1024*1024)throw new Error("Taille maximale : 15 Mo.");
  const d=await call("upload_url",{caseId,shared:kind==="shared",fileName:file.name});
  const {error:e}=await client.storage.from("my11-private-documents").uploadToSignedUrl(d.path,d.token,file,{contentType:"application/pdf"});
  if(e)throw e;
  if(kind==="shared")await call("save_shared",{path:d.path,title:docTitle||file.name,category:"Équipe"});
  else if(kind==="final")await call("finalize",{caseId,path:d.path});
  else await call("save_upload",{caseId,path:d.path});
 }
 async function run(fn){setBusy(true);setError("");try{await fn();await refresh();}catch(e){setError(e.message||"Erreur.");}finally{setBusy(false);}}
 const labels={to_complete:"À compléter",club_processing:"Complété par le club",finalized:"Finalisé"};
 return <div style={{maxWidth:1000,margin:"0 auto"}}>
  <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
   <div><h2 style={{fontSize:23,color:"#19334C",margin:"0 0 4px"}}>Documents</h2><p style={{fontSize:13,color:"#7890A2",margin:0}}>Documents de l'équipe et casiers personnels</p></div>
   <button disabled={busy} onClick={()=>run(refresh)}><RefreshCw size={15}/> Actualiser</button>
  </header>
  {error&&<p style={{padding:12,borderRadius:10,background:"#FFF1F0",color:"#A8322A"}}>{error}</p>}
  <section style={{background:"#fff",border:"1px solid #E1EAF0",borderRadius:14,padding:16,marginBottom:16}}>
   <h3 style={{fontSize:15,color:"#19334C"}}>Documents de l'équipe</h3>
   {coach&&<label style={{display:"block",fontSize:12,marginBottom:10}}>Ajouter un PDF <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,null,"shared",f.name.replace(/\.pdf$/i,"")));e.target.value="";}}/></label>}
   {shared.length?shared.map(d=><div key={d.id} style={{display:"flex",gap:10,alignItems:"center",padding:9,borderTop:"1px solid #EDF1F4"}}><FileText size={17}/><b style={{flex:1,fontSize:13}}>{d.title}</b>{d.pinned&&<Pin size={14}/>}<a href={d.url} target="_blank" rel="noreferrer"><Download size={17}/></a>{coach&&<button onClick={()=>run(()=>call("pin_shared",{documentId:d.id,pinned:!d.pinned}))}>Épingler</button>}</div>):<p style={{fontSize:12,color:"#8A9AA8"}}>Aucun document partagé.</p>}
  </section>
  <section style={{background:"#fff",border:"1px solid #E1EAF0",borderRadius:14,padding:16}}>
   {!coach&&<div style={{padding:14,background:"#F3F8FB",borderRadius:12,marginBottom:14}}>
    <b style={{display:"block",fontSize:13,color:"#19334C",marginBottom:6}}>Accéder à mon casier</b>
    <p style={{fontSize:12,color:"#7890A2"}}>Entre le code personnel transmis par le staff. Ce code est différent du code de l'équipe.</p>
    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><input value={lockerKey} onChange={e=>setLockerKey(e.target.value.trim())} placeholder="Code personnel du casier" style={{width:"100%",maxWidth:360,padding:10,border:"1px solid #DCE7EF",borderRadius:8}}/><button disabled={!lockerKey.trim()} onClick={()=>setActiveLockerKey(lockerKey.trim())}>Ouvrir mon casier</button></div>
   </div>}
   <h3 style={{fontSize:15,color:"#19334C"}}>{coach?"Documents à traiter":"Mon casier personnel"}</h3>
   {coach&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
    <select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choisir un joueur</option>{players.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</select>
    <input value={title} onChange={e=>setTitle(e.target.value)} onKeyDown={e=>e.stopPropagation()} placeholder="Nom du document"/>
    <select value={category} onChange={e=>setCategory(e.target.value)}><option>Mutuelle</option><option>Administratif</option><option>Médical</option><option>Autre</option></select>
    <button disabled={busy||!target||title.trim().length<2} onClick={()=>run(async()=>{await call("create_case",{playerId:target,title,category});setTarget("");setTitle("");})}>Créer un dossier</button><button disabled={busy||!target} onClick={()=>run(async()=>{const d=await call("issue_locker_key",{playerId:target});setGeneratedKey(d.accessKey||"");})}>Générer le code casier</button>
   </div>}
   {generatedKey&&<div style={{background:"#FFF8E8",border:"1px solid #EBD7A8",borderRadius:10,padding:12,marginBottom:12}}><b style={{fontSize:12,color:"#805A16"}}>Code personnel à transmettre au joueur (affiché une seule fois)</b><div style={{fontFamily:"monospace",fontSize:13,overflowWrap:"anywhere",marginTop:6}}>{generatedKey}</div><button onClick={()=>{if(navigator.clipboard)navigator.clipboard.writeText(generatedKey);}}>Copier le code</button></div>}
   {(coach || activeLockerKey.trim()) ? (
    cases.length ? cases.map(c=>{const p=players.find(x=>x.id===c.player_id);return <article key={c.id} style={{borderTop:"1px solid #E8EEF2",padding:"13px 0"}}>
     <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><div><b style={{fontSize:13,color:"#19334C"}}>{c.title}</b><div style={{fontSize:11,color:"#8295A4"}}>{coach&&p?p.firstName+" "+p.lastName+" · ":""}{c.category}</div></div><b style={{fontSize:11,color:"#236A9A"}}>{labels[c.status]}</b></div>
     <div style={{display:"flex",gap:14,flexWrap:"wrap",marginTop:10,fontSize:12,fontWeight:700}}>
      {c.template_url&&<a href={c.template_url} target="_blank" rel="noreferrer">Télécharger le formulaire</a>}
      {coach&&c.player_url&&<a href={c.player_url} target="_blank" rel="noreferrer">Ouvrir le dépôt joueur</a>}
      {c.final_url&&<a href={c.final_url} target="_blank" rel="noreferrer">Document final</a>}
      {!coach&&c.status==="to_complete"&&<label style={{cursor:"pointer"}}>Déposer mon PDF<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"player"));e.target.value="";}}/></label>}
      {coach&&c.status==="to_complete"&&<label style={{cursor:"pointer"}}>Ajouter le formulaire<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"template"));e.target.value="";}}/></label>}
      {coach&&c.status==="club_processing"&&<label style={{cursor:"pointer"}}>Déposer le document final<input hidden type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>upload(f,c.id,"final"));e.target.value="";}}/></label>}
     </div>
    </article>;}) : <p style={{fontSize:12,color:"#8A9AA8"}}>Aucun dossier pour le moment.</p>
   ) : null}
  </section>
 </div>;
}
