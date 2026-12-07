import nacl from "tweetnacl";
import { createPublicKey, verify } from "node:crypto";
const env = k => { if (!process.env[k]) throw Error("Missing " + k); return process.env[k]; };
const json = (res, status, body) => res.status(status).setHeader("content-type","application/json").send(JSON.stringify(body));
const reply = (content) => ({type:4,data:{content,flags:64}});
async function discord(path, method, body, reason) {
 const r = await fetch("https://discord.com/api/v10"+path,{method,headers:{Authorization:"Bot "+env("DISCORD_BOT_TOKEN"),"Content-Type":"application/json",...(reason?{"X-Audit-Log-Reason":encodeURIComponent(reason)}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok) throw Error(d.message||"Discord API error");
 return d;
}
export default async function handler(req,res) {
 if(req.method!=="POST") return json(res,405,{error:"POST only"});
 try {
  const sig=req.headers["x-signature-ed25519"], ts=req.headers["x-signature-timestamp"];
  const raw=Buffer.isBuffer(req.body)?req.body.toString("utf8"):typeof req.body==="string"?req.body:JSON.stringify(req.body||{});
  const der=Buffer.concat([Buffer.from("302a300506032b6570032100","hex"),Buffer.from(env("DISCORD_PUBLIC_KEY"),"hex")]);
  const key=createPublicKey({key:der,format:"der",type:"spki"});
  if(!sig||!ts||!verify(null,Buffer.from(ts+raw),key,Buffer.from(sig,"hex"))) return res.status(401).send("Invalid signature");
  const i=JSON.parse(raw);
  if(i.type===1) return json(res,200,{type:1});
  if(i.type!==2) return json(res,200,reply("Unsupported interaction."));
  const d=i.data, name=d.name, perms=BigInt(i.member?.permissions||"0");
  const has=b=>(perms&BigInt(b))===BigInt(b);
  const val=n=>d.options?.find(x=>x.name===n)?.value;
  if(name==="ping") return json(res,200,reply("Highway Hub systems operational. 🛣️"));
  if(name==="help") return json(res,200,reply("**Highway Hub commands**\n/ping — bot status\n/bug — submit a bug\n/suggest — submit an idea\n/announce — publish an update\n/timeout, /kick, /ban — moderation"));
  if(name==="bug"||name==="suggest") {
   const channel=env(name==="bug"?"BUG_REPORTS_CHANNEL_ID":"SUGGESTIONS_CHANNEL_ID");
   const title=name==="bug"?"🐛 New bug report":"💡 New suggestion";
   await discord("/channels/"+channel+"/messages","POST",{embeds:[{title,description:String(val(name==="bug"?"description":"idea")).slice(0,3900),color:name==="bug"?16733525:16755243,footer:{text:"From "+(i.member?.user?.username||i.user?.username||"Discord user")},timestamp:new Date().toISOString()}]});
   return json(res,200,reply("Your "+(name==="bug"?"bug report":"suggestion")+" has been sent. Thank you."));
  }
  if(name==="announce") {
   if(!has(32)) return json(res,200,reply("You need Manage Server permission."));
   await discord("/channels/"+env("ANNOUNCEMENTS_CHANNEL_ID")+"/messages","POST",{content:String(val("message")).slice(0,1900),allowed_mentions:{parse:[]}});
   return json(res,200,reply("Announcement posted."));
  }
  if(name==="timeout") {
   if(!has(1099511627776n)) return json(res,200,reply("You need Moderate Members permission."));
   const dur=/^(\d+)(m|h|d)$/i.exec(val("duration")||"");
   if(!dur) return json(res,200,reply("Use a duration like 10m, 2h, or 1d (maximum 28d)."));
   const ms=Number(dur[1])*({m:60000,h:3600000,d:86400000})[dur[2].toLowerCase()];
   if(ms>28*86400000) return json(res,200,reply("Maximum timeout is 28 days."));
   await discord("/guilds/"+i.guild_id+"/members/"+val("user"),"PATCH",{communication_disabled_until:new Date(Date.now()+ms).toISOString()},val("reason")||"No reason supplied");
   return json(res,200,reply("Member timed out."));
  }
  if(name==="kick"||name==="ban") {
   if(!has(name==="kick"?2:4)) return json(res,200,reply("You do not have permission to "+name+" members."));
   const target=val("user"), reason=val("reason")||"No reason supplied";
   await discord("/guilds/"+i.guild_id+"/members/"+target+(name==="ban"?"?delete_message_seconds=0":""),name==="kick"?"DELETE":"PUT",name==="ban"?{}:undefined,reason);
   return json(res,200,reply("Member "+(name==="kick"?"kicked":"banned")+"."));
  }
  return json(res,200,reply("Unknown command. Use /help."));
 } catch(e) { console.error(e); return json(res,200,reply("Bot configuration error. Ask the server owner to check its setup.")); }
}