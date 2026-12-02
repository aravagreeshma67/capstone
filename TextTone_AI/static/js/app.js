const $ = (id) => document.getElementById(id);
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);
let selectedTone = "Professional";
let currentResult = "";
let currentOriginal = "";
let historyItems = [];
let favorites = [];
let currentUser = null;
let isSignUp = false;

const input = $("inputText");
const toneButtons = [...document.querySelectorAll(".tone-option")];

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}
function authMessage(message, good=false) {
  const el = $("authMessage");
  el.textContent = message;
  el.style.color = good ? "#238b68" : "";
}
function setAuthMode(signup) {
  isSignUp = signup;
  $("authHeading").textContent = signup ? "Create your account." : "Welcome back.";
  $("authSubtitle").textContent = signup ? "Your personal writing space starts here." : "Sign in to continue finding your words.";
  $("authSubmit").textContent = signup ? "Create account" : "Sign in";
  $("nameField").classList.toggle("hidden", !signup);
  $("authPassword").autocomplete = signup ? "new-password" : "current-password";
  $("authSwitchText").innerHTML = signup
    ? 'Already have an account? <button type="button" id="authSwitch">Sign in</button>'
    : 'New to TextTone? <button type="button" id="authSwitch">Create an account</button>';
  $("authSwitch").addEventListener("click", () => { setAuthMode(!isSignUp); authMessage(""); });
  authMessage("");
}
async function enterApp(user) {
  currentUser = user;
  $("authScreen").classList.add("hidden");
  $("appShell").classList.remove("hidden");
  $("userEmail").textContent = user.email || "";
  await Promise.all([loadHistory(), loadFavorites()]);
}
function leaveApp() {
  currentUser = null;
  historyItems = [];
  favorites = [];
  $("appShell").classList.add("hidden");
  $("authScreen").classList.remove("hidden");
  $("userEmail").textContent = "";
  renderHistory();
  renderFavorites();
}
$("authSwitch").addEventListener("click", () => setAuthMode(true));
$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  $("authSubmit").disabled = true;
  authMessage(isSignUp ? "Creating your account..." : "Signing you in...", true);
  try {
    if (isSignUp) {
      const {data, error} = await supabaseClient.auth.signUp({
        email, password,
        options: { data: { display_name: $("authName").value.trim() } }
      });
      if (error) throw error;
      if (data.session) await enterApp(data.user);
      else authMessage("Account created! Check your email to confirm, then sign in.", true);
    } else {
      const {data, error} = await supabaseClient.auth.signInWithPassword({email, password});
      if (error) throw error;
      await enterApp(data.user);
    }
  } catch (error) {
    authMessage(error.message || "Authentication failed. Please try again.");
  } finally {
    $("authSubmit").disabled = false;
  }
});
$("logoutBtn").addEventListener("click", async () => {
  const {error} = await supabaseClient.auth.signOut();
  if (error) toast(error.message);
  leaveApp();
  setAuthMode(false);
  toast("You have been logged out");
});
supabaseClient.auth.onAuthStateChange((_event, session) => {
  if (session?.user && !currentUser) enterApp(session.user);
  else if (!session && currentUser) leaveApp();
});
(async function initializeAuth() {
  const {data, error} = await supabaseClient.auth.getSession();
  if (error) authMessage(error.message);
  if (data.session?.user) await enterApp(data.session.user);
  else { leaveApp(); setAuthMode(false); }
})();

function updateCount() {
  const value = input.value.trim();
  const words = value ? value.split(/\s+/).length : 0;
  $("wordCount").textContent = `${words} words · ${input.value.length} characters`;
}
input.addEventListener("input", updateCount);
toneButtons.forEach(btn => btn.addEventListener("click", () => {
  toneButtons.forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  selectedTone = btn.dataset.tone;
  $("resultTone").textContent = `${selectedTone} tone`;
}));
$("clearBtn").addEventListener("click", () => { input.value = ""; updateCount(); toast("Text cleared"); });
$("sampleBtn").addEventListener("click", () => {
  input.value = "Hey, I wanted to ask if you could please send me the project details when you get a chance. I need them to finish my part, and I'm a little worried about the deadline.";
  updateCount(); toast("Sample text added");
});
function setLoading(on) { $("loading").classList.toggle("hidden", !on); $("transformBtn").disabled = on; }
async function callApi(payload) {
  const response = await fetch("/api/transform", {
    method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function basePayload(action="transform") {
  return {text:input.value.trim(), tone:selectedTone, intensity:$("intensity").value,
    audience:$("audience").value, length:$("length").value, action};
}
function showResult(text, tone=selectedTone) {
  currentResult = text;
  currentOriginal = input.value.trim();
  $("emptyState").classList.add("hidden");
  $("resultArea").classList.remove("hidden");
  $("resultText").textContent = text;
  $("resultTone").textContent = `${tone} tone`;
  $("multiArea").classList.add("hidden");
  $("insightBox").classList.add("hidden");
  $("resultTag").textContent = "TRANSFORMED";
  $("favoriteBtn").classList.toggle("faved", favorites.some(x => x.transformed_text === text));
}
async function saveHistory(original, result, tone) {
  const {error} = await supabaseClient.from("transformations").insert({
    user_id: currentUser.id, original_text:original, transformed_text:result,
    tone, audience:$("audience").value, intensity:$("intensity").value,
    length_option:$("length").value
  });
  if (error) { console.error("History save failed:", error); toast("Rewrite worked, but history could not be saved."); return; }
  await loadHistory();
}
$("transformBtn").addEventListener("click", async () => {
  const payload = basePayload();
  if (!payload.text) return toast("Add your text first");
  setLoading(true);
  try {
    const data = await callApi(payload);
    showResult(data.result);
    await saveHistory(payload.text, data.result, selectedTone);
    toast("Your text has a new tone ✨");
  } catch (e) { toast(e.message); }
  finally { setLoading(false); }
});
$("multiBtn").addEventListener("click", async () => {
  if (!input.value.trim()) return toast("Add your original text first");
  $("loading").classList.remove("hidden");
  try {
    const data = await callApi(basePayload("multi"));
    $("multiArea").innerHTML = "";
    (data.versions || []).forEach(version => {
      const card = document.createElement("div"); card.className = "version-card";
      const heading = document.createElement("strong"); heading.textContent = version.label || "Version";
      const para = document.createElement("p"); para.textContent = version.text || "";
      const copy = document.createElement("button"); copy.className = "tool-link"; copy.textContent = "Copy version";
      copy.addEventListener("click", () => copyText(version.text || ""));
      card.append(heading, para, copy); $("multiArea").append(card);
    });
    $("multiArea").classList.remove("hidden"); toast("Your versions are ready");
  } catch(e) { toast(e.message); }
  finally { $("loading").classList.add("hidden"); }
});
async function insight(action, title) {
  const payload = basePayload(action);
  if (!payload.text) return toast("Add your text first");
  $("loading").classList.remove("hidden");
  try {
    const data = await callApi(payload);
    $("insightText").textContent = data.result;
    $("insightBox").classList.remove("hidden");
    $("insightBox").scrollIntoView({behavior:"smooth",block:"nearest"});
    toast(title);
  } catch(e) { toast(e.message); }
  finally { $("loading").classList.add("hidden"); }
}
$("analyzeBtn").addEventListener("click", () => insight("analyze", "Emotion analysis complete"));
$("suggestBtn").addEventListener("click", () => insight("suggest", "Writing suggestions ready"));
$("explainBtn").addEventListener("click", async () => {
  if (!currentResult) return toast("Transform your text first");
  const payload = basePayload("explain"); payload.rewritten = currentResult;
  $("loading").classList.remove("hidden");
  try { const data = await callApi(payload); $("insightText").textContent = data.result; $("insightBox").classList.remove("hidden"); }
  catch(e) { toast(e.message); }
  finally { $("loading").classList.add("hidden"); }
});
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied to clipboard"); }
  catch { toast("Clipboard access was blocked by your browser"); }
}
$("copyBtn").addEventListener("click", () => currentResult && copyText(currentResult));
$("downloadBtn").addEventListener("click", () => {
  if (!currentResult) return;
  const blob = new Blob([currentResult], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  a.href = url; a.download = "texttone-result.txt"; a.click(); URL.revokeObjectURL(url);
});
$("favoriteBtn").addEventListener("click", async () => {
  if (!currentResult || !currentUser) return;
  const existing = favorites.find(x => x.transformed_text === currentResult);
  try {
    if (existing) {
      const {error} = await supabaseClient.from("favorites").delete().eq("id", existing.id);
      if (error) throw error;
      toast("Removed from favourites");
    } else {
      const {error} = await supabaseClient.from("favorites").insert({
        user_id:currentUser.id, original_text:currentOriginal, transformed_text:currentResult, tone:selectedTone
      });
      if (error) throw error;
      toast("Saved to favourites ♡");
    }
    await loadFavorites();
    $("favoriteBtn").classList.toggle("faved", !existing);
  } catch(e) { toast(e.message || "Could not update favourites"); }
});
async function loadHistory() {
  if (!currentUser) return;
  const {data, error} = await supabaseClient.from("transformations").select("*").eq("user_id", currentUser.id).order("created_at", {ascending:false}).limit(50);
  if (error) { console.error(error); toast("Could not load your history: " + error.message); return; }
  historyItems = data || []; renderHistory();
}
async function loadFavorites() {
  if (!currentUser) return;
  const {data, error} = await supabaseClient.from("favorites").select("*").eq("user_id", currentUser.id).order("created_at", {ascending:false});
  if (error) { console.error(error); toast("Could not load favourites: " + error.message); return; }
  favorites = data || []; renderFavorites();
}
function renderHistory() {
  const container = $("historyList"); if (!container) return;
  container.innerHTML = "";
  if (!historyItems.length) { const p=document.createElement("p"); p.className="muted"; p.textContent="Your transformations will appear here."; container.append(p); return; }
  historyItems.forEach(item => {
    const row=document.createElement("div"); row.className="history-item";
    const date = item.created_at ? new Date(item.created_at).toLocaleString() : "";
    const title=document.createElement("strong"); title.textContent=`${item.tone} tone · ${date}`;
    const preview=document.createElement("p"); preview.textContent=item.transformed_text;
    const restore=document.createElement("button"); restore.textContent="Open this result";
    restore.addEventListener("click",()=>{ input.value=item.original_text; updateCount(); showResult(item.transformed_text,item.tone); closeDrawer(); });
    row.append(title,preview,restore); container.append(row);
  });
}
function renderFavorites() {
  const container=$("favoritesList"); if (!container) return;
  container.innerHTML="";
  if (!favorites.length) { const p=document.createElement("p"); p.className="muted"; p.textContent="Your saved rewrites will appear here."; container.append(p); return; }
  favorites.forEach(item=>{
    const row=document.createElement("div"); row.className="history-item";
    const title=document.createElement("strong"); title.textContent=`${item.tone} tone · Favourite`;
    const preview=document.createElement("p"); preview.textContent=item.transformed_text;
    const restore=document.createElement("button"); restore.textContent="Open this favourite";
    restore.addEventListener("click",()=>{ input.value=item.original_text; updateCount(); showResult(item.transformed_text,item.tone); closeDrawer(); });
    row.append(title,preview,restore); container.append(row);
  });
}
function openDrawer() { $("historyDrawer").classList.add("open"); $("drawerBackdrop").classList.remove("hidden"); }
function closeDrawer() { $("historyDrawer").classList.remove("open"); $("drawerBackdrop").classList.add("hidden"); }
$("historyOpen").addEventListener("click", openDrawer);
$("historyClose").addEventListener("click", closeDrawer);
$("drawerBackdrop").addEventListener("click", closeDrawer);
$("clearHistory").addEventListener("click", async () => {
  if (!currentUser) return;
  const {error}=await supabaseClient.from("transformations").delete().eq("user_id",currentUser.id);
  if (error) return toast(error.message);
  historyItems=[]; renderHistory(); toast("History cleared");
});
$("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark=document.body.classList.contains("dark");
  localStorage.setItem("texttone_dark",dark?"1":"0"); $("themeToggle").textContent=dark?"☀":"☾";
});
if (localStorage.getItem("texttone_dark")==="1") { document.body.classList.add("dark"); $("themeToggle").textContent="☀"; }
renderHistory(); renderFavorites(); updateCount();
