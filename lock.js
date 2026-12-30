/* School Saathi — PIN lock (only for this phone/browser). */
(function () {
  const KEY = "schoolSaathi:pin";
  const SESSION = "schoolSaathi:unlocked";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const sess = {
    get() { try { return sessionStorage.getItem(SESSION) === "1"; } catch (e) { return false; } },
    set(v) { try { v ? sessionStorage.setItem(SESSION, "1") : sessionStorage.removeItem(SESSION); } catch (e) {} }
  };

  async function hash(pin, salt) {
    const data = new TextEncoder().encode(salt + ":" + pin);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 0; for (const c of data) h = (h * 31 + c) | 0; return "x" + h; // very old browsers
  }
  function saved() { try { return JSON.parse(store.get(KEY) || "null"); } catch (e) { return null; } }

  const css = document.createElement("style");
  css.textContent = `
  body.ss-locked{overflow:hidden}
  body.ss-locked header.top .tabs, body.ss-locked main, body.ss-locked #save, body.ss-locked #schoolLine, body.ss-locked #ssBtns{visibility:hidden}
  #ssLock{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:16px;
    background:light-dark(rgba(246,247,253,.97),rgba(14,19,48,.97))}
  #ssLock[hidden]{display:none}
  #ssLock .box{width:min(380px,100%);background:var(--paper,#fff);color:var(--ink,#151a3b);border:1px solid var(--line,#dfe3f2);
    border-radius:18px;padding:24px 20px;box-shadow:0 10px 40px rgba(20,30,80,.18);text-align:center}
  #ssLock h2{font-size:26px;margin:0 0 4px}
  #ssLock p{margin:4px 0 14px;color:var(--muted,#575d80);font-size:15px}
  #ssLock input{font:inherit;font-size:28px;letter-spacing:.5em;text-align:center;width:100%;min-height:56px;
    border:2px solid var(--line,#dfe3f2);border-radius:12px;background:transparent;color:inherit;padding:6px 0 6px .5em}
  #ssLock input:focus{outline:3px solid var(--focus,#d23a22);outline-offset:1px;border-color:transparent}
  #ssLock .err{color:var(--red,#d23a22);min-height:1.5em;font-size:15px;margin:8px 0 4px}
  #ssLock .go{width:100%;min-height:48px;border:0;border-radius:999px;background:var(--blue,#2340c4);color:#fff;font:inherit;font-weight:600;font-size:17px;cursor:pointer;margin-top:6px}
  #ssLock .link{background:none;border:0;color:var(--muted,#575d80);text-decoration:underline;font:inherit;font-size:14px;margin-top:12px;min-height:40px;cursor:pointer}
  .ss-hbtn{border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:4px 12px;font:inherit;font-size:14px;min-height:34px;cursor:pointer;white-space:nowrap}
  `;
  document.head.appendChild(css);

  const ov = document.createElement("div");
  ov.id = "ssLock"; ov.hidden = true;
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  ov.innerHTML = `<form class="box" autocomplete="off">
    <div aria-hidden="true" style="font-size:40px;line-height:1">🔒</div>
    <h2 id="ssT">School Saathi</h2>
    <p id="ssM"></p>
    <input id="ssPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN">
    <input id="ssPin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN dobara" style="margin-top:10px" hidden>
    <div class="err" id="ssE" role="alert"></div>
    <button class="go" id="ssGo" type="submit">Kholein</button>
    <button class="link" id="ssAlt" type="button"></button>
  </form>`;

  let mode = "unlock"; // unlock | set | change-old
  let tries = 0, waitUntil = 0;
  const $ = (id) => ov.querySelector("#" + id);

  function show(m) {
    mode = m;
    document.body.classList.add("ss-locked");
    ov.hidden = false;
    $("ssPin").value = ""; $("ssPin2").value = ""; $("ssE").textContent = "";
    $("ssPin2").hidden = m !== "set";
    if (m === "set") {
      $("ssT").textContent = "PIN banaiye";
      $("ssM").textContent = "4 se 8 ank ka PIN chuniye. App kholne par yahi PIN maanga jayega. Ise yaad rakhiye.";
      $("ssPin").placeholder = "Naya PIN"; $("ssPin2").placeholder = "Dobara";
      $("ssGo").textContent = "PIN save karein";
      $("ssAlt").textContent = saved() ? "Rehne dein" : "Abhi nahi (bina PIN ke chalayein)";
    } else if (m === "change-old") {
      $("ssT").textContent = "PIN badlein";
      $("ssM").textContent = "Pehle purana PIN daaliye.";
      $("ssPin").placeholder = "Purana PIN";
      $("ssGo").textContent = "Aage";
      $("ssAlt").textContent = "Rehne dein";
    } else {
      $("ssT").textContent = "School Saathi";
      $("ssM").textContent = "PIN daal kar kholiye.";
      $("ssPin").placeholder = "PIN";
      $("ssGo").textContent = "Kholein";
      $("ssAlt").textContent = "PIN bhool gaye?";
    }
    setTimeout(() => $("ssPin").focus(), 50);
  }
  function hide() { ov.hidden = true; document.body.classList.remove("ss-locked"); drawHeader(); }

  async function submit(e) {
    e.preventDefault();
    const p = $("ssPin").value.trim();
    if (!/^\d{4,8}$/.test(p)) { $("ssE").textContent = "PIN mein 4 se 8 ank hone chahiye."; return; }
    if (mode === "set") {
      if (p !== $("ssPin2").value.trim()) { $("ssE").textContent = "Dono PIN ek jaise nahi hain."; return; }
      const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      store.set(KEY, JSON.stringify({ salt, h: await hash(p, salt) }));
      store.del("schoolSaathi:pinAsked");
      sess.set(true); hide(); toast("PIN save ho gaya. Agli baar app kholne par PIN maanga jayega.");
      return;
    }
    if (Date.now() < waitUntil) { $("ssE").textContent = "Thodi der ruk kar dobara try kariye."; return; }
    const s = saved();
    if (!s) { sess.set(true); hide(); return; }
    if (await hash(p, s.salt) === s.h) {
      tries = 0;
      if (mode === "change-old") { show("set"); return; }
      sess.set(true); hide();
    } else {
      tries++;
      $("ssPin").value = "";
      if (tries >= 5) { waitUntil = Date.now() + 30000; tries = 0; $("ssE").textContent = "5 baar galat PIN. 30 second baad try kariye."; }
      else $("ssE").textContent = "PIN galat hai.";
    }
  }
  function alt() {
    if (mode === "set") { if (!saved()) store.set("schoolSaathi:pinAsked", "1"); sess.set(true); hide(); return; }
    if (mode === "change-old") { hide(); return; }
    // forgot PIN
    const ok = confirm("PIN bhool gaye?\n\nPIN wapas nahi mil sakta. Naya PIN banane ke liye is phone/browser ka School Saathi ka SAARA data (time table, teachers, fees, exam) mita diya jayega.\n\nKya aap sab data mitana chahte hain?");
    if (!ok) return;
    try { Object.keys(localStorage).filter((k) => k.startsWith("schoolSaathi:")).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
    sess.set(false);
    location.reload();
  }
  ov.querySelector("form").addEventListener("submit", submit);
  $("ssAlt").addEventListener("click", alt);

  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.classList.add("on");
    setTimeout(() => t.classList.remove("on"), 3500);
  }

  function drawHeader() {
    const chip = document.getElementById("save");
    if (!chip) return;
    let box = document.getElementById("ssBtns");
    if (!box) { box = document.createElement("span"); box.id = "ssBtns"; box.style.cssText = "display:inline-flex;gap:6px;flex-wrap:wrap"; chip.after(box); }
    const has = !!saved();
    box.innerHTML = has
      ? `<button class="ss-hbtn" type="button" data-ss="lock">🔒 Lock</button><button class="ss-hbtn" type="button" data-ss="change">PIN badlein</button><button class="ss-hbtn" type="button" data-ss="off">PIN hatayein</button>`
      : `<button class="ss-hbtn" type="button" data-ss="set">🔒 PIN lagayein</button>`;
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ss]");
    if (!b) return;
    const a = b.dataset.ss;
    if (a === "lock") { sess.set(false); show("unlock"); }
    else if (a === "change") show("change-old");
    else if (a === "set") show("set");
    else if (a === "off") {
      const p = prompt("PIN hatane ke liye apna PIN daaliye:");
      if (p == null) return;
      const s = saved();
      if (s && await hash(String(p).trim(), s.salt) === s.h) { store.del(KEY); store.set("schoolSaathi:pinAsked", "1"); drawHeader(); toast("PIN hata diya. Ab app bina PIN ke khulega."); }
      else alert("PIN galat hai.");
    }
  });

  function start() {
    document.body.appendChild(ov);
    if (saved()) { if (sess.get()) drawHeader(); else show("unlock"); }
    else if (!store.get("schoolSaathi:pinAsked")) show("set");
    else drawHeader();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
