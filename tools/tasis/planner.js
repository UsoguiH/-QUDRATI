/* «مخطط التأسيس» on qudrat/tasis.html (2026-12-25, notes/seo.md). It scores the page's self-check,
   makes a study table for the days the student has (from their exam date or a choice of 14 to 60
   days), keeps the table and their ticks on the device, writes it as a calendar file whose events
   open each day's lesson, prints it, and draws a picture of their result for them to share from
   their own phone. Inlined by tools/build_lesson_pages.js (tasisPage), which puts the page's data
   where DATA stands; the page works without it (the self-check's answers, the fixed 30-day table).
   No network, no dependency. Every number it writes goes through ar(). */
(function () {
  "use strict";
  var D = /*DATA*/null;
  if (!D || !document.getElementById("pl")) return;
  var KEY = "qudrati.tasis.v1", DAY = 864e5, MIN_DAYS = 7, MAX_DAYS = 60;
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var $ = function (id) { return document.getElementById(id); };
  var ar = function (s) { return String(s).replace(/[0-9]/g, function (d) { return AR[d]; }); };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var count = function (n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n <= 10 ? ar(n) + " " + few : ar(n) + " " + many; };
  var nDays = function (n) { return count(n, "يوم واحد", "يومان", "أيام", "يوماً"); };
  var nRules = function (n) { return count(n, "قانون واحد", "قانونان", "قوانين", "قانوناً"); };
  var nQs = function (n) { return count(n, "سؤال واحد", "سؤالان", "أسئلة", "سؤالاً"); };
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY)); return o && o.v === 1 ? o : null; } catch (e) { return null; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private mode: the table still shows */ } }
  var midnight = function (d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  var two = function (n) { return (n < 10 ? "0" : "") + n; };
  var ymd = function (d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  var parseYmd = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  var addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var between = function (a, b) { return Math.round((midnight(b) - midnight(a)) / DAY); };
  var fmtG = null, fmtH = null, fmtS = null;
  try { fmtG = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { weekday: "long", day: "numeric", month: "long" }); } catch (e) { }
  try { fmtS = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long" }); } catch (e) { }
  var fmtW = null;
  try { fmtW = new Intl.DateTimeFormat("ar-SA", { weekday: "long" }); } catch (e) { }
  try { fmtH = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-arab", { day: "numeric", month: "long" }); } catch (e) { }
  var gDate = function (d) { return ar(fmtG ? fmtG.format(d) : ymd(d)); };
  var sDate = function (d) { return ar(fmtS ? fmtS.format(d) : ymd(d)); };
  var hDate = function (d) { return fmtH ? ar(fmtH.format(d)) : ""; };
  var cellDate = function (d) { return (fmtW ? "<b>" + fmtW.format(d) + "</b>" : "") + '<span class="nw">' + sDate(d) + "</span>" + (hDate(d) ? "<small>" + hDate(d) + "</small>" : ""); };

  /* ---- the self-check: which answers are right, which stages they clear */
  var qsBox = $("checkQs"), scoreBox = $("score"), scoreOut = $("scoreOut");
  function readAnswers() {
    var cards = qsBox.querySelectorAll(".qcard"), out = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i].querySelector("input:checked"), li = c && c.closest("li");
      out.push(!c ? -1 : li && li.classList.contains("c") ? 1 : 0);
    }
    return out;
  }
  function verdict(res) {
    var v = { n: res.length, right: 0, blank: 0, res: res, ok: D.stages.map(function () { return true; }), wrongL: [] };
    res.forEach(function (r, i) {
      var q = D.checks[i];
      if (r === 1) { v.right++; return; }
      if (r < 0) v.blank++;
      v.ok[q.s] = false;
      if (!v.wrongL.some(function (l) { return l.href === q.href; })) v.wrongL.push(q);
    });
    v.wrong = v.n - v.right;
    v.start = v.ok.indexOf(false);
    return v;
  }
  function verdictLine(v) {
    if (v.wrong === 0) return "أساسك قوي: جدولك يمرّ على المراحل الخمس مراجعةً سريعة، ويعطي وقتك لأسئلة المقارنة والاختبار التجريبي.";
    if (v.wrong >= 3) return "ابدأ من المرحلة ١: " + D.stages[0].t + "، وامشِ على المراحل بالترتيب. هكذا يبني التأسيس نفسه.";
    return "ابدأ بدرس " + v.wrongL.map(function (l) { return "«" + l.t + "»"; }).join(" ثم ") + "، ثم اتبع الجدول من المرحلة " + ar(v.start + 1) + ": " + D.stages[v.start].t + ".";
  }
  function dotsHtml(res) { return '<span class="tl-dots" aria-hidden="true">' + res.map(function (r) { return "<i" + (r === 1 ? "" : r === 0 ? ' class="x"' : ' class="o"') + "></i>"; }).join("") + "</span>"; }
  function showScore(v) {
    scoreOut.innerHTML = '<p class="tl-big">أجبت صح ' + ar(v.right) + " من " + ar(v.n) + "</p>" + dotsHtml(v.res) +
      (v.blank ? '<p class="note">تركت ' + nQs(v.blank) + " بلا جواب، و" + (v.blank === 1 ? "حسبناه" : v.blank === 2 ? "حسبناهما" : "حسبناها") + " خطأ.</p>" : "") +
      "<p>" + esc(verdictLine(v)) + "</p>" +
      '<div class="tl-acts"><button type="button" class="tl-btn" id="scorePlan">اصنع جدولي على نتيجتي</button><button type="button" class="tl-btn alt" id="scoreShare">شارك نتيجتك</button></div>';
    $("scorePlan").onclick = function () { var s = load() || {}; s.v = 1; s.score = pack(v); save(s); openForm(true); $("planner").scrollIntoView({ behavior: "smooth", block: "start" }); };
    $("scoreShare").onclick = function () { shareCard(v, load()); };
  }
  var pack = function (v) { return { n: v.n, right: v.right, wrong: v.wrong, blank: v.blank, res: v.res, ok: v.ok, start: v.start, wrongL: v.wrongL }; };

  /* ---- the table: the page's 30 days, made to fit the days the student has */
  var rules = function (d) { return (d.L || []).reduce(function (n, l) { return n + l.r; }, 0); };
  var isStudy = function (d) { return d.k === "study"; };
  function baseDays(v) {
    var quick = v && v.wrong <= 2 ? v.ok : null, out = [], q = {};
    D.plan.forEach(function (d) {
      d = copy(d);
      if (d.L && v) d.L.forEach(function (l) { if (v.wrongL.some(function (w) { return w.href === l.href; })) l.w = 1; });
      if (isStudy(d) && quick && quick[d.s]) {
        if (q[d.s]) { q[d.s].L = q[d.s].L.concat(d.L); return; }
        q[d.s] = { k: "quick", s: d.s, L: d.L };
        out.push(q[d.s]);
        return;
      }
      out.push(d);
    });
    /* a review day with no study day before it since the last review has nothing to review */
    return out.filter(function (d, i) {
      if (d.k !== "review") return true;
      for (var j = i - 1; j >= 0 && out[j].k !== "review"; j--) if (isStudy(out[j])) return true;
      return false;
    });
  }
  function merge(a, b) {
    if (a.L && b.L && a.k === b.k) { a.L = a.L.concat(b.L); delete a.part; return a; }
    return { k: "mix", html: cell(a) + "، ثم " + cell(b), url: firstUrl(a) || firstUrl(b), sum: plainSum(a) + "، ثم " + plainSum(b), lab: stageCell(a) };
  }
  function fit(days, n) {
    days = copy(days);
    while (days.length > n) {
      var best = -1, i;
      for (i = 0; i + 1 < days.length; i++) if (isStudy(days[i]) && isStudy(days[i + 1]) && (best < 0 || rules(days[i]) + rules(days[i + 1]) < rules(days[best]) + rules(days[best + 1]))) best = i;
      if (best >= 0) { days.splice(best, 2, merge(days[best], days[best + 1])); continue; }
      for (i = days.length - 1; i >= 0 && days[i].k !== "review"; i--);
      if (i >= 0) { days.splice(i, 1); continue; }
      for (i = 0; i + 1 < days.length && !(days[i].k === "quick" && days[i + 1].k === "quick"); i++);
      if (i + 1 < days.length) { days.splice(i, 2, merge(days[i], days[i + 1])); continue; }
      for (i = 0; i < days.length && days[i].k !== "tables2"; i++);
      if (i > 0 && i < days.length) { days.splice(i - 1, 2, merge(days[i - 1], days[i])); continue; }
      for (i = 0; i < days.length && days[i].k !== "cmp"; i++);
      if (i > 0 && i < days.length) { days.splice(i - 1, 2, merge(days[i - 1], days[i])); continue; }
      days.splice(0, 2, merge(days[0], days[1]));
    }
    /* more days than the plan: the heaviest study days take two (rules and examples, then the
       questions); then a stage passed in the self-check gets its lessons back a few to a day;
       then a review goes in the middle of the longest stretch without one */
    while (days.length < n) {
      var bi = -1, br = 5;
      days.forEach(function (d, j) { if (isStudy(d) && !d.part && rules(d) > br) { br = rules(d); bi = j; } });
      if (bi < 0) break;
      var b = copy(days[bi]); days[bi].part = 1; b.part = 2; days.splice(bi + 1, 0, b);
    }
    while (days.length < n) {
      var qi = -1;
      days.forEach(function (d, j) { if (d.k === "quick" && d.L.length > 1 && (qi < 0 || d.L.length > days[qi].L.length)) qi = j; });
      if (qi < 0) break;
      var h = Math.ceil(days[qi].L.length / 2), rest = { k: "quick", s: days[qi].s, L: days[qi].L.slice(h) };
      days[qi].L = days[qi].L.slice(0, h); days.splice(qi + 1, 0, rest);
    }
    while (days.length < n) {
      var run = 0, at = -1, longest = 0, from = 0;
      for (var j = 0; j <= days.length; j++) {
        if (j === days.length || days[j].k === "review" || days[j].k === "all" || days[j].k === "mock") {
          if (run > longest) { longest = run; at = from + Math.floor(run / 2); }
          run = 0; from = j + 1;
        } else run++;
      }
      if (at < 0) at = days.length - 1;
      days.splice(at, 0, { k: "review", html: D.reviewHtml, s: -1 });
    }
    return days;
  }
  function shortDays(n) {
    var pick = [D.plan.filter(function (d) { return d.k === "all"; })[0], D.plan.filter(function (d) { return d.k === "cmp"; })[0], { k: "review", html: D.reviewHtml }, D.plan.filter(function (d) { return d.k === "mock"; })[0]];
    if (n < 4) pick.splice(2, 1);
    while (pick.length > n) pick.splice(pick.length - 2, 2, merge(pick[pick.length - 2], pick[pick.length - 1]));
    return copy(pick);
  }

  /* ---- what a day says, in the table, the calendar and the print */
  var lessonsHtml = function (L) { return L.map(function (l) { return '<a href="' + l.href + '">' + esc(l.t) + "</a> (" + nRules(l.r) + ")" + (l.w ? ' <span class="tl-w">أخطأت سؤاله</span>' : ""); }).join("، ثم "); };
  function cell(d) {
    if (isStudy(d)) return (d.part === 1 ? "القوانين وأمثلتها: " : d.part === 2 ? "الأسئلة ومراجعة أخطائك: " : "") + lessonsHtml(d.L);
    if (d.k === "quick") return "مراجعة سريعة: " + lessonsHtml(d.L);
    return d.html;
  }
  function firstUrl(d) {
    if (d.url) return d.url;
    if (d.L && d.L.length) return D.site + d.L[0].href;
    var m = /href="([^"]+)"/.exec(d.html || "");
    return m ? (m[1].charAt(0) === "/" ? D.site + m[1] : m[1]) : D.url;
  }
  function plainSum(d) {
    if (d.sum) return d.sum;
    if (d.L) return (d.k === "quick" ? "مراجعة المرحلة " + ar(d.s + 1) + ": " : d.part === 1 ? "قوانين " : d.part === 2 ? "أسئلة " : "") + d.L.map(function (l) { return l.t; }).join("، ");
    return ({ tables1: "جدول الضرب والمربعات", tables2: "الأسس والجذور والكسور المشهورة", review: "مراجعة أخطائك", all: "مراجعة شاملة لأهم القوانين", cmp: "أسئلة المقارنة", mock: "اختبار تجريبي بمؤقّت" })[d.k] || "مذاكرة";
  }
  var stageCell = function (d) { return d.k === "mix" ? d.lab : isStudy(d) || d.k === "quick" ? ar(d.s + 1) : /^tables/.test(d.k) ? "الجداول" : d.k === "cmp" || d.k === "mock" ? "الاختبار" : "مراجعة"; };

  /* ---- the form */
  var form = $("pl"), out = $("plOut"), examIn = $("plExam"), hourIn = $("plHour");
  var today = midnight(new Date());
  examIn.min = ymd(addDays(today, 1));
  function openForm(on) { form.hidden = !on; if (on) examIn.focus({ preventScroll: true }); }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var s = load() || { v: 1 }, exam = parseYmd(examIn.value), n, start = today, note = "";
    if (examIn.value && !exam) { out.innerHTML = '<p class="tl-err">اختر تاريخ الاختبار من التقويم.</p>'; return; }
    if (exam) {
      var left = between(today, exam);
      if (left < 1) { out.innerHTML = '<p class="tl-err">اختر تاريخاً بعد اليوم.</p>'; return; }
      n = Math.min(left, MAX_DAYS);
      if (left > MAX_DAYS) { start = addDays(exam, -MAX_DAYS); note = "اختبارك بعد " + nDays(left) + "، فيبدأ جدولك يوم " + gDate(start) + "، قبله بشهرين. وإلى ذلك اليوم احفظ جداول التأسيس."; }
    } else {
      var r = form.querySelector('input[name="plDays"]:checked');
      n = r ? +r.value : 30;
    }
    var v = s.score || null, days = n < MIN_DAYS ? shortDays(n) : fit(baseDays(v), n);
    if (n < MIN_DAYS) note = "باقي أقل من أسبوع: ركّز على أهم القوانين وأسئلة المقارنة واختبار تجريبي، واترك الدروس الجديدة.";
    s.v = 1; s.made = ymd(today); s.start = ymd(start); s.exam = exam ? ymd(exam) : null; s.hour = +hourIn.value || 19; s.days = days; s.done = []; s.note = note;
    save(s);
    openForm(false);
    render(s, true);
  });

  /* ---- the student's table */
  function render(s, fresh) {
    var start = parseYmd(s.start), n = s.days.length, done = s.done || [], now = between(start, today), exam = parseYmd(s.exam);
    var end = addDays(start, n - 1), left = exam ? between(today, exam) : null;
    var head = "<p class=\"tl-sum\">جدولك " + nDays(n) + "، من " + gDate(start) + " إلى " + gDate(end) + ".";
    if (left !== null && left >= 0) head += " <b>" + (left === 0 ? "اختبارك اليوم، بالتوفيق." : "باقي " + nDays(left) + " على اختبارك.") + "</b>";
    head += "</p>" + (s.note ? '<p class="note">' + esc(s.note) + "</p>" : "");
    var pct = Math.round(100 * done.length / n);
    head += '<div class="tl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + done.length + '" aria-label="ما خلّصته من جدولك"><i style="width:' + pct + '%"></i></div><p class="tl-prog" id="plProg">خلّصت ' + ar(done.length) + " من " + nDays(n) + "</p>";
    if (now >= 0 && now < n) head += '<div class="tl-today"><b>اليوم ' + ar(now + 1) + " من " + ar(n) + ":</b> " + cell(s.days[now]) + "</div>";
    else if (now >= n) head += '<div class="tl-today"><b>خلّصت أيام جدولك.</b> أعد <a href="/qudrat-mock-test.html">اختباراً تجريبياً</a> وراجع كل سؤال أخطأت فيه، أو اصنع جدولاً جديداً.</div>';
    else if (now < 0) head += '<div class="tl-today"><b>يبدأ جدولك بعد ' + nDays(-now) + ".</b> إلى ذلك اليوم احفظ <a href=\"/qudrat/tables.html\">جداول التأسيس</a>.</div>";
    var acts = '<div class="tl-acts"><button type="button" class="tl-btn" id="plIcs">أضف الجدول إلى تقويم جوالك</button><button type="button" class="tl-btn alt" id="plPrint">اطبع جدولك</button>' +
      (s.score ? '<button type="button" class="tl-btn alt" id="plShare">شارك نتيجتك</button>' : "") + '<button type="button" class="tl-btn alt" id="plEdit">عدّل الجدول</button></div>' +
      '<p class="note">التقويم يذكّرك كل يوم الساعة ' + hourName(s.hour) + "، وفي كل تذكير رابط درس ذلك اليوم.</p>";
    var rows = s.days.map(function (d, i) {
      var day = addDays(start, i), ok = done.indexOf(i) >= 0;
      return "<tr" + (i === now ? ' class="now"' : ok ? ' class="ok"' : "") + '><th scope="row">' + ar(i + 1) + '</th><td class="d">' + cellDate(day) + "</td><td>" + cell(d) +
        '</td><td class="c"><input type="checkbox" data-i="' + i + '"' + (ok ? " checked" : "") + ' aria-label="خلّصت اليوم ' + ar(i + 1) + '"></td></tr>';
    }).join("");
    out.innerHTML = head + acts + '<div class="tw"><table><caption>جدول مذاكرتك لتأسيس القدرات</caption><thead><tr><th scope="col">اليوم</th><th scope="col">التاريخ</th><th scope="col">ماذا تذاكر</th><th scope="col">تم</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
    $("plIcs").onclick = function () { ics(s); };
    $("plPrint").onclick = function () { printTable(s); };
    $("plEdit").onclick = function () { openForm(true); form.scrollIntoView({ behavior: "smooth", block: "start" }); };
    if ($("plShare")) $("plShare").onclick = function () { shareCard(s.score, s); };
    out.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
      c.addEventListener("change", function () {
        var i = +c.dataset.i, d = s.done || (s.done = []), at = d.indexOf(i);
        if (c.checked && at < 0) d.push(i); else if (!c.checked && at >= 0) d.splice(at, 1);
        save(s);
        c.closest("tr").classList.toggle("ok", c.checked && i !== now);
        var bar = out.querySelector(".tl-bar"); bar.setAttribute("aria-valuenow", d.length); bar.firstChild.style.width = Math.round(100 * d.length / n) + "%";
        $("plProg").textContent = "خلّصت " + ar(d.length) + " من " + nDays(n);
      });
    });
    if (fresh) out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  var hourName = function (h) { return ({ 16: "٤ العصر", 19: "٧ المساء", 21: "٩ الليل" })[h] || ar(h); };

  /* ---- the calendar file: one event a day at the hour chosen, each opening that day's lesson */
  function ics(s) {
    var enc = new TextEncoder(), start = parseYmd(s.start), stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    var e = function (t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); };
    var fold = function (line) {
      var outL = "", n = 0;
      for (var ch of line) { var b = enc.encode(ch).length; if (n + b > 74) { outL += "\r\n "; n = 1; } outL += ch; n += b; }
      return outL;
    };
    var stampOf = function (d, h) { return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + "T" + two(h) + "0000"; };
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//learnqudrati.com//tasis//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + e("تأسيس القدرات — قدراتي")];
    s.days.forEach(function (d, i) {
      var day = addDays(start, i), url = firstUrl(d), sum = "تأسيس القدرات — اليوم " + ar(i + 1) + ": " + plainSum(d);
      L.push("BEGIN:VEVENT", "UID:tasis-" + s.start + "-" + (i + 1) + "@learnqudrati.com", "DTSTAMP:" + stamp,
        "DTSTART:" + stampOf(day, s.hour), "DTEND:" + stampOf(day, s.hour + 1), "SUMMARY:" + e(sum),
        "DESCRIPTION:" + e(plainSum(d) + "\n" + url + "\nجدولك كاملاً: " + D.url + "#planner"), "URL:" + url,
        "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", "DESCRIPTION:" + e(sum), "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    download(new Blob([L.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }), "tasis-qudrati.ics");
  }
  function download(blob, name) {
    var a = document.createElement("a"), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }

  /* ---- the print: the table alone, on a page of its own */
  function printTable(s) {
    var start = parseYmd(s.start);
    var rows = s.days.map(function (d, i) { var day = addDays(start, i); return "<tr><th>" + ar(i + 1) + "</th><td>" + gDate(day) + (hDate(day) ? "<small>" + hDate(day) + "</small>" : "") + "</td><td>" + cell(d).replace(/<span class="tl-w">/g, "<span>— ") + "</td><td></td></tr>"; }).join("");
    var f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;width:0;height:0;border:0;inset-inline-start:-9999px";
    document.body.appendChild(f);
    var doc = f.contentDocument;
    doc.open();
    doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>جدول مذاكرة تأسيس القدرات — قدراتي</title><style>@font-face{font-family:Q;src:url(' + D.font + ') format("woff2")}body{font:13px/1.55 Q,Tahoma,sans-serif;color:#222;margin:10mm}h1{font-size:19px;margin:0 0 6px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:start;vertical-align:top}td:last-child{width:9mm}small{display:block;color:#666}a{color:inherit;text-decoration:none}p{margin:6px 0 0;color:#555}</style></head><body><h1>جدول مذاكرة تأسيس القدرات كمي</h1><table><thead><tr><th>اليوم</th><th>التاريخ</th><th>ماذا تذاكر</th><th>تم</th></tr></thead><tbody>' + rows + "</tbody></table><p>قدراتي — learnqudrati.com/qudrat/tasis.html</p></body></html>");
    doc.close();
    var go = function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); };
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { setTimeout(go, 60); }); else setTimeout(go, 300);
  }

  /* ---- the picture of their result, shared from their phone or saved */
  var shareFace = null;
  function shareCard(v, s) {
    if (!v) return;
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"), F = '"QShare", "Baloo Bhaijaan 2 Web", Tahoma, sans-serif';
    var wrap = function (text, y, size, color, maxW, lh) {
      x.font = "800 " + size + "px " + F; x.fillStyle = color;
      var words = text.split(" "), line = "", lines = [];
      words.forEach(function (w) { var t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
      if (line) lines.push(line);
      lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); });
      return y + lines.length * lh;
    };
    var draw = function () {
      x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "alphabetic";
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#58CC02"; x.beginPath(); if (x.roundRect) x.roundRect(60, 60, W - 120, 470, 56); else x.rect(60, 60, W - 120, 470); x.fill();
      x.fillStyle = "#fff"; x.font = "800 56px " + F; x.fillText("نتيجتي في اختبار تأسيس القدرات", W / 2, 170);
      x.font = "800 190px " + F; x.fillText(ar(v.right) + " من " + ar(v.n), W / 2, 372);
      var dx = 56, x0 = W / 2 + (v.res.length - 1) * dx / 2;
      v.res.forEach(function (r, i) { x.beginPath(); x.arc(x0 - i * dx, 478, 18, 0, 2 * Math.PI); x.fillStyle = r === 1 ? "#fff" : "rgba(255,255,255,.35)"; x.fill(); });
      var y = wrap(verdictLine(v), 650, 50, "#4B4B4B", W - 200, 78);
      if (s && s.days) y = wrap("وجدولي: " + nDays(s.days.length) + (s.exam ? " حتى الاختبار" : ""), y + 30, 44, "#6B6B6B", W - 200, 66);
      x.fillStyle = "#58A700"; x.font = "800 92px " + F; x.fillText("قدراتي", W / 2, H - 290);
      x.fillStyle = "#4B4B4B"; x.font = "800 46px " + F; x.fillText("اختبر تأسيسك مجاناً", W / 2, H - 170);
      x.direction = "ltr"; x.fillStyle = "#0B6E9C"; x.font = "800 40px " + F; x.fillText("learnqudrati.com/qudrat/tasis.html", W / 2, H - 100);
      c.toBlob(function (b) {
        if (!b) return;
        var text = "نتيجتي في اختبار تأسيس القدرات: " + ar(v.right) + " من " + ar(v.n) + ". جرّبه مجاناً: " + D.url, file = null;
        try { file = new File([b], "tasis-qudrati.png", { type: "image/png" }); } catch (e) { }
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: text }).catch(function () { });
        else download(b, "tasis-qudrati.png");
      }, "image/png");
    };
    /* a face of its own: the page's is font-display: optional, which a late visit may never use */
    if (!shareFace && window.FontFace && document.fonts) { shareFace = new FontFace("QShare", "url(" + D.font + ")", { weight: "500 800" }); document.fonts.add(shareFace); }
    if (shareFace) shareFace.load().then(draw, draw); else draw();
  }

  /* ---- start: the tools show, and a table made before comes back with today on it */
  scoreBox.hidden = false; form.hidden = false;
  $("scoreBtn").onclick = function () { var v = verdict(readAnswers()); var s = load() || { v: 1 }; s.score = pack(v); save(s); showScore(v); };
  var saved = load();
  if (saved && saved.days && saved.start) { form.hidden = true; render(saved, false); }
})();
