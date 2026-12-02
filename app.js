"use strict";
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");
const H = Object.fromEntries(HEROES.map(h => [h.n, h]));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROMAN = ["I", "II", "III", "IV", "V"];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const actOf = n => ACTS.find(a => a.heroes.includes(n));
const col = h => actOf(h.n).color;
const label = h => h.tag ? `${h.name} (${h.tag})` : h.name;
const years = h => { const s = h.start.slice(0, 4), e = h.end.slice(0, 4); return s === e ? s : `${s}–${e}`; };
const fmtDate = iso => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const days = h => Math.round((Date.parse(h.end) - Date.parse(h.start)) / 864e5);
const initials = h => h.name.split(" ").map(w => w[0]).join("");
const ult = h => h.abilities[h.abilities.length - 1];

/* ================= save state ================= */
const SAVE = "commanders.v1";
const fresh = () => ({ xp: 0, mastery: {}, cleared: [], best: {}, done: {}, helpSeen: {}, sfx: true, bestStreak: 0,
  tourHome: false, tourAct: false, gauntlet: false, unlockAll: false, flashSeen: {}, watched: {} });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE)) || {}); } catch { S = fresh(); }
const save = () => localStorage.setItem(SAVE, JSON.stringify(S));
const unlocked = id => id === 1 || S.unlockAll || S.cleared.includes(id - 1);
const allCleared = () => ACTS.every(a => S.cleared.includes(a.id));
const M = n => S.mastery[n] || 0;
const addM = (n, d, cap = 100) => { const cur = M(n); S.mastery[n] = Math.max(0, d > 0 ? Math.max(cur, Math.min(cap, cur + d)) : cur + d); };
const pipsOf = n => [25, 60, 90].filter(t => M(n) >= t).length;
const markDone = (mode, id) => { S.done[mode + id] = true; save(); };

/* ================= steps / modes ================= */
const STEPS = [
  { k: "flash", icon: "🃏", name: "Training", what: "Fact flashcards", desc: "Read a fact, guess the president, flip to check. Then name everything each one did." },
  { k: "match", icon: "⚡", name: "Lane Clear", what: "Matching game", desc: "Match presidents to dates, abilities and numbers. Beat the clock." },
  { k: "quiz", icon: "🎯", name: "Skirmish", what: "10-question quiz", desc: "Correct answers in a row build a combo for bonus XP." },
  { k: "boss", icon: "💀", name: "Boss Battle", what: "3-phase boss fight", desc: "Break its shield, survive the barrage, finish it off. Win to unlock the next Act." },
];
function nextStep() {
  for (const a of ACTS) {
    if (!unlocked(a.id)) break;
    if (S.cleared.includes(a.id) && STEPS.every(s => S.done[s.k + a.id])) continue;
    const s = STEPS.find(s => !S.done[s.k + a.id]) || STEPS[3];
    if (!S.cleared.includes(a.id) || !S.done[s.k + a.id]) return { act: a, step: s };
  }
  if (allCleared() && !S.gauntlet) return { gauntlet: true };
  return { ranked: true };
}

/* ================= ranks & xp ================= */
const RANKS = [
  [0, "Rookie", "🔰"], [150, "Recruit", "🎖️"], [400, "Operative", "⚔️"], [800, "Veteran", "🛡️"],
  [1400, "Elite", "💠"], [2200, "Champion", "🏆"], [3300, "Legend", "👑"], [5000, "Mythic", "🐉"],
];
const rankIdx = xp => RANKS.reduce((r, x, i) => (xp >= x[0] ? i : r), 0);
function addXP(n) {
  const before = rankIdx(S.xp);
  S.xp += Math.max(0, Math.round(n));
  save();
  const after = rankIdx(S.xp);
  return after > before ? RANKS[after] : null;
}

/* ================= sound fx ================= */
let AC;
function tone(freqs, dur = 0.08, type = "square", vol = 0.045) {
  if (!S.sfx) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    freqs.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * dur;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.8);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur * 2);
    });
  } catch (e) { /* no audio */ }
}
const SFX = {
  tap: () => tone([700], 0.03, "square", 0.025),
  flip: () => tone([440, 620], 0.04, "triangle", 0.05),
  good: () => tone([523, 784, 1046], 0.065),
  bad: () => { tone([190, 120], 0.12, "sawtooth", 0.05); navigator.vibrate && navigator.vibrate(120); },
  win: () => tone([523, 659, 784, 1046, 1318, 1568], 0.09, "square", 0.05),
  lose: () => tone([400, 300, 200, 120], 0.15, "sawtooth", 0.05),
};

/* ================= ui bits ================= */
let timers = [];
const every = (fn, ms) => timers.push(setInterval(fn, ms));
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const stopTimers = () => { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; };

function toast(msg, ms = 2200) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms);
}
function floater(text, miss = false) {
  const f = document.createElement("div"); f.className = "floater" + (miss ? " miss" : ""); f.textContent = text;
  document.body.appendChild(f); setTimeout(() => f.remove(), 950);
}
const go = h => { SFX.tap(); location.hash = "#/" + h; };

function topbar(title, back, { right, help } = {}) {
  return `<div class="topbar">
    <button class="back" data-back="${back}" aria-label="Back"><span>‹</span><small>Back</small></button>
    <div class="title">${title}</div>
    ${right != null ? right : `<span class="chip gold">⭐ ${S.xp} XP</span>`}
    ${help ? `<button class="helpbtn" data-help="${help}" aria-label="How to play this mode">?</button>` : ""}
  </div>`;
}
function navbar(active) {
  const items = [["", "🏠", "Home"], ["codex", "📖", "Codex"], ["ranked", "🎯", "Ranked"], ["help", "❓", "Help"], ["settings", "⚙️", "Settings"]];
  return `<nav class="navbar">${items.map(([k, i, l]) => `<button data-nav="${k}" class="${k === active ? "on" : ""}"><b>${i}</b><span>${l}</span></button>`).join("")}</nav>`;
}
function bindCommon() {
  $$("[data-back]").forEach(b => b.onclick = () => go(b.dataset.back));
  $$("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  $$("[data-hero]").forEach(b => b.onclick = () => { SFX.flip(); showHero(+b.dataset.hero); });
  $$("[data-help]").forEach(b => b.onclick = () => { SFX.tap(); showModeHelp(b.dataset.help); });
  $$("[data-nav]").forEach(b => b.onclick = () => b.dataset.nav === "help" ? (SFX.tap(), showHow()) : go(b.dataset.nav));
}
const hex = (h, lg) => `<div class="hex ${lg ? "lg" : ""}" style="--c:${col(h)}">${initials(h)}<small>#${h.n}</small></div>`;
const pipsHtml = n => `<div class="mp">${[0, 1, 2].map(i => `<i class="${i < pipsOf(n) ? "on" : ""}"></i>`).join("")}</div>`;

function heroHeader(h) {
  return `<div class="hc-top">${hex(h, true)}<div class="who">
    <div class="nm">${h.name}${h.tag ? ` <span style="font-size:13px;color:var(--dim)">(${h.tag})</span>` : ""}</div>
    <div class="nick">“${h.nick}”</div><span class="fac">🏛️ Party: ${h.faction}</span></div></div>`;
}
function heroStats(h) {
  return `<div class="stats">
    <div class="stat"><div class="k">🔢 President #</div><div class="v">${h.n}</div></div>
    <div class="stat"><div class="k">⏳ Days in office</div><div class="v">${days(h).toLocaleString()}</div></div>
    <div class="stat wide"><div class="k">📅 In office</div><div class="v">${fmtDate(h.start)} – ${fmtDate(h.end)}</div></div></div>`;
}
function heroAbilities(h, hi) {
  return `<div class="ab-head">⚔️ Abilities: what they did as president</div>` + h.abilities.map((a, i) => {
    const u = i === h.abilities.length - 1;
    return `<div class="ab ${u ? "ult" : ""} ${a === hi ? "hl" : ""}"><div class="key">${u ? "ULT" : i + 1}</div><div><div class="t">${a[0]}</div><div class="d">${a[1]}</div>${a === hi ? `<div class="hl-tag">👈 This card’s fact</div>` : ""}</div></div>`;
  }).join("") + `<div class="passive"><b>💡 Passive · Fun Fact</b>${h.passive}</div>`;
}
function masteryRow(h) {
  const names = ["Unranked", "Bronze", "Silver", "Gold"];
  return `<div class="mastery-row"><span>🏅 Mastery: <b style="color:var(--c)">${names[pipsOf(h.n)]}</b></span><div class="bar"><i style="width:${M(h.n)}%"></i></div></div>`;
}
function overlay(html, cls = "") {
  const o = document.createElement("div"); o.className = "overlay";
  o.innerHTML = `<div class="herocard ${cls}">${html}</div>`;
  o.onclick = e => { if (e.target === o || e.target.closest(".close,[data-close]")) o.remove(); };
  document.body.appendChild(o);
  return o;
}
function showHero(n) {
  const h = H[n];
  const o = overlay(`<button class="close" aria-label="Close">✕</button>${heroHeader(h)}${filmButton(n)}${heroStats(h)}${heroAbilities(h)}${masteryRow(h)}
    <button class="btn" style="margin-top:14px" data-close>✕ Close card</button>`);
  $(".herocard", o).style.setProperty("--c", col(h));
  bindFilmButtons(o);
}

/* ================= films ================= */
// films/manifest.json lists one short film per president (made separately). Missing manifest = no film buttons.
const FILMS = {};
const FILM_XP = 15;
const filmFor = n => FILMS[n];
fetch("films/manifest.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(m => {
  const list = Array.isArray(m) ? m : (m && (m.films || m.items)) || [];
  for (const f of list) {
    const n = +(f.number ?? f.n); if (!H[n] || f.demo) continue;   // demo renders never show in the game
    const dir = f.dir || `films/${String(n).padStart(2, "0")}-${f.slug}`;
    const at = (v, d) => (v ? (/^(https?:|films\/)/.test(v) ? v : `${dir}/${v.replace(/^.*\//, "")}`) : `${dir}/${d}`);
    FILMS[n] = { video: at(f.video || f.film, "film.mp4"), poster: at(f.poster, "poster.jpg"),
      captions: f.captions === null ? null : at(f.captions, "captions.vtt"), duration: f.duration };
  }
  if (Object.keys(FILMS).length && /^#\/?codex/.test(location.hash)) renderCodex();
}).catch(() => {});
function filmButton(n) {
  if (!filmFor(n)) return "";
  const seen = S.watched[n];
  return `<button class="btn primary filmbtn" data-film="${n}">🎬 Watch the film${seen ? " · seen ✅" : ` · +${FILM_XP} XP`}</button>`;
}
function bindFilmButtons(root) { $$("[data-film]", root).forEach(b => b.onclick = e => { e.stopPropagation(); SFX.tap(); playFilm(+b.dataset.film); }); }
function playFilm(n) {
  const f = filmFor(n), h = H[n]; if (!f) return;
  const o = document.createElement("div"); o.className = "overlay filmview";
  o.innerHTML = `<div class="filmbox" style="--c:${col(h)}">
      <div class="filmtop"><span>#${h.n} · ${label(h)}</span><button class="close" aria-label="Close film">✕</button></div>
      <video controls playsinline preload="metadata" poster="${f.poster}">
        <source src="${f.video}" type="video/mp4">
        ${f.captions ? `<track kind="captions" src="${f.captions}" srclang="en" label="English">` : ""}
      </video></div>`;
  const v = $("video", o);
  const close = () => { v.pause(); o.remove(); };
  o.onclick = e => { if (e.target === o || e.target.closest(".close")) close(); };
  v.onended = () => {
    if (!S.watched[n]) { S.watched[n] = true; const up = addXP(FILM_XP); toast(up ? `${up[2]} ${up[1]}!` : `🎬 +${FILM_XP} XP`); floater(`+${FILM_XP}`); }
    $$(`[data-film="${n}"]`).forEach(b => b.textContent = "🎬 Watch the film · seen ✅");
  };
  v.onerror = () => toast("🎬 This film couldn’t load");
  document.body.appendChild(o);
  v.play().catch(() => {});
}
const closeOverlays = () => $$(".overlay").forEach(o => o.remove());

/* ================= help ================= */
const MODE_HELP = {
  flash: { icon: "🃏", title: "Training · Flashcards", steps: [
    ["📜", "Each card shows <b>something a president did</b>. Guess who it was."],
    ["👆", "<b>Tap the card</b> to flip it. You’ll see who it was and everything they did, with that card’s fact highlighted."],
    ["✅", "Be honest: tap <b>I knew it</b> or <b>I missed it</b>. Missed cards come back later."],
    ["🏆", "After every fact is cleared, the <b>final round</b> shows each president’s name. Try to name <b>all</b> the things they did, then flip to check."]] },
  match: { icon: "⚡", title: "Lane Clear · Matching", steps: [
    ["👆", "Tap a <b>president</b> on the left, then tap the thing that matches on the right."],
    ["🌊", "4 waves: <b>dates</b>, <b>abilities</b>, <b>president numbers</b>, then <b>ULTs</b>."],
    ["⏱️", "The clock is running. Faster with no mistakes means more XP and a better grade."],
    ["🔥", "Matches in a row build a combo."]] },
  quiz: { icon: "🎯", title: "Skirmish · Quiz", steps: [
    ["❓", "Read the question and tap <b>A, B, C or D</b>."],
    ["📖", "After each answer you’ll see the correct answer and why. Then tap <b>Next</b>."],
    ["🔥", "Correct answers in a row build a <b>combo multiplier</b>, up to x3 XP."],
    ["🔁", "Presidents you miss show up more often, and a couple of questions review earlier Acts."]] },
  ranked: { icon: "🏆", title: "Ranked Match", steps: [
    ["🎯", "15 quiz questions mixed from <b>every Act you’ve unlocked</b>."],
    ["📈", "This is the best way to review everything at once. Try to beat your best score."]] },
  boss: { icon: "💀", title: "Boss Battle", steps: [
    ["🛡️", "<b>Phase 1, Shield Break:</b> tap the presidents in the order they served."],
    ["⚡", "<b>Phase 2, Ability Barrage:</b> name who did each thing before the boss’s attack bar fills. Answer fast for a <b>CRIT</b>."],
    ["🔥", "<b>Phase 3, Final Stand:</b> dates, numbers and turn order until the boss’s HP hits zero."],
    ["❤️", "Mistakes and slow answers cost a life. You have <b>3 lives</b>, and clearing a phase heals 1."],
    ["🔓", "Win to <b>unlock the next Act</b>. If you lose, you’ll see what to study."]] },
  gauntlet: { icon: "👑", title: "Final Boss · The Chronarch", steps: [
    ["🛡️", "Phase 1: tap <b>all 25 presidents</b> in order, from #1 Washington to #25 McKinley."],
    ["⚡", "Phases 2 and 3: clues, dates and numbers from all 25, against the clock."],
    ["❤️", "You have <b>5 lives</b>. Grover Cleveland appears twice: his 1st term (#22) and his 2nd term (#24)."]] },
};
function showModeHelp(k, onClose) {
  const m = MODE_HELP[k];
  const o = overlay(`<button class="close" aria-label="Close">✕</button>
    <div class="help-icon">${m.icon}</div><h2 style="font-size:22px;text-align:center;margin-bottom:12px">${m.title}</h2>
    ${m.steps.map(([i, t]) => `<div class="help-step"><span>${i}</span><div>${t}</div></div>`).join("")}
    <button class="btn primary" style="margin-top:14px" data-close>👍 Got it, let’s play</button>`);
  o.style.setProperty("--c", "var(--gold)");
  if (onClose) new MutationObserver((_, obs) => { if (!o.isConnected) { obs.disconnect(); onClose(); } }).observe(document.body, { childList: true });
}
function firstHelp(k) { if (!S.helpSeen[k]) { S.helpSeen[k] = true; save(); showModeHelp(k); } }

function showHow() {
  overlay(`<button class="close" aria-label="Close">✕</button>
    <h2 style="font-size:24px;margin-bottom:10px">❓ How COMMANDERS works</h2>
    <div class="howto">
      <p>Learn the <b>first 25 U.S. presidents</b>: their order, their dates in office, and the biggest things they did.</p>
      <div class="help-step"><span>🦸</span><div>Each president is a <b>hero</b>. Their <b>abilities</b> are major actions or events from their time in office. Their <b>ULT</b> is their biggest impact.</div></div>
      <div class="help-step"><span>🗺️</span><div>The <b>campaign</b> has 5 Acts of 5 presidents. Each Act has 4 steps: 🃏 Training, ⚡ Lane Clear, 🎯 Skirmish and 💀 Boss.</div></div>
      <div class="help-step"><span>🔓</span><div>Beat an Act’s <b>Boss</b> to unlock the next Act. Clear all 5 to unlock the <b>Final Boss</b>.</div></div>
      <div class="help-step"><span>⭐</span><div>Earn <b>XP</b> to rank up from Rookie to Mythic. Get questions right to raise each hero’s <b>mastery</b>: Bronze, then Silver, then Gold.</div></div>
      <div class="help-step"><span>▶️</span><div>Not sure what to do? Tap the <b>Next up</b> button on the home screen.</div></div>
      <div class="help-step"><span>💾</span><div>Progress is saved automatically on this device.</div></div>
    </div>
    <div class="row2" style="margin-top:12px"><button class="btn" data-tour>🧭 Replay tour</button><button class="btn primary" data-close>👍 Got it</button></div>`);
  $("[data-tour]").onclick = () => { closeOverlays(); if (location.hash.replace(/^#\/?/, "") !== "") { S.tourHome = false; save(); go(""); } else startTour(HOME_TOUR, "tourHome"); };
}

/* ================= guided tour ================= */
const HOME_TOUR = [
  { title: "👋 Welcome to COMMANDERS", text: "Learn the first 25 U.S. presidents by playing. This quick tour shows you around. It takes 30 seconds." },
  { sel: ".rankcard", title: "⭐ Your rank", text: "Everything you do earns XP. Fill the bar to rank up, from Rookie all the way to Mythic." },
  { sel: "[data-continue]", title: "▶️ Next up", text: "Not sure what to do? This button always takes you to your next step." },
  { sel: '.act[data-act="1"]', title: "🗺️ The campaign", text: "5 Acts with 5 presidents each. Start with Act I. Beat its Boss to unlock Act II, and so on." },
  { sel: ".act .pips", title: "📊 Act progress", text: "These bars light up as you master each president in the Act." },
  { sel: ".navbar", title: "🧭 Navigation", text: "Home, the Hero Codex (every president card), Ranked review, Help and Settings are always down here." },
  { title: "🚀 You’re ready", text: "Tap <b>Next up</b> to start Act I with Training flashcards. Good luck, Commander!" },
];
const ACT_TOUR = [
  { sel: ".roster", title: "🦸 Your roster", text: "These are the 5 presidents in this Act. Tap any of them to open their full card." },
  { sel: ".steps", title: "📋 4 steps, in order", text: "Training, then Lane Clear, then Skirmish, then Boss. Finished steps get a ✓, and the ⭐ NEXT tag shows what’s up next." },
  { sel: '[data-step="boss"]', title: "💀 The Boss", text: "Put all 5 presidents in order to beat the Act and unlock the next one." },
  { sel: ".back", title: "‹ Back", text: "Back takes you up one screen. In every game, the <b>?</b> button explains how to play." },
];
function startTour(steps, flag) {
  let i = 0;
  const veil = document.createElement("div"); veil.className = "tour-veil";
  veil.innerHTML = `<div class="tour-hole"></div><div class="tour-tip"></div>`;
  document.body.appendChild(veil);
  const hole = $(".tour-hole", veil), tip = $(".tour-tip", veil);
  const end = () => { veil.remove(); window.removeEventListener("resize", place); if (flag) { S[flag] = true; save(); } };
  function place() {
    const s = steps[i], el = s.sel && $(s.sel);
    tip.innerHTML = `<div class="tt-count">Step ${i + 1} of ${steps.length}</div><h3>${s.title}</h3><p>${s.text}</p>
      <div class="tt-btns"><button class="tt-skip">Skip tour</button>
      ${i ? `<button class="btn tt-prev">‹ Back</button>` : ""}<button class="btn primary tt-next">${i === steps.length - 1 ? "✓ Done" : "Next ›"}</button></div>`;
    $(".tt-skip", tip).onclick = () => { SFX.tap(); end(); };
    $(".tt-next", tip).onclick = () => { SFX.tap(); i++; i < steps.length ? show() : end(); };
    const p = $(".tt-prev", tip); if (p) p.onclick = () => { SFX.tap(); i--; show(); };
    const th = tip.offsetHeight;
    if (!el) {
      hole.style.cssText = `top:50%;left:50%;width:0;height:0;`;
      tip.style.top = Math.max(16, (innerHeight - th) / 2) + "px"; return;
    }
    const r = el.getBoundingClientRect(), pad = 6;
    hole.style.cssText = `top:${r.top - pad}px;left:${r.left - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;`;
    tip.style.top = (r.bottom + th + 24 < innerHeight ? r.bottom + 14 : Math.max(12, r.top - th - 14)) + "px";
  }
  function show() {
    const s = steps[i], el = s.sel && $(s.sel);
    if (el && getComputedStyle(el).position !== "fixed") el.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(place, el ? 380 : 0);
  }
  window.addEventListener("resize", place);
  show();
}

/* ================= home ================= */
function renderHome() {
  const ri = rankIdx(S.xp), r = RANKS[ri], nx = RANKS[ri + 1];
  const pct = nx ? ((S.xp - r[0]) / (nx[0] - r[0])) * 100 : 100;
  const ns = nextStep();
  let cont;
  if (ns.gauntlet) cont = { icon: "👑", t: "Final Boss: The Chronarch", d: "A 3-phase fight across all 25 presidents", to: "gauntlet" };
  else if (ns.ranked) cont = { icon: "🏆", t: "Ranked Match", d: "Everything cleared! Keep your skills sharp with a mixed review.", to: "ranked" };
  else cont = { icon: ns.step.icon, t: `Act ${ROMAN[ns.act.id - 1]} · ${ns.step.name}`, d: `${ns.step.what}: ${ns.act.name} (#${ns.act.heroes[0]}–#${ns.act.heroes[4]})`, to: `${ns.step.k}/${ns.act.id}` };
  app.innerHTML = `
    <div class="logo"><h1>Commanders</h1><p>Master Presidents #1 – #25</p></div>
    <div class="rankcard"><div class="rankbadge">${r[2]}</div><div class="rankinfo">
      <div class="rname">${r[1]}</div>
      <div class="sub">⭐ ${S.xp} XP${nx ? ` · ${nx[0] - S.xp} XP to ${nx[1]}` : " · MAX RANK"} · 🔥 Best combo ${S.bestStreak}</div>
      <div class="bar"><i style="width:${pct}%"></i></div></div></div>
    <button class="continue" data-continue data-go="${cont.to}"><span class="ico">${cont.icon}</span>
      <div><div class="k">▶ Next up</div><div class="t">${cont.t}</div><div class="d">${cont.d}</div></div><span class="chev">›</span></button>
    <div class="section-label">🗺️ Campaign · 5 Acts</div>
    ${ACTS.map(a => {
      const lk = !unlocked(a.id), cl = S.cleared.includes(a.id);
      const stepsDone = STEPS.filter(s => S.done[s.k + a.id]).length;
      return `<button class="act ${lk ? "locked" : ""} ${cl ? "cleared" : ""}" style="--c:${a.color}" data-act="${a.id}">
        <div class="num">${ROMAN[a.id - 1]}</div>
        <div class="meta"><div class="nm">${a.name}</div><div class="yr">Presidents #${a.heroes[0]}–#${a.heroes[4]} · ${a.sub}</div>
        <div class="pips">${a.heroes.map(n => `<i class="${pipsOf(n) >= 2 ? "on" : ""}"></i>`).join("")}<em>${lk ? "Locked" : `${stepsDone}/4 steps`}</em></div></div>
        <div class="state">${lk ? "🔒" : cl ? "✅" : "▶"}</div></button>`;
    }).join("")}
    <div class="section-label">🏆 Endgame</div>
    <button class="bigbtn" data-go="ranked"><span class="ico">🎯</span><div><div class="t">Ranked Match</div><div class="d">15 mixed questions from every unlocked Act${S.best.ranked != null ? ` · Best ${S.best.ranked}/15` : ""}</div></div><span class="chev">›</span></button>
    <button class="bigbtn ${allCleared() || S.unlockAll ? "" : "locked"}" data-gauntlet><span class="ico">${allCleared() || S.unlockAll ? "👑" : "🔒"}</span><div><div class="t">Final Boss: The Chronarch</div><div class="d">${allCleared() || S.unlockAll ? "A 3-phase fight across all 25 presidents" : "Clear all 5 Acts to unlock"}${S.gauntlet ? " · ✅ Beaten" : ""}</div></div><span class="chev">›</span></button>
    ${navbar("")}`;
  bindCommon();
  $$("[data-act]").forEach(b => b.onclick = () => {
    const id = +b.dataset.act;
    if (unlocked(id)) go("act/" + id); else { SFX.bad(); toast(`🔒 Beat Act ${ROMAN[id - 2]}'s Boss to unlock`); }
  });
  $("[data-gauntlet]").onclick = () => (allCleared() || S.unlockAll) ? go("gauntlet") : (SFX.bad(), toast("🔒 Clear all 5 Acts first"));
  if (!S.tourHome) setTimeout(() => startTour(HOME_TOUR, "tourHome"), 300);
}

/* ================= act hub ================= */
function renderAct(id) {
  const a = ACTS[id - 1], b = S.best;
  const nxt = STEPS.find(s => !S.done[s.k + id]);
  const best = k => k === "match" && b["match" + id] ? `🏁 Best time ${b["match" + id]}s` : k === "quiz" && b["quiz" + id] != null ? `🏁 Best ${b["quiz" + id]}/10` : k === "boss" && S.cleared.includes(id) ? "🏁 Cleared" : "";
  app.innerHTML = `${topbar(`Act ${ROMAN[id - 1]} · ${a.name}`, "")}
    <div style="--c:${a.color}">
      <div class="section-label" style="margin-top:4px">🦸 Roster · tap a president to open their card</div>
      <div class="roster">${a.heroes.map(n => `<button class="rhero" data-hero="${n}">${hex(H[n])}<div class="nm">${H[n].short}</div>${pipsHtml(n)}</button>`).join("")}</div>
      <div class="section-label">📋 Your 4 steps · do them in order</div>
      <div class="steps">${STEPS.map((s, i) => {
        const done = S.done[s.k + id], isNext = nxt && nxt.k === s.k;
        return `<button class="step ${done ? "done" : ""} ${isNext ? "next" : ""} ${s.k === "boss" ? "boss" : ""}" data-step="${s.k}" data-go="${s.k}/${id}">
          <span class="sn">${done ? "✓" : i + 1}</span><span class="ico">${s.icon}</span>
          <div class="info"><div class="t">${s.name}${isNext ? `<span class="tag">⭐ NEXT</span>` : ""}</div><div class="what">${s.what}</div><div class="d">${s.desc}</div>${best(s.k) ? `<div class="bst">${best(s.k)}</div>` : ""}</div>
          <span class="chev">›</span></button>`;
      }).join("")}</div>
    </div>${navbar("act")}`;
  bindCommon();
  if (!S.tourAct) setTimeout(() => startTour(ACT_TOUR, "tourAct"), 300);
}

/* ================= flashcards ================= */
function startFlash(id) {
  const a = ACTS[id - 1];
  let deck, nFacts, total, flipped, xp, knewFirst, missed;
  // Part 1: one card for EVERY fact (fact on front, president on back).
  // Part 2: once all facts are cleared, a review card for each president (name on front, full profile on back).
  const reset = () => {
    const facts = shuffle(a.heroes.flatMap(n => H[n].abilities.map(ab => [n, ab])));
    nFacts = facts.length;
    deck = facts.concat(shuffle(a.heroes).map(n => [n, null]));
    total = deck.length; flipped = false; xp = 0; knewFirst = 0; missed = new Map();
    draw();
  };
  const cleared = () => total - deck.length;

  function drawHero(n) {
    const h = H[n], i = a.heroes.length - deck.length + 1;
    app.innerHTML = `${topbar("🃏 Training", "act/" + id, { help: "flash" })}
      <div class="progress-dots">${Array.from({ length: total }, (_, k) => `<i class="${k < cleared() ? "done" : ""}"></i>`).join("")}<span>${cleared()}/${total}</span></div>
      <div class="flip ${flipped ? "flipped" : ""}" style="--c:${col(h)}"><div class="flip-inner">
        <div class="face front"><div class="fc-kind">📖 Hero review · ${i}/${a.heroes.length}</div>${hex(h, true)}<div class="big">${h.name}</div>
          <div style="color:var(--c);font-style:italic">“${h.nick}”</div>
          <div class="chip">President #${h.n}${h.tag ? " · " + h.tag : ""}</div>
          <div class="fc-challenge">🧠 Can you name all <b>${h.abilities.length}</b> things they did?</div>
          <div class="hint">Say them out loud, then tap to check</div></div>
        <div class="face rear">${heroHeader(h)}${heroStats(h)}${heroAbilities(h)}</div>
      </div></div>
      <div class="row2" style="${flipped ? "" : "visibility:hidden"}"><button class="btn bad" data-again>🔁 Not yet</button><button class="btn good" data-got>✅ Got it</button></div>`;
    bindCommon(); bindFlip();
    $("[data-again]").onclick = e => { e.stopPropagation(); SFX.tap(); deck.push(deck.shift()); flipped = false; draw(); scrollTo(0, 0); };
    $("[data-got]").onclick = e => { e.stopPropagation(); SFX.good(); deck.shift(); addM(n, 5, 40); xp += 3; floater("+3 XP"); flipped = false; draw(); scrollTo(0, 0); };
  }
  function bindFlip() {
    $(".flip").onclick = () => {
      const f = $(".flip"); if (f.classList.contains("turning")) return;
      flipped = !flipped; SFX.flip(); f.classList.add("turning");
      setTimeout(() => { f.classList.toggle("flipped", flipped); $(".row2").style.visibility = flipped ? "" : "hidden"; }, 160);
      setTimeout(() => f.classList.remove("turning"), 330);
    };
  }

  function draw() {
    if (!deck.length) return finish();
    const [n, fact] = deck[0], h = H[n];
    if (!fact) return drawHero(n);
    const isUlt = fact === ult(h), again = missed.has(fact[0]);
    app.innerHTML = `${topbar("🃏 Training", "act/" + id, { help: "flash" })}
      <div class="progress-dots">${Array.from({ length: total }, (_, i) => `<i class="${i < cleared() ? "done" : ""}"></i>`).join("")}<span>${cleared()}/${total} cards</span></div>
      <div class="flip ${flipped ? "flipped" : ""}" style="--c:${col(h)}"><div class="flip-inner">
        <div class="face front">
          <div class="fc-kind">${again ? "🔁 Try this one again" : isUlt ? "💥 Biggest impact" : "⚔️ Fact card"}</div>
          <div class="big" style="font-size:26px">Who did this?</div>
          <div class="clue fc-fact"><b>${fact[0]}</b><br>${fact[1]}</div>
          <div class="fc-pool">It’s one of: ${a.heroes.map(x => H[x].short).join(" · ")}</div>
          <div class="hint">🤔 Say your guess, then tap to flip</div>
        </div>
        <div class="face rear">
          <div class="fc-ask">It was <b>${h.short}</b>! Did you guess right?</div>
          ${heroHeader(h)}${heroStats(h)}${heroAbilities(h, fact)}
        </div>
      </div></div>
      <div class="row2" style="${flipped ? "" : "visibility:hidden"}"><button class="btn bad" data-again>❌ I missed it</button><button class="btn good" data-got>✅ I knew it</button></div>`;
    bindCommon(); bindFlip();
    $("[data-again]").onclick = e => {
      e.stopPropagation(); SFX.bad();
      const card = deck.shift(); missed.set(card[1][0], card);
      addM(n, -5); flipped = false;
      const heroAt = deck.findIndex(c => !c[1]); // missed facts come back before the hero review
      deck.splice(heroAt < 0 ? deck.length : heroAt, 0, card);
      toast("🔁 That card will come back later"); draw(); scrollTo(0, 0);
    };
    $("[data-got]").onclick = e => {
      e.stopPropagation(); SFX.good();
      const card = deck.shift();
      if (!missed.has(card[1][0])) { knewFirst++; xp += 5; floater("+5 XP"); } else floater("Got it now!");
      addM(n, 8, 40); flipped = false;
      if (deck.length && !deck[0][1]) toast("🏆 All facts cleared! Final round: name everything each hero did", 3200);
      draw(); scrollTo(0, 0);
    };
  }
  function finish() {
    const first = !S.flashSeen[id];
    S.flashSeen[id] = true; markDone("flash", id);
    const pct = knewFirst / nFacts;
    const grade = pct === 1 ? "S" : pct >= 0.8 ? "A" : pct >= 0.6 ? "B" : pct >= 0.4 ? "C" : "D";
    const gained = xp + (first ? 25 : 10);
    const up = addXP(gained);
    const review = [...missed.values()].map(([n, f]) => ({ q: `${f[0]}`, explain: `<div class="h">${label(H[n])} · #${n} · ${years(H[n])}</div>${f[1]}` }));
    results({ title: "Training Complete", grade,
      lines: [`🧠 Knew ${knewFirst} of ${nFacts} facts on the first try`, missed.size ? `🔁 ${missed.size} to review below` : "💯 Perfect, you knew every fact!"],
      xp: gained, rankUp: up, misses: review, again: () => reset(), againLabel: "🔁 Train again", back: "act/" + id, id, mode: "flash" });
  }
  reset();
  firstHelp("flash");
}

/* ================= match (Lane Clear) ================= */
function startMatch(id) {
  const a = ACTS[id - 1];
  const rounds = [
    { name: "📅 Dates", val: h => years(h) },
    { name: "⚔️ Abilities", val: h => pick(h.abilities)[0] },
    { name: "🔢 Numbers", val: h => "#" + h.n },
    { name: "💥 Ultimates", val: h => ult(h)[0] },
  ];
  let r = 0, secs = 0, mistakes = 0, combo = 0, matched = 0, xp = 0, sel = null, left, right, paused = !S.helpSeen.match;
  every(() => { if (paused || $(".overlay")) return; secs++; const t = $(".timer"); if (t) t.textContent = `⏱️ ${secs}s`; }, 1000);

  function setup() {
    const hs = shuffle(a.heroes).map(n => H[n]);
    left = hs.map(h => ({ n: h.n, text: h.short, side: "L" }));
    right = shuffle(hs.map(h => ({ n: h.n, text: rounds[r].val(h), side: "R" })));
    matched = 0; sel = null; draw();
  }
  function draw() {
    app.innerHTML = `${topbar("⚡ Lane Clear", "act/" + id, { right: `<span class="chip timer">⏱️ ${secs}s</span>`, help: "match" })}
      <div class="hud"><span class="chip">Wave ${r + 1}/${rounds.length} · ${rounds[r].name}</span><span class="combo ${combo >= 3 ? "hot" : ""}">${combo >= 2 ? `🔥 COMBO x${combo}` : ""}</span></div>
      <div class="instr">👆 Tap a <b>president</b>, then tap the <b>${rounds[r].name.split(" ")[1].toLowerCase().replace(/s$/, "")}</b> that goes with them.</div>
      <div class="match"><div class="col"><div class="colhead">Presidents</div>${left.map((t, i) => `<button class="tile hero" style="--c:${col(H[t.n])}" data-s="L" data-i="${i}">${t.text}</button>`).join("")}</div>
      <div class="col"><div class="colhead">${rounds[r].name}</div>${right.map((t, i) => `<button class="tile" data-s="R" data-i="${i}">${t.text}</button>`).join("")}</div></div>
      <div class="instr" style="text-align:center;margin-top:12px">❌ Mistakes: <b class="mk">${mistakes}</b></div>`;
    bindCommon();
    $$(".tile").forEach(el => el.onclick = () => tap(el));
  }
  function tap(el) {
    const item = (el.dataset.s === "L" ? left : right)[+el.dataset.i];
    if (item.done) return;
    if (!sel || sel.item.side === item.side) {
      $$(".tile.sel").forEach(x => x.classList.remove("sel"));
      sel = { item, el }; el.classList.add("sel"); SFX.tap(); return;
    }
    const other = sel; sel = null; other.el.classList.remove("sel");
    if (other.item.n === item.n) {
      item.done = other.item.done = true; el.classList.add("ok"); other.el.classList.add("ok");
      combo++; matched++; const g = 5 + Math.min(combo, 5); xp += g; addM(item.n, 4, 70); SFX.good(); floater(`+${g}`);
      const c = $(".combo"); c.textContent = combo >= 2 ? `🔥 COMBO x${combo}` : ""; c.classList.toggle("hot", combo >= 3);
      if (matched === left.length) later(() => { r++; r < rounds.length ? (setup(), toast(`🌊 Wave ${r + 1}: ${rounds[r].name}`, 1400)) : finish(); }, 750);
    } else {
      mistakes++; combo = 0; SFX.bad(); $(".combo").textContent = ""; $(".mk").textContent = mistakes;
      [el, other.el].forEach(x => { x.classList.add("no"); setTimeout(() => x.classList.remove("no"), 400); });
    }
  }
  function finish() {
    stopTimers(); markDone("match", id);
    const grade = mistakes === 0 && secs <= 75 ? "S" : mistakes <= 2 ? "A" : mistakes <= 5 ? "B" : "C";
    // speed bonus shrinks with every mistake, so random tapping doesn't pay
    const bonus = Math.max(0, (120 - secs) / 2 - mistakes * 8) + (mistakes === 0 ? 30 : 0);
    const gained = Math.max(10, xp - mistakes * 3 + bonus);
    const prev = S.best["match" + id], rec = !prev || secs < prev;
    if (rec) S.best["match" + id] = secs;
    const up = addXP(gained);
    results({ title: "Lane Cleared", grade, lines: [`⏱️ Time: ${secs}s${rec ? " · 🏅 NEW RECORD!" : ` · Best ${prev}s`}`, `❌ Mistakes: ${mistakes}`], xp: gained, rankUp: up,
      again: () => startMatch(id), back: "act/" + id, id, mode: "match" });
  }
  setup();
  if (paused) { S.helpSeen.match = true; save(); showModeHelp("match", () => { paused = false; }); }
}

/* ================= quiz ================= */
function others(h, pool, k, near = 4) {
  const seen = new Set([label(h)]), out = [];
  const add = list => { for (const x of shuffle(list)) { if (out.length >= k) break; if (!seen.has(label(x))) { seen.add(label(x)); out.push(x); } } };
  add(pool.filter(x => x.n !== h.n));
  if (out.length < k) add(HEROES.filter(x => Math.abs(x.n - h.n) <= near && x.n !== h.n));
  if (out.length < k) add(HEROES);
  return out;
}
const QTYPES = [["fact2hero", 3], ["hero2fact", 2], ["dates", 2], ["number", 1.5], ["next", 1]];
function makeQ(h, pool, force) {
  let t = force || weighted(QTYPES.map(q => q[0]), QTYPES.map(q => q[1]));
  if (t === "next" && h.n === 25) t = "fact2hero";
  const C = (lbl, ok) => ({ lbl, ok });
  if (t === "fact2hero") {
    const ai = Math.floor(Math.random() * h.abilities.length), ab = h.abilities[ai];
    return { key: t + h.n + ai, h, kind: ai === h.abilities.length - 1 ? "💥 Whose ULT is this?" : "⚔️ Who did this?", q: "Which president did this?",
      clue: `<b>${ab[0]}</b><br>${ab[1]}`, choices: shuffle([C(label(h), 1), ...others(h, pool, 3).map(x => C(label(x)))]),
      explain: `<div class="h">${label(h)} · #${h.n} · ${years(h)}</div>${ab[0]}: ${ab[1]}` };
  }
  if (t === "hero2fact") {
    const ab = pick(h.abilities);
    const wrong = others(h, pool, 3).map(x => pick(x.abilities));
    return { key: t + h.n + ab[0], h, kind: "🧩 Ability check", q: `Which of these did <b>${label(h)}</b> do?`,
      choices: shuffle([C(ab[0], 1), ...wrong.map(w => C(w[0]))]),
      explain: `<div class="h">${ab[0]}</div>${ab[1]}<br><br>${wrong.map(w => `<i>${w[0]}</i>: ${heroOfAbility(w).short}`).join(" · ")}` };
  }
  if (t === "dates") {
    const opts = []; const seen = new Set([years(h)]);
    for (const x of others(h, pool, 6)) { if (opts.length < 3 && !seen.has(years(x))) { seen.add(years(x)); opts.push(x); } }
    return { key: t + h.n, h, kind: "📅 Time check", q: `When was <b>${label(h)}</b> in office?`,
      choices: shuffle([C(years(h), 1), ...opts.map(x => C(years(x)))]),
      explain: `<div class="h">${fmtDate(h.start)} – ${fmtDate(h.end)}</div>That’s ${days(h).toLocaleString()} days in office.` };
  }
  if (t === "number") {
    if (Math.random() < 0.5) {
      return { key: t + "a" + h.n, h, kind: "🔢 Number check", q: `Who was president <b>#${h.n}</b>?`,
        choices: shuffle([C(label(h), 1), ...others(h, pool, 3).map(x => C(label(x)))]),
        explain: `<div class="h">#${h.n} · ${label(h)}</div>In office ${years(h)}.` };
    }
    const nums = new Set([h.n]);
    for (const x of shuffle(others(h, pool, 3).map(x => x.n))) nums.add(x);
    while (nums.size < 4) { const c = h.n + Math.floor(Math.random() * 7) - 3; if (c >= 1 && c <= 25) nums.add(c); }
    return { key: t + "b" + h.n, h, kind: "🔢 Number check", q: `What number president was <b>${label(h)}</b>?`,
      choices: shuffle([...nums].map(n => C("#" + n, n === h.n))),
      explain: `<div class="h">#${h.n} · ${label(h)}</div>In office ${years(h)}.` };
  }
  const ans = H[h.n + 1];
  const wrong = others(ans, HEROES.filter(x => Math.abs(x.n - ans.n) <= 4 && x.n !== h.n), 3);
  return { key: t + h.n, h: ans, kind: "➡️ Turn order", q: `Who came right <b>after</b> ${label(h)}?`,
    choices: shuffle([C(label(ans), 1), ...wrong.map(x => C(label(x)))]),
    explain: `<div class="h">#${h.n} ${h.short} ➜ #${ans.n} ${ans.short}</div>${label(ans)} took office in ${ans.start.slice(0, 4)}.` };
}
const heroOfAbility = ab => HEROES.find(h => h.abilities.includes(ab));
function weighted(items, ws) { let r = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; }
const heroWeight = h => 1 + (100 - M(h.n)) / 25;

function buildQuiz(mainPool, count, reviewPool = []) {
  const qs = [], keys = new Set();
  const nReview = reviewPool.length ? Math.min(2, count) : 0;
  let guard = 0;
  while (qs.length < count && guard++ < 500) {
    const pool = qs.length >= count - nReview ? reviewPool : mainPool;
    const h = weighted(pool, pool.map(heroWeight));
    const q = makeQ(h, mainPool.concat(reviewPool));
    if (keys.has(q.key)) continue;
    keys.add(q.key); qs.push(q);
  }
  return shuffle(qs);
}

function startQuiz(id) {
  const ranked = id === "all";
  const unlockedHeroes = ACTS.filter(a => unlocked(a.id)).flatMap(a => a.heroes).map(n => H[n]);
  const main = ranked ? unlockedHeroes : ACTS[id - 1].heroes.map(n => H[n]);
  const review = ranked ? [] : unlockedHeroes.filter(h => h.n < main[0].n);
  const count = ranked ? 15 : 10;
  const qs = buildQuiz(main, count, review);
  const back = ranked ? "" : "act/" + id;
  let i = 0, right = 0, streak = 0, best = 0, xp = 0; const misses = [];
  const mult = () => 1 + Math.min(4, Math.floor(streak / 2)) * 0.5;
  const fmtMult = () => mult().toFixed(1).replace(".0", "");

  function draw() {
    const q = qs[i];
    app.innerHTML = `${topbar(ranked ? "🏆 Ranked" : "🎯 Skirmish", back, { right: `<span class="chip gold">+${xp} XP</span>`, help: ranked ? "ranked" : "quiz" })}
      <div class="hud"><span class="chip">Question ${i + 1}/${qs.length} · ✅ ${right}</span><span class="combo ${streak >= 5 ? "hot" : ""}">${streak >= 2 ? `🔥 COMBO x${fmtMult()}` : ""}</span></div>
      <div class="bar" style="margin:0 0 12px"><i style="width:${(i / qs.length) * 100}%"></i></div>
      ${review.length && review.some(r => r.n === q.h.n) ? `<div class="instr">🔁 Review question from an earlier Act</div>` : ""}
      <div class="qcard" style="--accent:${col(q.h)}"><div class="kind">${q.kind}</div><div class="q">${q.q}</div>${q.clue ? `<div class="clue">${q.clue}</div>` : ""}</div>
      <div class="choices">${q.choices.map((c, k) => `<button class="choice" data-k="${k}"><span class="k">${"ABCD"[k]}</span><span>${c.lbl}</span></button>`).join("")}</div>
      <div id="after"></div>`;
    bindCommon();
    $$(".choice").forEach(b => b.onclick = () => answer(+b.dataset.k));
  }
  function answer(k) {
    const q = qs[i], c = q.choices[k], btns = $$(".choice");
    btns.forEach((b, j) => { b.disabled = true; if (q.choices[j].ok) b.classList.add("right"); });
    if (c.ok) {
      right++; streak++; best = Math.max(best, streak);
      const g = Math.round(10 * mult()); xp += g; addM(q.h.n, 15); SFX.good();
      floater(streak >= 3 ? `+${g} · x${fmtMult()}!` : `+${g}`);
    } else {
      btns[k].classList.add("wrong"); streak = 0; addM(q.h.n, -10); SFX.bad(); floater("MISS", true);
      misses.push(q);
    }
    save();
    $(".topbar .chip").textContent = `+${xp} XP`;
    $("#after").innerHTML = `<div class="explain">${c.ok ? "✅ <b>Correct!</b> " : "❌ <b>Not quite.</b> "}${q.explain}</div>
      <button class="btn primary" style="margin-top:12px" data-next>${i + 1 < qs.length ? "Next question ›" : "🏁 See results"}</button>`;
    $("[data-next]").onclick = () => { SFX.tap(); i++; i < qs.length ? (draw(), scrollTo(0, 0)) : finish(); };
    $("[data-next]").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function finish() {
    const pct = right / qs.length;
    const grade = pct === 1 ? "S" : pct >= 0.8 ? "A" : pct >= 0.6 ? "B" : pct >= 0.4 ? "C" : "D";
    const bonus = pct === 1 ? 50 : 0;
    const gained = xp + bonus;
    const key = ranked ? "ranked" : "quiz" + id;
    const rec = S.best[key] == null || right > S.best[key];
    if (rec) S.best[key] = right;
    if (best > S.bestStreak) S.bestStreak = best;
    if (!ranked) markDone("quiz", id);
    const up = addXP(gained);
    results({ title: ranked ? "Ranked Results" : "Skirmish Results", grade,
      lines: [`✅ ${right} / ${qs.length} correct${rec ? " · 🏅 NEW BEST!" : ""}`, `🔥 Best combo: ${best}${bonus ? " · 💯 Perfect bonus +50" : ""}`],
      xp: gained, rankUp: up, misses, again: () => startQuiz(id), back, id, mode: ranked ? "ranked" : "quiz" });
  }
  draw();
  firstHelp(ranked ? "ranked" : "quiz");
}

/* ================= boss battle ================= */
const BOSSES = {
  1: { name: "The Redcoat Colossus", icon: "🗿", taunt: "The old empire wants its colonies back. Can your Founders hold the line?" },
  2: { name: "The Panic Wraith", icon: "👻", taunt: "Banks are crashing and the nation is shaking. Prove you know who steered it!" },
  3: { name: "The Rift Hydra", icon: "🐉", taunt: "Every head pulls the Union a different way. Can you keep it together?" },
  4: { name: "The Iron Juggernaut", icon: "🚂", taunt: "War and wreckage everywhere. Rebuild the nation, Commander!" },
  5: { name: "The Gilded Tycoon", icon: "🎩", taunt: "Money buys everything… except what you know." },
  all: { name: "The Chronarch", icon: "⏳", taunt: "I am Time itself. Name all 25 commanders, in order, or be forgotten!" },
};
const PHASES = [
  { icon: "🛡️", short: "Shield", name: "Shield Break", desc: "Tap the presidents <b>in the order they served</b>. Every right tap cracks the boss’s shield." },
  { icon: "⚡", short: "Barrage", name: "Ability Barrage", desc: "The boss fires clues. Name <b>who did it</b> before its attack charges. Answer fast for a <b>CRIT</b>!" },
  { icon: "🔥", short: "Final", name: "Final Stand", desc: "The boss is <b>enraged</b>! Dates, numbers and turn order. Finish it off!" },
];
Object.assign(SFX, {
  hit: () => tone([160, 80], 0.05, "square", 0.06),
  crit: () => tone([880, 1320, 1760, 2200], 0.045, "square", 0.05),
  roar: () => tone([140, 110, 85, 60], 0.13, "sawtooth", 0.06),
  phase: () => tone([330, 440, 660, 880], 0.07, "triangle", 0.06),
});

function startBoss(id) {
  const gauntlet = id === "all";
  const B = BOSSES[gauntlet ? "all" : id];
  const ns = gauntlet ? HEROES.map(h => h.n) : ACTS[id - 1].heroes;
  const pool = ns.map(n => H[n]);
  const color = gauntlet ? "#ff5d6c" : ACTS[id - 1].color;
  const maxLives = gauntlet ? 5 : 3;
  const back = gauntlet ? "" : "act/" + id;
  let lives = maxLives, hp = 100, crits = 0, over = false;
  const misses = [];
  const hearts = () => "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(maxLives - Math.max(0, lives));
  const stage = () => $("#stage");

  /* ---- frame: boss panel stays on screen for the whole fight ---- */
  app.innerHTML = `${topbar(gauntlet ? "👑 Final Boss" : `💀 Boss · Act ${ROMAN[id - 1]}`, back, { help: gauntlet ? "gauntlet" : "boss", right: `<span class="chip boss-lives">${hearts()}</span>` })}
    <div class="bossbox" style="--c:${color}">
      <div class="bossav">${B.icon}</div>
      <div class="bossinfo">
        <div class="bname">${B.name}</div>
        <div class="hpbar"><i class="lag"></i><i class="cur"></i><span>100 / 100 HP</span></div>
        <div class="phases">${PHASES.map((p, i) => `<span data-ph="${i}">${p.icon} ${p.short}</span>`).join("")}</div>
      </div>
    </div>
    <div id="stage"></div>`;
  bindCommon();

  function setPhase(i) {
    $$(".phases span").forEach((s, j) => { s.classList.toggle("on", j === i); s.classList.toggle("done", j < i); });
    $(".bossbox").classList.toggle("enraged", i === 2);
  }
  function setHP() {
    const shown = Math.ceil(hp);
    $(".hpbar .cur").style.width = hp + "%";
    $(".hpbar .lag").style.width = hp + "%";
    $(".hpbar span").textContent = `${shown} / 100 HP`;
  }
  function hitBoss(d, crit) {
    hp = Math.max(0, hp - d); setHP();
    const box = $(".bossbox");
    box.classList.remove("hit"); void box.offsetWidth; box.classList.add("hit");
    const n = document.createElement("b"); n.className = "dmg" + (crit ? " crit" : ""); n.textContent = `-${Math.round(d)}${crit ? " CRIT!" : ""}`;
    box.appendChild(n); setTimeout(() => n.remove(), 850);
    crit ? SFX.crit() : SFX.hit();
  }
  function hurt(msg = "-1 ❤️") {
    lives--; SFX.bad(); floater(msg, true);
    $(".boss-lives").textContent = hearts();
    const f = document.createElement("div"); f.className = "redflash"; document.body.appendChild(f); setTimeout(() => f.remove(), 450);
    app.classList.remove("quake"); void app.offsetWidth; app.classList.add("quake");
    if (lives <= 0) { over = true; later(lose, 1100); return true; }
    return false;
  }

  /* ---- intro ---- */
  function intro() {
    setPhase(-1); setHP();
    stage().innerHTML = `<div class="boss-intro">
      <div class="pn">⚠️ Boss encounter</div>
      <p class="taunt">“${B.taunt}”</p>
      ${PHASES.map((p, i) => `<div class="help-step"><span>${p.icon}</span><div><b>Phase ${i + 1}: ${p.name}.</b> ${p.desc}</div></div>`).join("")}
      <div class="help-step"><span>❤️</span><div>Mistakes and slow answers cost a life. You have <b>${maxLives}</b>. Clearing a phase heals 1.</div></div>
      <button class="btn primary continue" data-fight>⚔️ Fight!</button></div>`;
    $("[data-fight]").onclick = () => { SFX.roar(); phaseBanner(0, lineup); };
  }

  /* ---- phase banner between phases (heals 1 life) ---- */
  function phaseBanner(i, then) {
    setPhase(i); SFX.phase();
    let heal = "";
    if (i > 0 && lives < maxLives) { lives++; $(".boss-lives").textContent = hearts(); heal = `<div class="heal">🧪 Phase cleared: +1 ❤️</div>`; }
    stage().innerHTML = `<div class="phase-banner"><div class="pn">Phase ${i + 1} of 3</div><h2>${PHASES[i].icon} ${PHASES[i].name}</h2><p>${PHASES[i].desc}</p>${heal}
      <button class="btn primary" style="margin-top:16px" data-go-phase>▶ Go!</button></div>`;
    $("[data-go-phase]").onclick = () => { SFX.tap(); then(); };
  }

  /* ---- phase 1: line-up ---- */
  function lineup() {
    const tiles = shuffle(ns); let idx = 0;
    const per = 30 / ns.length;
    function draw() {
      stage().innerHTML = `<div class="instr">🔢 Who was president <b>#${ns[idx]}</b>? Tap them in order.</div>
        <div class="lineup">${ns.slice(0, idx).map(n => `<span class="slot">#${n} ${H[n].short}</span>`).join("") || `<span style="color:var(--dim);font-size:13px;padding:6px">Your line-up builds here…</span>`}</div>
        <div class="boss-grid ${gauntlet ? "small" : ""}">${tiles.map(n => `<button class="tile hero ${ns.indexOf(n) < idx ? "gone" : ""}" style="--c:${col(H[n])}" data-n="${n}">${H[n].short}</button>`).join("")}</div>`;
      $$(".boss-grid .tile").forEach(b => b.onclick = () => tap(b));
    }
    function tap(b) {
      if (over) return;
      const n = +b.dataset.n;
      if (n === ns[idx]) {
        idx++; addM(n, 5, 80); hitBoss(per, false);
        if (idx === ns.length) { $$(".boss-grid .tile").forEach(t => t.disabled = true); return later(() => phaseBanner(1, barrage), 600); }
        draw();
      } else {
        b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 400);
        if (hurt()) $$(".boss-grid .tile").forEach(t => t.disabled = true);
      }
    }
    draw();
  }

  /* ---- timed question round (phases 2 and 3) ---- */
  function round(q, { tag, limit, dmg, floor = 0 }, next) {
    let elapsed = 0, done = false;
    stage().innerHTML = `<div class="ctext"><span>${tag}</span><span class="ct">💥 Boss charging…</span></div>
      <div class="charge"><i></i></div>
      <div class="qcard" style="--accent:${col(q.h)}"><div class="kind">${q.kind}</div><div class="q">${q.q}</div>${q.clue ? `<div class="clue">${q.clue}</div>` : ""}</div>
      <div class="choices">${q.choices.map((c, k) => `<button class="choice" data-k="${k}"><span class="k">${"ABCD"[k]}</span><span>${c.lbl}</span></button>`).join("")}</div>
      <div id="after"></div>`;
    const bar = $(".charge i"), wrap = $(".charge");
    const t = setInterval(() => {
      if (done || $(".overlay")) return;
      elapsed += 100;
      bar.style.width = Math.min(100, (elapsed / limit) * 100) + "%";
      if (elapsed >= limit * 0.7) wrap.classList.add("danger");
      if (elapsed >= limit) resolve(-1);
    }, 100);
    timers.push(t);
    $$(".choice").forEach(b => b.onclick = () => resolve(+b.dataset.k));

    function resolve(k) {
      if (done || over) return; done = true; clearInterval(t);
      const btns = $$(".choice");
      btns.forEach((b, j) => { b.disabled = true; if (q.choices[j].ok) b.classList.add("right"); });
      const ok = k >= 0 && q.choices[k].ok;
      if (ok) {
        const crit = elapsed <= limit * 0.4;
        if (crit) crits++;
        addM(q.h.n, 10);
        hitBoss(Math.min(crit ? dmg * 1.5 : dmg, Math.max(0, hp - floor)), crit);
        save();
        $(".ct").textContent = crit ? "⚡ CRITICAL HIT!" : "✅ Hit!";
        later(next, 950);
      } else {
        if (k >= 0) btns[k].classList.add("wrong");
        addM(q.h.n, -10); save(); misses.push(q);
        const dead = hurt(k < 0 ? "⏰ TOO SLOW" : "-1 ❤️");
        $(".ct").textContent = "💥 The boss hits you!";
        $("#after").innerHTML = `<div class="explain">${k < 0 ? "⏰ <b>Too slow!</b> " : "❌ <b>Not quite.</b> "}${q.explain}</div>
          ${dead ? "" : `<button class="btn primary" style="margin-top:12px" data-next>Keep fighting ›</button>`}`;
        if (!dead) { $("[data-next]").onclick = () => { SFX.tap(); next(); }; $("[data-next]").scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      }
    }
  }

  /* ---- phase 2: ability barrage ---- */
  function barrage() {
    const list = gauntlet ? shuffle(pool).slice(0, 8) : shuffle(pool);
    const per = 35 / list.length;
    let i = 0;
    const step = () => {
      if (over) return;
      if (i >= list.length) return phaseBanner(2, finalStand);
      const q = makeQ(list[i], pool, "fact2hero");
      const dmg = Math.max(1, (hp - 35) / (list.length - i)); // spread what's left so every hit lands
      i++;
      round(q, { tag: `⚡ Barrage ${i}/${list.length}`, limit: 15000, dmg, floor: 35 }, step);
    };
    step();
  }

  /* ---- phase 3: final stand (until the boss falls) ---- */
  function finalStand() {
    const used = new Set(); let n = 0;
    const step = () => {
      if (over) return;
      if (hp <= 0) { over = true; SFX.roar(); $(".bossbox").classList.add("dead"); return later(win, 1100); }
      let q, guard = 0;
      do {
        const h = weighted(pool, pool.map(heroWeight));
        q = Math.random() < 0.35 ? tookOffice(h) : makeQ(h, pool, pick(["dates", "number", "next"]));
      } while (used.has(q.key) && guard++ < 40);
      used.add(q.key); n++;
      round(q, { tag: `🔥 Final Stand · strike ${n}`, limit: 12000, dmg: 9 }, step);
    };
    step();
  }
  function tookOffice(h) {
    return { key: "took" + h.n, h, kind: "📅 Inauguration day", q: `Who took office on <b>${fmtDate(h.start)}</b>?`,
      choices: shuffle([{ lbl: label(h), ok: 1 }, ...others(h, pool, 3).map(x => ({ lbl: label(x) }))]),
      explain: `<div class="h">#${h.n} · ${label(h)}</div>Took office ${fmtDate(h.start)} and served until ${fmtDate(h.end)}.` };
  }

  function win() {
    let xp, lines = [`🏆 ${B.name} defeated!`, `❤️ Lives left: ${lives}/${maxLives}`, crits ? `⚡ Critical hits: ${crits}` : ""];
    if (gauntlet) { xp = S.gauntlet ? 100 : 300; if (!S.gauntlet) lines.push("👑 You beat the Final Boss! All 25 presidents in order!"); S.gauntlet = true; }
    else {
      const first = !S.cleared.includes(id);
      xp = first ? 100 : 30;
      if (first) { S.cleared.push(id); lines.push(id < 5 ? `🔓 Act ${ROMAN[id]} unlocked!` : "🔓 The Final Boss is unlocked!"); }
      markDone("boss", id);
    }
    xp += lives * 10 + crits * 5;
    const up = addXP(xp);
    results({ title: "Boss Defeated!", grade: lives === maxLives ? "S" : lives >= maxLives - 1 ? "A" : "B", lines, xp, rankUp: up, misses,
      order: ns, again: () => startBoss(id), back, id, mode: gauntlet ? "gauntlet" : "boss", won: true });
  }
  function lose() {
    SFX.lose();
    results({ title: "Defeated…", grade: "✕", lines: [`${B.icon} ${B.name} had ${Math.ceil(hp)} HP left.`, "📖 Study the order and your misses below, then try again!"], xp: 0, order: ns, misses,
      again: () => startBoss(id), againLabel: "🔁 Retry boss", back, id, mode: "bossLost" });
  }
  intro();
}

/* ================= results ================= */
function results({ title, grade, lines = [], xp = 0, rankUp, misses = [], order, again, againLabel = "🔁 Play again", back, id, mode, won }) {
  stopTimers();
  if (grade === "S" || grade === "A" || grade === "✓" || won) SFX.win();
  // suggest what to do next
  let next = null;
  const i = STEPS.findIndex(s => s.k === mode);
  if (typeof id === "number") {
    if (mode === "boss" && id < 5) next = { label: `▶ Start Act ${ROMAN[id]}`, to: `act/${id + 1}` };
    else if (mode === "boss" && id === 5) next = { label: "👑 Go to Final Boss", to: "gauntlet" };
    else if (i >= 0 && i < 3) next = { label: `${STEPS[i + 1].icon} Next: ${STEPS[i + 1].name}`, to: `${STEPS[i + 1].k}/${id}` };
  }
  app.innerHTML = `<div class="results">
    <h2 style="font-size:22px">${title}</h2>
    <div class="grade">${grade}</div>
    ${lines.filter(Boolean).map(l => `<div class="line">${l}</div>`).join("")}
    ${xp ? `<div class="xp">+${Math.round(xp)} XP ⭐</div>` : ""}
    ${rankUp ? `<div class="rankup">${rankUp[2]} Rank up! You are now <span style="color:var(--gold)">${rankUp[1]}</span></div>` : ""}
    <div class="actions">
      ${next ? `<button class="btn primary" data-go="${next.to}">${next.label}</button>` : ""}
      <button class="btn ${next ? "" : "primary"}" data-again>${againLabel}</button>
      <div class="row2"><button class="btn" data-back="${back}">‹ Back</button><button class="btn" data-back="">🏠 Home</button></div>
    </div>
    ${order ? `<div class="review-list"><div class="section-label">📋 Correct order</div>${order.map(n => `<div class="ri" style="border-left-color:${col(H[n])}"><b>#${n} ${label(H[n])}</b> · ${years(H[n])}</div>`).join("")}</div>` : ""}
    ${misses.length ? `<div class="review-list"><div class="section-label">📖 Review what you missed</div>${misses.map(q => `<div class="ri">${q.q.replace(/<\/?b>/g, "")}<br>${q.explain.replace(/<div class="h">/, "<b>").replace("</div>", "</b><br>")}</div>`).join("")}</div>` : ""}
  </div>`;
  bindCommon();
  $("[data-again]").onclick = () => { SFX.tap(); scrollTo(0, 0); again(); };
  if (rankUp) toast(`${rankUp[2]} ${rankUp[1]}!`);
  scrollTo(0, 0);
}

/* ================= codex & settings ================= */
function renderCodex() {
  app.innerHTML = `${topbar("📖 Hero Codex", "")}
    <p class="instr">Every president card. Tap one to read it. Locked Acts open when you beat the Act before them.</p>
    ${ACTS.map(a => `<div class="section-label">Act ${ROMAN[a.id - 1]} · ${a.name} · ${a.sub}</div>
      <div class="roster" style="--c:${a.color}">${a.heroes.map(n => unlocked(a.id)
        ? `<button class="rhero" data-hero="${n}">${filmFor(n) ? `<span class="filmtag" title="Has a film">🎬</span>` : ""}${hex(H[n])}<div class="nm">${H[n].short}</div>${pipsHtml(n)}</button>`
        : `<div class="rhero" style="opacity:.35"><div class="hex" style="--c:#555">🔒<small>#${n}</small></div><div class="nm">Locked</div></div>`).join("")}</div>`).join("")}
    ${navbar("codex")}`;
  bindCommon();
}
function renderSettings() {
  app.innerHTML = `${topbar("⚙️ Settings", "")}
    <div class="settings">
      <div class="srow"><span>🔊 Sound effects<small>Beeps for right and wrong answers</small></span><button class="btn" data-sfx>${S.sfx ? "🔊 On" : "🔇 Off"}</button></div>
      <div class="srow"><span>🧭 Walkthrough<small>Replay the guided tour</small></span><button class="btn" data-tour>▶ Replay</button></div>
      <div class="srow"><span>🔓 Unlock all Acts<small>For teachers and parents: skip the Boss requirement</small></span><button class="btn" data-unlock>${S.unlockAll ? "✅ Unlocked" : "Unlock"}</button></div>
      <div class="srow"><span>🗑️ Reset progress<small>Erases XP, mastery and clears on this device</small></span><button class="btn bad" data-reset>Reset</button></div>
    </div>
    <p style="color:var(--dim);font-size:12px;text-align:center;margin-top:16px">💾 Progress saves automatically on this device.</p>
    ${navbar("settings")}`;
  bindCommon();
  $("[data-sfx]").onclick = () => { S.sfx = !S.sfx; save(); SFX.tap(); renderSettings(); };
  $("[data-tour]").onclick = () => { S.tourHome = false; S.tourAct = false; S.helpSeen = {}; save(); go(""); };
  $("[data-unlock]").onclick = () => { S.unlockAll = !S.unlockAll; save(); SFX.tap(); renderSettings(); };
  $("[data-reset]").onclick = () => { if (confirm("Reset ALL progress? This can't be undone.")) { S = fresh(); save(); toast("🗑️ Progress reset"); go(""); } };
}

/* ================= router ================= */
function route() {
  stopTimers(); closeOverlays(); $$(".tour-veil").forEach(v => v.remove());
  const [r, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const id = +arg;
  const actOk = id >= 1 && id <= 5 && unlocked(id);
  switch (r) {
    case "act": actOk ? renderAct(id) : renderHome(); break;
    case "flash": actOk ? startFlash(id) : renderHome(); break;
    case "match": actOk ? startMatch(id) : renderHome(); break;
    case "quiz": actOk ? startQuiz(id) : renderHome(); break;
    case "boss": actOk ? startBoss(id) : renderHome(); break;
    case "ranked": startQuiz("all"); break;
    case "gauntlet": (allCleared() || S.unlockAll) ? startBoss("all") : renderHome(); break;
    case "codex": renderCodex(); break;
    case "settings": renderSettings(); break;
    default: renderHome();
  }
  scrollTo(0, 0);
}
addEventListener("hashchange", route);
route();
