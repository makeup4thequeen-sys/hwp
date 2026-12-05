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

  if(supabase){supabase.auth.getSession().then(({data})=>{session=data.session;updateAccount();});supabase.auth.onAuthStateChange((_event,next)=>{session=next;updateAccount();});}
  updateAccount();loadCatalog();setMode("signin");
})();