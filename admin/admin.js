/*
 * Browser-safe Supabase publishable key only.
 * Database access is restricted by RLS and the admin_users allow-list.
 */
const SUPABASE_URL = "https://bxtncppilxvugutsbgcx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_CVjBSOOGWsX1MXydyVJtsQ_A7hjOQx1";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const tables = {
  projects: "Projects",
  research: "Research",
  certificates: "Certificates",
  achievements: "Achievements"
};
let activeTable = "projects";
let records = [];

const $ = (id) => document.getElementById(id);
const setMessage = (id, message) => { $(id).textContent = message || ""; };
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

async function isAllowed(userId) {
  const { data, error } = await db.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function showApp(user) {
  let allowed = false;
  try { allowed = await isAllowed(user.id); }
  catch (error) { setMessage("loginMessage", "Admin access check failed. Run the SQL setup and add your user ID."); return; }
  if (!allowed) {
    await db.auth.signOut();
    setMessage("loginMessage", "This account is not on the admin allow-list yet.");
    return;
  }
  $("loginView").hidden = true;
  $("appView").hidden = false;
  await loadRecords();
}

async function loadRecords() {
  $("listTitle").textContent = tables[activeTable];
  $("listMessage").textContent = "Loading…";
  const { data, error } = await db.from(activeTable).select("*").order("sort_order", {ascending:true}).order("created_at", {ascending:false});
  if (error) { $("listMessage").textContent = error.message; return; }
  records = data || [];
  $("listMessage").textContent = records.length ? `${records.length} record(s)` : "No records yet. Add the first one.";
  $("records").innerHTML = records.map(row => `
    <button type="button" class="record" data-id="${esc(row.id)}">
      <span><strong>${esc(row.title)}</strong><small>${esc(row.category || "No category")}${row.published ? " · Published" : " · Draft"}</small></span>
      <span class="edit">Edit</span>
    </button>`).join("");
  $("records").querySelectorAll("[data-id]").forEach(button => button.addEventListener("click", () => editRecord(button.dataset.id)));
}

function clearEditor() {
  $("editor").reset();
  $("recordId").value = "";
  $("sortOrder").value = "0";
  $("published").checked = true;
  $("editorTitle").textContent = `New ${activeTable.slice(0,-1)}`;
  $("deleteBtn").hidden = true;
  setMessage("editorMessage", "");
}

function editRecord(id) {
  const row = records.find(item => String(item.id) === String(id));
  if (!row) return;
  $("recordId").value = row.id;
  $("title").value = row.title || "";
  $("description").value = row.description || "";
  $("category").value = row.category || "";
  $("url").value = row.url || "";
  $("sortOrder").value = row.sort_order ?? 0;
  $("published").checked = Boolean(row.published);
  $("editorTitle").textContent = "Edit record";
  $("deleteBtn").hidden = false;
  setMessage("editorMessage", "");
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("loginMessage", "Signing in…");
  const { data, error } = await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if (error) { setMessage("loginMessage", error.message); return; }
  setMessage("loginMessage", "");
  await showApp(data.user);
});
$("logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); $("appView").hidden=true; $("loginView").hidden=false; });
$("newBtn").addEventListener("click", clearEditor);
$("clearBtn").addEventListener("click", clearEditor);
$("tabs").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-table]");
  if (!button) return;
  activeTable = button.dataset.table;
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab === button));
  clearEditor();
  await loadRecords();
});
$("editor").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("editorMessage", "Saving…");
  const payload = {
    title:$("title").value.trim(),
    description:$("description").value.trim(),
    category:$("category").value.trim() || null,
    url:$("url").value.trim() || null,
    sort_order:Number($("sortOrder").value || 0),
    published:$("published").checked
  };
  const id = $("recordId").value;
  const query = id ? db.from(activeTable).update(payload).eq("id", id) : db.from(activeTable).insert(payload);
  const {error} = await query;
  if (error) { setMessage("editorMessage", error.message); return; }
  setMessage("editorMessage", "Saved.");
  await loadRecords();
  clearEditor();
});
$("deleteBtn").addEventListener("click", async () => {
  const id = $("recordId").value;
  if (!id || !confirm("Delete this record permanently?")) return;
  setMessage("editorMessage", "Deleting…");
  const {error} = await db.from(activeTable).delete().eq("id", id);
  if (error) { setMessage("editorMessage", error.message); return; }
  await loadRecords();
  clearEditor();
});

db.auth.getSession().then(async ({data}) => {
  if (data.session?.user) await showApp(data.session.user);
});
