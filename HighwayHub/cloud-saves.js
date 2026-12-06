// Shared cloud-save adapter for games published through Highway Hub.
// Games must explicitly integrate this API; it does not scrape another app's local storage.
(() => {
  const client = window.HIGHWAY_HUB_SUPABASE;
  if (!client) return;
  const table = "game_cloud_saves";
  const validId = value => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,99}$/i.test(value);
  const validSlot = value => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value);
  async function userId() {
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error("Sign in to Highway Hub before syncing game progress.");
    return data.user.id;
  }
  async function save(gameId, saveData, slot = "default") {
    if (!validId(gameId) || !validSlot(slot)) throw new Error("Invalid game ID or save slot.");
    if (saveData === undefined) throw new Error("There is no save data to upload.");
    const serialized = JSON.stringify(saveData);
    if (typeof serialized !== "string" || serialized.length > 1000000) throw new Error("Save data is too large (1 MB maximum).");
    const owner = await userId();
    const { data, error } = await client.from(table).upsert({
      user_id: owner, game_id: gameId, save_slot: slot,
      save_data: JSON.parse(serialized), updated_at: new Date().toISOString()
    }, { onConflict: "user_id,game_id,save_slot" }).select("game_id,save_slot,revision,updated_at").single();
    if (error) throw error;
    return data;
  }
  async function load(gameId, slot = "default") {
    if (!validId(gameId) || !validSlot(slot)) throw new Error("Invalid game ID or save slot.");
    await userId();
    const { data, error } = await client.from(table).select("save_data,revision,updated_at")
      .eq("game_id", gameId).eq("save_slot", slot).maybeSingle();
    if (error) throw error;
    return data || null;
  }
  async function list() {
    await userId();
    const { data, error } = await client.from(table)
      .select("game_id,save_slot,revision,updated_at").order("updated_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }
  async function remove(gameId, slot = "default") {
    if (!validId(gameId) || !validSlot(slot)) throw new Error("Invalid game ID or save slot.");
    await userId();
    const { error } = await client.from(table).delete().eq("game_id", gameId).eq("save_slot", slot);
    if (error) throw error;
  }
  window.HighwayHubCloudSaves = Object.freeze({ save, load, list, remove });
  const publish = signedIn => {
    const status = document.getElementById("cloudSaveStatus");
    if (status) status.textContent = signedIn
      ? "Cloud saves ready — supported games can sync to this account."
      : "Sign in to enable cloud saves for supported games.";
    window.dispatchEvent(new CustomEvent("highwayhub-cloud-state", { detail: { signedIn } }));
  };
  client.auth.getSession().then(({ data }) => publish(!!data.session));
  client.auth.onAuthStateChange((_event, session) => publish(!!session));
})();
