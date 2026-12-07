(() => {
"use strict";
const $=id=>document.getElementById(id),GAME_ID="highway-pursuit";
const URL="https://gkqludtxqahnpmzhwfkn.supabase.co",KEY="sb_publishable_BoCQulZx-JzSR4zToSw1MA_arYvJUTx";
const client=window.supabase&&window.supabase.createClient?window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"highwaypursuit-highwayhub-session"}}):null;
const defs=[
{id:"first_blood",icon:"🎯",title:"First Blood",desc:"Destroy your first hostile vehicle.",test:s=>(+s.totalKills||0)>=1,progress:s=>Math.min(+s.totalKills||0,1)+" / 1"},
{id:"double_digits",icon:"🔟",title:"Double Digits",desc:"Destroy 10 hostile vehicles.",test:s=>(+s.totalKills||0)>=10,progress:s=>Math.min(+s.totalKills||0,10)+" / 10"},
{id:"road_warrior",icon:"🏁",title:"Road Warrior",desc:"Destroy 50 hostile vehicles.",test:s=>(+s.totalKills||0)>=50,progress:s=>Math.min(+s.totalKills||0,50)+" / 50"},
{id:"long_haul",icon:"⏱️",title:"Long Haul",desc:"Survive two minutes in a single chase.",test:(s,t)=>(+t.runSeconds||0)>=120,progress:()=>"Survive 120 seconds"},
{id:"muscle_memory",icon:"🚘",title:"Muscle Memory",desc:"Unlock the Muscle car.",test:s=>(s.cars||[]).includes("muscle"),progress:s=>(s.cars||[]).includes("muscle")?"Owned":"Unlock Muscle"},
{id:"scattershot",icon:"💥",title:"Scattershot",desc:"Unlock the Scattergun.",test:s=>(s.guns||[]).includes("shotgun"),progress:s=>(s.guns||[]).includes("shotgun")?"Owned":"Unlock Scattergun"},
{id:"arsenal_ace",icon:"🔫",title:"Arsenal Ace",desc:"Own five different main guns.",test:s=>(s.guns||[]).length>=5,progress:s=>Math.min((s.guns||[]).length,5)+" / 5 guns"},
{id:"veteran_driver",icon:"⭐",title:"Veteran Driver",desc:"Reach driver level 5.",test:s=>(+s.level||1)>=5,progress:s=>Math.min(+s.level||1,5)+" / 5"},
{id:"high_roller",icon:"💵",title:"High Roller",desc:"Have $10,000 cash at once.",test:s=>(+s.cash||0)>=10000,progress:s=>"$"+Math.min(+s.cash||0,10000).toLocaleString()+" / $10,000"},
{id:"millionaire",icon:"💰",title:"Millionaire",desc:"Have $1,000,000 cash at once.",test:s=>(+s.cash||0)>=1000000,progress:s=>"$"+Math.min(+s.cash||0,1000000).toLocaleString()+" / $1,000,000"},
{id:"rig_breaker",icon:"🚛",title:"Convoy Crusher",desc:"Defeat an Armored Rig boss.",test:s=>(+s.bossesDefeated||0)>=1,progress:s=>Math.min(+s.bossesDefeated||0,1)+" / 1"},
{id:"neon_legend",icon:"🌌",title:"Neon Legend",desc:"Win the limited Neon Phantom car.",test:s=>(s.cars||[]).includes("phantom"),progress:s=>(s.cars||[]).includes("phantom")?"Collected":"Win the limited drop"}
];
let game=null,session=null,pending=null,loadedUser=null,loading=false,saving=false,again=false,timer=null;
function ids(){try{const x=JSON.parse(localStorage.getItem("hp-achievements")||"[]");return Array.isArray(x)?[...new Set(x.filter(k=>defs.some(d=>d.id===k)))]:[]}catch(_){return []}}
function writeIds(list){try{localStorage.setItem("hp-achievements",JSON.stringify([...new Set(list)]))}catch(_){};render()}
function localProgress(s){const d=s&&s.dailyContracts||{};const dailyProgress=Object.values(d.progress||{}).some(v=>Number(v)>0)||Object.values(d.claimed||{}).some(Boolean);return !!s&&((+s.cash||0)>0||(+s.level||1)>1||(+s.xp||0)>0||s.car!=="cruiser"||(s.cars||[]).length>1||(s.guns||[]).length>1||(+s.totalKills||0)>0||(+s.bossesDefeated||0)>0||dailyProgress)}
function same(a,b){const k=["cash","level","xp","car","cars","color","colors","gun","guns","weapon","weapons","lv","gunner","totalKills","bossesDefeated","dailyContracts","seasonPass","vehicleMastery"];return !!a&&!!b&&k.every(x=>JSON.stringify(a[x])===JSON.stringify(b[x]))}
function msg(s,error=false){$("hpAccountStatus").textContent=s;$("hpAccountStatus").classList.toggle("error",error)}
function ui(){const yes=!!session;$("hpAccountForm").hidden=yes;$("hpCloudSync").hidden=!yes;$("hpSignOut").hidden=!yes;if(yes)msg("Signed in as "+(session.user.email||"your account")+". Cloud sync is enabled.");else if(!client)msg("Account service could not load. Check your internet connection.",true);else msg("Sign in with your existing Highway Hub email and password.")}
function render(){
 const unlocked=new Set(ids()),s=game?game.getSave():{};
 $("hpAchievementCount").textContent=unlocked.size+" / "+defs.length+" unlocked";
 $("hpAchievementList").innerHTML=defs.map(d=>{const got=unlocked.has(d.id),state=got?"UNLOCKED":d.progress(s);return '<div class="hp-achievement'+(got?' unlocked':'')+'"><span class="hp-achievement-icon">'+d.icon+'</span><span><strong>'+d.title+'</strong><small>'+d.desc+'</small></span><span class="hp-achievement-state">'+state+'</span></div>'}).join("");
}
async function addAchievements(items){
 if(!client||!session)return;
 for(const id of items){const r=await client.from("game_achievements").insert({user_id:session.user.id,game_id:GAME_ID,achievement_id:id});if(r.error&&r.error.code!=="23505")throw r.error}
}
async function pullAchievements(){
 const r=await client.from("game_achievements").select("achievement_id").eq("game_id",GAME_ID);if(r.error)throw r.error;
 const remote=(r.data||[]).map(x=>x.achievement_id);writeIds(ids().concat(remote));await addAchievements(remote);
}
async function sync(){
 if(!client||!session||!game)return;if(saving){again=true;return}saving=true;
 try{do{again=false;const when=new Date().toISOString(),data={formatVersion:1,save:game.getSave(),best:game.getBest(),achievements:ids(),savedAt:when};
 const r=await client.from("game_cloud_saves").upsert({user_id:session.user.id,game_id:GAME_ID,save_slot:"default",save_data:data,updated_at:when},{onConflict:"user_id,game_id,save_slot"});
 if(r.error)throw r.error;await addAchievements(ids());msg("Cloud save synced. Your progress is backed up to "+(session.user.email||"your account")+".");
 }while(again&&session)}catch(e){msg("Cloud sync failed: "+(e.message||"connection error")+". Your local save remains on this device.",true)}finally{saving=false}
}
function schedule(){if(!session||!game)return;clearTimeout(timer);timer=setTimeout(sync,1200)}
function unlock(id){
 const d=defs.find(x=>x.id===id);if(!d||ids().includes(id))return;writeIds(ids().concat(id));
 const line=$("msg");if(line){line.textContent="ACHIEVEMENT UNLOCKED: "+d.title;line.style.opacity=1}
 if(session)addAchievements([id]).catch(e=>msg("Achievement sync failed: "+(e.message||"network error"),true));
 schedule();
}
function check(s,t={}){if(!s)return;defs.forEach(d=>{if(d.test(s,t))unlock(d.id)});render()}
function attach(g){game=g;check(game.getSave());if(session)load()}
async function load(){
 if(!client||!session||!game||loading||loadedUser===session.user.id)return;loading=true;const owner=session.user.id;
 try{
  await pullAchievements();
  const r=await client.from("game_cloud_saves").select("save_data,updated_at").eq("game_id",GAME_ID).eq("save_slot","default").maybeSingle();
  if(r.error)throw r.error;
  if(r.data&&r.data.save_data){
   const remote=r.data.save_data.save?r.data.save_data:{save:r.data.save_data,best:0},local=game.getSave();
   if(localProgress(local)&&!same(local,remote.save)){pending=remote;$("hpCloudConflict").hidden=false;$("hpLegacyRestore").hidden=true;msg("A cloud save and a different device save were found. Choose which one to keep.")}
   else{game.applyCloudSave(remote);$("hpCloudConflict").hidden=true;$("hpLegacyRestore").hidden=true;await sync()}
  }else if(localProgress(game.getSave())){await sync()}
  else{$("hpLegacyRestore").hidden=false;msg("Signed in. No cloud save exists yet. Restore your reported progress or start fresh.")}
  loadedUser=owner;check(game.getSave());
 }catch(e){loadedUser=null;msg("Account connected, but cloud data could not load: "+(e.message||"network error"),true)}
 finally{loading=false}
}
async function useCloud(){if(!pending)return;const x=pending;pending=null;game.applyCloudSave(x);$("hpCloudConflict").hidden=true;await sync();check(game.getSave())}
async function keepLocal(){const b=Math.max(game.getBest(),Number(pending&&pending.best)||0);pending=null;game.applyCloudSave({save:game.getSave(),best:b});$("hpCloudConflict").hidden=true;await sync()}
async function restoreReported(){
 if(!session||!game)return;
 if(!window.confirm("Restore the progress you reported: Muscle car, Scattergun, and $3,925? This rebuilds only those known items; anything else you did not mention will not be included."))return;
 const s={cash:3925,lv:{},level:1,xp:0,car:"muscle",cars:["cruiser","muscle"],color:0,colors:[0],gun:"shotgun",guns:["mg","shotgun"],weapon:"std",weapons:["std"],gunner:{suit:0,skin:0,helmet:1},totalKills:0,bossesDefeated:0};
 game.applyCloudSave({save:s,best:0});$("hpLegacyRestore").hidden=true;check(game.getSave());await sync();msg("Reported progress restored and backed up to your Highway Hub account.");
}
$("hpAccountOpen").addEventListener("click",()=>$("hpAccountOverlay").hidden=false);
$("hpAccountClose").addEventListener("click",()=>$("hpAccountOverlay").hidden=true);
$("hpAchievementsOpen").addEventListener("click",()=>{render();$("hpAchievementsOverlay").hidden=false});
$("hpAchievementsClose").addEventListener("click",()=>$("hpAchievementsOverlay").hidden=true);
$("hpAccountOverlay").addEventListener("click",e=>{if(e.target===$("hpAccountOverlay"))$("hpAccountOverlay").hidden=true});
$("hpAchievementsOverlay").addEventListener("click",e=>{if(e.target===$("hpAchievementsOverlay"))$("hpAchievementsOverlay").hidden=true});
$("hpAccountForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!client){msg("Account service unavailable. Check your connection and reload.",true);return}
 const b=$("hpSignIn");b.disabled=true;b.textContent="Signing in…";
 try{const r=await client.auth.signInWithPassword({email:$("hpAccountEmail").value.trim(),password:$("hpAccountPassword").value});if(r.error)throw r.error;session=r.data.session;ui();await load()}
 catch(err){msg(err.message||"Sign-in failed. Check your Highway Hub login.",true)}
 finally{b.disabled=false;b.textContent="Sign in to Highway Hub"}
});
$("hpCloudSync").addEventListener("click",sync);
$("hpSignOut").addEventListener("click",async()=>{if(client)await client.auth.signOut();session=null;loadedUser=null;pending=null;$("hpCloudConflict").hidden=true;$("hpLegacyRestore").hidden=true;ui();msg("Signed out. Your local progress remains on this device.")});
$("hpUseCloud").addEventListener("click",()=>useCloud().catch(e=>msg(e.message,true)));
$("hpKeepLocal").addEventListener("click",()=>keepLocal().catch(e=>msg(e.message,true)));
$("hpRestoreLegacy").addEventListener("click",()=>restoreReported().catch(e=>msg(e.message,true)));
window.HPCloudProgress=Object.freeze({attachGame:attach,onLocalSaveChanged:(s,t)=>{check(s,t);schedule()},checkProgress:check,unlockAchievement:unlock});
if(client){
 client.auth.onAuthStateChange((_event,next)=>{session=next;ui();if(session&&loadedUser!==session.user.id)setTimeout(()=>load(),0);if(!session){loadedUser=null;pending=null}});
 client.auth.getSession().then(r=>{if(r.error)throw r.error;session=r.data.session;ui();if(session)load()}).catch(e=>msg("Could not restore account session: "+e.message,true));
}else ui();
render();
const loreScript=document.createElement("script");
loreScript.src="lore-expansion.js";
loreScript.defer=true;
document.head.appendChild(loreScript);

})();