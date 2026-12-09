(() => {
  const cfg = window.HIGHWAY_HUB_CONFIG || {};
  const $ = id => document.getElementById(id);
  // Bind this first so the update control survives unrelated startup errors.
  const earlyUpdatesButton = $("updatesButton");
  if (earlyUpdatesButton) {
    earlyUpdatesButton.addEventListener("click", () => {
      if (typeof checkForUpdates === "function") checkForUpdates(true);
      else {
        const panel = $("updatePanel"), summary = $("updateSummary");
        panel?.classList.remove("hidden");
        if (summary) summary.textContent = "The update checker did not finish loading. Close and reopen Highway Hub, then try again.";
      }
    });
  }
  let supabase = null, mode = "signin", session = null, games = [];
  const configured = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  if (configured) supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  if (supabase) window.HIGHWAY_HUB_SUPABASE = supabase;
  const toast = message => { const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3000); };
  const notice = (message,error=false) => { const el=$("authNotice");el.textContent=message;el.classList.remove("hidden","error");if(error)el.classList.add("error"); };
  const hideNotice = () => $("authNotice").classList.add("hidden");
  function setMode(next) {
    mode=next;hideNotice();
    const signup=mode==="signup", reset=mode==="reset";
    $("modalTitle").textContent=signup?"Create your account":reset?"Reset your password":"Welcome back.";
    $("modalSubtitle").textContent=signup?"One account for your personal game collection.":reset?"We’ll send a password reset link to your email.":"Sign in to keep your account connected across devices.";
    $("authSubmit").innerHTML=(signup?"Create account":reset?"Send reset link":"Sign in")+' <span>→</span>';
    $("authMode").classList.toggle("hidden",reset);
    $("authMode").textContent=signup?"Already have an account? Sign in":"New here? Create an account";
    $("forgotPassword").classList.toggle("hidden",signup||reset);
    $("password").classList.toggle("hidden",reset);
    $("password").required=!reset;
    $("password").autocomplete=signup?"new-password":"current-password";
  }
  function showAccount(){ $("accountModal").classList.remove("hidden"); }
  function closeAccount(){ $("accountModal").classList.add("hidden"); }
  function updateAccount() {
    const email=session?.user?.email;
    $("userLabel").textContent=email||"Guest account";
    $("profileButton").textContent=email?email.slice(0,1).toUpperCase():"G";
    $("signOut").classList.toggle("hidden",!email);
    $("authForm").classList.toggle("hidden",!!email);
    $("authMode").classList.toggle("hidden",!!email);
    $("forgotPassword").classList.toggle("hidden",!!email);
    $("authStatus").textContent=email?"Signed in as "+email+". Your Highway Hub account is connected.":configured?"Account service connected. Sign in or create your account.":"Preview mode: connect your private account service to enable real email sign-in.";
    $("connectionLabel").textContent=configured?"Account service ready":"Preview mode";
    document.querySelector(".status-dot").style.background=configured?"#55e0d0":"#f0b85a";
  }
  const achievementCatalog = {
    "highway-pursuit": [
      ["first_blood","🎯","First Blood","Destroy your first hostile vehicle."],["double_digits","🔟","Double Digits","Destroy 10 hostile vehicles."],
      ["road_warrior","🏁","Road Warrior","Destroy 50 hostile vehicles."],["long_haul","⏱️","Long Haul","Survive two minutes in a single chase."],
      ["muscle_memory","🚘","Muscle Memory","Unlock the Muscle car."],["scattershot","💥","Scattershot","Unlock the Scattergun."],
      ["arsenal_ace","🔫","Arsenal Ace","Own five different main guns."],["veteran_driver","⭐","Veteran Driver","Reach driver level 5."],
      ["high_roller","💵","High Roller","Have $10,000 cash at once."],["millionaire","💰","Millionaire","Have $1,000,000 cash at once."],
      ["rig_breaker","🚛","Convoy Crusher","Defeat an Armored Rig boss."],["neon_legend","🌌","Neon Legend","Win the limited Neon Phantom car."]
    ],"highway-survival":[]
  };
  const achievementGameNames={"highway-pursuit":"Highway Pursuit","highway-survival":"Highway Survival"};
  let achievementRows=[],achievementFilter="all";
  function renderAchievements(){
    const grid=$("achievementGrid"),known=Object.entries(achievementCatalog).flatMap(([gameId,defs])=>defs.map(d=>({gameId,id:d[0],icon:d[1],title:d[2],description:d[3]})));
    const unlocked=new Set(achievementRows.map(r=>r.game_id+"::"+r.achievement_id));
    const visible=known.filter(a=>achievementFilter==="all"||a.gameId===achievementFilter);
    const unknown=achievementRows.filter(r=>!known.some(a=>a.gameId===r.game_id&&a.id===r.achievement_id)).filter(r=>achievementFilter==="all"||r.game_id===achievementFilter).map(r=>({gameId:r.game_id,id:r.achievement_id,icon:"🏆",title:String(r.achievement_id).replace(/[_-]/g," ").replace(/\b\w/g,c=>c.toUpperCase()),description:"Achievement unlocked in "+(achievementGameNames[r.game_id]||r.game_id)+"."}));
    const all=[...visible,...unknown].sort((a,b)=>Number(unlocked.has(b.gameId+"::"+b.id))-Number(unlocked.has(a.gameId+"::"+a.id))||a.title.localeCompare(b.title));
    const tracked=Object.values(achievementCatalog).reduce((n,d)=>n+d.length,0);
    $("achievementUnlocked").textContent=String(achievementRows.length);$("achievementTotal").textContent=String(tracked);
    $("achievementGames").textContent=String(new Set(achievementRows.map(r=>r.game_id)).size);$("achievementCount").textContent=achievementRows.length+" UNLOCKED";
    if(!session){grid.innerHTML='<div class="empty-library"><h3>Sign in to view your achievements.</h3><p>Your Highway Hub account keeps achievements from supported games together.</p><button class="primary-button" id="achievementSignIn">Open account →</button></div>';const b=$("achievementSignIn");if(b)b.onclick=showAccount;return;}
    if(!all.length){grid.innerHTML='<div class="empty-library"><h3>No achievements in this view yet.</h3><p>Play a supported Highway game and unlock your first milestone.</p></div>';return;}
    grid.innerHTML=all.map(a=>{const got=unlocked.has(a.gameId+"::"+a.id),row=achievementRows.find(r=>r.game_id===a.gameId&&r.achievement_id===a.id);return '<article class="hub-achievement'+(got?' unlocked':'')+'"><span class="hub-achievement-icon">'+escapeHtml(a.icon)+'</span><span class="hub-achievement-copy"><strong>'+escapeHtml(a.title)+'</strong><span>'+escapeHtml(a.description)+'</span><span class="hub-achievement-game">'+escapeHtml(achievementGameNames[a.gameId]||a.gameId)+'</span>'+(got&&row?'<span>Unlocked '+escapeHtml(new Date(row.unlocked_at).toLocaleDateString())+'</span>':'')+'</span><span class="hub-achievement-state">'+(got?'UNLOCKED':'LOCKED')+'</span></article>'}).join("");
  }
  async function loadAchievements(){
    if(!supabase||!session){achievementRows=[];renderAchievements();return;}
    $("achievementGrid").innerHTML='<div class="empty-library"><h3>Loading achievements…</h3><p>Syncing your Highway game records.</p></div>';
    try{const {data,error}=await supabase.from("game_achievements").select("game_id,achievement_id,unlocked_at").order("unlocked_at",{ascending:false});if(error)throw error;achievementRows=data||[];renderAchievements();}
    catch(error){$("achievementGrid").innerHTML='<div class="empty-library"><h3>Achievements could not load.</h3><p>'+escapeHtml(error.message||"Check your connection and try again.")+'</p><button class="secondary-button" id="achievementRetry">Try again</button></div>';const b=$("achievementRetry");if(b)b.onclick=loadAchievements;}
  }
  document.querySelectorAll("[data-achievement-filter]").forEach(button=>button.addEventListener("click",()=>{achievementFilter=button.dataset.achievementFilter;document.querySelectorAll("[data-achievement-filter]").forEach(b=>b.classList.toggle("active",b===button));renderAchievements();}));
  async function loadCatalog(){
    try {
      let data=window.HIGHWAY_HUB_GAMES;
      if(!data){
        const response=await fetch(cfg.catalogUrl||"./games.json",{cache:"no-store"});
        if(!response.ok)throw Error("Catalog unavailable");
        data=await response.json();
      }
      games=Array.isArray(data.games)?data.games:[];
      renderGames();
    } catch(e) { $("gamesGrid").innerHTML='<div class="empty-library"><h3>Store catalog unavailable.</h3><p>Check the games.json file and try again.</p></div>'; }
  }
  function renderGames(){
    $("gameCount").textContent=String(games.length).padStart(2,"0")+" TITLES";
    $("gamesGrid").innerHTML=games.map(game=>{
      const ready=!!game.apkUrl;
      const survival=game.id==="highway-survival";return '<article class="game-card"><div class="game-art '+(survival?'survival-art':'highway-art')+'"><div class="art-sun"></div><div class="art-road"></div><div class="art-car">'+(survival?'✚':'◆')+'</div><span class="art-kicker">'+escapeHtml(game.studio||"HIGHWAY STUDIOS")+'</span><span class="art-title">'+(survival?'HIGHWAY<br>SURVIVAL':'HIGHWAY<br>PURSUIT')+'</span></div><div class="game-info"><div class="game-meta"><span class="tag">'+escapeHtml(game.genre||"GAME")+'</span><span class="muted">'+(ready?"AVAILABLE":"COMING SOON")+'</span></div><h3>'+escapeHtml(game.title)+'</h3><p>'+escapeHtml(game.description||"")+'</p><div class="game-footer"><span class="version">VERSION '+escapeHtml(game.version||"—")+'</span><button class="small-button" '+(ready?'data-install="'+escapeHtml(game.id)+'"':'disabled')+'>'+(ready?"Download APK":"Coming soon")+'</button></div></div></article>';
    }).join("");
    $("footerVersion").textContent="CATALOG V"+(games.length?"1":"—");
  }
  function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  $("gamesGrid").addEventListener("click",event=>{
    const button=event.target.closest("[data-install]");if(!button)return;
    const game=games.find(g=>g.id===button.dataset.install);if(!game?.apkUrl)return;
    const native=window.HighwayHubNative;
    if(native&&typeof native.startApkDownload==="function"){
      const downloadId=native.startApkDownload(game.apkUrl,game.title);
      if(!downloadId||String(downloadId).startsWith("ERROR:")){toast(String(downloadId||"Could not start the APK download."));return;}
      button.disabled=true;button.textContent="Downloading…";
      const timer=setInterval(()=>{
        let status;
        try{status=JSON.parse(native.getDownloadStatus(String(downloadId))||"{}")}catch(e){status={status:"failed"}}
        if(status.status==="successful"){
          clearInterval(timer);button.textContent="Opening installer…";
          const result=native.installDownloadedApk(String(downloadId));
          if(result==="permission_required"){toast("Allow Highway Hub to install apps, then return and tap Download APK again.");button.disabled=false;button.textContent="Install APK";}
          else if(String(result).startsWith("ERROR:")){toast(String(result));button.disabled=false;button.textContent="Install APK";}
          else{toast("Android installer opened. Confirm the installation there.");button.textContent="Installer opened";}
        }else if(status.status==="failed"){
          clearInterval(timer);button.disabled=false;button.textContent="Retry download";toast("APK download failed. Please try again.");
        }else{
          const done=Number(status.downloaded||0),total=Number(status.total||0);
          button.textContent=total>0?"Downloading "+Math.floor(done/total*100)+"%":"Downloading…";
        }
      },1200);
      toast("Downloading "+game.title+". Android will ask you to approve installation.");
    }else{
      window.location.href=game.apkUrl;
      toast("Your APK download is starting. Android will ask you to approve installation.");
    }
  });
  document.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>{
    const view=button.dataset.view, library=view==="library", social=view==="social", achievements=view==="achievements";
    $("storeView").classList.toggle("hidden",library||social||achievements);$("libraryView").classList.toggle("hidden",!library);$("socialView").classList.toggle("hidden",!social);$("achievementsView").classList.toggle("hidden",!achievements);
    $("hero").classList.toggle("hidden",library||social||achievements);
    if(achievements)loadAchievements();
    document.querySelectorAll(".nav-item").forEach(item=>item.classList.toggle("active",item.dataset.view===button.dataset.view));
    if(library)toast("Your downloaded games will appear here.");
  }));
  $("browseButton").addEventListener("click",()=>$("storeView").scrollIntoView({behavior:"smooth"}));
  $("profileButton").addEventListener("click",showAccount);$("accountOpen").addEventListener("click",showAccount);
  $("modalClose").addEventListener("click",closeAccount);
  $("accountModal").addEventListener("click",e=>{if(e.target===$("accountModal"))closeAccount();});
  $("authMode").addEventListener("click",()=>setMode(mode==="signup"?"signin":"signup"));
  $("forgotPassword").addEventListener("click",()=>setMode("reset"));
  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();hideNotice();
    const email=$("email").value.trim(),password=$("password").value;
    if(!configured){notice("Your store preview is ready, but real accounts need a Supabase project. Follow the setup steps in HighwayHub/README.md, then add the project details to config.js.");return;}
    $("authSubmit").disabled=true;
    try{
      let result;
      if(mode==="signup")result=await supabase.auth.signUp({email,password,options:{emailRedirectTo:cfg.authRedirectUrl||"highwayhub://auth/callback"}});
      else if(mode==="reset")result=await supabase.auth.resetPasswordForEmail(email,{redirectTo:cfg.authRedirectUrl||"highwayhub://auth/callback"});
      else result=await supabase.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(mode==="signup")notice("Account created. Check your email for the confirmation link, then sign in.");
      else if(mode==="reset")notice("Password reset email sent. Check your inbox.");
      else {session=result.data.session;updateAccount();notice("You are signed in.");setTimeout(closeAccount,900);}
    }catch(error){notice(error.message||"Something went wrong. Please try again.",true);}
    finally{$("authSubmit").disabled=false;}
  });
  $("signOut").addEventListener("click",async()=>{if(supabase)await supabase.auth.signOut();session=null;updateAccount();setMode("signin");toast("Signed out.");});
  window.addEventListener("highwayhub-auth-link",async event=>{
    if(!supabase)return;
    try{
      const callback=new URL(event.detail);
      const params=new URLSearchParams(callback.hash.replace(/^#/,""));
      const access_token=params.get("access_token"),refresh_token=params.get("refresh_token");
      const errorDescription=params.get("error_description")||params.get("error");
      if(errorDescription)throw new Error(decodeURIComponent(errorDescription.replace(/\\+/g," ")));
      if(!access_token||!refresh_token)throw new Error("The email link did not contain a valid sign-in session. Request a new confirmation email.");
      const {data,error}=await supabase.auth.setSession({access_token,refresh_token});
      if(error)throw error;
      session=data.session;updateAccount();showAccount();notice("Email confirmed. Your Highway Hub account is now active.");
    }catch(error){showAccount();notice(error.message||"Could not finish email confirmation.",true);}
  });

  const UPDATE_MANIFEST_URL = "https://gkqludtxqahnpmzhwfkn.supabase.co/storage/v1/object/public/game-downloads/updates.json";
  const installedHubVersion = () => window.HighwayHubNative?.getAppVersion?.() || "0.2.0";
  const compareVersions = (a,b) => {
    const aa=String(a||"0").split(".").map(Number), bb=String(b||"0").split(".").map(Number);
    for(let i=0;i<Math.max(aa.length,bb.length);i++){const x=aa[i]||0,y=bb[i]||0;if(x>y)return 1;if(x<y)return -1;}return 0;
  };
  const activeDownloads = new Map();
  function startUpdateDownload(row,button){
    if(!row.url){toast("No download is available yet.");return;}
    const native=window.HighwayHubNative;
    if(typeof native?.startApkDownload==="function"){
      try{
        const result=String(native.startApkDownload(row.url,row.title)||"");
        if(!/^\d+$/.test(result))throw new Error(result.replace(/^ERROR:?/,"")||"Android could not start the download.");
        row.downloadId=result;row.downloadState="pending";row.button=button;
        activeDownloads.set(result,row);
        button.disabled=true;button.textContent="Queued…";
        const status=$("updateItems").querySelector('[data-download-status="'+row.key+'"]');
        if(status)status.textContent="Queued in Highway Hub. Download continues in the background.";
        toast(row.title+" download queued in Highway Hub.");
      }catch(error){toast(error.message||"Could not start APK download.");}
      return;
    }
    window.open(row.url,"_blank","noopener");
    toast("Opening the APK download. Android will ask you to confirm installation.");
  }
  function openSystemDownloads(){
    const native=window.HighwayHubNative;
    if(typeof native?.openDownloads==="function")native.openDownloads();
    else window.open("https://gkqludtxqahnpmzhwfkn.supabase.co/storage/v1/object/public/game-downloads/","_blank","noopener");
  }
  function refreshActiveDownloads(){
    const native=window.HighwayHubNative;
    if(typeof native?.getDownloadStatus!=="function")return;
    for(const [id,row] of activeDownloads){
      try{
        const status=JSON.parse(native.getDownloadStatus(id)||"{}");
        const label=$("updateItems").querySelector('[data-download-status="'+row.key+'"]');
        row.button=$("updateItems").querySelector('[data-update-key="'+row.key+'"]')||row.button;
        if(status.status==="running"||status.status==="pending"||status.status==="paused"){
          const percent=status.total>0?Math.floor(status.downloaded*100/status.total):0;
          if(row.button){row.button.disabled=true;row.button.textContent=status.total>0?"Downloading "+percent+"%":"Downloading…";}
          if(label)label.textContent=status.status==="paused"?"Download paused by Android.":"Downloading in Highway Hub… "+(status.total>0?percent+"%":"");
        }else if(status.status==="successful"){
          row.downloadState="successful";
          if(row.button){row.button.disabled=false;row.button.textContent="Install now";row.button.dataset.installApk="true";}
          const installerResult=String(native.installDownloadedApk?.(id)||"unavailable");
          if(installerResult==="launched"){
            if(label)label.textContent="Download complete. Android's installer has opened; confirm the update there.";
          }else if(installerResult==="permission_required"){
            if(label)label.textContent="Allow Highway Hub to install apps on the Android settings screen, return here, then tap Install now.";
          }else if(label){
            label.textContent=installerResult.startsWith("ERROR:")?installerResult.slice(6):"Download complete. Tap Install now to open Android's installer.";
          }
          activeDownloads.delete(id);
        }else if(status.status==="failed"){
          if(row.button){row.button.disabled=false;row.button.textContent="Retry download";row.button.dataset.openDownloads="";}
          if(label)label.textContent="Download failed (Android error "+(status.reason||"unknown")+"). You can retry.";
          row.downloadId=null;row.downloadState="failed";activeDownloads.delete(id);
        }
      }catch(error){}
    }
  }
  setInterval(refreshActiveDownloads,1200);
  async function checkForUpdates(showPanel=true){
    const button=$("updatesButton"), panel=$("updatePanel"), summary=$("updateSummary"), items=$("updateItems");
    if(button){button.disabled=true;button.textContent="Checking…";button.setAttribute("aria-busy","true");}
    if(showPanel)panel?.classList.remove("hidden");
    if(summary)summary.textContent="Checking Highway Hub’s Supabase update catalog…";
    if(items&&showPanel)items.innerHTML='<p class="fine-print">Contacting the update service…</p>';
    try{
      if(showPanel)await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,60)));
      let manifest;
      const native=window.HighwayHubNative;
      if(typeof native?.getUpdateManifest==="function"){
        const raw=String(native.getUpdateManifest()||"");
        if(!raw)throw new Error("Android returned an empty update catalog.");
        manifest=JSON.parse(raw);
        if(manifest._error)throw new Error(manifest._error);
      }else{
        const response=await fetch(UPDATE_MANIFEST_URL+"?refresh="+Date.now(),{cache:"no-store"});
        if(!response.ok)throw new Error("Update manifest returned HTTP "+response.status);
        manifest=await response.json();
      }
      const hub=manifest.hub||{};
      const currentHub=installedHubVersion();
      const currentHubCode=Number(native?.getAppVersionCode?.()||0);
      const hubVersionCompare=compareVersions(hub.version,currentHub);
      const hubAvailable=hubVersionCompare>0||(hubVersionCompare===0&&Number(hub.versionCode||0)>currentHubCode);
      const rows=[];
      rows.push({key:"highway-hub",title:"Highway Hub",current:"Installed "+currentHub,latest:"Latest "+(hub.version||"unknown"),available:hubAvailable,url:hub.apkUrl,sha256:hub.sha256||"",notes:hub.releaseNotes||[],kind:"launcher"});
      for(const game of (manifest.games||[])){
        let installed="",installedCode=0;
        try{
          installed=window.HighwayHubNative?.getInstalledVersion?.(game.packageName)||"";
          installedCode=Number(window.HighwayHubNative?.getInstalledVersionCode?.(game.packageName)||0);
        }catch(e){}
        const isInstalled=!!installed;
        const versionCompare=compareVersions(game.version,installed);
        const available=isInstalled?(versionCompare>0||(versionCompare===0&&Number(game.versionCode||0)>installedCode)):false;
        const currentLabel=isInstalled?"Installed "+installed+(installedCode?" (build "+installedCode+")":""):"Not detected as installed";
        const latestLabel="Latest "+(game.version||"unknown")+(game.versionCode?" (build "+game.versionCode+")":"");
        rows.push({key:"game:"+game.id,title:game.title||game.id,current:currentLabel,latest:latestLabel,available,url:game.apkUrl,sha256:game.sha256||"",notes:game.releaseNotes||[],kind:"game",installed:isInstalled});
      }
      items.innerHTML=rows.map(row=>{
        const canDownload=!!row.url&&(row.available||(row.kind==="game"&&!row.installed));
        const statusText=row.available?"UPDATE READY":row.kind==="launcher"?"UP TO DATE":row.installed?"UP TO DATE":"AVAILABLE";
        const buttonText=row.available?(row.kind==="launcher"?"Update Hub":"Update"):(row.kind==="game"&&!row.installed?"Install":"Up to date");
        return '<article class="update-item"><div class="update-item-copy"><strong>'+escapeHtml(row.title)+'</strong><span>'+escapeHtml(row.current)+' · '+escapeHtml(row.latest)+'</span>'+(row.notes.length?'<small>'+row.notes.map(escapeHtml).join(" • ")+'</small>':"")+'<small class="download-status" data-download-status="'+escapeHtml(row.key)+'"></small></div><div class="update-item-action"><span class="'+(row.available?"update-available":"update-current")+'">'+statusText+'</span><button class="small-button" '+(canDownload?'':'disabled')+' data-update-key="'+escapeHtml(row.key)+'">'+buttonText+'</button></div></article>';
      }).join("");
      items.querySelectorAll("[data-update-key]").forEach(button=>button.addEventListener("click",()=>{
        const row=rows.find(r=>r.key===button.dataset.updateKey);
        if(!row)return;
        if(row.downloadState==="successful"||button.dataset.installApk==="true"){
          const result=String(window.HighwayHubNative?.installDownloadedApk?.(row.downloadId)||"unavailable");
          const status=$("updateItems").querySelector('[data-download-status="'+row.key+'"]');
          if(result==="launched"){if(status)status.textContent="Android's installer is open. Confirm the installation to update Highway Hub.";}
          else if(result==="permission_required"){if(status)status.textContent="Allow installs from Highway Hub in Android settings, return here, and tap Install now again.";}
          else if(status)status.textContent=result.startsWith("ERROR:")?result.slice(6):"Installer unavailable. You can open Android Downloads.";
          return;
        }
        startUpdateDownload(row,button);
      }));
      const ready=rows.filter(r=>r.available).length;
      const newInstalls=rows.filter(r=>r.kind==="game"&&!r.installed&&r.url).length;
      summary.textContent=ready||newInstalls?ready+" update"+(ready===1?" is":"s are")+" and "+newInstalls+" new install"+(newInstalls===1?" is":"s are")+" available. APKs download through Highway Hub; Android will ask you to confirm each installation.":"Update check complete. The latest published versions are shown below.";
      if(ready>0||newInstalls>0)panel?.classList.remove("hidden");
      if(showPanel)toast("Update check complete.");
    }catch(error){
      if(summary)summary.textContent="Could not check updates: "+(error.message||"network error")+". Check your connection and try again.";
      if(items)items.innerHTML='<p class="fine-print">The Supabase update service could not be reached. Check your connection and try again.</p>';
    }finally{if(button){button.disabled=false;button.textContent="Check for updates";button.removeAttribute("aria-busy");}}
  }
  if(supabase){supabase.auth.getSession().then(({data})=>{session=data.session;updateAccount();if(session)loadAchievements();});supabase.auth.onAuthStateChange((_event,next)=>{session=next;updateAccount();if(session)loadAchievements();else{achievementRows=[];renderAchievements();}});}
  updateAccount();loadCatalog();setMode("signin");
})();