/* Short lessons — what a path node teaches, in three-minute pieces.

   A node used to be one chapter of the book read off cards. Here it is four to six
   short lessons, each one idea, each taught by doing:
     اكتشف — a guess (free: no heart, not counted), then a `see` card that unfolds
             the trick in big numbers, row by row
     جرّب  — `fill`: the trick's one step, completed from tiles
     ثبّت  — `pick` / `tf` / `type` / `pairs` / `order`: quick reps in several shapes
     تحدَّ — `bank`: one real question from js/data/<domain>.js, by id

   An item is an object, or a function of R (LRNG in app.js: R.int, R.pick, R.ar for
   Arabic numerals, R.opts for an answer plus its likely wrong neighbours) that returns
   one — so a replay, or a missed item coming back at the end of the lesson, arrives
   with new numbers instead of an answer to remember.

   Item fields:
     see   { kick, h, rows: ["~slow", "· note", "!result", "plain"], rule, num, go }
             a `rule` marks its terms *…* and must carry `num`; the app follows the card
             with two screens the student fills: the rule's *terms*, then the rule as
             numbers — num { q: the worked sum, eq: "{٨٠} = {٢٠} × {٤}" (each {x} a
             blank, "\n" between lines), lab: [a caption per blank], more: [wrong
             tiles], any: n (the first n blanks in any order) }
     pick  { q, big, ch: [...], a: "the right choice's text", why: "…" | { "wrong choice": "…" }, ok, free, recall, keep }
     tf    { q, big, a: true|false, why, ok }
     fill  { q, eq: "… _ …", tiles: [...], a: [one per _], why, ok }
     type  { q, big, a: "٢٧٠" | ["٢٧٠", …], unit, keys: ["−"], why, ok }
     pairs { q, p: [[left, right], …] }   — every left and every right distinct
     order { q, big, tiles: [in the right order], why }
     bank  { id, why }
   *x* in any text marks the one number the eye should land on.

   `why` is written for the specific wrong answer where it can be — "you forgot the
   ÷ ٢" teaches; "the answer is ٥٥" does not. `ok` is one line that says why the right
   answer is right, in the words of the rule.

   node tools/validate_learn.js — runs every generator, checks every answer is among
   its choices, every bank question of a node is served exactly once, no Latin digits. */
window.QLEARN = window.QLEARN || {};

(function () {
  const plus = (xs) => xs.join(" + ");
  /* a count with its noun as Arabic counts it: ٣–١٠ take the plural, ١١–٩٩ the singular with its tanween, a round hundred
     the singular as it stands (QA, 2026-11-08: «٢٥ أزواج»، «١٢ طلاب»، «١٢٦ ريال») */
  /* «كرة زرقاء واحدة»، «كرتان زرقاوان»، «٤ كرات زرقاء» */
  const balls = (n, one, two) => n === 1 ? `كرة ${one} واحدة` : n === 2 ? `كرتان ${two}` : `${"٠١٢٣٤٥٦٧٨٩"[n] || n} كرات ${one}`;
  const cnt = (R, n, pl, acc, gen) => { const m = n % 100; return `${R.ar(n)} ${m >= 3 && m <= 10 ? pl : m >= 11 ? acc : gen || acc}`; };
  /* the Duolingo flow's draws (node 1, lessons 1 and 2); lesson 1's are small, every result in the head at a glance (the
     user, 2026-12-05: «make numbers little bit easy») */
  const opsSub = R => { const b = R.int(2, 4), c = R.int(2, 5); return [b * c + R.int(2, 9), b, c]; };
  const opsPar = R => { const c = R.int(5, 9); return [R.int(2, 5), c, R.int(1, c - 2)]; };
  const opsPow = R => { for (;;) { const a = R.int(2, 9), b = R.int(2, 3), c = R.int(2, 4); if (a !== b * b * c) return [a, b, c]; } };
  /* a bracket with a power on it, small: b × (c − d)² with c − d of ٢ or ٣ (the user, 2026-12-20, on ٤ × (٦ − ٢): «add اس … make
     it a little harder») */
  const opsParPow = R => { const b = R.int(2, 5), k = R.int(2, 3), c = R.int(k + 2, 9); return [b, c, c - k]; };
  const opsDiv = R => { for (;;) { const b = R.int(2, 4), c = R.int(2, 3); if (b !== c) return [b * c * R.int(2, 3), b, c]; } };
  /* «قارن»: a ÷ b × c against b × c ÷ a, the same three numbers, with a = b × m and c = m × t so both come out whole (m² t and t) */
  const opsCmp = R => { for (;;) { const m = R.int(2, 3), t = R.int(2, 3), b = R.int(2, 6), c = m * t; if (b !== c && b !== t) return [b * m, b, c, m, t]; } };
  /* lesson 2's draws. `mate`: a number with a partner to s — to ١٠٠ two digits (٣٧)، to ١٠٠٠ a round ten (٦٤٠) — never
     half of s, never ending in the ٠ that would leave nothing to pair */
  const mate = (R, s) => { for (;;) { const v = s === 100 ? R.int(12, 88) : R.int(12, 88) * 10; if ((s === 100 ? v : v / 10) % 10 && v * 2 !== s) return v; } };
  /* k numbers toward s, none another's partner, shuffled with their partners so no pair stands side by side */
  const sumOf = (R, k, s) => { const f = [];
    while (f.length < k) { const v = mate(R, s); if (f.every(x => x !== v && x !== s - v)) f.push(v); }
    const all = f.concat(f.map(v => s - v)); let n = R.shuffle(all);
    for (let t = 0; t < 60 && n.some((v, i) => i && v + n[i - 1] === s); t++) n = R.shuffle(all); return n; };
  /* where a partner starts: its last digit that is not ٠ makes ١٠ with the partner's, the digit before it ٩
     (٣٧ ← ٦٣ ، ٦٤٠ ← ٣٦٠ ، ٤٠ ← ٦٠) */
  const PLACE = ["الآحاد", "العشرات", "المئات", "الآلاف"];
  const startHint = (R, v) => { let p = 0, x = v; while (x % 10 === 0) { x /= 10; p++; }
    return `ابدأ ب${PLACE[p]}: ${R.ar(x % 10)} يكمّله ${R.ar(10 - x % 10)} لـ١٠${x >= 10 ? ` ، و${PLACE[p + 1]} لـ٩` : ""}`; };
  /* the pairs of a line of numbers that make s, in order of their first number (for the reveal, grpReveal in app.js) */
  const pairsIn = (n, s) => { const out = [], used = new Set();
    n.forEach((v, i) => { if (used.has(i)) return; const j = n.findIndex((w, k) => k !== i && !used.has(k) && v + w === s); used.add(i); used.add(j); out.push([i, j]); });
    return out; };
  const pairLine = (R, n, pairs) => pairs.map(([a, b]) => `(${R.ar(n[a])} + ${R.ar(n[b])})`).join(" + ");
  /* «كم المجموع؟» on four numbers that make two pairs to s: the total and its two near misses, the slip's above it */
  const grpSum = (R, s, ok) => {
    const n = sumOf(R, 2, s), pairs = pairsIn(n, s), tot = 2 * s, d = s / 10;
    const how = `${pairLine(R, n, pairs)} = ${R.ar(s)} + ${R.ar(s)} = ${R.ar(tot)}`;
    return {
      t: "pick", q: "كم المجموع؟", big: n.map(R.ar).join(" + "), grp: { pairs, sum: s },
      ch: [tot - d, tot, tot + d].map(R.ar), a: R.ar(tot), keep: true,
      why: { [R.ar(tot + d)]: `فخ! زوج من الأزواج طلع أكثر من ${R.ar(s)}. ابدأ بالأزواج: ${how}`, _: `ابدأ بالأزواج: ${how}` }, ok
    };
  };
  /* Match to s: one round pair, one on a five, two «mates», none another's partner */
  const matchTo = (R, s, ok) => { for (;;) {
    const f = s === 100 ? [R.pick([15, 25, 35, 45]), R.pick([10, 20, 30, 40]), mate(R, 100), mate(R, 100)]
      : [R.pick([150, 250, 350, 450]), R.pick([100, 200, 300, 400]), mate(R, 1000), mate(R, 1000)];
    if (f.some((v, i) => f.some((w, j) => i !== j && (w === v || w + v === s)))) continue;
    return { t: "pairs", q: `وصّل كل عددين مجموعهم ${R.ar(s)}`, p: f.map(v => [R.ar(v), R.ar(s - v)]), hint: f.map(v => startHint(R, v)), ok };
  } };

  window.QLEARN["skills.bigsum"] = {
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      /* the order of operations opens the node, as it opens the book's chapter (the user, 2026-12-04: «make ترتيب العمليات
         الحسابيه the first lesson»); «اجمعها أزواجاً» was first from 2026-10-30 until then */
      {
        id: "ops",
        title: "مين يبدأ أول؟",
        rules: [1],
        /* The Duolingo flow (FLOW in app.js), rebuilt on Duolingo Math's own pattern as read from the decompiled app
           (Duolingo Study/notes/deep-five-question-types.md, deep-lesson-algorithm.md, deep-lesson-psychology.md; the user,
           2026-12-04: «study … the algorithm inside the code of duolingo … recreate the lesson again like duolingo flows», and
           on the first version's keypad screens: «they must be just 1 only 1 … it make the users touch lot of buttons»).
           After the rule's own screen, its «كمّل القانون» (`lawFill`), then the operation that goes first touched in the
           line three times (`touch`), then results picked, each from two (the wrong one the slip itself), and ٥، ٣، ٢ three
           ways matched to their results. Every answer is one or two taps, and every wrong one says where to start
           («ابدأ بـ…»; the user, 2026-12-05: «every question he get wrong, you give him hint of what he should start with»).
           The hard part, for a flawless run only (yr10's hard swap), is the worked problem in steps, then the lesson's one
           keypad answer (one digit, `opt`); the exam's own question last. */
        flow: true,
        /* the rule's «كمّل القانون» straight after its card, and «المس العملية» after that (the user, 2026-12-05: «after the
           law screen is the law and you should complete it, and second screen is the first screen»); «حطّ قوس يخلّي الناتج …»,
           second until then, is gone («this second question i dont like it») */
        lawFill: true,
        items: [
          {
            t: "pick", free: true,
            q: "كم الناتج؟",
            big: "٢ + ٣ × ٤",
            ch: ["٢٠", "١٤", "٢٤"], a: "١٤",
            why: "ابدأ بالضرب: ٣ × ٤ أول، بعدين + ٢ — وليش؟ هذي القاعدة في الشاشة الجاية",
            ok: "وأغلب الناس يقولون ٢٠! هذي القاعدة اللي أنقذتك:"
          },
          /* «وش يعني ٣²؟» stood here, the second screen a new student ever saw (the user, 2026-12-04: «this screen please
             remove it»): a third-year student does not need a square explained, and the guess above promises the rule next */
          {
            t: "see", kick: "القاعدة",
            h: "الضرب قبل الجمع — *إلا إذا فيه قوس*",
            rows: ["٢ + *٣ × ٤*", "٢ + ١٢", "!١٤"],
            rule: "*القوس* ← *الأس* ← *الضرب والقسمة* (بالترتيب من اليمين) ← *الجمع والطرح*",
            num: {"q":"١٠ − (١ + ٢)² ÷ ٣","eq":"١٠ − ({٣})² ÷ ٣ = ١٠ − {٩} ÷ ٣ = ١٠ − {٣} = {٧}","lab":["القوس","الأس","الضرب والقسمة","الجمع والطرح"],"calc":[0,1,2,3],"more":["٦","١"]},
          },
          /* the second screen after the rule's two (version 4's «المسها» in tools/flow4): the rule used where it lives, three
             taps on the operation that goes first */
          R => {
            const A = R.ar, [a, b, c] = opsSub(R), [p, q, r] = opsPar(R), [x, y, z] = opsPow(R);
            return {
              t: "touch", recall: true, q: "المس العملية اللي تبدأ فيها",
              rounds: [
                { e: [A(a), "−", A(b), "×", A(c)], a: 3, why: { 1: "ابدأ بالضرب — حتى لو الطرح مكتوب قبله" } },
                { e: [A(p), "×", "(", A(q), "−", A(r), ")"], a: 4, why: { 1: "ابدأ بالقوس — الضرب ينتظر" } },
                { e: [A(x), "+", A(y) + "²", "×", A(z)], a: 2, why: { 1: "ابدأ بالأس — الجمع آخر شي", 3: `ابدأ بالأس: ربّع الـ${A(y)} قبل الضرب` } }
              ],
              ok: "القوس ← الأس ← الضرب والقسمة ← الجمع والطرح"
            };
          },
          /* 2. the bracket, with a power on it: the bracket, then its power, then the product; the wrong ones multiply first or
             forget the power. Three choices, never two (the user, 2026-12-21: «two now is very low choices but three is better») */
          R => {
            const [b, c, d] = opsParPow(R), k = c - d, v = b * k * k, w = (b * k) * (b * k), x = b * k;
            return {
              t: "pick", q: "كم الناتج؟", big: `${R.ar(b)} × (${R.ar(c)} − ${R.ar(d)})²`,
              ch: [R.ar(v), R.ar(w), R.ar(x)], a: R.ar(v),
              why: { [R.ar(w)]: `هذا لو ضربت قبل الأس. ابدأ بالقوس: ${R.ar(c)} − ${R.ar(d)} = ${R.ar(k)} ، بعدين الأس: ${R.ar(k)}² = ${R.ar(k * k)} ، بعدين × ${R.ar(b)}`,
                     [R.ar(x)]: `نسيت الأس. ابدأ بالقوس: ${R.ar(c)} − ${R.ar(d)} = ${R.ar(k)} ، بعدين الأس: ${R.ar(k)}² = ${R.ar(k * k)} ، بعدين × ${R.ar(b)}` },
              ok: `${R.ar(c)} − ${R.ar(d)} = ${R.ar(k)} ، ${R.ar(k)}² = ${R.ar(k * k)} ، بعدين × ${R.ar(b)}`
            };
          },
          /* the same three numbers three ways, matched to their results: the order alone changes the answer (the user,
             2026-12-04, on tools/flow4's version 2: «i very love its idea that there are all the same numbers but they are very
             very very different … add it to qudrati»; 2026-12-05: «matching always is 4 but just for me make it here just 3»,
             on ٥، ٣، ٢ as that version has them: «like these numbers exactly»; four for an hour on 2026-12-21, then three again:
             «this one return it to 3»). A wrong pair says where its sum starts */
          {
            t: "pairs", q: "وصّل كل مسألة بناتجها", sub: "نفس الأرقام — والترتيب يغيّر الناتج",
            p: [["٥ + ٣ × ٢", "١١"], ["(٥ + ٣) × ٢", "١٦"], ["٥ × (٣ + ٢)", "٢٥"]],
            hint: ["ابدأ بالضرب: ٣ × ٢ أول", "ابدأ بالقوس: ٥ + ٣ أول", "ابدأ بالقوس: ٣ + ٢ أول"]
          },
          /* 3. multiplication and division: the one on the right first (before the comparison since 2026-12-21: «replace between this one and this one») */
          R => {
            const [a, b, c] = opsDiv(R), v = a / b * c, w = a / (b * c), x = a / b;
            return {
              t: "pick", q: "كم الناتج؟", big: `${R.ar(a)} ÷ ${R.ar(b)} × ${R.ar(c)}`,
              ch: [R.ar(v), R.ar(w), R.ar(x)], a: R.ar(v),
              why: { [R.ar(w)]: `هذا لو ضربت أول. ابدأ من اليمين: ${R.ar(a)} ÷ ${R.ar(b)} = ${R.ar(a / b)} ، بعدين × ${R.ar(c)}`,
                     [R.ar(x)]: `وقفت في نص الطريق: ${R.ar(a)} ÷ ${R.ar(b)} = ${R.ar(x)} ، بعدين × ${R.ar(c)}` },
              ok: `${R.ar(a)} ÷ ${R.ar(b)} = ${R.ar(a / b)} ، بعدين × ${R.ar(c)}`
            };
          },
          /* 4. the exam's comparison, after the division it uses (the user, 2026-12-21, sending a book's ١٦ ÷ ٨ × ٤ against ٨ × ٤ ÷ ١٦ in place of
             «٣ + ٢² × ٢»: «replace this question with this one but change numbers but same idea»): the same three numbers, the
             division first in one and last in the other; worked from the right, the one that divides first is the bigger, and the
             slip (multiplying first) makes the other look bigger */
          R => {
            const A = R.ar, C = ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"];
            const [a, b, c, m, t] = opsCmp(R), X = `${A(a)} ÷ ${A(b)} × ${A(c)}`, Y = `${A(b)} × ${A(c)} ÷ ${A(a)}`, flip = R.int(0, 1) === 1;
            const how = `من اليمين: ${X} = ${A(m * m * t)} ، و${Y} = ${A(t)}`;
            return {
              t: "pick", q: "قارن بين القيمتين:", cmp: flip ? [Y, X] : [X, Y],
              ch: C, a: C[flip ? 1 : 0], keep: true,
              why: { [C[flip ? 0 : 1]]: `هذا لو ضربت قبل القسمة. ${how}`, [C[3]]: `كل الأعداد معطاة، فالمعطيات كافية. ${how}`, _: how },
              ok: how
            };
          },
          /* «تدريب صعب»: the whole rule in one problem, one decision a step, each from two (the wrong one the slip). Three for an
             hour on 2026-12-21, then two again: «just this one make it 2 like preivous exactly» */
          {
            t: "steps", hard: true, q: "احسبها خطوة خطوة",
            steps: [
              /* a bracket is offered with its brackets (the user, 2026-12-04: «the 1+3 must be (1+3) with اقواس») */
              { ask: "وش نحسب أول؟", ch: ["(٢ + ٣)", "٤ × ٢"], a: "(٢ + ٣)", tag: "القوس", line: "٢ + ٣ = ٥",
                from: "١٢٠ − ٤ × [(٢ + ٣)]²", to: "١٢٠ − ٤ × [٥]²",
                why: { "٤ × ٢": "ابدأ بالقوس — الضرب ينتظر" } },
              { ask: "وبعد القوس؟", ch: ["٥²", "٤ × ٥"], a: "٥²", tag: "الأس", line: "٥² = ٢٥",
                from: "١٢٠ − ٤ × [٥²]", to: "١٢٠ − ٤ × [٢٥]",
                why: { "٤ × ٥": "ابدأ بالأس: ربّع الخمسة قبل الضرب" } },
              { ask: "والحين؟", ch: ["٤ × ٢٥", "١٢٠ − ٤"], a: "٤ × ٢٥", tag: "الضرب", line: "٤ × ٢٥ = ١٠٠",
                from: "١٢٠ − [٤ × ٢٥]", to: "١٢٠ − [١٠٠]",
                why: { "١٢٠ − ٤": "ابدأ بالضرب، ولو الطرح مكتوب أول" } },
              { ask: "والناتج؟", ch: ["٢٠", "٢٢٠"], a: "٢٠", tag: "الطرح", line: "١٢٠ − ١٠٠ = ٢٠",
                from: "[١٢٠ − ١٠٠]", to: "[٢٠]",
                why: { "٢٢٠": "هذا جمع، والمكتوب طرح: ١٢٠ − ١٠٠" } }
            ]
          },
          /* the lesson's one keypad answer, one digit */
          R => {
            const p = R.int(1, 2), q = R.int(1, 2), sq = (p + q) * (p + q), ans = R.int(2, 9), x = 2 * sq + ans;
            return {
              t: "type", hard: true, opt: true, q: "اكتب الناتج", eq: `${R.ar(x)} − ٢ × (${R.ar(p)} + ${R.ar(q)})² = _`, a: R.ar(ans),
              close: { [R.ar(x - 2 * (p + q))]: `نسيت الأس. ابدأ بالقوس ثم الأس: (${R.ar(p)} + ${R.ar(q)})² = ${R.ar(sq)}` },
              why: `ابدأ بالقوس: ${R.ar(p + q)} ، بعدين الأس: ${R.ar(sq)} ، بعدين الضرب: ٢ × ${R.ar(sq)} = ${R.ar(2 * sq)} ، وآخر شي الطرح`
            };
          },
          { t: "bank", id: "bigsum-01", why: "ابدأ بالقوس: ٧ − ٤ = ٣ ، بعدين الأس، بعدين الضرب والقسمة من اليمين، وآخر شي الجمع" }
        ]
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: "tens",
        title: "اجمعها أزواجاً",
        rules: [3],
        /* Rebuilt a fourth time on 2026-12-20 as a ladder (the user: «redesign it fully … it doesnt have leader effect and
           student doesnt get the achivment effect … we want easy like duoilngo but make you learn»): every screen is one or two
           taps, and each is the one before it a rung higher — the pair, the pairs inside a sum, the same with the thousands,
           the exam's six numbers, ten numbers paired by hand. The guess (kept as it was), the rule and its «كمّل القانون», then Match to ١٠٠
           straight after it («after law … its better to be pair matching»), a sum of four whose pairs light up once it is
           answered (grpReveal), the same Match and the same sum to ١٠٠٠, the exam's comparison with six numbers that come out
           equal («make it 6 numbers but in the end they are equals», on one line), ten numbers paired by hand inside the sum
           (`pairup`) and the exam's own question, six numbers to ١٠٠٠. «اختر العدد اللي يخلّي المجموع ١٠٠», «المس شريك
           العدد الأزرق» and the pairs made inside a sum are gone («hard to use»), with their code */
        flow: true,
        lawFill: true,
        items: [
          {
            t: "pick", free: true,
            q: "كم المجموع؟",
            big: "٣٧ + ٢٥ + ٦٣ + ٧٥",
            ch: ["١٩٠", "٢٠٠", "٢١٠"], a: "٢٠٠",
            why: "ابدأ بالأزواج: ٣٧ + ٦٣ = ١٠٠ ، و٢٥ + ٧٥ = ١٠٠ — وليش؟ هذي القاعدة في الشاشة الجاية",
            ok: "حلّيتها! لكن فيه طريقة أسرع بكثير"
          },
          {
            t: "see", kick: "الحيلة",
            h: "لا تجمع بالترتيب — دوّر على اللي *يكمّلون* بعض",
            rows: ["~٣٧ + ٢٥ + ٦٣ + ٧٥", "(٣٧ + ٦٣) + (٢٥ + ٧٥)", "١٠٠ + ١٠٠", "!٢٠٠"],
            rule: "اجمع أولاً كل عددين *مجموعهما ١٠ أو ١٠٠ أو ١٠٠٠*",
            num: {"q":"٤٦ + ٣٨ + ٥٤ + ٦٢","eq":"٤٦ + {٥٤} + ٣٨ + {٦٢} = {٢٠٠}","lab":["يكمّل ٤٦","يكمّل ٣٨","المجموع"],"more":["٦٤","٥٢"]},
          },
          /* rung 1, straight after the rule: Duolingo's Match, four pairs to ١٠٠ from the round ones up; a wrong pair says where it starts */
          R => matchTo(R, 100, "كل عدد له شريك يكمّله — وهذي الحيلة كلها"),
          /* rung 2: the pairs inside a sum; once answered they light up in their colours and add up under the line (the recall
             that opens lesson 3). «أي زوج مجموعه ١٠٠؟» from two stood before it until 2026-12-20 (the user, on ٥١ + ٤٩: «its first
             grade question not ثاني ثانوي question we say تدرج but not that easy») */
          R => Object.assign(grpSum(R, 100, "زوجين، يعني ٢٠٠ — وما جمعت ولا رقم"), { recall: true }),
          /* rung 3: the same Match, a zero more */
          R => matchTo(R, 1000, "نفس الحيلة بالضبط — بس بالألوف"),
          R => grpSum(R, 1000, "نفس الحيلة بالألوف — ٢٠٠٠ في ثانية"),
          /* rung 4, the exam's comparison: six numbers, three pairs, and they come out equal to the other value */
          R => {
            const C = ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"];
            const n = sumOf(R, 3, 100), pairs = pairsIn(n, 100), how = `${pairLine(R, n, pairs)} = ١٠٠ + ١٠٠ + ١٠٠ = ٣٠٠`;
            return {
              t: "pick", q: "قارن بين القيمتين:", cmp: [n.map(R.ar).join(" + "), "٣٠٠"], grp: { pairs, sum: 100 },
              ch: C, a: C[2], keep: true,
              why: { [C[3]]: `كل الأعداد معطاة، فالمعطيات كافية. ابدأ بالأزواج: ${how}`, _: `ابدأ بالأزواج: ${how}` },
              ok: "٦ أعداد وطلعت ٣٠٠ بالضبط — وهذا سؤال قدرات"
            };
          },
          /* rung 5, the exam's own shape: ten numbers, five pairs to ١٠٠٠, paired by hand inside the sum itself, Duolingo's Match
             laid out as the equation, its «؟» counting up a thousand a pair (`pairup`; the user, 2026-12-20, on a ten-number question of
             the computer exam: «make it touch two numbers until i pair all of them but make it like معادله … exactly like duoilngo
             files»). The numbers are drawn fresh, never the exam's own. It replaced the keypad's «أكمل المعادلة» («delete this
             question»), so this lesson has no keypad answer */
          R => { for (;;) {
            const f = [R.pick([10, 20, 30, 40]), R.pick([150, 250, 350, 450]), R.pick([100, 200, 300, 400]), mate(R, 1000), mate(R, 1000)];
            if (f.some((v, i) => f.some((w, j) => i !== j && (w === v || w + v === 1000)))) continue;
            const all = f.concat(f.map(v => 1000 - v)); let n = R.shuffle(all);
            for (let t = 0; t < 80 && n.some((v, i) => i && v + n[i - 1] === 1000); t++) n = R.shuffle(all);
            return { t: "pairup", hard: true, q: "ما قيمة المجموع؟", sub: "وصّل كل عددين مجموعهم ١٠٠٠", n, sum: 1000, hint: n.map(v => startHint(R, v)),
              ok: "خمسة أزواج، يعني ٥٠٠٠ — وهذا سؤال قدرات بالضبط" };
          } },
          /* the top of the ladder: the exam's own question, six numbers to ١٠٠٠ */
          { t: "bank", id: "bigsum-03", why: "ابدأ بالأزواج اللي تكمّل الألف: ٩٧٠ + ٣٠ ، ٨٥٠ + ١٥٠ ، ٦٤٠ + ٣٦٠" }
        ]
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: "series",
        title: "من ١ إلى أي عدد",
        rules: [5, 4],
        items: [
          {
            t: "pick", free: true,
            q: "خمّن:",
            big: "١ + ٢ + ٣ + … + ١٠",
            ch: ["٥٠", "٥٥", "٦٠"], a: "٥٥",
            why: "تبي طريقة ما تحتاج تجمع عشرة أعداد؟ الشاشة الجاية",
            ok: "والحين تخيّل لو كانت لين ١٠٠…"
          },
          /* half the last number, times the one after it (the user, 2026-11-16: «make it take last number then make it half then
             multiply with last number plus 1»): halving first is how a student does ١ + … + ٥٠ in a minute, and how Saudi teachers teach it */
          {
            t: "see", kick: "الحيلة",
            h: "خذ *نص* آخر عدد، واضربه في اللي بعده",
            rows: ["١ + ٢ + ٣ + … + ١٠", "آخر عدد *١٠* ← نصّه *٥*", "٥ × (١٠ + ١) = ٥ × ١١", "!٥٥"],
            rule: "من ١ إلى أي عدد: *آخر عدد* × *اللي بعده* ÷ ٢",
            num: {"how":"fccuc","q":"١ + ٢ + ٣ + … + ٥٠","eq":"{٥٠} ÷ ٢ × {٥١} = {٢٥} × {٥١} = {١٢٧٥}","lab":["آخر عدد","اللي بعده","نصّه","اللي بعده","المجموع"],"more":["٤٩","٢٥٥٠"]},
          },
          /* «ahead»: the rule with numbers in it is played before the worked example of «كمّل الخطوة», not after it
             (the user, 2026-11-16: «ذي مفروض تكون قبل موب بعد ما فيه مثال فعلي») */
          /* it is the rule as its card draws it, the two numbers over the ٢, since it comes straight after the rule (the user,
             2026-12-04, on «= _ × _» answered by the half: «ذي مفروض تكون على ٢ عشان نفس القانون وهي بعد القانون»); the
             halving is the worked example's step, the screen after this one */
          R => {
            const n = R.pick([20, 30, 40, 50]), h = n / 2;
            return {
              t: "fill", q: "كمّل القانون بالأرقام:", recall: true, ahead: true,
              eq: `١ + ٢ + … + ${R.ar(n)} = _ × _ ÷ ٢`, anyOrder: 2,
              tiles: [R.ar(n), R.ar(n + 1), R.ar(h), R.ar(n - 1)], a: [R.ar(n), R.ar(n + 1)],
              why: `آخر عدد ${R.ar(n)} ، واللي بعده ${R.ar(n + 1)} ، والقسمة على ٢ مكتوبة تحت الخط`
            };
          },
          R => {
            const n = R.pick([20, 30, 40, 50]), s = n * (n + 1) / 2;
            return {
              t: "pick", q: "كم المجموع؟",
              big: `١ + ٢ + ٣ + … + ${R.ar(n)}`,
              ch: R.opts(s, [n * (n + 1), n * (n - 1) / 2, n * n / 2]), a: R.ar(s),
              why: {
                [R.ar(n * (n + 1))]: `نسيت النص: نص ${R.ar(n)} = ${R.ar(n / 2)} ← ${R.ar(n / 2)} × ${R.ar(n + 1)} = ${R.ar(s)}`,
                [R.ar(n * (n - 1) / 2)]: `ضربت في اللي قبله. اضرب في اللي *بعده*: ${R.ar(n / 2)} × ${R.ar(n + 1)}`,
                _: `نص ${R.ar(n)} = ${R.ar(n / 2)} ← ${R.ar(n / 2)} × ${R.ar(n + 1)} = ${R.ar(n / 2 * n)} + ${R.ar(n / 2)} = ${R.ar(s)}`
              },
              ok: `نص ${R.ar(n)} × اللي بعده: ${R.ar(n / 2)} × ${R.ar(n + 1)} = ${R.ar(n / 2 * n)} + ${R.ar(n / 2)} = ${R.ar(s)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "١ + ٢ + … + ١٠٠ = ٥٠٥٠", a: true,
            ok: "نص ١٠٠ = ٥٠ ← ٥٠ × ١٠١ = ٥٠٥٠",
            why: "نص ١٠٠ = ٥٠ ← ٥٠ × ١٠١ = ٥٠٠٠ + ٥٠ = ٥٠٥٠ — يعني صح"
          },
          { t: "bank", id: "bigsum-04" },
          {
            t: "see", kick: "حيلة إضافية",
            h: "كلها تقبل القسمة على عدد واحد؟ *أخرجه*",
            rows: ["٥ + ١٠ + ١٥ + … + ٥٠", "*٥* × (١ + ٢ + ٣ + … + ١٠)", "٥ × ٥٥", "!٢٧٥"],
            rule: "أخرج *العدد المشترك* برّا، واجمع *الباقي* بقانون من ١",
            num: {"how":"fccc","q":"٣ + ٦ + ٩ + … + ٣٠","eq":"{٣} × (١ + … + {١٠}) = ٣ × {٥٥} = {١٦٥}","lab":["العدد المشترك","آخر عدد في الباقي","مجموع الباقي","المجموع"],"more":["٣٠","١١","٣٣٠"]},
          },
          R => {
            const k = R.pick([3, 4, 6, 20]), s = k * 55;
            return {
              t: "pick", q: "كم المجموع؟",
              big: `${R.ar(k)} + ${R.ar(2 * k)} + ${R.ar(3 * k)} + … + ${R.ar(10 * k)}`,
              ch: R.opts(s, [55, k * 10, s + k]), a: R.ar(s),
              why: {
                "٥٥": `هذا مجموع القوس فقط. لا تنسَ تضربه في ${R.ar(k)}: ${R.ar(k)} × ٥٥`,
                _: `${R.ar(k)} × (١ + ٢ + … + ١٠) = ${R.ar(k)} × ٥٥ = ${R.ar(s)}`
              },
              ok: `${R.ar(k)} × ٥٥ = ${R.ar(s)}`
            };
          },
          /* the repeated sum (٤٥ six times) is the same trick at its smallest: ٤٥ is the common number, six times.
             Its own lesson, «العدد المكرر», was cut on 2026-10-30; its exam question sat in «مين يبدأ أول؟» until
             the user asked why it was there (2026-11-16: «ليش ذا السؤال موجود في ترتيب العمليات») */
          { t: "bank", id: "bigsum-02" },
          { t: "bank", id: "bigsum-07" }
        ]
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: "odd",
        title: "الفردية من ١",
        rules: [7, 8],
        items: [
          {
            t: "pick", free: true,
            q: "كم المجموع؟",
            big: "١ + ٣ + ٥ + ٧",
            ch: ["١٥", "١٦", "١٧"], a: "١٦",
            why: "١ + ٣ = ٤ ، + ٥ = ٩ ، + ٧ = ١٦ … ولاحظ: ١٦ = ٤ × ٤",
            ok: "١٦ = ٤ × ٤ … ومو صدفة"
          },
          {
            t: "see", kick: "اكتشف",
            h: "اجمع الفردية من ١… وشوف وش يطلع",
            rows: ["١ + ٣ = ٤ = *٢ × ٢*", "١ + ٣ + ٥ = ٩ = *٣ × ٣*", "١ + ٣ + ٥ + ٧ = ١٦ = *٤ × ٤*"],
            rule: "*مجموع الفردية* من ١ = *عددها* × *عددها*",
            num: {"how":"nnc","q":"١ + ٣ + ٥ + … + ١٥","eq":"{٨} × {٨} = {٦٤}","lab":["عددها","عددها","المجموع"],"more":["١٥","٧","١٢٠"]},
          },
          {
            t: "pick", q: "خمسة أعداد فردية من ١ — كم مجموعها؟", recall: true,
            big: "١ + ٣ + ٥ + ٧ + ٩",
            ch: ["٢٥", "٨١", "٢٠"], a: "٢٥",
            why: { "٨١": "ربّعت آخر عدد! ربّع *عددها*: خمسة أعداد ← ٥ × ٥", _: "خمسة أعداد ← ٥ × ٥ = ٢٥" },
            ok: "خمسة أعداد ← ٥ × ٥ = ٢٥"
          },
          {
            t: "see", kick: "وإذا كانت طويلة؟",
            h: "كم عددها؟ (آخر عدد + ١) ÷ ٢",
            rows: ["١ + ٣ + … + ١٩", "عددها = (١٩ + ١) ÷ ٢ = *١٠*", "!١٠ × ١٠ = ١٠٠"],
            rule: "*عددها* = (*آخر فردي* + ١) ÷ ٢ ، ثم ربّعه",
            num: {"q":"١ + ٣ + ٥ + … + ٤٩","eq":"({٤٩} + ١) ÷ ٢ = {٢٥}","lab":["آخر فردي","عددها"],"more":["٢٤","٥٠"]},
          },
          R => {
            const n = R.int(8, 25), L = 2 * n - 1;
            return {
              t: "fill", q: "كمّل:",
              eq: `١ + ٣ + … + ${R.ar(L)} ← عددها _ ← المجموع _`,
              tiles: [R.ar(n), R.ar(n * n), R.ar(L), R.ar(L * L)], a: [R.ar(n), R.ar(n * n)],
              why: `عددها = (${R.ar(L)} + ١) ÷ ٢ = ${R.ar(n)} ، والمجموع ${R.ar(n)} × ${R.ar(n)} = ${R.ar(n * n)}`
            };
          },
          R => {
            const n = R.pick([12, 15, 20, 25, 30]), L = 2 * n - 1;
            return {
              t: "pick", q: "كم المجموع؟",
              big: `١ + ٣ + ٥ + … + ${R.ar(L)}`,
              ch: R.opts(n * n, [L * L, n * n + n, (n - 1) * (n - 1)]), a: R.ar(n * n),
              why: {
                [R.ar(L * L)]: `ربّعت آخر عدد! عددها (${R.ar(L)} + ١) ÷ ٢ = ${R.ar(n)} ، فالمجموع ${R.ar(n)} × ${R.ar(n)}`,
                _: `عددها (${R.ar(L)} + ١) ÷ ٢ = ${R.ar(n)} ، والمجموع ${R.ar(n)} × ${R.ar(n)} = ${R.ar(n * n)}`
              },
              ok: `${R.ar(n)} عدداً ← ${R.ar(n)} × ${R.ar(n)}`
            };
          },
          { t: "bank", id: "bigsum-06" }
        ]
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: "even",
        title: "الزوجية من ٢",
        rules: [6],
        items: [
          {
            t: "pick", free: true,
            q: "كم المجموع؟",
            big: "٢ + ٤ + ٦ + ٨ + ١٠",
            ch: ["٢٥", "٣٠", "٣٦"], a: "٣٠",
            why: { "٢٥": "هذا قانون الفردية! الزوجية لها قانونها — الشاشة الجاية", _: "٢ + ٤ + ٦ + ٨ + ١٠ = ٣٠ — والشاشة الجاية توريك طريقة أسرع" },
            ok: "والحين بنطلعها بدون جمع"
          },
          {
            t: "see", kick: "من حيلة درس سابق",
            h: "كل الزوجية فيها *٢* — أخرجه",
            rows: ["~٢ + ٤ + ٦ + ٨ + ١٠", "*٢* × (١ + ٢ + ٣ + ٤ + ٥) = ٢ × ١٥", "· يعني: نص ١٠ = *٥* ← ٥ × ٦", "!٣٠"],
            rule: "*الزوجية* من ٢ = *نص آخر عدد* × (*نص آخر عدد* + ١)",
            num: {"how":"wwc","q":"٢ + ٤ + ٦ + … + ٥٠","eq":"{٢٥} × ({٢٥} + ١) = {٦٥٠}","lab":["نص آخر عدد","نص آخر عدد","المجموع"],"more":["٥٠","٥١","١٣٠٠"]},
          },
          R => {
            const L = R.pick([20, 30, 50, 60]);
            return {
              t: "fill", q: "كمّل القانون بالأرقام:", ahead: true,
              eq: `٢ + ٤ + … + ${R.ar(L)} = ${R.ar(L / 2)} × _`,
              tiles: [R.ar(L / 2 + 1), R.ar(L + 1), R.ar(L + 2), R.ar(L / 2 - 1)], a: [R.ar(L / 2 + 1)],
              why: `نص ${R.ar(L)} = ${R.ar(L / 2)} ، واللي بعده ${R.ar(L / 2 + 1)}`
            };
          },
          R => {
            const L = R.pick([20, 30, 50, 60]), s = L * (L + 2) / 4;
            return {
              t: "pick", q: "كم المجموع؟", recall: true,
              big: `٢ + ٤ + ٦ + … + ${R.ar(L)}`,
              ch: R.opts(s, [(L / 2) * (L / 2), L * (L + 2) / 2, L * (L + 1) / 2]), a: R.ar(s),
              why: {
                [R.ar((L / 2) * (L / 2))]: `هذا قانون الفردية! الزوجية: نص ${R.ar(L)} في اللي بعده ← ${R.ar(L / 2)} × ${R.ar(L / 2 + 1)}`,
                [R.ar(L * (L + 2) / 2)]: `خذ *نص* آخر عدد: ${R.ar(L / 2)} × ${R.ar(L / 2 + 1)} = ${R.ar(s)}`,
                _: `نص ${R.ar(L)} = ${R.ar(L / 2)} ← ${R.ar(L / 2)} × ${R.ar(L / 2 + 1)} = ${R.ar(s)}`
              },
              ok: `نص ${R.ar(L)} = ${R.ar(L / 2)} ← ${R.ar(L / 2)} × ${R.ar(L / 2 + 1)} = ${R.ar(s)}`
            };
          },
          {
            t: "pairs", q: "وصّل كل سلسلة بمجموعها",
            p: [["١ + ٣ + ٥", "٩"], ["٢ + ٤ + ٦", "١٢"], ["١ + ٣ + … + ٩", "٢٥"], ["١ + ٢ + … + ١٠", "٥٥"]]
          },
          { t: "bank", id: "bigsum-05" }
        ]
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: "diff",
        title: "الفردية ناقص الزوجية",
        rules: [9],
        items: [
          {
            t: "pick", free: true,
            q: "كم الناتج؟",
            big: "(١ + ٣ + ٥) − (٢ + ٤ + ٦)",
            ch: ["٣", "−٣", "صفر"], a: "−٣",
            why: "٩ − ١٢ = −٣ — الزوجية أكبر، فالجواب بالسالب",
            ok: "٩ − ١٢ = −٣. والحين بدون ما تجمع ولا شيء:"
          },
          {
            t: "see", kick: "حيلة الفرق",
            h: "اطرحهم *زوج زوج*",
            rows: ["~(١ + ٣ + ٥) − (٢ + ٤ + ٦)", "(١ − ٢) + (٣ − ٤) + (٥ − ٦)", "· كل زوج = *−١* ، وعندك *٣* أزواج", "!−٣"],
            rule: "كل *زوج* يعطي −١ ، فالفرق = سالب *عدد الأزواج*",
            num: {"how":"nc","q":"(١ + ٣ + ٥ + ٧) − (٢ + ٤ + ٦ + ٨)","eq":"−١ × {٤} = {−٤}","lab":["عدد الأزواج","الفرق"],"more":["−١","٨"]},
          },
          R => {
            const n = R.pick([10, 20, 25, 40]);
            return {
              t: "pick", q: "كم الناتج؟", recall: true,
              big: `(١ + ٣ + … + ${R.ar(2 * n - 1)}) − (٢ + ٤ + … + ${R.ar(2 * n)})`,
              ch: R.opts(-n, [n, -2 * n, "صفر"]), a: R.ar(-n),
              why: {
                [R.ar(n)]: `الزوجية أكبر لأن آخر عدد زوجي — فالجواب بالسالب: −${R.ar(n)}`,
                _: `${cnt(R, n, "أزواج", "زوجاً", "زوج")}، كل زوج −١ ← −${R.ar(n)}`
              },
              ok: `${cnt(R, n, "أزواج", "زوجاً", "زوج")} × (−١) = −${R.ar(n)}`
            };
          },
          {
            t: "pick", q: "بدون حساب: مين أكبر؟",
            big: "(١ + ٣ + … + ٩٩) أو (٢ + ٤ + … + ٩٨)",
            ch: ["الفردية", "الزوجية", "متساويان"], a: "الفردية", keep: true,
            why: "الفردية فيها عدد زيادة في الآخر (٩٩)، فهي الأكبر — السلسلة كاملة تنتهي بفردي",
            ok: "آخر عدد فردي ← مجموع الفردية أكبر. ولو انتهت بزوجي، الزوجية أكبر"
          },
          { t: "bank", id: "bigsum-10" }
        ]
      },

      /* ---------------------------------------------------------------- 7 */
      {
        id: "units",
        title: "الآحاد تكفي",
        rules: [10, 13],
        items: [
          {
            t: "pick", free: true,
            q: "بدون ما تضرب كامل: أي واحد ممكن يكون الناتج؟",
            big: "٣٧ × ٢٣",
            ch: ["٨٥٤", "٨٥١", "٨٥٨"], a: "٨٥١",
            why: "ما تحتاج تضرب كامل — الشاشة الجاية توريك ليش",
            ok: "ولا احتجت تضرب! الشاشة الجاية توريك ليش"
          },
          {
            t: "see", kick: "الحيلة",
            h: "الخيارات تختلف في الآخر؟ اضرب *آخر رقمين* بس",
            rows: ["٣٧ × ٢٣", "· آخر رقم فيهم *٧* و *٣*", "٧ × ٣ = ٢١", "!الناتج ينتهي بـ١"],
            rule: "*آخر رقم في الناتج* = *آخر رقم* من (*آحاد* × *آحاد*)",
            num: {"how":"ffu","q":"٣٧ × ٢٤ — بأي رقم ينتهي؟","eq":"{٧} × {٤} = ٢٨\nآخر رقم في الناتج = {٨}","lab":["الآحاد","الآحاد","آخر رقم في الناتج"],"any":2,"more":["٣","٢"]},
          },
          R => {
            const a = R.int(12, 98), b = R.int(12, 98), u = (a % 10) * (b % 10) % 10;
            const ds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => d !== u);
            return {
              t: "pick", q: "آحاد الناتج؟", recall: true,
              big: `${R.ar(a)} × ${R.ar(b)}`,
              ch: R.opts(u, R.shuffle(ds).slice(0, 3)), a: R.ar(u),
              why: `${R.ar(a % 10)} × ${R.ar(b % 10)} = ${R.ar((a % 10) * (b % 10))} ← الآحاد ${R.ar(u)}`,
              ok: `${R.ar(a % 10)} × ${R.ar(b % 10)} = ${R.ar((a % 10) * (b % 10))}`
            };
          },
          {
            t: "fill", q: "آحاد ٤٧ × ٥٨ × ٢٣؟ الآحاد بس:",
            eq: "٧ × ٨ × ٣ ← _",
            tiles: ["٨", "٦", "٢", "٤"], a: ["٨"],
            why: "٧ × ٨ = ٥٦ ← ٦ ، و٦ × ٣ = ١٨ ← ٨"
          },
          R => {
            const xs = [R.int(101, 999), R.int(101, 999), R.int(11, 99)];
            const u0 = xs[0] % 10, u1 = xs[1] % 10, u2 = xs[2] % 10, p = u0 * u1, u = (p % 10) * u2 % 10;
            return {
              t: "type", q: "آحاد الناتج؟ (رقم واحد)",
              big: xs.map(R.ar).join(" × "), a: R.ar(u),
              why: `${R.ar(u0)} × ${R.ar(u1)} = ${R.ar(p)} ← ${R.ar(p % 10)} ، ثم ${R.ar(p % 10)} × ${R.ar(u2)} = ${R.ar((p % 10) * u2)} ← الآحاد ${R.ar(u)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "١٢٣ × ٤٥٦ ينتهي بـ٨", a: true,
            ok: "٣ × ٦ = ١٨ ← ينتهي بـ٨",
            why: "٣ × ٦ = ١٨ ← ينتهي بـ٨ ، يعني صح"
          },
          { t: "bank", id: "bigsum-08" },
          {
            t: "see", kick: "حيلة المقارنة",
            h: "أيهما أكبر؟ رجّعهم لأصل واحد",
            rows: ["٢٠ × ٣١ = ٢٠ × ٣٠ + *٢٠*", "٢١ × ٣٠ = ٢٠ × ٣٠ + *٣٠*", "!٢١ × ٣٠ أكبر"],
            rule: "*الزيادة الأكبر* تكسب — بدون ما تضرب شيئاً",
            num: {"q":"قارن: ٤٠ × ٥١ و ٤١ × ٥٠","eq":"٤٠ × ٥١ تزيد {٤٠} على ٤٠ × ٥٠\n٤١ × ٥٠ تزيد {٥٠} على ٤٠ × ٥٠\nالأكبر {٤١ × ٥٠}","lab":["الزيادة","الزيادة الأكبر","الأكبر"],"more":["٤٠ × ٥١","٥١"]},
          },
          R => {
            let a = R.int(20, 90), b = R.int(20, 90);
            while (a === b) b = R.int(20, 90);
            const first = `${R.ar(a)} × ${R.ar(b + 1)}`, second = `${R.ar(a + 1)} × ${R.ar(b)}`;
            const C = ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"];
            return {
              t: "pick", q: "قارن بين القيمتين:",
              cmp: [first, second],
              ch: C, a: a > b ? C[0] : C[1], keep: true,
              why: {
                [C[3]]: "كل الأعداد معطاة — المعطيات كافية دايماً هنا",
                _: `نفس المجموع (${R.ar(a + b + 1)})، والأقرب لبعض ضربهم أكبر: ${a < b ? second : first}`
              },
              ok: `نفس المجموع، والأقرب لبعض أكبر: ${a < b ? second : first}`
            };
          },
          { t: "bank", id: "bigsum-09" }
        ]
      }
    ]
  };

  /* the counted noun after a number: ٥ أمتار ، ٢٠ متراً ، ١٠٠ متر ، يومين */
  const noun = (R, n, [two, few, many, hundred]) => {
    const t = n % 100;
    return n === 2 ? two : t === 0 ? `${R.ar(n)} ${hundred}` : t <= 10 ? `${R.ar(n)} ${few}` : `${R.ar(n)} ${many}`;
  };
  const metres = (R, n) => noun(R, n, ["مترين", "أمتار", "متراً", "متر"]);
  const days = (R, n) => noun(R, n, ["يومين", "أيام", "يوماً", "يوم"]);
  const years = (R, n) => noun(R, n, ["سنتين", "سنوات", "سنة", "سنة"]);

  window.QLEARN["skills.keylaws"] = {
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      {
        id: "count",
        title: "«بين» ولا «من… إلى»؟",
        rules: [1, 2, 5],
        items: [
          {
            t: "pick", free: true,
            q: "كم عدداً من ٣ إلى ٧؟",
            ch: ["٤", "٥", "٣"], a: "٥",
            why: "٣ ، ٤ ، ٥ ، ٦ ، ٧ ← خمسة. طيب كم عدداً *بين* ٣ و ٧؟",
            ok: "٣ ، ٤ ، ٥ ، ٦ ، ٧. طيب كم عدداً *بين* ٣ و ٧؟"
          },
          {
            t: "see", kick: "أشهر فخ في القسم",
            h: "«بين» ما تحسب الطرفين",
            fig: "@skills.keylaws:1",
            rows: ["بين ٣ و ٧ ← ٤ ، ٥ ، ٦ ← *٣ أعداد*", "من ٣ إلى ٧ ← *٥ أعداد*"],
            rule: "*من… إلى* ← *الفرق* + ١  ،  *بين* ← *الفرق* − ١",
            num: {"how":"ccc","q":"كم عدداً من ٤ إلى ٩؟ وكم عدداً بين ٤ و ٩؟","eq":"الفرق = ٩ − ٤ = {٥}\nمن… إلى = {٦} ، بين = {٤}","lab":["الفرق","الفرق + ١","الفرق − ١"],"more":["٣","١٣"]},
          },
          R => {
            const x = R.int(5, 40), y = x + R.int(15, 60), d = y - x;
            return {
              t: "pick", q: `كم عدداً صحيحاً *بين* ${R.ar(x)} و ${R.ar(y)}؟`, recall: true,
              ch: R.opts(d - 1, [d + 1, d, d - 2]), a: R.ar(d - 1),
              why: {
                [R.ar(d + 1)]: `هذي «من… إلى». «بين» ما تحسب الطرفين: ${R.ar(y)} − ${R.ar(x)} − ١`,
                [R.ar(d)]: `الفرق بس ما يكفي. «بين» ← الفرق − ١ = ${R.ar(d - 1)}`,
                _: `${R.ar(y)} − ${R.ar(x)} − ١ = ${R.ar(d - 1)}`
              },
              ok: `${R.ar(y)} − ${R.ar(x)} − ١ = ${R.ar(d - 1)}`
            };
          },
          R => {
            const x = R.int(5, 40), y = x + R.int(15, 60), d = y - x;
            return {
              t: "pick", q: `كم عدداً *من* ${R.ar(x)} *إلى* ${R.ar(y)}؟`,
              ch: R.opts(d + 1, [d - 1, d, d + 2]), a: R.ar(d + 1),
              why: {
                [R.ar(d - 1)]: `هذي «بين». «من… إلى» تحسب الطرفين: الفرق + ١`,
                [R.ar(d)]: `الفرق بس ما يكفي — ${R.ar(x)} نفسه محسوب: + ١`,
                _: `${R.ar(y)} − ${R.ar(x)} + ١ = ${R.ar(d + 1)}`
              },
              ok: `${R.ar(y)} − ${R.ar(x)} + ١ = ${R.ar(d + 1)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "عدد الأعداد بين ١٠ و ٢٠ = ١٠", a: false,
            why: "«بين» ← ٢٠ − ١٠ − ١ = ٩ (من ١١ إلى ١٩)"
          },
          {
            t: "pairs", q: "وصّل كل سؤال بجوابه",
            p: [["من ١ إلى ٥", "٥"], ["بين ١ و ٥", "٣"], ["من ٢ إلى ٩", "٨"], ["بين ٢ و ٩", "٦"]]
          },
          {
            t: "see", kick: "نفس الفكرة في الطابور",
            h: "ترتيبه من الأمام ومن الخلف؟",
            rows: ["سعد السابع من الأمام والرابع من الخلف", "٧ + ٤ = ١١ ، لكن سعد انحسب *مرتين*", "!١١ − ١ = ١٠ طلاب"],
            rule: "*عدد الطابور* = *من الأمام* + *من الخلف* − ١",
            num: {"q":"خالد الخامس عشر من الأمام والثاني والعشرون من الخلف — كم طالباً في الطابور؟","eq":"{١٥} + {٢٢} − ١ = {٣٦}","lab":["من الأمام","من الخلف","العدد"],"more":["٣٧","٣٥"]},
          },
          R => {
            const a = R.int(4, 15), b = R.int(4, 15);
            return {
              t: "type", q: `خالد ترتيبه ${R.ar(a)} من الأمام و ${R.ar(b)} من الخلف. كم طالباً في الطابور؟`,
              a: R.ar(a + b - 1),
              why: `${R.ar(a)} + ${R.ar(b)} − ١ = ${R.ar(a + b - 1)} ، لأن خالد انحسب مرتين`
            };
          },
          { t: "bank", id: "keylaws-01" }
        ]
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: "evens",
        title: "كم زوجياً؟ كم فردياً؟",
        rules: [3, 4],
        items: [
          {
            t: "pick", free: true,
            q: "كم عدداً زوجياً من ٢ إلى ١٠؟",
            ch: ["٤", "٥", "٦"], a: "٥",
            why: "٢ ، ٤ ، ٦ ، ٨ ، ١٠ ← خمسة. طيب لو كانت لين ٢٠٠؟",
            ok: "٢ ، ٤ ، ٦ ، ٨ ، ١٠. طيب لو كانت لين ٢٠٠؟"
          },
          {
            t: "see", kick: "الحيلة",
            h: "عُدّ *القفزات*، وزد واحد",
            rows: ["٤ ، ٦ ، ٨ ، … ، ٢٠", "(٢٠ − ٤) ÷ ٢ = *٨* قفزات", "!٨ + ١ = ٩ أعداد"],
            rule: "(*آخر عدد* − *أول عدد*) ÷ ٢ + ١ — للزوجي وللفردي",
            num: {"q":"كم عدداً زوجياً في: ٦ ، ٨ ، ١٠ ، … ، ٣٠؟","eq":"({٣٠} − {٦}) ÷ ٢ + ١ = {١٣}","lab":["آخر عدد","أول عدد","العدد"],"more":["١٢","٢٤"]},
          },
          R => {
            const a = R.pick([4, 6, 8, 10, 12, 14]), b = a + 2 * R.int(10, 30), j = (b - a) / 2;
            return {
              t: "fill", q: `كم عدداً زوجياً من ${R.ar(a)} إلى ${R.ar(b)}؟`,
              eq: `(${R.ar(b)} − ${R.ar(a)}) ÷ ٢ + ١ = _ + ١ = _`,
              tiles: [R.ar(j), R.ar(j + 1), R.ar(b - a), R.ar(j + 2)], a: [R.ar(j), R.ar(j + 1)],
              why: `(${R.ar(b)} − ${R.ar(a)}) ÷ ٢ = ${cnt(R, j, "قفزات", "قفزة", "قفزة")} ، و + ١ = ${R.ar(j + 1)}`
            };
          },
          R => {
            const a = R.pick([1, 3, 5, 7, 9, 11]), b = a + 2 * R.int(10, 40), n = (b - a) / 2 + 1;
            return {
              t: "pick", q: `كم عدداً فردياً من ${R.ar(a)} إلى ${R.ar(b)}؟`, recall: true,
              ch: R.opts(n, [b - a + 1, n - 1, n + 1]), a: R.ar(n),
              why: {
                [R.ar(n - 1)]: `نسيت + ١ — أول عدد (${R.ar(a)}) محسوب`,
                [R.ar(b - a + 1)]: "هذا عدد كل الأعداد. الفردية نصفها تقريباً: اقسم الفرق على ٢",
                _: `(${R.ar(b)} − ${R.ar(a)}) ÷ ٢ + ١ = ${R.ar(n)}`
              },
              ok: `(${R.ar(b)} − ${R.ar(a)}) ÷ ٢ + ١ = ${R.ar(n)}`
            };
          },
          {
            t: "see", kick: "الفخ",
            h: "«بين ٥ و ٣١»؟ حدّد أول وآخر زوجي *أولاً*",
            rows: ["أول زوجي بعد ٥ ← *٦*", "آخر زوجي قبل ٣١ ← *٣٠*", "!(٣٠ − ٦) ÷ ٢ + ١ = ١٣"],
            rule: "*الأطراف الفردية* ما تدخل — ابدأ من *أول زوجي* وانتهِ *بآخر زوجي*",
            num: {"how":"ttuuc","q":"كم عدداً زوجياً بين ٧ و ٢٣؟","eq":"أول زوجي = {٨} ، آخر زوجي = {٢٢}\n({٢٢} − {٨}) ÷ ٢ + ١ = {٨}","lab":["أول زوجي","آخر زوجي","آخر زوجي","أول زوجي","العدد"],"more":["٧","٢٣"]},
          },
          R => {
            const x = R.pick([11, 13, 15, 17, 19, 21]), y = x + 2 * R.int(10, 20);
            const right = `${R.ar(x + 1)} و ${R.ar(y - 1)}`;
            return {
              t: "pick", q: `أول وآخر عدد زوجي *بين* ${R.ar(x)} و ${R.ar(y)}؟`,
              ch: [right, `${R.ar(x)} و ${R.ar(y)}`, `${R.ar(x - 1)} و ${R.ar(y + 1)}`], a: right,
              why: `${R.ar(x)} و ${R.ar(y)} فرديان. أول زوجي بعد ${R.ar(x)} هو ${R.ar(x + 1)} ، وآخر زوجي قبل ${R.ar(y)} هو ${R.ar(y - 1)}`,
              ok: "ابدأ من أول زوجي داخل الفترة"
            };
          },
          R => {
            const L = 2 * R.int(10, 49) + 1, right = R.pick([true, false]);
            const n = (L + 1) / 2;
            return {
              t: "tf", q: "صح ولا خطأ؟",
              big: `الأعداد الفردية من ١ إلى ${R.ar(L)} عددها ${R.ar(right ? n : n - 1)}`, a: right,
              why: `(${R.ar(L)} − ١) ÷ ٢ + ١ = ${R.ar(n)}`,
              ok: `(${R.ar(L)} − ١) ÷ ٢ + ١ = ${R.ar(n)}`
            };
          },
          R => {
            const x = 2 * R.int(3, 10) + 1, y = x + 2 * R.int(10, 25);
            return {
              t: "type", q: `كم عدداً زوجياً *بين* ${R.ar(x)} و ${R.ar(y)}؟`,
              a: R.ar((y - x) / 2),
              why: `من ${R.ar(x + 1)} إلى ${R.ar(y - 1)}: (${R.ar(y - 1)} − ${R.ar(x + 1)}) ÷ ٢ + ١ = ${R.ar((y - x) / 2)}`
            };
          },
          { t: "bank", id: "keylaws-02" }
        ]
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: "shake",
        title: "مصافحات وهدايا",
        rules: [9, 8],
        items: [
          {
            t: "pick", free: true,
            q: "٣ أصدقاء، كل واحد صافح الباقين مرة. كم مصافحة؟",
            ch: ["٣", "٦", "٩"], a: "٣",
            why: "أ مع ب ، أ مع ج ، ب مع ج ← ٣ فقط. طيب لو كانوا ٣٠؟",
            ok: "أ مع ب ، أ مع ج ، ب مع ج. طيب لو كانوا ٣٠؟"
          },
          {
            t: "see", kick: "الحيلة",
            h: "كل واحد يصافح *الباقين*… والمصافحة بين اثنين",
            fig: "@skills.keylaws:9",
            rows: ["٤ أشخاص: كل واحد يصافح ٣", "٤ × ٣ = ١٢ ، لكن كل مصافحة انحسبت *مرتين*", "!١٢ ÷ ٢ = ٦ مصافحات"],
            rule: "*المصافحات* = *العدد* × (*العدد* − ١) ÷ ٢",
            num: {"q":"٦ أشخاص، كل اثنين تصافحوا مرة — كم مصافحة؟","eq":"{٦} × ({٦} − ١) ÷ ٢ = {١٥}","more":["٣٠","٥"]},
          },
          R => {
            let n; do { n = R.int(6, 15); } while (n === 12);          // ١٢ is keylaws-04
            const s = n * (n - 1) / 2;
            return {
              t: "pick", q: `${cnt(R, n, "أشخاص", "شخصاً", "شخص")}، كل اثنين تصافحوا مرة. كم مصافحة؟`, recall: true,
              ch: R.opts(s, [n * (n - 1), n * n, n * (n + 1) / 2]), a: R.ar(s),
              why: {
                [R.ar(n * (n - 1))]: `نسيت ÷ ٢ — المصافحة الوحدة بين شخصين: ${R.ar(n * (n - 1))} ÷ ٢ = ${R.ar(s)}`,
                _: `${R.ar(n)} × ${R.ar(n - 1)} ÷ ٢ = ${R.ar(s)}`
              },
              ok: `${R.ar(n)} × ${R.ar(n - 1)} ÷ ٢ = ${R.ar(s)}`
            };
          },
          {
            t: "see", kick: "والهدايا؟",
            h: "الهدية *ما* تنقسم على ٢",
            fig: "@skills.keylaws:8",
            rows: ["هدية أحمد لسعد غير هدية سعد لأحمد", "!٤ × ٣ = ١٢ هدية"],
            rule: "*الهدايا* = *العدد* × (*العدد* − ١) — *ضعف المصافحات*",
            num: {"q":"٥ أصدقاء، كل واحد أهدى كل واحد من الباقين","eq":"{٥} × ({٥} − ١) = {٢٠}","more":["١٠","٤"]},
          },
          {
            t: "pairs", q: "وصّل كل سؤال بجوابه",
            p: [["مصافحات ٤ أشخاص", "٦"], ["هدايا ٤ أشخاص", "١٢"], ["مصافحات ٦ أشخاص", "١٥"], ["هدايا ٥ أشخاص", "٢٠"]]
          },
          {
            t: "pick", q: "«كل طالب أرسل رسالة لكل زميل» — هذي مثل:",
            ch: ["الهدايا", "المصافحات"], a: "الهدايا", keep: true,
            why: "رسالة أحمد لسعد غير رسالة سعد لأحمد — كل اتجاه ينحسب، مثل الهدايا",
            ok: "لها اتجاه، فما نقسم على ٢"
          },
          R => {
            const n = R.int(5, 12);
            return {
              t: "type", q: `${cnt(R, n, "طلاب", "طالباً", "طالب")}، كل واحد أعطى كل زميل هدية. كم هدية؟`,
              a: R.ar(n * (n - 1)),
              why: `${R.ar(n)} × ${R.ar(n - 1)} = ${R.ar(n * (n - 1))} — بدون قسمة`
            };
          },
          { t: "bank", id: "keylaws-04" },
          { t: "bank", id: "keylaws-05" }
        ]
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: "league",
        title: "الدوري والمثلثات",
        rules: [6, 12],
        items: [
          {
            t: "see", kick: "الدوري = مصافحات",
            h: "كل مباراة بين فريقين — مثل المصافحة",
            rows: ["٦ فرق، كل فريقين يلتقون مرة", "٦ × ٥ ÷ ٢ = *١٥* مباراة", "!ذهاب وإياب؟ ١٥ × ٢ = ٣٠"],
            rule: "*المباريات* = *العدد* × (*العدد* − ١) × *مرات اللقاء* ÷ ٢",
            num: {"how":"fftc","q":"٥ فرق، كل فريقين يلتقون ذهاباً وإياباً","eq":"{٥} × ({٥} − ١) × {٢} ÷ ٢ = {٢٠}","more":["١٠","٤"]},
          },
          R => {
            let n, k; do { n = R.int(5, 12); k = R.pick([1, 2]); } while (n === 9 && k === 2);   // keylaws-03
            const s = n * (n - 1) / 2 * k;
            return {
              t: "pick", recall: true,
              q: `دوري فيه ${cnt(R, n, "فرق", "فريقاً", "فريق")}، كل فريقين يلتقون ${k === 1 ? "مرة واحدة" : "مرتين"}. كم مباراة؟`,
              ch: R.opts(s, k === 1 ? [2 * s, n * (n + 1) / 2, n] : [2 * s, s / 2, n * (n + 1) / 2]), a: R.ar(s),
              why: {
                [R.ar(2 * s)]: k === 1 ? "نسيت ÷ ٢ — المباراة الوحدة بين فريقين" : `نسيت ÷ ٢: ${R.ar(n)} × ${R.ar(n - 1)} × ٢ ÷ ٢ = ${R.ar(s)}`,
                ...(k === 2 ? { [R.ar(s / 2)]: "نسيت × ٢ — يلتقون مرتين" } : {}),
                _: `${R.ar(n)} × ${R.ar(n - 1)}${k === 2 ? " × ٢" : ""} ÷ ٢ = ${R.ar(s)}`
              },
              ok: `${R.ar(n)} × ${R.ar(n - 1)}${k === 2 ? " × ٢" : ""} ÷ ٢ = ${R.ar(s)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "٨ فرق، كل فريقين مرة ← ٢٨ مباراة", a: true,
            ok: "٨ × ٧ ÷ ٢ = ٢٨",
            why: "٨ × ٧ ÷ ٢ = ٢٨ ، يعني صح"
          },
          {
            t: "see", kick: "نفس القانون في الرسم",
            h: "مثلث مقسوم من رأس واحد؟ عُدّ *الخطوط* من الرأس",
            fig: "@skills.keylaws:12",
            rows: ["٣ خطوط تطلع من الرأس (مع الضلعين)", "هذي اسمها *الأضلاع المشتركة في الرأس*", "كل خطين منها = مثلث", "!٣ × ٢ ÷ ٢ = ٣ مثلثات"],
            rule: "*المثلثات* = *الخطوط* × (*الخطوط* − ١) ÷ ٢",
            num: {"q":"٤ خطوط تطلع من رأس واحد (مع الضلعين) — كم مثلثاً؟","eq":"{٤} × ({٤} − ١) ÷ ٢ = {٦}","more":["١٢","٣"]},
          },
          {
            t: "pick", q: "من رأس مثلث تطلع ٥ خطوط إلى القاعدة (مع الضلعين). كم مثلثاً؟",
            ch: ["١٠", "٥", "٢٠", "١٥"], a: "١٠",
            why: { "٢٠": "نسيت ÷ ٢: ٥ × ٤ = ٢٠ ، ÷ ٢ = ١٠", "٥": "كل *خطين* يصنعون مثلث، مو كل خط: ٥ × ٤ ÷ ٢ = ١٠", _: "٥ × ٤ ÷ ٢ = ١٠" },
            ok: "٥ × ٤ ÷ ٢ = ١٠ — نفس المصافحات"
          },
          R => {
            let n; do { n = R.int(4, 9); } while (n === 6 || n === 5);   // ٦ is keylaws-07, ٥ the item just before
            return {
              t: "type", q: `مثلث رُسمت من رأسه قطع إلى قاعدته، فصار عدد الأضلاع الخارجة من رأسه ${R.ar(n)}. كم مثلثاً صار؟`,
              a: R.ar(n * (n - 1) / 2),
              why: `${R.ar(n)} × ${R.ar(n - 1)} ÷ ٢ = ${R.ar(n * (n - 1) / 2)}`
            };
          },
          { t: "bank", id: "keylaws-03" },
          { t: "bank", id: "keylaws-07" }
        ]
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: "poles",
        title: "العلامات والقصّ",
        rules: [14, 15, 7],
        items: [
          {
            t: "pick", free: true,
            q: "شارع طوله ٣٠ متراً، عمود كل ١٠ أمتار، وأول عمود في البداية. كم عموداً؟",
            ch: ["٣", "٤", "٥"], a: "٤",
            why: "عند ٠ و ١٠ و ٢٠ و ٣٠ ← ٤ أعمدة. الكل يقول ٣!",
            ok: "عند ٠ و ١٠ و ٢٠ و ٣٠. الكل يقول ٣!"
          },
          {
            t: "see", kick: "الحيلة",
            h: "العلامات أكثر من المسافات *بواحد*",
            fig: "@skills.keylaws:14",
            rows: ["١٠٠ ÷ ٢٠ = *٥* مسافات", "!٥ + ١ = ٦ علامات"],
            rule: "علامة في البداية؟ *العلامات* = *الطول* ÷ *المسافة* + ١",
            num: {"q":"طريق ٦٠ متراً، علامة كل ١٠ أمتار، ومعها علامة البداية","eq":"{٦٠} ÷ {١٠} + ١ = {٧}","more":["٦","٥"]},
          },
          R => {
            let d, n; do { d = R.pick([10, 20, 25, 50]); n = R.int(6, 16); } while (d === 50 && n === 16);   // keylaws-06
            const L = d * n;
            return {
              t: "pick", recall: true,
              q: `طريق طوله ${metres(R, L)}، علامة كل ${metres(R, d)}، وأول علامة في البداية. كم علامة؟`,
              ch: R.opts(n + 1, [n, n - 1, n + 2]), a: R.ar(n + 1),
              why: {
                [R.ar(n)]: `هذي المسافات. العلامات أكثر بواحد: ${R.ar(n)} + ١`,
                _: `${R.ar(L)} ÷ ${R.ar(d)} = ${cnt(R, n, "مسافات", "مسافة", "مسافة")} ، + ١ = ${R.ar(n + 1)}`
              },
              ok: `${R.ar(L)} ÷ ${R.ar(d)} + ١ = ${R.ar(n + 1)}`
            };
          },
          R => {
            const n = R.int(6, 15), right = R.pick([true, false]);
            return {
              t: "tf", q: "صح ولا خطأ؟",
              big: `${cnt(R, n, "علامات", "علامة", "علامة")} على خط ← بين أولها وآخرها ${cnt(R, right ? n - 1 : n, "مسافات", "مسافة", "مسافة")}`, a: right,
              why: `المسافات أقل من العلامات بواحد: ${R.ar(n)} − ١ = ${R.ar(n - 1)}`,
              ok: `${R.ar(n)} − ١ = ${R.ar(n - 1)}`
            };
          },
          {
            t: "see", kick: "آلة القص",
            h: "كل قصّة تزيد قطعة *وحدة*",
            rows: ["قطعة ← قصّة ← قطعتين", "تبي ٨ قطع؟", "!٨ − ١ = ٧ قصّات"],
            rule: "*مرات القصّ* = *عدد القطع* − ١",
            num: {"q":"تبي تقطع حبلاً إلى ٥ قطع","eq":"{٥} − ١ = {٤}","more":["٦","٣"]},
          },
          R => {
            const n = R.int(5, 20);
            return {
              t: "pick", q: `آلة كل قصّة منها تقسم قطعة وحدة إلى قطعتين. تبي الحبل ${R.ar(n)} ${n > 10 ? "قطعة" : "قطع"} — كم قصّة تحتاج؟`,
              ch: R.opts(n - 1, [n, n + 1, n - 2]), a: R.ar(n - 1),
              why: { [R.ar(n)]: `أول قطعة موجودة قبل أي قص: ${R.ar(n)} − ١`, _: `${R.ar(n)} − ١ = ${R.ar(n - 1)}` },
              ok: `${R.ar(n)} − ١ = ${R.ar(n - 1)}`
            };
          },
          R => {
            const d = R.pick([5, 10, 20]), n = R.int(5, 12);
            return {
              t: "type", q: `سور طوله ${metres(R, d * n)}، عمود كل ${metres(R, d)} من البداية للنهاية. كم عموداً؟`,
              a: R.ar(n + 1),
              why: `${R.ar(d * n)} ÷ ${R.ar(d)} = ${cnt(R, n, "مسافات", "مسافة", "مسافة")} ، + ١ = ${R.ar(n + 1)}`
            };
          },
          { t: "bank", id: "keylaws-06" }
        ]
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: "clock",
        title: "زاوية العقربين",
        rules: [16, 17, 18],
        items: [
          {
            t: "see", kick: "ابدأ من هنا",
            h: "بين كل رقمين على الساعة *٣٠°*",
            rows: ["٣٦٠° ÷ ١٢ = ٣٠°", "الساعة ٣:٠٠ ← ٣ × ٣٠ = ٩٠°"],
            rule: "على رأس الساعة: *الزاوية* = *الساعة* × ٣٠",
            num: {"q":"الساعة ٤:٠٠ — كم الزاوية بين العقربين؟","eq":"{٤} × ٣٠ = {١٢٠°}","more":["٩٠°","٦"]},
          },
          R => {
            const h = R.int(2, 5), s = 30 * h;
            return {
              t: "pick", q: `الساعة ${R.ar(h)}:٠٠ — كم الزاوية بين العقربين؟`, recall: true,
              ch: [s, s + 30, 360 - s].map(v => R.ar(v) + "°"), a: R.ar(s) + "°",
              why: { [R.ar(360 - s) + "°"]: "هذي الزاوية الكبيرة من الجهة الثانية. المطلوب الصغرى", _: `${R.ar(h)} × ٣٠ = ${R.ar(s)}°` },
              ok: `${R.ar(h)} × ٣٠ = ${R.ar(s)}°`
            };
          },
          {
            t: "see", kick: "وإذا فيها دقائق؟",
            h: "عقرب الساعات *يمشي* مع الدقائق — فعندنا قانون",
            fig: "@skills.keylaws:16",
            rows: ["الزاوية = | الساعة × ٣٠ − الدقائق × ٥٫٥ |", "٣:٢٠ ← | ٩٠ − ١١٠ |", "!٢٠°"],
            rule: "*٥٫٥* هي ١١ ÷ ٢ ، وإذا طلعت فوق *١٨٠°* اطرحها من *٣٦٠°*",
            num: {"how":"tctc","q":"الساعة ١:٥٠ — كم الزاوية بين العقربين؟","eq":"| ١ × ٣٠ − ٥٠ × {٥٫٥} | = {٢٤٥°}\nفوق ١٨٠° ← {٣٦٠°} − ٢٤٥° = {١١٥°}","lab":["فرق الدقيقة","الفرق","الدورة كاملة","الزاوية"],"more":["١٨٠°","٦"]},
          },
          {
            t: "fill", q: "كمّل: الساعة ٣:٤٠",
            eq: "| ٣ × ٣٠ − ٤٠ × ٥٫٥ | = | _ − _ | = _",
            tiles: ["٩٠", "٢٢٠", "١٣٠", "٢٠٠", "١٢٠"], a: ["٩٠", "٢٢٠", "١٣٠"],
            why: "٣ × ٣٠ = ٩٠ ، و ٤٠ × ٥٫٥ = ٢٢٠ ، والفرق ١٣٠°"
          },
          R => {
            let h, m, raw;
            do { h = R.int(1, 11); m = R.pick([10, 20, 30, 40, 50]); raw = Math.abs(30 * h - 5.5 * m); } while (raw === 0 || raw === 180 || raw === 360 || (h === 4 && m === 40));
            const ans = raw > 180 ? 360 - raw : raw;
            const wrong = [Math.abs(30 * h - 6 * m) % 360, raw !== ans ? raw : ans + 30, ans + 10, 360 - ans].filter(v => v !== ans);
            return {
              t: "pick", q: `الساعة ${R.ar(h)}:${R.ar(m)} — كم الزاوية الصغرى بين العقربين؟`,
              ch: R.opts(ans, wrong).map(v => v + "°"), a: R.ar(ans) + "°",
              why: {
                ...(raw !== ans ? { [R.ar(raw) + "°"]: `${R.ar(raw)}° أكبر من ١٨٠° ، فالصغرى ٣٦٠ − ${R.ar(raw)} = ${R.ar(ans)}°` } : {}),
                _: `| ${R.ar(h)} × ٣٠ − ${R.ar(m)} × ٥٫٥ | = | ${R.ar(30 * h)} − ${R.ar(5.5 * m)} | = ${R.ar(raw)}°${raw !== ans ? ` ، والصغرى ${R.ar(ans)}°` : ""}`
              },
              ok: `| ${R.ar(30 * h)} − ${R.ar(5.5 * m)} | = ${R.ar(raw)}°${raw !== ans ? ` ← الصغرى ${R.ar(ans)}°` : ""}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "الساعة ١٠:٠٠ — الزاوية الصغرى ٦٠°", a: true,
            ok: "١٠ × ٣٠ = ٣٠٠ ، والصغرى ٣٦٠ − ٣٠٠ = ٦٠°",
            why: "١٠ × ٣٠ = ٣٠٠° ، وهي فوق ١٨٠ فالصغرى ٣٦٠ − ٣٠٠ = ٦٠° — يعني صح"
          },
          { t: "bank", id: "keylaws-09" }
        ]
      },

      /* ---------------------------------------------------------------- 7 */
      {
        id: "together",
        title: "معاً ومتى يتساوون",
        rules: [13, 19],
        items: [
          {
            t: "see", kick: "التساوي",
            h: "متى يتساوون؟ الفرق ÷ اللي يقرّبه كل يوم",
            rows: ["مع أحمد ١٠٠ ويوفر ٥ يومياً", "مع سعد ٦٠ ويوفر ٩ يومياً", "الفرق ٤٠ ، وسعد يقرّب *٤* كل يوم", "!٤٠ ÷ ٤ = ١٠ أيام"],
            rule: "*زمن التساوي* = *فرق المبالغ* ÷ *فرق الزيادات*",
            num: {"how":"wwc","q":"مع ريم ٩٠ وتوفر ٤ يومياً، ومع سارة ٥٠ وتوفر ٨ يومياً — بعد كم يوم تتساويان؟","eq":"{٤٠} ÷ {٤} = {١٠}","more":["١٢","٨"]},
          },
          R => {
            const ra = R.int(3, 6), d = R.int(2, 6), rb = ra + d, t = R.int(5, 20);
            const b0 = R.int(5, 30) * 10, a0 = b0 + d * t;
            return {
              t: "pick",
              q: `مع سلمان ${cnt(R, a0, "ريالات", "ريالاً", "ريال")} ويوفر ${cnt(R, ra, "ريالات", "ريالاً", "ريال")} يومياً، ومع فهد ${cnt(R, b0, "ريالات", "ريالاً", "ريال")} ويوفر ${cnt(R, rb, "ريالات", "ريالاً", "ريال")} يومياً. بعد كم يوم يتساويان؟`,
              ch: R.opts(t, [t + 1, t - 1, 2 * t]), a: R.ar(t),
              why: `الفرق ${R.ar(a0 - b0)} ، وفهد يقرّب ${R.ar(d)} كل يوم: ${R.ar(a0 - b0)} ÷ ${R.ar(d)} = ${R.ar(t)}`,
              ok: `${R.ar(a0 - b0)} ÷ ${R.ar(d)} = ${R.ar(t)}`
            };
          },
          {
            t: "see", kick: "حنفيتين معاً",
            h: "اثنين يشتغلون معاً؟ *اضرب ÷ اجمع*",
            fig: "@skills.keylaws:13",
            rows: ["الأولى تملأ في ٣ ساعات ، الثانية في ٦", "(٣ × ٦) ÷ (٣ + ٦) = ١٨ ÷ ٩", "!ساعتان"],
            rule: "*زمنهم معاً* = *حاصل الضرب* ÷ *المجموع*",
            num: {"how":"wwc","q":"حنفية تملأ الحوض في ٤ ساعات، وأخرى في ١٢ ساعة","eq":"{٤٨} ÷ {١٦} = {٣}","more":["٨","٦"]},
          },
          R => {
            const [a, b, c] = R.pick([[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [20, 30, 12], [6, 3, 2], [12, 6, 4], [2, 3, 1.2], [3, 7, 2.1]]);
            return {
              t: "pick", q: `عامل يخلّص الشغل في ${days(R, a)}، وزميله في ${days(R, b)}. معاً في كم يوم؟`, recall: true,
              ch: R.opts(c, [a + b, (a + b) / 2, Math.abs(a - b)]), a: R.ar(c),
              why: {
                [R.ar(a + b)]: "معاً يخلّصون *أسرع* من كل واحد لحاله، مو أبطأ! اضرب ÷ اجمع",
                [R.ar((a + b) / 2)]: "المتوسط ما ينفع هنا. اضرب ÷ اجمع",
                _: `(${R.ar(a)} × ${R.ar(b)}) ÷ (${R.ar(a)} + ${R.ar(b)}) = ${R.ar(a * b)} ÷ ${R.ar(a + b)} = ${R.ar(c)}`
              },
              ok: `${R.ar(a * b)} ÷ ${R.ar(a + b)} = ${R.ar(c)}`
            };
          },
          { t: "bank", id: "keylaws-08" },
          { t: "bank", id: "keylaws-10" }
        ]
      }
    ]
  };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  /* a fraction in lowest terms, Arabic numerals: frac(R, 4, 36) → "١/٩" */
  const frac = (R, n, d) => { const g = gcd(n, d); return d / g === 1 ? R.ar(n / g) : `${R.ar(n / g)}/${R.ar(d / g)}`; };
  const fact = k => k <= 1 ? 1 : k * fact(k - 1);
  const perm = (n, r) => r === 0 ? 1 : n * perm(n - 1, r - 1);

  window.QLEARN["skills.probstats"] = {
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      {
        id: "chance",
        title: "الاحتمال في سطر",
        rules: [1, 2, 3, 4],
        items: [
          {
            t: "pick", free: true,
            q: "كيس فيه ٣ كرات حمراء وكرة زرقاء. سحبت كرة بدون ما تشوف. وش الأرجح؟",
            ch: ["حمراء", "زرقاء", "متساويان"], a: "حمراء", keep: true,
            why: "الحمراء ٣ من ٤ — فرصتها أكبر بكثير. وهذا هو الاحتمال بالضبط",
            ok: "٣ من ٤ — وهذا هو الاحتمال بالضبط"
          },
          {
            t: "see", kick: "القانون",
            h: "الاحتمال = اللي *تبيه* ÷ *الكل*",
            fig: "@skills.probstats:3",
            rows: ["بطاقات من ١ إلى ٨ ← الكل ٨", "الزوجية ٤ ← اللي تبيه", "!٤ ÷ ٨ = ١/٢"],
            rule: "*الاحتمال* = *عدد المطلوب* ÷ *عدد كل النواتج*",
            num: {"how":"nnc","q":"بطاقات من ١ إلى ١٠ — ما احتمال عدد أكبر من ٧؟","eq":"{٣} ÷ {١٠} = {٣/١٠}","more":["٧/١٠","٧"]},
          },
          {
            t: "fill", q: "رميت نرد. احتمال يطلع عدد *أكبر من ٢*؟",
            eq: "_ ÷ _ = ٢/٣",
            tiles: ["٤", "٦", "٢", "٥"], a: ["٤", "٦"],
            why: "الأكبر من ٢: ٣ و ٤ و ٥ و ٦ ← أربعة ، والنرد كله ٦ ← ٤ ÷ ٦ = ٢/٣"
          },
          R => {
            const [N, k] = R.pick([[10, 2], [12, 3], [20, 5], [24, 4], [30, 3], [20, 4], [16, 4]]);
            const c = N / k;
            return {
              t: "pick", recall: true,
              q: `بطاقات من ١ إلى ${R.ar(N)}، سحبت وحدة. احتمال تكون من مضاعفات ${R.ar(k)}؟`,
              ch: R.opts(frac(R, c, N), [frac(R, c, N - c), frac(R, 1, k + 1), frac(R, k, N)]), a: frac(R, c, N),
              why: {
                [frac(R, c, N - c)]: `قسمت على اللي *ما* تبيه. اقسم على الكل: ${R.ar(c)} ÷ ${R.ar(N)}`,
                _: `مضاعفات ${R.ar(k)}: ${R.ar(c)} بطاقات من ${R.ar(N)} ← ${R.ar(c)} ÷ ${R.ar(N)} = ${frac(R, c, N)}`
              },
              ok: `${R.ar(c)} ÷ ${R.ar(N)} = ${frac(R, c, N)}`
            };
          },
          {
            t: "pairs", q: "وصّل كل تجربة باحتمالها",
            p: [["نرد ← يطلع ٦", "١/٦"], ["عملة ← شعار", "١/٢"], ["نرد ← أقل من ٣", "١/٣"], ["بطاقات ١–١٠ ← الـ١٠", "١/١٠"]]
          },
          R => {
            const r = R.int(2, 6), b = R.int(1, 5), g = R.int(1, 4), T = r + b + g;
            return {
              t: "type", q: `صندوق فيه ${balls(r, "حمراء", "حمراوان")} و${balls(b, "زرقاء", "زرقاوان")} و${balls(g, "خضراء", "خضراوان")}. احتمال تسحب *زرقاء*؟`,
              keys: ["/"], a: [`${R.ar(b)}/${R.ar(T)}`, frac(R, b, T)].filter((x, i, a) => a.indexOf(x) === i),
              why: `الزرقاء ${R.ar(b)} ، والكل ${R.ar(r)} + ${R.ar(b)} + ${R.ar(g)} = ${R.ar(T)} ← ${R.ar(b)}/${R.ar(T)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "احتمال النجاح ٠٫٧ ← احتمال الرسوب ٠٫٣", a: true,
            ok: "اللي يصير + اللي ما يصير = ١ دايماً",
            why: "اللي يصير + اللي ما يصير = ١ ، و ١ − ٠٫٧ = ٠٫٣ — يعني صح"
          },
          { t: "bank", id: "probstats-01" },
          { t: "bank", id: "probstats-02" }
        ]
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: "dice",
        title: "عملات ونرد",
        rules: [5, 6],
        items: [
          {
            t: "see", kick: "احفظها — لا تحسبها في الاختبار",
            h: "كم ناتج ممكن؟ كل رمية *تضرب*",
            rows: ["عملة ٢ ، عملتان ٤ ، ٣ عملات ٨", "نرد ٦ ، نردان ٣٦", "!عملة ونرد ← ٢ × ٦ = ١٢"],
            rule: "*عملتان* = ٢ × ٢ ، *نردان* = ٦ × ٦",
            num: {"q":"كم ناتجاً لرمي عملتين؟ ولنردين؟ ولعملة ونرد؟","eq":"عملتان = ٢ × ٢ = {٤}\nنردان = ٦ × ٦ = {٣٦}\nعملة ونرد = ٢ × ٦ = {١٢}","lab":["عملتان","نردان","عملة ونرد"],"more":["٨","٦"]},
          },
          {
            t: "pairs", q: "وصّل كل تجربة بعدد نواتجها",
            p: [["عملة", "٢"], ["عملتان", "٤"], ["٣ عملات", "٨"], ["نردان", "٣٦"], ["عملة ونرد", "١٢"]]
          },
          {
            t: "pick", q: "رميت عملتين. احتمال يطلع *شعارين*؟", recall: true,
            ch: ["١/٤", "١/٣", "١/٢"], a: "١/٤",
            why: { "١/٣": "النواتج ٤ مو ٣: (ش،ش) (ش،ك) (ك،ش) (ك،ك) — و(ش،ك) غير (ك،ش)", _: "شعارين = (ش،ش) فقط ، من ٤ ← ١/٤" },
            ok: "(ش،ش) وحدة من ٤"
          },
          {
            t: "see", kick: "نردان",
            h: "مجموع نردين؟ عُدّ *الأزواج*",
            rows: ["المجموع ٤ ← (١،٣) (٢،٢) (٣،١)", "*٣* أزواج من ٣٦", "!٣ ÷ ٣٦ = ١/١٢"],
            rule: "*(١،٣)* غير *(٣،١)* — *كل ترتيب* ينحسب",
            num: {"how":"ttu","q":"نردان — ما احتمال أن يكون مجموعهما ٩؟","eq":"(٣ ، ٦) (٤ ، ٥) ({٥ ، ٤}) ({٦ ، ٣})\nالاحتمال = {٤} ÷ ٣٦","lab":["ترتيب ثانٍ","ترتيب ثانٍ","عدد الطرق"],"more":["٢","٤ ، ٤"],"any":2},
          },
          R => {
            const s = R.pick([3, 4, 6, 8, 9, 10, 11]), c = 6 - Math.abs(s - 7);
            const pairs = [];
            for (let a = 1; a <= 6; a++) { const b = s - a; if (b >= 1 && b <= 6) pairs.push(`(${R.ar(a)}،${R.ar(b)})`); }
            return {
              t: "type", q: `رميت نردين. كم زوجاً يعطي المجموع *${R.ar(s)}*؟`,
              a: R.ar(c),
              why: pairs.join(" ")
            };
          },
          {
            t: "pick", q: "رميت عملتين. احتمال يطلع *نفس* الوجه في الاثنتين؟",
            ch: ["١/٢", "١/٤", "٣/٤"], a: "١/٢",
            why: { "١/٤": "فيه حالتين: (ش،ش) و (ك،ك) ← ٢ من ٤", _: "(ش،ش) و (ك،ك) ← ٢ من ٤ = ١/٢" },
            ok: "(ش،ش) و (ك،ك) ← ٢ من ٤"
          },
          {
            t: "pick", q: "رميت ٣ عملات. احتمال يطلع شعار *مرة على الأقل*؟",
            ch: ["٧/٨", "٣/٨", "١/٨"], a: "٧/٨",
            why: {
              "٣/٨": "هذا احتمال شعار *مرة وحدة بالضبط*. «على الأقل» = كل شيء إلا (ك،ك،ك) ← ١ − ١/٨ = ٧/٨",
              "١/٨": "هذا احتمال *ولا شعار* (ك،ك،ك). المطلوب عكسه: ١ − ١/٨ = ٧/٨",
              _: "كل النواتج ٨ إلا (ك،ك،ك) ← ٧/٨"
            },
            ok: "«على الأقل» = الكل إلا حالة وحدة ← ١ − ١/٨"
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "صندوق كرات حمراء وزرقاء فقط. احتمال الحمراء ٣/٥ ← احتمال الزرقاء ٢/٥", a: true,
            ok: "مجموع الاحتمالات = ١ : ١ − ٣/٥ = ٢/٥",
            why: "مجموع الاحتمالات = ١ : ١ − ٣/٥ = ٢/٥ — يعني صح"
          },
          { t: "bank", id: "probstats-03" },
          { t: "bank", id: "probstats-10" }
        ]
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: "counting",
        title: "مبدأ العدّ",
        rules: [7, 8, 9],
        items: [
          {
            t: "pick", free: true,
            q: "عندك ٣ قمصان وبنطلونين. كم لبسة مختلفة؟",
            ch: ["٥", "٦", "٩"], a: "٦",
            why: "كل قميص يمشي مع البنطلونين: ٣ × ٢ = ٦ — ضرب مو جمع",
            ok: "٣ × ٢ — ضربت ما جمعت!"
          },
          {
            t: "see", kick: "مبدأ العدّ",
            h: "اختيارات ورا بعض؟ *اضرب*",
            fig: "@skills.probstats:7",
            rows: ["٣ قمصان وبنطلونين", "!٣ × ٢ = ٦ لبسات"],
            rule: "*عدد الطرق* = *حاصل ضرب* عدد الاختيارات في كل خطوة",
            num: {"q":"٦ قمصان و ٤ بناطيل و ٢ أحذية — كم لبسة؟","eq":"{٦} × {٤} × {٢} = {٤٨}","lab":["القمصان","البناطيل","الأحذية","عدد الطرق"],"any":3,"more":["١٢","٢٤"]},
          },
          R => {
            let a, b, c; do { a = R.int(3, 6); b = R.int(3, 5); c = R.int(3, 4); } while ([a, b, c].sort().join() === '3,4,5');   // probstats-04, in any order
            const s = a * b * c;
            return {
              t: "pick", recall: true,
              q: `مطعم فيه ${R.ar(a)} أطباق رئيسية و ${R.ar(b)} سلطات و ${R.ar(c)} عصيرات. تختار واحد من كل صنف. كم وجبة؟`,
              ch: R.opts(s, [a + b + c, a * b, s * 2]), a: R.ar(s),
              why: {
                [R.ar(a + b + c)]: "واحد من *كل* صنف ← ضرب مو جمع",
                [R.ar(a * b)]: `نسيت العصير: ${R.ar(a)} × ${R.ar(b)} × ${R.ar(c)}`,
                _: `${R.ar(a)} × ${R.ar(b)} × ${R.ar(c)} = ${R.ar(s)}`
              },
              ok: `${R.ar(a)} × ${R.ar(b)} × ${R.ar(c)} = ${R.ar(s)}`
            };
          },
          {
            t: "see", kick: "الأرقام والرموز",
            h: "مسموح *التكرار* ولا لا؟",
            rows: ["رمز من خانتين من ٦ أرقام", "مع التكرار: ٦ × ٦ = ٣٦", "!بدون تكرار: ٦ × ٥ = ٣٠"],
            rule: "*بدون تكرار*: كل خانة *أقل بواحد* من اللي قبلها",
            num: {"how":"fccc","q":"رمز من ٣ خانات من ٥ أرقام، بدون تكرار","eq":"{٥} × {٤} × {٣} = {٦٠}","lab":["الخانة الأولى","الخانة الثانية","الخانة الثالثة","عدد الرموز"],"more":["١٢٥","٢"]},
          },
          R => {
            const n = R.int(6, 9), p = n * (n - 1) * (n - 2);          // ٥ is probstats-05
            return {
              t: "fill", q: `عدد من ٣ خانات من الأرقام ١ إلى ${R.ar(n)}، *بدون* تكرار:`,
              eq: "_ × _ × _ = _", anyOrder: 3,
              tiles: [R.ar(n), R.ar(n - 1), R.ar(n - 2), R.ar(p), R.ar(n * n * n)], a: [R.ar(n), R.ar(n - 1), R.ar(n - 2), R.ar(p)],
              why: `أول خانة ${R.ar(n)} ، الثانية ${R.ar(n - 1)} ، الثالثة ${R.ar(n - 2)} ← ${R.ar(p)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "رمز من ٤ أرقام (٠–٩) *مع* التكرار ← ١٠٠٠٠ رمز", a: true,
            ok: "١٠ × ١٠ × ١٠ × ١٠ = ١٠٠٠٠",
            why: "١٠ × ١٠ × ١٠ × ١٠ = ١٠٠٠٠ — يعني صح"
          },
          R => {
            const [n, k] = R.pick([[3, 3], [4, 3], [5, 2], [5, 3], [4, 2], [3, 4], [6, 2]]);
            return {
              t: "type", q: `كم رمزاً من ${k === 2 ? "خانتين" : R.ar(k) + " خانات"} من ${R.ar(n)} أرقام، *مع* التكرار؟`,
              a: R.ar(Math.pow(n, k)),
              why: `${Array(k).fill(R.ar(n)).join(" × ")} = ${R.ar(Math.pow(n, k))}`
            };
          },
          { t: "bank", id: "probstats-04" },
          { t: "bank", id: "probstats-05" }
        ]
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: "stats",
        title: "الوسيط والمنوال والمدى",
        rules: [11, 12, 13],
        items: [
          {
            t: "see", kick: "أربع كلمات",
            h: "كل كلمة لها سؤال واحد",
            rows: ["الوسط ← المجموع ÷ العدد", "الوسيط ← اللي في النص بعد *الترتيب*", "المنوال ← الأكثر تكراراً", "المدى ← الأكبر − الأصغر"],
            rule: "*الوسيط* يبي *ترتيب* أولاً — هذا أكثر غلط",
            num: {"how":"fffffu","seq":true,"q":"ما وسيط: ٩ ، ٢ ، ٧ ، ٤ ، ٥؟","eq":"رتّبها: {٢} ، {٤} ، {٥} ، {٧} ، {٩}\nالوسيط = {٥}","lab":["","","","","","الوسيط"],"more":["٣"]},
          },
          {
            t: "pairs", q: "وصّل كل كلمة بمعناها",
            p: [["الوسط", "المجموع ÷ العدد"], ["الوسيط", "اللي في النص"], ["المنوال", "الأكثر تكراراً"], ["المدى", "الأكبر − الأصغر"]]
          },
          {
            t: "see", kick: "الوسيط",
            h: "*رتّب* أولاً، بعدين خذ اللي في النص",
            fig: "@skills.probstats:11",
            rows: ["٩ ، ٢ ، ٥ ← ٢ ، ٥ ، ٩", "!الوسيط ٥"]
          },
          R => {
            const n = R.pick([5, 7]);
            let xs;
            do { xs = R.shuffle(Array.from({ length: 20 }, (x, i) => i + 2)).slice(0, n); }
            while (xs[(n - 1) / 2] === xs.slice().sort((a, b) => a - b)[(n - 1) / 2]);
            const med = xs.slice().sort((a, b) => a - b)[(n - 1) / 2], unsorted = xs[(n - 1) / 2];
            return {
              t: "pick", q: "الوسيط؟", recall: true,
              big: xs.map(R.ar).join(" ، "),
              ch: R.opts(med, [unsorted, Math.max(...xs), Math.min(...xs)]), a: R.ar(med),
              why: {
                [R.ar(unsorted)]: `أخذت اللي في النص *قبل* الترتيب. رتّب: ${xs.slice().sort((a, b) => a - b).map(R.ar).join(" ، ")}`,
                _: `بعد الترتيب: ${xs.slice().sort((a, b) => a - b).map(R.ar).join(" ، ")} ← النص ${R.ar(med)}`
              },
              ok: `بعد الترتيب، اللي في النص ${R.ar(med)}`
            };
          },
          R => {
            const mode = R.int(3, 9);
            const others = R.shuffle([1, 2, 10, 11, 12, 13, 14, 15]).slice(0, 4);
            const xs = R.shuffle([mode, mode, mode].concat(others));
            const range = Math.max(...xs) - Math.min(...xs);
            const right = `المدى ${R.ar(range)} والمنوال ${R.ar(mode)}`;
            return {
              t: "pick", q: "المدى والمنوال؟",
              big: xs.map(R.ar).join(" ، "),
              ch: [right, `المدى ${R.ar(Math.max(...xs))} والمنوال ${R.ar(mode)}`, `المدى ${R.ar(range)} والمنوال ${R.ar(others[0])}`], a: right,
              why: `المدى ${R.ar(Math.max(...xs))} − ${R.ar(Math.min(...xs))} = ${R.ar(range)} ، والمنوال ${R.ar(mode)} (تكرّر ٣ مرات)`,
              ok: `الأكبر − الأصغر = ${R.ar(range)} ، والأكثر تكراراً ${R.ar(mode)}`
            };
          },
          { t: "bank", id: "probstats-06" },
          { t: "bank", id: "probstats-07" }
        ]
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: "mean",
        title: "الوسط وعكسه",
        rules: [10],
        items: [
          {
            t: "see", kick: "الوسط الحسابي",
            h: "اجمعهم، واقسم على *عددهم*",
            rows: ["٤ ، ٦ ، ١١ ← المجموع ٢١", "!٢١ ÷ ٣ = ٧"],
            rule: "*الوسط* = *المجموع* ÷ *العدد*",
            num: {"how":"wnc","q":"١٢ ، ١٥ ، ٢١ ، ٢٤ — ما الوسط؟","eq":"{٧٢} ÷ {٤} = {١٨}","lab":["المجموع","العدد","الوسط"],"more":["٢٤","٣"]},
          },
          R => {
            const m = R.int(6, 15), xs = [m - 4, m - 1, m, m + 2, m + 3];
            return {
              t: "type", q: "الوسط الحسابي؟",
              big: R.shuffle(xs).map(R.ar).join(" ، "),
              a: R.ar(m),
              why: `المجموع ${R.ar(5 * m)} ÷ ٥ = ${R.ar(m)}`
            };
          },
          {
            t: "see", kick: "الوسط بالعكس",
            h: "عندك الوسط وتبي المجموع؟ *اضرب*",
            rows: ["وسط ٤ أعداد = ١٠", "!المجموع = ١٠ × ٤ = ٤٠"],
            rule: "*المجموع* = *الوسط* × *العدد*",
            num: {"q":"وسط ٥ أعداد = ٨ — كم مجموعها؟","eq":"{٨} × {٥} = {٤٠}","more":["١٣","٣٢"]},
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "وسط ٣ أعداد = ٩ ← مجموعها ٢٧", a: true,
            ok: "٩ × ٣ = ٢٧",
            why: "المجموع = الوسط × العدد = ٩ × ٣ = ٢٧ — يعني صح"
          },
          R => {
            const n = R.pick([4, 6]), m = R.int(8, 20), tot = n * m, x = R.int(5, 20), rest = tot - x;
            return {
              t: "pick", q: `وسط ${R.ar(n)} أعداد = ${R.ar(m)}. مجموع ${R.ar(n - 1)} منها ${R.ar(rest)}. كم العدد الباقي؟`, recall: true,
              ch: R.opts(x, [m, tot, x + m].filter(v => v !== x)), a: R.ar(x),
              why: `المجموع كله ${R.ar(m)} × ${R.ar(n)} = ${R.ar(tot)} ، والباقي ${R.ar(tot)} − ${R.ar(rest)} = ${R.ar(x)}`,
              ok: `${R.ar(tot)} − ${R.ar(rest)} = ${R.ar(x)}`
            };
          },
          { t: "bank", id: "probstats-08" }
        ]
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: "choose",
        title: "توافيق ولا تباديل؟",
        rules: [14, 15],
        items: [
          {
            t: "pick", free: true,
            q: "بكم طريقة تختار ٢ من ٣ أصدقاء (أ ، ب ، ج) يروحون معك؟",
            ch: ["٣", "٦", "٩"], a: "٣",
            why: "أب ، أج ، بج ← ٣. و«أب» هي نفسها «بأ» — الترتيب ما يفرق هنا",
            ok: "أب ، أج ، بج — و«أب» هي نفسها «بأ»"
          },
          {
            t: "see", kick: "سؤال واحد يفرّق",
            h: "*الترتيب* يفرق ولا لا؟",
            rows: ["لجنة ، فريق ، مجموعة ← ما يفرق ← توافيق", "أرقام ، كلمات ، مراكز ، رف ← يفرق ← تباديل"],
            rule: "اسأل: لو *بدّلت مكانين*، يصير شيء جديد؟ نعم ← *تباديل*",
            num: {"q":"رمز من رقمين مختلفين من ١ ، ٢ ، ٣ — هل ١٢ غير ٢١؟","eq":"١٢ و ٢١ ← {مختلفان}\nالنوع ← {تباديل}\n٣ × ٢ = {٦}","lab":["الرمزان","النوع","العدد"],"more":["نفس الشيء","توافيق"]},
          },
          R => {
            const [s, a, why] = R.pick([
              ["اختيار ٣ طلاب للجنة", "توافيق", "اللجنة نفسها مهما رتّبتهم"],
              ["ترتيب ٤ كتب على رف", "تباديل", "كل ترتيب على الرف شكل جديد"],
              ["اختيار رئيس ونائب", "تباديل", "رئيس أحمد ونائب سعد غير العكس"],
              ["اختيار لونين من ٥ ألوان", "توافيق", "أحمر وأزرق هي أزرق وأحمر"],
              ["تكوين عدد من ٣ أرقام", "تباديل", "١٢٣ غير ٣٢١"],
              ["اختيار فريق من ٥ لاعبين", "توافيق", "الفريق نفسه مهما رتّبتهم"]
            ]);
            return { t: "pick", q: `«${s}» — هذي:`, recall: true, ch: ["توافيق", "تباديل"], a, keep: true, why, ok: why };
          },
          {
            t: "see", kick: "التباديل",
            h: "اضرب *نازل* بعدد الأماكن",
            rows: ["٦ متسابقين على ٣ ميداليات", "٦ × ٥ × ٤", "!١٢٠"],
            rule: "*كم مكان*؟ هذا *عدد الأرقام* اللي تضربها",
            num: {"q":"٥ متسابقين على ميداليتين (ذهبية وفضية)","eq":"مكانان ← {٥} × {٤} = {٢٠}","lab":["المكان الأول","المكان الثاني","عدد الطرق"],"more":["١٠","٢٥"]},
          },
          R => {
            const n = R.int(5, 8), r = R.pick([2, 3]), p = perm(n, r), c = p / fact(r);
            return {
              t: "pick", q: `بكم طريقة نختار من ${R.ar(n)} طلاب ${r === 2 ? "رئيساً ونائباً" : "الأول والثاني والثالث"}؟`,
              ch: R.opts(p, [c, Math.pow(n, r), n * r]), a: R.ar(p),
              why: {
                [R.ar(c)]: "الترتيب هنا يفرق (المراكز مختلفة) ← تباديل بدون قسمة",
                _: `${Array.from({ length: r }, (x, i) => R.ar(n - i)).join(" × ")} = ${R.ar(p)}`
              },
              ok: `${Array.from({ length: r }, (x, i) => R.ar(n - i)).join(" × ")} = ${R.ar(p)}`
            };
          },
          {
            t: "see", kick: "التوافيق",
            h: "نفس الضرب… ثم اقسم على *١ × ٢ × …*",
            rows: ["اختيار ٣ من ٦ للجنة", "(٦ × ٥ × ٤) ÷ (١ × ٢ × ٣)", "!١٢٠ ÷ ٦ = ٢٠"],
            rule: "تختار *٣*؟ اضرب *٣ أرقام نازلة* فوق، و ١ × ٢ × ٣ *تحت*",
            num: {"how":"fccc","q":"اختيار ٣ من ٥ للجنة","eq":"({٥} × {٤} × {٣}) ÷ (١ × ٢ × ٣)\n= ٦٠ ÷ ٦ = {١٠}","lab":["البسط","البسط","البسط","التوافيق"],"more":["٦٠","٢"]},
          },
          R => {
            const n = R.int(5, 10), c = n * (n - 1) / 2;
            return {
              t: "fill", q: `اختيار ٢ من ${R.ar(n)} (الترتيب ما يفرق):`,
              eq: `(${R.ar(n)} × ${R.ar(n - 1)}) ÷ (١ × ٢) = _`,
              tiles: [R.ar(c), R.ar(n * (n - 1)), R.ar(n + n - 1)], a: [R.ar(c)],
              why: `${R.ar(n * (n - 1))} ÷ ٢ = ${R.ar(c)}`
            };
          },
          R => {
            const n = R.pick([5, 8, 9]), p = n * (n - 1) * (n - 2), c = p / 6;   // ٧ is probstats-09
            return {
              t: "type", q: `بكم طريقة تختار ٣ من ${R.ar(n)} طلاب للجنة؟`,
              a: R.ar(c),
              why: `(${R.ar(n)} × ${R.ar(n - 1)} × ${R.ar(n - 2)}) ÷ (١ × ٢ × ٣) = ${R.ar(p)} ÷ ٦ = ${R.ar(c)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "اختيار ٢ من ٤ أشخاص لمهمة واحدة = ٦ طرق", a: true,
            ok: "(٤ × ٣) ÷ ٢ = ٦",
            why: "(٤ × ٣) ÷ (١ × ٢) = ٦ — يعني صح"
          },
          { t: "bank", id: "probstats-09" }
        ]
      }
    ]
  };
  const CMP = ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"];

  window.QLEARN["skills.fastest"] = {
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      {
        id: "options",
        title: "الجواب قدامك",
        rules: [1, 2],
        items: [
          {
            t: "pick", free: true,
            q: "عدد إذا ضربته في ٤ وزدت ٣ صار ٢٣. وش هو؟",
            ch: ["٤", "٥", "٦"], a: "٥",
            why: "جرّب ٥ ← ٥ × ٤ + ٣ = ٢٣ ✓ — وهذي الحيلة كلها",
            ok: "جرّبت الخيارات في راسك؟ هذي الحيلة كلها"
          },
          {
            t: "see", kick: "أهم حيلة في الكمي",
            h: "لا تحل المعادلة — *جرّب الخيارات*",
            rows: ["عدد × ٣ + ٧ = ٢٥", "~نجرّب ٥ ← ١٥ + ٧ = ٢٢ ✗", "!نجرّب ٦ ← ١٨ + ٧ = ٢٥ ✓"],
            rule: "*الجواب* واحد من *الخيارات* — *عوّض* فيه وشوف",
            num: {"q":"عدد × ٤ − ٣ = ٢٥ ، والخيارات: ٦ ، ٧ ، ٨","eq":"عوّض ٦ ← ٢٤ − ٣ = {٢١} ✗\nعوّض ٧ ← ٢٨ − ٣ = {٢٥} ✓\nالجواب = {٧}","lab":["","","الجواب"],"more":["٦","٢٩"]},
          },
          R => {
            const x = R.int(4, 15), a = R.int(3, 9), b = R.int(2, 9), c = x * a - b, o = R.int(0, 3);
            return {
              t: "pick", q: `عدد إذا ضربته في ${R.ar(a)} وطرحت ${R.ar(b)} صار ${R.ar(c)}. وش هو؟`, recall: true,
              ch: [0, 1, 2, 3].map(i => R.ar(x - o + i)), a: R.ar(x), keep: true,
              why: `عوّض: ${R.ar(x)} × ${R.ar(a)} − ${R.ar(b)} = ${R.ar(c)} ✓`,
              ok: `${R.ar(x)} × ${R.ar(a)} − ${R.ar(b)} = ${R.ar(c)}`
            };
          },
          {
            t: "see", kick: "استبعد أولاً",
            h: "خيار مستحيل؟ *اشطبه* قبل ما تجرّب",
            rows: ["عددان مجموعهما ٤٠ ، الأصغر ثلث الأكبر", "~٢٠ ؟ ← الأكبر ٢٠ ، مو ثلاثة أضعاف ✗", "!١٠ ← ١٠ + ٣٠ = ٤٠ ✓"],
            rule: "*الأصغر* أقل من *نص المجموع* — اشطب الكبار",
            num: {"q":"عددان مجموعهما ٣٢ ، والأصغر ثلث الأكبر. الخيارات: ٨ ، ١٦ ، ٢٤","eq":"نص المجموع = {١٦} ← اشطب ١٦ و ٢٤\nالأصغر = {٨} ، الأكبر = {٢٤}","lab":["نص المجموع","الأصغر","الأكبر"],"more":["٣٢","١٢"]},
          },
          R => {
            let s, k; do { s = R.int(4, 15); k = R.int(2, 5); } while (s === 15 && k === 3);   // fastest-01
            const T = s * (k + 1);
            const wrong = R.shuffle([s - 2, s + 2, s * k, 2 * s, Math.round(T / 2)].filter((v, i, arr) => v !== s && arr.indexOf(v) === i)).slice(0, 3);
            return {
              t: "pick", q: `عددان مجموعهما ${R.ar(T)}، والأكبر ${k === 2 ? "ضعف" : R.ar(k) + " أضعاف"} الأصغر. كم الأصغر؟`,
              ch: [s].concat(wrong).sort((p, q) => p - q).map(R.ar), a: R.ar(s), keep: true,
              why: `جرّب ${R.ar(s)} ← الأكبر ${R.ar(s * k)} ← ${R.ar(s)} + ${R.ar(s * k)} = ${R.ar(T)} ✓`,
              ok: `${R.ar(s)} + ${R.ar(s * k)} = ${R.ar(T)}`
            };
          },
          R => {
            let x, a, b; do { x = R.int(3, 12); a = R.int(2, 6); b = R.int(5, 20); } while (x === 8 && a === 3 && b === 7);   // fastest-02
            return {
              t: "type", q: `عدد إذا ضربته في ${R.ar(a)} وزدت ${R.ar(b)} صار ${R.ar(a * x + b)}. وش هو؟`,
              a: R.ar(x),
              why: `${R.ar(x)} × ${R.ar(a)} + ${R.ar(b)} = ${R.ar(a * x + b)}`
            };
          },
          { t: "bank", id: "fastest-01" },
          { t: "bank", id: "fastest-02" }
        ]
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: "edge",
        title: "من الكبير ولا الصغير؟",
        rules: [3, 4],
        items: [
          {
            t: "see", kick: "من وين تبدأ؟",
            h: "«أكبر عدد…»؟ جرّب من *أكبر* خيار",
            rows: ["أكبر عدد × ٧ أقل من ٥٠", "~٨ ← ٥٦ ✗", "!٧ ← ٤٩ ✓"],
            rule: "«*أكبر*» ← ابدأ من *أكبر خيار* ، «*أصغر*» ← ابدأ من *أصغر خيار*",
            num: {"q":"أكبر عدد × ٦ أقل من ٤٠؟ الخيارات: ٥ ، ٦ ، ٧","eq":"ابدأ من {٧} ← ٤٢ ✗\nثم {٦} ← {٣٦} ✓","lab":["أكبر خيار","الخيار التالي","الناتج"],"more":["٥","٤٠"]},
          },
          R => {
            /* never 6 and 100: that is fastest-03 itself, two screens later */
            let k, L;
            do { k = R.pick([6, 7, 8, 9, 11]); L = R.pick([60, 80, 100, 150]); } while (k === 6 && L === 100);
            const x = Math.floor((L - 1) / k), o = R.int(0, 2);
            return {
              t: "pick", q: `أكبر عدد صحيح إذا ضربته في ${R.ar(k)} يكون الناتج أقل من ${R.ar(L)}؟`, recall: true,
              ch: [0, 1, 2].map(i => R.ar(x - o + i)), a: R.ar(x), keep: true,
              why: `${R.ar(x + 1)} × ${R.ar(k)} = ${R.ar((x + 1) * k)} ✗ ، ${R.ar(x)} × ${R.ar(k)} = ${R.ar(x * k)} ✓`,
              ok: `${R.ar(x)} × ${R.ar(k)} = ${R.ar(x * k)} أقل من ${R.ar(L)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "أصغر عدد صحيح × ٦ يكون أكبر من ٥٠ هو ٨", a: false,
            why: "٨ × ٦ = ٤٨ أقل من ٥٠ ✗ ، أما ٩ × ٦ = ٥٤ ✓ — فالجواب ٩"
          },
          {
            t: "see", kick: "حتى مع التربيع",
            h: "معادلة فيها تربيع؟ برضه *جرّب*",
            rows: ["س² + س = ٤٢", "~٥ ← ٢٥ + ٥ = ٣٠ ✗ (صغير)", "!٦ ← ٣٦ + ٦ = ٤٢ ✓"],
            rule: "طلع الناتج *صغير*؟ جرّب *الخيار الأكبر*",
            num: {"q":"س² + س = ٣٠ ، والخيارات: ٤ ، ٥ ، ٦","eq":"جرّب ٤ ← ١٦ + ٤ = {٢٠} صغير\nجرّب {٥} ← ٢٥ + ٥ = {٣٠} ✓","lab":["الناتج","الخيار الأكبر","الناتج"],"more":["٦","٤٢"]},
          },
          R => {
            const x = R.int(4, 12), c = x * x + x, o = R.int(0, 3);
            return {
              t: "pick", q: `عدد مربّعه زائد العدد نفسه يساوي ${R.ar(c)}. وش هو؟`,
              ch: [0, 1, 2, 3].map(i => R.ar(x - o + i)), a: R.ar(x), keep: true,
              why: `${R.ar(x)}² + ${R.ar(x)} = ${R.ar(x * x)} + ${R.ar(x)} = ${R.ar(c)} ✓`,
              ok: `${R.ar(x * x)} + ${R.ar(x)} = ${R.ar(c)}`
            };
          },
          R => {
            let x = R.int(4, 12);
            while (x === 8) x = R.int(4, 12);          // ٨ is fastest-04's answer
            const c = x * x - x;
            return {
              t: "type", q: `عدد *موجب* مربّعه ناقص العدد نفسه يساوي ${R.ar(c)}. وش هو؟`,
              a: R.ar(x),
              why: `${R.ar(x)}² − ${R.ar(x)} = ${R.ar(x * x)} − ${R.ar(x)} = ${R.ar(c)}`
            };
          },
          { t: "bank", id: "fastest-03" },
          { t: "bank", id: "fastest-04" }
        ]
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: "equal",
        title: "البسط = البسط",
        rules: [5],
        items: [
          {
            t: "see", kick: "حيلة الكسور",
            h: "البسطين متساويين؟ إذن *المقامين* متساويين",
            rows: ["١ ÷ (س + ٢) = ١ ÷ ٧", "!س + ٢ = ٧ ← س = ٥"],
            rule: "إذا تساوى *البسط*، تساوى *المقام*",
            num: {"q":"٣ ÷ (س + ١) = ٣ ÷ ٩","eq":"س + ١ = {٩}\nس = {٨}","lab":["المقام","س"],"more":["٣","١٠"]},
          },
          R => {
            const a = R.int(2, 9), b = a + R.int(2, 9);
            return {
              t: "pick", q: "كم س؟", recall: true,
              big: `١ ÷ (س + ${R.ar(a)}) = ١ ÷ ${R.ar(b)}`,
              ch: R.opts(b - a, [b + a, b, a]), a: R.ar(b - a),
              why: `المقامين متساويين: س + ${R.ar(a)} = ${R.ar(b)} ← س = ${R.ar(b - a)}`,
              ok: `س + ${R.ar(a)} = ${R.ar(b)}`
            };
          },
          {
            t: "see", kick: "احفظها",
            h: "تكعيب؟ المكعبات الصغيرة *تعرفها* بالشكل",
            rows: ["٢³ = ٨ ، ٣³ = ٢٧ ، ٤³ = ٦٤", "!٥³ = ١٢٥ ، ٦³ = ٢١٦"],
            rule: "شفت *٢١٦* أو *١٢٥* أو *٦٤*؟ هذا *مكعب*",
            num: {"q":"أي عدد مكعبه ٢١٦؟ و ١٢٥؟ و ٦٤؟","eq":"٢١٦ = {٦}³ ، ١٢٥ = {٥}³ ، ٦٤ = {٤}³","lab":false,"more":["٨","٣"]},
          },
          {
            t: "pairs", q: "وصّل كل مكعب بقيمته",
            p: [["٢³", "٨"], ["٣³", "٢٧"], ["٤³", "٦٤"], ["٥³", "١٢٥"], ["٦³", "٢١٦"]]
          },
          {
            t: "pick", q: "كم س؟",
            big: "(س + ١)³ = ٦٤",
            ch: ["٣", "٤", "٢"], a: "٣",
            why: { "٤": "٦٤ = ٤³ ، يعني س + ١ = ٤ ← س = ٣ (مو ٤)", _: "٦٤ = ٤³ ← س + ١ = ٤ ← س = ٣" },
            ok: "٦٤ = ٤³ ← س + ١ = ٤"
          },
          {
            t: "pick", q: "الحيلتين مع بعض. كم س؟",
            big: "١ ÷ (س + ٢)³ = ١ ÷ ١٢٥",
            ch: ["٣", "٥", "١٢٣"], a: "٣",
            why: {
              "٥": "١٢٥ = ٥³ ، يعني س + ٢ = ٥ ← س = ٣ (مو ٥)",
              "١٢٣": "فيه تكعيب: (س + ٢)³ = ١٢٥ = ٥³ ← س + ٢ = ٥ ← س = ٣",
              _: "المقامين متساويين ← (س + ٢)³ = ١٢٥ = ٥³ ← س = ٣"
            },
            ok: "(س + ٢)³ = ٥³ ← س + ٢ = ٥ ← س = ٣"
          },
          { t: "bank", id: "fastest-05" }
        ]
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: "draw",
        title: "ارسم الكلام",
        rules: [7],
        items: [
          {
            t: "pick", free: true,
            q: "سعد أطول من خالد، وخالد أطول من فهد. مين الأقصر؟",
            ch: ["فهد", "خالد", "سعد"], a: "فهد", keep: true,
            why: "سعد ← خالد ← فهد: كل واحد أقصر من اللي قبله، ففهد الأقصر",
            ok: "رتّبتهم في راسك؟ الحين نسويها على ورقة"
          },
          {
            t: "see", kick: "ارسمها",
            h: "«أكبر من… أصغر من»؟ سهم وفرق",
            rows: ["ماجد ٣٠ ، سعد أصغر منه بـ٤ ← سعد ٢٦", "خالد أكبر من سعد بـ٢", "!خالد = ٢٦ + ٢ = ٢٨"],
            rule: "*سهم* بين كل اسمين، واكتب *الفرق* عليه — وامشِ من *الاسم المعروف*",
            num: {"q":"علي ٢٠ سنة، ناصر أصغر منه بـ٣ ، وفهد أكبر من ناصر بـ٥","eq":"علي = {٢٠} ← ناصر = ٢٠ − ٣ = {١٧}\nفهد = ١٧ + ٥ = {٢٢}","lab":["الاسم المعروف","ناصر","فهد"],"more":["٢٣","٢٥"]},
          },
          R => {
            const A = R.int(30, 50), d1 = R.int(3, 12), d2 = R.int(2, 9), B = A - d1, C = B + d2;
            return {
              t: "pick", recall: true,
              q: `عمر ماجد ${R.ar(A)}، وسعد أصغر منه بـ${R.ar(d1)}، وخالد أكبر من سعد بـ${R.ar(d2)}. كم عمر خالد؟`,
              ch: R.opts(C, [A + d1 + d2, A - d1 - d2, A + d2]), a: R.ar(C),
              why: `سعد = ${R.ar(A)} − ${R.ar(d1)} = ${R.ar(B)} ، خالد = ${R.ar(B)} + ${R.ar(d2)} = ${R.ar(C)}`,
              ok: `${R.ar(A)} − ${R.ar(d1)} + ${R.ar(d2)} = ${R.ar(C)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "أحمد أطول من علي، وعلي أطول من سالم ← سالم أطول من أحمد", a: false,
            why: "أحمد ← علي ← سالم: سالم الأقصر، فهو أقصر من أحمد"
          },
          {
            t: "pick", q: "نورة أكبر من هند، وريم أصغر من هند، ولمى أكبر من نورة. مين الأكبر؟",
            ch: ["لمى", "نورة", "هند", "ريم"], a: "لمى",
            why: "رتّبهم: لمى ← نورة ← هند ← ريم",
            ok: "لمى ← نورة ← هند ← ريم"
          },
          R => {
            const M = R.int(8, 15) * 10, d1 = R.pick([10, 20, 30]), d2 = R.pick([10, 20, 40]);
            const S = M - d1, F = S + d2;
            return {
              t: "type", q: `مع فهد ${R.ar(F)} ${F % 100 === 0 ? "ريال" : F % 100 <= 10 ? "ريالات" : "ريالاً"}، وهو أكثر من سعد بـ${R.ar(d2)}. وسعد أقل من ماجد بـ${R.ar(d1)}. كم مع ماجد؟`,
              a: R.ar(M),
              why: `سعد = ${R.ar(F)} − ${R.ar(d2)} = ${R.ar(S)} ، ماجد = ${R.ar(S)} + ${R.ar(d1)} = ${R.ar(M)}`
            };
          },
          R => {
            let up, down, M; do { up = R.int(3, 12); down = R.int(5, 15); M = R.int(30, 50); } while (up === 9 && down === 14 && M === 40);   // fastest-06
            const B = M - down, F = B + up;
            return {
              t: "pick", q: `نايف يزيد عمره عن بدر بـ${years(R, up)}، وبدر ينقص عن سلطان بـ${years(R, down)}. سلطان عمره ${R.ar(M)} — كم عمر نايف؟`,
              ch: R.opts(F, [M + down + up, M - down - up, M + down - up]), a: R.ar(F),
              why: {
                [R.ar(M + down + up)]: `بدر *ينقص* عن سلطان ← اطرح: ${R.ar(M)} − ${R.ar(down)} = ${R.ar(B)} ، ثم + ${R.ar(up)} = ${R.ar(F)}`,
                _: `امشِ من المعروف — سلطان: بدر = ${R.ar(M)} − ${R.ar(down)} = ${R.ar(B)} ، نايف = ${R.ar(B)} + ${R.ar(up)} = ${R.ar(F)}`
              },
              ok: `${R.ar(M)} − ${R.ar(down)} + ${R.ar(up)} = ${R.ar(F)}`
            };
          },
          { t: "bank", id: "fastest-06" }
        ]
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: "plug",
        title: "عوّض بأرقام",
        rules: [8, 11],
        items: [
          {
            t: "pick", free: true,
            q: "ن عدد زوجي. ن + ١ يكون…",
            ch: ["فردي", "زوجي", "ما ندري"], a: "فردي", keep: true,
            why: "خذ ن = ٢ ← ٢ + ١ = ٣ ← فردي. عوّضت برقم؟ هذي الحيلة",
            ok: "عوّضت برقم في راسك؟ هذي الحيلة"
          },
          {
            t: "see", kick: "الحيلة",
            h: "فيه متغيّر؟ *عوّض* برقم يحقق الشرط",
            rows: ["ن زوجي ← خذ ن = ٢", "٣ن = ٦ ← زوجي", "!ن + ٣ = ٥ ← فردي"],
            rule: "اختر *رقماً سهلاً* يحقق الشرط، وجرّبه في *كل خيار*",
            num: {"q":"ن فردي — أيها زوجي: ٢ن + ١ أم ن + ١؟","eq":"خذ ن = {١}\n٢ن + ١ = {٣} فردي ، ن + ١ = {٢} زوجي","lab":["رقم سهل","الخيار الأول","الخيار الثاني"],"more":["٤","٠"]},
          },
          R => {
            const P = R.pick([0, 1]), target = R.pick([0, 1]);
            const E = [["٢ن", () => 0], ["٢ن + ١", () => 1], ["ن + ١", p => 1 - p], ["ن + ٢", p => p], ["٣ن", p => p],
              ["ن²", p => p], ["ن² + ١", p => 1 - p], ["٤ن + ٣", () => 1], ["ن + ٥", p => 1 - p]];
            /* ن² + ١ for an even ن is fastest-09's own answer */
            const good = R.shuffle(E.filter(e => e[1](P) === target && !(P === 0 && e[0] === "ن² + ١"))), bad = R.shuffle(E.filter(e => e[1](P) !== target));
            const n0 = P ? 3 : 2, word = target ? "فردي" : "زوجي";
            return {
              t: "pick", recall: true,
              q: `إذا كان ن عدداً ${P ? "فردياً" : "زوجياً"}، أي واحد *دايماً* ${word}؟`,
              ch: [good[0][0]].concat(bad.slice(0, 3).map(e => e[0])), a: good[0][0],
              why: `عوّض ن = ${R.ar(n0)} في كل خيار — بس «${good[0][0]}» يطلع ${word}`,
              ok: `ن = ${R.ar(n0)} ← «${good[0][0]}» ${word}`
            };
          },
          {
            t: "see", kick: "التربيع",
            h: "المربّع *ما يطلع سالب* أبداً",
            rows: ["(−٣)² = ٩", "(٠)² = ٠", "!أي شيء² ← صفر أو موجب"],
            rule: "*(أي شيء)²* أكبر من أو يساوي *صفر* — دايماً",
            num: {"q":"هل (س − ٢)² ممكن تكون أصغر من صفر؟","eq":"س = ٢ ← (٠)² = {٠}\nس = ٥ ← (٣)² = {٩}\nس = ١ ← (−١)² = {١}","lab":false,"more":["−١","−٩"]},
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "(س − ٥)² ممكن يكون سالب", a: false,
            why: "المربّع صفر أو موجب دايماً — أصغر قيمة له صفر (لما س = ٥)"
          },
          {
            t: "pick", q: "قارن بين القيمتين:",
            cmp: ["(أ − ١)²", "−١"],
            ch: CMP, a: CMP[0], keep: true,
            why: { [CMP[3]]: "مهما كان أ، المربّع صفر أو موجب — وكلها أكبر من −١", _: "(أ − ١)² صفر أو موجب ، وهذا دايماً أكبر من −١" },
            ok: "المربّع أقل شيء صفر، والصفر أكبر من −١"
          },
          { t: "bank", id: "fastest-09" }
        ]
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: "compare",
        title: "قارن بالتعويض",
        rules: [9, 10],
        items: [
          {
            t: "see", kick: "مقارنة فيها متغيّر",
            h: "عوّض *مرتين* بأرقام مختلفة",
            rows: ["قارن: س و س²", "س = ٢ ← ٢ أصغر من ٤", "~س = ١/٢ ← ١/٢ أكبر من ١/٤", "!الجواب تغيّر ← المعطيات غير كافية"],
            rule: "جرّب: *موجب* ، *سالب* ، *صفر* ، *كسر* — إذا تغيّر الجواب فهي *غير كافية*",
            num: {"q":"قارن: ٢س و س","eq":"س = ٣ ← ٦ و ٣ ← {الأولى أكبر}\nس = −٣ ← −٦ و −٣ ← {الثانية أكبر}\nالجواب تغيّر ← {غير كافية}","lab":["موجب","سالب","المعطيات"],"more":["متساويتان"]},
          },
          {
            t: "pick", q: "عوّضت مرتين: مرة الأولى أكبر، ومرة الثانية أكبر. الجواب؟",
            ch: CMP, a: CMP[3], keep: true,
            why: "النتيجة تتغيّر حسب الرقم — فما نقدر نحكم: المعطيات غير كافية",
            ok: "الجواب تغيّر ← ما نقدر نحكم"
          },
          {
            t: "pick", q: "«١ > س > صفر» يعني س بين صفر و ١. تعوّض بـ:",
            ch: ["١/٢", "٢", "−١"], a: "١/٢",
            why: "لازم الرقم يحقق الشرط: بين صفر و ١ — مثل ١/٢",
            ok: "١/٢ بين صفر و ١"
          },
          R => {
            const [given, v1, v2, a, why] = R.pick([
              ["س موجباً", "س", "٢س", 1, "عوّض س = ٣ ← ٣ و ٦ ، وس = ١/٢ ← ١/٢ و ١ — الثانية أكبر دايماً"],
              ["س عدداً صحيحاً", "س", "س²", 3, "س = ٢ ← ٢ و ٤ (الثانية أكبر) ، س = ١ ← ١ و ١ (متساويتان) ← غير كافية"],
              ["س بين صفر و ١", "س", "س²", 0, "س = ١/٢ ← ١/٢ و ١/٤ — الأولى أكبر، ومع أي كسر بين صفر و ١ نفس الشيء"],
              ["س سالباً", "س", "−س", 1, "س = −٢ ← −٢ و ٢ — الثانية أكبر دايماً"],
              ["ن أي عدد", "٢ن", "ن + ن", 2, "ن + ن هي ٢ن نفسها — متساويتان مهما كان ن"]
            ]);
            return {
              t: "pick", q: `إذا كان ${given}، قارن:`, recall: true,
              cmp: [v1, v2],
              ch: CMP, a: CMP[a], keep: true, why, ok: why
            };
          },
          R => {
            const a = R.pick([3, 5, 6]);
            return {
              t: "pick", q: "إذا كان ١ > س > صفر ، قارن:",
              cmp: [R.ar(a), `${R.ar(a)} ÷ س`],
              ch: CMP, a: CMP[1], keep: true,
              why: `س = ١/٢ ← ${R.ar(a)} ÷ ١/٢ = ${R.ar(2 * a)} ، أكبر من ${R.ar(a)} — القسمة على كسر *تكبّر*`,
              ok: `القسمة على كسر تكبّر: ${R.ar(a)} ÷ ١/٢ = ${R.ar(2 * a)}`
            };
          },
          {
            t: "pick", q: "أ ، ب ، جـ أعداد صحيحة متتالية من الأصغر للأكبر. كم جـ − أ؟",
            ch: ["٢", "١", "٣"], a: "٢",
            why: { "١": "بين أ و جـ خطوتين: عوّض ١ ، ٢ ، ٣ ← ٣ − ١ = ٢", "٣": "عددهم ٣ ، بس الفرق خطوتين: ٣ − ١ = ٢", _: "عوّض ١ ، ٢ ، ٣ ← ٣ − ١ = ٢" },
            ok: "عوّض ١ ، ٢ ، ٣ ← ٣ − ١ = ٢"
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "إذا كان س أكبر من ١ ، فإن ١ ÷ س أصغر من ١", a: true,
            ok: "س = ٢ ← ١/٢ ، س = ١٠ ← ١/١٠ — كلها أصغر من ١",
            why: "س = ٢ ← ١/٢ أصغر من ١ — يعني صح"
          },
          { t: "bank", id: "fastest-07" },
          { t: "bank", id: "fastest-08" }
        ]
      }
    ]
  };

  const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const day = i => DAYS[((i % 7) + 7) % 7];
  const sup = n => String(n).replace(/[0-9]/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  const CYC = { 2: [2, 4, 8, 6], 3: [3, 9, 7, 1], 7: [7, 9, 3, 1], 8: [8, 4, 2, 6] };

  window.QLEARN["skills.cycles"] = {
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      {
        id: "days",
        title: "الأيام تدور كل ٧",
        rules: [1, 2],
        items: [
          {
            t: "pick", free: true,
            q: "اليوم السبت. بعد ٧ أيام بالضبط؟",
            ch: ["السبت", "الأحد", "الجمعة"], a: "السبت", keep: true,
            why: "٧ أيام = أسبوع كامل، فنرجع لنفس اليوم — وهذي الحيلة كلها",
            ok: "كل ٧ أيام نرجع لنفس اليوم — وهذي الحيلة كلها"
          },
          {
            t: "see", kick: "الحيلة",
            h: "اقسم على ٧ وخذ *الباقي* بس",
            rows: ["اليوم الأحد ، بعد ٢٣ يوماً؟", "٢٣ = ٧ × ٣ + *٢*", "!الأحد + ٢ ← الثلاثاء"],
            rule: "*الأسابيع الكاملة* ما تغيّر اليوم — عُدّ *الباقي* من اليوم اللي بعده",
            num: {"q":"اليوم الاثنين، وش اليوم بعد ١٧ يوماً؟","eq":"١٧ = ٧ × {٢} + {٣}\nالاثنين + ٣ ← {الخميس}","lab":["الأسابيع الكاملة","الباقي","اليوم"],"more":["الأربعاء","الجمعة"]},
          },
          R => {
            let N; do { N = R.int(15, 99); } while (N % 7 === 0);
            const r = N % 7;
            return {
              t: "pick", q: `${days(R, N)} — كم يبقى بعد الأسابيع الكاملة؟`, recall: true,
              ch: R.opts(r, [r + 1, r - 1 || 6, Math.floor(N / 7)]), a: R.ar(r),
              why: `${R.ar(N)} = ٧ × ${R.ar(Math.floor(N / 7))} + ${R.ar(r)}`,
              ok: `${R.ar(N)} = ٧ × ${R.ar(Math.floor(N / 7))} + ${R.ar(r)}`
            };
          },
          R => {
            const d = R.int(0, 6); let N; do { N = R.int(15, 80); } while (N % 7 === 0);
            const r = N % 7;
            return {
              t: "pick", q: `اليوم ${DAYS[d]}. بعد ${days(R, N)}؟`,
              ch: [day(d + r), day(d + r + 1), day(d + r - 1), day(d)].filter((x, i, a) => a.indexOf(x) === i), a: day(d + r),
              why: `${R.ar(N)} = ٧ × ${R.ar(Math.floor(N / 7))} + ${R.ar(r)} ← ${DAYS[d]} + ${R.ar(r)} = ${day(d + r)}`,
              ok: `الباقي ${R.ar(r)} ← ${day(d + r)}`
            };
          },
          {
            t: "see", kick: "وقبل؟",
            h: "«قبل» تعدّ *للخلف*",
            rows: ["اليوم الخميس ، قبل ١٠ أيام؟", "١٠ = ٧ + *٣*", "!الخميس − ٣ ← الاثنين"],
            rule: "*بعد* ← للأمام ، *قبل* ← للخلف — والباقي هو *عدد الخطوات*",
            num: {"q":"اليوم السبت، وش اليوم قبل ٩ أيام؟","eq":"٩ = ٧ + {٢}\nالسبت − ٢ ← {الخميس}","lab":["عدد الخطوات","قبل ← للخلف"],"more":["الاثنين","٩"]},
          },
          R => {
            let d, N; do { d = R.int(0, 6); N = R.int(15, 80); } while (N % 7 === 0 || (d === 2 && N === 50));   // cycles-02
            const r = N % 7;
            return {
              t: "pick", q: `اليوم ${DAYS[d]}. *قبل* ${days(R, N)} كان؟`,
              ch: [day(d - r), day(d + r), r === 4 ? day(d - r - 1) : day(d - r + 1)], a: day(d - r),
              why: { [day(d + r)]: "هذا «بعد». «قبل» نرجع للخلف", _: `الباقي ${R.ar(r)} ← ارجع ${r === 1 ? "يوماً واحداً" : r === 2 ? "يومين" : R.ar(r) + " أيام"} من ${DAYS[d]}: ${day(d - r)}` },
              ok: `ارجع ${R.ar(r)} ← ${day(d - r)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "اليوم الاثنين ← بعد ٧٠ يوماً يكون الاثنين", a: true,
            ok: "٧٠ = ٧ × ١٠ بالضبط ، الباقي صفر ← نفس اليوم",
            why: "٧٠ = ٧ × ١٠ والباقي صفر ← نفس اليوم — يعني صح"
          },
          { t: "bank", id: "cycles-01" },
          { t: "bank", id: "cycles-02" }
        ]
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: "year",
        title: "السنة والساعة",
        rules: [3, 4],
        items: [
          {
            t: "see", kick: "السنة",
            h: "الميلادية = ٥٢ أسبوعاً + *يوم واحد*",
            rows: ["٣٦٥ = ٧ × ٥٢ + ١", "بدأت الأحد ← آخر يوم فيها الأحد", "!والسنة الجاية تبدأ الاثنين"],
            rule: "*السنة الميلادية العادية* (٣٦٥ يوماً) تنتهي *بنفس يوم بدايتها*",
            num: {"q":"سنة عادية بدأت يوم الأربعاء","eq":"٣٦٥ = ٧ × ٥٢ + {١}\nآخر يوم فيها ← {الأربعاء}\nالسنة الجاية تبدأ ← {الخميس}","lab":["الباقي","بنفس يوم بدايتها","اليوم اللي بعده"],"more":["الثلاثاء","٢"]},
          },
          R => {
            const askEnd = R.pick([true, false]);
            let d = R.int(0, 6);
            while (askEnd && d === 3) d = R.int(0, 6);          // Wednesday's end is cycles-03
            const right = askEnd ? day(d) : day(d + 1);
            return {
              t: "pick", recall: true,
              q: `بدأت سنة ميلادية يوم ${DAYS[d]}. ${askEnd ? "بأي يوم *تنتهي*؟" : "بأي يوم تبدأ السنة *اللي بعدها*؟"}`,
              ch: [day(d), day(d + 1), day(d - 1)], a: right,
              why: askEnd ? `٣٦٥ يوماً: اليوم الأول ${DAYS[d]} ، واليوم الأخير بعده بـ٣٦٤ = ٥٢ أسبوعاً بالضبط ← ${day(d)}`
                : `آخر يوم فيها ${DAYS[d]} ، فالجاية تبدأ باللي بعده: ${day(d + 1)}`,
              ok: askEnd ? "تنتهي بنفس يوم بدايتها" : "اليوم اللي بعد آخر يوم"
            };
          },
          {
            t: "see", kick: "الساعة",
            h: "الساعة تدور كل *٢٤*",
            rows: ["الآن ٥ ، بعد ٥٠ ساعة؟", "٥٠ = ٢٤ × ٢ + *٢*", "!٥ + ٢ = ٧"],
            rule: "*٢٤ و ٤٨ و ٧٢ ساعة* ما تغيّر الساعة — اطرحها وزد *الباقي*",
            num: {"q":"الساعة الآن ٨ ، كم تصير بعد ٢٧ ساعة؟","eq":"٢٧ = {٢٤} + {٣}\n٨ + ٣ = {١١}","lab":["٢٤ ساعة","الباقي","الساعة"],"more":["٤٨","٣٥"]},
          },
          R => {
            let h, r, k; do { h = R.int(1, 8); r = R.int(1, 12 - h); k = R.pick([1, 2, 3]); } while (h === 3 && r === 3 && k === 3);   // cycles-04
            const N = 24 * k + r;
            return {
              t: "pick", q: `الآن الساعة ${R.ar(h)}. بعد ${R.ar(N)} ساعة تصير الساعة؟`,
              ch: R.opts(h + r, [h + r + 1, h + r - 1, h]), a: R.ar(h + r),
              why: `${R.ar(N)} = ${R.ar(24 * k)} + ${R.ar(r)} ← ${R.ar(h)} + ${R.ar(r)} = ${R.ar(h + r)}`,
              ok: `${R.ar(24 * k)} ساعة ما تغيّر شيء ، يبقى ${R.ar(r)}`
            };
          },
          R => {
            const h = R.int(1, 6), r = R.int(1, 12 - h), N = 48 + r;
            return {
              t: "type", q: `الآن الساعة ${R.ar(h)}. بعد ${R.ar(N)} ساعة؟`,
              a: R.ar(h + r),
              why: `${R.ar(N)} = ٤٨ + ${R.ar(r)} ← ${R.ar(h)} + ${R.ar(r)} = ${R.ar(h + r)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "السنة الميلادية العادية = ٥٢ أسبوعاً ويوم", a: true,
            ok: "٧ × ٥٢ = ٣٦٤ ، ويبقى يوم واحد",
            why: "٣٦٥ = ٧ × ٥٢ + ١ — يعني صح"
          },
          { t: "bank", id: "cycles-03" },
          { t: "bank", id: "cycles-04" }
        ]
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: "powers",
        title: "آخر رقم في الأسس",
        rules: [6, 7, 5],
        items: [
          {
            t: "pick", free: true,
            q: "آخر رقم في ٥ × ٥ × ٥ × ٥ ؟",
            ch: ["٥", "٠", "٦"], a: "٥",
            why: "٥ × ٥ = ٢٥ ، وأي عدد ينتهي بـ٥ في ٥ ينتهي بـ٥ — ونفسها ٦",
            ok: "٥ في أي أس تنتهي بـ٥ — ونفسها ٦"
          },
          {
            t: "see", kick: "اكتشف",
            h: "آخر رقم في الأسس *يدور*",
            rows: ["٢¹ = ٢ ، ٢² = ٤ ، ٢³ = ٨ ، ٢⁴ = ١٦", "٢⁵ = ٣٢ ← رجع ٢!", "!الدورة: ٢ ، ٤ ، ٨ ، ٦"],
            rule: "أغلب الأعداد تدور *كل ٤* — أما *٥* فتبقى ٥ ، ونفس الشي مع *٦*",
            num: {"q":"آحاد قوى ٣: ٣¹ ، ٣² ، ٣³ ، ٣⁴ ، ٣⁵","eq":"٣ ، {٩} ، {٧} ، {١}\n٣⁵ ينتهي بـ {٣}","lab":["٣²","٣³","٣⁴","كل ٤ ترجع"],"more":["٢","٦"]},
          },
          {
            t: "pairs", q: "وصّل كل عدد بدورة آخر رقم فيه",
            p: [["قوى ٢", "٢ ، ٤ ، ٨ ، ٦"], ["قوى ٣", "٣ ، ٩ ، ٧ ، ١"], ["قوى ٧", "٧ ، ٩ ، ٣ ، ١"], ["قوى ٨", "٨ ، ٤ ، ٢ ، ٦"], ["قوى ٥", "٥ دايماً"]]
          },
          {
            t: "see", kick: "الأس كبير؟",
            h: "اقسم الأس على ٤ — *الباقي* يقول لك",
            rows: ["٢¹⁰ ← ١٠ ÷ ٤ = ٢ والباقي *٢*", "الثاني في الدورة (٢ ، ٤ ، ٨ ، ٦)", "!٢¹⁰ ينتهي بـ٤"],
            rule: "*الباقي صفر*؟ خذ *آخر واحد* في الدورة",
            num: {"q":"بأي رقم ينتهي ٢¹²؟ الدورة: ٢ ، ٤ ، ٨ ، ٦","eq":"١٢ ÷ ٤ = ٣ والباقي {٠}\nالباقي صفر ← آخر واحد ← {٦}","lab":["الباقي","آخر واحد في الدورة"],"more":["٢","٣"]},
          },
          R => {
            const b = R.pick([2, 3, 7, 8]); let e; do { e = R.int(5, 30); } while (b === 7 && e === 17);
            const c = CYC[b], r = e % 4, u = c[(e - 1) % 4];
            return {
              t: "pick", q: `آخر رقم في ${R.ar(b)}${sup(e)} ؟`, recall: true,
              ch: c.map(R.ar), a: R.ar(u),
              why: `الدورة ${c.map(R.ar).join(" ، ")} ، و ${R.ar(e)} ÷ ٤ الباقي ${R.ar(r)} ← ${r ? `رقم ${R.ar(r)} في الدورة` : "آخر واحد في الدورة"}: ${R.ar(u)}`,
              ok: `الباقي ${R.ar(r)} ← ${R.ar(u)}`
            };
          },
          R => {
            const b = R.pick([2, 3]), e = R.int(31, 50), u = CYC[b][(e - 1) % 4];   // above the item before it (5–30), so never the same question twice
            return {
              t: "type", q: `آخر رقم في ${R.ar(b)}${sup(e)} ؟`,
              a: R.ar(u),
              why: `الدورة ${CYC[b].map(R.ar).join(" ، ")} ، والباقي من ${R.ar(e)} ÷ ٤ = ${R.ar(e % 4)} ← ${R.ar(u)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "٦¹⁰⁰ ينتهي بـ٦", a: true,
            ok: "٦ في نفسه ينتهي بـ٦ دايماً",
            why: "٦ × ٦ = ٣٦ ، وكل ما ضربت في ٦ يبقى آخره ٦ — يعني صح"
          },
          { t: "bank", id: "cycles-05" }
        ]
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: "patterns",
        title: "جمع ولا ضرب؟",
        rules: [8],
        items: [
          {
            t: "pick", free: true,
            q: "وش اللي بعده؟",
            big: "٣ ، ٦ ، ٩ ، ١٢ ، ؟",
            ch: ["١٤", "١٥", "١٨"], a: "١٥",
            why: "تزيد ٣ كل مرة ← ١٢ + ٣ = ١٥",
            ok: "تزيد ٣ كل مرة — هذا أسهل نوع"
          },
          {
            t: "see", kick: "قبل ما تحسب",
            h: "شوف *شكل* النمط: يقرب ولا يقفز؟",
            rows: ["تزيد بشوي ← جمع", "تزيد بقوة ← ضرب", "تنقص بشوي ← طرح ، بقوة ← قسمة"],
            rule: "*شكل النمط* يقول لك وش *العملية*",
            num: {"q":"٣ ، ٦ ، ١٢ ، ٢٤ ، ؟","eq":"تزيد بقوة ← {ضرب} في ٢\nالتالي = ٢٤ × ٢ = {٤٨}","lab":["العملية","التالي"],"more":["جمع","٣٠"]},
          },
          R => {
            const [xs, a] = R.pick([
              [[2, 6, 18, 54], "ضرب"], [[5, 9, 13, 17], "جمع"], [[80, 40, 20, 10], "قسمة"],
              [[50, 46, 42, 38], "طرح"], [[3, 12, 48, 192], "ضرب"], [[7, 10, 14, 19], "جمع"], [[729, 243, 81, 27], "قسمة"]
            ]);
            return {
              t: "pick", q: "وش العملية في هذا النمط؟", recall: true,
              big: xs.map(R.ar).join(" ، "),
              ch: ["جمع", "ضرب", "طرح", "قسمة"], a, keep: true,
              why: { _: a === "ضرب" ? "يقفز بقوة وهو يكبر ← ضرب" : a === "جمع" ? "يكبر بشوي ← جمع" : a === "قسمة" ? "يصغر بقوة ← قسمة" : "يصغر بشوي ← طرح" },
              ok: a === "ضرب" ? "يقفز بقوة ← ضرب" : a === "جمع" ? "يكبر بشوي ← جمع" : a === "قسمة" ? "يصغر بقوة ← قسمة" : "يصغر بشوي ← طرح"
            };
          },
          R => {
            let a, d0; do { a = R.int(2, 9); d0 = R.int(2, 5); } while (a === 5 && d0 === 4);   // cycles-06
            const xs = [a]; for (let i = 0; i < 4; i++) xs.push(xs[i] + d0 + i);
            const next = xs[4] + d0 + 4;
            return {
              t: "pick", q: "وش اللي بعده؟",
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              ch: R.opts(next, [xs[4] + d0 + 3, next + 1, xs[4] + d0]), a: R.ar(next),
              why: `الزيادات: ${[0, 1, 2, 3].map(i => R.ar(d0 + i)).join(" ثم ")} ← الجاية ${R.ar(d0 + 4)} ، و ${R.ar(xs[4])} + ${R.ar(d0 + 4)} = ${R.ar(next)}`,
              ok: `الزيادة تكبر واحد كل مرة ← + ${R.ar(d0 + 4)}`
            };
          },
          R => {
            const a = R.int(2, 5), k = R.pick([2, 3]);
            const xs = [a, a * k, a * k * k, a * k * k * k], next = a * k ** 4;
            return {
              t: "type", q: "وش اللي بعده؟",
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              a: R.ar(next),
              why: `كل حد × ${R.ar(k)} ← ${R.ar(xs[3])} × ${R.ar(k)} = ${R.ar(next)}`
            };
          },
          R => {
            const a = R.pick([1, 2, 4, 5]), xs = [a, 2 * a, 6 * a, 24 * a];   // ٣ is cycles-07
            return {
              t: "pick", q: "وش اللي بعده؟",
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              ch: R.opts(120 * a, [96 * a, 48 * a]), a: R.ar(120 * a),
              why: {
                [R.ar(96 * a)]: "ضربت في ٤ مرة ثانية. المضروب *يكبر*: × ٢ ثم × ٣ ثم × ٤ ← الجاي × ٥",
                [R.ar(48 * a)]: "هذا × ٢ بس. المضروب يكبر كل مرة: × ٢ ، × ٣ ، × ٤ ← الجاي × ٥",
                _: `× ٢ ، × ٣ ، × ٤ ← الجاي × ٥: ${R.ar(24 * a)} × ٥ = ${R.ar(120 * a)}`
              },
              ok: `المضروب يكبر: ${R.ar(24 * a)} × ٥ = ${R.ar(120 * a)}`
            };
          },
          { t: "bank", id: "cycles-06" },
          { t: "bank", id: "cycles-07" }
        ]
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: "mixed",
        title: "نمطين متداخلين",
        rules: [9],
        items: [
          {
            t: "see", kick: "يطلع وينزل؟",
            h: "هما *نمطين* متداخلين",
            rows: ["٥ ، ٢٠ ، ٧ ، ١٨ ، ٩ ، ١٦", "الفردية: ٥ ، ٧ ، ٩ ← تزيد ٢", "!الزوجية: ٢٠ ، ١٨ ، ١٦ ← تنقص ٢"],
            rule: "افصل *المواقع الفردية* عن *الزوجية* — كل واحد نمط لحاله",
            num: {"q":"٢ ، ٣٠ ، ٥ ، ٢٥ ، ٨ ، ٢٠ ، ؟","eq":"الفردية: ٢ ، ٥ ، ٨ ← تزيد {٣}\nالزوجية: ٣٠ ، ٢٥ ، ٢٠ ← تنقص {٥}\nالتالي في الفردية = {١١}","lab":["المواقع الفردية","الزوجية","التالي"],"more":["١٥","٢"]},
          },
          R => {
            const a = R.int(2, 9), d = R.int(2, 4), b = R.int(25, 40), e = R.int(2, 4);
            const xs = [a, b, a + d, b - e, a + 2 * d], next = b - 2 * e;
            return {
              t: "pick", q: "وش اللي بعده؟",
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              ch: R.opts(next, [a + 3 * d, b - e - 1, next + e]), a: R.ar(next),
              why: {
                [R.ar(a + 3 * d)]: `الجاي في موقع *زوجي* — كمّل نمط ${R.ar(b)} ، ${R.ar(b - e)} ← ${R.ar(next)}`,
                _: `الزوجية: ${R.ar(b)} ، ${R.ar(b - e)} ← تنقص ${R.ar(e)} ، فالجاي ${R.ar(next)}`
              },
              ok: `الزوجية تنقص ${R.ar(e)} ← ${R.ar(next)}`
            };
          },
          {
            t: "tf", q: "صح ولا خطأ؟",
            big: "١ ، ١٠ ، ٢ ، ٢٠ ، ٣ ، ٣٠ ، ؟ ← الجاي ٤", a: true,
            ok: "الفردية ١ ، ٢ ، ٣ ← الجاي ٤",
            why: "الجاي في موقع فردي: ١ ، ٢ ، ٣ ← ٤ — يعني صح"
          },
          R => {
            const a = R.int(2, 9), d = R.int(2, 4), b = R.int(25, 40), e = R.int(2, 4);
            const xs = [a, b, a + d, b - e, a + 2 * d, b - 2 * e];
            return {
              t: "type", q: "وش اللي بعده؟", recall: true,
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              a: R.ar(a + 3 * d),
              why: `الفردية: ${[a, a + d, a + 2 * d].map(R.ar).join(" ، ")} ← تزيد ${R.ar(d)} ، فالجاي ${R.ar(a + 3 * d)}`
            };
          },
          { t: "bank", id: "cycles-08" }
        ]
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: "far",
        title: "الحد البعيد والأشكال",
        rules: [10, 11, 12],
        items: [
          {
            t: "see", kick: "نمط مشهور",
            h: "كل حد = مجموع *الاثنين* اللي قبله",
            rows: ["١ ، ١ ، ٢ ، ٣ ، ٥ ، ٨ ، ؟", "!٥ + ٨ = ١٣"],
            rule: "إذا ما زاد بثابت ولا ضرب في ثابت، جرّب: *آخر اثنين مع بعض*",
            num: {"q":"٢ ، ٣ ، ٥ ، ٨ ، ١٣ ، ؟","eq":"{٨} + {١٣} = {٢١}","lab":["آخر اثنين","آخر اثنين","التالي"],"any":2,"more":["٥","١٨"]},
          },
          R => {
            const a = R.int(1, 5), b = R.int(a + 1, 8);
            const xs = [a, b]; for (let i = 0; i < 4; i++) xs.push(xs[i] + xs[i + 1]);
            const next = xs[4] + xs[5];
            return {
              t: "pick", q: "وش اللي بعده؟", recall: true,
              big: xs.map(R.ar).join(" ، ") + " ، ؟",
              ch: R.opts(next, [xs[5] + (xs[5] - xs[4]), next + 1, xs[5] * 2]), a: R.ar(next),
              why: `${R.ar(xs[4])} + ${R.ar(xs[5])} = ${R.ar(next)}`,
              ok: `${R.ar(xs[4])} + ${R.ar(xs[5])} = ${R.ar(next)}`
            };
          },
          {
            t: "see", kick: "الحد رقم ٢٠؟",
            h: "لا تكتبهم كلهم — *قفزات* من الأول",
            rows: ["٣ ، ٧ ، ١١ ، … ← تزيد ٤", "الحد ٢٠ = ٣ + ١٩ قفزة × ٤", "!٣ + ٧٦ = ٧٩"],
            rule: "*الحد* = *الأول* + (*رقمه* − ١) × *الزيادة*",
            num: {"q":"٥ ، ٨ ، ١١ ، … — ما الحد العاشر؟","eq":"{٥} + ({١٠} − ١) × {٣} = {٣٢}","more":["٣٥","٩"]},
          },
          R => {
            const a = R.int(2, 9), d = R.int(2, 6), n = R.pick([10, 12, 20, 25, 30]);
            return {
              t: "fill", q: `${R.ar(a)} ، ${R.ar(a + d)} ، ${R.ar(a + 2 * d)} ، … — الحد رقم ${R.ar(n)}:`,
              eq: `${R.ar(a)} + _ × ${R.ar(d)} = _`,
              tiles: [R.ar(n - 1), R.ar(n), R.ar(a + (n - 1) * d), R.ar(a + n * d)], a: [R.ar(n - 1), R.ar(a + (n - 1) * d)],
              why: `من الحد الأول للحد ${R.ar(n)} فيه ${R.ar(n - 1)} ${n - 1 <= 10 ? "قفزات" : "قفزة"} ← ${R.ar(a)} + ${R.ar((n - 1) * d)} = ${R.ar(a + (n - 1) * d)}`
            };
          },
          R => {
            const a = R.int(2, 9), d = R.int(2, 6), n = R.pick([10, 12, 20, 25, 30]), v = a + (n - 1) * d;
            return {
              t: "pick", q: `الحد رقم ${R.ar(n)} في: ${R.ar(a)} ، ${R.ar(a + d)} ، ${R.ar(a + 2 * d)} ، …`,
              ch: R.opts(v, [a + n * d, n * d, v - d]), a: R.ar(v),
              why: { [R.ar(a + n * d)]: `اضرب في (رقمه − ١) مو رقمه: ${R.ar(a)} + ${R.ar(n - 1)} × ${R.ar(d)}`, _: `${R.ar(a)} + ${R.ar(n - 1)} × ${R.ar(d)} = ${R.ar(v)}` },
              ok: `${R.ar(a)} + ${R.ar(n - 1)} × ${R.ar(d)} = ${R.ar(v)}`
            };
          },
          {
            t: "see", kick: "أشكال فيها أرقام",
            h: "اكتشف القاعدة من المثلث *الأول*، وتأكد بالثاني",
            rows: ["مثلث قاعدته ٣ و ٨ ← رأسه ١٢", "٣ × ٨ = ٢٤ ، ÷ ٢ = ١٢ ✓", "!ومثلث قاعدته ٥ و ٤ ← رأسه ٥ × ٤ ÷ ٢ = ١٠ ✓"],
            rule: "جرّب *ضرب، جمع، قسمة على ٢* … اللي يصح في *المثلثين* هو القاعدة",
            num: {"q":"شكل: ٤ و ٥ ← ٩ ، وشكل: ٦ و ٧ ← ؟","eq":"٤ + ٥ = {٩} ← القاعدة {جمع}\n٦ + ٧ = {١٣}","lab":["الشكل الأول","القاعدة","الشكل الثاني"],"more":["ضرب","٤٢"]},
          },
          {
            t: "pick", q: "مثلث: ٢ و ٩ ← الرأس ٩ ، ومثلث: ٦ و ٥ ← الرأس ١٥. والثالث ٨ و ٧ ← ؟",
            ch: ["٢٨", "١٥", "٥٦"], a: "٢٨",
            why: { "٥٦": "نسيت ÷ ٢: ٢ × ٩ ÷ ٢ = ٩ ✓ ، فـ٨ × ٧ ÷ ٢ = ٢٨", _: "القاعدة: الضرب ÷ ٢ ← ٨ × ٧ ÷ ٢ = ٢٨" },
            ok: "الضرب ÷ ٢ ← ٥٦ ÷ ٢ = ٢٨"
          },
          { t: "bank", id: "cycles-09" },
          { t: "bank", id: "cycles-10" }
        ]
      }
    ]
  };
})();
