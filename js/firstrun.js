/* ============================================================
   FIRST RUN — «٣ دقائق تثبت لك»
   ------------------------------------------------------------
   The first three minutes decide whether a student comes back,
   so they do not explain the app: they prove it. A 2027 Qudrat
   student cares about one number, their score, and feels one
   pressure, the clock (about a minute a question on the day).
   So the first run is a race against themselves:

     1. a sum, timed, done their own way
     2. the trick, discovered with their own fingers
     3. a bigger sum, timed again — with the trick
     4. the difference, in seconds, on a bar they can share
     5. a cliffhanger: «the famous trap» — lesson two, played now
     6. only then the questions: exam date, target, daily goal
     7. a plan built from those answers, sealed by holding a button

   Questions come before personal questions, never after: the
   student has to have won something before being asked for
   anything. Both lessons count as the node's first two lessons
   (tens, ops), so the path opens with progress already on it.

   Everything here reuses the lesson's own answer motion exactly
   (answerFx, answerFxFail, fxSheetIn, the crest, adWave, the
   streak celebration): the first run must feel like the app.
   app.js calls FR.start(); this file only reads app.js globals
   when it runs, so it is loaded before app.js with defer.
   ============================================================ */
/* app.js keeps its internals in one closure, so it hands this file what the
   first run needs (FirstRun(K), called just before boot): the live save and
   the onboarding's OB as getters, and the lesson's own functions by name. */
window.FirstRun = function (K) {
  "use strict";
  const { $app, X_SVG, TIMER_SVG, CHECK_BADGE, BULB_SVG, ico, mascot, sayHtml, sayPlay, sayStop, obFrame, obTop, obReact, obSide, obLocked, obGoalFx, goalSay, glTiles, glWave, GOALS, OB_GOALS, DAILY_GOAL, qCount, goalTime, learnChoices, learnFmt, paintRadios, snd, sndWarm, sndBad, sndTap, cvTone, buzz, playCorrect, ansBuzz, answerFx, answerFxFail, fxPaintBar, fxClear, fxReduced, adWave, fbClear, dailyTick, save, toAr, toast, allLessons, learnSet, learnRec, gainXP, gainGems, todayKey, bumpStreak, showStreakCelebration, go, renderWelcome } = K;

  const FR = {};
  let F = null;            // first-run state
  let clockT = null, holdRaf = null;

  /* ---------- the steps ---------- */
  const L1 = ["r1", "trick", "r2"];
  const L2 = ["g2", "tap2", "rule2", "q2a", "q2b", "q2c", "exam2"];
  const STEPS = ["hook"].concat(L1, ["reveal", "cliff"], L2, ["win2", "when", "aim", "goal", "plan", "remind"]);
  const ASKS = ["when", "aim", "goal", "plan"];

  /* ---------- the numbers ---------- */
  const R1 = { n: [37, 25, 63, 75], ch: [190, 200, 210], a: 1 };
  const R2 = { n: [250, 47, 750, 53], ch: [1000, 1200, 1100], a: 2 };
  const sumOf = r => r.n.reduce((s, x) => s + x, 0);
  const plus = ns => ns.map(toAr).join(" + ");

  /* seconds with one decimal, the Arabic way: ١٢٫٤ */
  const sec = ms => Math.max(.1, Math.round(ms / 100) / 10);
  const fmtSec = s => toAr(s.toFixed(1)).replace(".", "٫");
  const fmtX = x => toAr((Math.round(x * 10) / 10).toFixed(1)).replace(".", "٫").replace(/٫٠$/, "");

  const EXAM = [
    { k: "m1", t: "خلال شهر", s: "وقت قصير — نركّز على الأهم", days: 30, say: "تمام! نمشي *بخطة مركّزة* على اللي يجيب درجات." },
    { k: "m3", t: "بعد شهر إلى ٣ شهور", s: "وقت ممتاز تبني فيه أساس قوي", days: 75, say: "وقت مثالي! *شوي كل يوم* ويثبت معك." },
    { k: "m6", t: "بعد أكثر من ٣ شهور", s: "بدري — ميزة كبيرة", days: 120, say: "بدري؟ *هذي ميزة* — تبدأ وأنت مرتاح." },
    { k: "none", t: "ما حجزت لسه", s: "عادي — نبدأ والحجز بعدين", days: 90, say: "ولا يهمك، *نبني المستوى* وأنت قرّر بعدين." }
  ];
  const AIM = [
    { k: "90", t: "٩٠ وفوق", s: "للتخصصات اللي تبيها بقوة", say: "*طموح!* هذا يبي حيل وسرعة — وهذا شغلنا." },
    { k: "80", t: "من ٨٠ إلى ٨٩", s: "درجة تفتح أغلب الأبواب", say: "هدف *ذكي وواقعي* — نوصله سوا." },
    { k: "70", t: "من ٧٠ إلى ٧٩", s: "أرفع من درجتي الحالية", say: "حلو! *كل درجة* تفرق في النسبة الموزونة." },
    { k: "pass", t: "أبي أعدّي وبس", s: "بدون ضغط", say: "ولا يهمك — *خطوة خطوة* وتعدّيها مرتاح." }
  ];

  /* ---------- small helpers ---------- */
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const reduced = () => (fxReduced());
  const step = () => STEPS[F.i];
  function stopClock() { clearInterval(clockT); clockT = null; }
  function clearAll() {
    stopClock();
    cancelAnimationFrame(holdRaf);
    if (typeof sayStop === "function") sayStop();
    if (typeof fxClear === "function") try { fxClear(); } catch (e) {}
  }

  /* obFrame reads the onboarding's K.OB for the bar and the slide direction; it
     stays set for the whole first run so the phone's back button never leaves */
  function obState() { if (!K.OB) K.OB = { dir: 1, pct: 0, fr: true }; K.OB.dir = F.dir; return K.OB; }

  /* a lesson screen in the session's own DOM, so every answer effect finds
     what it expects: #fxTag, the progress bar, #fb, #storm */
  function sessFrame(body, cta, pct, opts) {
    opts = opts || {};
    obState();
    const from = F.sessPct || 0;
    $app.innerHTML = `
    <div class="screen screen-full screen-session screen-learn fr-sess${opts.cls ? " " + opts.cls : ""}" style="--li-c:#CE82FF;--li-s:#A568CC;--li-h:#DAA0FF">
      <div class="session-top">
        <button class="x-btn" onclick="FR.back()" aria-label="رجوع">${X_SVG}</button>
        <div class="prog-wrap">
          <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="تقدمك في الدرس"><i style="width:${from}%"></i><i class="prog-cool" style="width:${from}%"></i></div>
          <div class="fx-tag" id="fxTag" aria-hidden="true"></div>
        </div>
        ${opts.clock
          ? `<span class="qtimer fr-clock" id="qtWrap" aria-label="الوقت">${TIMER_SVG}<b class="qt-num" id="qtNum">${fmtSec(0)}</b></span>`
          : `<span class="sess-hearts sess-review" aria-label="بدون قلوب">${ico("heart", 22)} ∞</span>`}
      </div>
      <div class="q-area ln-area">${body}</div>
      <div class="action-bar">${cta}</div>
      <div class="feedback" id="fb" role="status" aria-live="assertive"></div>
      <div class="storm" id="storm" aria-hidden="true"></div>
    </div>`;
    F.sessPct = pct;
    requestAnimationFrame(() => requestAnimationFrame(() => paintBar(pct)));
    window.scrollTo(0, 0);
    bindPress();
    if (typeof fxPaintBar === "function") fxPaintBar(F.run);
    F.locked = false; F.sel = null;
  }
  function paintBar(pct) {
    $$(".screen-session .progress > i").forEach(i => { i.style.width = pct + "%"; });
    const b = $(".screen-session .progress"); if (b) b.setAttribute("aria-valuenow", pct);
  }
  /* the press the lesson's choices have (fxBindPress), without its SES */
  function bindPress() {
    if (!window.gsap) return;
    $$(".fr-sess .choice, .fr-sess .ln-tile, .fr-sess .fr-op").forEach(c => {
      gsap.set(c, { y: 0, scaleX: 1, scaleY: 1 });
      const dn = () => { if (!F.locked && !c.disabled) gsap.to(c, { y: 4, scaleY: .96, duration: .06, overwrite: "auto" }); };
      const up = () => { if (!F.locked) gsap.to(c, { y: 0, scaleY: 1, duration: .09, ease: "power2.out", overwrite: "auto" }); };
      c.addEventListener("pointerdown", dn);
      ["pointerup", "pointercancel", "pointerleave"].forEach(e => c.addEventListener(e, up));
    });
  }
  /* فهيم's small corner on a lesson screen: he coaches, he never blocks */
  const coach = (pose, text) => `<div class="fr-coach" id="frCoach">${mascot(pose, "fr-coach-duo")}<div class="fr-coach-say ob-say" id="frSay">${sayHtml(text)}</div></div>`;
  function coachSay(text, pose) {
    const say = $("#frSay"); if (!say) return;
    say.innerHTML = sayHtml(text);
    if (pose) { const img = $(".fr-coach-duo"); if (img) img.src = "assets/mascot/qaddour-" + pose + ".png"; }
    sayPlay(30);
    const duo = $(".fr-coach-duo");
    if (duo && window.gsap && !reduced()) gsap.fromTo(duo, { y: 0 }, { keyframes: [{ y: -8, duration: .12, ease: "power2.out" }, { y: 0, duration: .16, ease: "power2.in" }] });
  }
  const choicesHtml = (items, cls) => learnChoices(items.map(c => `<span class="ch-txt">${c}</span>`), cls || " ch-grid n" + items.length).replace(/A\.pick\(/g, "FR.pick(");
  const tag = (t, cls) => `<div class="ln-tag${cls ? " " + cls : ""}">${t}</div>`;
  const big = t => `<div class="ln-big fr-big"><span class="nw">${t}</span></div>`;
  const CHECK = `<button class="btn" id="checkBtn" onclick="FR.check()" disabled>تحقق</button>`;

  /* ---------- the clock: counts up, the way a student feels it ---------- */
  function startClock() {
    stopClock();
    F.qStart = performance.now();
    const n = $("#qtNum"), w = $("#qtWrap");
    clockT = setInterval(() => {
      const s = (performance.now() - F.qStart) / 1000;
      if (n) n.textContent = fmtSec(Math.floor(s * 10) / 10);
      if (w) { w.classList.toggle("low", s >= 20 && s < 40); w.classList.toggle("crit", s >= 40); }
    }, 100);
  }
  function readClock() {
    const ms = performance.now() - (F.qStart || performance.now());
    stopClock();
    const w = $("#qtWrap"); if (w) w.classList.add("paused");
    return sec(ms);
  }

  /* ---------- start / navigation ---------- */
  FR.start = function () {
    if (typeof snd === "function") snd("ob-continue");
    F = { i: 0, dir: 1, run: 0, sel: null, locked: false, t1: null, t2: null, ok1: null, ok2: null,
      first: {}, counted: {}, exam: null, aim: null, goal: K.S.goal || DAILY_GOAL, sessPct: 0, l2: false };
    K.OB = { dir: 1, pct: 0, fr: true };
    show();
  };
  FR.active = () => !!F;
  function show() {
    clearAll();
    const s = step();
    (VIEW[s] || VIEW.hook)();
  }
  FR.next = function () {
    if (!F || (typeof obLocked === "function" && obLocked() && !$(".fr-sess"))) return;
    snd("continue");
    F.dir = 1;
    if (F.i < STEPS.length - 1) { F.i++; show(); }
  };
  /* back walks one screen, but never into a race already run or a win already
     counted: a lesson screen goes back to where its lesson began, and the screens
     after a lesson go back to the one that followed it */
  const BACK_TO = { r1: "hook", trick: "hook", r2: "hook", g2: "cliff", tap2: "cliff", rule2: "cliff", q2a: "cliff",
    q2b: "cliff", q2c: "cliff", exam2: "cliff", aim: "when", goal: "aim", plan: "goal" };
  FR.back = function () {
    if (!F) return;
    if (typeof obLocked === "function" && obLocked()) return;
    clearAll();
    const s = step();
    if (s === "hook") { F = null; K.OB = null; renderWelcome(); return; }
    const to = s === "when" ? (F.l2 ? "win2" : "cliff") : BACK_TO[s];
    if (!to) return;
    F.dir = -1; F.sessPct = 0;
    F.i = STEPS.indexOf(to);
    show();
  };
  /* only a save the first run itself made: nothing played but its two lessons */
  FR.canResume = function () {
    const key = allLessons()[0].key, keys = Object.keys(K.S.lessons || {});
    if (keys.some(k => k !== key)) return false;
    return learnRec(key).done.every(id => id === "tens" || id === "ops");
  };
  /* a reload in the middle picks up after the last lesson finished */
  FR.resume = function () {
    FR.start();
    const rec = learnRec(allLessons()[0].key).done;
    const at = rec.indexOf("ops") >= 0 ? "when" : rec.indexOf("tens") >= 0 ? "cliff" : "hook";
    if (at === "when") F.l2 = true;
    F.i = STEPS.indexOf(at);
    show();
  };
  FR.go = function (s) { if (!F) FR.start(); F.i = Math.max(0, STEPS.indexOf(s)); show(); };   // dev: FR.go("plan")

  /* ---------- picking and checking an answer ---------- */
  FR.pick = function (i) {
    if (!F || F.locked) return;
    F.sel = i;
    snd("choice-select", null, "assessment-click-option-" + (Math.min(i, 3) + 1));
    $$(".q-area .choice").forEach((b, j) => b.classList.toggle("sel", j === i));
    if (typeof paintRadios === "function") paintRadios(i);
    const cb = $("#checkBtn"); if (cb) cb.disabled = false;
  };
  FR.check = function () {
    if (!F || F.locked || F.sel == null) return;
    const it = F.item;
    F.locked = true;
    const t = it.clock ? readClock() : null;
    const ok = F.sel === it.a;
    const choices = $$(".q-area .choice");
    choices.forEach((b, j) => {
      b.disabled = true; b.classList.remove("sel");
      b.classList.add(j === it.a ? "correct" : j === F.sel ? "wrong" : "dim");
    });
    const card = choices[ok ? it.a : F.sel];
    if (it.onAnswer) it.onAnswer(ok, t);
    resolve(it, ok, card);
  };
  /* the lesson's own sheet (learnResolve), word for word in its markup */
  function resolve(it, ok, card, wave) {
    const fb = $("#fb");
    const graded = !it.free;
    if (graded) { try { dailyTick(); } catch (e) {} }
    const key = it.id || step();
    const first = !(key in F.first);
    if (first) F.first[key] = ok;
    if (ok) {
      playCorrect();
      if (graded) {
        F.run = first ? (F.run || 0) + 1 : 0;
        if (!F.run && typeof fxPaintBar === "function") fxPaintBar(0);
      }
      if (it.pct != null) paintBar(it.pct);
      const head = typeof it.head === "function" ? it.head() : it.head || "صح!";
      fb.className = "feedback good show has-crest"; fbClear();
      fb.innerHTML = `<svg class="fb-crest" viewBox="0 0 380 90" preserveAspectRatio="none" aria-hidden="true">
          <path class="fb-crest-fill"></path>
          <path class="fb-crest-line" fill="none" stroke-width="4" vector-effect="non-scaling-stroke" stroke-linecap="round"></path>
        </svg><div class="fb-row"><div class="fb-head"><span class="fb-ok">${CHECK_BADGE}</span> ${head}</div></div>
        ${it.ok ? `<div class="ln-fb-note">${learnFmt(typeof it.ok === "function" ? it.ok() : it.ok)}</div>` : ""}
        <button class="btn" onclick="FR.next()">${it.go || "متابعة"}</button>`;
      answerFx(card || null, F.run); ansBuzz(true);
      if (wave) adWave(wave);
    } else {
      snd("wrong-answer", () => sndBad());
      F.run = 0; if (typeof fxPaintBar === "function") fxPaintBar(0);
      if (it.pct != null) paintBar(it.pct);
      const why = typeof it.why === "function" ? it.why(F.sel) : it.why;
      fb.className = "feedback bad show free"; fbClear();
      fb.innerHTML = `<div class="fb-head"><span class="fb-x">✕</span> ${it.badHead || (it.free ? "الغلط هنا مجاني" : "قريب!")}</div>
        <div class="fb-correct">الصحيح: <b>${learnFmt(it.shown)}</b></div>
        ${why ? `<div class="ln-why">${learnFmt(why)}</div>` : ""}
        <button class="btn btn-blue" onclick="FR.next()">${it.badGo || "فهمت"}</button>`;
      answerFxFail(card); ansBuzz(false);
    }
    save();
  }

  /* ============================================================
     THE SCREENS
     ============================================================ */
  const VIEW = {};

  /* ---------- the hook: a dare, not a tour ---------- */
  VIEW.hook = function () {
    obFrame(obTop("wave", "أهلاً! أنا *فهيم*. عندي لك تحدي: سؤالين… الأول *بطريقتك*، والثاني *بحيلتي* — ونقيس الفرق بالثواني.",
      `<div class="obt-chips fr-chips"><span>${ico("timer", 16)} ٣ دقائق</span><span>بدون تسجيل</span><span>بدون قلوب</span></div>`),
      `<button class="btn" onclick="FR.next()">يلا، شغّل الوقت</button>`, 0, "FR.back()", "ob-hello fr-hook", false);
    setTimeout(() => buzz([30, 140, 70]), 250);
    if (typeof sndWarm === "function") sndWarm(["streak-celebration", "lesson-complete", "diagnostic-answer"]);
  };

  /* ---------- round one: their own way, on the clock ---------- */
  VIEW.r1 = function () {
    const s = sumOf(R1);
    F.item = { id: "r1", clock: true, a: R1.a, shown: toAr(s), pct: 34,
      onAnswer: (ok, t) => { F.t1 = t; F.ok1 = ok; },
      head: () => `صح! في ${fmtSec(F.t1)} ثانية`,
      ok: () => "حلو! بس شف الحيلة الجاية — وبعدها نعيد التحدي",
      badHead: "ولا يهمك — هنا الغلط مجاني",
      why: "٣٧ + ٦٣ = ١٠٠ ، و ٢٥ + ٧٥ = ١٠٠ — الحيلة الجاية تخليك تشوفها بنظرة",
      go: "وريني الحيلة", badGo: "وريني الحيلة" };
    sessFrame(tag("الجولة ١ — بطريقتك", "recall") +
      `<div class="ln-q">كم الناتج؟ الوقت شغّال</div>` + big(plus(R1.n)) +
      choicesHtml(R1.ch.map(toAr)), CHECK, 8, { clock: true });
    setTimeout(startClock, 250);
  };

  /* ---------- the trick: found with their own fingers ---------- */
  VIEW.trick = function () {
    F.pairs = { sel: null, done: [] };
    sessFrame(tag("الحيلة") +
      `<div class="ln-q">دوّر رقمين مجموعهم <b class="ln-hl">١٠٠</b> — اضغطهم</div>
      <div class="fr-nums" id="frNums">${R1.n.map((v, k) => `<button class="ln-tile fr-n" data-k="${k}" onclick="FR.tile(${k})"><span class="nw">${toAr(v)}</span></button>`).join("")}</div>
      <div class="fr-sums" id="frSums"></div>
      ${coach("teach", "ركّز على *الآحاد*: ٧ و ٣ يكمّلون ١٠…")}`,
      `<button class="btn" id="checkBtn" disabled>لقيت الزوجين؟</button>`, 40);
    sayPlay(200);
  };
  FR.tile = function (k) {
    if (!F || F.locked) return;
    const P = F.pairs, tiles = $$(".fr-n"), t = tiles[k];
    if (!t || P.done.indexOf(k) >= 0) return;
    if (P.sel === null) { P.sel = k; t.classList.add("sel"); snd("tile-place"); buzz(10); return; }
    if (P.sel === k) { P.sel = null; t.classList.remove("sel"); snd("tile-remove"); return; }
    const a = R1.n[P.sel], b = R1.n[k], s = a + b, other = tiles[P.sel];
    if (s % 100 === 0) {
      const pair = [P.sel, k].sort((x, y) => x - y);
      P.done.push(pair[0], pair[1]); P.sel = null;
      other.classList.remove("sel");
      snd("pair-match"); buzz(14);
      adWave([other, t]);
      setTimeout(() => { other.classList.add("used"); t.classList.add("used"); other.disabled = t.disabled = true; }, 650);
      const sums = $("#frSums");
      const chip = document.createElement("div");
      chip.className = "fr-sum";
      chip.innerHTML = `<span class="nw">${toAr(R1.n[pair[0]])} + ${toAr(R1.n[pair[1]])}</span> = <b>${toAr(s)}</b>`;
      sums.appendChild(chip);
      if (P.done.length === 4) setTimeout(trickDone, 700);
      else coachSay("*١٠٠* بالضبط! باقي زوج واحد…", "cheer");
    } else {
      other.classList.remove("sel"); P.sel = null;
      snd("tile-remove"); buzz([24, 60, 24]);
      if (window.gsap && !reduced()) [other, t].forEach(el => gsap.fromTo(el, { x: 0 }, { keyframes: [{ x: -7, duration: .05 }, { x: 7, duration: .06 }, { x: -5, duration: .05 }, { x: 0, duration: .06 }] }));
      coachSay(`${toAr(a)} + ${toAr(b)} = ${toAr(s)} — مو رقم *مدوّر*. جرّب غيرهم`, "encourage");
    }
  };
  function trickDone() {
    F.locked = true;
    const sums = $("#frSums");
    const total = document.createElement("div");
    total.className = "fr-sum fr-total";
    total.innerHTML = `<span class="nw">١٠٠ + ١٠٠</span> = <b>٢٠٠</b>`;
    sums.appendChild(total);
    const cb = $("#checkBtn"); if (cb) cb.style.visibility = "hidden";
    const coachEl = $("#frCoach"); if (coachEl) coachEl.remove();
    /* the four numbers have done their job: the sums take their place */
    const nums = $("#frNums"); if (nums) nums.classList.add("solved");
    resolve({ id: "trick", free: true, pct: 67, head: "هذي هي الحيلة!",
      ok: "*اجمع اللي يكمّلون ١٠ أو ١٠٠ أو ١٠٠٠ أول* — والباقي يصير سهل",
      go: "جاهز للجولة الثانية" }, true, total, $$(".fr-sum"));
  }

  /* ---------- round two: with the trick, on the clock ---------- */
  VIEW.r2 = function () {
    const s = sumOf(R2);
    F.item = { id: "r2", clock: true, a: R2.a, shown: toAr(s), pct: 100,
      onAnswer: (ok, t) => { F.t2 = t; F.ok2 = ok; },
      head: () => `صح! في ${fmtSec(F.t2)} ثانية`,
      ok: "٢٥٠ + ٧٥٠ = ١٠٠٠ ، و ٤٧ + ٥٣ = ١٠٠ — شفت؟",
      badHead: "قريب!",
      why: "٢٥٠ + ٧٥٠ = ١٠٠٠ ، و ٤٧ + ٥٣ = ١٠٠ — المجموع ١١٠٠",
      go: "شوف الفرق", badGo: "شوف الفرق" };
    sessFrame(tag("الجولة ٢ — بالحيلة", "exam") +
      `<div class="ln-q">نفس الفكرة، أرقام أكبر. الوقت شغّال</div>` + big(plus(R2.n)) +
      choicesHtml(R2.ch.map(toAr)), CHECK, 70, { clock: true });
    setTimeout(startClock, 250);
  };

  /* ---------- the reveal: the difference, in seconds ---------- */
  VIEW.reveal = function () {
    obState();
    const t1 = F.t1 || 0, t2 = F.t2 || 0, x = t2 > 0 ? t1 / t2 : 1;
    const faster = F.ok2 && x >= 1.15;
    /* a first round that ran long (a phone call, a second read) makes the ratio
       absurd — «×٣٩» reads as a bug — so past ×٦ the seconds saved speak instead */
    const gain = x > 6 ? `وفّرت ${fmtSec(t1 - t2)} ثانية` : `أسرع ×${fmtX(x)}`;
    let head, line;
    if (!F.ok1 && F.ok2) { head = faster ? `صح، و${gain}` : "من غلط… إلى صح"; line = "الأولى طاحت، والثانية — وهي أكبر — *جبتها*. هذا اللي تسويه الحيلة."; }
    else if (faster) { head = gain; line = "وهذي *أول حيلة* بس. في الاختبار عندك قرابة دقيقة للسؤال — كل ثانية توفّرها تروح للسؤال الصعب."; }
    else if (F.ok2) { head = "سريع من أول!"; line = "أنت أصلاً سريع — والحيلة تخليك *أدق* لما تكبر الأرقام. في الاختبار عندك قرابة دقيقة للسؤال."; }
    else { head = "الحيلة صارت معك"; line = "الثانية طاحت؟ عادي — أول مرة دايماً كذا. *الحيلة تثبت مع التكرار*، وبترجع لك في الدروس."; }
    const max = Math.max(t1, t2, .1);
    const bar = (lbl, t, cls, ok) => `<div class="fr-bar ${cls}">
        <span class="fr-bar-l">${lbl}</span>
        <span class="fr-bar-track"><i style="--w:${Math.max(8, Math.round(t / max * 100))}%"></i></span>
        <b class="fr-bar-v" data-t="${t}">${fmtSec(0)}<small> ث</small></b>
        <span class="fr-bar-mk ${ok ? "ok" : "no"}">${ok ? CHECK_BADGE : "✕"}</span>
      </div>`;
    /* the dare goes out as a picture: a story card is what gets passed around,
       a link with a line of text is not. It is drawn now, so the tap shares at once */
    const share = `<button class="fr-share" id="frShare" onclick="FR.share()" hidden><span class="fr-share-th" aria-hidden="true"><img id="frShareImg" alt=""></span><span class="fr-share-tx"><b>تحدَّ ربعك</b><small>صورة جاهزة للستوري</small></span></button>`;
    obFrame(`<div class="fr-reveal">
        ${mascot(faster || F.ok2 ? "celebrate" : "encourage", "fr-rv-duo")}
        <div class="fr-rv-kick">الدرس الأول خلص</div>
        <h1 class="fr-rv-head">${head}</h1>
        <div class="fr-bars">
          ${bar("بطريقتك", t1, "slow", F.ok1)}
          ${bar("بالحيلة", t2, "fast", F.ok2)}
        </div>
        <p class="fr-rv-line">${sayHtml(line).replace(/class="w/g, 'class="w on')}</p>
      </div>`,
      `<button class="btn" onclick="FR.next()">كمّل</button>${share}`, 100, "", "fr-rv", false);
    snd("practice-complete");
    setTimeout(() => buzz([20, 40, 20, 40, 60]), 200);
    /* the seconds count up as the bars grow */
    const vs = $$(".fr-bar-v");
    requestAnimationFrame(() => $$(".fr-bar").forEach((b, k) => setTimeout(() => b.classList.add("on"), 250 + k * 350)));
    vs.forEach((v, k) => {
      const T = +v.dataset.t, t0 = performance.now() + 250 + k * 350, D = 700;
      const tick = () => {
        const p = Math.min(1, Math.max(0, (performance.now() - t0) / D));
        v.innerHTML = fmtSec(Math.round(T * p * 10) / 10) + "<small> ث</small>";
        if (p < 1 && v.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const hd = $(".fr-rv-head");
    if (hd && window.gsap && !reduced()) gsap.fromTo(hd, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, delay: .95, ease: "back.out(2.4)" });
    lessonDone("tens", F.ok1 && F.ok2 ? 100 : F.ok1 || F.ok2 ? 50 : 0);
    cardReady();
  };
  const HOST = /learnqudrati/.test(location.hostname) ? location.host : "learnqudrati.com";
  const HOME = /learnqudrati/.test(location.hostname) ? location.origin + "/" : "https://learnqudrati.com/";
  function shareText() {
    return F && F.ok2 && F.t2
      ? `حليتها في ${fmtSec(F.t2)} ثانية. تقدر أسرع؟ ${plus(R2.n)}`
      : `تقدر تجمعها في ١٠ ثواني؟ ${plus(R2.n)}`;
  }
  /* ---------- the story card: 1080×1920, the dare and the student's own seconds ---------- */
  function cardReady() {
    if (!F) return;
    const run = F;
    drawCard().then(blob => {
      if (!blob || F !== run) return;
      run.card = new File([blob], "qudrati-challenge.png", { type: "image/png" });
      const b = $("#frShare"), img = $("#frShareImg");
      if (!b || !img) return;
      img.src = URL.createObjectURL(blob);
      b.hidden = false;
    }).catch(() => {});
  }
  function drawCard() {
    const W = 1080, H = 1920, FONT = '"Baloo Bhaijaan 2", "Segoe UI", Tahoma, sans-serif';
    const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`800 80px ${FONT}`), document.fonts.load(`700 40px ${FONT}`)]).catch(() => {}) : Promise.resolve();
    const pic = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "assets/mascot/qaddour-celebrate.png"; });
    return Promise.all([fonts, pic]).then(([, im]) => new Promise(res => {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d");
      x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "middle";
      const font = (w, px) => { x.font = `${w} ${px}px ${FONT}`; };
      const fit = (t, w, px, max) => { font(w, px); while (x.measureText(t).width > max && px > 20) { px -= 2; font(w, px); } };
      const rr = (x0, y0, w, h, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#58CC02"); g.addColorStop(1, "#3E9A00");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      /* a few quiet sums in the background, the app's own colours */
      x.globalAlpha = .1; x.fillStyle = "#fff"; font(800, 120);
      [["١٠٠", 170, 470], ["+", 930, 380], ["×", 140, 1640], ["١٠", 940, 1700], ["٪", 900, 140]].forEach(([t, a, b]) => x.fillText(t, a, b));
      x.globalAlpha = 1;
      x.fillStyle = "#fff"; font(800, 112); x.fillText("قدراتي", W / 2, 140);
      font(700, 44); x.globalAlpha = .9; x.fillText("القسم الكمي — بالحيل", W / 2, 222); x.globalAlpha = 1;
      /* the card */
      x.save(); x.shadowColor = "rgba(0,0,0,.18)"; x.shadowOffsetY = 18; x.shadowBlur = 0;
      x.fillStyle = "#fff"; rr(70, 600, W - 140, 1000, 64); x.fill(); x.restore();
      if (im) x.drawImage(im, W / 2 - 170, 300, 340, 340);
      const ok = F.ok2 && F.t2, t1 = F.t1 || 0, t2 = F.t2 || 0, faster = ok && t1 > t2 * 1.15;
      x.fillStyle = "#58A700";
      fit(ok ? `حليتها في ${fmtSec(t2)} ثانية` : "تقدر تجمعها في ١٠ ثواني؟", 800, 92, W - 260);
      x.fillText(ok ? `حليتها في ${fmtSec(t2)} ثانية` : "تقدر تجمعها في ١٠ ثواني؟", W / 2, 745);
      x.fillStyle = "#4B4B4B"; font(800, 60); x.fillText(ok ? "تقدر أسرع مني؟" : "بدون آلة حاسبة", W / 2, 845);
      /* the sum itself, as the dare */
      x.fillStyle = "#F7F7F7"; rr(130, 920, W - 260, 200, 40); x.fill();
      x.strokeStyle = "#E5E5E5"; x.lineWidth = 6; x.stroke();
      /* a canvas does not order a run of Arabic-Indic numbers the way the page does:
         right-to-left marks around each sign keep the first number on the right */
      const dare = "\u200F" + R2.n.map(toAr).join(" \u200F+\u200F ") + " \u200F=\u200F ؟";
      x.fillStyle = "#4B4B4B"; fit(dare, 800, 88, W - 320); x.fillText(dare, W / 2, 1022);
      if (faster) {
        const max = Math.max(t1, t2, .1), row = (lbl, t, col, y) => {
          x.textAlign = "right"; x.fillStyle = "#777"; fit(lbl, 800, 44, 230); x.fillText(lbl, W - 140, y);
          x.fillStyle = "#F2F2F2"; rr(300, y - 20, 380, 40, 20); x.fill();
          const w = Math.max(40, 380 * t / max); x.fillStyle = col; rr(300 + 380 - w, y - 20, w, 40, 20); x.fill();
          x.textAlign = "left"; x.fillStyle = "#4B4B4B"; font(800, 48); x.fillText(fmtSec(t) + " ث", 140, y);
          x.textAlign = "center";
        };
        row("قبل الحيلة", t1, "#FF9600", 1235);
        row("بعد الحيلة", t2, "#58CC02", 1335);
        x.fillStyle = "#A568CC"; font(800, 46); x.fillText("الحيلة؟ تلقاها في قدراتي", W / 2, 1480);
      } else {
        x.fillStyle = "#777"; font(700, 46); x.fillText("فيها حيلة تخليك تشوفها بنظرة", W / 2, 1250);
        x.fillStyle = "#A568CC"; font(800, 50); x.fillText("تلقاها في قدراتي — مجاناً", W / 2, 1360);
      }
      x.fillStyle = "#fff"; font(800, 58); x.fillText("جرّب التحدي", W / 2, 1720);
      font(800, 64); x.direction = "ltr"; x.fillText(HOST, W / 2, 1810);
      c.toBlob(b => res(b), "image/png");
    }));
  }
  FR.share = function () {
    if (!F) return;
    snd("choice-select");
    const f = F.card, text = shareText();
    try {
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text: text + " " + HOME }).catch(() => {}); return; }
    } catch (e) {}
    if (f) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove();
      toast("انحفظت الصورة — نزّلها ستوري وتحدَّ ربعك");
      return;
    }
    if (navigator.share) { navigator.share({ title: "قدراتي", text, url: HOME }).catch(() => {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text + " " + HOME).then(() => toast("تم نسخ التحدي — الصقه لربعك"), () => {});
  };

  /* ---------- the cliffhanger ---------- */
  VIEW.cliff = function () {
    F.sessPct = 0;
    obFrame(obTop("point", "الدرس الجاي فيه *فخ مشهور*… أغلب اللي يحلونه بسرعة يطيحون فيه. تتحداني؟",
      `<div class="obt-chips fr-chips"><span>دقيقتين</span><span>وسؤال بمستوى القدرات في آخره</span></div>`),
      `<button class="btn" onclick="FR.dare()">أتحداك</button><button class="login-skip" onclick="FR.skipL2()">بعدين</button>`,
      100, "", "ob-hello fr-cliff", false);
    setTimeout(() => buzz([40, 200, 90]), 250);
  };
  FR.dare = function () { snd("start-lesson"); F.l2 = true; F.dir = 1; F.i = STEPS.indexOf("g2"); F.sessPct = 0; show(); };
  FR.skipL2 = function () { snd("continue"); F.dir = 1; F.i = STEPS.indexOf("when"); show(); };

  /* ---------- lesson two: «الفخ» ---------- */
  const L2PCT = s => Math.round((L2.indexOf(s) + 1) / L2.length * 100);
  VIEW.g2 = function () {
    F.item = { id: "g2", free: true, a: 1, shown: "١٤", pct: L2PCT("g2"),
      head: "ما طحت فيه!", ok: "بس خلّنا نتأكد إنها مو صدفة…",
      badHead: "طحت في الفخ!",
      why: s => s === 0 ? "جمعت أول: ٢ + ٣ = ٥ ثم × ٤ = ٢٠. بس *الضرب يسبق الجمع* — الشاشة الجاية بتوريك" : "مو كذا — الشاشة الجاية بتوريك الترتيب الصح",
      go: "وريني ليش", badGo: "وريني ليش" };
    sessFrame(tag("خمّن بسرعة") + `<div class="ln-q">كم الناتج؟</div>` + big("٢ + ٣ × ٤") +
      choicesHtml(["٢٠", "١٤", "٢٤"]), CHECK, 4);
  };
  /* tap the operation that goes first: the expression collapses under the finger */
  VIEW.tap2 = function () {
    F.tap = 0;
    sessFrame(tag("الحيلة") + `<div class="ln-q">اضغط العملية اللي <b class="ln-hl">تنحسب أول</b></div>
      <div class="fr-expr" id="frExpr" dir="rtl">
        <span class="fr-tok" data-t="a">٢</span>
        <button class="fr-op" data-o="+" onclick="FR.op('+')">+</button>
        <span class="fr-grp" id="frGrp"><span class="fr-tok">٣</span><button class="fr-op" data-o="x" onclick="FR.op('x')">×</button><span class="fr-tok">٤</span></span>
      </div>
      ${coach("teach", "فكّر: *مين له الأولوية*؟ الجمع ولا الضرب؟")}`,
      `<button class="btn" id="checkBtn" disabled>اضغط العملية</button>`, L2PCT("g2"));
    sayPlay(200);
  };
  FR.op = function (o) {
    if (!F || F.locked) return;
    const ex = $("#frExpr");
    if (F.tap === 0 && o === "+") {
      snd("tile-remove"); buzz([24, 60, 24]);
      const b = ex.querySelector('[data-o="+"]');
      if (window.gsap && !reduced()) gsap.fromTo(b, { x: 0 }, { keyframes: [{ x: -7, duration: .05 }, { x: 7, duration: .06 }, { x: -5, duration: .05 }, { x: 0, duration: .06 }] });
      coachSay("لو جمعت أول بتطلع *٢٠* — وهذا الفخ نفسه! جرّب الثانية", "encourage");
      return;
    }
    if (F.tap === 0 && o === "x") {
      F.tap = 1; snd("pair-match"); buzz(14);
      const g = $("#frGrp");
      g.classList.add("hot");
      setTimeout(() => {
        g.outerHTML = `<span class="ln-tile fr-chip" id="frTwelve"><span class="nw">١٢</span></span>`;
        adWave([$("#frTwelve")]);
        coachSay("*٣ × ٤ = ١٢* أول. الحين باقي عملية وحدة…", "cheer");
      }, 380);
      return;
    }
    if (F.tap === 1 && o === "+") {
      F.tap = 2; F.locked = true;
      setTimeout(() => {
        ex.innerHTML = `<span class="ln-tile fr-chip fr-final" id="frFourteen"><span class="nw">١٤</span></span>`;
        const c = $("#frCoach"); if (c) c.classList.add("off");
        const cb = $("#checkBtn"); if (cb) cb.style.visibility = "hidden";
        resolve({ id: "tap2", free: true, pct: L2PCT("tap2"), head: "١٤ — بالترتيب الصح",
          ok: "*الضرب قبل الجمع* — حتى لو جا الجمع أول في السطر", go: "القاعدة كاملة" }, true, null, [$("#frFourteen")]);
      }, 200);
    }
  };
  /* the whole rule, once, after they have felt it */
  VIEW.rule2 = function () {
    const rows = [["١", "الأقواس", "( )"], ["٢", "الأسس", "٣²"], ["٣", "الضرب والقسمة", "× ÷"], ["٤", "الجمع والطرح", "+ −"]];
    sessFrame(`<div class="ln-see fr-rule2">
        <div class="ln-kick">القاعدة</div>
        <h1 class="ln-h">مين يبدأ أول؟</h1>
        <div class="fr-ladder">${rows.map((r, k) => `<div class="fr-rung" style="--d:${(.15 + k * .28).toFixed(2)}s"><span class="fr-rk">${r[0]}</span><b>${r[1]}</b><span class="fr-rs nw">${r[2]}</span></div>`).join("")}</div>
        <div class="fr-rule-note" style="--d:1.35s">${BULB_SVG}<span>الضرب والقسمة نفس الدرجة، وكذلك الجمع والطرح: <b>بالترتيب من اليمين</b></span></div>
      </div>`,
      `<button class="btn" onclick="FR.next()">جرّبني</button>`, L2PCT("rule2"));
    $$(".fr-rung").forEach((r, k) => setTimeout(() => { if (r.isConnected) snd("rule-terms-light"); }, 150 + k * 280));
  };
  /* three quick ones: the same trap, then the bracket, then the tie */
  VIEW.q2a = function () {
    F.item = { id: "q2a", a: 2, shown: "٤", pct: L2PCT("q2a"),
      head: "ولا طحت!", ok: "٢ × ٣ = ٦ أول ، ثم ١٠ − ٦ = ٤",
      why: s => s === 0 ? "طرحت أول! ٢ × ٣ = ٦ أول ، ثم ١٠ − ٦ = ٤" : "٢ × ٣ = ٦ أول ، ثم ١٠ − ٦ = ٤" };
    sessFrame(tag("سريعة ١ من ٣", "recall") + `<div class="ln-q">كم الناتج؟</div>` + big("١٠ − ٢ × ٣") +
      choicesHtml(["٢٤", "١٦", "٤"]), CHECK, L2PCT("rule2"));
  };
  VIEW.q2b = function () {
    F.item = { id: "q2b", a: 0, shown: "٢٠", pct: L2PCT("q2b"),
      head: "القوس غيّر كل شي!", ok: "القوس أول: ٢ + ٣ = ٥ ، ثم × ٤ = ٢٠",
      why: "القوس له الأولوية: ٢ + ٣ = ٥ ، ثم ٥ × ٤ = ٢٠" };
    sessFrame(tag("سريعة ٢ من ٣", "recall") + `<div class="ln-q">والحين؟ انتبه للقوس</div>` + big("(٢ + ٣) × ٤") +
      choicesHtml(["٢٠", "١٤", "٢٤"]), CHECK, L2PCT("q2a"));
  };
  VIEW.q2c = function () {
    F.item = { id: "q2c", a: 1, shown: "خطأ — الناتج ١٦", pct: L2PCT("q2c"),
      head: "صح — الناتج ١٦!", ok: "نفس الدرجة؟ من اليمين: ٨ ÷ ٢ = ٤ ، ثم ٤ × ٤ = ١٦",
      why: "الضرب والقسمة نفس الدرجة، فنمشي من اليمين: ٨ ÷ ٢ = ٤ ، ثم ٤ × ٤ = ١٦" };
    sessFrame(tag("سريعة ٣ من ٣", "recall") + `<div class="ln-q ln-q-tf">صح ولا خطأ؟</div>` + big("٨ ÷ ٢ × ٤ = ١") +
      learnChoices([`<span class="tf-ico ok">✓</span><span class="ch-txt">صح</span>`, `<span class="tf-ico no">✕</span><span class="ch-txt">خطأ</span>`], " ch-grid n2 ln-tf").replace(/A\.pick\(/g, "FR.pick("),
      CHECK, L2PCT("q2b"));
  };
  /* a real exam-style question, to prove it holds under pressure */
  VIEW.exam2 = function () {
    F.item = { id: "exam2", a: 3, shown: "١١", pct: 100,
      head: "بمستوى القدرات — وحليته!", ok: "القوس: ٣ ← الأس: ٩ ← ٢ × ٩ ÷ ٦ = ٣ ← ٨ + ٣ = ١١",
      why: s => s === 1 ? "جمعت ٨ + ٢ أول! الترتيب: القوس ٣ ، الأس ٩ ، ثم ٢ × ٩ ÷ ٦ = ٣ ، وأخيراً ٨ + ٣ = ١١"
        : "القوس: ٧ − ٤ = ٣ ، الأس: ٣² = ٩ ، ثم ٢ × ٩ ÷ ٦ = ٣ ، وأخيراً ٨ + ٣ = ١١" };
    sessFrame(tag(`${ico("star", 14)}سؤال قدرات`, "exam") + `<div class="ln-q">كم قيمة المقدار؟</div>` + big("٨ + ٢ × (٧ − ٤)² ÷ ٦") +
      choicesHtml(["٩", "١٥", "٢٧", "١١"], " ch-grid n4"), CHECK, L2PCT("q2c"));
  };
  /* lesson two's win: a short, honest tally */
  VIEW.win2 = function () {
    obState();
    const ids = ["q2a", "q2b", "q2c", "exam2"];
    const right = ids.filter(k => F.first[k]).length;
    const acc = Math.round(right / ids.length * 100);
    const head = acc === 100 ? "ولا طحت ولا مرة!" : acc >= 50 ? "الفخ صار مكشوف لك" : "الحين تعرف الفخ";
    const sub = F.first.exam2 ? "وحليت *سؤال بمستوى القدرات* في آخر الدرس." : "والسؤال الأخير بيرجع لك في المراجعة — وبتحله.";
    obFrame(`<div class="fr-reveal fr-win2">
        ${mascot("celebrate", "fr-rv-duo")}
        <div class="fr-rv-kick">الدرس الثاني خلص</div>
        <h1 class="fr-rv-head">${head}</h1>
        <div class="fr-stats">
          <div class="fr-stat"><b>${toAr(right)}/${toAr(ids.length)}</b><span>صح من أول محاولة</span></div>
          <div class="fr-stat"><b>٢</b><span>حيل في جيبك</span></div>
        </div>
        <p class="fr-rv-line">${sayHtml(sub).replace(/class="w/g, 'class="w on')}</p>
      </div>`,
      `<button class="btn" onclick="FR.next()">كمّل</button>`, 100, "", "fr-rv", false);
    snd("practice-complete");
    setTimeout(() => buzz([20, 40, 20, 40, 60]), 200);
    const hd = $(".fr-rv-head");
    if (hd && window.gsap && !reduced()) gsap.fromTo(hd, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, delay: .3, ease: "back.out(2.4)" });
    lessonDone("ops", acc);
  };

  /* ---------- only now: who are you? ---------- */
  const askPct = s => Math.round((ASKS.indexOf(s) + 1) / (ASKS.length + 1) * 100);
  function optList(field, list, render) {
    return `<div class="ob-list fr-list" role="radiogroup">${list.map((o, i) => {
      const on = String(F[field]) === String(o.k);
      return `<button class="ob-opt${on ? " sel" : ""}" role="radio" aria-checked="${on}" data-v="${o.k}" style="--d:calc(var(--se, .25s) + ${(i * 0.07).toFixed(2)}s)" onclick="FR.opt('${field}','${o.k}')">${render(o, i)}</button>`;
    }).join("")}</div>`;
  }
  const askCta = v => `<button class="btn" id="obGo" onclick="FR.next()" ${v == null ? "disabled" : ""}>المتابعة</button>`;
  FR.opt = function (field, v) {
    if (!F) return;
    F[field] = field === "goal" ? +v : v;
    if (field === "goal") { obGoalFx(v); ringReplay(v); } else { snd("ob-pick", () => sndTap()); buzz(12); }
    $$(".ob-opt").forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle("sel", on); b.setAttribute("aria-checked", on); });
    const list = field === "exam" ? EXAM : field === "aim" ? AIM : null;
    obReact(list ? list.find(o => o.k === v).say : goalSay(+v));
    const go = $("#obGo"); if (go) go.disabled = false;
  };
  VIEW.when = function () {
    obState();
    obFrame(`${obSide("encourage", "حلو! الحين أبي أفصّل لك خطة. *متى اختبارك؟*")}
      ${optList("exam", EXAM, o => `<span class="ob-tx"><b>${o.t}</b><span>${o.s}</span></span>`)}`,
      askCta(F.exam), askPct("when"), "FR.back()", "ob-level fr-ask", true);
  };
  VIEW.aim = function () {
    obState();
    obFrame(`${obSide("point", "وكم *الدرجة* اللي تبيها؟")}
      ${optList("aim", AIM, o => `<span class="ob-tx"><b>${o.t}</b><span>${o.s}</span></span>`)}`,
      askCta(F.aim), askPct("aim"), "FR.back()", "ob-level fr-ask", true);
  };
  VIEW.goal = function () {
    obState();
    obFrame(`${obSide("encourage", "كم سؤال تقدر تحل *يومياً*؟")}
      <div class="ob-list gl-list" role="radiogroup" aria-label="هدفك اليومي">${GOALS.map((g, i) => {
        const on = F.goal === g;
        return `<button class="ob-opt${on ? " sel" : ""}" role="radio" aria-checked="${on}" data-v="${g}" style="--d:calc(var(--se, .25s) + ${(i * 0.07).toFixed(2)}s)" onclick="FR.opt('goal','${g}')">
          ${g === recGoal() ? `<span class="gl-badge">مقترح لك</span>` : ""}
          ${goalRing(g, i)}
          <span class="ob-tx"><b>${qCount(g)} يومياً</b><span>يعني <em class="fr-gm">${toAr(g * 30)} سؤال</em> بالشهر</span></span>
          <span class="gl-tag">${OB_GOALS[g][0]}</span></button>`;
      }).join("")}</div>
      <p class="ob-note">تقدر تغيّره من الإعدادات وقت ما تبي</p>`,
      askCta(F.goal), askPct("goal"), "FR.back()", "ob-goal fr-goal", true);
  };
  /* a goal drawn as a day's ring with the minutes it costs in its middle: a
     third, two thirds, a full ring. Picking one draws its ring again */
  const RING_C = 2 * Math.PI * 21;
  const RING_TONE = { 5: "var(--green)", 10: "var(--blue)", 20: "var(--orange)" };
  function goalRing(g, i) {
    const f = { 5: 1 / 3, 10: 2 / 3, 20: 1 }[g] || .5, mins = Math.max(1, Math.round(g * 36 / 60));
    return `<span class="fr-ring" style="--tone:${RING_TONE[g] || "var(--blue)"};--len:${(f * RING_C).toFixed(1)};--c:${RING_C.toFixed(1)};--rd:calc(var(--se, .25s) + ${(.15 + i * .1).toFixed(2)}s)" aria-hidden="true">
      <svg viewBox="0 0 52 52"><circle class="fr-ring-bg" cx="26" cy="26" r="21"/><circle class="fr-ring-arc" cx="26" cy="26" r="21"/></svg>
      <span class="fr-ring-n"><b>${toAr(mins)}</b><small>${mins >= 3 && mins <= 10 ? "دقائق" : "دقيقة"}</small></span></span>`;
  }
  function ringReplay(v) {
    $$(".gl-list .ob-opt").forEach(b => {
      const r = b.querySelector(".fr-ring"); if (!r) return;
      r.classList.toggle("go", false);
      if (b.dataset.v === String(v)) { void r.offsetWidth; r.classList.toggle("go", true); }
    });
  }
  /* the goal that fits the exam: the closer it is, the bigger the suggestion */
  function recGoal() {
    if (!F) return DAILY_GOAL;
    if (F.exam === "m1") return 20;
    if (F.exam === "m6" && (F.aim === "pass" || F.aim === "70")) return 5;
    return 10;
  }

  /* ---------- the plan, sealed by holding ---------- */
  function planNumbers() {
    const all = allLessons();
    let total = 0, done = 0;
    all.forEach(l => {
      const L = learnSet(l.key);
      const n = L && L.lessons ? L.lessons.length : 1;      // a node with no short lessons is one lesson
      total += n;
      if (L && L.lessons) done += learnRec(l.key).done.length;
    });
    const left = Math.max(1, total - done);
    const perDay = Math.max(1, Math.round((F.goal || DAILY_GOAL) / 5));     // a short lesson grades about five answers
    const days = Math.ceil(left / perDay);
    const ex = EXAM.find(e => e.k === F.exam) || EXAM[3];
    const end = new Date(Date.now() + days * 864e5);
    const month = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"][end.getMonth()];
    return { total, done, left, perDay, days, fits: days <= ex.days, ex, endLabel: toAr(end.getDate()) + " " + month };
  }
  VIEW.plan = function () {
    obState();
    const P = planNumbers();
    const aim = AIM.find(a => a.k === F.aim) || AIM[1];
    const tight = !P.fits && F.exam !== "none";
    const say = tight ? "خطتك جاهزة — بس الوقت *ضيّق*. زِد هدفك اليومي وتلحق." : "خطتك جاهزة! *ثبّتها* وأول يوم محسوب لك.";
    obFrame(`${obSide("cheer", say)}
      <div class="fr-plan">
        <div class="fr-plan-row"><span>${ico("target", 22)}</span><b>هدفك</b><em>${aim.t}</em></div>
        <div class="fr-plan-row"><span>${ico("book", 22)}</span><b>خلّصت</b><em>${toAr(P.done)} من ${toAr(P.total)} درس</em></div>
        <div class="fr-plan-row"><span>${ico("timer", 22)}</span><b>كل يوم</b><em>${qCount(F.goal)} · ${goalTime(F.goal)}</em></div>
        <div class="fr-plan-row ${tight ? "warn" : "good"}"><span>${ico("streak", 22)}</span><b>تختم المنهج</b><em>${tight ? "بعد موعد اختبارك" : "قرابة " + P.endLabel}</em></div>
        ${tight && F.goal < 20 ? `<button class="fr-plan-up" onclick="FR.bump()">خلّها ${qCount(20)} يومياً</button>` : ""}
      </div>`,
      `<button class="btn fr-hold" id="frHold" aria-label="اضغط مطوّل وثبّت خطتك"><i class="fr-hold-fill"></i><span>اضغط مطوّل وثبّت الخطة</span></button>`,
      askPct("plan"), "FR.back()", "fr-plan-scr", true);
    bindHold();
  };
  FR.bump = function () { F.goal = 20; snd("ob-goal-pick"); VIEW.plan(); };
  function bindHold() {
    const b = $("#frHold"); if (!b) return;
    const fill = b.querySelector(".fr-hold-fill"), D = reduced() ? 500 : 1100;
    let t0 = 0, notes = 0;
    const set = p => { fill.style.transform = `scaleX(${p})`; };
    const stop = () => {
      cancelAnimationFrame(holdRaf);
      if (b.classList.contains("done")) return;
      b.classList.remove("held");
      fill.style.transition = "transform .25s ease"; set(0);
    };
    const frame = () => {
      const p = Math.min(1, (performance.now() - t0) / D);
      set(p);
      const n = Math.floor(p * 6);
      if (n > notes) { notes = n; cvTone(440 + n * 70, 0, .09, "triangle", .07); buzz(8 + n * 2); }
      if (p >= 1) { b.classList.add("done"); commit(); return; }
      holdRaf = requestAnimationFrame(frame);
    };
    b.addEventListener("pointerdown", e => {
      if (b.classList.contains("done")) return;
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      t0 = performance.now(); notes = 0; b.classList.add("held");
      fill.style.transition = "none";
      holdRaf = requestAnimationFrame(frame);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => b.addEventListener(ev, stop));
    /* a keyboard or a screen reader cannot hold: a press is enough there */
    b.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !b.classList.contains("done")) { e.preventDefault(); b.classList.add("done"); set(1); commit(); } });
  }

  /* ---------- the bookkeeping ---------- */
  function lessonDone(lid, acc) {
    const key = allLessons()[0].key;
    K.S.learn = K.S.learn || {};
    const rec = K.S.learn[key] = learnRec(key);
    rec.acc = rec.acc || {};
    if (rec.done.indexOf(lid) < 0) {
      rec.done.push(lid);
      gainXP(lid === "tens" ? 15 : 20); gainGems(lid === "tens" ? 10 : 15);
    }
    rec.acc[lid] = Math.max(rec.acc[lid] || 0, acc);
    const p = K.S.lessons[key] = K.S.lessons[key] || { stars: 0, plays: 0 };
    if (!F.counted[lid]) { F.counted[lid] = 1; p.plays++; }
    p.last = todayKey();
    if (!K.S.user) K.S.user = { name: "ضيف", guest: true };
    K.S.joined = K.S.joined || todayKey();
    save();
  }
  function commit() {
    snd("streak-open", null, "streak-charge");
    buzz([30, 60, 30, 60, 120]);
    const b = $("#frHold");
    if (b && window.gsap && !reduced()) gsap.fromTo(b, { scale: 1 }, { keyframes: [{ scale: 1.06, duration: .12 }, { scale: 1, duration: .2, ease: "back.out(3)" }] });
    if (!K.S.user) K.S.user = { name: "ضيف", guest: true };
    K.S.joined = K.S.joined || todayKey();
    K.S.goal = F.goal || DAILY_GOAL;
    K.S.level = K.S.level || (F.aim === "90" ? "mid" : F.aim === "pass" ? "new" : "basic");
    K.S.fr = { exam: F.exam, aim: F.aim, t1: F.t1, t2: F.t2, ok1: F.ok1, ok2: F.ok2, l2: F.l2, at: todayKey() };
    K.S.placeAsked = true; K.S.introSeen = true;
    const up = bumpStreak();
    save();
    /* the day's flame plays over this screen, not over the path: on the path the
       tab bar sits above the celebration and hid its «متابعة» (a tap there hit
       the tab bar). After it, tomorrow is fixed before the student leaves */
    setTimeout(() => {
      clearAll();
      const next = () => { if (!F) return; F.dir = 1; F.i = STEPS.indexOf("remind"); show(); };
      if (up) showStreakCelebration(K.S.streak.count, next); else next();
    }, 450);
  }

  /* ---------- tomorrow, fixed now: a time, and a reminder that does not need us ----------
     Without a server there is no push, so the reminder lives where the student
     already looks: their own calendar. Naming the hour is the point — a plan
     with a when and a where is kept far more often than a plain intention. */
  const TIMES = [{ h: 16, t: "٤ العصر" }, { h: 19, t: "٧ المسا" }, { h: 21, t: "٩ الليل" }, { h: 23, t: "١١ الليل" }];
  const timeLbl = h => (TIMES.find(o => o.h === h) || TIMES[2]).t;
  /* the node's next short lesson, the one tomorrow opens */
  function nextLesson() {
    const first = allLessons()[0], L = learnSet(first.key);
    if (!L || !L.lessons) return null;
    const done = learnRec(first.key).done, li = L.lessons.findIndex(l => done.indexOf(l.id) < 0);
    return li < 0 ? null : { first, li, les: L.lessons[li] };
  }
  function teaser(nx, kick) {
    if (!nx) return "";
    if (nx.les.id === "series") return `<div class="fr-tease"><span class="fr-tease-k">${kick}</span><div class="fr-tease-big"><span class="nw">١ + ٢ + ٣ + … + ١٠٠</span></div><span class="fr-tease-s">تجمعها كلها بخطوة وحدة</span></div>`;
    if (nx.les.id === "ops") return `<div class="fr-tease"><span class="fr-tease-k">${kick}</span><div class="fr-tease-big"><span class="nw">٢ + ٣ × ٤</span></div><span class="fr-tease-s">الفخ المشهور — أغلب اللي يستعجلون يطيحون فيه</span></div>`;
    return `<div class="fr-tease"><span class="fr-tease-k">${kick}</span><div class="fr-tease-t">${nx.les.title}</div></div>`;
  }
  VIEW.remind = function () {
    obState();
    F.rem = F.rem || null;
    obFrame(`${obSide("cheer", "سلسلتك بدأت! *متى أذكّرك بكرة؟*", "اختر الوقت اللي بتكون فاضي فيه")}
      ${teaser(nextLesson(), "بكرة")}
      <div class="fr-times" role="radiogroup" aria-label="وقت التذكير">${TIMES.map((o, i) => `<button class="ob-opt fr-time${F.rem === o.h ? " sel" : ""}" role="radio" aria-checked="${F.rem === o.h}" data-v="${o.h}" style="--d:calc(var(--se, .25s) + ${(i * 0.06).toFixed(2)}s)" onclick="FR.remPick(${o.h})"><b>${o.t}</b></button>`).join("")}</div>
      <p class="ob-note fr-rem-note" id="frRemNote">تذكير يومي في تقويم جوالك — تحذفه وقت ما تبي</p>`,
      `<button class="btn" id="obGo" onclick="FR.remSet()" ${F.rem ? "" : "disabled"}>حطه في تقويمي</button><button class="login-skip" onclick="FR.finish()">بدون تذكير</button>`,
      100, "", "fr-remind", false);
  };
  FR.remPick = function (h) {
    if (!F) return;
    F.rem = h; snd("ob-pick", () => sndTap()); buzz(12);
    $$(".fr-time").forEach(b => { const on = +b.dataset.v === h; b.classList.toggle("sel", on); b.setAttribute("aria-checked", on); });
    obReact(`*${timeLbl(h)}* — اتفقنا. درس واحد وتصير سلسلتك *يومين*.`);
    const go = $("#obGo"); if (go) go.disabled = false;
  };
  const pad = n => String(n).padStart(2, "0");
  /* Android: Google Calendar's own form. Everywhere else: a static calendar file,
     one per hour (assets/remind/), a daily event at that local hour — iPhone
     Safari opens it as «add to calendar». The second try always takes the file */
  FR.remSet = function (file) {
    if (!F || !F.rem) return;
    const h = F.rem, d = new Date(Date.now() + 864e5), day = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    const ua = navigator.userAgent || "", ics = `assets/remind/qudrati-${h}.ics`;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    try {
      if (/Android/.test(ua) && !file) {
        let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
        const q = new URLSearchParams({ action: "TEMPLATE", text: "قدراتي: درس اليوم", dates: `${day}T${pad(h)}0000/${day}T${pad(h)}1000`,
          details: "درس واحد ويكبر حماسك\n" + HOME, recur: "RRULE:FREQ=DAILY;UNTIL=20271231T235959" });
        if (tz) q.set("ctz", tz);
        window.open("https://calendar.google.com/calendar/render?" + q.toString(), "_blank", "noopener");
      } else if (ios) location.href = ics;
      else { const a = document.createElement("a"); a.href = ics; a.download = "qudrati-reminder.ics"; document.body.appendChild(a); a.click(); a.remove(); }
    } catch (e) {}
    K.S.fr = Object.assign(K.S.fr || {}, { rem: h });
    save();
    snd("ob-goal-pick"); buzz([20, 40, 60]);
    obReact(`تم! *موعدنا بكرة ${timeLbl(h)}*. ولو ما طلع التذكير، افتح التقويم وتأكد إنه انضاف.`);
    const cta = $(".ob-cta");
    if (cta) cta.innerHTML = `<button class="btn" onclick="FR.finish()">يلا للمسار</button><button class="login-skip" onclick="FR.remSet(true)">ما انضاف؟ نزّل ملف التقويم</button>`;
  };
  FR.finish = function () {
    if (!F) return;
    snd("continue");
    if (F.rem) K.S.fr = Object.assign(K.S.fr || {}, { rem: F.rem });
    save();
    clearAll();
    F = null; K.OB = null;
    go("path");
  };

  /* ---------- the first time back: one screen, one tap into today's lesson ----------
     The second day decides more than any other whether a student stays. Coming
     back to a map of eight nodes asks them to choose; this asks nothing. It shows
     once, for a student the first run itself started, and never for an old save. */
  const yKey = () => { const y = new Date(Date.now() - 864e5); return y.getFullYear() + "-" + (y.getMonth() + 1) + "-" + y.getDate(); };
  FR.welcomeBack = function () {
    const S = K.S, fr = S.fr;
    if (!fr || !fr.at || fr.back || fr.at === todayKey() || !S.placeAsked) return false;
    const nx = nextLesson(); if (!nx) return false;
    fr.back = todayKey(); save();
    F = null; K.OB = { dir: 1, pct: 0, fr: true };
    const st = S.streak || {}, alive = st.last === yKey() && st.count > 0;
    const onTime = fr.rem && Math.abs(new Date().getHours() + new Date().getMinutes() / 60 - fr.rem) <= 1.5;
    const say = alive
      ? `${onTime ? "جيت *على الموعد*!" : "رجعت!"} درس اليوم يخلّي سلسلتك *${toAr(st.count + 1)} أيام*.`.replace("*٢ أيام*", "*يومين*")
      : "أهلاً من جديد! *ولا يهمك* — سلسلة جديدة تبدأ بدرس واحد اليوم.";
    obFrame(obTop(alive ? "cheer" : "wave", say, teaser(nx, "درس اليوم") +
        `<div class="obt-chips fr-chips"><span>${ico("timer", 16)} قرابة ٣ دقائق</span><span>أول سؤال: حيلة أمس</span></div>`),
      `<button class="btn" onclick="FR.today()">يلا — درس اليوم</button><button class="login-skip" onclick="FR.home()">أشوف المسار</button>`,
      0, "FR.home()", "ob-hello fr-back", false);
    setTimeout(() => buzz([30, 140, 70]), 250);
    return true;
  };
  FR.today = function () {
    const nx = nextLesson();
    K.OB = null;
    if (!nx) { go("path"); return; }
    snd("start-lesson");
    A.startLearn(nx.first.dom.key, nx.first.les.key, nx.li);
  };
  FR.home = function () { snd("continue"); K.OB = null; go("path"); };
  return FR;
};
