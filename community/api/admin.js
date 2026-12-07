import crypto from "node:crypto";
const env=k=>{if(!process.env[k])throw Error("Missing "+k);return process.env[k]};
const json=(res,s,b)=>res.status(s).setHeader("content-type","application/json").send(JSON.stringify(b));
function session(req){
 const raw=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("hh_session="))?.slice(11);
 if(!raw)return null;const [p,s]=raw.split(".");
 const expected=crypto.createHmac("sha256",env("SESSION_SECRET")).update(p||"").digest("hex");
 if(!s||s.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(expected)))return null;
 try{const u=JSON.parse(Buffer.from(p,"base64url").toString());return u.exp>Date.now()&&u.id===env("ADMIN_USER_ID")?u:null}catch{return null}
}
async function dc(path,method="GET",body){
 const r=await fetch("https://discord.com/api/v10"+path,{method,headers:{Authorization:"Bot "+env("DISCORD_BOT_TOKEN"),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||"Discord API error");return d;
}
const commands=[
{name:"ping",description:"Check whether Highway Hub is online",type:1},
{name:"help",description:"Show Highway Hub bot commands",type:1},
{name:"bug",description:"Submit a bug report",type:1,options:[{type:3,name:"description",description:"What went wrong?",required:true,max_length:1000}]},
{name:"suggest",description:"Suggest an improvement",type:1,options:[{type:3,name:"idea",description:"What should we add?",required:true,max_length:1000}]},
{name:"announce",description:"Post an official announcement",type:1,default_member_permissions:"32",options:[{type:3,name:"message",description:"Announcement text",required:true,max_length:1900}]},
{name:"timeout",description:"Temporarily timeout a member",type:1,default_member_permissions:"1099511627776",options:[{type:6,name:"user",description:"Member",required:true},{type:3,name:"duration",description:"10m, 2h, 1d (max 28d)",required:true},{type:3,name:"reason",description:"Reason",required:false}]},
{name:"kick",description:"Kick a member",type:1,default_member_permissions:"2",options:[{type:6,name:"user",description:"Member",required:true},{type:3,name:"reason",description:"Reason",required:false}]},
{name:"ban",description:"Ban a member",type:1,default_member_permissions:"4",options:[{type:6,name:"user",description:"Member",required:true},{type:3,name:"reason",description:"Reason",required:false}]}
];
export default async function handler(req,res){
 if(!session(req))return json(res,401,{error:"Sign in with the authorized Discord admin account."});
 const action=new URL(req.url,"https://local").searchParams.get("action");
 try{
  if(action==="me")return json(res,200,{user:session(req)});
  if(action==="register"&&req.method==="POST"){const a=await dc("/applications/"+env("DISCORD_APPLICATION_ID")+"/guilds/"+env("DISCORD_GUILD_ID")+"/commands","PUT",commands);return json(res,200,{ok:true,count:a.length})}
  if(action==="reports"){
   const [bugs,ideas]=await Promise.all([dc("/channels/"+env("BUG_REPORTS_CHANNEL_ID")+"/messages?limit=25"),dc("/channels/"+env("SUGGESTIONS_CHANNEL_ID")+"/messages?limit=25")]);
   const all=[...bugs.map(m=>({...m,kind:"Bug"})),...ideas.map(m=>({...m,kind:"Suggestion"}))].sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp));
   return json(res,200,{reports:all.map(m=>({id:m.id,kind:m.kind,text:m.embeds?.[0]?.description||m.content||"",author:m.embeds?.[0]?.footer?.text||"Community member",date:m.timestamp,url:"https://discord.com/channels/"+env("DISCORD_GUILD_ID")+"/"+m.channel_id+"/"+m.id}))});
  }
  if(action==="announce"&&req.method==="POST"){
   const message=req.body?.message;if(typeof message!=="string"||!message.trim()||message.length>1900)return json(res,400,{error:"Enter an announcement under 1,900 characters."});
   await dc("/channels/"+env("ANNOUNCEMENTS_CHANNEL_ID")+"/messages","POST",{content:message,allowed_mentions:{parse:[]}});return json(res,200,{ok:true});
  }
  return json(res,400,{error:"Unknown action."});
 }catch(e){return json(res,500,{error:e.message})}
}