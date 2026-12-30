/* School Saathi: core logic (sample data, time table, adjustment, exam, fees). No DOM here. */
(function (root) {
  "use strict";

  const SUBJECTS = [
    { id: "eng", name: "English", hi: "अंग्रेज़ी", hue: 215 },
    { id: "hin", name: "Hindi", hi: "हिंदी", hue: 18 },
    { id: "mat", name: "Maths", hi: "गणित", hue: 265 },
    { id: "sci", name: "Science", hi: "विज्ञान", hue: 150 },
    { id: "sst", name: "Social Science", hi: "सामाजिक विज्ञान", hue: 40 },
    { id: "skt", name: "Sanskrit", hi: "संस्कृत", hue: 330 },
    { id: "cmp", name: "Computer", hi: "कंप्यूटर", hue: 190 },
    { id: "art", name: "Art", hi: "कला", hue: 300 },
    { id: "pe", name: "Games", hi: "खेल", hue: 95 },
    { id: "lib", name: "Library", hi: "पुस्तकालय", hue: 55 },
    { id: "ve", name: "Value Education", hi: "नैतिक शिक्षा", hue: 0 }
  ];
  const LIGHT = ["art", "pe", "lib", "ve"];
  const HEAVY = ["mat", "sci"];
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DAYS_FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const DAYS_HI = ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
  const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ---------- sample school ---------- */
  function sampleSchool() {
    const teachers = [
      ["t1", "Sunita Sharma"], ["t2", "Rakesh Kumar"], ["t3", "Meena Devi"], ["t4", "Anil Yadav"],
      ["t5", "Pooja Malik"], ["t6", "Sandeep Saini"], ["t7", "Vikas Gupta"], ["t8", "Neha Verma"],
      ["t9", "Deepak Rana"], ["t10", "Kavita Arora"], ["t11", "Rajesh Chauhan"], ["t12", "Anita Rani"],
      ["t13", "Suresh Shastri"], ["t14", "Priya Bansal"], ["t15", "Mohit Dahiya"], ["t16", "Ritu Jain"]
    ].map(([id, name]) => ({ id, name }));
    const classIds = ["6A", "6B", "7A", "7B", "8A", "8B", "9A", "9B", "10A", "10B"];
    const ct = { "6A": "t1", "6B": "t3", "7A": "t11", "7B": "t7", "8A": "t8", "8B": "t10", "9A": "t6", "9B": "t4", "10A": "t2", "10B": "t12" };
    const classes = classIds.map((id) => ({ id, ct: ct[id] }));
    const ppwLow = { eng: 6, hin: 6, mat: 7, sci: 6, sst: 6, skt: 4, cmp: 3, art: 2, pe: 4, lib: 2, ve: 2 };
    const ppwHigh = { eng: 6, hin: 6, mat: 8, sci: 8, sst: 7, cmp: 3, art: 2, pe: 4, lib: 2, ve: 2 };
    const low = "6A 6B 7A 7B 8A 8B";
    const who = {
      eng: { t1: "6A 6B 7A 7B 8A", t2: "8B 9A 9B 10A 10B" },
      hin: { t3: "6A 6B 7A 7B 8A", t4: "8B 9A 9B 10A 10B" },
      mat: { t5: "6A 6B 7A", t7: "7B 10A 10B", t6: "8A 8B 9A 9B" },
      sci: { t8: "6A 6B 7A 7B 8A", t10: "8B 9A 9B", t9: "10A 10B" },
      sst: { t11: "6A 6B 7A 7B 8A", t12: "8B 9A 9B 10A 10B" },
      skt: { t13: low },
      cmp: { t14: classIds.join(" ") },
      art: { t16: classIds.join(" ") },
      pe: { t15: "6A 6B 7A 7B 8A 8B 9A", t7: "9B 10A 10B" },
      lib: { t16: "6A 6B 7A 7B", t5: "8A 8B 9A 9B 10A 10B" },
      ve: { t13: low, t9: "9A 9B 10A 10B" }
    };
    const load = [];
    for (const c of classIds) {
      const high = c.startsWith("9") || c.startsWith("10");
      const ppw = high ? ppwHigh : ppwLow;
      for (const s of Object.keys(ppw)) {
        const t = Object.keys(who[s]).find((tid) => who[s][tid].split(" ").includes(c));
        load.push({ c, s, t, n: ppw[s] });
      }
    }
    return {
      name: "Adarsh Public School",
      place: "Sample school, Haryana",
      days: 6,
      periods: 8,
      lunchAfter: 4,
      start: "08:00",
      minutes: 40,
      lunchMinutes: 30,
      subjects: clone(SUBJECTS),
      teachers,
      classes,
      load
    };
  }

  const FIRST = ["Aarav", "Ananya", "Vivaan", "Diya", "Kabir", "Ishita", "Arjun", "Kavya", "Rohan", "Sneha", "Aditya", "Pihu", "Yash", "Riya", "Harsh", "Simran", "Karan", "Tanvi", "Nikhil", "Muskan", "Sahil", "Payal", "Ayush", "Khushi", "Manish", "Nisha", "Gaurav", "Komal", "Deepak", "Anjali", "Rahul", "Preeti", "Varun", "Jyoti", "Ankit", "Sakshi"];
  const LAST = ["Sharma", "Yadav", "Saini", "Malik", "Verma", "Gupta", "Rana", "Kumar", "Chauhan", "Jangra", "Dahiya", "Arora", "Bansal", "Sangwan", "Kaushik", "Goyal"];

  function sampleStudents(classes, perClass) {
    const out = [];
    for (const c of classes) {
      const r = rng(Math.floor(hash(c.id) * 1e9));
      const used = new Set();
      const names = [];
      while (names.length < perClass) {
        const n = FIRST[Math.floor(r() * FIRST.length)] + " " + LAST[Math.floor(r() * LAST.length)];
        if (!used.has(n)) { used.add(n); names.push(n); }
      }
      names.sort();
      names.forEach((name, i) => out.push({ id: c.id + "-" + (i + 1), name, cls: c.id, roll: i + 1 }));
    }
    return out;
  }

  /* ---------- times ---------- */
  function periodTimes(sch) {
    const out = [];
    let [h, m] = sch.start.split(":").map(Number);
    let t = h * 60 + m;
    const f = (x) => String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0");
    for (let p = 0; p < sch.periods; p++) {
      out.push(f(t) + "–" + f(t + sch.minutes));
      t += sch.minutes;
      if (p + 1 === sch.lunchAfter) t += sch.lunchMinutes;
    }
    return out;
  }

  /* ---------- checks ---------- */
  function checkLoad(sch) {
    const S = sch.days * sch.periods;
    const errors = [], warnings = [];
    const tName = (id) => (sch.teachers.find((t) => t.id === id) || {}).name || id;
    const cTot = {}, tTot = {};
    for (const l of sch.load) {
      if (!l.t) { errors.push(`${l.c}: no teacher chosen for ${subjName(sch, l.s)}.`); continue; }
      cTot[l.c] = (cTot[l.c] || 0) + l.n;
      tTot[l.t] = (tTot[l.t] || 0) + l.n;
    }
    for (const c of sch.classes) {
      const n = cTot[c.id] || 0;
      if (n > S) errors.push(`Class ${c.id} has ${n} periods a week but only ${S} slots. Remove ${n - S}.`);
      else if (n < S) warnings.push(`Class ${c.id} has ${S - n} free slot${S - n > 1 ? "s" : ""} a week (shown blank).`);
    }
    for (const t of sch.teachers) {
      const n = tTot[t.id] || 0;
      if (n > S) errors.push(`${t.name} has ${n} periods but the week has only ${S}.`);
      else if (n > S - sch.days) warnings.push(`${t.name} has ${n} periods, so less than one free period a day.`);
    }
    return { errors, warnings, cTot, tTot, S, tName };
  }
  function subjName(sch, id) { return (sch.subjects.find((s) => s.id === id) || { name: id }).name; }

  /* ---------- time table generator ---------- */
  function generate(sch, seed) {
    const chk = checkLoad(sch);
    if (chk.errors.length) return { ok: false, errors: chk.errors };
    let best = null;
    let full = 0;
    for (let attempt = 0; attempt < 60 && full < 6; attempt++) {
      const res = tryGenerate(sch, (seed || 1) * 7919 + attempt * 104729);
      if (!res.unplaced.length) full++;
      if (!best || res.unplaced.length < best.unplaced.length || (res.unplaced.length === best.unplaced.length && res.quality < best.quality)) best = res;
      if (!res.unplaced.length && res.quality === 0) break;
    }
    const out = { ok: best.unplaced.length === 0, tt: best.tt, unplaced: best.unplaced, warnings: chk.warnings, errors: [] };
    if (!out.ok) {
      const tName = chk.tName;
      out.errors = best.unplaced.map((u) => `Could not place ${u.k} ${subjName(sch, u.s)} period${u.k > 1 ? "s" : ""} of ${u.c} (${tName(u.t)}). Lower that teacher's load or move a class to another teacher.`);
    }
    return out;
  }

  function tryGenerate(sch, seed) {
    const r = rng(seed);
    const D = sch.days, P = sch.periods, S = D * P;
    const grid = {}; // class -> [cell|null], cell = {s,t,f(fixed)}
    const tb = {}; // teacher -> [class|null]
    sch.classes.forEach((c) => (grid[c.id] = new Array(S).fill(null)));
    sch.teachers.forEach((t) => (tb[t.id] = new Array(S).fill(null)));
    const items = sch.load.filter((l) => l.t && l.n > 0 && grid[l.c] && tb[l.t]).map((l) => ({ c: l.c, s: l.s, t: l.t, n: l.n, r: l.n }));

    const place = (it, slot, fixed) => {
      grid[it.c][slot] = { s: it.s, t: it.t, f: !!fixed };
      tb[it.t][slot] = it.c;
      it.r--;
    };
    // class teacher takes period 1 every day
    for (const c of sch.classes) {
      if (!c.ct) continue;
      const mine = items.filter((it) => it.c === c.id && it.t === c.ct).sort((a, b) => b.n - a.n)[0];
      if (!mine) continue;
      for (let d = 0; d < D && mine.r > 0; d++) {
        const slot = d * P;
        if (!grid[c.id][slot] && !tb[c.ct][slot]) place(mine, slot, true);
      }
    }
    const daySubj = (c, s, d) => { let n = 0; for (let p = 0; p < P; p++) { const x = grid[c][d * P + p]; if (x && x.s === s) n++; } return n; };
    const tDay = (t, d) => { let n = 0; for (let p = 0; p < P; p++) if (tb[t][d * P + p]) n++; return n; };
    const pen = (it, slot) => {
      const d = Math.floor(slot / P), p = slot % P;
      let x = r() * 0.8;
      const same = daySubj(it.c, it.s, d);
      const cap = Math.ceil(it.n / D);
      x += same * 12;
      if (same >= cap) x += 40;
      const tl = tDay(it.t, d);
      x += tl * 1.5;
      if (tl >= 6) x += 30;
      if (p >= 2 && tb[it.t][slot - 1] && tb[it.t][slot - 2] && p - 1 !== sch.lunchAfter) x += 6;
      if (LIGHT.includes(it.s) && p === 0) x += 8;
      if (LIGHT.includes(it.s) && p === 1) x += 2;
      if (HEAVY.includes(it.s) && p >= P - 2) x += 3;
      return x;
    };
    for (;;) {
      let pick = null, pickSlack = Infinity, pickFeas = null;
      for (const it of items) {
        if (it.r <= 0 || it.stuck) continue;
        const feas = [];
        const g = grid[it.c], b = tb[it.t];
        for (let s = 0; s < S; s++) if (!g[s] && !b[s]) feas.push(s);
        const slack = feas.length - it.r + r() * 0.5;
        if (slack < pickSlack) { pick = it; pickSlack = slack; pickFeas = feas; }
      }
      if (!pick) break;
      if (!pickFeas.length) { pick.stuck = true; continue; }
      let bs = pickFeas[0], bp = Infinity;
      for (const s of pickFeas) { const v = pen(pick, s); if (v < bp) { bp = v; bs = s; } }
      place(pick, bs);
    }
    const stuck = items.filter((it) => it.r > 0);
    // repair by swaps
    for (let round = 0; round < 6 && stuck.some((it) => it.r > 0); round++) {
      for (const it of stuck) {
        while (it.r > 0 && repairOne(it)) { /* keep going */ }
      }
    }
    function repairOne(it) {
      const g = grid[it.c];
      const free = []; for (let s = 0; s < S; s++) if (!g[s]) free.push(s);
      shuffle(free, r);
      for (const f of free) {
        if (!tb[it.t][f]) { place(it, f); return true; }
        // 1) swap inside own class: move lesson at x to f, put it at x
        const xs = []; for (let s = 0; s < S; s++) xs.push(s); shuffle(xs, r);
        for (const x of xs) {
          const L = g[x];
          if (!L || L.f || tb[it.t][x]) continue;
          if (tb[L.t][f]) continue;
          g[f] = L; tb[L.t][f] = it.c; tb[L.t][x] = null; g[x] = null;
          place(it, x); return true;
        }
        // 2) free the teacher at f by moving their lesson in other class c2
        const c2 = tb[it.t][f];
        const g2 = grid[c2];
        const own = g2[f];
        if (!own || own.f) continue;
        for (const y of xs) {
          if (y === f || tb[it.t][y]) continue;
          const M = g2[y];
          if (M && (M.f || tb[M.t][f])) continue;
          // swap own(f) <-> M(y) in class c2
          g2[y] = own; tb[it.t][y] = c2; tb[it.t][f] = null;
          if (M) { g2[f] = M; tb[M.t][f] = c2; tb[M.t][y] = null; } else g2[f] = null;
          place(it, f); return true;
        }
      }
      return false;
    }
    // polish: swap lessons inside a class when it spreads subjects better
    const capOf = {}; items.forEach((it) => (capOf[it.c + "|" + it.s] = Math.ceil(it.n / D)));
    const cCost = (c) => {
      let v = 0;
      for (let d = 0; d < D; d++) {
        const m = {};
        for (let p = 0; p < P; p++) { const x = grid[c][d * P + p]; if (x) { m[x.s] = (m[x.s] || 0) + 1; if (LIGHT.includes(x.s) && p === 0) v += 2; } }
        for (const k in m) v += Math.max(0, m[k] - (capOf[c + "|" + k] || 1)) * 10;
      }
      return v;
    };
    const tCost = (t) => { let v = 0; for (let d = 0; d < D; d++) { let n = 0; for (let p = 0; p < P; p++) if (tb[t][d * P + p]) n++; v += Math.max(0, n - 6) * 6; } return v; };
    if (!items.some((it) => it.r > 0)) {
      const cids = sch.classes.map((c) => c.id);
      for (let k = 0; k < 6000; k++) {
        const c = cids[Math.floor(r() * cids.length)], g = grid[c];
        const a = Math.floor(r() * S), b = Math.floor(r() * S);
        const A = g[a], B = g[b];
        if (a === b || (A && A.f) || (B && B.f) || (!A && !B)) continue;
        if (A && B && A.t === B.t) continue;
        if (A && tb[A.t][b]) continue;
        if (B && tb[B.t][a]) continue;
        const ts = [A && A.t, B && B.t].filter(Boolean);
        const before = cCost(c) + ts.reduce((v, t) => v + tCost(t), 0);
        const mv = () => { g[a] = B; g[b] = A; if (A) { tb[A.t][a] = null; tb[A.t][b] = c; } if (B) { tb[B.t][b] = null; tb[B.t][a] = c; } };
        mv();
        const after = cCost(c) + ts.reduce((v, t) => v + tCost(t), 0);
        if (after > before) { // undo
          g[a] = A; g[b] = B; if (A) { tb[A.t][b] = null; tb[A.t][a] = c; } if (B) { tb[B.t][a] = null; tb[B.t][b] = c; }
        }
      }
    }
    let quality = 0; sch.classes.forEach((c) => (quality += cCost(c.id))); sch.teachers.forEach((t) => (quality += tCost(t.id)));
    const tt = {};
    for (const c of sch.classes) tt[c.id] = grid[c.id].map((x) => (x ? [x.s, x.t] : null));
    const left = items.filter((it) => it.r > 0).map((it) => ({ c: it.c, s: it.s, t: it.t, k: it.r }));
    return { tt, unplaced: left, quality };
  }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* teacher view from class time table */
  function teacherGrid(sch, tt) {
    const S = sch.days * sch.periods;
    const out = {};
    sch.teachers.forEach((t) => (out[t.id] = new Array(S).fill(null)));
    for (const c of Object.keys(tt)) tt[c].forEach((x, slot) => { if (x && out[x[1]]) out[x[1]][slot] = { c, s: x[0] }; });
    return out;
  }
  function clashes(sch, tt) {
    const S = sch.days * sch.periods, seen = {}, list = [];
    for (const c of Object.keys(tt)) tt[c].forEach((x, slot) => {
      if (!x) return;
      const k = x[1] + "@" + slot;
      if (seen[k]) list.push({ t: x[1], slot, a: seen[k], b: c }); else seen[k] = c;
    });
    return list;
  }

  /* ---------- adjustment ---------- */
  function arrange(sch, tt, day, absent, manual) {
    const P = sch.periods;
    const tg = teacherGrid(sch, tt);
    const abs = new Set(absent);
    const rows = [];
    for (const t of absent) {
      const g = tg[t]; if (!g) continue;
      for (let p = 0; p < P; p++) { const x = g[day * P + p]; if (x) rows.push({ p, c: x.c, s: x.s, absent: t, sub: null, options: [] }); }
    }
    rows.sort((a, b) => a.p - b.p || a.c.localeCompare(b.c, undefined, { numeric: true }));
    const subsToday = {}, subAt = {};
    const teaches = (t, c) => sch.load.some((l) => l.t === t && l.c === c);
    const dayLoad = (t) => { let n = 0; for (let p = 0; p < P; p++) if (tg[t][day * P + p]) n++; return n; };
    const busyAt = (t, p) => !!tg[t][day * P + p] || !!subAt[t + "@" + p];
    for (const row of rows) {
      const free = sch.teachers.filter((t) => !abs.has(t.id) && !tg[t.id][day * P + row.p]).map((t) => t.id);
      row.options = free;
      const key = row.c + "@" + row.p;
      let pick = null;
      if (manual && manual[key] !== undefined) {
        pick = manual[key] && free.includes(manual[key]) && !subAt[manual[key] + "@" + row.p] ? manual[key] : null;
        row.manual = true;
      } else {
        let best = Infinity;
        for (const t of free) {
          if (subAt[t + "@" + row.p]) continue;
          let v = dayLoad(t) * 10 + (subsToday[t] || 0) * 16;
          if (teaches(t, row.c)) v -= 6;
          const before = row.p > 0 && busyAt(t, row.p - 1), after = row.p < P - 1 && busyAt(t, row.p + 1);
          if (before && after) v += 5;
          v += hash(t + day) * 0.5;
          if (v < best) { best = v; pick = t; }
        }
      }
      row.sub = pick;
      if (pick) { subsToday[pick] = (subsToday[pick] || 0) + 1; subAt[pick + "@" + row.p] = row.c; }
    }
    const load = {};
    for (const t of sch.teachers) if (!abs.has(t.id)) load[t.id] = { regular: dayLoad(t.id), subs: subsToday[t.id] || 0 };
    return { rows, load };
  }

  /* ---------- exam ---------- */
  function seating(students, classes, rooms) {
    const q = {};
    for (const c of classes) q[c] = students.filter((s) => s.cls === c).sort((a, b) => a.roll - b.roll);
    const out = [];
    let left = Object.values(q).reduce((n, a) => n + a.length, 0);
    for (const room of rooms) {
      const grid = Array.from({ length: room.rows }, () => new Array(room.cols).fill(null));
      let prev = null, used = 0;
      for (let col = 0; col < room.cols && left > 0; col++) {
        const order = Object.keys(q).filter((c) => q[c].length).sort((a, b) => q[b].length - q[a].length);
        let c = order.find((x) => x !== prev);
        if (!c) c = order[0];
        for (let row = 0; row < room.rows && q[c].length; row++) { grid[row][col] = q[c].shift().id; left--; used++; }
        prev = c;
      }
      out.push({ name: room.name, rows: room.rows, cols: room.cols, grid, used });
    }
    return { rooms: out, unseated: left };
  }

  function examRolls(students, classes) {
    const order = students.filter((s) => classes.includes(s.cls)).sort((a, b) => classes.indexOf(a.cls) - classes.indexOf(b.cls) || a.roll - b.roll);
    const m = {}; order.forEach((s, i) => (m[s.id] = 1001 + i)); return m;
  }

  function weekday(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const wd = new Date(y, m - 1, d).getDay(); // 0 Sun
    return wd === 0 ? -1 : wd - 1;
  }

  function duties(sch, tt, exam, seatPlan) {
    const tg = teacherGrid(sch, tt);
    const P = sch.periods;
    const count = {}; sch.teachers.forEach((t) => (count[t.id] = 0));
    const lastRoom = {};
    const roomsUsed = seatPlan.rooms.filter((r) => r.used > 0);
    const out = [];
    exam.dates.forEach((dt, di) => {
      const day = weekday(dt.date);
      const row = { date: dt.date, subject: dt.subject, from: dt.from, to: dt.to, day, rooms: [], reserve: [], short: 0, note: "" };
      if (day < 0) { row.note = "This date is a Sunday."; out.push(row); return; }
      if (day >= sch.days) { row.note = "No school on this day in the time table."; out.push(row); return; }
      const subjTeachers = new Set(sch.load.filter((l) => l.s === dt.subject && exam.classes.includes(l.c)).map((l) => l.t));
      const eligible = sch.teachers.filter((t) => {
        if (subjTeachers.has(t.id)) return false;
        for (let p = dt.from; p <= dt.to; p++) {
          const x = tg[t.id][day * P + p];
          if (x && !exam.classes.includes(x.c)) return false; // teaching a class that is not in the exam
        }
        return true;
      }).map((t) => t.id);
      const taken = new Set();
      const pickOne = (room) => {
        const c = eligible.filter((t) => !taken.has(t)).sort((a, b) => count[a] - count[b] || (lastRoom[a] === room) - (lastRoom[b] === room) || hash(a + di) - hash(b + di));
        const t = c[0]; if (!t) return null;
        taken.add(t); count[t]++; lastRoom[t] = room; return t;
      };
      for (const r of roomsUsed) {
        const need = r.used > 30 ? 2 : 1;
        const list = [];
        for (let i = 0; i < need; i++) { const t = pickOne(r.name); if (t) list.push(t); else row.short++; }
        row.rooms.push({ name: r.name, used: r.used, inv: list });
      }
      const res = pickOne("reserve"); if (res) row.reserve.push(res);
      out.push(row);
    });
    return { rows: out, count };
  }

  /* ---------- fees ---------- */
  function academicMonths(startYear) {
    const out = [];
    for (let i = 0; i < 12; i++) { const m = (3 + i) % 12; const y = startYear + (3 + i >= 12 ? 1 : 0); out.push(y + "-" + String(m + 1).padStart(2, "0")); }
    return out;
  }
  function monthLabel(key, hi) { const [y, m] = key.split("-").map(Number); return (hi ? MONTHS_HI[m - 1] : MONTHS[m - 1]) + " " + y; }
  function sampleFees(students, months, upto) {
    const pay = {};
    let rc = 1;
    const idx = months.indexOf(upto);
    months.forEach((mk, mi) => {
      if (mi > idx) return;
      for (const s of students) {
        const h = hash(s.id + mk);
        const late = mi === idx ? h < 0.55 : mi === idx - 1 ? h < 0.86 : h < 0.97;
        if (!late) continue;
        const [y, m] = mk.split("-").map(Number);
        const day = 3 + Math.floor(hash(mk + s.id) * 12);
        (pay[s.id] = pay[s.id] || {})[mk] = { r: rc++, d: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
      }
    });
    return { pay, next: rc };
  }
  function feeFor(fees, cls) { const lvl = String(cls).replace(/[^0-9]/g, ""); return Number(fees.byLevel[lvl] != null ? fees.byLevel[lvl] : fees.byLevel.default || 0); }
  function dues(fees, months, student, upto) {
    const list = [];
    for (const mk of months) {
      if (mk > upto) break;
      if (!(fees.pay[student.id] && fees.pay[student.id][mk])) list.push(mk);
    }
    return { months: list, amount: list.length * feeFor(fees, student.cls) };
  }

  /* ---------- dates ---------- */
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function niceDate(s, hi) {
    const [y, m, d] = s.split("-").map(Number);
    const wd = new Date(y, m - 1, d).getDay();
    const en = ["Sunday", ...DAYS_FULL][wd], h = ["रविवार", ...DAYS_HI][wd];
    return hi ? `${h}, ${d} ${MONTHS_HI[m - 1]} ${y}` : `${en.slice(0, 3)}, ${d} ${MONTHS[m - 1]} ${y}`;
  }

  const api = { SUBJECTS, DAYS, DAYS_FULL, DAYS_HI, MONTHS, MONTHS_HI, rng, hash, clone, sampleSchool, sampleStudents, periodTimes, checkLoad, generate, teacherGrid, clashes, arrange, seating, examRolls, weekday, duties, academicMonths, monthLabel, sampleFees, feeFor, dues, todayStr, niceDate, subjName };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Core = api;
})(typeof window !== "undefined" ? window : globalThis);
