/* School Saathi: screens */
{
const C = window.Core;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("#view");
const TODAY = C.todayStr();
const SCHOOLDAY = (() => { const [y, m, d] = TODAY.split("-").map(Number); const x = new Date(y, m - 1, d); if (x.getDay() === 0) x.setDate(x.getDate() + 1); return C.todayStr(x); })();

/* ---------- state ---------- */
let ST = null;
let UI = { tab: "timetable", ttMode: "class", ttPick: "8A", ttTeacher: "t1", sel: null, adjDate: SCHOOLDAY, examView: "seat", slipCls: "", feeMonth: "", feeCls: "8A", feeQ: "", feeStatus: "all", hwDate: TODAY, hwCls: "8A", loadCls: "8A" };

function freshState() {
  const sch = C.sampleSchool();
  const students = C.sampleStudents(sch.classes, 30);
  const months = C.academicMonths(2026);
  const cur = months.includes(TODAY.slice(0, 7)) ? TODAY.slice(0, 7) : "2026-12";
  const f = C.sampleFees(students, months, cur);
  const gen = C.generate(sch, 1);
  return {
    sch,
    tt: gen.tt,
    ttInfo: { at: Date.now(), ok: gen.ok, warnings: gen.warnings, errors: gen.errors, stale: false, seed: 1 },
    students,
    adjust: { [SCHOOLDAY]: { absent: ["t1", "t8"], manual: {} } },
    exam: {
      name: "Annual Exam 2027",
      classes: sch.classes.map((c) => c.id),
      rooms: Array.from({ length: 10 }, (_, i) => ({ name: "Room " + (i + 1), rows: 5, cols: 6 })),
      dates: [
        { date: "2027-02-22", subject: "eng", from: 0, to: 2 },
        { date: "2027-02-23", subject: "hin", from: 0, to: 2 },
        { date: "2027-02-24", subject: "mat", from: 0, to: 2 },
        { date: "2027-02-25", subject: "sci", from: 0, to: 2 },
        { date: "2027-02-26", subject: "sst", from: 0, to: 2 },
        { date: "2027-02-27", subject: "skt", from: 0, to: 2 }
      ]
    },
    fees: { byLevel: { 6: 600, 7: 600, 8: 650, 9: 800, 10: 800 }, pay: f.pay, next: f.next, startYear: 2026 },
    hw: {
      [TODAY]: {
        "8A": {
          eng: { en: "Read the chapter 'The Best Christmas Present in the World' and write answers to questions 1 to 3.", hi: "" },
          mat: { en: "Exercise 9.1, questions 1 to 5 in the notebook.", hi: "" },
          sci: { en: "Draw and label a plant cell.", hi: "" }
        }
      }
    }
  };
}

/* ---------- helpers ---------- */
const teacher = (id) => ST.sch.teachers.find((t) => t.id === id);
const tName = (id) => (teacher(id) || { name: "—" }).name;
const tShort = (id) => { const n = tName(id).split(" "); return n.length > 1 ? n[0] + " " + n[1][0] + "." : n[0]; };
const subj = (id) => ST.sch.subjects.find((s) => s.id === id) || { id, name: id, hi: "", hue: 220 };
const S = () => ST.sch.days * ST.sch.periods;
const months = () => C.academicMonths(ST.fees.startYear || 2026);
const times = () => C.periodTimes(ST.sch);
const classIds = () => ST.sch.classes.map((c) => c.id);
const ttValid = () => ST.tt && ST.sch.classes.every((c) => ST.tt[c.id] && ST.tt[c.id].length === S());
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const subjOpts = (sel) => ST.sch.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === sel ? " selected" : ""}>${esc(s.name)}</option>`).join("");
const teacherOpts = (sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : "") + ST.sch.teachers.map((t) => `<option value="${esc(t.id)}"${t.id === sel ? " selected" : ""}>${esc(t.name)}</option>`).join("");
const classOpts = (sel, all) => (all ? `<option value="">${esc(all)}</option>` : "") + classIds().map((c) => `<option${c === sel ? " selected" : ""}>${esc(c)}</option>`).join("");
const periodOpts = (sel) => times().map((t, i) => `<option value="${i}"${i === sel ? " selected" : ""}>P${i + 1} (${esc(t.split("–")[0])})</option>`).join("");

let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

function copyText(text) {
  try {
    const p = navigator.clipboard && navigator.clipboard.writeText(text);
    if (p) p.then(() => toast("Copied. Paste it in WhatsApp or anywhere."), () => showCopyBox(text));
    else showCopyBox(text);
  } catch (e) { showCopyBox(text); }
}
function showCopyBox(text) {
  openDlg(`<h3>Copy this text</h3><p class="muted small">Your browser blocked automatic copying. Select the text below and copy it.</p><textarea id="cpy" rows="10">${esc(text)}</textarea><div class="actions" style="margin-top:12px"><button data-dact="close">Close</button></div>`);
  setTimeout(() => { const a = $("#cpy"); if (a) { a.focus(); a.select(); } }, 30);
}

const dlg = $("#dlg");
let dlgHandler = null;
function openDlg(html, onAct) { $("#dlgIn").innerHTML = html; dlgHandler = onAct || null; if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } } }
function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } }
dlg.addEventListener("click", (e) => {
  if (e.target === dlg) return closeDlg();
  const b = e.target.closest("[data-dact]"); if (!b) return;
  if (b.dataset.dact === "close") return closeDlg();
  if (dlgHandler) dlgHandler(b.dataset.dact, b);
});
function confirmDlg(title, text, yes, fn) {
  openDlg(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="actions"><button class="primary" data-dact="yes">${esc(yes)}</button><button data-dact="close">Cancel</button></div>`, (a) => { if (a === "yes") { closeDlg(); fn(); } });
}

/* ---------- downloads (print files) ---------- */
let DL = null;
function printFile(filename, title, body) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:14px/1.4 "Noto Sans Devanagari",Arial,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0 0 4px}h2{font-size:17px;margin:18px 0 6px}
table{border-collapse:collapse;width:100%;margin-bottom:10px}th,td{border:1px solid #888;padding:5px;text-align:center;vertical-align:middle}th{background:#eee}
.page{page-break-after:always}.slips{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.slip{border:1px dashed #666;padding:8px;break-inside:avoid}
.muted{color:#555}.noprint{margin-bottom:14px}@media print{.noprint{display:none}}</style></head><body>
<div class="noprint"><button onclick="window.print()" style="font-size:16px;padding:8px 16px">Print</button></div>${body}</body></html>`;
  if (!DL) { toast("Saving files is not available in this view."); return; }
  DL.save({ filename, data: html }).then(() => toast("Saved. Open the file and press Print."), (e) => {
    if (e && e.code === "declined") return;
    toast(e && e.code === "host_unavailable" ? "This app can't save files. Open the page in a browser to save it." : "Could not save the file.");
  });
}
const dlBtn = (act, label) => `<button data-act="${act}" class="dlb"${DL ? "" : " hidden"}>${esc(label || "Download to print")}</button>`;

/* ---------- saving ---------- */
const DOCS = {
  school: { get: () => ({ sch: ST.sch }), set: (d) => { if (d.sch) ST.sch = d.sch; } },
  tt: {
    get: () => ({ tt: encodeTT(ST.tt), info: ST.ttInfo }),
    set: (d) => { if (d.tt) ST.tt = decodeTT(d.tt); if (d.info) ST.ttInfo = d.info; }
  },
  students: { get: () => ({ list: ST.students }), set: (d) => { if (d.list) ST.students = d.list; } },
  adjust: { get: () => ({ byDate: ST.adjust }), set: (d) => { if (d.byDate) ST.adjust = d.byDate; } },
  exam: { get: () => ({ exam: ST.exam }), set: (d) => { if (d.exam) ST.exam = d.exam; } },
  fees: { get: () => ({ fees: ST.fees }), set: (d) => { if (d.fees) ST.fees = d.fees; } },
  hw: { get: () => ({ hw: ST.hw }), set: (d) => { if (d.hw) ST.hw = d.hw; } }
};
function encodeTT(tt) { const o = {}; for (const c in tt) o[c] = tt[c].map((x) => (x ? x[0] + "|" + x[1] : "")).join(","); return o; }
function decodeTT(o) { const tt = {}; for (const c in o) tt[c] = String(o[c]).split(",").map((x) => (x ? x.split("|") : null)); return tt; }

const SV = { db: null, base: "", ready: false, mode: "sample", dirty: new Set(), timers: {}, busy: {}, again: {} };
function setSave(mode) {
  SV.mode = mode;
  const el = $("#save");
  el.textContent = { sample: "Sample data", loading: "Opening saved data…", saved: SV.local ? "Saved in this browser" : "Saved", saving: "Saving…", local: "Not saved in this view", error: "Could not save" }[mode] || mode;
  el.title = mode === "local" ? "Changes stay only until you close this page." : "";
}
function save(name) {
  if (!SV.ready) { SV.dirty.add(name); return; }
  clearTimeout(SV.timers[name]);
  setSave("saving");
  SV.timers[name] = setTimeout(() => write(name), 700);
}
async function write(name) {
  if (SV.busy[name]) { SV.again[name] = true; return; }
  SV.busy[name] = true;
  try {
    if (SV.local) localStorage.setItem("schoolSaathi:" + name, JSON.stringify(DOCS[name].get()));
    else await SV.db.doc(SV.base + "/" + name).set(JSON.parse(JSON.stringify(DOCS[name].get())));
    setSave("saved");
  } catch (e) { setSave("error"); }
  SV.busy[name] = false;
  if (SV.again[name]) { SV.again[name] = false; write(name); }
}
async function initDb() {
  if (!(window.claude && window.claude.use)) {
    try {
      localStorage.setItem("schoolSaathi:test", "1"); localStorage.removeItem("schoolSaathi:test");
      SV.local = true;
      let found = 0;
      for (const n of Object.keys(DOCS)) { const v = localStorage.getItem("schoolSaathi:" + n); if (v) { try { DOCS[n].set(JSON.parse(v)); found++; } catch (e) {} } }
      SV.ready = true;
      setSave(found ? "saved" : "sample");
      for (const n of SV.dirty) save(n);
      SV.dirty.clear();
      render();
    } catch (e) { setSave("local"); }
    return;
  }
  setSave("loading");
  const timer = setTimeout(() => { if (!SV.ready) setSave("local"); }, 10000);
  try {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    if (!db || !user) { clearTimeout(timer); setSave("local"); return; }
    const id = await user.id();
    if (!id) { clearTimeout(timer); setSave("local"); return; }
    SV.db = db; SV.base = "data/users/" + id;
    const snap = await new Promise((res, rej) => {
      let un = null;
      un = db.collection(SV.base).onSnapshot((s) => { if (s.metadata && s.metadata.fromCache) return; if (un) un(); else setTimeout(() => un && un(), 0); res(s); }, rej);
    });
    clearTimeout(timer);
    let found = 0;
    for (const d of snap.docs) { if (DOCS[d.id]) { DOCS[d.id].set(d.data()); found++; } }
    SV.ready = true;
    setSave(found ? "saved" : "sample");
    for (const n of SV.dirty) save(n);
    SV.dirty.clear();
    render();
  } catch (e) { clearTimeout(timer); setSave("local"); }
}

/* ---------- routing ---------- */
const TABS = ["timetable", "adjust", "exam", "fees", "homework", "setup"];
function route() {
  const h = location.hash.slice(1);
  UI.tab = TABS.includes(h) ? h : "timetable";
  document.querySelectorAll(".tabs a").forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + UI.tab ? "page" : "false"));
  render();
}
window.addEventListener("hashchange", () => { route(); try { window.scrollTo(0, 0); } catch (e) {} });

function render() {
  $("#schoolLine").textContent = ST.sch.name + " · " + (ST.sch.place || "");
  const f = { timetable: vTimetable, adjust: vAdjust, exam: vExam, fees: vFees, homework: vHomework, setup: vSetup }[UI.tab];
  view.innerHTML = `<div class="wrap">${f()}</div>`;
}

/* ---------- time table ---------- */
function ttTable(mode, key) {
  const sch = ST.sch, P = sch.periods, T = times();
  const tg = mode === "teacher" ? C.teacherGrid(sch, ST.tt)[key] : null;
  const cls = mode === "class" ? sch.classes.find((c) => c.id === key) : null;
  let h = `<div class="scroll"><table class="tt"><thead><tr><th style="width:72px">Day</th>`;
  for (let p = 0; p < P; p++) {
    h += `<th>P${p + 1}<small>${esc(T[p])}</small></th>`;
    if (p + 1 === sch.lunchAfter && p < P - 1) h += `<th class="lunch">Lunch</th>`;
  }
  h += `</tr></thead><tbody>`;
  for (let d = 0; d < sch.days; d++) {
    h += `<tr><td class="day">${C.DAYS[d]}</td>`;
    for (let p = 0; p < P; p++) {
      const slot = d * P + p;
      if (mode === "class") {
        const x = ST.tt[key][slot];
        const sel = UI.sel && UI.sel.c === key && UI.sel.slot === slot ? " sel" : "";
        if (x) {
          const s = subj(x[0]);
          const ct = cls && cls.ct === x[1] && p === 0 ? " ct" : "";
          h += `<td class="cell sub${sel}${ct}" style="--h:${s.hue}" tabindex="0" data-act="cell" data-slot="${slot}"><b>${esc(s.name)}</b><span>${esc(tShort(x[1]))}</span></td>`;
        } else h += `<td class="cell free${sel}" tabindex="0" data-act="cell" data-slot="${slot}">Free</td>`;
      } else {
        const x = tg[slot];
        if (x) { const s = subj(x.s); h += `<td class="cell sub" style="--h:${s.hue}"><b>${esc(x.c)}</b><span>${esc(s.name)}</span></td>`; }
        else h += `<td class="cell free">Free</td>`;
      }
      if (p + 1 === sch.lunchAfter && p < P - 1) h += `<td class="lunch"></td>`;
    }
    h += `</tr>`;
  }
  return h + `</tbody></table></div>`;
}

function vTimetable() {
  const sch = ST.sch, info = ST.ttInfo || {};
  const chk = C.checkLoad(sch);
  const valid = ttValid();
  const cl = valid ? C.clashes(sch, ST.tt) : [];
  let placed = 0; if (valid) for (const c of classIds()) placed += ST.tt[c].filter(Boolean).length;
  let msgs = "";
  if (info.stale) msgs += `<div class="msg warn">You changed teachers or classes after this time table was made. Press <b>Generate new time table</b> to use the changes.</div>`;
  if (info.errors && info.errors.length) msgs += `<div class="msg err">Some periods could not be placed:<ul>${info.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
  if (chk.errors.length) msgs += `<div class="msg err">Fix these in Teachers &amp; classes first:<ul>${chk.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
  if (cl.length) msgs += `<div class="msg err">${cl.length} clash${cl.length > 1 ? "es" : ""}: a teacher is in two classes at once. Generate again or swap periods.</div>`;
  if (!UI.ttPick || !classIds().includes(UI.ttPick)) UI.ttPick = classIds()[0];
  if (!teacher(UI.ttTeacher)) UI.ttTeacher = (sch.teachers[0] || {}).id;
  const pickSel = UI.ttMode === "class"
    ? `<select id="ttPick" aria-label="Class">${classOpts(UI.ttPick)}</select>`
    : `<select id="ttTeacher" aria-label="Teacher">${teacherOpts(UI.ttTeacher)}</select>`;
  const tg = valid ? C.teacherGrid(sch, ST.tt) : {};
  const loads = sch.teachers.map((t) => ({ t, n: valid ? tg[t.id].filter(Boolean).length : chk.tTot[t.id] || 0 })).sort((a, b) => b.n - a.n);
  const ctName = UI.ttMode === "class" ? (sch.classes.find((c) => c.id === UI.ttPick) || {}).ct : null;
  return `
  <div class="head">
    <div><h2>Time table <span class="hi">समय सारिणी</span></h2>
      <div class="stats">
        <div><b>${sch.teachers.length}</b><span>teachers</span></div>
        <div><b>${sch.classes.length}</b><span>classes</span></div>
        <div><b>${placed}</b><span>periods placed</span></div>
        <div><b style="color:${cl.length ? "var(--red)" : "var(--ok)"}">${valid ? cl.length : "–"}</b><span>clashes</span></div>
      </div>
    </div>
    <div class="actions"><button class="primary" data-act="gen">Generate new time table</button>${dlBtn("dl-tt")}</div>
  </div>
  ${msgs}
  ${valid ? `
  <div class="actions" style="margin-bottom:12px">
    <div class="seg" role="group" aria-label="View"><button data-act="ttmode" data-v="class" aria-pressed="${UI.ttMode === "class"}">By class</button><button data-act="ttmode" data-v="teacher" aria-pressed="${UI.ttMode === "teacher"}">By teacher</button></div>
    ${pickSel}
    ${ctName ? `<span class="muted small">Class teacher: <b>${esc(tName(ctName))}</b> ★ takes period 1 daily</span>` : ""}
    ${UI.ttMode === "teacher" ? `<span class="muted small">${tg[UI.ttTeacher] ? tg[UI.ttTeacher].filter(Boolean).length : 0} periods a week</span>` : ""}
  </div>
  ${ttTable(UI.ttMode, UI.ttMode === "class" ? UI.ttPick : UI.ttTeacher)}
  <p class="sticky-note">${UI.ttMode === "class" ? (UI.sel ? "Now tap another period of this class to swap them, or tap the same one to cancel." : "To change a period by hand, tap it, then tap another period of the same class. The app checks that no teacher gets two classes at once.") : "Teacher view. Switch to By class to swap periods."}</p>
  ` : `<div class="msg warn">This time table does not match the school setup. Press Generate new time table.</div>`}
  <div class="sec grid2">
    <div class="card"><h3>Teacher workload <span class="hi">कार्यभार</span></h3><p class="muted small">Periods a week out of ${S()}. Red means less than one free period a day.</p>
      <div class="bars">${loads.map(({ t, n }) => `<div class="bar"><span>${esc(t.name)}</span><span class="track"><i class="${n > S() - sch.days ? "hot" : ""}" style="width:${Math.round((n / S()) * 100)}%"></i></span><span>${n}</span></div>`).join("")}</div>
    </div>
    <div class="card"><h3>How it decides <span class="hi">नियम</span></h3>
      <ul class="small" style="padding-inline-start:18px;margin:8px 0 0">
        <li>No teacher is ever in two classes in the same period.</li>
        <li>The class teacher takes period 1 every day.</li>
        <li>A subject is spread across the week, not bunched on one day.</li>
        <li>Games, Art, Library and Value Education stay out of period 1. Maths and Science avoid the last periods.</li>
        <li>No teacher gets more than 6 periods in a day where possible.</li>
      </ul>
      <p class="muted small">Change teachers, subjects or periods a week in <a href="#setup">Teachers &amp; classes</a>, then generate again.</p>
    </div>
  </div>`;
}

/* ---------- adjustment ---------- */
function adjDay(date) { const d = C.weekday(date); return d >= 0 && d < ST.sch.days ? d : -1; }
function adjData() {
  const rec = ST.adjust[UI.adjDate] || { absent: [], manual: {} };
  const day = adjDay(UI.adjDate);
  if (day < 0 || !ttValid()) return { rec, day, res: null };
  return { rec, day, res: C.arrange(ST.sch, ST.tt, day, rec.absent, rec.manual) };
}
function adjText() {
  const { rec, res } = adjData(); const T = times();
  let s = `${ST.sch.name}\nArrangement | व्यवस्था\n${C.niceDate(UI.adjDate)} | ${C.niceDate(UI.adjDate, true)}\n\nAbsent: ${rec.absent.map(tName).join(", ") || "none"}\n`;
  if (res) for (const r of res.rows) s += `\nP${r.p + 1} (${T[r.p].split("–")[0]}) ${r.c} ${subj(r.s).name}: ${r.sub ? tName(r.sub) : "NO FREE TEACHER"} (for ${tName(r.absent)})`;
  return s;
}
function vAdjust() {
  const { rec, day, res } = adjData(); const T = times();
  let body = "";
  if (!ttValid()) body = `<div class="msg warn">Make the time table first. Adjustment uses it to find free teachers.</div>`;
  else if (day < 0) body = `<div class="msg warn">${esc(C.niceDate(UI.adjDate))} is not a school day in this time table. Pick another date.</div>`;
  else if (!rec.absent.length) body = `<div class="msg ok">Nobody is marked absent for this date. Tap the teachers who are on leave.</div>`;
  else {
    const unfilled = res.rows.filter((r) => !r.sub).length;
    const used = Object.entries(res.load).filter(([, v]) => v.subs > 0).sort((a, b) => b[1].subs - a[1].subs);
    body = `
    <div class="head" style="margin-top:20px"><div><h3>Arrangement sheet <span class="hi">व्यवस्था पत्र</span></h3><p class="muted small">${res.rows.length} periods to cover${unfilled ? `, <span class="danger">${unfilled} with no free teacher</span>` : ", all covered"}. Change any name from the list.</p></div>
      <div class="actions"><button class="blue" data-act="adj-copy">Copy for staff group</button>${dlBtn("dl-adj")}<button data-act="adj-auto" class="ghost">Reset to automatic</button></div></div>
    <div class="tablewrap"><table class="stack"><thead><tr><th>Period</th><th>Class</th><th>Absent teacher</th><th>Arrangement by</th></tr></thead><tbody>
    ${res.rows.map((r) => {
      const key = r.c + "@" + r.p;
      const opts = r.options.map((t) => `<option value="${esc(t)}"${t === r.sub ? " selected" : ""}>${esc(tName(t))} (${res.load[t] ? res.load[t].regular + res.load[t].subs : 0} today)</option>`).join("");
      return `<tr><td><b>P${r.p + 1}</b> <span class="muted small">${esc(T[r.p])}</span></td><td><b>${esc(r.c)}</b> · ${esc(subj(r.s).name)}</td><td>${esc(tName(r.absent))}</td>
      <td><select data-f="adj-sub" data-k="${esc(key)}" aria-label="Arrangement teacher for ${esc(r.c)} period ${r.p + 1}"><option value="">— nobody —</option>${opts}</select>${r.sub ? "" : ` <span class="danger small">No one free. Merge with another class.</span>`}</td></tr>`;
    }).join("")}
    </tbody></table></div>
    <div class="sec card"><h3>Who got extra periods today <span class="hi">अतिरिक्त कालांश</span></h3><p class="muted small">The app gives each arrangement to the free teacher with the lightest day, and prefers someone who already teaches that class.</p>
      <div class="bars">${used.map(([t, v]) => `<div class="bar"><span>${esc(tName(t))}</span><span class="track"><i style="width:${Math.round(((v.regular + v.subs) / ST.sch.periods) * 100)}%"></i></span><span>${v.regular}+${v.subs}</span></div>`).join("") || `<p class="muted">No arrangements yet.</p>`}</div>
      <p class="muted small" style="margin-top:8px">Numbers show regular periods + arrangement periods for the day.</p>
    </div>`;
  }
  return `
  <div class="head"><div><h2>Adjustment <span class="hi">अनुपस्थित शिक्षक व्यवस्था</span></h2><p class="muted">Mark who is absent. The app gives their periods to teachers who are free in the time table.</p></div></div>
  <div class="card">
    <div class="row"><div class="fit"><label for="adjDate">Date</label><input type="date" id="adjDate" value="${esc(UI.adjDate)}"></div>
    <div><p style="margin:0 0 8px"><b>${esc(C.niceDate(UI.adjDate))}</b> <span class="muted">· ${esc(C.niceDate(UI.adjDate, true))}</span></p></div></div>
    <label style="margin-top:10px">Absent teachers <span class="muted">(tap to mark)</span></label>
    <div class="chips">${ST.sch.teachers.map((t) => `<button class="tog" data-act="adj-abs" data-t="${esc(t.id)}" aria-pressed="${rec.absent.includes(t.id)}">${esc(t.name)}</button>`).join("")}</div>
  </div>
  ${body}`;
}

/* ---------- exam ---------- */
function examData() {
  const ex = ST.exam;
  const classes = classIds().filter((c) => ex.classes.includes(c));
  const sp = C.seating(ST.students, classes, ex.rooms);
  const rolls = C.examRolls(ST.students, classes);
  const du = ttValid() ? C.duties(ST.sch, ST.tt, { classes, dates: ex.dates }, sp) : null;
  return { ex, classes, sp, rolls, du };
}
function seatOf(sp) {
  const m = {};
  for (const r of sp.rooms) r.grid.forEach((row, ri) => row.forEach((id, ci) => { if (id) m[id] = { room: r.name, row: ri + 1, col: ci + 1 }; }));
  return m;
}
function vExam() {
  const { ex, classes, sp, rolls, du } = examData();
  const byId = Object.fromEntries(ST.students.map((s) => [s.id, s]));
  const nStud = ST.students.filter((s) => classes.includes(s.cls)).length;
  const seats = ex.rooms.reduce((n, r) => n + r.rows * r.cols, 0);
  const hueOf = (c) => (classIds().indexOf(c) * 47 + 200) % 360;
  let out = "";
  if (UI.examView === "seat") {
    out = (sp.unseated ? `<div class="msg err">${sp.unseated} students have no seat. Add a room or more benches.</div>` : "") +
      sp.rooms.filter((r) => r.used).map((r) => {
        const inRoom = [...new Set(r.grid.flat().filter(Boolean).map((id) => byId[id].cls))];
        return `<div class="room"><h3>${esc(r.name)} <span class="hi">${r.used} students · ${esc(inRoom.join(", "))}</span></h3><div class="desk">Teacher's desk / board</div><div class="scroll"><table>${r.grid.map((row) => `<tr>${row.map((id) => { if (!id) return `<td class="free">empty</td>`; const s = byId[id]; return `<td class="sub" style="--h:${hueOf(s.cls)}"><b>${rolls[id]}</b>${esc(s.cls)} · ${esc(s.name.split(" ")[0])}</td>`; }).join("")}</tr>`).join("")}</table></div></div>`;
      }).join("") +
      `<p class="muted small">Seats are filled column by column, and two columns side by side always have different classes, so no student sits next to a classmate.</p>`;
  } else if (UI.examView === "slips") {
    const seat = seatOf(sp);
    const list = ST.students.filter((s) => classes.includes(s.cls) && (!UI.slipCls || s.cls === UI.slipCls)).sort((a, b) => rolls[a.id] - rolls[b.id]);
    out = `<div class="actions" style="margin-bottom:12px"><select id="slipCls" aria-label="Class">${`<option value="">All classes</option>` + classes.map((c) => `<option${c === UI.slipCls ? " selected" : ""}>${esc(c)}</option>`).join("")}</select><span class="muted small">Showing ${Math.min(12, list.length)} of ${list.length}. The download has all of them.</span></div>
    <div class="slips">${list.slice(0, 12).map((s) => slipHtml(s, rolls, seat)).join("")}</div>`;
  } else {
    if (!du) out = `<div class="msg warn">Make the time table first. Duties use it to find free teachers.</div>`;
    else {
      const roomNames = sp.rooms.filter((r) => r.used).map((r) => r.name);
      const short = du.rows.reduce((n, r) => n + r.short, 0);
      out = (short ? `<div class="msg err">${short} room ${short > 1 ? "duties" : "duty"} could not be filled because not enough teachers are free. Use fewer periods per paper or add teachers.</div>` : `<div class="msg ok">Every room has an invigilator on every date, plus one reserve teacher.</div>`) +
        `<div class="tablewrap"><table class="stack"><thead><tr><th>Date</th><th>Paper</th>${roomNames.map((n) => `<th>${esc(n)}</th>`).join("")}<th>Reserve</th></tr></thead><tbody>
        ${du.rows.map((r) => `<tr><td><b>${esc(C.niceDate(r.date))}</b><br><span class="muted small">P${r.from + 1}–P${r.to + 1}</span></td><td>${esc(subj(r.subject).name)}</td>${r.note ? `<td colspan="${roomNames.length + 1}" class="danger">${esc(r.note)}</td>` : roomNames.map((n) => { const x = r.rooms.find((y) => y.name === n); return `<td>${x && x.inv.length ? x.inv.map((t) => esc(tName(t))).join("<br>") : `<span class="danger">none free</span>`}</td>`; }).join("") + `<td>${r.reserve.map((t) => esc(tName(t))).join("") || "—"}</td>`}</tr>`).join("")}
        </tbody></table></div>
        <div class="sec card"><h3>Duties per teacher <span class="hi">ड्यूटी गिनती</span></h3><p class="muted small">Teachers of the day's subject are kept off that paper. A teacher who has a class that day that is not writing the exam is left out for those periods.</p>
        <div class="bars">${Object.entries(du.count).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<div class="bar"><span>${esc(tName(t))}</span><span class="track"><i style="width:${Math.round((n / Math.max(1, ex.dates.length)) * 100)}%"></i></span><span>${n}</span></div>`).join("")}</div></div>`;
    }
  }
  return `
  <div class="head"><div><h2>Exam <span class="hi">परीक्षा</span></h2><p class="muted">Seating plan, roll number slips and invigilation duty from one setup.</p>
    <div class="stats"><div><b>${nStud}</b><span>students</span></div><div><b>${seats}</b><span>seats in ${ex.rooms.length} rooms</span></div><div><b>${ex.dates.length}</b><span>papers</span></div></div></div></div>
  <div class="grid2">
    <div class="card">
      <div class="field"><label for="exName">Exam name</label><input id="exName" value="${esc(ex.name)}" style="width:100%"></div>
      <label>Classes writing this exam</label>
      <div class="chips">${classIds().map((c) => `<button class="tog c" data-act="ex-cls" data-c="${esc(c)}" aria-pressed="${ex.classes.includes(c)}">${esc(c)}</button>`).join("")}</div>
      <h3 style="margin-top:18px">Rooms <span class="hi">कमरे</span></h3>
      <div class="scroll"><table><thead><tr><th>Room</th><th>Rows</th><th>Columns</th><th>Seats</th><th></th></tr></thead><tbody>
      ${ex.rooms.map((r, i) => `<tr><td><input data-f="room-name" data-i="${i}" value="${esc(r.name)}" aria-label="Room name" style="width:120px"></td><td><input class="num" type="number" min="1" max="15" data-f="room-rows" data-i="${i}" value="${r.rows}" aria-label="Rows"></td><td><input class="num" type="number" min="1" max="12" data-f="room-cols" data-i="${i}" value="${r.cols}" aria-label="Columns"></td><td>${r.rows * r.cols}</td><td><button class="mini ghost" data-act="room-del" data-i="${i}" aria-label="Remove room">Remove</button></td></tr>`).join("")}
      </tbody></table></div>
      <button class="mini" data-act="room-add" style="margin-top:8px">Add room</button>
    </div>
    <div class="card">
      <h3>Date sheet <span class="hi">डेट शीट</span></h3>
      <div class="scroll"><table><thead><tr><th>Date</th><th>Subject</th><th>From</th><th>To</th><th></th></tr></thead><tbody>
      ${ex.dates.map((d, i) => `<tr><td><input type="date" data-f="ed-date" data-i="${i}" value="${esc(d.date)}" aria-label="Date"></td><td><select data-f="ed-subj" data-i="${i}" aria-label="Subject">${subjOpts(d.subject)}</select></td><td><select data-f="ed-from" data-i="${i}" aria-label="From period">${periodOpts(d.from)}</select></td><td><select data-f="ed-to" data-i="${i}" aria-label="To period">${periodOpts(d.to)}</select></td><td><button class="mini ghost" data-act="ed-del" data-i="${i}">Remove</button></td></tr>`).join("")}
      </tbody></table></div>
      <button class="mini" data-act="ed-add" style="margin-top:8px">Add paper</button>
      <p class="muted small">From and To are the periods of the regular time table that the paper takes. Teachers busy with other classes in those periods are not given duty.</p>
    </div>
  </div>
  <div class="head sec">
    <div class="seg" role="group" aria-label="Exam output"><button data-act="exv" data-v="seat" aria-pressed="${UI.examView === "seat"}">Seating plan</button><button data-act="exv" data-v="slips" aria-pressed="${UI.examView === "slips"}">Roll slips</button><button data-act="exv" data-v="duty" aria-pressed="${UI.examView === "duty"}">Duty chart</button></div>
    <div class="actions">${dlBtn("dl-exam")}</div>
  </div>
  ${out}`;
}
function slipHtml(s, rolls, seat) {
  const st = seat[s.id];
  return `<div class="slip"><h4>${esc(ST.sch.name)}</h4><div class="muted small">${esc(ST.exam.name)} · Admit slip</div>
  <div style="display:flex;justify-content:space-between;align-items:flex-end;margin:8px 0"><div><div class="muted small">Roll no.</div><div class="big">${rolls[s.id]}</div></div><div style="text-align:end"><b>${esc(s.name)}</b><br><span class="muted small">Class ${esc(s.cls)} · Class roll ${s.roll}</span></div></div>
  <div class="small">${st ? `${esc(st.room)} · Row ${st.row}, Seat ${st.col}` : `<span class="danger">No seat yet</span>`}</div></div>`;
}

/* ---------- fees ---------- */
function vFees() {
  const ms = months();
  if (!UI.feeMonth || !ms.includes(UI.feeMonth)) UI.feeMonth = ms.includes(TODAY.slice(0, 7)) ? TODAY.slice(0, 7) : ms[ms.length - 1];
  const F = ST.fees, mk = UI.feeMonth;
  const all = ST.students;
  const paidOf = (s) => F.pay[s.id] && F.pay[s.id][mk];
  const total = all.reduce((n, s) => n + C.feeFor(F, s.cls), 0);
  const got = all.filter(paidOf).reduce((n, s) => n + C.feeFor(F, s.cls), 0);
  const q = UI.feeQ.trim().toLowerCase();
  const list = all.filter((s) => (!UI.feeCls || s.cls === UI.feeCls) && (!q || s.name.toLowerCase().includes(q)) && (UI.feeStatus === "all" || (UI.feeStatus === "paid" ? paidOf(s) : !paidOf(s))));
  const levels = [...new Set(classIds().map((c) => c.replace(/[^0-9]/g, "")))];
  return `
  <div class="head"><div><h2>Fees <span class="hi">फ़ीस</span></h2><p class="muted">Mark fees paid, give a receipt, and copy a polite reminder for parents.</p></div></div>
  <div class="grid2">
    <div class="card">
      <div class="row"><div><label for="feeMonth">Month</label><select id="feeMonth">${ms.map((m) => `<option value="${m}"${m === mk ? " selected" : ""}>${esc(C.monthLabel(m))}</option>`).join("")}</select></div></div>
      <div class="stats"><div><b class="paid">${money(got)}</b><span>collected</span></div><div><b class="due">${money(total - got)}</b><span>pending</span></div><div><b>${all.filter((s) => !paidOf(s)).length}</b><span>students pending</span></div></div>
      <div class="progress" aria-label="Collected share"><i style="width:${total ? Math.round((got / total) * 100) : 0}%"></i></div>
    </div>
    <div class="card"><h3>Monthly fee by class <span class="hi">मासिक फ़ीस</span></h3>
      <div class="row" style="margin-top:8px">${levels.map((l) => `<div class="fit"><label for="fee-${esc(l)}">Class ${esc(l)}</label><input class="num" id="fee-${esc(l)}" type="number" min="0" step="50" data-f="fee-lvl" data-l="${esc(l)}" value="${C.feeFor(F, l)}"></div>`).join("")}</div>
    </div>
  </div>
  <div class="sec actions">
    <select id="feeCls" aria-label="Class">${classOpts(UI.feeCls, "All classes")}</select>
    <select id="feeStatus" aria-label="Status"><option value="all"${UI.feeStatus === "all" ? " selected" : ""}>All</option><option value="pending"${UI.feeStatus === "pending" ? " selected" : ""}>Pending</option><option value="paid"${UI.feeStatus === "paid" ? " selected" : ""}>Paid</option></select>
    <input id="feeQ" type="search" placeholder="Search name" value="${esc(UI.feeQ)}" aria-label="Search name">
    <button data-act="fee-list">Copy pending list</button>
    <button data-act="stu-add" class="ghost">Add student</button>
  </div>
  <div class="tablewrap" style="margin-top:12px"><table class="stack"><thead><tr><th>Roll</th><th>Name</th><th>Class</th><th>${esc(C.monthLabel(mk))}</th><th>Action</th></tr></thead><tbody>
  ${list.map((s) => {
    const p = paidOf(s), du = C.dues(F, ms, s, mk);
    return `<tr><td>${s.roll}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.cls)}</td>
    <td>${p ? `<span class="paid">Paid ${esc(C.niceDate(p.d))}</span>` : `<span class="due">Pending ${money(C.feeFor(F, s.cls))}</span>${du.months.length > 1 ? `<br><span class="muted small">${du.months.length} months due, ${money(du.amount)} in all</span>` : ""}`}</td>
    <td>${p ? `<button class="mini" data-act="rcpt" data-s="${esc(s.id)}">Receipt</button>` : `<button class="mini primary" data-act="pay" data-s="${esc(s.id)}">Mark paid</button> <button class="mini" data-act="remind" data-s="${esc(s.id)}">Reminder</button>`}</td></tr>`;
  }).join("") || `<tr><td colspan="5" class="muted">No students match.</td></tr>`}
  </tbody></table></div>
  <p class="sample">Names, fees and payments are sample data.</p>`;
}
function receiptText(s, mk) {
  const p = ST.fees.pay[s.id][mk];
  return `${ST.sch.name}\nFee receipt | फ़ीस रसीद\nReceipt no. ${p.r}\nDate: ${C.niceDate(p.d)}\n\nStudent: ${s.name}\nClass: ${s.cls}, Roll ${s.roll}\nMonth: ${C.monthLabel(mk)} (${C.monthLabel(mk, true)})\nAmount: ${money(p.a || C.feeFor(ST.fees, s.cls))}\n\nThank you. धन्यवाद।`;
}
function reminderText(s, mk) {
  const du = C.dues(ST.fees, months(), s, mk);
  const enM = du.months.map((m) => C.monthLabel(m)).join(", "), hiM = du.months.map((m) => C.monthLabel(m, true)).join(", ");
  return `Dear Parent,\nThe school fee of ${money(du.amount)} for ${enM} for ${s.name} (Class ${s.cls}, Roll ${s.roll}) is pending. Please pay at the school office soon. Thank you.\n\nप्रिय अभिभावक,\n${s.name} (कक्षा ${s.cls}, रोल ${s.roll}) की ${hiM} की ${money(du.amount)} फ़ीस बाकी है। कृपया जल्द ही स्कूल कार्यालय में जमा करें। धन्यवाद।\n\n${ST.sch.name}`;
}

/* ---------- homework ---------- */
function hwSubjects(cls) {
  const ids = [];
  for (const l of ST.sch.load) if (l.c === cls && !ids.includes(l.s)) ids.push(l.s);
  return ids.filter((s) => !["pe", "lib"].includes(s));
}
function hwEntry() { return ((ST.hw[UI.hwDate] || {})[UI.hwCls]) || {}; }
function hwText() {
  const e = hwEntry(), cls = ST.sch.classes.find((c) => c.id === UI.hwCls) || {};
  const lines = hwSubjects(UI.hwCls).filter((s) => e[s] && e[s].en && e[s].en.trim());
  let t = `${ST.sch.name}\nHomework | गृहकार्य\nClass ${UI.hwCls} | कक्षा ${UI.hwCls}\n${C.niceDate(UI.hwDate)} | ${C.niceDate(UI.hwDate, true)}\n`;
  if (!lines.length) t += `\nNo homework today. आज कोई गृहकार्य नहीं है।\n`;
  for (const s of lines) {
    const sb = subj(s);
    t += `\n${sb.name} (${sb.hi}): ${e[s].en.trim()}`;
    if (e[s].hi && e[s].hi.trim() && e[s].hi.trim() !== e[s].en.trim()) t += `\n   ${e[s].hi.trim()}`;
  }
  t += `\n\nPlease check your child's notebook. कृपया बच्चे की कॉपी ज़रूर देखें।`;
  if (cls.ct) t += `\nClass teacher: ${tName(cls.ct)}`;
  return t;
}
let SAMPLE = null;
function vHomework() {
  if (!classIds().includes(UI.hwCls)) UI.hwCls = classIds()[0];
  const e = hwEntry();
  return `
  <div class="head"><div><h2>Homework <span class="hi">गृहकार्य</span></h2><p class="muted">Write the homework once. The app turns it into a neat Hindi and English message for the parents' group.</p></div></div>
  <div class="grid2">
    <div class="card">
      <div class="row"><div><label for="hwDate">Date</label><input type="date" id="hwDate" value="${esc(UI.hwDate)}"></div><div><label for="hwCls">Class</label><select id="hwCls">${classOpts(UI.hwCls)}</select></div></div>
      <div style="margin-top:12px">${hwSubjects(UI.hwCls).map((s) => { const sb = subj(s); return `<div class="field"><label for="hw-${esc(s)}">${esc(sb.name)} <span class="muted">${esc(sb.hi)}</span></label><textarea id="hw-${esc(s)}" rows="2" data-f="hw" data-s="${esc(s)}" placeholder="Leave empty if none">${esc((e[s] || {}).en || "")}</textarea></div>`; }).join("")}</div>
    </div>
    <div class="card">
      <div class="head" style="margin-bottom:10px"><h3>Message for parents <span class="hi">अभिभावकों के लिए</span></h3>
        <div class="actions"><button class="blue" data-act="hw-copy">Copy message</button><button data-act="hw-tr" id="hwTr"${SAMPLE ? "" : " hidden"}>Add Hindi lines</button></div></div>
      <pre class="out" id="hwOut">${esc(hwText())}</pre>
      <p class="muted small" id="hwNote">${SAMPLE ? "Add Hindi lines asks Claude to put each homework line into simple Hindi under the English one. Check it before you send." : "Headings and the closing note are in both languages. Type a line in Hindi yourself if you want it in Hindi."}</p>
    </div>
  </div>`;
}

/* ---------- setup ---------- */
function vSetup() {
  const sch = ST.sch, chk = C.checkLoad(sch);
  if (!classIds().includes(UI.loadCls)) UI.loadCls = classIds()[0];
  const rows = sch.load.map((l, i) => ({ l, i })).filter((x) => x.l.c === UI.loadCls);
  const cTot = chk.cTot[UI.loadCls] || 0;
  return `
  <div class="head"><div><h2>Teachers &amp; classes <span class="hi">शिक्षक और कक्षाएँ</span></h2><p class="muted">Everything the time table is built from. After changes, generate the time table again.</p></div>
    <div class="actions"><button class="primary" data-act="gen-go">Generate time table</button><button data-act="reset" class="ghost">Reset to sample school</button></div></div>
  ${chk.errors.length ? `<div class="msg err"><ul>${chk.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
  ${chk.warnings.length ? `<div class="msg warn"><ul>${chk.warnings.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
  <div class="card">
    <h3>Periods a week <span class="hi">विषय और शिक्षक</span></h3>
    <div class="actions" style="margin:10px 0"><label for="loadCls" style="margin:0">Class</label><select id="loadCls">${classOpts(UI.loadCls)}</select>
      <span class="${cTot === S() ? "paid" : "due"}">${cTot} of ${S()} periods filled</span></div>
    <div class="scroll"><table class="stack"><thead><tr><th>Subject</th><th>Teacher</th><th>Periods a week</th><th></th></tr></thead><tbody>
    ${rows.map(({ l, i }) => `<tr><td><select data-f="ld-s" data-i="${i}" aria-label="Subject">${subjOpts(l.s)}</select></td><td><select data-f="ld-t" data-i="${i}" aria-label="Teacher">${teacherOpts(l.t, "Choose teacher")}</select> <span class="muted small">${l.t ? (chk.tTot[l.t] || 0) + " a week" : ""}</span></td><td><input class="num" type="number" min="0" max="${S()}" data-f="ld-n" data-i="${i}" value="${l.n}" aria-label="Periods a week"></td><td><button class="mini ghost" data-act="ld-del" data-i="${i}">Remove</button></td></tr>`).join("")}
    </tbody></table></div>
    <button class="mini" data-act="ld-add" style="margin-top:8px">Add subject to ${esc(UI.loadCls)}</button>
  </div>
  <div class="grid2 sec">
    <div class="card"><h3>Teachers <span class="hi">शिक्षक</span></h3>
      <div class="scroll"><table><thead><tr><th>Name</th><th>Periods</th><th></th></tr></thead><tbody>
      ${sch.teachers.map((t) => `<tr><td><input data-f="t-name" data-t="${esc(t.id)}" value="${esc(t.name)}" aria-label="Teacher name" style="width:100%"></td><td class="${(chk.tTot[t.id] || 0) > S() ? "due" : ""}">${chk.tTot[t.id] || 0}</td><td><button class="mini ghost" data-act="t-del" data-t="${esc(t.id)}">Remove</button></td></tr>`).join("")}
      </tbody></table></div>
      <div class="row" style="margin-top:10px"><input id="newT" placeholder="New teacher's name" aria-label="New teacher's name"><button class="fit mini" data-act="t-add">Add teacher</button></div>
    </div>
    <div class="card"><h3>Classes <span class="hi">कक्षाएँ</span></h3>
      <div class="scroll"><table><thead><tr><th>Class</th><th>Class teacher</th><th>Periods</th><th></th></tr></thead><tbody>
      ${sch.classes.map((c) => `<tr><td><b>${esc(c.id)}</b></td><td><select data-f="c-ct" data-c="${esc(c.id)}" aria-label="Class teacher of ${esc(c.id)}">${teacherOpts(c.ct, "None")}</select></td><td class="${(chk.cTot[c.id] || 0) > S() ? "due" : ""}">${chk.cTot[c.id] || 0}/${S()}</td><td><button class="mini ghost" data-act="c-del" data-c="${esc(c.id)}">Remove</button></td></tr>`).join("")}
      </tbody></table></div>
      <div class="row" style="margin-top:10px"><input id="newC" placeholder="New class, e.g. 11A" aria-label="New class name"><button class="fit mini" data-act="c-add">Add class</button></div>
      <p class="muted small">A new class gets the same subjects as a class of the same level. Choose its teachers above.</p>
    </div>
  </div>
  <div class="grid2 sec">
    <div class="card"><h3>School day <span class="hi">स्कूल का समय</span></h3>
      <div class="field"><label for="sName">School name</label><input id="sName" data-f="s-name" value="${esc(sch.name)}" style="width:100%"></div>
      <div class="row">
        <div><label for="sPer">Periods a day</label><select id="sPer" data-f="s-per">${[6, 7, 8, 9].map((n) => `<option${n === sch.periods ? " selected" : ""}>${n}</option>`).join("")}</select></div>
        <div><label for="sDays">Days a week</label><select id="sDays" data-f="s-days">${[5, 6].map((n) => `<option value="${n}"${n === sch.days ? " selected" : ""}>${n === 6 ? "Mon–Sat" : "Mon–Fri"}</option>`).join("")}</select></div>
        <div><label for="sLunch">Lunch after</label><select id="sLunch" data-f="s-lunch">${Array.from({ length: sch.periods - 1 }, (_, i) => `<option value="${i + 1}"${i + 1 === sch.lunchAfter ? " selected" : ""}>Period ${i + 1}</option>`).join("")}</select></div>
      </div>
      <div class="row" style="margin-top:10px">
        <div><label for="sStart">School starts</label><input id="sStart" type="time" data-f="s-start" value="${esc(sch.start)}"></div>
        <div><label for="sMin">Period length (min)</label><input id="sMin" class="num" type="number" min="25" max="60" data-f="s-min" value="${sch.minutes}"></div>
      </div>
    </div>
    <div class="card"><h3>Subjects <span class="hi">विषय</span></h3>
      <p class="small">${sch.subjects.map((s) => `<span class="sub" style="--h:${s.hue};display:inline-block;border-radius:8px;padding:2px 8px;margin:2px">${esc(s.name)} · ${esc(s.hi)}</span>`).join("")}</p>
      <div class="row"><input id="newS" placeholder="Subject in English" aria-label="Subject in English"><input id="newSHi" placeholder="Hindi name" aria-label="Subject in Hindi"><button class="fit mini" data-act="s-add">Add subject</button></div>
    </div>
  </div>
  <p class="sample">Teachers, classes and periods are a sample school. Change them to match yours.</p>`;
}
function setupChanged() { ST.ttInfo.stale = true; save("school"); save("tt"); }

/* ---------- actions ---------- */
function regenerate() {
  const seed = ((ST.ttInfo && ST.ttInfo.seed) || 1) + 1;
  const g = C.generate(ST.sch, seed);
  if (!g.tt) { toast("Fix the problems shown in red first."); return; }
  ST.tt = g.tt; ST.ttInfo = { at: Date.now(), ok: g.ok, warnings: g.warnings || [], errors: g.errors || [], stale: false, seed };
  UI.sel = null;
  save("tt");
  toast(g.ok ? "New time table ready, with no clashes." : "Time table made, but some periods could not be placed.");
}
const ACT = {
  gen() { regenerate(); render(); },
  "gen-go"() { regenerate(); location.hash = "#timetable"; render(); },
  ttmode(b) { UI.ttMode = b.dataset.v; UI.sel = null; render(); },
  cell(b) {
    const slot = Number(b.dataset.slot), c = UI.ttPick;
    if (!UI.sel || UI.sel.c !== c) { UI.sel = { c, slot }; render(); return; }
    if (UI.sel.slot === slot) { UI.sel = null; render(); return; }
    const a = UI.sel.slot, row = ST.tt[c], A = row[a], B = row[slot];
    const busy = (t, s) => classIds().some((x) => x !== c && ST.tt[x][s] && ST.tt[x][s][1] === t);
    const P = ST.sch.periods, when = (s) => C.DAYS[Math.floor(s / P)] + " P" + ((s % P) + 1);
    if (A && busy(A[1], slot)) { toast(`Can't swap: ${tName(A[1])} already teaches another class on ${when(slot)}.`); UI.sel = null; render(); return; }
    if (B && busy(B[1], a)) { toast(`Can't swap: ${tName(B[1])} already teaches another class on ${when(a)}.`); UI.sel = null; render(); return; }
    row[a] = B; row[slot] = A; UI.sel = null; save("tt"); toast("Swapped."); render();
  },
  "dl-tt"() {
    const sch = ST.sch;
    let body = "";
    const tbl = (mode, key) => {
      const T = times(), tg = mode === "teacher" ? C.teacherGrid(sch, ST.tt)[key] : null;
      let h = `<table><tr><th>Day</th>${T.map((t, i) => `<th>P${i + 1}<br><small>${esc(t)}</small></th>`).join("")}</tr>`;
      for (let d = 0; d < sch.days; d++) {
        h += `<tr><th>${C.DAYS[d]}</th>`;
        for (let p = 0; p < sch.periods; p++) {
          const slot = d * sch.periods + p;
          if (mode === "class") { const x = ST.tt[key][slot]; h += `<td>${x ? `<b>${esc(subj(x[0]).name)}</b><br>${esc(tShort(x[1]))}` : "Free"}</td>`; }
          else { const x = tg[slot]; h += `<td>${x ? `<b>${esc(x.c)}</b><br>${esc(subj(x.s).name)}` : "—"}</td>`; }
        }
        h += `</tr>`;
      }
      return h + `</table>`;
    };
    for (const c of sch.classes) body += `<div class="page"><h1>${esc(sch.name)}</h1><h2>Class ${esc(c.id)} time table</h2><p class="muted">Class teacher: ${esc(tName(c.ct))}</p>${tbl("class", c.id)}</div>`;
    for (const t of sch.teachers) body += `<div class="page"><h1>${esc(sch.name)}</h1><h2>${esc(t.name)}: time table</h2>${tbl("teacher", t.id)}</div>`;
    printFile("time-table.html", "Time table", body);
  },
  "adj-abs"(b) {
    const rec = ST.adjust[UI.adjDate] = ST.adjust[UI.adjDate] || { absent: [], manual: {} };
    const t = b.dataset.t, i = rec.absent.indexOf(t);
    if (i >= 0) rec.absent.splice(i, 1); else rec.absent.push(t);
    rec.manual = {};
    save("adjust"); render();
  },
  "adj-auto"() { const rec = ST.adjust[UI.adjDate]; if (rec) { rec.manual = {}; save("adjust"); render(); } },
  "adj-copy"() { copyText(adjText()); },
  "dl-adj"() {
    const { rec, res } = adjData(); const T = times();
    const body = `<h1>${esc(ST.sch.name)}</h1><h2>Arrangement | व्यवस्था — ${esc(C.niceDate(UI.adjDate))}</h2><p>Absent: ${esc(rec.absent.map(tName).join(", "))}</p><table><tr><th>Period</th><th>Class</th><th>Subject</th><th>Absent teacher</th><th>Arrangement by</th><th>Sign</th></tr>${res.rows.map((r) => `<tr><td>P${r.p + 1}<br><small>${esc(T[r.p])}</small></td><td>${esc(r.c)}</td><td>${esc(subj(r.s).name)}</td><td>${esc(tName(r.absent))}</td><td><b>${r.sub ? esc(tName(r.sub)) : "—"}</b></td><td style="width:90px"></td></tr>`).join("")}</table><p class="muted">Principal: ____________</p>`;
    printFile("arrangement-" + UI.adjDate + ".html", "Arrangement", body);
  },
  "ex-cls"(b) { const c = b.dataset.c, a = ST.exam.classes, i = a.indexOf(c); if (i >= 0) a.splice(i, 1); else a.push(c); save("exam"); render(); },
  "room-add"() { ST.exam.rooms.push({ name: "Room " + (ST.exam.rooms.length + 1), rows: 5, cols: 6 }); save("exam"); render(); },
  "room-del"(b) { ST.exam.rooms.splice(Number(b.dataset.i), 1); save("exam"); render(); },
  "ed-add"() {
    const last = ST.exam.dates[ST.exam.dates.length - 1];
    let d = last ? last.date : TODAY;
    const [y, m, dd] = d.split("-").map(Number); const nd = new Date(y, m - 1, dd + 1); if (nd.getDay() === 0) nd.setDate(nd.getDate() + 1);
    ST.exam.dates.push({ date: C.todayStr(nd), subject: "eng", from: 0, to: 2 }); save("exam"); render();
  },
  "ed-del"(b) { ST.exam.dates.splice(Number(b.dataset.i), 1); save("exam"); render(); },
  exv(b) { UI.examView = b.dataset.v; render(); },
  "dl-exam"() {
    const { ex, classes, sp, rolls, du } = examData();
    const byId = Object.fromEntries(ST.students.map((s) => [s.id, s]));
    const head = `<h1>${esc(ST.sch.name)}</h1>`;
    if (UI.examView === "seat") {
      const body = sp.rooms.filter((r) => r.used).map((r) => `<div class="page">${head}<h2>${esc(ex.name)}: ${esc(r.name)} seating plan</h2><p class="muted">Board / teacher's desk at the top</p><table>${r.grid.map((row) => `<tr>${row.map((id) => id ? `<td><b>${rolls[id]}</b><br>${esc(byId[id].cls)} ${esc(byId[id].name)}</td>` : "<td></td>").join("")}</tr>`).join("")}</table></div>`).join("");
      printFile("seating-plan.html", "Seating plan", body);
    } else if (UI.examView === "slips") {
      const seat = seatOf(sp);
      const list = ST.students.filter((s) => classes.includes(s.cls) && (!UI.slipCls || s.cls === UI.slipCls)).sort((a, b) => rolls[a.id] - rolls[b.id]);
      const body = `<div class="slips">${list.map((s) => { const st = seat[s.id]; return `<div class="slip"><b>${esc(ST.sch.name)}</b><br><small>${esc(ex.name)} · Admit slip</small><br>Roll no. <b style="font-size:20px">${rolls[s.id]}</b><br>${esc(s.name)} · Class ${esc(s.cls)} (Roll ${s.roll})<br>${st ? `${esc(st.room)}, Row ${st.row}, Seat ${st.col}` : "No seat"}</div>`; }).join("")}</div>`;
      printFile("roll-slips.html", "Roll slips", body);
    } else if (du) {
      const names = sp.rooms.filter((r) => r.used).map((r) => r.name);
      const body = `${head}<h2>${esc(ex.name)}: invigilation duty chart</h2><table><tr><th>Date</th><th>Paper</th>${names.map((n) => `<th>${esc(n)}</th>`).join("")}<th>Reserve</th></tr>${du.rows.map((r) => `<tr><td>${esc(C.niceDate(r.date))}<br><small>P${r.from + 1}–P${r.to + 1}</small></td><td>${esc(subj(r.subject).name)}</td>${r.note ? `<td colspan="${names.length + 1}">${esc(r.note)}</td>` : names.map((n) => { const x = r.rooms.find((y) => y.name === n); return `<td>${x ? x.inv.map((t) => esc(tName(t))).join("<br>") : ""}</td>`; }).join("") + `<td>${r.reserve.map((t) => esc(tName(t))).join("")}</td>`}</tr>`).join("")}</table><p class="muted">Principal: ____________</p>`;
      printFile("duty-chart.html", "Duty chart", body);
    }
  },
  pay(b) {
    const s = ST.students.find((x) => x.id === b.dataset.s), mk = UI.feeMonth;
    (ST.fees.pay[s.id] = ST.fees.pay[s.id] || {})[mk] = { r: ST.fees.next++, d: TODAY, a: C.feeFor(ST.fees, s.cls) };
    save("fees"); render();
    showReceipt(s, mk, true);
  },
  rcpt(b) { showReceipt(ST.students.find((x) => x.id === b.dataset.s), UI.feeMonth); },
  remind(b) {
    const s = ST.students.find((x) => x.id === b.dataset.s), txt = reminderText(s, UI.feeMonth);
    openDlg(`<h3>Reminder for ${esc(s.name)}'s parents</h3><pre class="out">${esc(txt)}</pre><div class="actions" style="margin-top:12px"><button class="blue" data-dact="copy">Copy message</button><button data-dact="close">Close</button></div><p class="muted small">Nothing is sent from here. Paste it in WhatsApp or SMS yourself.</p>`, (a) => { if (a === "copy") copyText(txt); });
  },
  "fee-list"() {
    const mk = UI.feeMonth, ms = months();
    const list = ST.students.filter((s) => (!UI.feeCls || s.cls === UI.feeCls) && !(ST.fees.pay[s.id] && ST.fees.pay[s.id][mk]));
    const txt = `Fee pending: ${C.monthLabel(mk)}${UI.feeCls ? ", Class " + UI.feeCls : ""}\n` + list.map((s) => { const d = C.dues(ST.fees, ms, s, mk); return `${s.cls} ${s.roll}. ${s.name}: ${money(d.amount)}${d.months.length > 1 ? ` (${d.months.length} months)` : ""}`; }).join("\n") + `\n\nTotal: ${list.length} students`;
    copyText(txt);
  },
  "stu-add"() {
    openDlg(`<h3>Add student</h3><div class="field"><label for="nsName">Name</label><input id="nsName" style="width:100%"></div><div class="field"><label for="nsCls">Class</label><select id="nsCls">${classOpts(UI.feeCls || classIds()[0])}</select></div><div class="actions"><button class="primary" data-dact="add">Add</button><button data-dact="close">Cancel</button></div>`, (a) => {
      if (a !== "add") return;
      const name = $("#nsName").value.trim(), cls = $("#nsCls").value;
      if (!name) { toast("Type the student's name."); return; }
      const roll = ST.students.filter((s) => s.cls === cls).reduce((m, s) => Math.max(m, s.roll), 0) + 1;
      ST.students.push({ id: cls + "-" + roll + "-" + Date.now().toString(36), name, cls, roll });
      save("students"); closeDlg(); render(); toast(`${name} added to ${cls}, roll ${roll}.`);
    });
    setTimeout(() => $("#nsName") && $("#nsName").focus(), 30);
  },
  "hw-copy"() { copyText(hwText()); },
  "hw-tr"(b) { translateHw(b); },
  reset() { confirmDlg("Reset to the sample school?", "This replaces your teachers, time table, exam, fees and homework with the sample data.", "Reset everything", () => { ST = freshState(); Object.keys(DOCS).forEach(save); render(); toast("Sample school restored."); }); },
  "ld-add"() { ST.sch.load.push({ c: UI.loadCls, s: ST.sch.subjects[0].id, t: "", n: 1 }); setupChanged(); render(); },
  "ld-del"(b) { ST.sch.load.splice(Number(b.dataset.i), 1); setupChanged(); render(); },
  "t-add"() {
    const n = $("#newT").value.trim(); if (!n) { toast("Type the teacher's name."); return; }
    let k = ST.sch.teachers.length + 1; while (teacher("t" + k)) k++;
    ST.sch.teachers.push({ id: "t" + k, name: n }); setupChanged(); render(); toast(n + " added. Give them subjects in the table above.");
  },
  "t-del"(b) {
    const id = b.dataset.t, n = ST.sch.load.filter((l) => l.t === id).length;
    confirmDlg(`Remove ${tName(id)}?`, n ? `They teach ${n} subject rows. Those rows will need a new teacher.` : "They have no periods.", "Remove", () => {
      ST.sch.teachers = ST.sch.teachers.filter((t) => t.id !== id);
      ST.sch.load.forEach((l) => { if (l.t === id) l.t = ""; });
      ST.sch.classes.forEach((c) => { if (c.ct === id) c.ct = ""; });
      setupChanged(); render();
    });
  },
  "c-add"() {
    const id = $("#newC").value.trim().toUpperCase().replace(/\s+/g, "");
    if (!id) { toast("Type the class name, like 11A."); return; }
    if (classIds().includes(id)) { toast(id + " already exists."); return; }
    const lvl = id.replace(/[^0-9]/g, "");
    const like = ST.sch.classes.find((c) => c.id.replace(/[^0-9]/g, "") === lvl) || ST.sch.classes[ST.sch.classes.length - 1];
    if (like) ST.sch.load.filter((l) => l.c === like.id).forEach((l) => ST.sch.load.push({ c: id, s: l.s, t: "", n: l.n }));
    ST.sch.classes.push({ id, ct: "" });
    ST.students.push(...C.sampleStudents([{ id }], 30));
    UI.loadCls = id; setupChanged(); save("students"); render(); toast(id + " added with sample students. Choose its teachers.");
  },
  "c-del"(b) {
    const id = b.dataset.c;
    confirmDlg(`Remove class ${id}?`, "Its subjects, students and fee records go too.", "Remove", () => {
      ST.sch.classes = ST.sch.classes.filter((c) => c.id !== id);
      ST.sch.load = ST.sch.load.filter((l) => l.c !== id);
      ST.students = ST.students.filter((s) => s.cls !== id);
      ST.exam.classes = ST.exam.classes.filter((c) => c !== id);
      if (ST.tt) delete ST.tt[id];
      setupChanged(); save("students"); save("exam"); render();
    });
  },
  "s-add"() {
    const n = $("#newS").value.trim(), hi = $("#newSHi").value.trim();
    if (!n) { toast("Type the subject name."); return; }
    const id = "s" + Date.now().toString(36);
    ST.sch.subjects.push({ id, name: n, hi: hi || n, hue: Math.floor(C.hash(n) * 360) });
    save("school"); render(); toast(n + " added. Use it in the Periods a week table.");
  }
};
function showReceipt(s, mk, fresh) {
  const txt = receiptText(s, mk), p = ST.fees.pay[s.id][mk];
  openDlg(`<h3>${fresh ? "Paid. " : ""}Fee receipt <span class="hi">फ़ीस रसीद</span></h3>
  <div class="card" style="margin:10px 0"><dl class="kv"><dt>Receipt no.</dt><dd>${p.r}</dd><dt>Date</dt><dd>${esc(C.niceDate(p.d))}</dd><dt>Student</dt><dd>${esc(s.name)}</dd><dt>Class</dt><dd>${esc(s.cls)}, Roll ${s.roll}</dd><dt>Month</dt><dd>${esc(C.monthLabel(mk))}</dd><dt>Amount</dt><dd>${money(p.a || C.feeFor(ST.fees, s.cls))}</dd></dl></div>
  <div class="actions"><button class="blue" data-dact="copy">Copy receipt</button>${DL ? `<button data-dact="dl">Download to print</button>` : ""}<button data-dact="undo" class="ghost danger">Undo payment</button><button data-dact="close">Close</button></div>`, (a) => {
    if (a === "copy") copyText(txt);
    if (a === "dl") printFile("receipt-" + p.r + ".html", "Receipt", `<h1>${esc(ST.sch.name)}</h1><h2>Fee receipt | फ़ीस रसीद</h2><table><tr><th>Receipt no.</th><td>${p.r}</td></tr><tr><th>Date</th><td>${esc(C.niceDate(p.d))}</td></tr><tr><th>Student</th><td>${esc(s.name)}</td></tr><tr><th>Class</th><td>${esc(s.cls)}, Roll ${s.roll}</td></tr><tr><th>Month</th><td>${esc(C.monthLabel(mk))}</td></tr><tr><th>Amount</th><td>${money(p.a || C.feeFor(ST.fees, s.cls))}</td></tr></table><p>Received by: ____________</p>`);
    if (a === "undo") { delete ST.fees.pay[s.id][mk]; save("fees"); closeDlg(); render(); toast("Payment removed."); }
  });
}
async function translateHw(btn) {
  const e = hwEntry(), subs = hwSubjects(UI.hwCls).filter((s) => e[s] && e[s].en && e[s].en.trim());
  if (!subs.length) { toast("Write some homework first."); return; }
  btn.disabled = true; btn.textContent = "Writing Hindi…";
  const data = {}; subs.forEach((s) => (data[s] = e[s].en.trim()));
  try {
    const out = await SAMPLE.json(`You help an Indian school teacher write homework messages for parents. Translate each homework line below into simple, natural Hindi in Devanagari that parents will understand. Keep chapter names, poem titles, exercise and question numbers as they are. If a line is already in Hindi, return it unchanged. Reply with only a JSON object that has the same keys and the Hindi lines as values.\n\n${JSON.stringify(data)}`);
    const rec = ((ST.hw[UI.hwDate] = ST.hw[UI.hwDate] || {})[UI.hwCls] = ST.hw[UI.hwDate][UI.hwCls] || {});
    for (const s of subs) if (out && typeof out[s] === "string") rec[s].hi = out[s];
    save("hw"); render(); toast("Hindi lines added. Check them before you send.");
  } catch (err) {
    btn.disabled = false; btn.textContent = "Add Hindi lines";
    if (err && err.code === "not_granted") { SAMPLE = null; btn.hidden = true; toast("Hindi lines are not allowed in this view."); }
    else toast("Could not get the Hindi lines just now. Try again in a minute.");
  }
}

/* ---------- events ---------- */
view.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (f) f(b, e);
});
view.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("td.cell[data-act]")) { e.preventDefault(); ACT.cell(e.target); }
  if (e.key === "Enter" && e.target.matches("#newT,#newC,#newS,#newSHi")) { ACT[{ newT: "t-add", newC: "c-add", newS: "s-add", newSHi: "s-add" }[e.target.id]](); }
});
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
view.addEventListener("change", (e) => {
  const el = e.target, id = el.id, f = el.dataset.f, i = Number(el.dataset.i);
  if (id === "ttPick") { UI.ttPick = el.value; UI.sel = null; return render(); }
  if (id === "ttTeacher") { UI.ttTeacher = el.value; return render(); }
  if (id === "adjDate") { if (el.value) UI.adjDate = el.value; return render(); }
  if (id === "slipCls") { UI.slipCls = el.value; return render(); }
  if (id === "feeMonth") { UI.feeMonth = el.value; return render(); }
  if (id === "feeCls") { UI.feeCls = el.value; return render(); }
  if (id === "feeStatus") { UI.feeStatus = el.value; return render(); }
  if (id === "hwDate") { if (el.value) UI.hwDate = el.value; return render(); }
  if (id === "hwCls") { UI.hwCls = el.value; return render(); }
  if (id === "loadCls") { UI.loadCls = el.value; return render(); }
  if (id === "exName") { ST.exam.name = el.value; save("exam"); return; }
  const sch = ST.sch, ex = ST.exam;
  switch (f) {
    case "adj-sub": { const rec = ST.adjust[UI.adjDate]; rec.manual = rec.manual || {}; rec.manual[el.dataset.k] = el.value; save("adjust"); return render(); }
    case "room-name": ex.rooms[i].name = el.value.trim() || "Room " + (i + 1); save("exam"); return render();
    case "room-rows": ex.rooms[i].rows = num(el.value, 1, 15); save("exam"); return render();
    case "room-cols": ex.rooms[i].cols = num(el.value, 1, 12); save("exam"); return render();
    case "ed-date": if (el.value) ex.dates[i].date = el.value; save("exam"); return render();
    case "ed-subj": ex.dates[i].subject = el.value; save("exam"); return render();
    case "ed-from": ex.dates[i].from = Number(el.value); if (ex.dates[i].to < ex.dates[i].from) ex.dates[i].to = ex.dates[i].from; save("exam"); return render();
    case "ed-to": ex.dates[i].to = Number(el.value); if (ex.dates[i].to < ex.dates[i].from) ex.dates[i].from = ex.dates[i].to; save("exam"); return render();
    case "fee-lvl": ST.fees.byLevel[el.dataset.l] = num(el.value, 0, 100000); save("fees"); return render();
    case "ld-s": sch.load[i].s = el.value; setupChanged(); return render();
    case "ld-t": sch.load[i].t = el.value; setupChanged(); return render();
    case "ld-n": sch.load[i].n = num(el.value, 0, S()); setupChanged(); return render();
    case "t-name": { const t = teacher(el.dataset.t); if (t && el.value.trim()) t.name = el.value.trim(); save("school"); return render(); }
    case "c-ct": { const c = sch.classes.find((x) => x.id === el.dataset.c); c.ct = el.value; setupChanged(); return render(); }
    case "s-name": sch.name = el.value.trim() || sch.name; save("school"); return render();
    case "s-per": sch.periods = Number(el.value); if (sch.lunchAfter >= sch.periods) sch.lunchAfter = sch.periods - 1; setupChanged(); return render();
    case "s-days": sch.days = Number(el.value); setupChanged(); return render();
    case "s-lunch": sch.lunchAfter = Number(el.value); save("school"); return render();
    case "s-start": if (el.value) sch.start = el.value; save("school"); return render();
    case "s-min": sch.minutes = num(el.value, 25, 60); save("school"); return render();
  }
});
view.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "feeQ") { UI.feeQ = el.value; const pos = el.selectionStart; render(); const n = $("#feeQ"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } return; }
  if (el.dataset.f === "hw") {
    const day = (ST.hw[UI.hwDate] = ST.hw[UI.hwDate] || {}), rec = (day[UI.hwCls] = day[UI.hwCls] || {});
    rec[el.dataset.s] = { en: el.value, hi: "" };
    const out = $("#hwOut"); if (out) out.textContent = hwText();
    save("hw");
  }
});

/* ---------- start ---------- */
function start(d) {
  ST = d && d.ST ? d.ST : freshState();
  if (d && d.UI) UI = Object.assign(UI, d.UI);
  route();
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ ST, UI }));
  initDb();
  if (!(window.claude && window.claude.use)) {
    DL = { save: ({ filename, data }) => new Promise((res) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "text/html" })); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); res(); }) };
    document.querySelectorAll(".dlb").forEach((b) => (b.hidden = false));
  }
  if (window.claude && window.claude.use) {
    window.claude.use("downloads").then((x) => { DL = x; if (DL) document.querySelectorAll(".dlb").forEach((b) => (b.hidden = false)); }).catch(() => {});
    window.claude.use("sample").then((x) => { SAMPLE = x; if (SAMPLE && UI.tab === "homework") render(); }).catch(() => {});
  }
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
}
