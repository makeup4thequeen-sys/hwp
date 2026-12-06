(function(){
  const $=id=>document.getElementById(id);
  const client=window.HIGHWAY_HUB_SUPABASE;
  if(!client)return;
  let user=null, profile=null, avatarFile=null, bannerFile=null;
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const status=(message,error=false)=>{const el=$("profileStatus");if(el){el.textContent=message;el.style.color=error?"#ff9ba7":"#55e0d0";}};
  function publicImage(path){return path?client.storage.from("hub-profile-images").getPublicUrl(path).data.publicUrl:"";}
  function userCard(p,buttonLabel,action,extra=""){
    const src=publicImage(p.avatar_path), initial=esc((p.username||"?").slice(0,1).toUpperCase());
    return '<div class="social-user-row">'+(src?'<img class="social-user-avatar" src="'+esc(src)+'" alt="">':'<div class="social-user-avatar social-user-fallback">'+initial+'</div>')+'<div class="social-user-info"><strong>@'+esc(p.username)+'</strong><span>'+esc(p.bio||"No bio yet.")+'</span></div>'+(buttonLabel?'<button class="small-button" data-social-action="'+action+'" data-user-id="'+esc(p.id)+'" '+extra+'>'+buttonLabel+'</button>':"")+'</div>';
  }
  function setImagePreview(kind,path){
    const img=$(kind==="avatar"?"profileAvatarPreview":"profileBannerPreview");
    if(!img)return;
    if(path){img.src=path;img.classList.remove("hidden");}
    else{img.removeAttribute("src");img.classList.add("hidden");}
    if(kind==="avatar")$("profileAvatarFallback").classList.toggle("hidden",!!path);
  }
  async function ensureProfile(){
    const {data,error}=await client.from("hub_profiles").select("*").eq("id",user.id).maybeSingle();
    if(error)throw error;
    if(data){profile=data;return;}
    const username="driver_"+user.id.replace(/-/g,"").slice(0,8);
    const {data:created,error:createError}=await client.from("hub_profiles").insert({id:user.id,username,bio:""}).select().single();
    if(createError)throw createError;
    profile=created;
  }
  function renderProfile(){
    $("profileUsername").value=profile.username||"";
    $("profileBio").value=profile.bio||"";
    $("profileHandle").textContent="@"+(profile.username||"driver");
    $("profileAvatarFallback").textContent=(profile.username||"H").slice(0,1).toUpperCase();
    setImagePreview("avatar",publicImage(profile.avatar_path));
    setImagePreview("banner",publicImage(profile.banner_path));
  }
  async function loadNetwork(){
    const {data:requests,error}=await client.from("hub_friend_requests").select("*").or("sender_id.eq."+user.id+",recipient_id.eq."+user.id).order("created_at",{ascending:false}).limit(150);
    if(error)throw error;
    const incoming=(requests||[]).filter(r=>r.recipient_id===user.id&&r.status==="pending");
    const accepted=(requests||[]).filter(r=>r.status==="accepted");
    const ids=[...new Set([...incoming.map(r=>r.sender_id),...accepted.map(r=>r.sender_id===user.id?r.recipient_id:r.sender_id)])];
    let people=[];
    if(ids.length){const result=await client.from("hub_profiles").select("id,username,bio,avatar_path,banner_path").in("id",ids);if(result.error)throw result.error;people=result.data||[];}
    const byId=Object.fromEntries(people.map(p=>[p.id,p]));
    $("incomingRequests").innerHTML=incoming.length?incoming.map(r=>byId[r.sender_id]?userCard(byId[r.sender_id],"Accept","accept")+"" : "").join(""):"<p class='empty-social'>No incoming requests.</p>";
    // Add decline actions beside each incoming request.
    $("incomingRequests").innerHTML=incoming.length?incoming.map(r=>{const p=byId[r.sender_id];return p?userCard(p,"Accept","accept",'data-request-id="'+esc(r.id)+'"') .replace('</button></div>','</button><button class="small-button secondary-button" data-social-action="decline" data-request-id="'+esc(r.id)+'">Decline</button></div>'):"";}).join(""):"<p class='empty-social'>No incoming requests.</p>";
    const friends=accepted.map(r=>byId[r.sender_id===user.id?r.recipient_id:r.sender_id]).filter(Boolean);
    $("friendCount").textContent=String(friends.length);
    $("friendsList").innerHTML=friends.length?friends.map(p=>userCard(p,"Remove","remove")).join(""):"<p class='empty-social'>No friends yet. Search for a username to add your first friend.</p>";
  }
  async function load(){
    if(!user){$("socialSignedOut").classList.remove("hidden");$("socialWorkspace").classList.add("hidden");return;}
    $("socialSignedOut").classList.add("hidden");$("socialWorkspace").classList.remove("hidden");
    try{await ensureProfile();renderProfile();await loadNetwork();}
    catch(e){status(e.message||"Could not load your profile.",true);}
  }
  async function uploadImage(file,kind){
    if(!file)return profile[kind+"_path"]||null;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a PNG, JPG or WebP image.");
    if(file.size>3*1024*1024)throw new Error("Images must be 3 MB or smaller.");
    const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
    const path=user.id+"/"+kind+"."+ext;
    const {error}=await client.storage.from("hub-profile-images").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
    if(error)throw error;
    return path;
  }
  $("socialSignIn")?.addEventListener("click",()=>{$("profileButton").click();});
  $("profileAvatarInput")?.addEventListener("change",e=>{avatarFile=e.target.files?.[0]||null;if(avatarFile)setImagePreview("avatar",URL.createObjectURL(avatarFile));});
  $("profileBannerInput")?.addEventListener("change",e=>{bannerFile=e.target.files?.[0]||null;if(bannerFile)setImagePreview("banner",URL.createObjectURL(bannerFile));});
  $("saveProfileButton")?.addEventListener("click",async()=>{
    if(!user)return;
    const username=$("profileUsername").value.trim(),bio=$("profileBio").value.trim();
    if(!/^[A-Za-z0-9_]{3,20}$/.test(username)){status("Username must be 3–20 characters using letters, numbers or underscores.",true);return;}
    if(bio.length>200){status("Your bio must be 200 characters or fewer.",true);return;}
    const button=$("saveProfileButton");button.disabled=true;status("Saving your profile…");
    try{
      const avatar_path=await uploadImage(avatarFile,"avatar");
      const banner_path=await uploadImage(bannerFile,"banner");
      const {data,error}=await client.from("hub_profiles").update({username,bio,avatar_path,banner_path,updated_at:new Date().toISOString()}).eq("id",user.id).select().single();
      if(error)throw error;
      profile=data;avatarFile=null;bannerFile=null;$("profileAvatarInput").value="";$("profileBannerInput").value="";renderProfile();status("Profile saved.");
    }catch(e){status(e.code==="23505"?"That username is already taken. Choose another.":e.message||"Could not save your profile.",true);}
    finally{button.disabled=false;}
  });
  async function searchFriends(){
    const query=$("friendSearchInput").value.trim();
    if(!/^[A-Za-z0-9_]{3,20}$/.test(query)){$("friendSearchResults").innerHTML="<p class='empty-social'>Enter at least 3 letters, numbers or underscores.</p>";return;}
    $("friendSearchResults").innerHTML="<p class='fine-print'>Searching…</p>";
    const {data,error}=await client.from("hub_profiles").select("id,username,bio,avatar_path,banner_path").ilike("username",query+"%").neq("id",user.id).limit(8);
    if(error){$("friendSearchResults").innerHTML="<p class='empty-social'>"+esc(error.message)+"</p>";return;}
    $("friendSearchResults").innerHTML=data.length?data.map(p=>userCard(p,"Add friend","add")).join(""):"<p class='empty-social'>No matching drivers found.</p>";
  }
  $("friendSearchButton")?.addEventListener("click",searchFriends);
  $("friendSearchInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchFriends();}});
  document.addEventListener("click",async e=>{
    const button=e.target.closest("[data-social-action]");if(!button||!user)return;
    const action=button.dataset.socialAction,id=button.dataset.userId,requestId=button.dataset.requestId;
    button.disabled=true;
    try{
      if(action==="add"){
        const {data,error}=await client.from("hub_friend_requests").select("*").or("sender_id.eq."+user.id+",recipient_id.eq."+user.id);
        if(error)throw error;
        const existing=(data||[]).find(r=>(r.sender_id===user.id&&r.recipient_id===id)||(r.sender_id===id&&r.recipient_id===user.id));
        if(existing?.status==="accepted"){status("You are already friends.");return;}
        if(existing?.status==="pending"){status(existing.recipient_id===user.id?"That driver already sent you a request. Check Incoming.":"Friend request already sent.");return;}
        if(existing){const del=await client.from("hub_friend_requests").delete().eq("id",existing.id);if(del.error)throw del.error;}
        const {error:sendError}=await client.from("hub_friend_requests").insert({sender_id:user.id,recipient_id:id,status:"pending"});
        if(sendError)throw sendError;
        status("Friend request sent.");await loadNetwork();
      }else if(action==="accept"||action==="decline"){
        const {error}=await client.from("hub_friend_requests").update({status:action==="accept"?"accepted":"declined",updated_at:new Date().toISOString()}).eq("id",requestId);
        if(error)throw error;await loadNetwork();
      }else if(action==="remove"){
        const {error}=await client.from("hub_friend_requests").delete().eq("status","accepted").or("sender_id.eq."+user.id+",recipient_id.eq."+user.id).or("sender_id.eq."+id+",recipient_id.eq."+id);
        if(error)throw error;await loadNetwork();
      }
    }catch(err){status(err.message||"That action failed.",true);button.disabled=false;}
  });
  client.auth.getSession().then(({data})=>{user=data.session?.user||null;load();});
  client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;profile=null;load();});
})();