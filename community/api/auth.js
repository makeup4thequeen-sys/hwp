import crypto from "node:crypto";
const env=k=>{if(!process.env[k])throw Error("Missing "+k);return process.env[k]};
const cookie=(v,age)=>"hh_session="+v+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age="+age;
export default async function handler(req,res){
 const action=new URL(req.url,"https://local").searchParams.get("action");
 try{
  if(action==="login"){
   const state=crypto.randomUUID();res.setHeader("Set-Cookie","hh_oauth_state="+state+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600");
   const u=new URL("https://discord.com/oauth2/authorize");u.searchParams.set("client_id",env("DISCORD_CLIENT_ID"));u.searchParams.set("redirect_uri",env("DISCORD_REDIRECT_URI"));u.searchParams.set("response_type","code");u.searchParams.set("scope","identify");u.searchParams.set("state",state);return res.redirect(302,u.toString());
  }
  if(action==="logout"){res.setHeader("Set-Cookie",[cookie("",0),"hh_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"]);return res.redirect(302,"/")}
  if(action==="callback"){
   const state=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("hh_oauth_state="))?.slice(16);
   if(!state||state!==req.query.state)return res.status(400).send("Sign-in check failed. Please try again.");
   const tokenRes=await fetch("https://discord.com/api/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:env("DISCORD_CLIENT_ID"),client_secret:env("DISCORD_CLIENT_SECRET"),grant_type:"authorization_code",code:req.query.code,redirect_uri:env("DISCORD_REDIRECT_URI")})});
   const token=await tokenRes.json();if(!tokenRes.ok)throw Error("Discord sign-in failed.");
   const ur=await fetch("https://discord.com/api/users/@me",{headers:{Authorization:"Bearer "+token.access_token}});const user=await ur.json();
   if(!ur.ok||user.id!==env("ADMIN_USER_ID"))return res.status(403).send("This Discord account is not authorized for the Highway Hub dashboard.");
   const p=Buffer.from(JSON.stringify({id:user.id,username:user.username,exp:Date.now()+7*86400000})).toString("base64url");
   const sig=crypto.createHmac("sha256",env("SESSION_SECRET")).update(p).digest("hex");
   res.setHeader("Set-Cookie",[cookie(p+"."+sig,7*86400),"hh_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"]);return res.redirect(302,"/dashboard.html");
  }
  return res.status(400).send("Unknown authentication action.");
 }catch(e){return res.status(500).send(e.message)}
}