(function(){
  const $=id=>document.getElementById(id);
  const client=window.HIGHWAY_HUB_SUPABASE;
  if(!client)return;
  let user=null, profile=null, avatarFile=null, bannerFile=null, chatFriends=[], activeChatUser=null, chatChannel=null;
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
    // Add decline actions beside each incoming request.
    $("incomingRequests").innerHTML=incoming.length?incoming.map(r=>{const p=byId[r.sender_id];return p?userCard(p,"Accept","accept",'data-request-id="'+esc(r.id)+'"') .replace('</button></div>','</button><button class="small-button secondary-button" data-social-action="decline" data-request-id="'+esc(r.id)+'">Decline</button></div>'):"";}).join(""):"<p class='empty-social'>No incoming requests.</p>";
    const friends=accepted.map(r=>({profile:byId[r.sender_id===user.id?r.recipient_id:r.sender_id],requestId:r.id})).filter(x=>x.profile);
    $("friendCount").textContent=String(friends.length);
    $("friendsList").innerHTML=friends.length?friends.map(x=>userCard(x.profile,"Remove","remove",'data-request-id="'+esc(x.requestId)+'"')).join(""):"<p class='empty-social'>No friends yet. Search for a username to add your first friend.</p>";
    chatFriends=friends.map(x=>x.profile);
    await loadConversations();
    if(activeChatUser&&!chatFriends.some(p=>p.id===activeChatUser.id)){activeChatUser=null;renderChatEmpty("That driver is no longer in your friends list.");}
  }
  async function load(){
    if(!user){$("socialSignedOut").classList.remove("hidden");$("socialWorkspace").classList.add("hidden");return;}
    $("socialSignedOut").classList.add("hidden");$("socialWorkspace").classList.remove("hidden");
    try{await ensureProfile();renderProfile();await loadNetwork();setupChatRealtime();}
    catch(e){status(e.message||"Could not load your profile.",true);}
  }

  function renderChatEmpty(message){$("chatThreadHead").textContent=activeChatUser?"@"+activeChatUser.username:"Select a friend";$("chatMessages").innerHTML='<div class="chat-empty"><div><strong>Driver chat</strong>'+esc(message)+'</div></div>';}
  function renderChatContacts(unread={},last={}){
    if(!chatFriends.length){$("chatContacts").innerHTML='<div class="chat-empty">Add a friend first. Private chat is available between accepted friends.</div>';return;}
    const sorted=[...chatFriends].sort((a,b)=>(last[b.id]?.created_at||"").localeCompare(last[a.id]?.created_at||""));
    $("chatContacts").innerHTML=sorted.map(p=>{const recent=last[p.id],count=unread[p.id]||0,src=publicImage(p.avatar_path);return '<button type="button" class="chat-contact '+(activeChatUser?.id===p.id?"active":"")+'" data-chat-user="'+esc(p.id)+'">'+(src?'<img src="'+esc(src)+'" alt="">':'<div class="social-user-avatar social-user-fallback">'+esc((p.username||"?")[0].toUpperCase())+'</div>')+'<span class="chat-contact-copy"><strong>@'+esc(p.username)+'</strong><span>'+esc(recent?.body||"Start a conversation")+'</span></span>'+(count?'<span class="unread-count">'+count+'</span>':"")+'</button>';}).join("");
  }
  async function loadConversations(){
    if(!user)return;
    const {data,error}=await client.from("hub_messages").select("id,sender_id,recipient_id,body,created_at,read_at").or("sender_id.eq."+user.id+",recipient_id.eq."+user.id).order("created_at",{ascending:false}).limit(300);
    if(error)throw error;
    const unread={},last={};for(const m of data||[]){const other=m.sender_id===user.id?m.recipient_id:m.sender_id;if(!last[other])last[other]=m;if(m.recipient_id===user.id&&!m.read_at)unread[other]=(unread[other]||0)+1;}
    renderChatContacts(unread,last);
  }
  async function openChat(friendId){
    const friend=chatFriends.find(p=>p.id===friendId);if(!friend)return;activeChatUser=friend;renderChatContacts();
    $("chatThreadHead").textContent="@"+friend.username;
    const input=$("chatInput");input.disabled=false;input.readOnly=false;$("chatSend").disabled=false;
    const chatStatus=$("chatStatus");if(chatStatus){chatStatus.textContent="";chatStatus.classList.remove("error");}
    $("chatMessages").innerHTML='<div class="chat-empty">Loading conversation…</div>';
    const filter="and(sender_id.eq."+user.id+",recipient_id.eq."+friendId+"),and(sender_id.eq."+friendId+",recipient_id.eq."+user.id+")";
    const {data,error}=await client.from("hub_messages").select("id,sender_id,recipient_id,body,created_at,read_at").or(filter).order("created_at",{ascending:true}).limit(300);
    if(error){$("chatMessages").innerHTML='<div class="chat-empty">'+esc(error.message)+'</div>';return;}
    renderMessages(data||[]);
    const marked=await client.from("hub_messages").update({read_at:new Date().toISOString()}).eq("sender_id",friendId).eq("recipient_id",user.id).is("read_at",null);
    if(marked.error)status("Messages loaded, but read status could not be updated.",true);
    await loadConversations();
    input.focus({preventScroll:true});
    window.HighwayHubNative?.focusChatInput?.();
  }
  function renderMessages(messages){
    $("chatMessages").innerHTML=messages.length?messages.map(m=>'<div class="chat-bubble '+(m.sender_id===user.id?"mine":"")+'">'+esc(m.body).split(String.fromCharCode(10)).join("<br>")+'<span class="chat-time">'+new Date(m.created_at).toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+'</span></div>').join(""):'<div class="chat-empty"><div><strong>No messages yet.</strong>Say hello and start the conversation.</div></div>';
    $("chatMessages").scrollTop=$("chatMessages").scrollHeight;
  }
  $("chatContacts")?.addEventListener("click",e=>{const button=e.target.closest("[data-chat-user]");if(button&&user)openChat(button.dataset.chatUser);});
  $("chatCompose")?.addEventListener("submit",async e=>{
    e.preventDefault();
    const input=$("chatInput"),body=input.value.trim(),recipient=activeChatUser;
    const chatStatus=$("chatStatus"),button=$("chatSend");
    if(!user||!recipient||!body||body.length>2000){
      if(chatStatus){chatStatus.textContent=!recipient?"Choose a friend before sending a message.":"Write a message before sending.";chatStatus.classList.add("error");}
      return;
    }
    button.disabled=true;
    if(chatStatus){chatStatus.textContent="Sending…";chatStatus.classList.remove("error");}
    try{
      const {error}=await client.from("hub_messages").insert({sender_id:user.id,recipient_id:recipient.id,body});
      if(error)throw error;
      input.value="";
      if(chatStatus)chatStatus.textContent="Message sent.";
      await openChat(recipient.id);
      if(chatStatus)chatStatus.textContent="Message sent.";
    }catch(err){
      const message=err?.message||"Message could not be sent. Check your connection and try again.";
      if(chatStatus){chatStatus.textContent=message;chatStatus.classList.add("error");}
      status(message,true);
    }finally{button.disabled=!activeChatUser;}
  });
  $("chatInput")?.addEventListener("keydown",e=>{
    if(e.key==="Enter"){e.preventDefault();$("chatCompose")?.requestSubmit();}
  });
  function setupChatRealtime(){
    if(chatChannel){client.removeChannel(chatChannel);chatChannel=null;}if(!user)return;
    chatChannel=client.channel("hub-chat-"+user.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"hub_messages",filter:"recipient_id=eq."+user.id},async payload=>{await loadConversations();if(activeChatUser&&payload.new.sender_id===activeChatUser.id)await openChat(activeChatUser.id);}).subscribe();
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
        const {error}=await client.from("hub_friend_requests").delete().eq("id",requestId).eq("status","accepted");
        if(error)throw error;await loadNetwork();
      }
    }catch(err){status(err.message||"That action failed.",true);button.disabled=false;}
  });
  client.auth.getSession().then(({data})=>{user=data.session?.user||null;load();});
  client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;profile=null;activeChatUser=null;chatFriends=[];if(chatChannel){client.removeChannel(chatChannel);chatChannel=null;}load();});
})();