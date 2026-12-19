/* Dirtna | ديرتنا - Khalleeha Nadheefa
   One-page web app. Works by double-clicking index.html, on GitHub Pages, and on phones.
   Pages: Home (visitors), Report (from the QR sign), Track, Team, Admin, QR signs.
   Data is saved in the browser (localStorage) of the device being used. */

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return (store.mem || {})[k] || d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { store.mem = store.mem || {}; store.mem[k] = v; } }
};
const S = { lang: store.get("nq_lang", "en"), session: store.get("nq_session", null), adminTab: "action" };
/* session = { username, role } where role is "visitor", "team" or "admin" */
let DB = store.get("nq_db", null);
/* which device: phone, tablet (iPad included) or desktop. Used to fit screens and to offer the camera only where it makes sense */
const DEV = (() => { const touch = (window.matchMedia && matchMedia("(pointer:coarse)").matches) || navigator.maxTouchPoints > 1; const w = Math.min(screen.width, screen.height); return touch ? (w < 600 ? "phone" : "tablet") : "desktop"; })();
document.documentElement.classList.add("dev-" + DEV);
/* videos are big, so they are kept in this browser's IndexedDB (photos stay in the normal saved data) */
const IDB = {
  db: null,
  open() { return this.db || (this.db = new Promise((res, rej) => { const q = indexedDB.open("naqaa-media", 1); q.onupgradeneeded = () => q.result.createObjectStore("m"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); })); },
  async put(k, v) { const d = await this.open(); return new Promise((res, rej) => { const tx = d.transaction("m", "readwrite"); tx.objectStore("m").put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async get(k) { try { const d = await this.open(); return await new Promise(res => { const q = d.transaction("m").objectStore("m").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } },
  async del(k) { try { const d = await this.open(); d.transaction("m", "readwrite").objectStore("m").delete(k); } catch (e) {} }
};
/* tapping the logo plays the opening screen again, then shows the home page */
function replayLoader() {
  if (window.__ld) { const d = document.createElement("div"); d.innerHTML = window.__ld; const l = d.firstElementChild; l.classList.remove("out"); document.body.appendChild(l);
    setTimeout(() => { l.classList.add("out"); setTimeout(() => l.remove(), 600); }, 1500); }
  if (location.hash && location.hash !== "#/") location.hash = "#/"; else render();
  return false;
}
/* small SHA-256 so passwords are never saved as plain text */
function sha256(s) {
  const K = [], H = []; let n = 2, c = 0;
  const isP = x => { for (let f = 2; f * f <= x; f++) if (x % f === 0) return false; return true; };
  const fr = x => ((x - Math.floor(x)) * 4294967296) | 0;
  while (c < 64) { if (isP(n)) { if (c < 8) H[c] = fr(Math.pow(n, 1 / 2)); K[c++] = fr(Math.pow(n, 1 / 3)); } n++; }
  const b = unescape(encodeURIComponent(s)), w = [], l = b.length * 8;
  for (let i = 0; i < b.length; i++) w[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
  w[l >> 5] |= 0x80 << (24 - l % 32); w[(((l + 64) >> 9) << 4) + 15] = l;
  const r = (x, y) => (x >>> y) | (x << (32 - y));
  for (let j = 0; j < w.length; j += 16) {
    const W = Array.from({ length: 16 }, (_, k) => w[j + k] | 0); let [A, B, C, D, E, F, G, Hh] = H;
    for (let i = 0; i < 64; i++) {
      if (i >= 16) { const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
      const t1 = (Hh + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + W[i]) | 0, t2 = ((r(A, 2) ^ r(A, 13) ^ r(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      Hh = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    [A, B, C, D, E, F, G, Hh].forEach((v, i) => H[i] = (H[i] + v) | 0);
  }
  return H.map(v => ("00000000" + (v >>> 0).toString(16)).slice(-8)).join("");
}
const hashPw = (u, p) => sha256("naqaa:" + u.toLowerCase() + ":" + p);
function seedUsers() {
  DB.users = DIRTNA.demoAccounts.map(makeDemoUser);
}
function makeDemoUser(a) {
  const kind = a.kind || "staff";
  return { name: a.name, username: a.username, hash: hashPw(a.username, a.password), kind, roles: kind === "staff" ? a.roles : [], team: a.team || "",
    mobile: a.mobile || "", org: a.org || "", status: "active", createdAt: new Date().toISOString(), demo: true };
}
/* older saved data: mark existing accounts as active staff and add the demo visitor */
function upgradeUsers() {
  let changed = false;
  /* old demo accounts that are no longer used (the judge account and the old demo visitor) */
  const gone = ["judge", "visitor"], n0 = DB.users.length; DB.users = DB.users.filter(u => !(u.demo && gone.includes(u.username))); if (DB.users.length !== n0) changed = true;
  DB.users.forEach(u => { if (!u.kind) { u.kind = "staff"; changed = true; } if (!u.status) { u.status = "active"; changed = true; } if (!u.roles) { u.roles = []; changed = true; } });
  DIRTNA.demoAccounts.filter(d => !DB.users.some(u => u.username === d.username)).forEach(d => { DB.users.push(makeDemoUser(d)); changed = true; });
  if (!DB.v7) { const fix = x => typeof x === "string" ? (/^data:/.test(x) ? x : x.replace(/Naqaa/g, "Dirtna").replace(/NAQAA/g, "DIRTNA").replace(/نقاء/g, "ديرتنا")) : Array.isArray(x) ? x.map(fix) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "hash" ? v : fix(v)])) : x;
    DB.users = fix(DB.users); DB.reports = fix(DB.reports); DIRTNA.demoReports.forEach((d, i) => { const r = DB.reports.find(x => x.demo && x.place === d.place && x.type === d.type); if (d.by && r && !r.reporter) r.reporter = d.by; }); DB.v7 = true; changed = true; }
  if (!DB.v93b) { DIRTNA.demoReports.filter(d => d.oldNote).forEach(d => { const r = DB.reports.find(x => x.demo && x.note === d.oldNote && !(x.photos || []).length); if (r) { r.note = d.note; r.photos = d.photos.slice(); r.photo = d.photos[0]; } });
    DIRTNA.demoReports.filter(d => d.v93 && !DB.reports.some(r => r.note === d.note)).forEach(addDemoReport); DB.v93 = DB.v93b = true; changed = true; }
  if (!DB.v93) { DIRTNA.demoReports.filter(d => d.v93 && !DB.reports.some(r => r.note === d.note)).forEach(addDemoReport); DB.v93 = true; changed = true; }
  if (!DB.v11) { DIRTNA.demoReports.filter(d => d.v11 && !DB.reports.some(r => r.note === d.note)).forEach(addDemoReport);
    DB.v11 = true; changed = true; }
  if (changed) save();
}
/* one example report, with its steps up to its status */
function addDemoReport(d) {
  const at = new Date(Date.now() - d.hoursAgo * 3600e3).toISOString();
  const r = newReport({ place: d.place, type: d.type, note: d.note, photos: d.photos }, at);
  if (d.by) r.reporter = d.by; // two example reports belong to the demo visitor, so My reports is not empty
  const order = ["received", "checked", "onway", "cleared"];
  for (let i = 1; i <= order.indexOf(d.status); i++) {
    const t = new Date(new Date(at).getTime() + i * 40 * 60000).toISOString();
    r.history.push({ status: order[i], at: t, by: i === 1 ? "Admin" : L(DIRTNA.teams[r.team], "en"), note: order[i] === "cleared" ? d.afterNote || "" : "" });
    r.status = order[i];
  }
  if (d.confirmed && r.status === "cleared") { const c = new Date(new Date(r.history[r.history.length - 1].at).getTime() + 3 * 3600e3).toISOString(); r.confirmed = { at: c, by: d.by || "" }; r.history.push({ status: "cleared", at: c, by: "Visitor", note: "Visitor confirmed it is clean" }); }
  r.demo = true; return r;
}
function seed() {
  DB = { seq: 1000, reports: [] }; seedUsers();
  DIRTNA.demoReports.forEach(addDemoReport);
  DB.reports.forEach(r => { r.demo = true; });
  save();
}
function save() { try { store.set("nq_db", DB); } catch (e) { toast("⚠️", t("Storage is full. Use fewer photos.", "المساحة ممتلئة. استخدم صوراً أقل.")); } }
function newReport(b, at) {
  const photos = (b.photos || (b.photo ? [b.photo] : [])).slice(0, 4);
  const r = { code: "DR-" + (++DB.seq), place: b.place, type: b.type, what: b.type === "other" ? (b.what || "").slice(0, 80) : "", note: (b.note || "").slice(0, 500), photo: photos[0] || null, photos, videos: 0,
    phone: (b.phone || "").slice(0, 20), createdAt: at || new Date().toISOString(), status: "received",
    team: DIRTNA.types[b.type].team, urgent: b.type === "fire" || b.type === "animal", afterPhoto: null,
    reporter: b.reporter || null,
    history: [{ status: "received", at: at || new Date().toISOString(), by: b.reporter ? "Registered visitor" : "Visitor", note: "" }] };
  DB.reports.push(r); save(); return r;
}

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const t = (en, ar) => S.lang === "ar" ? ar : en;
const L = (o, lang) => o ? ((lang || S.lang) === "ar" ? o.ar : o.en) : "";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const place = id => DIRTNA.places.find(p => p.id === id);
const type = id => DIRTNA.types[id] || DIRTNA.types.other;
const tx = (en, ar) => ({ en, ar });
const typeLabel = r => L(type(r.type)) + (r.type === "other" && r.what ? ": " + r.what : "");
const stIdx = s => DIRTNA.status.findIndex(x => x.id === s);
const stColor = s => ({ received: "#2b6cb0", checked: "#0F5E5A", onway: "#d68910", cleared: "#2e8b57", rejected: "#888" }[s]);
const stName = s => s === "rejected" ? t("Not valid", "بلاغ غير صحيح") : L(DIRTNA.status.find(x => x.id === s));
const badge = s => `<span class="badge" style="background:${stColor(s)}">${esc(stName(s))}</span>`;
function when(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return t("just now", "الآن"); if (m < 60) return t(`${m} min ago`, `قبل ${m} دقيقة`);
  const h = Math.round(m / 60); if (h < 24) return t(`${h} h ago`, `قبل ${h} ساعة`);
  return new Date(iso).toLocaleDateString(S.lang === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "short" });
}
function toast(title, body) {
  const d = document.createElement("div"); d.className = "toast";
  d.innerHTML = `<img src="assets/tab-v8-64.png" alt=""><div><b>${esc(title)}</b><span>${esc(body || "")}</span></div>`;
  $("toasts").prepend(d); setTimeout(() => d.remove(), 5000);
}
function modal(html) { $("layer").innerHTML = `<div class="modal" onclick="if(event.target===this)closeModal()"><div class="box">${html}</div></div>`; }
function closeModal() { stopScan(); $("layer").innerHTML = ""; }
function compress(file, max = 1000) {
  return new Promise((res, rej) => { const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.7)); };
    img.onerror = rej; img.src = url; });
}
function setLang(l) { S.lang = l; store.set("nq_lang", l); document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr"; render(); }
function siteBase() {
  const saved = store.get("nq_base", "");
  if (saved) return saved;
  if (location.protocol === "file:") return "https://yasminbudaham.github.io/dirtna-showcase/";
  return location.origin + location.pathname;
}
const trackLink = code => siteBase().replace(/#.*$/, "") + "#/track/" + code;
function copyRef(code) { const done = () => toast("📋", t(`${code} copied`, `تم نسخ ${code}`)); if (navigator.clipboard) navigator.clipboard.writeText(code + " " + trackLink(code)).then(done, done); else done(); }
function refImage(code) {
  const rep = find(code), c = document.createElement("canvas"); c.width = 900; c.height = 500; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 900, 500); g.addColorStop(0, "#0F5E5A"); g.addColorStop(1, "#2E8B57"); x.fillStyle = g; x.fillRect(0, 0, 900, 500);
  x.fillStyle = "#fff"; x.textAlign = "center"; x.font = "bold 44px 'Times New Roman'"; x.fillText("Dirtna | ديرتنا", 450, 80);
  x.font = "26px 'Times New Roman'"; x.fillText(t("My report reference", "رقم بلاغي"), 450, 150);
  x.font = "bold 110px 'Times New Roman'"; x.fillText(code, 450, 270);
  x.font = "28px 'Times New Roman'"; x.fillText(`${type(rep.type).icon} ${typeLabel(rep)} · ${L(place(rep.place))}`, 450, 340);
  x.font = "22px 'Times New Roman'"; x.fillText(new Date(rep.createdAt).toLocaleString(), 450, 385); x.fillText(trackLink(code), 450, 440);
  const a = document.createElement("a"); a.download = `dirtna-${code}.png`; a.href = c.toDataURL("image/png"); a.click();
}
const reportLink = id => siteBase().replace(/#.*$/, "") + "#/report?p=" + id;
function placeStatus(id) {
  const open = DB.reports.filter(r => r.place === id && !["cleared", "rejected"].includes(r.status));
  if (open.some(r => r.urgent)) return { cls: "urgent", txt: t("Urgent report open", "بلاغ عاجل مفتوح"), n: open.length };
  if (open.length) return { cls: "open", txt: t("Being handled", "قيد المعالجة"), n: open.length };
  return { cls: "clean", txt: t("No open reports", "لا توجد بلاغات مفتوحة"), n: 0 };
}

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  const q = Object.fromEntries(new URLSearchParams(qs || ""));
  return { page: parts[0] || "home", arg: parts[1], q };
}
function nav(active) {
  const se = S.session;
  /* visitors report and track; the field team works from My tasks; admins and partners follow everything from their own pages */
  const items = [["home", "home", "Home", "الرئيسية"], ["how", "info", "How it works", "كيف تعمل"]];
  if (!se || se.role === "visitor") items.push(["report", "camera", "Report", "بلّغ"], ["track", "search", "Track", "تتبع"]);
  if (!se) { /* v14: Sign in is a button at the top of every page */ }
  else if (se.role === "visitor") items.push(["me", "user", "My account", "حسابي"], ["guardian", "shield", "Guardian card", "بطاقة الحارس"]);
  else if (se.role === "team") items.push(["team", "tasks", "My tasks", "مهامي"], ["signs", "qr", "QR signs", "لوحات QR"]);
  else if (se.role === "partner") items.push(["partner", "users", "Partner view", "عرض الشريك"], ["data", "chart", "Data reports", "تقارير البيانات"]);
  else items.push(["admin", "control", "Control room", "غرفة التحكم"], ["data", "chart", "Data reports", "تقارير البيانات"], ["signs", "qr", "QR signs", "لوحات QR"]);
  const link = ([k, i, en, ar]) => `<a href="#/${k === "home" ? "" : k}" ${k === "track" ? `onclick="event.preventDefault();trackModal()"` : ""} class="${active === k ? "on" : ""}" ${active === k ? 'aria-current="page"' : ""}>${ic(i)}<span>${t(en, ar)}</span></a>`;
  $("navlinks").innerHTML = items.map(link).join("");
  $("tools").innerHTML = `<button class="langbtn" onclick="setLang('${S.lang === "ar" ? "en" : "ar"}')" aria-label="${S.lang === "ar" ? "English" : "العربية"}">${ic("globe")}<span lang="${S.lang === "ar" ? "en" : "ar"}">${S.lang === "ar" ? "English" : "عربي"}</span></button>` +
    (se ? `<button class="iconbtn" onclick="logout()" title="${t("Log out", "خروج")}" aria-label="${t("Log out", "خروج")}">${ic("logout")}</button>` : (active === "login" ? "" : `<a class="signinbtn" href="#/login">${ic("login")}<span>${t("Sign in", "الدخول")}</span></a>`));
  $("bnav").innerHTML = items.filter(x => x[0] !== "guardian").slice(0, 5).map(link).join("");
}
function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
  const r = route(); nav(r.page);
  const v = VIEWS[r.page] || VIEWS.home;
  MAPS = [];
  $("main").innerHTML = v(r);
  $("foot").innerHTML = `<div class="fline"><b>Dirtna | ديرتنا</b><span aria-hidden="true">·</span><a href="#/privacy">${t("Privacy", "الخصوصية")}</a><span aria-hidden="true">·</span><a href="https://github.com/yasminbudaham/dirtna-showcase" target="_blank" rel="noopener">GitHub</a></div>
    <div class="fline small">${t("Tatweer Hackathon Edition 2 · Al Dhafra · Made by Yasmin Budaham", "هاكاثون تطوير، النسخة الثانية · الظفرة · إعداد ياسمين بودهام")}</div>`;
  document.body.dataset.page = r.page;
  window.scrollTo({ top: 0 }); document.body.classList.remove("scrolled");
  initMaps(); countUp(); hydrateVideos();
  if (S.after) { const f = S.after; S.after = null; f(); }
}
window.addEventListener("hashchange", () => { if (S.skip) { S.skip = false; return; } render(); });
window.addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 40), { passive: true });
function setTopH() { const h = document.querySelector(".top"); if (h) document.documentElement.style.setProperty("--toph", h.offsetHeight + "px"); }
window.addEventListener("resize", setTopH); window.addEventListener("load", setTopH);
/* numbers count up when they appear */
function countUp() {
  document.querySelectorAll("[data-count]").forEach(el => { const n = +el.dataset.count, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); });
}
const exTag = r => r.demo ? ` <span class="extag" title="${t("Made-up example report for the prototype", "بلاغ تجريبي من إعداد الفريق للنموذج")}">${t("Example", "مثال")}</span>` : (place(r.place) || {}).test ? ` <span class="extag test">${t("Test", "تجربة")}</span>` : "";
const tIcon = k => ({ rubbish: "trash", fire: "fire", animal: "paw", other: "dots" }[k] || "dots");
const kindIcon = p => p.kind === "beach" ? "beach" : "tent";
window.addEventListener("storage", e => { if (e.key === "nq_db") { DB = store.get("nq_db", DB); render(); } }); // other tabs on this device

/* ---------- report form state ---------- */
const F = { place: "", type: "", note: "", photos: [], videos: [], phone: "" };

/* ---------- views ---------- */
/* ---------- track pop-up: the DR- part is fixed, people type only the number ---------- */
function codeBox(id, val, go) { return `<label class="codebox" for="${id}"><span class="cpre" aria-hidden="true">DR-</span><input id="${id}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" value="${esc(val || "")}" placeholder="1004" aria-label="${t("Report number after DR-", "رقم البلاغ بعد DR-")}" oninput="this.value=this.value.replace(/\\D/g,'')" onkeydown="if(event.key==='Enter'){${go}}"></label>`; }
function trackModal(num) {
  const mine = isVisitor() ? DB.reports.filter(r => r.reporter === me().username).slice(-3).reverse() : [];
  modal(`<div class="trk"><span class="hic">${ic("search", "big")}</span><h2>${t("Track your report", "تتبع بلاغك")}</h2><p class="note">${t("Type only the number of your report.", "اكتب رقم البلاغ فقط.")}</p>
    <div class="trkrow">${codeBox("trk", num, "trackFind()")}<button class="btn" onclick="trackFind()">${t("Track", "تتبع")}</button></div><div id="trkres"></div>
    ${mine.length ? `<p class="note" style="margin-bottom:4px">${t("Your latest reports", "آخر بلاغاتك")}</p>${mine.map(r => `<button class="trkmine" onclick="$('trk').value='${r.code.slice(3)}';trackFind()"><b>${esc(r.code)}</b><span>${esc(typeLabel(r))} · ${esc(L(place(r.place)))}</span>${badge(r.status)}</button>`).join("")}` : isVisitor() ? "" : `<p class="note">${t("Lost the number? Join free and all your reports stay in one place.", "ضيّعت الرقم؟ سجّل مجاناً وتبقى كل بلاغاتك في مكان واحد.")}</p>`}</div>`);
  setTimeout(() => { const i = $("trk"); if (i) { i.focus(); if (num) trackFind(); } }, 60);
}
function trackFind() {
  /* v16: a clear message for each kind of mistake */
  const raw = ($("trk").value || "").trim().toUpperCase().replace(/\s/g, ""), box = $("trkres"), body = raw.replace(/^DR-?/, ""), n = body.replace(/\D/g, "");
  const err = (h, m) => { box.innerHTML = `<div class="trkerr"><b>${h}</b>${m}</div>`; const i = $("trk"); if (i) i.focus(); };
  if (!raw) return err(t("Type your report number", "اكتب رقم بلاغك"), t("You can find it in your message or email, for example DR-1004.", "تجده في رسالتك أو بريدك، مثل DR-1004."));
  if (/^[A-Z]{2}-?/.test(raw) && !/^DR/.test(raw)) return err(t("This is not a Dirtna number", "هذا ليس رقم ديرتنا"), t("Dirtna report numbers start with DR-, for example DR-1004.", "أرقام بلاغات ديرتنا تبدأ بـ DR-، مثل DR-1004."));
  if (/\D/.test(body)) return err(t("Numbers only", "أرقام فقط"), t("Type only the 4 digits after DR-, for example 1004.", "اكتب الأرقام الأربعة بعد DR- فقط، مثل 1004."));
  if (n.length < 4) return err(t("The number is too short", "الرقم قصير"), t(`Report numbers have 4 digits. You typed ${n.length}.`, `رقم البلاغ من 4 أرقام. كتبت ${n.length}.`));
  if (n.length > 4) return err(t("The number is too long", "الرقم طويل"), t(`Report numbers have 4 digits. You typed ${n.length}.`, `رقم البلاغ من 4 أرقام. كتبت ${n.length}.`));
  const rep = DB.reports.find(x => x.code === "DR-" + n);
  if (!rep) return err(t(`Report DR-${n} was not found`, `لم نجد البلاغ DR-${n}`), t("Check the number in your message or email and try again. A report sent a moment ago can take up to 20 seconds to appear.", "تأكد من الرقم في رسالتك أو بريدك وحاول مرة أخرى. البلاغ المرسل قبل لحظات قد يحتاج حتى 20 ثانية ليظهر."));
  const idx = stIdx(rep.status), steps = rep.status === "rejected" ? "" : `<ol class="tsteps">${DIRTNA.status.map((s, i) => `<li class="${i < idx || rep.status === "cleared" ? "done" : i === idx ? "now" : ""}"><i></i>${esc(L(s))}</li>`).join("")}</ol>`;
  box.innerHTML = `<div class="tcard"><div class="tchead"><span class="tic" style="color:${type(rep.type).color}">${ic(tIcon(rep.type))}</span><div><b>${esc(typeLabel(rep))}</b><small>${esc(rep.code)} · ${esc(L(place(rep.place)))} · ${when(rep.createdAt)}</small></div>${badge(rep.status)}</div>${steps}
    <a class="btn sm ghost" href="#/track/${rep.code}" onclick="closeModal()">${t("Full details and photos", "كل التفاصيل والصور")} ${ic("arrow")}</a></div>${cleanBox(rep)}`;
}
/* v11: "Is it really clean?" The visitor confirms the clean-up, or reopens the report with a photo */
function cleanBox(rep) {
  if (rep.status !== "cleared") return "";
  if (rep.confirmed) return `<div class="cleanbox ok">${ic("check")} <b>${t("Cleared by the team. The visitor who reported it checked and confirmed it is really clean.", "نظّفه الفريق، والزائر اللي بلّغ عنه تأكد إن المكان صار نظيف فعلاً.")}</b><small>${t("Visitor confirmed", "تأكيد الزائر")} ${when(rep.confirmed.at)}</small></div>`;
  return `<div class="cleanbox"><b>${t("Is it really clean now?", "هل صار المكان نظيف فعلاً؟")}</b><p class="note">${t("The team says this place is cleared. If you were there, you can tell us.", "الفريق يقول إن المكان تمت معالجته. إذا كنت هناك، تقدر تخبرنا.")}</p>
    <button class="btn green w" onclick="confirmClean('${rep.code}')">✅ ${t("Yes, it is clean", "نعم، صار نظيف")}</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="reopenAsk('${rep.code}')">${ic("camera")} ${t("Still dirty: reopen with a photo", "لسا موسخ: أعد فتح البلاغ مع صورة")}</button></div>`;
}
function confirmClean(code) {
  const r = DB.reports.find(x => x.code === code); if (!r) return;
  r.confirmed = { at: new Date().toISOString(), by: me() ? me().username : "" }; r.history.push({ status: "cleared", at: r.confirmed.at, by: t("Visitor", "زائر"), note: t("Visitor confirmed it is clean", "الزائر أكّد إن المكان نظيف") });
  save(); toast("💚", t("Thank you! The place is marked as confirmed clean.", "شكراً لك! تم تسجيل المكان كنظيف ومؤكد.")); closeModal(); render();
}
let REOPEN = [];
function reopenAsk(code) {
  const r = DB.reports.find(x => x.code === code); if (!r) return; REOPEN = [];
  modal(`<h2>${ic("camera")} ${t("Reopen this report", "إعادة فتح البلاغ")}</h2><p class="note">${esc(r.code)} · ${esc(L(place(r.place)))} · ${esc(typeLabel(r))}. ${t("The team will see it again at the top of their list.", "الفريق بيشوفه مرة ثانية في أعلى القائمة.")}</p>
    <label>${t("What is still there?", "وش اللي باقي؟")}</label><select id="roWhy"><option value="still">${t("Some of it is still there", "جزء منه لسا موجود")}</option><option value="new">${t("New rubbish since the clean-up", "نفايات جديدة بعد التنظيف")}</option><option value="fire">${t("The fire pit is still not cleared", "موقد النار لسا ما تنظف")}</option><option value="animal">${t("The animal still needs help", "الحيوان لسا يحتاج مساعدة")}</option></select>
    <label>${t("Add a photo now", "أضف صورة الآن")} <span class="req">*</span></label><div class="ropics" id="roPics"></div>
    <input id="roIn" type="file" accept="image/*" capture="environment" hidden onchange="reopenPic(this)"><button type="button" class="btn ghost" onclick="$('roIn').click()">${ic("camera")} ${t("Take or choose a photo", "صوّر أو اختر صورة")}</button>
    <label>${t("Note (optional)", "ملاحظة (اختياري)")}</label><input id="roNote" maxlength="200">
    <button class="btn green w" style="margin-top:12px" onclick="reopenSend('${code}')">${t("Send: reopen", "أرسل: إعادة فتح")} ${esc(r.code)}</button>`);
}
async function reopenPic(inp) { for (const f of [...inp.files].slice(0, 2)) { try { REOPEN.push(await compress(f, 900)); } catch (e) {} } REOPEN = REOPEN.slice(0, 2); $("roPics").innerHTML = REOPEN.map(x => `<img src="${x}" alt="">`).join(""); inp.value = ""; }
function reopenSend(code) {
  const r = DB.reports.find(x => x.code === code); if (!r) return;
  if (!REOPEN.length) return toast("📷", t("Please add a photo, so the team can see what is still there.", "أضف صورة عشان يشوف الفريق اللي باقي."));
  const why = $("roWhy"), note = ($("roNote").value || "").trim().slice(0, 200), at = new Date().toISOString();
  r.status = "checked"; r.reopened = (r.reopened || 0) + 1; r.reopenAt = at; delete r.confirmed;
  r.photos = (r.photos || []).concat(REOPEN); r.history.push({ status: "checked", at, by: t("Visitor", "زائر"), note: t("Reopened by a visitor", "أعاد زائر فتح البلاغ") + ": " + why.options[why.selectedIndex].text + (note ? " · " + note : "") });
  REOPEN = []; save(); closeModal(); toast("📨", t("Reopened. The team sees it at the top of their list.", "تمت إعادة الفتح. الفريق يشوفه في أعلى القائمة.")); render();
}
/* signed-in visitors: their reports first, then a button for a new one */
function myReportsList() {
  const u = me(), mine = DB.reports.filter(r => r.reporter === u.username).slice().reverse(), done = mine.filter(r => r.status === "cleared").length;
  const row = r => `<a class="myrep" href="#/track/${r.code}"><span class="tic" style="color:${type(r.type).color}">${ic(tIcon(r.type))}</span><div><b>${esc(typeLabel(r))}</b><small>${esc(r.code)} · ${esc(L(place(r.place)))}</small><small>${ic("clock")} ${t("Sent", "أُرسل")} ${when(r.createdAt)}${r.history.length > 1 ? " · " + t("last update", "آخر تحديث") + " " + when(r.history[r.history.length - 1].at) : ""}</small></div>${badge(r.status)}</a>`;
  return `<div class="card myreps"><div class="myrhead"><div><h2 style="margin:0">${ic("receipt")} ${t("My reports", "بلاغاتي")}</h2><p class="note" style="margin:2px 0 0">${t(`${mine.length} sent · ${done} cleared · ${mine.length - done - mine.filter(r => r.status === "rejected").length} in progress`, `${mine.length} مرسلة · ${done} تمت معالجتها · ${mine.length - done - mine.filter(r => r.status === "rejected").length} قيد المعالجة`)}</p></div>
    <button class="btn green" onclick="F.newMode=true;render()">${ic("camera")} ${t("Report something new", "بلّغ عن شيء جديد")}</button></div>
    ${mine.length ? mine.map(row).join("") : `<div class="empty"><p>${t("No reports yet. When you see rubbish, a fire left burning or an injured animal, report it here.", "لا توجد بلاغات بعد. إذا شفت نفايات أو ناراً مشتعلة أو حيواناً مصاباً، بلّغ هنا.")}</p></div>`}</div>`;
}
const VIEWS = {
  home() {
    const R = DB.reports, open = R.filter(r => !["cleared", "rejected"].includes(r.status)).length;
    const cleared = R.filter(r => r.status === "cleared").length;
    const vis = isVisitor(), staff = S.session && !vis;
    const step = (n, i, en, ar, den, dar, go) => `<button class="step" onclick="${go}"><span class="sic">${ic(i)}</span><b>${t(en, ar)}</b><span class="sd">${t(den, dar)}</span><span class="sgo">${ic("arrow")}</span></button>`;
    const kpi = (n, i, en, ar, go, cls) => `<button class="kpi click ${cls || ""}" onclick="${go}"><span class="kic">${ic(i)}</span><b data-count="${n}">${n}</b><span>${t(en, ar)}</span><small>${t("View", "عرض")} ${ic("arrow")}</small></button>`;
    const tip = (i, en, ar, den, dar, cls) => `<div class="tip ${cls || ""}"><span class="tic2">${ic(i)}</span><div><b>${t(en, ar)}</b><p>${t(den, dar)}</p></div></div>`;
    let middle;
    if (staff) middle = `<div class="kpis home">${kpi(R.length, "receipt", "reports sent", "بلاغات مرسلة", "latest('all')")}${kpi(cleared, "check", "cleared", "تمت معالجتها", "latest('cleared')", "ok")}${kpi(open, "team", "being handled", "قيد المعالجة", "latest('open')", "warn")}${kpi(DIRTNA.places.length, "qr", "places with QR signs", "أماكن فيها لوحات", "document.getElementById('placelist').scrollIntoView({behavior:'smooth'})")}</div>`;
    else if (vis) {
      const u = me(), mine = R.filter(r => r.reporter === u.username), done = mine.filter(r => r.status === "cleared").length, last = mine[mine.length - 1];
      const lvl = done >= 10 ? [t("Al Dhafra guardian", "حارس الظفرة"), 10] : done >= 3 ? [t("Beach hero", "بطل الشاطئ"), 10] : done >= 1 ? [t("Clean-up friend", "صديق النظافة"), 3] : [t("New helper", "مساعد جديد"), 1];
      middle = `<div class="impact card"><div class="imphead"><span class="jic">${ic("leaf")}</span><div><b>${t(`Your impact, ${esc(u.name.split(" ")[0])}`, `أثرك يا ${esc(u.name.split(" ")[0])}`)}</b><span class="note">${lvl[0]}</span></div></div>
        <div class="impnums"><div><b data-count="${mine.length}">${mine.length}</b><span>${t("reports sent", "بلاغات أرسلتها")}</span></div><div><b data-count="${done}">${done}</b><span>${t("places cleared", "أماكن نُظّفت")}</span></div><div><b data-count="${mine.length - done}">${mine.length - done}</b><span>${t("in progress", "قيد المعالجة")}</span></div></div>
        <div class="impbar"><i style="width:${Math.min(100, done / lvl[1] * 100)}%"></i></div>
        <p class="note" style="margin:6px 0 0">${done >= 10 ? t("Top level reached. Thank you!", "وصلت لأعلى مستوى. شكراً لك!") : t(`${lvl[1] - done} more cleared reports to the next level.`, `باقي ${lvl[1] - done} بلاغات تتم معالجتها للمستوى التالي.`)}</p>
        <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${last ? `<a class="btn sm" href="#/track/${last.code}">${ic("search")} ${t(`Your last report: ${stName(last.status)}`, `آخر بلاغ: ${stName(last.status)}`)}</a>` : ""}<a class="btn sm ghost" href="#/me">${ic("user")} ${t("My account", "حسابي")}</a></div></div>`;
    } else middle = `<h2 class="sect">${t("Good to know before you go", "قبل ما تطلع، اعرف هذي")}</h2><div class="tips">
      ${tip("leaf", "Leave no trace", "لا تترك أثراً", "Take your rubbish home or use the bins. Wind carries bags into the sea and the dunes.", "خذ نفاياتك معك أو استخدم الحاويات. الرياح تنقل الأكياس للبحر والكثبان.")}
      ${tip("fire", "Put fires out properly", "أطفئ النار جيداً", "Cover fire pits with sand before you leave. If a fire is spreading, call Civil Defence on 997.", "غطِّ موقد النار بالرمل قبل أن تغادر. إذا كانت النار تنتشر، اتصل بالدفاع المدني ٩٩٧.", "warm")}
      ${tip("paw", "Injured animal?", "حيوان مصاب؟", "Don't touch it or move it. Keep your distance, take a photo and report it: it goes to wildlife rescue as urgent.", "لا تلمسه ولا تحركه. ابتعد عنه، صوّره وبلّغ: يصل لفريق إنقاذ الحياة البرية كبلاغ عاجل.")}
      ${tip("phone", "Emergency first", "الطوارئ أولاً", "If someone is in danger, call 999 first. Dirtna is for caring for the place.", "إذا كان أحد في خطر، اتصل بـ ٩٩٩ أولاً. ديرتنا للعناية بالمكان.", "alert")}</div>
      <div class="joincard"><span class="jic">${ic("user")}</span><div><b>${t("Save all your reports in one place", "احفظ كل بلاغاتك في مكان واحد")}</b><p>${t("Join free to follow every report you send, see the team's after photo, and grow your impact. Optional: you can always report without an account.", "سجّل مجاناً لتتابع كل بلاغ ترسله، وترى صورة الفريق بعد التنظيف، وتشوف أثرك يكبر. اختياري: تقدر تبلّغ دائماً بدون حساب.")}</p></div>
      <div class="jbtns"><a class="btn green sm" href="#/login" onclick="S.showRegister=true;S.staffReq=false">${t("Join free", "سجّل مجاناً")}</a><a class="btn ghost sm" href="#/login" onclick="S.showRegister=false">${t("Sign in", "الدخول")}</a></div></div>`;
    const plist = DIRTNA.places.map(p => { const st = placeStatus(p.id); return `<a class="pchip ${st.cls}" href="#/report?p=${p.id}" title="${t("Report here", "بلّغ هنا")}"><span class="pk">${ic(kindIcon(p))}</span><span class="pn"><b>${esc(L(p))}</b>${p.test ? `<em class="testb">${t("Test place", "مكان للتجربة")}</em>` : ""}</span><span class="pst"><i style="background:${ST[st.cls].c}"></i>${esc(t(...ST[st.cls].pub))}</span></a>`; }).join("");
    return `<section class="hero"><div class="herotxt"><h1>${t("See it? Snap it. We'll clear it.", "شفتها؟ صوّرها. وخلّها نظيفة.")}</h1>
      <p>${t("Rubbish, a fire pit left burning, or an injured animal at a beach or desert camp in Al Dhafra? Scan the Dirtna QR sign there, send a photo in under a minute, and follow it until it is cleared. No app needed, no account needed.", "نفايات، موقد نار مشتعل، أو حيوان مصاب في شاطئ أو مخيم صحراوي في الظفرة؟ امسح لوحة ديرتنا في المكان، أرسل صورة خلال أقل من دقيقة، وتابع البلاغ حتى تتم المعالجة. بدون تطبيق، ولا يلزم حساب.")}</p>
      ${staff ? `<div class="herobtns"><a class="btn green" href="${{ admin: "#/admin", team: "#/team", partner: "#/partner" }[S.session.role]}">${ic("arrow")} ${t({ admin: "Go to the control room", team: "Go to my tasks", partner: "Go to the partner view" }[S.session.role], { admin: "إلى غرفة التحكم", team: "إلى مهامي", partner: "إلى عرض الشريك" }[S.session.role])}</a></div>` : `<div class="herobtns"><button class="btn green" onclick="snapNow()">${ic("camera")} ${t("Report now", "بلّغ الآن")}</button> <button class="btn ghost" onclick="trackModal()">${t("Track my report", "تتبع بلاغي")}</button></div>`}</div>
      <img src="assets/logo-loader.webp" alt="Dirtna | ديرتنا - Khalleeha Nadheefa">
      <button class="scrollhint" onclick="location.hash='#/how'" aria-label="${t("See how it works", "شاهد كيف يعمل")}"><span>${t("How it works", "كيف يعمل")}</span>${ic("down")}</button></section>
    <span id="how"></span>
    ${middle}
    <div class="g2 homeg"><div class="card"><h2>${ic("map")} ${t("Places now", "حالة الأماكن الآن")}</h2>${mapView(staff ? "staff" : "public")}
      <p class="note exnote">${ic("dots")} ${t("Statuses come from example reports while Dirtna is a prototype.", "الحالات مأخوذة من بلاغات تجريبية لأن ديرتنا نموذج أولي.")}</p></div>
    <div class="card" id="placelist"><h2>${ic("pin")} ${t("Beaches and camps", "الشواطئ والمخيمات")}</h2><p class="note" style="margin-top:0">${t("Tap a place to report there.", "اضغط على المكان للتبليغ فيه.")}</p><div class="pgrid">${plist}</div></div></div>`;
  },

  report(r) {
    if (S.session && S.session.role !== "visitor") { setTimeout(() => location.replace({ admin: "#/admin", team: "#/team", partner: "#/partner" }[S.session.role]), 0); return ""; }
    if (r.q.p && place(r.q.p) && F.fromSign !== r.q.p && !F.picking) { F.place = r.q.p; F.fromSign = r.q.p; F.newMode = true; }
    if (isVisitor() && !F.newMode) return myReportsList();
    const p = place(F.place);
    return `<div class="card rep"><div class="repcol">
      ${p ? `<div class="placebar"><span class="pbic">${ic(kindIcon(p))}</span> <div><span class="note">${t("You are at", "أنت في")}</span><br><b>${esc(L(p))}</b></div><button type="button" class="chgbtn" onclick="changePlace()">${ic("edit")} ${t("Change place", "غيّر المكان")}</button></div>`
        : `<label style="margin-top:0">${t("Where are you?", "أين أنت؟")}</label><select id="placeSel" onchange="F.place=this.value;F.picking=false;keepRep()"><option value="">${t("Choose the place", "اختر المكان")}</option>${DIRTNA.places.map(x => `<option value="${x.id}" ${F.last === x.id ? "selected" : ""}>${esc(L(x))}</option>`).join("")}</select>`}
      <label>${t("What did you see?", "ماذا رأيت؟")}</label>
      <div class="types">${Object.entries(DIRTNA.types).map(([k, v]) => `<button class="type ${F.type === k ? "on" : ""}" onclick="pickType('${k}')"><span class="tic" style="color:${v.color}">${ic(tIcon(k))}</span>${esc(L(v))}</button>`).join("")}</div>
      <div id="otherBox" class="otherbox" ${F.type === "other" ? "" : "hidden"}><label>${t("What is it?", "وش الشي؟")} <span class="req">*</span></label><input id="otherTxt" maxlength="80" value="${esc(F.what || "")}" oninput="F.what=this.value" placeholder="${t("e.g. broken glass, oil on the sand, a lost camel", "مثال: زجاج مكسور، زيت على الرمل، ناقة ضايعة")}"></div>
      <label>${t("Photos and videos", "الصور والفيديو")}</label>
      <div class="mbtns">${DEV !== "desktop" ? `<button type="button" class="btn sm" onclick="$('camIn').click()">${ic("camera")} ${t("Take photo", "التقط صورة")}</button><button type="button" class="btn sm ghost" onclick="$('vidIn').click()">${ic("video")} ${t("Record video", "صوّر فيديو")}</button>` : ""}
        <button type="button" class="btn sm ghost" onclick="$('galIn').click()">${ic("image")} ${DEV === "desktop" ? t("Upload photos or videos", "ارفع صوراً أو فيديو") : t("From gallery", "من المعرض")}</button></div>
      <input id="camIn" type="file" accept="image/*" capture="environment" hidden onchange="pickMedia(this)">
      <input id="vidIn" type="file" accept="video/*" capture="environment" hidden onchange="pickMedia(this)">
      <input id="galIn" type="file" accept="image/*,video/*" multiple hidden onchange="pickMedia(this)">
      <div id="mprev" class="mgrid">${mediaThumbs()}</div>
      <p class="note" style="margin-top:4px">${t("Up to 4 photos and 2 short videos (30 seconds each). No faces or car plates, please.", "حتى ٤ صور وفيديوهين قصيرين (٣٠ ثانية لكل واحد). بدون وجوه أو لوحات سيارات من فضلك.")}</p></div>
      <div class="repcol"><label style="margin-top:0">${t("Anything to add? (optional)", "أي تفاصيل؟ (اختياري)")}</label>
      <textarea id="note" rows="3" placeholder="${t("e.g. near the parking, still burning", "مثال: قرب المواقف، ما زالت مشتعلة")}">${esc(F.note)}</textarea>
      <label>${t("Mobile, if the team may call you (optional)", "رقم الجوال إذا أردت تواصل الفريق (اختياري)")}</label>
      <input id="phone" inputmode="tel" value="${esc(F.phone || (isVisitor() ? me().mobile || "" : ""))}" placeholder="05x xxx xxxx">
      <p class="note" style="margin-top:4px">${ic("lock")} ${t("Your mobile is seen only by the admins and the team handling this report, and only to update you about it.", "رقمك يراه المشرفون والفريق المسؤول عن هذا البلاغ فقط، ولتحديثك بخصوصه فقط.")}</p>
      ${isVisitor() ? `<button type="button" class="linkbtn" onclick="F.newMode=false;render()">${ic("arrow", "flip")} ${t("Back to my reports", "رجوع لبلاغاتي")}</button><p class="note">${ic("user")} ${t(`Signed in as ${esc(me().name)}. This report will be saved to your account.`, `مسجّل باسم ${esc(me().name)}. سيُحفظ هذا البلاغ في حسابك.`)}</p>` : ""}
      <button class="btn big green" style="margin-top:14px" onclick="sendReport()">${t("Send report", "إرسال البلاغ")}</button>
      <p class="note" style="text-align:center;margin-bottom:0">${t("No app and no account needed. You will get a reference number to follow your report.", "بدون تطبيق ولا يلزم حساب. ستحصل على رقم لمتابعة بلاغك.")}</p></div></div>`;
  },

  sent(r) {
    const rep = DB.reports.find(x => x.code === r.arg);
    if (!rep || S.justSent !== rep.code) return VIEWS.track(r); // the number is shown only once
    S.justSent = null;
    const reg = rep.reporter && isVisitor();
    return `<div class="card sentcard"><div class="tick">${ic("check", "big")}</div>
      <h2>${t("Thank you! Your report was sent.", "شكراً لك! تم إرسال بلاغك.")}</h2>
      <p style="margin:4px 0">${t("Your reference number:", "رقم بلاغك:")}</p><div class="ref" id="refno">${esc(rep.code)}</div>
      <p class="savenote">${reg ? t("It is also saved in My account.", "وهو محفوظ أيضاً في حسابي.") : t("Save this number now. For your privacy it is not kept on this phone, and you need it to follow your report.", "احفظ هذا الرقم الآن. لخصوصيتك لا يُحفظ على هذا الجهاز، وتحتاجه لمتابعة بلاغك.")}</p>
      <div class="savebtns"><button class="btn ghost" onclick="copyRef('${rep.code}')">${ic("copy")} ${t("Copy", "نسخ")}</button><button class="btn ghost" onclick="refImage('${rep.code}')">${ic("image")} ${t("Save as image", "حفظ كصورة")}</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t("My Dirtna report: ", "بلاغي في ديرتنا: ") + rep.code + "\n" + trackLink(rep.code))}">${ic("chat")} ${t("Send to my WhatsApp", "أرسله لواتسابي")}</a><a class="btn ghost" href="mailto:?subject=${encodeURIComponent(t("My Dirtna report ", "بلاغي في ديرتنا ") + rep.code)}&body=${encodeURIComponent(t("My Dirtna report: ", "بلاغي في ديرتنا: ") + rep.code + "\n" + trackLink(rep.code))}">${ic("mail")} ${t("Send to my email", "أرسله لإيميلي")}</a></div>
      <a class="btn w green" href="#/track/${rep.code}">${ic("search")} ${t("Follow my report", "تابع بلاغي")}</a></div>`;
  },

  track(r) {
    const code = (r.arg || "").toUpperCase();
    const rep = code && DB.reports.find(x => x.code === code);
    if (!rep) { setTimeout(() => trackModal(code ? code.replace(/^DR-?/, "") : ""), 30); return VIEWS.home(r); }
    const form = `<div class="card" style="max-width:560px;margin:0 auto"><h2>${ic("search")} ${t("Track a report", "تتبع بلاغ")}</h2>
      <div style="display:flex;gap:8px"><input id="code" placeholder="DR-1004" value="${esc(code)}"><button class="btn" onclick="location.hash='#/track/'+document.getElementById('code').value.trim().toUpperCase()">${t("Track", "تتبع")}</button></div>
      ${code && !rep ? `<p class="note" style="color:#c0392b">${t("No report with this number on this device.", "لا يوجد بلاغ بهذا الرقم على هذا الجهاز.")}</p>` : ""}</div>`;
    if (!rep) return form;
    const idx = stIdx(rep.status);
    const tl = rep.status === "rejected" ? `<li class="done"><b>${stName("rejected")}</b><small>${esc((rep.history[rep.history.length - 1] || {}).note || "")}</small></li>` :
      DIRTNA.status.map((s, i) => { const h = rep.history.filter(x => x.status === s.id).pop();
        return `<li class="${i < idx ? "done" : i === idx ? (s.id === "cleared" ? "done" : "now") : ""}"><b>${esc(L(s))}</b>${h ? `<small>${when(h.at)}${h.by && s.id !== "received" ? " · " + esc(h.by) : ""}${h.note ? " · " + esc(h.note) : ""}</small>` : ""}</li>`; }).join("");
    const head = `<div class="trkhead"><h2 style="margin:0">${ic("search")} ${t("Report", "البلاغ")} ${esc(rep.code)}</h2><button class="btn sm ghost" onclick="trackModal()">${ic("search")} ${t("Track another", "تتبع بلاغاً آخر")}</button></div>`;
    return head + `<div class="card" style="max-width:560px;margin:14px auto 0"><div class="row" style="display:flex;gap:8px;align-items:center"><b style="font-size:20px" class="tline"><span style="color:${type(rep.type).color}">${ic(tIcon(rep.type))}</span> ${esc(typeLabel(rep))}</b><span style="margin-inline-start:auto">${badge(rep.status)}</span></div>
      <div class="note">${esc(rep.code)} · ${esc(L(place(rep.place)))} · ${when(rep.createdAt)}${exTag(rep)}</div>
      ${rep.note ? `<p>${esc(rep.note)}</p>` : ""}<ul class="timeline">${tl}</ul>
      <div class="gallery">${gallery(rep)}</div>
      ${rep.status === "cleared" ? `<p style="text-align:center;font-size:19px;color:#2e8b57"><b>${t("Thank you for keeping Al Dhafra clean! 💚", "شكراً لأنك ساهمت في نظافة الظفرة! 💚")}</b></p>${cleanBox(rep)}` : ""}</div>`;
  },

  team() {
    const u = me(); if (!u || S.session.role !== "team") return VIEWS.login();
    S.team = u.team;
    const tm = DIRTNA.teams[S.team];
    const tasks = DB.reports.filter(r => r.team === S.team && ["checked", "onway"].includes(r.status)).sort((a, b) => (!!b.reopened - !!a.reopened) || (b.urgent - a.urgent));
    const done = DB.reports.filter(r => r.team === S.team && r.status === "cleared").length;
    return `<div class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">${ic("team")} ${esc(L(tm))}</h2><span class="note">${tasks.length} ${t("open tasks", "مهام مفتوحة")} · ${done} ${t("cleared", "منجزة")}</span><span class="note" style="margin-inline-start:auto">${ic("user")} ${esc(me().name)}</span></div></div>
      ${tasks.length ? tasks.map(r => item(r, `<div class="row" style="margin-top:10px">${r.status === "checked" ? `<button class="btn sand" onclick="teamAct('${r.code}','onway')">${ic("truck")} ${t("On my way", "في الطريق")}</button>` : ""}<button class="btn green" onclick="clearModal('${r.code}')">${ic("check")} ${t("Mark cleared", "تمت المعالجة")}</button>${r.phone ? `<a class="btn ghost" href="tel:${esc(r.phone)}">${ic("phone")} ${t("Call visitor", "اتصل بالزائر")}</a>` : ""}</div>`)).join("")
        : `<div class="card"><p>${t("No open tasks. Well done! 👍", "لا توجد مهام مفتوحة. أحسنتم! 👍")}</p></div>`}`;
  },

  admin() {
    const u = me(); if (!u || S.session.role !== "admin") return VIEWS.login();
    const R = DB.reports, open = R.filter(r => !["cleared", "rejected"].includes(r.status));
    const clearedR = R.filter(r => r.status === "cleared");
    const avg = clearedR.length ? clearedR.reduce((a, r) => { const c = r.history.find(h => h.status === "cleared"); return a + (new Date(c.at) - new Date(r.createdAt)); }, 0) / clearedR.length / 3600e3 : 0;
    const tab = S.adminTab;
    const list0 = tab === "action" ? R.filter(r => r.status === "received") : tab === "open" ? open : tab === "cleared" ? clearedR : R;
    const list = list0.slice().sort((a, b) => (!!(a.reopened && a.status !== "cleared") - !!(b.reopened && b.status !== "cleared"))); /* shown newest first, so reopened ones end up on top */
    return `<div class="kpis"><div class="kpi"><b>${R.length}</b>${t("all reports", "كل البلاغات")}</div><div class="kpi bad"><b>${R.filter(r => r.status === "received").length}</b>${t("waiting for check", "بانتظار التحقق")}</div><div class="kpi bad"><b>${open.filter(r => r.urgent).length}</b>${t("urgent open", "عاجلة مفتوحة")}</div><div class="kpi"><b>${clearedR.length}</b>${t("cleared", "تمت معالجتها")}</div><div class="kpi"><b>${avg ? avg.toFixed(1) + " h" : "-"}</b>${t("average time to clear", "متوسط وقت المعالجة")}</div></div>
    <div class="g2"><div>
      <div class="tabs">${[["action", "Needs check", "بحاجة للتحقق"], ["open", "Open", "مفتوحة"], ["cleared", "Cleared", "منجزة"], ["all", "All", "الكل"], ["accounts", "Accounts", "الحسابات"]].map(([k, en, ar]) => `<button class="tab ${tab === k ? "on" : ""}" onclick="S.adminTab='${k}';render()">${t(en, ar)}</button>`).join("")}</div>
      ${tab === "accounts" ? accountsTable() : list.length ? list.slice().reverse().map(r => item(r, r.status === "received" ? `<div class="row" style="margin-top:10px"><select id="tm-${r.code}" style="width:auto">${Object.entries(DIRTNA.teams).map(([k, v]) => `<option value="${k}" ${r.team === k ? "selected" : ""}>${esc(L(v))}</option>`).join("")}</select><button class="btn" onclick="adminCheck('${r.code}')">${ic("check")} ${t("Check and send to team", "تحقق وأرسل للفريق")}</button><button class="btn ghost" onclick="adminReject('${r.code}')">${ic("close")} ${t("Not valid", "غير صحيح")}</button></div>${officialBox(r)}` : officialBox(r), true)).join("") : `<div class="card"><p class="note">${t("Nothing here.", "لا شيء هنا.")}</p></div>`}
    </div><div><div class="card"><h2>${ic("map")} ${t("Map", "الخريطة")}</h2>${mapView("staff")}</div>
      <div class="card"><h2>${ic("chart")} ${t("Reports by type", "البلاغات حسب النوع")}</h2>${Object.entries(DIRTNA.types).map(([k, v]) => { const n = R.filter(r => r.type === k).length; return `<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><span style="width:150px" class="tline"><span style="color:${v.color}">${ic(tIcon(k))}</span> ${esc(L(v))}</span><span style="flex:1;background:#eef3f0;border-radius:6px;height:16px;overflow:hidden"><span style="display:block;height:100%;width:${R.length ? n / R.length * 100 : 0}%;background:${v.color}"></span></span><b>${n}</b></div>`; }).join("")}</div>
      <div class="card"><h2>${ic("control")} ${t("Demo tools", "أدوات العرض")}</h2><p class="note">${t("Reports are saved in this browser. Reset brings back the demo data.", "البلاغات محفوظة في هذا المتصفح. إعادة الضبط تعيد البيانات التجريبية.")}</p>
        <button class="btn ghost sm" onclick="if(confirm('Reset demo data?')){seed();render();}">${ic("repeat")} ${t("Reset demo data", "إعادة ضبط البيانات")}</button> <a class="btn ghost sm" href="#/signs">${ic("qr")} ${t("QR signs", "لوحات QR")}</a></div></div></div>`;
  },

  partner() {
    const u = me(); if (!u || S.session.role !== "partner") return VIEWS.login();
    const R = DB.reports, open = R.filter(r => !["cleared", "rejected"].includes(r.status)), cl = R.filter(r => r.status === "cleared");
    return `<div class="card"><h2 style="margin:0">${ic("users")} ${esc(u.org || u.name)}</h2><p class="note" style="margin:4px 0 0">${t("Partner view: you can see every report, the map and the numbers. Only Dirtna admins can change reports.", "عرض الشريك: ترى كل البلاغات والخريطة والأرقام. تعديل البلاغات للمشرفين فقط.")}</p></div>
    <div class="kpis"><div class="kpi"><b>${R.length}</b>${t("all reports", "كل البلاغات")}</div><div class="kpi bad"><b>${open.length}</b>${t("open now", "مفتوحة الآن")}</div><div class="kpi bad"><b>${open.filter(r => r.urgent).length}</b>${t("urgent open", "عاجلة مفتوحة")}</div><div class="kpi"><b>${cl.length}</b>${t("cleared", "تمت معالجتها")}</div></div>
    <div class="g2"><div>${R.slice().reverse().map(r => item(r, "", false)).join("")}</div><div class="card"><h2>${ic("map")} ${t("Map", "الخريطة")}</h2>${mapView("staff")}</div></div>`;
  },

  signs() {
    if (!me() || !["team", "admin"].includes(S.session.role)) return VIEWS.login();
    return `<div class="demo-note noprint">${ic("lock")} ${t("Only staff (team and admin) can see this page. Visitors never see it: they only scan the printed sign at the beach or camp.", "هذه الصفحة للموظفين فقط (الفريق والمشرف). الزوار لا يرونها، بل يمسحون اللوحة المطبوعة في الشاطئ أو المخيم.")}</div><div class="card noprint"><h2>${ic("qr")} ${t("QR signs for each place", "لوحات QR لكل مكان")}</h2>
      <p>${t("Print these and place them at each beach or camp. Scanning a sign opens the report page with the place already filled in.", "اطبعيها وضعيها في كل شاطئ أو مخيم. مسح اللوحة يفتح صفحة البلاغ والمكان محدد مسبقاً.")}</p>
      <button class="btn green" style="margin-top:10px" onclick="window.print()">${ic("print")} ${t("Print signs", "طباعة اللوحات")}</button></div>
      <div class="signs">${DIRTNA.places.map(p => `<div class="sign"><img class="logo" src="assets/logo-full.png" alt="Dirtna"><h3>${esc(p.en)}<br>${esc(p.ar)}</h3>
        <div class="icons">${ic("trash")}${ic("fire")}${ic("paw")}</div>
        <p><b>Saw rubbish, a fire pit or an injured animal?</b><br>Scan, snap, send. No app needed.</p>
        <p class="ar"><b>شفت نفايات أو موقد نار أو حيوان مصاب؟</b><br>امسح، صوّر، أرسل. بدون تطبيق.</p>
        <div class="qr">${qrSVG(reportLink(p.id))}</div><small>${esc(reportLink(p.id))}</small></div>`).join("")}</div>`;
  }
};
/* ---------- home: step and number pop-ups ---------- */
function howScan() {
  const site = siteBase().replace(/#.*$/, "");
  if (DEV === "desktop") return modal(`<div class="how"><span class="hic">${ic("scan", "big")}</span><h2>${t("Scan works best on a phone or iPad", "المسح أفضل على الجوال أو الآيباد")}</h2>
    <p>${t("Every beach and camp has its own Dirtna sign. Laptop cameras face you, not the place, so open Dirtna on your phone or iPad: scan this code with its camera.", "لكل شاطئ ومخيم لوحة ديرتنا خاصة. كاميرا اللابتوب تكون باتجاهك وليس باتجاه المكان، فافتح ديرتنا على جوالك أو الآيباد: امسح هذا الرمز بكاميرته.")}</p>
    <div class="minisign"><b>Dirtna | ديرتنا</b><div class="qr">${qrSVG(site)}</div><small>${t("Open Dirtna on your phone", "افتح ديرتنا على جوالك")}</small></div>
    <div class="row"><a class="btn green" href="#/report" onclick="closeModal()">${ic("image")} ${t("Report from this laptop with a photo you have", "بلّغ من اللابتوب بصورة عندك")}</a><button class="btn ghost" onclick="scanSign()">${ic("camera")} ${t("Use this laptop's camera anyway", "استخدم كاميرا اللابتوب")}</button></div></div>`);
  modal(`<div class="how"><span class="hic">${ic("scan", "big")}</span><h2>${t("Scan or snap", "امسح أو صوّر")}</h2>
    <p>${t("One camera does both: point it at the Dirtna sign to tell us where you are, and press the white button to take a photo of what you want to report. Do them in any order.", "الكاميرا نفسها تسوي الاثنين: وجّهها إلى لوحة ديرتنا لنعرف وين أنت، واضغط الزر الأبيض لتصوير الشي اللي تبي تبلّغ عنه. بأي ترتيب تبي.")}</p>
    <div class="row" style="flex-direction:column"><button class="btn green w" onclick="scanSign()">${ic("camera")} ${t("Open camera", "افتح الكاميرا")}</button>
    <button class="btn ghost w" onclick="snapNow()">${ic("image")} ${t("Use the phone camera or gallery instead", "استخدم كاميرا الجوال أو المعرض بدلاً منها")}</button></div></div>`);
}
/* in-app QR scanner: the browser's own detector where there is one, otherwise jsQR (loaded only when needed) */
const SCAN = { t: null, stream: null };
function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const sc = document.createElement("script"); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); }
function stopScan() { clearInterval(SCAN.t); SCAN.t = null; if (SCAN.stream) SCAN.stream.getTracks().forEach(k => k.stop()); SCAN.stream = null; }
async function scanSign() {
  modal(`<div class="how"><h2>${t("Scan the sign or take a photo", "امسح اللوحة أو صوّر")}</h2><div class="scanbox"><video id="scv" playsinline muted></video><span class="scanframe"></span></div>
    <div class="camrow"><span id="scplace" class="camchip">${F.place && place(F.place) ? "📍 " + esc(L(place(F.place))) : "📍 " + t("Point at the sign to add the place", "وجّه للوحة لإضافة المكان")}</span><span id="sccount" class="camchip">${ic("image")} ${F.photos.length}/4</span></div>
    <div class="camrow"><button class="shutter" onclick="snapFrame()" aria-label="${t("Take a photo", "التقط صورة")}"></button></div>
    <p class="note" id="scmsg">${t("Sign: hold about 30 cm away. Problem: press the white button.", "اللوحة: ثبّت الجوال على بعد ٣٠ سم تقريباً. المشكلة: اضغط الزر الأبيض.")}</p>
    <div class="row"><button class="btn green" id="scgo" onclick="scanDone()" ${F.photos.length || F.place ? "" : "disabled"}>${ic("check")} ${t("Continue to the report", "كمّل البلاغ")}</button><button class="btn ghost" onclick="closeModal()">${t("Cancel", "إلغاء")}</button></div></div>`);
  try { SCAN.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); }
  catch (e) { $("scmsg").textContent = t("The camera is blocked. Allow camera access for this site, or scan the sign with your phone's camera app.", "الكاميرا محجوبة. اسمح باستخدام الكاميرا لهذا الموقع، أو امسح اللوحة بتطبيق الكاميرا في جوالك."); return; }
  const v = $("scv"); if (!v) return stopScan(); v.srcObject = SCAN.stream; try { await v.play(); } catch (e) {}
  let det = null; try { if ("BarcodeDetector" in window) det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) {}
  if (!det) { try { await loadScript("vendor/jsQR.js"); } catch (e) {} }
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  SCAN.t = setInterval(async () => {
    if (!v.videoWidth || !SCAN.stream) return; let txt = null;
    if (det) { try { const r = await det.detect(v); if (r[0]) txt = r[0].rawValue; } catch (e) {} }
    else if (window.jsQR) { const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth); c.width = w; c.height = h; x.drawImage(v, 0, 0, w, h); const r = jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" }); if (r) txt = r.data; }
    if (txt) handleScan(txt);
  }, 300);
}
function handleScan(txt) {
  const m = txt.match(/#\/report\?p=([a-z0-9_-]+)/i);
  if (m && place(m[1])) {
    if (F.place === m[1] && F.fromSign === m[1]) return;
    F.place = m[1]; F.fromSign = m[1]; F.picking = false; F.newMode = true;
    const c = $("scplace"); if (c) { c.textContent = "📍 " + L(place(m[1])); c.classList.add("ok"); }
    const g = $("scgo"); if (g) g.disabled = false;
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
    toast("✔", t(`You are at ${L(place(m[1]))}. Now take a photo, or continue.`, `أنت في ${L(place(m[1]))}. صوّر الآن أو كمّل.`));
  }
  else { const e = $("scmsg"); if (e) e.textContent = t("This code is not a Dirtna sign. Try the sign at the place.", "هذا الرمز ليس لوحة ديرتنا. جرّب اللوحة الموجودة في المكان."); }
}
/* take a photo from the open camera and add it to the report */
function snapFrame() {
  const v = $("scv"); if (!v || !v.videoWidth) return;
  if (F.photos.length >= 4) return toast(t("Photos", "الصور"), t("Up to 4 photos.", "حتى ٤ صور."));
  const k = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas");
  c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  F.photos.push(c.toDataURL("image/jpeg", 0.8)); F.newMode = true;
  const n = $("sccount"); if (n) n.innerHTML = ic("image") + " " + F.photos.length + "/4";
  const g = $("scgo"); if (g) g.disabled = false;
  const b = document.querySelector(".scanbox"); if (b) { b.classList.add("flash"); setTimeout(() => b.classList.remove("flash"), 200); }
}
function scanDone() { closeModal(); S.skip = true; location.hash = "#/report" + (F.place ? "?p=" + F.place : ""); render(); }
/* the 4 boxes on the home page each do something different:
   Scan = camera, Snap = what you can report (pick one to start), Team acts = which team and how busy, Follow = how a report moves, and tracking */
function howSnap() {
  const tips = { rubbish: [tx("Bags, bottles, nets and camp leftovers.", "أكياس وعلب وشباك ومخلفات مخيمات."), "municipality"], fire: [tx("A fire pit left burning or hot coals. If it is spreading, call 997 first.", "موقد نار مشتعل أو جمر حار. إذا كانت النار تنتشر اتصل ٩٩٧ أولاً."), "municipality"],
    animal: [tx("A turtle, bird, camel or other animal that is hurt or stuck. Don't touch it; keep your distance.", "سلحفاة أو طير أو ناقة أو حيوان مصاب أو عالق. لا تلمسه وابتعد عنه."), "wildlife"], other: [tx("Anything else that harms the place: broken glass, oil, dumped tyres. You write what it is.", "أي شي ثاني يضر المكان: زجاج مكسور، زيت، إطارات مرمية. تكتب أنت وش هو."), "municipality"] };
  modal(`<div class="how wide"><span class="hic">${ic("camera", "big")}</span><h2>${t("What can you report?", "وش تقدر تبلّغ عنه؟")}</h2><p class="note">${t("Tap one to start a report with it already chosen.", "اضغط على واحد لتبدأ البلاغ وهو محدد.")}</p>
    <div class="snapgrid">${Object.entries(DIRTNA.types).map(([k, v]) => `<button class="snapcard" style="--tc:${v.color}" onclick="F.type='${k}';snapNow()"><span class="sci">${ic(tIcon(k))}</span><b>${esc(L(v))}</b><small>${esc(L(tips[k][0]))}</small><span class="steam">${ic("team")} ${esc(L(DIRTNA.teams[tips[k][1]]))}</span>${k === "fire" || k === "animal" ? `<span class="surg">${t("urgent", "عاجل")}</span>` : ""}</button>`).join("")}</div>
    <p class="note">${ic("lock")} ${t("Photos only of the place: no faces or car plates.", "صور المكان فقط: بدون وجوه أو لوحات سيارات.")}</p></div>`);
}
function howTeam() {
  const open = r => !["cleared", "rejected"].includes(r.status), month = r => Date.now() - new Date(r.createdAt) < 30 * 864e5;
  const card = (k, i, types) => { const R = DB.reports.filter(r => r.team === k), o = R.filter(open), c = R.filter(r => r.status === "cleared" && month(r));
    return `<div class="teamcard ${k}"><div class="tch"><span class="tci">${ic(i)}</span><div><b>${esc(L(DIRTNA.teams[k]))}</b><small>${types}</small></div></div>
      <div class="tnums"><div><b>${o.length}</b><span>${t("working on now", "يشتغلون عليها الآن")}</span></div><div><b>${o.filter(r => r.urgent).length}</b><span>${t("urgent", "عاجلة")}</span></div><div><b>${c.length}</b><span>${t("cleared in 30 days", "تمت معالجتها خلال ٣٠ يوم")}</span></div></div></div>`; };
  modal(`<div class="how wide"><span class="hic">${ic("team", "big")}</span><h2>${t("The right team acts", "الفريق المختص يتحرك")}</h2>
    <div class="route"><span>${ic("camera")}<small>${t("Your report", "بلاغك")}</small></span><i></i><span>${ic("shield")}<small>${t("Admin checks", "المشرف يراجع")}</small></span><i></i><span>${ic("team")}<small>${t("Right team", "الفريق المختص")}</small></span><i></i><span>${ic("check")}<small>${t("After photo", "صورة بعد")}</small></span></div>
    ${card("municipality", "trash", t("Rubbish, fire pits and other", "النفايات ومواقد النار وغيرها"))}${card("wildlife", "paw", t("Injured animals, always urgent", "الحيوانات المصابة، دائماً عاجلة"))}
    <p class="note">${t("Live numbers from this prototype (test data).", "أرقام مباشرة من النموذج الأولي (بيانات تجريبية).")}</p></div>`);
}
function howFollow() {
  const done = DB.reports.filter(r => r.status === "cleared"), hrs = done.map(r => { const h = r.history.find(x => x.status === "cleared"); return h ? (new Date(h.at) - new Date(r.createdAt)) / 36e5 : null; }).filter(x => x != null && x >= 0);
  const avg = hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 0, mine = isVisitor() ? DB.reports.filter(r => r.reporter === me().username) : [];
  const steps = DIRTNA.status.map((s, i) => `<li style="--d:${i * .45}s"><span>${ic(["camera", "shield", "team", "check"][i])}</span><small>${esc(L(s))}</small></li>`).join("");
  modal(`<div class="how wide"><span class="hic">${ic("check", "big")}</span><h2>${t("Follow it until it is cleared", "تابعه لين تتم معالجته")}</h2>
    <ol class="followdemo">${steps}</ol>
    <div class="fstats"><div><b>${done.length}</b><span>${t("reports cleared", "بلاغات تمت معالجتها")}</span></div><div><b>${avg ? (avg < 48 ? avg + " " + t("h", "س") : Math.round(avg / 24) + " " + t("days", "أيام")) : "-"}</b><span>${t("average time to clear", "متوسط وقت المعالجة")}</span></div><div><b>${ic("image")}</b><span>${t("you see the after photo", "تشوف صورة بعد التنظيف")}</span></div></div>
    <label>${t("Your reference number", "رقم البلاغ")}</label><div style="display:flex;gap:8px">${codeBox("trk", "", "const v=$('trk').value;closeModal();trackModal(v)")}<button class="btn" onclick="const v=$('trk').value;closeModal();trackModal(v)">${ic("search")} ${t("Track", "تتبع")}</button></div>
    ${mine.length ? `<div class="row"><a class="btn ghost" href="#/me" onclick="closeModal()">${ic("user")} ${t(`My ${mine.length} reports`, `بلاغاتي (${mine.length})`)}</a></div>` : `<p class="note">${t("Lost the number? Join free and all your reports stay in one place.", "ضيّعت الرقم؟ سجّل مجاناً وتبقى كل بلاغاتك في مكان واحد.")}</p>`}</div>`);
}
function latest(f) {
  const pub = s => s === "cleared" ? ["clean", t("Cleared", "تمت المعالجة")] : s === "rejected" ? ["", t("Not valid", "غير صحيح")] : ["open", t("Being handled", "قيد المعالجة")];
  const list = DB.reports.filter(r => f === "all" || (f === "cleared" ? r.status === "cleared" : !["cleared", "rejected"].includes(r.status))).slice().reverse().slice(0, 8);
  const title = { all: t("Latest reports", "أحدث البلاغات"), cleared: t("Cleared reports", "بلاغات تمت معالجتها"), open: t("Reports being handled", "بلاغات قيد المعالجة") }[f];
  modal(`<div class="how"><h2>${title}</h2><p class="note">${t("Shown without any names or numbers, for your privacy.", "تُعرض بدون أسماء أو أرقام، حفاظاً على الخصوصية.")}</p>
    ${list.map(r => { const [c, n] = pub(r.status); return `<div class="lrow"><span class="lic">${ic(tIcon(r.type))}</span><div><b>${esc(typeLabel(r))}</b><span class="note">${esc(L(place(r.place)))} · ${when(r.createdAt)}</span></div><span class="pill ${c}">${n}</span></div>`; }).join("") || `<p class="note">-</p>`}
    <div class="row"><a class="btn green" href="#/report" onclick="closeModal()">${ic("camera")} ${t("Report now", "بلّغ الآن")}</a><button class="btn ghost" onclick="closeModal()">${t("Close", "إغلاق")}</button></div></div>`);
}
/* ---------- staff login, register and role pop-up ---------- */
function me() { const u = S.session && (DB.users || []).find(x => x.username === S.session.username); return u && u.status === "active" ? u : null; }
function isVisitor() { return !!(S.session && S.session.role === "visitor" && me()); }
const ROLES = {
  visitor: { ic: "🙋", i: "user", en: "Visitor", ar: "زائر", d: ["Report and follow. An account is optional and free.", "بلّغ وتابع. الحساب اختياري ومجاني."] },
  team:    { ic: "🧹", i: "team", en: "Field team member", ar: "عضو فريق ميداني", d: ["Municipality crew or wildlife rescue. Needs an admin's approval.", "فريق البلدية أو إنقاذ الحياة البرية. يحتاج موافقة المشرف."] },
  admin:   { ic: "🎛️", i: "control", en: "Admin", ar: "مشرف", d: ["Checks reports and sends them to teams. Needs approval by another admin.", "يراجع البلاغات ويرسلها للفرق. يحتاج موافقة مشرف آخر."] },
  partner: { ic: "🤝", i: "users", en: "Partner organisation", ar: "جهة شريكة", d: ["For example a municipality supervisor. View only: reports, map and numbers.", "مثل مشرف في البلدية. للعرض فقط: البلاغات والخريطة والأرقام."] }
};
/* privacy, inside the app (the full version stays in docs/PRIVACY.md) */
VIEWS.privacy = function () {
  const row = (i, en, ar, den, dar) => `<div class="prow"><span class="tic2">${ic(i)}</span><div><b>${t(en, ar)}</b><p>${t(den, dar)}</p></div></div>`;
  return `<div class="card privacy"><h1>${ic("lock")} ${t("Privacy", "الخصوصية")}</h1><p class="note">${t("Last updated 13 Dec 2026. Dirtna is a prototype for Tatweer Hackathon Edition 2.", "آخر تحديث ١٣ ديسمبر ٢٠٢٦. ديرتنا نموذج أولي لهاكاثون تطوير، النسخة الثانية.")}</p>
    <h2>${t("In short", "باختصار")}</h2>
    ${row("user", "No account needed", "لا يلزم حساب", "You can report without an account, name or mobile.", "تقدر تبلّغ بدون حساب أو اسم أو رقم جوال.")}
    ${row("phone", "Saved on your device only", "محفوظ على جهازك فقط", "Today everything stays in this browser. Nothing is sent to a server yet.", "حالياً كل شيء يبقى في هذا المتصفح. لا يُرسل شيء لأي خادم بعد.")}
    ${row("close", "Delete any time", "احذف في أي وقت", "Visitors: My account, then Delete my account and data.", "الزوار: حسابي، ثم حذف حسابي وبياناتي.")}
    <h2>${t("What Dirtna keeps and why", "ما يحفظه ديرتنا ولماذا")}</h2>
    ${row("pin", "Place, type and note", "المكان والنوع والملاحظة", "So the right team can find and clear it. Visitors only see if a place is clean or being cleaned.", "حتى يجد الفريق المختص المكان وينظفه. الزوار يرون فقط إن كان المكان نظيفاً أو قيد التنظيف.")}
    ${row("camera", "Photos and videos", "الصور والفيديو", "To check the report and prove it was cleared. Please no faces or car plates. Photos are made smaller; videos stay on the phone that recorded them in this prototype.", "للتحقق من البلاغ وإثبات المعالجة. بدون وجوه أو لوحات سيارات من فضلك. الصور تُصغّر، والفيديو يبقى على الجوال الذي صوّره في هذا النموذج.")}
    ${row("phone", "Mobile (optional)", "الجوال (اختياري)", "Only so the team can call you about that report. Admins and that team only. When live, a text may send your username, never your password.", "فقط ليتصل بك الفريق بخصوص بلاغك. يراه المشرفون والفريق المسؤول فقط. عند الإطلاق قد تصلك رسالة باسم المستخدم فقط، وليس كلمة المرور.")}
    ${row("lock", "Name, username, password", "الاسم واسم المستخدم وكلمة المرور", "Only if you open an account. Passwords are scrambled (SHA-256), never kept as plain text.", "فقط عند فتح حساب. كلمات المرور مشفّرة (SHA-256) ولا تُحفظ كنص عادي.")}
    <p>${t("Dirtna does not take your phone's location, does not use advertising cookies, and does not sell or share data.", "ديرتنا لا يأخذ موقع جوالك، ولا يستخدم ملفات تعريف إعلانية، ولا يبيع البيانات أو يشاركها.")}</p>
    <h2>${t("When the shared database is switched on", "عند تشغيل قاعدة البيانات المشتركة")}</h2>
    <p>${t("Dirtna will use Supabase with rules so each person sees only what is listed above. Mobiles are removed 90 days after a report is cleared. This page will be updated before any real data is collected.", "سيستخدم ديرتنا Supabase بقواعد تجعل كل شخص يرى فقط ما ذُكر أعلاه. تُحذف أرقام الجوالات بعد ٩٠ يوماً من معالجة البلاغ. سيتم تحديث هذه الصفحة قبل جمع أي بيانات حقيقية.")}</p>
    <p class="note">${t("A plain-language summary for a prototype, not legal advice.", "ملخص مبسط لنموذج أولي، وليس استشارة قانونية.")} <a href="https://github.com/yasminbudaham/dirtna-showcase/blob/main/docs/PRIVACY.md" target="_blank" rel="noopener">${t("Full version", "النسخة الكاملة")}</a></p>
    <div class="row"><a class="btn ghost" href="#/">${t("Back to home", "رجوع للرئيسية")}</a></div></div>`;
};
/* one sign-in for everyone: username and password only. What the account can open comes from the account itself */
VIEWS.login = function () {
  const mode = S.staffReq ? "staff" : S.showRegister ? "join" : "in", k = S.loginKind && S.loginKind !== "visitor" ? S.loginKind : "team";
  const tabs = `<div class="authtabs"><button class="${mode === "in" ? "on" : ""}" onclick="S.showRegister=false;S.staffReq=false;render()">${t("Sign in", "الدخول")}</button><button class="${mode === "join" ? "on" : ""}" onclick="S.showRegister=true;S.staffReq=false;render()">${t("Join free", "سجّل مجاناً")}</button></div>`;
  const user = `<label>${t("Username", "اسم المستخدم")}</label><input id="lUser" autocomplete="username" autocapitalize="none" spellcheck="false"${mode === "in" ? "" : ` oninput="unHint(this)"`}>${mode === "in" ? "" : unRule()}`;
  const pass = ev => `<label>${t("Password", "كلمة المرور")}</label><div class="pw"><input id="lPass" type="password"${mode === "in" ? "" : ` oninput="pwCheck()"`} autocomplete="${mode === "in" ? "current-password" : "new-password"}" onkeydown="if(event.key==='Enter')${ev}"><button type="button" class="pweye" onclick="const i=$('lPass');i.type=i.type==='password'?'text':'password'" aria-label="${t("Show password", "إظهار كلمة المرور")}">${ic("eye")}</button></div>${mode === "in" ? "" : pwRules()}`;
  let head, body;
  if (mode === "in") {
    head = [ic("lock", "big"), t("Welcome back", "أهلاً بعودتك"), t("Sign in with your username and password. Dirtna opens the right page for your account.", "ادخل باسم المستخدم وكلمة المرور. ديرتنا يفتح الصفحة المناسبة لحسابك.")];
    body = `${user}${pass("doLogin()")}<button class="btn w green" style="margin-top:14px" onclick="doLogin()">${t("Sign in", "الدخول")}</button>
      <p class="note center">${t("No account? You can still report.", "ما عندك حساب؟ تقدر تبلّغ عادي.")} <a href="#/report">${t("Report now", "بلّغ الآن")}</a></p>`;
  } else if (mode === "join") {
    head = [ic("leaf", "big"), t("Join Dirtna free", "انضم إلى ديرتنا مجاناً"), t("For visitors: keep all your reports in one place, see the after photos and your impact.", "للزوار: احفظ بلاغاتك في مكان واحد، وشوف صور ما بعد التنظيف وأثرك.")];
    body = `<label>${t("Your name", "اسمك")}</label><input id="rName" autocomplete="name">${user}${pass("doRegister()")}
      <label>${t("Mobile (optional)", "الجوال (اختياري)")}</label><input id="rMobile" inputmode="tel" autocomplete="tel" placeholder="05x xxx xxxx">
      <p class="note" style="margin:4px 0 0">${ic("lock")} ${t("When Dirtna is live, we will text you your username only, never your password. Prototype: no messages are sent.", "عند إطلاق ديرتنا، نرسل لك رسالة فيها اسم المستخدم فقط، وليس كلمة المرور أبداً. في النموذج الحالي: لا تُرسل رسائل.")}</p>
      <button class="btn w green" style="margin-top:14px" onclick="doRegister()">${t("Create my free account", "أنشئ حسابي المجاني")}</button>
      <p class="note center">${t("You can delete your account any time from My account.", "تقدر تحذف حسابك في أي وقت من صفحة حسابي.")}</p>`;
  } else {
    head = [ic("team", "big"), t("Request staff or partner access", "طلب دخول للفريق أو الجهات الشريكة"), t("For field teams, admins and partner organisations. An admin checks every request before it works.", "للفرق الميدانية والمشرفين والجهات الشريكة. المشرف يراجع كل طلب قبل تفعيله.")];
    const opt = r => `<button type="button" class="seg ${k === r ? "on" : ""}" onclick="S.loginKind='${r}';render()">${ic(ROLES[r].i)} ${t(ROLES[r].en, ROLES[r].ar)}</button>`;
    body = `<label>${t("Access needed", "نوع الدخول")}</label><div class="segs">${opt("team")}${opt("admin")}${opt("partner")}</div><p class="note" style="margin:4px 0 0">${esc(t(...ROLES[k].d))}</p>
      <label>${t("Full name", "الاسم الكامل")}</label><input id="rName" autocomplete="name">
      ${k === "team" ? `<label>${t("Your team", "فريقك")}</label><select id="rTeam">${Object.entries(DIRTNA.teams).map(([v, x]) => `<option value="${v}">${esc(L(x))}</option>`).join("")}</select>`
        : `<label>${k === "admin" ? t("Organisation and position", "الجهة والمنصب") : t("Organisation name", "اسم الجهة")}</label><input id="rOrg">`}
      ${user}${pass("doRegister()")}<button class="btn w" style="margin-top:14px" onclick="doRegister()">${t("Send request", "أرسل الطلب")}</button>`;
  }
  return `<div class="auth"><div class="authcard"><div class="authhead"><span class="bigic">${head[0]}</span><h2>${head[1]}</h2><p>${head[2]}</p></div>
    ${mode === "staff" ? `<button class="linkbtn" onclick="S.staffReq=false;render()">${ic("arrow")} ${t("Back to sign in", "رجوع للدخول")}</button>` : tabs}
    <div class="authform">${body}</div>
    ${mode !== "staff" ? `<button class="linkbtn small" onclick="S.staffReq=true;S.showRegister=false;render()">${t("Staff or partner? Request access", "من الفريق أو جهة شريكة؟ اطلب الدخول")}</button>` : ""}</div></div>`;
};
/* v17: field-level messages for forms */
function inErr(id, msg) { const el = $(id); if (!el) return; el.classList.add("inerr"); el.setAttribute("aria-invalid", "true"); let m = el.parentNode.querySelector(".inerrmsg"); if (!m) { m = document.createElement("small"); m.className = "inerrmsg"; m.setAttribute("role", "alert"); el.after(m); } m.textContent = msg; el.addEventListener("input", () => { el.classList.remove("inerr"); el.removeAttribute("aria-invalid"); m.remove(); }, { once: true }); }
function inClear() { document.querySelectorAll(".inerr").forEach(e => { e.classList.remove("inerr"); e.removeAttribute("aria-invalid"); }); document.querySelectorAll(".inerrmsg").forEach(e => e.remove()); }
function doLogin() {
  const un = $("lUser").value.trim().toLowerCase(), pw = $("lPass").value;
  const u = (DB.users || []).find(x => x.username === un);
  if (!un || !pw) { inClear(); if (!un) inErr("lUser", t("This field is required.", "هذا الحقل مطلوب.")); if (!pw) inErr("lPass", t("This field is required.", "هذا الحقل مطلوب.")); return formErr(t("Almost there", "باقي خطوة"), t("Write your username and password.", "اكتب اسم المستخدم وكلمة المرور.")); }
  if (!u || u.hash !== hashPw(un, pw)) { $("lUser").classList.add("bad"); return formErr(t("We could not sign you in.", "ما قدرنا ندخلك."), t(`The username or password is not right. Usernames are small English letters, 3 to 20. No account yet? <a href="#/login" onclick="S.showRegister=true;S.staffReq=false;render();return false">Join free</a>, or report without an account.`, `اسم المستخدم أو كلمة المرور غير صحيحة. اسم المستخدم حروف إنجليزية صغيرة من 3 إلى 20. ما عندك حساب؟ <a href="#/login" onclick="S.showRegister=true;S.staffReq=false;render();return false">سجّل مجاناً</a>، أو بلّغ بدون حساب.`)); }
  if (u.status === "pending") return formErr(t("Not approved yet", "لم تتم الموافقة بعد"), t("An admin still needs to approve your request.", "ما زال طلبك بانتظار موافقة المشرف."));
  if (u.status === "disabled") return formErr(t("Account stopped", "الحساب موقوف"), t("This account was stopped by an admin.", "تم إيقاف هذا الحساب من المشرف."));
  if (u.kind === "visitor") return startAs(un, "visitor");
  const roles = ["admin", "team", "partner"].filter(r => u.roles.includes(r));
  if (!roles.length) return toast("⚠️", t("This account has no access yet. Ask an admin.", "هذا الحساب ما له صلاحية بعد. تواصل مع المشرف."));
  if (roles.length > 1) return chooseRole(u);
  startAs(un, roles[0]);
}
/* v11: rules and errors shown on the form itself */
const PW_RULES = [[p => p.length >= 8, "8 characters or more", "8 أحرف أو أكثر"], [p => /[A-Z]/.test(p), "A capital letter", "حرف كبير"], [p => /[0-9]/.test(p), "A number", "رقم"]];
function pwRules() { return `<ul class="pwrules" id="pwr">${PW_RULES.map(r => `<li>${t(r[1], r[2])}</li>`).join("")}</ul>`; }
function pwCheck() { const p = ($("lPass") || {}).value || "", ul = $("pwr"); if (!ul) return; [...ul.children].forEach((li, i) => li.className = p ? (PW_RULES[i][0](p) ? "ok" : "no") : ""); }
function unRule() { return `<p class="note unrule">${t("Small English letters and numbers, 3 to 20. Example: mirfa.walker", "حروف إنجليزية صغيرة وأرقام، من 3 إلى 20. مثال: mirfa.walker")}</p>`; }
function unHint(i) { const v = i.value.trim().toLowerCase(), ok = /^[a-z0-9._-]{3,20}$/.test(v); i.classList.toggle("good", ok); i.classList.toggle("bad", !!v && !ok); }
function formErr(title, msg) {
  const f = document.querySelector(".authform"); if (!f) return toast(title, msg);
  let box = $("ferr"); if (!box) { box = document.createElement("div"); box.id = "ferr"; box.className = "ferr"; const btn = [...f.querySelectorAll(".btn.w")].pop(); btn ? btn.before(box) : f.appendChild(box); }
  box.innerHTML = `<b>${title}</b><span>${msg}</span>`; box.scrollIntoView({ block: "center", behavior: "smooth" });
}
function doRegister() {
  const staff = !!S.staffReq, k = staff ? (S.loginKind && S.loginKind !== "visitor" ? S.loginKind : "team") : "visitor";
  const name = $("rName").value.trim(), un = $("lUser").value.trim().toLowerCase(), pw = $("lPass").value;
  if (!name || !un || !pw) return formErr(t("Almost there", "باقي خطوة"), t("Fill in name, username and password.", "اكتب الاسم واسم المستخدم وكلمة المرور."));
  if (!/^[a-z0-9._-]{3,20}$/.test(un)) return formErr(t("Username", "اسم المستخدم"), t("Use 3 to 20 small English letters or numbers.", "استخدم من 3 إلى 20 حرفاً إنجليزياً صغيراً أو رقماً."));
  if (!PW_RULES.every(r => r[0](pw))) { pwCheck(); return formErr(t("Password", "كلمة المرور"), t("Your password needs every rule in green.", "كلمة المرور لازم تحقق كل الشروط باللون الأخضر.")); }
  if (DB.users.some(x => x.username === un)) return formErr(t("Username", "اسم المستخدم"), t("This username is taken. Try another one.", "اسم المستخدم مستخدم. جرّب اسماً آخر."));
  const base = { name: name.slice(0, 60), username: un, hash: hashPw(un, pw), createdAt: new Date().toISOString() };
  S.showRegister = false; S.staffReq = false;
  if (k === "visitor") {
    const mob = (($("rMobile") || {}).value || "").trim().slice(0, 20);
    DB.users.push(Object.assign(base, { kind: "visitor", roles: [], team: "", mobile: mob, status: "active" })); save();
    startAs(un, "visitor");
    if (mob) setTimeout(() => toast("✉️", t(`When live, a text to ${mob} would say: "Your Dirtna username is ${un}". Never your password.`, `عند الإطلاق، تصل رسالة إلى ${mob}: "اسم المستخدم في ديرتنا هو ${un}". بدون كلمة المرور أبداً.`)), 2600);
    return;
  }
  DB.users.push(Object.assign(base, { kind: "staff", roles: [], wants: k, team: k === "team" ? $("rTeam").value : "", org: (($("rOrg") || {}).value || "").trim().slice(0, 80), mobile: "", status: "pending" })); save();
  modal(`<div class="welcome"><div class="wic">📨</div><h2>${t("Request sent", "تم إرسال الطلب")}</h2><p>${t(`An admin will check your request (${ROLES[k].en.toLowerCase()}) and turn your account on. Then sign in with the same username and password.`, `سيراجع المشرف طلبك (${ROLES[k].ar}) ويفعّل حسابك. بعدها ادخل بنفس اسم المستخدم وكلمة المرور.`)}</p><button class="btn w" onclick="closeModal();location.hash='#/'">${t("OK", "حسناً")}</button></div>`);
}
function chooseRole(u) {
  const opt = (r, sub) => u.roles.includes(r) ? `<button class="type" style="width:100%;margin-bottom:10px" onclick="startAs('${u.username}','${r}')"><span class="ric">${ic(ROLES[r].i)}</span><b>${t(ROLES[r].en, ROLES[r].ar)}</b><br><small class="note">${sub}</small></button>` : "";
  modal(`<h2>${t(`Welcome, ${esc(u.name)}`, `أهلاً ${esc(u.name)}`)}</h2><p>${t("Continue as:", "تابع بصفتك:")}</p>
    ${opt("team", esc(L(DIRTNA.teams[u.team])))}${opt("admin", t("Check reports, send them to teams, manage accounts", "تحقق من البلاغات ووزعها وأدر الحسابات"))}${opt("partner", t("View reports, map and numbers", "عرض البلاغات والخريطة والأرقام"))}`);
}
function greet() { const h = new Date().getHours(); return h < 12 ? t("Good morning", "صباح الخير") : h < 17 ? t("Good afternoon", "مساء الخير") : t("Good evening", "مساء الخير"); }
function startAs(un, role) {
  S.session = { username: un, role }; store.set("nq_session", S.session); closeModal();
  location.hash = { admin: "#/admin", team: "#/team", partner: "#/partner", visitor: "#/me" }[role];
  render();
  welcome(role);
}
function welcome(role) {
  const u = me(), R = DB.reports, open = R.filter(r => !["cleared", "rejected"].includes(r.status)), first = esc(u.name.split(" ")[0]);
  const body = {
    visitor: () => { const mine = R.filter(r => r.reporter === u.username); return [t(`${greet()}, ${first}!`, `${greet()} يا ${first}!`), t(`You have sent ${mine.length} reports and ${mine.filter(r => r.status === "cleared").length} are cleared. Thank you for keeping Al Dhafra clean.`, `أرسلت ${mine.length} بلاغات، وتمت معالجة ${mine.filter(r => r.status === "cleared").length} منها. شكراً لأنك تحافظ على نظافة الظفرة.`), `<a class="btn green" href="#/report" onclick="closeModal()">${ic("camera")} ${t("New report", "بلاغ جديد")}</a><button class="btn ghost" onclick="closeModal()">${ic("user")} ${t("My account", "حسابي")}</button>`]; },
    team: () => { const n = R.filter(r => r.team === u.team && ["checked", "onway"].includes(r.status)).length; return [t(`Ready, ${first}?`, `جاهز يا ${first}؟`), t(`${n} open tasks for ${L(DIRTNA.teams[u.team], "en")}.`, `${n} مهام مفتوحة لـ${L(DIRTNA.teams[u.team], "ar")}.`), `<button class="btn green" onclick="closeModal()">${ic("team")} ${t("Go to my tasks", "مهامي")}</button>`]; },
    admin: () => { const w = R.filter(r => r.status === "received").length, p = DB.users.filter(x => x.status === "pending").length; return [t(`${greet()}, ${first}`, `${greet()} يا ${first}`), t(`${w} reports wait for checking, ${open.filter(r => r.urgent).length} urgent. ${p} accounts wait for approval.`, `${w} بلاغات بانتظار التحقق، و${open.filter(r => r.urgent).length} عاجلة. و${p} حسابات بانتظار الموافقة.`), `<button class="btn" onclick="closeModal()">${ic("control")} ${t("Open the control room", "افتح غرفة التحكم")}</button>`]; },
    partner: () => [t(`Welcome, ${u.org || first}`, `أهلاً ${u.org || first}`), t(`${open.length} reports open now, ${R.filter(r => r.status === "cleared").length} cleared.`, `${open.length} بلاغات مفتوحة الآن، و${R.filter(r => r.status === "cleared").length} تمت معالجتها.`), `<button class="btn" onclick="closeModal()">${ic("users")} ${t("Open partner view", "افتح عرض الشريك")}</button>`]
  }[role]();
  modal(`<div class="welcome"><div class="wic">${ic(ROLES[role].i, "big")}</div>${role === "visitor" ? "" : `<div class="note">${t(ROLES[role].en, ROLES[role].ar)}</div>`}<h2>${body[0]}</h2><p>${body[1]}</p><div class="row" style="justify-content:center">${body[2]}</div></div>`);
}
function logout() { closeModal(); S.session = null; store.set("nq_session", null); location.hash = "#/"; render(); }
/* v11: Guardian card (بطاقة حارس الديرة): one place stamp for each place where your report was cleared */
const GUARD_LEVELS = [[1, "🌱", "Friend of the Dhafra", "صديق الظفرة", "Your first cleared place.", "أول مكان تمت معالجته."], [3, "🐢", "Sea and sand guardian", "حارس البحر والرمل", "3 places cleared or an animal helped.", "3 أماكن تمت معالجتها أو حيوان تمت مساعدته."], [5, "🏜️", "Desert guardian", "حارس الصحراء", "5 places cleared. A thank-you card you can share.", "5 أماكن. بطاقة شكر تقدر تشاركها."], [8, "🌴", "Dhafra guardian", "حارس الظفرة", "8 places across beaches and desert.", "8 أماكن بين الشواطئ والصحراء."]];
function guardStamps(un) {
  const st = {}; DB.reports.filter(r => r.reporter === un && r.status === "cleared").forEach(r => { const c = r.history.filter(h => h.status === "cleared").pop() || {}; if (!st[r.place] || (r.type === "animal")) st[r.place] = { r, at: c.at || r.createdAt }; });
  return Object.values(st).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
VIEWS.guardian = function () {
  const u = me(); if (!u || S.session.role !== "visitor") return `<div class="gd-join"><div class="gd-badge">🛡️</div><h2>${t("Guardian card", "بطاقة حارس الديرة")}</h2><p>${t("Join free to collect a stamp for every place you help clean. You can still report without an account.", "سجّل مجاناً لتجمع ختم لكل مكان تساعد في تنظيفه. وتقدر تبلّغ بدون حساب.")}</p><div class="row" style="justify-content:center"><a class="btn green" href="#/login" onclick="S.showRegister=true;S.staffReq=false">${t("Join free", "سجّل مجاناً")}</a><a class="btn ghost" href="#/login" onclick="S.showRegister=false">${t("Sign in", "الدخول")}</a></div></div>`;
  const ss = guardStamps(u.username), n = ss.length, code = "GD-" + (hashPw(u.username, "guard") + "").replace(/\W/g, "").slice(-4).toUpperCase(), slots = Math.max(5, Math.ceil((n + 1) / 5) * 5);
  const open = DB.reports.filter(r => r.reporter === u.username && !["cleared", "rejected"].includes(r.status)).length;
  const lv = GUARD_LEVELS.filter(g => n >= g[0]).pop(), nx = GUARD_LEVELS.find(g => n < g[0]), pct = Math.min(100, Math.round(n / 8 * 100)), C = 2 * Math.PI * 52;
  const since = ss.length ? fdateG(ss[0].at) : "";
  return `<div class="gd">
  <section class="gd-card"><div class="gd-waves"></div><div class="gd-top"><span class="gd-brand"><img src="assets/logo-loader.webp" alt="">DIRTNA · ديرتنا</span><span class="gd-code" title="${t("Your card number. Show it at a clean-up day or share it with the team.", "رقم بطاقتك. أظهره في يوم التنظيف أو شاركه مع الفريق.")}"><small>${t("Card no.", "رقم البطاقة")}</small>${esc(code)}</span></div>
    <div class="gd-mid"><div class="gd-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct / 100)}"/></svg><div><b>${n}</b><small>${t("places", "أماكن")}</small></div></div>
      <div class="gd-who"><small>${t("Guardian card", "بطاقة حارس الديرة")}</small><h1>${lv ? `${lv[1]} ${t(lv[2], lv[3])}` : t("New guardian", "حارس جديد")}</h1>
      <div class="gd-badges">${GUARD_LEVELS.map(g => `<span class="gd-b ${n >= g[0] ? "on" : ""}">${g[1]} <b>${t(g[2], g[3])}</b>${n >= g[0] ? `<i>✓</i>` : `<small>${n}/${g[0]}</small>`}</span>`).join("")}</div>
      ${since ? `<span class="gd-since">${t("Guardian since", "حارس منذ")} ${since}</span>` : ""}</div></div>
    <p class="gd-how">${t("A place stamp each time your report is cleared. Confirm it is really clean to help the team.", "ختم المكان كل ما تمت معالجة بلاغك. أكّد إنه صار نظيف عشان تساعد الفريق.")}</p></section>
  <div class="card"><div class="gd-h"><h2>${ic("pin")} ${t("My place stamps", "أختام أماكني")} · ${n}</h2><a class="btn green sm" href="#/report">${ic("camera")} ${t("Next report", "بلاغ جديد")}</a></div>
    <div class="gd-stamps">${Array.from({ length: slots }, (_, i) => { const x = ss[i]; if (!x) return `<div class="gd-st e"><span>+</span><small>${t("next place", "المكان القادم")}</small></div>`; const r = x.r, ph = (r.photos || []).find(p => /^(data:image|https?:|assets\/)/.test(p));
      return `<a class="gd-st" style="--r:${[-8, 6, -4, 9, -10, 4][i % 6]}deg;--k:${{ rubbish: "#0F6B63", fire: "#c0582b", animal: "#8a5a2b" }[r.type] || "#3b6ea5"}" href="#/track/${r.code}"><span class="gd-ink">${ph ? `<img src="${esc(ph)}" alt="">` : ic(tIcon(r.type))}</span><b>${esc(L(place(r.place)))}</b><small>${r.type === "animal" ? t("Animal helped", "حيوان تمت مساعدته") : t("Cleared", "تمت المعالجة")}${r.confirmed ? " ✓" : ""}</small><i>${fdateG(x.at)}</i></a>`; }).join("")}</div>
    <p class="note">${open ? t(`${open} of your reports are still open. They become stamps when cleared.`, `${open} من بلاغاتك لسا مفتوحة. تصير أختام لما تتم معالجتها.`) : ""} ${t("Test reports. Photos marked AI are AI pictures.", "بلاغات تجريبية. الصور المكتوب عليها AI صور بالذكاء الاصطناعي.")}</p></div>
  <div class="card"><h2>${ic("leaf")} ${t("Guardian levels", "مستويات الحارس")}</h2>
    <div class="gd-trail">${GUARD_LEVELS.map(g => { const ok = n >= g[0], now = nx && nx[0] === g[0]; return `<div class="gd-lv ${ok ? "ok" : ""} ${now ? "now" : ""}"><span class="gd-le">${g[1]}</span><b>${t(g[2], g[3])}</b><small>${t(g[4], g[5])}</small><em>${ok ? t("Done", "تم") : `${g[0]} ${t("places", "أماكن")}`}</em></div>`; }).join("")}</div></div>
  <p class="note center">${ic("lock")} ${t("Your card shows places only, never your name or mobile.", "بطاقتك تعرض الأماكن فقط، لا اسمك ولا رقمك.")}</p></div>`;
};
function fdateG(x) { try { return new Date(x).toLocaleDateString(S.lang === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }
VIEWS.me = function () {
  const u = me(); if (!u || S.session.role !== "visitor") return VIEWS.login();
  const mine = DB.reports.filter(r => r.reporter === u.username).slice().reverse();
  const cleared = mine.filter(r => r.status === "cleared").length, places = new Set(mine.map(r => r.place)).size;
  return `<a class="kpromo" href="#/guardian">${ic("shield")}<span><b>${t("My Guardian card", "بطاقة حارس الديرة")}</b><small>${guardStamps(u.username).length} ${t("places helped · see your level", "أماكن ساعدت فيها · شوف مستواك")}</small></span>${ic("arrow")}</a><div class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">${ic("user")} ${esc(u.name)}</h2><span class="note">@${esc(u.username)}</span>
      <a class="btn green sm" style="margin-inline-start:auto" href="#/report">${ic("camera")} ${t("New report", "بلاغ جديد")}</a></div>
    <div class="kpis" style="margin-top:12px"><div class="kpi"><b>${mine.length}</b>${t("reports sent", "بلاغات مرسلة")}</div><div class="kpi"><b>${cleared}</b>${t("cleared thanks to you", "تمت معالجتها بفضلك")}</div><div class="kpi"><b>${places}</b>${t("places helped", "أماكن ساعدت فيها")}</div></div>
    <label>${t("Mobile (optional, filled in on your reports)", "الجوال (اختياري، يُعبأ في بلاغاتك)")}</label>
    <div style="display:flex;gap:8px"><input id="meMobile" inputmode="tel" value="${esc(u.mobile || "")}" placeholder="05x xxx xxxx"><button class="btn" onclick="saveMobile()">${t("Save", "حفظ")}</button></div>
    <p class="note">${t("Today your account is saved in this browser. When the shared database is switched on, it will work on any phone you sign in from.", "حالياً يُحفظ حسابك في هذا المتصفح. عند تشغيل قاعدة البيانات المشتركة سيعمل على أي جوال تدخل منه.")}</p>
    <div class="row" style="margin-top:6px"><a class="btn ghost sm" href="#/privacy">${ic("lock")} ${t("Privacy", "الخصوصية")}</a><button class="btn ghost sm" style="color:#b23b2e" onclick="deleteMyData()">${ic("trash")} ${t("Delete my account and data", "حذف حسابي وبياناتي")}</button></div></div>
  <div class="card"><h2>${ic("receipt")} ${t("My reports", "بلاغاتي")}</h2>${mine.length ? mine.map(r => `<a style="display:block;text-decoration:none;color:inherit" href="#/track/${r.code}">${item(r)}</a>`).join("") : `<p>${t("No reports yet. Scan a Dirtna sign or press New report.", "لا توجد بلاغات بعد. امسح لوحة ديرتنا أو اضغط بلاغ جديد.")}</p>`}</div>`;
};
function deleteMyData() {
  const u = me(); if (!u) return;
  if (!confirm(t("Delete your account and your details? Your reports stay for the clean-up teams, but without your name or mobile. This cannot be undone.", "حذف حسابك وبياناتك؟ تبقى بلاغاتك لفرق التنظيف لكن بدون اسمك أو رقمك. لا يمكن التراجع."))) return;
  DB.reports.forEach(r => { if (r.reporter === u.username) { r.reporter = null; r.phone = ""; } });
  DB.users = DB.users.filter(x => x.username !== u.username); save();
  logout(); toast("🗑️", t("Your account and details were deleted.", "تم حذف حسابك وبياناتك."));
}
function saveMobile() { const u = me(); u.mobile = $("meMobile").value.trim().slice(0, 20); save(); toast("✔", t("Saved.", "تم الحفظ.")); }
/* ---------- admin: staff and visitor accounts ---------- */
function setRoles(un, v) { const u = DB.users.find(x => x.username === un); if (un === S.session.username && !v.includes("admin")) return toast("⚠️", t("You can't remove your own admin role.", "لا يمكنك إزالة دور المشرف عن نفسك.")) || render(); u.roles = v ? v.split("+") : []; save(); render(); }
function setTeam(un, v) { DB.users.find(x => x.username === un).team = v; save(); render(); }
function setStatus(un, st) {
  const u = DB.users.find(x => x.username === un);
  if (un === S.session.username) return toast("⚠️", t("You can't stop your own account.", "لا يمكنك إيقاف حسابك."));
  if (st === "active" && u.kind === "staff" && !u.roles.length) u.roles = [u.wants || "team"];
  u.status = st; save(); toast("✔", st === "active" ? t("Account is active.", "الحساب فعّال.") : t("Account stopped.", "تم إيقاف الحساب.")); render();
}
function accountsTable() {
  const staff = DB.users.filter(u => u.kind === "staff"), vis = DB.users.filter(u => u.kind === "visitor");
  const stName = s => ({ active: t("Active", "فعّال"), pending: t("Waiting for approval", "بانتظار الموافقة"), disabled: t("Stopped", "موقوف") }[s]);
  const roleSel = u => `<select style="width:auto" onchange="setRoles('${u.username}',this.value)">${[["", "-", "-"], ["team", "Team", "فريق"], ["admin", "Admin", "مشرف"], ["team+admin", "Team + Admin", "فريق + مشرف"], ["partner", "Partner (view only)", "شريك (عرض فقط)"]].map(([v, en, ar]) => `<option value="${v}" ${[...u.roles].sort().join("+") === v.split("+").sort().join("+") ? "selected" : ""}>${t(en, ar)}</option>`).join("")}</select>`;
  const teamSel = u => `<select style="width:auto" onchange="setTeam('${u.username}',this.value)">${Object.entries(DIRTNA.teams).map(([k, v]) => `<option value="${k}" ${u.team === k ? "selected" : ""}>${esc(L(v))}</option>`).join("")}</select>`;
  const act = u => u.status === "pending" ? `<button class="btn sm green" onclick="setStatus('${u.username}','active')">${ic("check")} ${t("Approve", "موافقة")}</button> <button class="btn sm ghost" onclick="setStatus('${u.username}','disabled')">${t("Refuse", "رفض")}</button>`
    : u.status === "active" ? `<button class="btn sm ghost" onclick="setStatus('${u.username}','disabled')">${t("Stop", "إيقاف")}</button>` : `<button class="btn sm" onclick="setStatus('${u.username}','active')">${t("Turn on", "تفعيل")}</button>`;
  const pend = staff.filter(u => u.status === "pending").length;
  return `<div class="card"><h2>${ic("team")} ${t("Staff accounts", "حسابات الموظفين")} ${pend ? `<span class="tag-urgent">${pend} ${t("waiting", "بانتظار")}</span>` : ""}</h2>
  <p class="note">${t("There can be many admins and many team members. New staff wait here until an admin approves them.", "يمكن وجود عدة مشرفين وعدة أعضاء فريق. الموظف الجديد ينتظر هنا حتى يوافق المشرف.")}</p><div class="scroll"><table class="t">
  <tr><th>${t("Name", "الاسم")}</th><th>${t("Username", "اسم المستخدم")}</th><th>${t("Role", "الدور")}</th><th>${t("Team", "الفريق")}</th><th>${t("Status", "الحالة")}</th><th></th></tr>
  ${staff.map(u => `<tr><td>${esc(u.name)}${u.org ? `<br><small class="note">${esc(u.org)}</small>` : ""}${u.status === "pending" && u.wants ? `<br><small class="note">${t("asked to join as", "طلب الانضمام كـ")} ${t(ROLES[u.wants].en, ROLES[u.wants].ar)}</small>` : ""}</td><td>${esc(u.username)}</td><td>${roleSel(u)}</td><td>${teamSel(u)}</td><td>${stName(u.status)}</td><td>${act(u)}</td></tr>`).join("")}</table></div></div>
  <div class="card"><h2>${ic("user")} ${t("Registered visitors", "الزوار المسجلون")}</h2><p class="note">${t("Optional accounts for people who visit often. Visitors without an account can still report.", "حسابات اختيارية لمن يزور كثيراً. الزائر بدون حساب يستطيع التبليغ أيضاً.")}</p><div class="scroll"><table class="t">
  <tr><th>${t("Name", "الاسم")}</th><th>${t("Username", "اسم المستخدم")}</th><th>${t("Reports", "البلاغات")}</th><th>${t("Cleared", "تمت معالجتها")}</th><th>${t("Joined", "انضم")}</th><th>${t("Status", "الحالة")}</th><th></th></tr>
  ${vis.map(u => { const rs = DB.reports.filter(r => r.reporter === u.username); return `<tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${rs.length}</td><td>${rs.filter(r => r.status === "cleared").length}</td><td>${when(u.createdAt)}</td><td>${stName(u.status)}</td><td>${act(u)}</td></tr>`; }).join("") || `<tr><td colspan="7" class="note">-</td></tr>`}</table></div>
  <p class="note">${t("Passwords are scrambled (SHA-256), never saved as plain text.", "كلمات المرور مشفّرة (SHA-256) ولا تُحفظ كنص عادي.")}</p></div>`;
}
function item(r, actions, admin) {
  const tp = type(r.type), p = place(r.place);
  return `<div class="item"><div class="row"><b style="font-size:17px" class="tline"><span style="color:${tp.color}">${ic(tIcon(r.type))}</span> ${esc(L(tp))}</b> · ${esc(L(p))}${exTag(r)} ${r.urgent ? `<span class="tag-urgent">${t("URGENT", "عاجل")}</span>` : ""}${r.reopened && r.status !== "cleared" ? `<span class="tag-urgent" style="background:#8e44ad">${t("REOPENED BY VISITOR", "أعاده زائر")}</span>` : ""}${r.confirmed ? `<span class="tag-ok">✓ ${t("confirmed clean", "تأكد نظيف")}</span>` : ""}<span style="margin-inline-start:auto">${badge(r.status)}</span></div>
    <div class="meta">${esc(r.code)} · ${when(r.createdAt)}${admin ? " · " + t("team", "الفريق") + ": " + esc(L(DIRTNA.teams[r.team])) : ""}${r.phone && admin ? " · 📞 " + esc(r.phone) : ""}${r.reporter && admin ? " · 👤 " + esc((DB.users.find(u => u.username === r.reporter) || {}).name || r.reporter) : ""}</div>
    ${r.note ? `<div>${esc(r.note)}</div>` : ""}
    <div class="gallery">${gallery(r)}</div>${actions || ""}</div>`;
}
function qrSVG(text) {
  try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
  catch (e) { return `<p class="note">QR</p>`; }
}

/* ---------- actions ---------- */
/* photos are made smaller on the phone; videos are kept as they are, up to 2 short ones */
async function pickMedia(inp) {
  const files = [...(inp.files || [])]; inp.value = "";
  for (const f of files) {
    if (f.type.startsWith("image/")) {
      if (F.photos.length >= 4) { toast(t("Photos", "الصور"), t("Up to 4 photos.", "حتى ٤ صور.")); break; }
      try { F.photos.push(await compress(f, 900)); } catch (e) { toast(t("Photo", "صورة"), t("Could not read this photo.", "تعذر قراءة الصورة.")); }
    } else if (f.type.startsWith("video/")) {
      if (F.videos.length >= 2) { toast(t("Videos", "الفيديو"), t("Up to 2 videos.", "حتى فيديوهين.")); continue; }
      if (f.size > 40 * 1024 * 1024) { toast(t("Video", "فيديو"), t("This video is too big. Keep it under 30 seconds.", "الفيديو كبير جداً. خلّه أقل من ٣٠ ثانية.")); continue; }
      const url = URL.createObjectURL(f), dur = await new Promise(res => { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(0); v.src = url; });
      if (dur > 31) { URL.revokeObjectURL(url); toast(t("Video", "فيديو"), t("Keep videos to 30 seconds or less.", "خلّ الفيديو ٣٠ ثانية أو أقل.")); continue; }
      F.videos.push({ blob: f, url });
    }
  }
  const m = $("mprev"); if (m) m.innerHTML = mediaThumbs();
}
function mediaThumbs() {
  return F.photos.map((p, i) => `<div class="mth"><img src="${p}" alt=""><button type="button" onclick="F.photos.splice(${i},1);$('mprev').innerHTML=mediaThumbs()" aria-label="${t("Remove", "حذف")}">${ic("close")}</button></div>`).join("")
    + F.videos.map((v, i) => `<div class="mth"><video src="${v.url}" muted playsinline></video><span class="vtag">${ic("video")}</span><button type="button" onclick="F.videos.splice(${i},1);$('mprev').innerHTML=mediaThumbs()" aria-label="${t("Remove", "حذف")}">${ic("close")}</button></div>`).join("");
}
function gallery(r) {
  const ph = r.photos && r.photos.length ? r.photos : (r.photo ? [r.photo] : []);
  let h = ph.map((p, i) => `<img class="ph" src="${p}" alt="${t("Photo", "صورة")} ${i + 1}">`).join("");
  for (let i = 0; i < (r.videos || 0); i++) h += `<video class="ph" data-vid="${r.code}-v${i}" controls playsinline preload="metadata"></video>`;
  if (r.afterPhoto) h += `<figure class="after"><img class="ph" src="${r.afterPhoto}" alt="${t("After", "بعد")}"><figcaption>${t("After", "بعد المعالجة")}</figcaption></figure>`;
  return h;
}
function hydrateVideos() {
  document.querySelectorAll("video[data-vid]:not([src])").forEach(async v => { const b = await IDB.get(v.dataset.vid);
    if (b) v.src = URL.createObjectURL(b); else { const n = document.createElement("p"); n.className = "note"; n.textContent = t("A video is saved on the phone that sent this report.", "يوجد فيديو محفوظ على الجهاز الذي أرسل البلاغ."); v.replaceWith(n); } });
}
async function sendReport() {
  F.note = ($("note") || {}).value || ""; F.phone = ($("phone") || {}).value || "";
  if (!F.place) return toast(t("Where?", "أين؟"), t("Choose the place first.", "اختر المكان أولاً."));
  if (!F.type) return toast(t("What?", "ماذا؟"), t("Choose what you saw.", "اختر ما رأيت."));
  F.what = (($("otherTxt") || {}).value || "").trim();
  if (F.type === "other" && !F.what) { $("otherTxt").focus(); return toast(t("What?", "ماذا؟"), t("Write what you saw in a few words.", "اكتب اللي شفته بكلمتين.")); }
  const r = newReport(Object.assign({}, F, { reporter: isVisitor() ? me().username : null }));
  for (let i = 0; i < F.videos.length; i++) { try { await IDB.put(r.code + "-v" + i, F.videos[i].blob); r.videos++; } catch (e) {} }
  save();
  S.justSent = r.code; F.newMode = false;
  F.videos.forEach(v => URL.revokeObjectURL(v.url));
  Object.assign(F, { place: "", type: "", note: "", photos: [], videos: [], phone: "", what: "", picking: false });
  location.hash = "#/sent/" + r.code;
}
/* report form helpers: keep what was typed when the page redraws */
function keepRep() { F.note = ($("note") || {}).value ?? F.note; F.phone = ($("phone") || {}).value ?? F.phone; const w = $("otherTxt"); if (w) F.what = w.value; const y = scrollY; render(); scrollTo(0, y); }
function changePlace() { F.last = F.place; F.place = ""; F.picking = true; keepRep(); const s = $("placeSel"); if (s) s.focus(); }
function pickType(k) { F.type = k; document.querySelectorAll(".type").forEach(b => b.classList.toggle("on", b.getAttribute("onclick") === `pickType('${k}')`)); const o = $("otherBox"); if (o) { o.hidden = k !== "other"; if (k === "other") setTimeout(() => $("otherTxt").focus(), 30); } }
/* "Report now" and "Snap": on phones and iPads the camera opens straight away */
function snapNow() {
  closeModal();
  if (location.hash.split("?")[0] !== "#/report") { S.skip = true; location.hash = "#/report"; render(); }
  if (DEV !== "desktop") { const i = $("camIn"); if (i) i.click(); }
}
function find(code) { return DB.reports.find(r => r.code === code); }
function adminCheck(code) { const r = find(code); r.team = $("tm-" + code).value; r.status = "checked"; r.history.push({ status: "checked", at: new Date().toISOString(), by: "Admin", note: t("Sent to ", "أُرسل إلى ") + L(DIRTNA.teams[r.team]) }); save(); toast("✔", t(`${code} sent to the team`, `${code} أُرسل للفريق`)); render(); }
/* v15: official public channels to tell after the admin checks a report. They are public government channels, not Dirtna partners. */
/* v15: after the admin marks a report valid, a checklist of public bodies that suit it, each with its own real channel.
   Public government channels, not Dirtna partners. Test reports must not be sent to the real channels. */
const CH = {
  tamm: ["TAMM app", "تطبيق تم", "https://www.tamm.abudhabi/", "📱"],
  dmtwa: ["WhatsApp 02 678 8888", "واتساب 02 678 8888", "https://wa.me/97126788888", "💬"],
  c800555: ["800 555", "800 555", "tel:800555", "📞"],
  c993: ["993 (DMT emergency)", "993 (طوارئ الدائرة)", "tel:993", "🚨"],
  c996: ["996 (Maritime)", "996 (الحوادث البحرية)", "tel:996", "⚓"],
  c997: ["997", "997", "tel:997", "🚒"],
  tadweer800: ["800 500", "800 500", "tel:800500", "📞"],
  tadweerweb: ["tadweer.ae", "tadweer.ae", "https://www.tadweer.ae/", "🌐"],
  eadweb: ["ead.gov.ae", "ead.gov.ae", "https://www.ead.gov.ae/", "🌐"],
  sahim: ["SAHIM app", "تطبيق ساهم", "https://apps.apple.com/app/id1671421489", "📱"]
};
const OFFICIAL_BODIES = {
  muni: { en: "Al Dhafra Region Municipality", ar: "بلدية منطقة الظفرة", why: ["Rubbish and fire pits in public places", "النفايات ومواقد النار في الأماكن العامة"], icon: "store", c: "#0F6B63", ch: ["tamm", "dmtwa", "c800555"] },
  tadweer: { en: "Tadweer Group", ar: "مجموعة تدوير", why: ["Big or dumped waste, help for clean-ups", "النفايات الكبيرة أو المرمية، ودعم حملات التنظيف"], icon: "trash", c: "#2E8B57", ch: ["tadweer800", "tadweerweb"] },
  ead: { en: "Environment Agency Abu Dhabi", ar: "هيئة البيئة - أبوظبي", why: ["Animals in danger, oil, anything strange in the sea", "الحيوانات في خطر، النفط، أي شي غريب في البحر"], icon: "paw", c: "#3b6ea5", ch: ["c800555", "eadweb"] },
  maritime: { en: "DMT Maritime Accidents Center", ar: "مركز الحوادث البحرية", why: ["Abandoned boats or things harming the beach from the sea", "قوارب مهجورة أو أشياء من البحر تضر الشاطئ"], icon: "beach", c: "#1d6f99", ch: ["c996"] },
  civil: { en: "Civil Defence", ar: "الدفاع المدني", why: ["Only if the fire is spreading", "فقط إذا كانت النار تنتشر"], icon: "fire", c: "#c0392b", ch: ["c997"] },
  sahimdata: { en: "SAHIM (EAD citizen science)", ar: "ساهم (علم المواطن - الهيئة)", why: ["Optional: add beach waste to EAD's marine waste research", "اختياري: أضف نفايات الشاطئ لبحث الهيئة عن النفايات البحرية"], icon: "leaf", c: "#6b8e23", ch: ["sahim"] }
};
const OFFICIAL = { rubbish: ["muni", "tadweer", "sahimdata"], fire: ["civil", "muni"], animal: ["ead"], other: ["ead", "maritime", "muni"] };
const OFFICIAL_PICK = { rubbish: ["muni"], fire: ["muni"], animal: ["ead"], other: ["ead"] };
function isTestReport(r) { return !r.real; }
function officialBox(r) {
  if (!r || r.status === "received" || ["rejected", "cleared"].includes(r.status)) return "";
  const ids = OFFICIAL[r.type] || OFFICIAL.other, told = r.told || {}, pick = ((S.ocPick || {})[r.code] || OFFICIAL_PICK[r.type] || []).filter(i => !told[i]);
  const n = ids.filter(i => told[i]).length;
  return `<section class="oc2">
    <div class="oc2-h"><span class="oc2-badge">${ic("check")} ${t("Valid", "صحيح")}</span><div><b>${t("Who should also know about this report?", "منو لازم يعرف بعد عن هذا البلاغ؟")}</b><small>${t("Tick, then open each one's own channel. The message is copied for you.", "اختر، ثم افتح قناة كل جهة. الرسالة تنسخ لك.")}</small></div><span class="oc2-n">${n}/${ids.length} ${t("told", "تم تبليغها")}</span></div>
    ${isTestReport(r) ? `<p class="oc2-test">${ic("info")} ${t("Test report: the links open the real channels, so don't send test reports to them.", "بلاغ تجريبي: الروابط تفتح القنوات الحقيقية، فلا ترسل لها بلاغات تجريبية.")}</p>` : ""}
    <div class="oc2-list">${ids.map(id => { const o = OFFICIAL_BODIES[id], on = pick.includes(id), d = told[id]; return `<div class="oc2-row${on ? " on" : ""}${d ? " done" : ""}" style="--c:${o.c}">
      <label class="oc2-chk"><input type="checkbox" ${on ? "checked" : ""} ${d ? "disabled" : ""} onchange="ocPick('${r.code}','${id}',this.checked)"><span></span></label>
      <span class="oc2-ic">${ic(o.icon)}</span><div class="oc2-t"><b>${t(o.en, o.ar)}</b><small>${t(o.why[0], o.why[1])}</small>${d ? `<em>${ic("check")} ${t("Told", "تم التبليغ")} · ${fdateG(d)}</em>` : ""}</div>
      <div class="oc2-ch">${o.ch.map(k => { const c = CH[k], href = k === "dmtwa" ? c[2] + "?text=" + encodeURIComponent(officialText(r)) : c[2]; return `<a class="oc2-chip${on ? "" : " off"}" href="${href}" ${/^https/.test(href) ? 'target="_blank" rel="noopener"' : ""} onclick="copyOfficial('${r.code}',true)"><span>${c[3]}</span>${t(c[0], c[1])}</a>`; }).join("")}</div></div>`; }).join("")}</div>
    <div class="oc2-f"><button class="btn sm ghost" onclick="copyOfficial('${r.code}')">${ic("copy")} ${t("Copy the message", "انسخ الرسالة")}</button><button class="btn sm" ${pick.length ? "" : "disabled"} onclick="markPicked('${r.code}')">${ic("check")} ${t(`Mark ${pick.length} as told`, `سجّل ${pick.length} كجهات تم تبليغها`)}</button></div>
  </section>`;
}
function ocPick(code, id, on) { S.ocPick = S.ocPick || {}; const r = find(code), cur = S.ocPick[code] || (OFFICIAL_PICK[r.type] || []).filter(i => !(r.told || {})[i]); S.ocPick[code] = on ? [...new Set(cur.concat(id))] : cur.filter(x => x !== id); render(); }
function markPicked(code) { const r = find(code), pick = ((S.ocPick || {})[code] || (OFFICIAL_PICK[r.type] || [])).filter(i => !(r.told || {})[i]); pick.forEach(id => markTold(code, id, true)); S.ocPick[code] = []; save(); toast("✔", t(`${pick.length} marked as told.`, `تم تسجيل ${pick.length}.`)); render(); }
function officialText(r) {
  const p = place(r.place) || {}, ty = DIRTNA.types[r.type] || {}, url = location.origin + location.pathname.replace(/[^/]*$/, "") + "#/track/" + r.code;
  return `${t("Report", "بلاغ")} ${r.code}: ${L(ty) || r.type}\n${t("Place", "المكان")}: ${L(p)}${p.lat ? ` (${p.lat}, ${p.lng}) https://maps.google.com/?q=${p.lat},${p.lng}` : ""}${r.note ? `\n${t("Note", "ملاحظة")}: ${r.note}` : ""}\n${t("Photo and status", "الصورة والحالة")}: ${url}\n${t("Sent from Dirtna", "مرسل من ديرتنا")}`;
}
function copyOfficial(code, quiet) {
  const txt = officialText(find(code));
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => quiet ? toast("✔", t("Message copied: paste it in the app or chat.", "تم نسخ الرسالة: الصقها في التطبيق أو المحادثة.")) : toast("✔", t("Message copied.", "تم نسخ الرسالة.")), () => { if (!quiet) prompt(t("Copy this message", "انسخ الرسالة"), txt); });
}
function markTold(code, who, silent) {
  const r = find(code), o = OFFICIAL_BODIES[who] || {}; r.told = r.told || {}; r.told[who] = new Date().toISOString();
  r.history.push({ status: r.status, at: r.told[who], by: "Admin", note: t("Official channel told: ", "تم تبليغ جهة رسمية: ") + t(o.en || who, o.ar || who) });
  if (!silent) { save(); toast("✔", t(`${o.en} marked as told.`, `تم تسجيل تبليغ ${o.ar}.`)); render(); }
}
function adminReject(code) { const r = find(code); r.status = "rejected"; r.history.push({ status: "rejected", at: new Date().toISOString(), by: "Admin", note: t("Could not be confirmed", "لم يتم التأكد من البلاغ") }); save(); render(); }
function teamAct(code, st) { const r = find(code); r.status = st; r.history.push({ status: st, at: new Date().toISOString(), by: L(DIRTNA.teams[S.team], "en"), note: "" }); save(); toast("🚗", t("Visitor can see you are on the way", "الزائر يرى أنكم في الطريق")); render(); }
let afterPhoto = null;
function clearModal(code) { afterPhoto = null;
  modal(`<h2>${ic("check")} ${t("Mark as cleared", "تأكيد المعالجة")}</h2><label>${t("What did the team do?", "ماذا فعل الفريق؟")}</label><textarea id="cnote">${t("Area cleaned and checked.", "تم تنظيف المكان والتأكد منه.")}</textarea>
  <label>${ic("camera")} ${t("After photo (optional)", "صورة بعد المعالجة (اختياري)")}</label><input type="file" accept="image/*" capture="environment" onchange="compress(this.files[0]).then(p=>afterPhoto=p)">
  <button class="btn w green" style="margin-top:12px" onclick="doClear('${code}')">${t("Confirm", "تأكيد")}</button>`); }
function doClear(code) { const r = find(code); r.status = "cleared"; r.afterPhoto = afterPhoto; r.history.push({ status: "cleared", at: new Date().toISOString(), by: L(DIRTNA.teams[S.team], "en"), note: $("cnote").value }); save(); closeModal(); toast("✅", t(`${code} cleared. The visitor will see it.`, `${code} تمت معالجته. سيظهر ذلك للزائر.`)); render(); }

if (!DB) seed();
if (!DB.users) { seedUsers(); save(); }
upgradeUsers();
/* older saved data: the first reports were made-up examples, mark them so they show an "Example" badge */
(() => { let ch = false; const n = DIRTNA.demoReports.length; DB.reports.forEach(r => { const k = +r.code.slice(3); if (r.demo === undefined && !r.reporter && k <= 1000 + n) { r.demo = true; ch = true; } if (!r.photos) { r.photos = r.photo ? [r.photo] : []; r.videos = r.videos || 0; ch = true; } }); if (ch) save(); })();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- How it works page (Version 10) ---------- */
/* v16: switching role keeps the page where it is */
function hwPick(i) { const y = window.scrollY; S.howRole = i; render(); requestAnimationFrame(() => window.scrollTo(0, y)); }
function howPage(H) {
  const R = H.roles, k = Math.min(S.howRole || 0, R.length - 1), r = R[k], arrowSide = S.lang === "ar" ? "←" : "→";
  return `<section class="hw-hero" style="--c:${H.color};--c2:${H.color2}">
    <div class="hw-hero-t"><span class="hw-kick">${ic("info")} ${t("How it works", "كيف يعمل")}</span><h1>${t(H.title[0], H.title[1])}</h1><p>${t(H.sub[0], H.sub[1])}</p>
      <div class="hw-chips">${H.chips.map(c => `<span>${c[0]} ${t(c[1], c[2])}</span>`).join("")}</div></div>
    <img src="${H.logo}" alt=""><span class="hw-blob b1"></span><span class="hw-blob b2"></span></section>
  <h2 class="hw-h2"><span>1</span>${t("The journey", "الرحلة")}</h2>
  <div class="hw-path" style="--c:${H.color}">${H.big.map((s, i) => `<div class="hw-stop" style="--d:${i * 120}ms"><div class="hw-bub"><span class="hw-emo">${s[0]}</span><i>${i + 1}</i></div><b>${t(s[1], s[2])}</b><p>${t(s[3], s[4])}</p></div>`).join("")}</div>
  <h2 class="hw-h2"><span>2</span>${t("Try it now: start with any of them", "جرّبه الحين: ابدأ بأي واحدة")}</h2>
  <div class="hw-try">${H.tryit.map((s, i) => `<button class="hw-tile" style="--t:${s[6]}" onclick="${s[5]}"><span class="hw-tic">${ic(s[0])}</span><b>${t(s[1], s[2])}</b><small>${t(s[3], s[4])}</small><span class="hw-go">${t("Open", "افتح")} ${arrowSide}</span></button>`).join("")}</div>
  <h2 class="hw-h2"><span>3</span>${t("Who are you? Pick one", "منو أنت؟ اختر واحد")}</h2>
  <div class="hw-tabs" role="tablist">${R.map((x, i) => `<button role="tab" aria-selected="${i === k}" class="${i === k ? "on" : ""}" style="--c:${x.color}" onclick="hwPick(${i})"><span>${x.emo}</span>${t(x.en, x.ar)}</button>`).join("")}</div>
  <article class="hw-role" style="--c:${r.color}"><div class="hw-rl"><div class="hw-rh"><span class="hw-remo">${r.emo}</span><div><b>${t(r.en, r.ar)}</b><small>${t(r.whoEn, r.whoAr)}</small></div></div>
    <ol class="hw-tl">${r.steps.map((s, i) => `<li><span class="hw-dot">${i + 1}</span><div><b>${t(s[0], s[1])}</b><p>${t(s[2], s[3])}</p></div></li>`).join("")}</ol></div>
    <div class="hw-card"><div class="hw-phone"><span class="hw-notch"></span><div class="hw-screen"><span class="hw-pemo">${r.emo}</span><b>${t(r.en, r.ar)}</b>
      ${r.login ? `<p>${t("Try this account", "جرّب هذا الحساب")}</p><code>${r.login}</code><a class="btn sm" href="#/login">${ic("login")} ${t("Sign in", "الدخول")}</a>` : `<p>${t("No account needed. Just open the app and start.", "بدون حساب. افتح التطبيق وابدأ.")}</p><a class="btn sm" href="${H.startHref}">${ic("arrow")} ${t("Start", "ابدأ")}</a>`}</div></div></div></article>
  <div class="hw-foot">${H.foot.map(f => `<div><span>${f[0]}</span><b>${t(f[1], f[2])}</b><p>${t(f[3], f[4])}</p></div>`).join("")}</div>`;
}

VIEWS.how = function () { return howPage({ color: "#0F5E5A", color2: "#2E8B57", logo: "assets/logo-loader.webp", startHref: "#/report",
  chips: [["📱", "No app to download", "بدون تحميل تطبيق"], ["⏱️", "Report in under a minute", "بلّغ في أقل من دقيقة"], ["🆓", "Free, no account needed", "مجاني وبدون حساب"]],
  tryit: [["scan", "Scan", "امسح", "The QR sign at the place.", "لوحة QR في المكان.", "howScan()", "#0F6B63"], ["camera", "Snap", "صوّر", "See what you can report, then snap it.", "شوف وش تقدر تبلّغ عنه، ثم صوّره.", "howSnap()", "#2E8B57"], ["team", "Team acts", "الفريق يتحرك", "Which team, and how busy they are now.", "أي فريق، وكم عندهم الآن.", "howTeam()", "#B07A12"], ["check", "Follow", "تابع", "See each step and the after photo.", "شوف كل خطوة وصورة بعد التنظيف.", "howFollow()", "#3b6ea5"]],
  title: ["How Dirtna works", "كيف تعمل ديرتنا"], sub: ["See it, scan it, report it. Khalleeha Nadheefa.", "شفته؟ امسح وبلّغ. خلّها نظيفة."],
  big: [["🏖️", "See a problem", "شفت مشكلة", "Rubbish, a fire left burning or an injured animal.", "قمامة، نار مخلّاة أو حيوان مصاب."], ["📷", "Scan or snap", "امسح أو صوّر", "One camera reads the sign and takes photos.", "كاميرا وحدة تقرأ اللوحة وتصوّر."], ["📝", "Report in a minute", "بلّغ في دقيقة", "Photo or video, no app, no account.", "صورة أو فيديو، بدون تطبيق أو حساب."], ["✅", "See it cleared", "شوفه انحل", "Track with DR- and see the after photo.", "تابع برقم DR- وشوف صورة بعد."]],
  roles: [
   { emo: "🙋", color: "#2e7d32", en: "Visitor", ar: "الزائر", whoEn: "Anyone, no account needed", whoAr: "أي أحد، بدون حساب", steps: [["Scan the sign", "امسح اللوحة", "The place is already filled in.", "المكان مكتوب تلقائياً."], ["Choose what you saw", "اختر شو شفت", "Rubbish, fire, animal or other.", "قمامة، نار، حيوان أو غيره."], ["Add a photo", "أضف صورة", "No faces or car plates.", "بدون وجوه أو أرقام سيارات."], ["Keep and track", "احفظ وتابع", "Send the DR- number to your WhatsApp or email.", "أرسل رقم DR- لواتسابك أو إيميلك."]] },
   { emo: "🧹", color: "#0F5E5A", en: "Field team", ar: "الفريق الميداني", whoEn: "Municipality crew or wildlife rescuers", whoAr: "فريق البلدية أو منقذو الحياة البرية", login: "team / Team@2026", steps: [["Get a task", "استلم المهمة", "It shows in My tasks.", "تظهر في مهامي."], ["On the way", "في الطريق", "The visitor sees it moving.", "الزائر يشوف التقدم."], ["Clear it", "نظّف", "Add an after photo.", "أضف صورة بعد."], ["Done", "تم", "The report closes.", "يُغلق البلاغ."]] },
   { emo: "🛰️", color: "#5b6b8a", en: "Admin and partner", ar: "المشرف والشريك", whoEn: "Assigns reports and sees the numbers", whoAr: "يوزّع البلاغات ويشوف الأرقام", login: "admin / Admin@2026", steps: [["See new reports", "شوف البلاغات الجديدة", "On the map and the list.", "على الخريطة والقائمة."], ["Assign", "وزّع", "To the right team.", "للفريق المناسب."], ["Follow", "تابع", "Time to clear, busy places.", "وقت الحل والأماكن المزدحمة."], ["Report", "التقارير", "The partner sees the results.", "الشريك يشوف النتائج."]] }],
  foot: [["🆓", "Free", "مجاني", "Visitors never pay or sign up.", "الزائر لا يدفع ولا يسجّل."], ["🔒", "Private", "خصوصية", "No faces or plates in photos.", "بدون وجوه أو أرقام في الصور."], ["🧪", "Test data", "بيانات تجريبية", "Places and reports are test data.", "الأماكن والبلاغات بيانات تجريبية."]] }); };

/* a small Excel (.xlsx) writer: no library, so the file works offline too */
function crc32(u) { let c, r = -1; for (let n = 0; n < u.length; n++) { c = (r ^ u[n]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; r = (r >>> 8) ^ c; } return (r ^ -1) >>> 0; }
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  const h = (n, b) => { const a = new Uint8Array(b); let v = n; for (let i = 0; i < b; i++) { a[i] = v & 255; v = Math.floor(v / 256); } return a; };
  files.forEach(f => { const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const loc = [h(0x04034b50, 4), h(20, 2), h(0x0800, 2), h(0, 2), h(0, 2), h(33, 2), h(crc, 4), h(data.length, 4), h(data.length, 4), h(name.length, 2), h(0, 2), name, data];
    cd.push([h(0x02014b50, 4), h(20, 2), h(20, 2), h(0x0800, 2), h(0, 2), h(0, 2), h(33, 2), h(crc, 4), h(data.length, 4), h(data.length, 4), h(name.length, 2), h(0, 2), h(0, 2), h(0, 2), h(0, 2), h(0, 4), h(off, 4), name]);
    loc.forEach(x => { parts.push(x); off += x.length; }); });
  let cdLen = 0; cd.forEach(r => r.forEach(x => { parts.push(x); cdLen += x.length; }));
  parts.push(h(0x06054b50, 4), h(0, 2), h(0, 2), h(files.length, 2), h(files.length, 2), h(cdLen, 4), h(off, 4), h(0, 2));
  return new Blob(parts, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function xlsx(sheets, brand) {
  const X = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const col = n => { let s = ""; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const B = brand.replace("#", "").toUpperCase(), tint = (() => { const n = parseInt(B, 16), mix = (v) => Math.round(v + (255 - v) * .86); return [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase(); })();
  const font = (b, sz, colr, it) => `<font>${b ? "<b/>" : ""}${it ? "<i/>" : ""}<sz val="${sz}"/>${colr ? `<color rgb="FF${colr}"/>` : ""}<name val="Times New Roman"/></font>`;
  const bd = '<border><left style="thin"><color rgb="FFD9D9D9"/></left><right style="thin"><color rgb="FFD9D9D9"/></right><top style="thin"><color rgb="FFD9D9D9"/></top><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border>';
  const xf = (f, fi, b, nf, al) => `<xf numFmtId="${nf || 0}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1"${nf ? ' applyNumberFormat="1"' : ""}${al ? ` applyAlignment="1"><alignment ${al}/></xf>` : "/>"}`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
<fonts count="5">${font(0, 11)}${font(1, 18, "FFFFFF")}${font(1, 11, "FFFFFF")}${font(1, 11)}${font(0, 10, "666666", 1)}</fonts>
<fills count="10"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${B}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${tint}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFBEFD9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFADBD8"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEBDEF0"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E8E8"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5B7B1"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF3CD"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${bd}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="16">${xf(0, 0, 0)}${xf(1, 2, 0, 0, 'vertical="center"')}${xf(2, 2, 1, 0, 'vertical="center" wrapText="1"')}${xf(0, 0, 1, 0, 'vertical="top" wrapText="1"')}${xf(0, 0, 1, 164)}${xf(3, 3, 1)}${xf(3, 3, 1, 164)}${xf(4, 0, 0)}${xf(0, 0, 1, 1)}${xf(0, 0, 1, 9)}${xf(3, 4, 1)}${xf(3, 5, 1)}${xf(3, 6, 1)}${xf(3, 7, 1)}${xf(3, 8, 1)}${xf(3, 9, 1)}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const sheetXml = sh => { const merges = []; let rows = "";
    sh.rows.forEach((r, ri) => { if (r.merge) merges.push(`A${ri + 1}:${col(sh.cols.length - 1)}${ri + 1}`);
      rows += `<row r="${ri + 1}"${r.h ? ` ht="${r.h}" customHeight="1"` : ""}>` + r.c.map((v, ci) => { const ref = col(ci) + (ri + 1), s = (r.s && r.s[ci] != null ? r.s[ci] : r.st) || 0;
        if (v && typeof v === "object" && v.f) return `<c r="${ref}" s="${s}"><f>${X(v.f)}</f></c>`;
        return typeof v === "number" ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`; }).join("") + "</row>"; });
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${S.lang === "ar" ? ' rightToLeft="1"' : ""}/></sheetViews><cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}</worksheet>`; };
  const ns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files = [{ name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${ns}"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name.replace(/[\[\]:*?\/\\]/g, " ").slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${ns}/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", data: styles }].concat(sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) })));
  return zipStore(files);
}

/* v15: Data reports. Dirtna turns all cases into a short Excel report or a full report with analysis, which partners can buy.
   No visitor names or mobiles are ever in a report: only codes, places, types, dates and status. */
function drFilter() {
  const f = S.dr || (S.dr = { place: "", period: "year" }), now = Date.now(), days = { month: 30, quarter: 91, year: 366, all: 1e6 }[f.period] || 366;
  return DB.reports.filter(r => r.status !== "rejected" && (!f.place || r.place === f.place) && now - new Date(r.createdAt) < days * 864e5);
}
function drStats(R) {
  const clearedAt = r => { const h = (r.history || []).filter(x => x.status === "cleared").pop(); return h ? new Date(h.at) : null; };
  const hrs = R.map(r => { const c = clearedAt(r); return c ? (c - new Date(r.createdAt)) / 36e5 : null; }).filter(x => x != null && x >= 0);
  const by = (k) => { const m = {}; R.forEach(r => { const key = k(r); m[key] = (m[key] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const cleared = R.filter(r => r.status === "cleared");
  return { R, n: R.length, cleared: cleared.length, open: R.length - cleared.length, urgent: R.filter(r => r.urgent).length, animals: R.filter(r => r.type === "animal").length,
    reopened: R.filter(r => r.reopened).length, confirmed: R.filter(r => r.confirmed).length, avgH: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : 0, maxH: hrs.length ? Math.max(...hrs) : 0,
    byPlace: by(r => r.place), byType: by(r => r.type), byMonth: by(r => String(r.createdAt).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0])), clearedAt };
}
function drInsights(st) {
  const out = [], pl = st.byPlace[0], ty = st.byType[0];
  if (pl) out.push(t(`${L(place(pl[0]))} has the most reports (${pl[1]} of ${st.n}). Put the next sign or bin there first.`, `${L(place(pl[0]))} فيه أكثر البلاغات (${pl[1]} من ${st.n}). ضع اللوحة أو الحاوية القادمة هناك أولاً.`));
  if (ty) out.push(t(`Most reports are ${L(DIRTNA.types[ty[0]] || {}) || ty[0]} (${Math.round(ty[1] / st.n * 100)}%).`, `أكثر البلاغات ${L(DIRTNA.types[ty[0]] || {}) || ty[0]} (${Math.round(ty[1] / st.n * 100)}%).`));
  if (st.avgH) out.push(t(`On average a place is cleared in ${Math.round(st.avgH)} hours; the slowest took ${Math.round(st.maxH)} hours.`, `في المتوسط يُعالج المكان خلال ${Math.round(st.avgH)} ساعة؛ وأبطأ بلاغ أخذ ${Math.round(st.maxH)} ساعة.`));
  if (st.reopened) out.push(t(`${st.reopened} reports were reopened by visitors: check these places again after cleaning.`, `${st.reopened} بلاغات أعاد الزوار فتحها: افحص هذه الأماكن مرة ثانية بعد التنظيف.`));
  if (st.animals) out.push(t(`${st.animals} animals were reported and sent to wildlife rescue as urgent.`, `تم التبليغ عن ${st.animals} حيوانات وأُرسلت لإنقاذ الحياة البرية كحالات عاجلة.`));
  out.push(t(`${st.confirmed} of ${st.cleared} cleared places were confirmed clean by visitors.`, `${st.confirmed} من ${st.cleared} أماكن تمت معالجتها أكّد الزوار نظافتها.`));
  return out;
}
VIEWS.data = function () {
  const se = S.session; if (!se || !["admin", "partner"].includes(se.role)) return VIEWS.login();
  const f = S.dr || (S.dr = { place: "", period: "year" }), st = drStats(drFilter()), pr = DB.prices || (DB.prices = { short: 0, full: 0 }), isAdmin = se.role === "admin";
  const maxP = Math.max(1, ...st.byPlace.map(x => x[1])), price = v => v ? `AED ${Number(v).toLocaleString("en")}` : (isAdmin ? t("Price: set it below", "السعر: حدّده في الأسفل") : t("Free during the pilot", "مجاناً خلال التجربة"));
  const reqs = (DB.dataRequests || []).slice().reverse();
  return `<section class="dr-hero"><div><span class="dr-kick">${ic("chart")} ${t("Data reports", "تقارير البيانات")}</span><h1>${t("Every case, turned into a report", "كل بلاغ، يتحول لتقرير")}</h1><p>${t("For camp operators, sponsors and researchers who want the numbers for their places. Government bodies get the reports they need free. Visitor names and mobiles are never included.", "لمشغّلي المخيمات والرعاة والباحثين الذين يريدون أرقام أماكنهم. الجهات الحكومية تحصل على التقارير التي تحتاجها مجاناً. لا تُضمَّن أسماء الزوار أو أرقامهم أبداً.")}</p></div>
    <div class="dr-kpis"><div><b>${st.n}</b><small>${t("cases", "بلاغ")}</small></div><div><b>${st.n ? Math.round(st.cleared / st.n * 100) : 0}%</b><small>${t("cleared", "تمت معالجتها")}</small></div><div><b>${Math.round(st.avgH)}h</b><small>${t("avg to clear", "متوسط المعالجة")}</small></div><div><b>${st.animals}</b><small>${t("animals", "حيوانات")}</small></div></div></section>
  <div class="card dr-filter"><label>${t("Place", "المكان")}<select onchange="S.dr.place=this.value;render()"><option value="">${t("All places", "كل الأماكن")}</option>${DIRTNA.places.map(p => `<option value="${p.id}" ${f.place === p.id ? "selected" : ""}>${esc(L(p))}</option>`).join("")}</select></label>
    <label>${t("Period", "الفترة")}<select onchange="S.dr.period=this.value;render()">${[["month", "Last 30 days", "آخر 30 يوم"], ["quarter", "Last 3 months", "آخر 3 أشهر"], ["year", "Last 12 months", "آخر 12 شهر"], ["all", "Everything", "الكل"]].map(o => `<option value="${o[0]}" ${f.period === o[0] ? "selected" : ""}>${t(o[1], o[2])}</option>`).join("")}</select></label></div>
  <div class="dr-plans">
    <article class="dr-plan"><span class="dr-tag">${t("Short", "مختصر")}</span><h2>${ic("receipt")} ${t("Short report", "تقرير مختصر")}</h2><div class="dr-price">${price(pr.short)}</div>
      <ul><li>${t("One Excel file", "ملف Excel واحد")}</li><li>${t("Every case: number, date, place, type, status", "كل بلاغ: الرقم والتاريخ والمكان والنوع والحالة")}</li><li>${t("Totals per place and per type", "المجاميع لكل مكان ونوع")}</li></ul>
      <button class="btn green" onclick="drExcel('short')">${ic("down")} ${t("Download short report", "حمّل التقرير المختصر")}</button></article>
    <article class="dr-plan full"><span class="dr-tag">${t("Full + analysis", "كامل + تحليل")}</span><h2>${ic("chart")} ${t("Full report with analysis", "تقرير كامل مع التحليل")}</h2><div class="dr-price">${price(pr.full)}</div>
      <ul><li>${t("Everything in the short report", "كل ما في المختصر")}</li><li>${t("By place, type and month, time to clear, reopened and confirmed clean", "حسب المكان والنوع والشهر، ووقت المعالجة، والمعاد فتحه والمؤكد نظافته")}</li><li>${t("What the numbers say: written findings and next steps", "ماذا تقول الأرقام: نتائج مكتوبة وخطوات قادمة")}</li></ul>
      <button class="btn" onclick="drExcel('full')">${ic("down")} ${t("Download full report", "حمّل التقرير الكامل")}</button></article></div>
  <div class="dr-grid"><div class="card"><h2>${ic("pin")} ${t("Cases by place", "البلاغات حسب المكان")}</h2>${st.byPlace.map(([k, v]) => `<div class="dr-bar"><span>${esc(L(place(k)))}</span><i style="width:${v / maxP * 100}%"></i><b>${v}</b></div>`).join("") || `<p class="note">-</p>`}</div>
    <div class="card"><h2>${ic("sparkle")} ${t("What the numbers say", "ماذا تقول الأرقام")}</h2><ol class="dr-ins">${drInsights(st).map(x => `<li>${esc(x)}</li>`).join("")}</ol><p class="note">${t("This is the analysis part of the full report.", "هذا جزء التحليل في التقرير الكامل.")}</p></div></div>
  ${isAdmin ? `<div class="card"><h2>${ic("receipt")} ${t("Prices and requests", "الأسعار والطلبات")}</h2><div class="dr-prices"><label>${t("Short report (AED)", "التقرير المختصر (درهم)")}<input type="number" min="0" value="${pr.short || ""}" placeholder="0" onchange="DB.prices.short=+this.value;save();render()"></label><label>${t("Full report (AED)", "التقرير الكامل (درهم)")}<input type="number" min="0" value="${pr.full || ""}" placeholder="0" onchange="DB.prices.full=+this.value;save();render()"></label></div>
    ${reqs.length ? reqs.map(q => `<div class="dr-req"><b>${esc(q.by)}</b> · ${q.level === "full" ? t("Full report", "تقرير كامل") : t("Short report", "تقرير مختصر")} · ${esc(q.placeName)} · ${fdateG(q.at)}<button class="btn sm ghost" onclick="drExcel('${q.level}')">${ic("down")} ${t("Make it", "جهّزه")}</button></div>`).join("") : `<p class="note">${t("No requests yet. Partners can request a report from their account.", "لا توجد طلبات بعد. يقدر الشركاء يطلبون تقرير من حسابهم.")}</p>`}</div>` : ""}
  <p class="note center">${ic("lock")} ${t("Test data in the prototype. Reports never include visitor names or mobile numbers.", "بيانات تجريبية في النموذج. التقارير لا تتضمن أسماء الزوار أو أرقامهم أبداً.")}</p>`;
};
function drRequest(level) { const u = me(), f = S.dr || {}; DB.dataRequests = DB.dataRequests || []; DB.dataRequests.push({ by: (u && (u.org || u.name || u.username)) || "Partner", level, place: f.place || "", placeName: f.place ? L(place(f.place)) : t("All places", "كل الأماكن"), at: new Date().toISOString() }); save(); toast("✔", t("Request sent to the Dirtna admin.", "تم إرسال الطلب لمشرف ديرتنا.")); render(); }
function drExcel(level) {
  const f = S.dr || {}, st = drStats(drFilter()), today = fdateG(new Date()), where = f.place ? L(place(f.place)) : t("All places", "كل الأماكن");
  const per = { month: t("Last 30 days", "آخر 30 يوم"), quarter: t("Last 3 months", "آخر 3 أشهر"), year: t("Last 12 months", "آخر 12 شهر"), all: t("Everything", "الكل") }[f.period || "year"];
  const title = (txt, n) => ({ c: [txt].concat(Array(n - 1).fill("")), st: 1, merge: 1, h: 30 }), sub = (txt, n) => ({ c: [txt].concat(Array(n - 1).fill("")), st: 7, merge: 1 }), hd = a => ({ c: a, st: 2, h: 22 });
  const tName = k => L(DIRTNA.types[k] || {}) || k, stName = k => { const x = (DIRTNA.status || []).find(s => s.id === k); return x ? L(x) : k; };
  const TSTYLE = { rubbish: 10, fire: 11, animal: 12, other: 13 };
  const caseRows = st.R.slice().sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).map(r => { const c = st.clearedAt(r); return { c: [r.code, fdateG(r.createdAt), L(place(r.place)), tName(r.type), stName(r.status), r.urgent ? t("Yes", "نعم") : "", c ? +((c - new Date(r.createdAt)) / 36e5).toFixed(1) : "", r.reopened ? t("Yes", "نعم") : "", r.confirmed ? t("Yes", "نعم") : "", (r.photos || []).length], s: [3, 3, 3, TSTYLE[r.type] || 13, 3, r.urgent ? 15 : 3, 4, r.reopened ? 14 : 3, 3, 8] }; });
  const n0 = 4, n1 = 3 + caseRows.length;
  /* v17: needs attention - reopened by a visitor, or urgent and not cleared yet */
  const att = st.R.filter(r => r.reopened || (r.urgent && r.status !== "cleared")).map(r => ({ c: [r.code, fdateG(r.createdAt), L(place(r.place)), tName(r.type), stName(r.status), r.reopened ? t("Reopened by the visitor: not clean yet", "أعاد الزائر فتحه: لم يُنظّف بعد") : t("Urgent and not cleared yet", "عاجل ولم يُعالج بعد"), ((r.history || []).slice().reverse().find(h => h.status !== "cleared" && h.note) || {}).note || ""], s: [3, 3, 3, TSTYLE[r.type] || 13, 3, r.reopened ? 14 : 15, 3] }));
  const attention = { name: t("Needs attention", "تحتاج متابعة"), cols: [11, 14, 24, 14, 16, 34, 30], rows: [title(`Dirtna · ${t("Needs attention", "تحتاج متابعة")}`, 7), sub(t("Reports a visitor reopened (it was not really clean) and urgent reports not cleared yet. Check these first.", "بلاغات أعاد الزائر فتحها (لم تكن نظيفة فعلاً) وبلاغات عاجلة لم تُعالج بعد. ابدأ بها أولاً."), 7),
    hd([t("Number", "الرقم"), t("Date", "التاريخ"), t("Place", "المكان"), t("Type", "النوع"), t("Status", "الحالة"), t("Why", "السبب"), t("Visitor note", "ملاحظة الزائر")]), ...(att.length ? att : [{ c: [t("Nothing needs attention now.", "لا يوجد ما يحتاج متابعة الآن."), "", "", "", "", "", ""], s: [3, 3, 3, 3, 3, 3, 3] }])] };
  const cases = { name: t("All cases", "كل البلاغات"), cols: [11, 14, 24, 14, 16, 9, 14, 10, 12, 9], rows: [title(`Dirtna · ${t("All cases", "كل البلاغات")} · ${where}`, 10), sub(`${per}. ${t("Made on", "أُعدّ في")} ${today}. ${t("No visitor names or mobiles.", "بدون أسماء أو أرقام الزوار.")}`, 10),
    hd([t("Number", "الرقم"), t("Date", "التاريخ"), t("Place", "المكان"), t("Type", "النوع"), t("Status", "الحالة"), t("Urgent", "عاجل"), t("Hours to clear", "ساعات المعالجة"), t("Reopened", "أُعيد فتحه"), t("Confirmed clean", "مؤكد نظافته"), t("Photos", "الصور")]), ...caseRows,
    { c: [t("Total", "المجموع"), { f: `COUNTA(A${n0}:A${n1})` }, "", "", "", "", { f: `IFERROR(AVERAGE(G${n0}:G${n1}),0)` }, "", "", { f: `SUM(J${n0}:J${n1})` }], s: [5, 5, 5, 5, 5, 5, 6, 5, 5, 5] }] };
  const totals = { name: t("Totals", "المجاميع"), cols: [30, 14, 14], rows: [title(`Dirtna · ${t("Totals", "المجاميع")}`, 3), sub(`${where} · ${per}`, 3), hd([t("Place or type", "المكان أو النوع"), t("Cases", "البلاغات"), t("Share", "النسبة")]),
    ...st.byPlace.map(([k, v]) => ({ c: [L(place(k)), v, v / st.n], s: [3, 8, 9] })), { c: ["", "", ""] }, ...st.byType.map(([k, v]) => ({ c: [tName(k), v, v / st.n], s: [TSTYLE[k] || 13, 8, 9] }))] };
  const sheets = [cases, attention, totals];
  if (level === "full") {
    const kp = [[t("Cases", "البلاغات"), st.n], [t("Cleared", "تمت معالجتها"), st.cleared], [t("Still open", "ما زالت مفتوحة"), st.open], [t("Urgent", "عاجلة"), st.urgent], [t("Animals reported", "حيوانات تم التبليغ عنها"), st.animals], [t("Reopened by visitors", "أعاد الزوار فتحها"), st.reopened], [t("Confirmed clean by visitors", "أكد الزوار نظافتها"), st.confirmed], [t("Average hours to clear", "متوسط ساعات المعالجة"), +st.avgH.toFixed(1)], [t("Slowest (hours)", "الأبطأ (ساعات)"), +st.maxH.toFixed(1)]];
    sheets.unshift({ name: t("Summary", "الملخص"), cols: [36, 16], rows: [title(`Dirtna · ${t("Report with analysis", "تقرير مع التحليل")}`, 2), sub(`${where} · ${per} · ${t("Made on", "أُعدّ في")} ${today}`, 2), hd([t("Measure", "المقياس"), t("Value", "القيمة")]), ...kp.map(([a, b]) => ({ c: [a, b], s: [3, 8] })),
      { c: ["", ""] }, hd([t("What the numbers say", "ماذا تقول الأرقام"), ""]), ...drInsights(st).map(x => ({ c: [x, ""], st: 3, merge: 1, h: 34 }))] });
    sheets.push({ name: t("By month", "حسب الشهر"), cols: [14, 12, 12, 14], rows: [title(`Dirtna · ${t("By month", "حسب الشهر")}`, 4), sub(where, 4), hd([t("Month", "الشهر"), t("Cases", "البلاغات"), t("Cleared", "تمت معالجتها"), t("Animals", "حيوانات")]),
      ...st.byMonth.map(([m, v]) => ({ c: [m, v, st.R.filter(r => String(r.createdAt).slice(0, 7) === m && r.status === "cleared").length, st.R.filter(r => String(r.createdAt).slice(0, 7) === m && r.type === "animal").length], s: [3, 8, 8, 8] }))] });
    sheets.push({ name: t("Places", "الأماكن"), cols: [26, 10, 10, 12, 12, 14], rows: [title(`Dirtna · ${t("Places compared", "مقارنة الأماكن")}`, 6), sub(per, 6), hd([t("Place", "المكان"), t("Cases", "البلاغات"), t("Cleared", "تمت معالجتها"), t("Urgent", "عاجلة"), t("Reopened", "أُعيد فتحها"), t("Avg hours", "متوسط الساعات")]),
      ...st.byPlace.map(([k]) => { const R2 = st.R.filter(r => r.place === k), s2 = drStats(R2); return { c: [L(place(k)), s2.n, s2.cleared, s2.urgent, s2.reopened, +s2.avgH.toFixed(1)], s: [3, 8, 8, 8, 8, 4] }; })] });
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(xlsx(sheets, "#0F6B63")); a.download = `Dirtna_${level === "full" ? "Full" : "Short"}_Report_${(f.place || "all_places")}.xlsx`; a.click();
  toast("⬇️", t("Excel report downloaded.", "تم تحميل تقرير Excel."));
}

/* v15: first render after every view is defined, so a direct link to #/how works */
render();
