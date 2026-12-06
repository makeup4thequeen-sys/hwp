(() => {
  const cfg = window.HIGHWAY_HUB_CONFIG || {};
  const $ = id => document.getElementById(id);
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
      return '<article class="game-card"><div class="game-art highway-art"><div class="art-sun"></div><div class="art-road"></div><div class="art-car">◆</div><span class="art-kicker">'+escapeHtml(game.studio||"HIGHWAY STUDIOS")+'</span><span class="art-title">HIGHWAY<br>PURSUIT</span></div><div class="game-info"><div class="game-meta"><span class="tag">'+escapeHtml(game.genre||"GAME")+'</span><span class="muted">'+(ready?"AVAILABLE":"COMING SOON")+'</span></div><h3>'+escapeHtml(game.title)+'</h3><p>'+escapeHtml(game.description||"")+'</p><div class="game-footer"><span class="version">VERSION '+escapeHtml(game.version||"—")+'</span><button class="small-button" '+(ready?'data-install="'+escapeHtml(game.id)+'"':'disabled')+'>'+(ready?"Download APK":"Coming soon")+'</button></div></div></article>';
    }).join("");
    $("footerVersion").textContent="CATALOG V"+(games.length?"1":"—");
  }
  function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  $("gamesGrid").addEventListener("click",event=>{
    const button=event.target.closest("[data-install]");if(!button)return;
    const game=games.find(g=>g.id===button.dataset.install);if(!game?.apkUrl)return;
    window.location.href=game.apkUrl;
    toast("Your APK download is starting. Android will ask you to approve installation.");
  });
  document.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>{
    const library=button.dataset.view==="library";
    $("storeView").classList.toggle("hidden",library);$("libraryView").classList.toggle("hidden",!library);
    $("hero").classList.toggle("hidden",library);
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
  function startUpdateDownload(row){
    if(!row.url){toast("No download is available yet.");return;}
    const native=window.HighwayHubNative;
    if(!native?.downloadApk || !native?.getDownloadStatus || !native?.installDownloaded){
      if(native?.openUrl) native.openUrl(row.url); else window.open(row.url,"_blank","noopener");
      toast("Opening APK download. Install it when Android prompts.");
      return;
    }
    const id=native.downloadApk(row.url,row.title+" update");
    if(!id){toast("Could not start the APK download.");return;}
    const button=document.querySelector('[data-download-id="'+id+'"]');
    const target=row.button;
    if(target){target.disabled=true;target.textContent="0%";}
    toast("Downloading "+row.title+"…");
    const poll=()=>{
      let state;
      try{state=JSON.parse(native.getDownloadStatus(id));}catch(e){state={status:"error"};}
      if(target && state.status==="downloading"){target.textContent=(state.progress||0)+"%";return;}
      if(state.status==="complete"){
        clearInterval(timer);
        if(target){target.disabled=false;target.textContent="Install update";target.onclick=()=>{
          const ok=native.installDownloaded(id,row.sha256||"");
          if(ok){target.disabled=true;target.textContent="Opening installer…";toast("Android is opening the installer. Approve the update there.");}
          else toast("Install could not start. Check Android's install permission and the APK checksum.");
        };}
        toast(row.title+" downloaded. Ready to install.");
      }else if(state.status==="failed"||state.status==="error"||state.status==="missing"){
        clearInterval(timer);if(target){target.disabled=false;target.textContent="Retry download";}
        toast("Download failed. Check your connection and retry.");
      }
    };
    const timer=setInterval(poll,900);activeDownloads.set(id,timer);poll();
  }
  async function checkForUpdates(showPanel=true){
    const button=$("updatesButton"), panel=$("updatePanel"), summary=$("updateSummary"), items=$("updateItems");
    if(button){button.disabled=true;button.textContent="Checking…";}
    if(showPanel)panel?.classList.remove("hidden");
    if(summary)summary.textContent="Checking the published GitHub build manifest…";
    try{
      const response=await fetch(UPDATE_MANIFEST_URL+"?refresh="+Date.now(),{cache:"no-store"});
      if(!response.ok)throw new Error("Update manifest returned HTTP "+response.status);
      const manifest=await response.json();
      const repositoryUrl=manifest.repository?.url||"https://github.com/makeup4thequeen-sys/hwp";
      const repoLink=$("repositoryLink");if(repoLink)repoLink.href=repositoryUrl;
      const hub=manifest.hub||{};
      const currentHub=installedHubVersion();
      const hubAvailable=compareVersions(hub.version,currentHub)>0;
      const rows=[];
      rows.push({title:"Highway Hub",current:"Installed "+currentHub,latest:"Latest "+(hub.version||"unknown"),available:hubAvailable,url:hub.apkUrl,sha256:hub.sha256||"",notes:hub.releaseNotes||[],kind:"launcher"});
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
        rows.push({title:game.title||game.id,current:currentLabel,latest:latestLabel,available,url:game.apkUrl,sha256:game.sha256||"",notes:game.releaseNotes||[],kind:"game",installed:isInstalled});
      }
      items.innerHTML=rows.map(row=>'<article class="update-item"><div class="update-item-copy"><strong>'+escapeHtml(row.title)+'</strong><span>'+escapeHtml(row.current)+' · '+escapeHtml(row.latest)+'</span>'+(row.notes.length?'<small>'+row.notes.map(escapeHtml).join(" • ")+'</small>':"")+'</div><div class="update-item-action">'+(row.available?'<span class="update-available">UPDATE READY</span>':row.kind==="launcher"?"<span class=\"update-current\">"+(hubAvailable?"UPDATE READY":"UP TO DATE")+"</span>":row.installed?'<span class="update-current">UP TO DATE</span>':'<span class="update-current">AVAILABLE</span>')+'<button class="small-button" '+(row.available||row.kind==="game"&&!row.installed?'':'disabled')+' data-update-url="'+escapeHtml(row.url||"")+'" data-update-title="'+escapeHtml(row.title)+'">'+(row.available||row.kind==="game"&&!row.installed?"Download":"Up to date")+'</button></div></article>').join("");
      items.querySelectorAll("[data-update-url]").forEach(button=>button.addEventListener("click",()=>{
        const row=rows.find(r=>r.title===button.dataset.updateTitle);
        if(row){row.button=button;startUpdateDownload(row);}
      }));
      const ready=rows.filter(r=>r.available).length;
      summary.textContent=ready?ready+" update"+(ready===1?" is":"s are")+" ready. Downloads are published from the linked GitHub repository.":"Update check complete. The latest published versions are shown below.";
      if(ready>0)panel?.classList.remove("hidden");
      if(showPanel)toast("Update check complete.");
    }catch(error){
      if(summary)summary.textContent="Could not check updates: "+(error.message||"network error")+". Check your connection and try again.";
      if(items)items.innerHTML='<p class="fine-print">Repository source: <a href="https://github.com/makeup4thequeen-sys/hwp" target="_blank" rel="noopener">makeup4thequeen-sys/hwp</a></p>';
    }finally{if(button){button.disabled=false;button.textContent="Check for updates";}}
  }
  $("updatesButton")?.addEventListener("click",()=>checkForUpdates(true));
  if(supabase){supabase.auth.getSession().then(({data})=>{session=data.session;updateAccount();});supabase.auth.onAuthStateChange((_event,next)=>{session=next;updateAccount();});}
  updateAccount();loadCatalog();setMode("signin");checkForUpdates(false);
})();