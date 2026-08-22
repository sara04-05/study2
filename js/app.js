(function () {
  "use strict";

  var M = SN.math;
  var S = SN.store;
  var C = SN.content;
  var T = SN.tutor;
  var view = document.getElementById("view");
  var sidebar = document.getElementById("sidebar");
  var overlay = document.getElementById("overlay");
  var scrim = document.getElementById("scrim");
  var hamburger = document.querySelector(".hamburger");
  var ui = { exam: null, quiz: null, practice: null, teach: null, flashFront: true };

  function setMenu(open) {
    sidebar.classList.toggle("open", !!open);
    document.body.classList.toggle("menu-open", !!open);
    if (hamburger) hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    if (scrim) scrim.hidden = !open;
  }
  function wrapTables(root) {
    if (!root) return;
    root.querySelectorAll("table").forEach(function (tbl) {
      if (tbl.closest(".table-scroll") || tbl.closest(".col-arith")) return;
      var wrap = document.createElement("div");
      wrap.className = "table-scroll";
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function why(key, label) {
    var t = C.WHY[key] || label || "";
    if (!t) return "";
    return (
      '<button type="button" class="why" data-act="why" data-why="' +
      esc(t) +
      '">Pse?</button><div class="why-box" hidden></div>'
    );
  }
  function pctBar(p) {
    p = Math.max(0, Math.min(100, p));
    return '<div class="progress" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + p + '%"></span></div>';
  }
  function chip(base) {
    var n = { 2: "bin", 8: "oct", 10: "dec", 16: "hex" }[base];
    return '<span class="chip ' + n + '">' + esc(M.nameBase(base)) + " (" + base + ")</span>";
  }
  function hash() {
    return (location.hash || "#/").replace(/^#/, "") || "/";
  }
  function go(h) {
    location.hash = h.charAt(0) === "#" ? h : "#" + h;
  }
  function parseRoute() {
    var h = hash();
    var parts = h.replace(/^\//, "").split("/").filter(Boolean);
    return { path: h, parts: parts };
  }

  function drawSidebar() {
    var r = parseRoute();
    var st = S.get();
    var nav = C.NAV.map(function (n) {
      var active = ("#/" + (r.parts[0] || "")).replace(/#$/, "#/") === n.href || (n.href === "#/" && !r.parts[0]);
      if (n.href === "#/" && (r.path === "/" || r.path === "")) active = true;
      return '<a href="' + n.href + '"' + (active ? ' class="active"' : "") + ">" + esc(n.label) + "</a>";
    }).join("");
    sidebar.innerHTML =
      '<a class="brand" href="#/"><div class="logo" aria-hidden="true">01</div><div><strong>Sistemet Numerike</strong><span>Tutor universiteti</span></div></a>' +
      '<nav class="nav" aria-label="Kryesore">' +
      nav +
      "</nav>" +
      '<div class="side-tools">' +
      '<button type="button" class="btn" data-act="theme">' +
      (st.theme === "light" ? "Errët" : "Dritë") +
      "</button>" +
      '<a class="btn" href="#/flash">Karta</a>' +
      '<a class="btn" href="#/quiz">Kuiz</a>' +
      '<a class="btn" href="#/converter">Konvertues</a>' +
      '<a class="btn" href="#/teach">Mësojma</a>' +
      "</div>" +
      '<p class="muted" style="margin-top:1rem">XP ' +
      st.xp +
      " · Seri " +
      st.streak +
      "</p>";
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", S.get().theme || "dark");
  }

  function onboardHTML() {
    var opts = C.ONBOARD.map(function (o) {
      return (
        '<button type="button" class="btn choice" data-act="onboard" data-id="' +
        o.id +
        '" data-lesson="' +
        (o.lesson || "") +
        '" data-route="' +
        (o.route || "") +
        '">' +
        esc(o.label) +
        "</button>"
      );
    }).join("");
    return (
      '<div class="modal-bg" role="dialog" aria-labelledby="ob-t"><div class="modal">' +
      '  <h2 id="ob-t">Le t’i mësojmë Sistemet Numerike.</h2>' +
      "  <p>Çfarë dëshiron të mësosh?</p>" +
      opts +
      "</div></div>"
    );
  }

  /* ---------- dashboard ---------- */
  function pageDash() {
    var st = S.get();
    var total = C.LESSONS.length;
    var done = Object.keys(st.completed).length;
    var p = S.overall(total);
    var last = C.lesson(st.lastLesson);
    var weak = S.weakest();
    var rec = recommend();
    var daily = dailyChallenge();
    var path = C.PATH.map(function (x, i) {
      return (
        (i ? '<div class="arrow" aria-hidden="true">↓</div>' : "") +
        '<a href="#/learn">' +
        esc(x.title) +
        "</a>"
      );
    }).join("");
    return (
      '<div class="topbar"><div><h1>Paneli</h1><p class="lead">Mëso → shih → provo → kupto. Jo vetëm një kalkulator.</p></div></div>' +
      '<div class="grid g4">' +
      cardStat("Progresi", p + "%", pctBar(p)) +
      cardStat("Leksione", done + "/" + total, "") +
      cardStat("Ushtrime", String(st.practice.solved), "Saktësi " + Math.round(S.accuracy() * 100) + "%") +
      cardStat("Seria", String(st.streak) + " ditë", "XP " + st.xp) +
      "</div>" +
      '<div class="grid g4" style="margin-top:1rem">' +
      cardStat("Kuize", String((st.stats && st.stats.quizzes) || st.quizHistory.length), (st.stats && st.stats.questions ? st.stats.correct + "/" + st.stats.questions + " pyetje" : "ende pa kuiz")) +
      cardStat("Karta", String(st.flash.mastered || Object.keys(st.flash.known || {}).length), (st.flash.reviewed || 0) + " rishikime") +
      cardStat("Më e fortë", T.topicLabel(S.strongest() || "—"), "") +
      cardStat("Më e dobët", T.topicLabel(weak || "—"), '<a class="btn" href="#/practice/weak">Ushtrim pikat e dobëta</a>') +
      "</div>" +
      '<div class="grid g2" style="margin-top:1rem">' +
      '<article class="card"><h2>Vazhdo mësimin</h2><p>' +
      esc(last.title) +
      "</p>" +
      pctBar(lessonPct(last.id)) +
      '<p><a class="btn primary" href="#/lesson/' +
      last.id +
      '">Vazhdo</a></p>' +
      '<p class="muted">Tjetra e këshilluar: ' +
      esc(rec.title) +
      ". Tema më e dobët: " +
      esc(weak || "ende pa të dhëna") +
      ".</p></article>" +
      '<article class="card"><h2>Ushtrim i shpejtë</h2><div class="row">' +
      '<a class="btn" href="#/practice/convert">Konvertim rastësor</a>' +
      '<a class="btn" href="#/practice/bin-add">Aritmetikë binare</a>' +
      '<a class="btn" href="#/practice/hex-add">Aritmetikë hex</a>' +
      '<a class="btn" href="#/practice/twos">Sfida e komplementit</a>' +
      '<a class="btn" href="#/quiz">Kuiz i përzier</a>' +
      '<a class="btn" href="#/flash">Karta</a>' +
      '<a class="btn" href="#/exam">Fillo provimin</a></div></article>' +
      "</div>" +
      '<div class="grid g2" style="margin-top:1rem">' +
      '<article class="card"><h2>Harta e kursit</h2><div class="path">' +
      path +
      '</div><p class="muted">Lëndët zhbllokohen me radhë, por mund t’i hapësh të gjitha manualisht.</p></article>' +
      '<article class="card"><h2>⚡ Sfida e sotme</h2><p class="mono">' +
      esc(daily.prompt) +
      '</p><div class="row"><input class="input" id="daily-in" aria-label="Përgjigja" /><button class="btn primary" data-act="daily" type="button">Dërgo</button></div><div id="daily-fb"></div>' +
      (st.daily && st.daily.date === S.today() && st.daily.done ? "<p class=\"muted\">E përfunduar sot. +XP u dha.</p>" : "") +
      "</article></div>"
    );
  }
  function cardStat(l, v, s) {
    return '<article class="card"><div class="muted">' + esc(l) + '</div><div class="stat">' + esc(v) + "</div>" + (s ? "<div>" + s + "</div>" : "") + "</article>";
  }
  function lessonPct(id) {
    var o = S.get().lessonObj[id] || {};
    var n = ["concept", "guided", "practice", "quiz"].filter(function (k) {
      return o[k];
    }).length;
    return Math.round((n / 4) * 100);
  }
  function recommend() {
    var i, L;
    for (i = 0; i < C.LESSONS.length; i++) {
      L = C.LESSONS[i];
      if (!S.get().completed[L.id]) return L;
    }
    return C.LESSONS[0];
  }
  function dailyChallenge() {
    var d = S.today();
    var st = S.get();
    var kinds = ["2->16", "10->2", "bin-add", "twos", "16->2", "comp-sub", "hex-add"];
    var seed = 0;
    var i;
    for (i = 0; i < d.length; i++) seed += d.charCodeAt(i);
    var kind = kinds[seed % kinds.length];
    if (st.daily && st.daily.date === d && st.daily.pack) {
      return st.daily.pack;
    }
    if (!ui._daily || ui._daily.date !== d) {
      var p = T.generateExercise(kind, "medium");
      ui._daily = { date: d, p: p };
      st.daily = {
        date: d,
        done: st.daily && st.daily.date === d && st.daily.done,
        pack: { prompt: p.prompt, answer: p.answer, to: p.to, base: p.base, kind: p.kind, topic: p.topic, question: p.question },
      };
      S.save();
    }
    return ui._daily.p;
  }

  /* ---------- learn ---------- */
  function pageLearn() {
    var groups = {};
    C.LESSONS.forEach(function (L) {
      groups[L.path] = groups[L.path] || [];
      groups[L.path].push(L);
    });
    var html = '<h1>Mëso</h1><p class="lead">Çdo leksion: koncept, rregull, pse, shembull, ndërveprim, ushtrim i udhëhequr, i pavarur, mini-kuiz.</p>';
    C.PATH.forEach(function (p) {
      var items = groups[p.id] || [];
      html += '<section class="section"><h2>' + esc(p.title) + "</h2><div class=\"grid g2\">";
      items.forEach(function (L) {
        var done = S.get().completed[L.id];
        html +=
          '<a class="card" href="#/lesson/' +
          L.id +
          '" style="text-decoration:none;color:inherit"><strong>' +
          esc(L.title) +
          "</strong>" +
          pctBar(lessonPct(L.id)) +
          '<span class="muted">' +
          (done ? "Përfunduar" : "Hape") +
          "</span></a>";
      });
      html += "</div></section>";
    });
    return html;
  }

  function pageLesson(id) {
    var L = C.lesson(id);
    var o = S.get().lessonObj[id] || {};
    function obj(k, lab) {
      return '<span class="' + (o[k] ? "done" : "") + '">' + lab + "</span>";
    }
    return (
      '<p><a href="#/learn">← Të gjitha leksionet</a></p>' +
      "<h1>" +
      esc(L.title) +
      "</h1>" +
      '<div class="obj">' +
      obj("concept", "Koncept") +
      obj("guided", "Udhëzim") +
      obj("practice", "Ushtrim") +
      obj("quiz", "Kuiz") +
      " · " +
      lessonPct(id) +
      "/100</div>" +
      '<section class="section card"><h2>A. Koncepti</h2><p>' +
      esc(L.concept) +
      '</p><button class="btn" data-act="obj" data-lesson="' +
      id +
      '" data-obj="concept">E lexova</button></section>' +
      '<section class="section card"><h2>B. Rregulli</h2><div class="formula">' +
      esc(L.rule) +
      "</div>" +
      (L.whyKey ? why(L.whyKey) : "") +
      (L.why ? '<p class="muted">' + esc(L.why) + "</p>" : "") +
      "</section>" +
      '<section class="section card"><h2>C. Pse?</h2><p>' +
      esc(L.why || C.WHY[L.whyKey] || "Rregulli rrjedh nga përkufizimi i bazës dhe peshave.") +
      "</p></section>" +
      '<section class="section card"><h2>D. Shembull i punuar</h2><p>' +
      esc(L.example) +
      "</p></section>" +
      '<section class="section card"><h2>E. Shembull interaktiv</h2>' +
      renderInteractive(L) +
      "</section>" +
      '<section class="section card"><h2>F. Ushtrim i udhëhequr</h2>' +
      guidedBlock(L, "guided") +
      "</section>" +
      '<section class="section card"><h2>G. Ushtrim i pavarur</h2>' +
      guidedBlock(L, "practice") +
      "</section>" +
      '<section class="section card"><h2>H. Mini-kuiz</h2>' +
      miniQuiz(L) +
      "</section>" +
      studyRow(id) +
      navLessons(id)
    );
  }

  function studyRow(lessonId) {
    var topic = (T.LESSON_TOPIC && T.LESSON_TOPIC[lessonId]) || "mixed";
    return (
      '<p class="row study-actions" style="margin-top:1rem">' +
      '<a class="btn primary" href="#/practice/' +
      topic +
      '">Ushtrim i kësaj teme</a>' +
      '<a class="btn" href="#/quiz/' +
      topic +
      '">Merre kuizin</a>' +
      '<a class="btn" href="#/flash">Karta</a>' +
      "</p>"
    );
  }

  function navLessons(id) {
    var i = C.LESSONS.findIndex(function (x) {
      return x.id === id;
    });
    var prev = C.LESSONS[i - 1];
    var next = C.LESSONS[i + 1];
    return (
      '<p class="row" style="margin-top:1rem">' +
      (prev ? '<a class="btn" href="#/lesson/' + prev.id + '">← ' + esc(prev.title) + "</a>" : "") +
      (next ? '<a class="btn primary" href="#/lesson/' + next.id + '">' + esc(next.title) + " →</a>" : "") +
      "</p>"
    );
  }

  function guidedBlock(L, kind) {
    var g = L[kind];
    if (!g) return "";
    var hid = L.id + "-" + kind;
    return (
      "<p>" +
      esc(g.q) +
      '</p><div class="row"><input class="input" id="' +
      hid +
      '" aria-label="Përgjigja" /><button class="btn primary" data-act="check" data-input="' +
      hid +
      '" data-ans="' +
      esc(g.a) +
      '" data-lesson="' +
      L.id +
      '" data-obj="' +
      kind +
      '">Kontrollo</button>' +
      '<button class="btn" data-act="hint" data-n="0" data-h1="' +
      esc(g.hint || "Mendoni rregullin.") +
      '" data-h2="Cila operacion? Shih rregullin më sipër." data-h3="Hapi tjetër: ' +
      esc(g.hint || "") +
      '" data-h4="Përgjigja: ' +
      esc(g.a) +
      '">Ndihmë</button></div><div class="feedback" id="' +
      hid +
      '-fb"></div>'
    );
  }

  function miniQuiz(L) {
    return (L.quiz || [])
      .map(function (q, i) {
        var name = L.id + "-q" + i;
        var opts = q.options
          .map(function (op, j) {
            return (
              '<label class="row"><input type="radio" name="' +
              name +
              '" value="' +
              j +
              '" /> ' +
              esc(op) +
              "</label>"
            );
          })
          .join("");
        return (
          "<fieldset class=\"card\" style=\"margin:.5rem 0;box-shadow:none\"><legend>" +
          esc(q.q) +
          "</legend>" +
          opts +
          "</fieldset>"
        );
      })
      .join("") +
      '<button class="btn primary" data-act="miniquiz" data-lesson="' +
      L.id +
      '">Dërgo kuizin</button><div id="mq-' +
      L.id +
      '"></div>'
  }

  /* ---------- interactives ---------- */
  function renderInteractive(L) {
    var t = L.interactive;
    var d = L.demo || {};
    if (t === "bits") return bitWidget("101101");
    if (t === "bases-table") return basesTable();
    if (t === "roman") return "<p>XIV = 10 + 4. Nuk është Σ shifër×B<sup>k</sup> si 14<sub>10</sub>.</p>";
    if (t === "weights") return weightWidget(d.value || "101101.101", d.base || 2);
    if (t === "dec-bin-int") return convertWidget(d.value || "79", 10, 2, "int");
    if (t === "dec-bin-frac") return convertWidget(d.value || "0.8125", 10, 2, "frac");
    if (t === "bin-dec") return convertWidget(d.value || "1110.11", 2, 10, "exp");
    if (t === "hex-map") return hexMapHTML();
    if (t === "dec-hex") return convertWidget(d.value || "154.8125", 10, 16, "both");
    if (t === "dec-oct") return convertWidget(d.value || "365.24", 10, 8, "both");
    if (t === "group4") return groupWidget(d.value || "1111011.011", 4);
    if (t === "group3") return groupWidget(d.value || "111011.11011", 3);
    if (t === "oct-hex") return viaBinWidget(d.value || "73.66", d.from || 8, d.from === 8 ? 16 : 8);
    if (t === "col-add") return colArith(d.a || "1011", d.b || "1101", d.base || 2, "add");
    if (t === "col-sub") return colArith(d.a || "1101", d.b || "1011", d.base || 2, "sub");
    if (t === "bin-mul") return arithShow(d.a || "1011", d.b || "11", 2, "mul");
    if (t === "bin-div") return arithShow(d.a || "1111", d.b || "11", 2, "div");
    if (t === "hex-arith") return arithShow(d.a || "1AB.2F", d.b || "345.12", 16, "add");
    if (t === "oct-arith") return arithShow(d.a || "624.325", d.b || "137.453", 8, "add");
    if (t === "ones") return onesWidget(d.value || "101100");
    if (t === "twos") return twosWidget(d.value || "10110010");
    if (t === "twos-sub") return twosSubWidget(d.a || "1001", d.b || "0110");
    if (t === "bm1-sub") return bm1Widget(d.a || "1001", d.b || "0110", d.base || 2);
    if (t === "sign-mag") return signedWidget(d.value || 25, d.width || 8, "sign-magnitude");
    if (t === "signed-ones") return signedWidget(d.value || 25, d.width || 8, "ones");
    if (t === "signed-twos") return signedWidget(d.value || 25, d.width || 8, "twos");
    if (t === "signed-practice") return signedPractice(d);
    if (t === "fp-intro") return '<p class="formula">N = M × B<sup>E</sup></p>';
    if (t === "fp-add" || t === "fp-sub" || t === "fp-mul" || t === "fp-div") return fpWidget(t, d);
    return '<p class="muted">Ndërveprimi është te hapat e ushtrimit.</p>';
  }

  function bitWidget(bits) {
    return (
      '<div id="bitw" data-bits="' +
      bits +
      '">' +
      renderBits(bits) +
      "</div><p class=\"muted\">Kliko një bit për ta ndërruar. Vlerat e tjera përditësohen.</p>"
    );
  }
  function renderBits(bits) {
    var p = M.parse(bits, 2);
    var all = M.convertAll(bits.replace(/^-/, ""), 2);
    var cells = bits
      .replace(/\./g, "")
      .split("")
      .map(function (b, i) {
        return (
          '<button type="button" class="bit' +
          (b === "1" ? " on" : "") +
          '" data-act="togbit" data-i="' +
          i +
          '" aria-label="Bit ' +
          i +
          '">' +
          b +
          "</button>"
        );
      })
      .join("");
    return (
      '<div class="bits">' +
      cells +
      "</div>" +
      '<div class="live-grid" style="margin-top:.8rem"><span>Decimal</span><span class="v">' +
      esc(all[10]) +
      "</span><span>Oktal</span><span class=\"v\">" +
      esc(all[8]) +
      "</span><span>Hex</span><span class=\"v\">" +
      esc(all[16]) +
      "</span></div>"
    );
  }

  function basesTable() {
    return (
      "<table><thead><tr><th>Sistemi</th><th>Baza</th><th>Shifrat</th></tr></thead><tbody>" +
      "<tr><td>Binar (Binary)</td><td>2</td><td>0, 1</td></tr>" +
      "<tr><td>Oktal (Octal)</td><td>8</td><td>0–7</td></tr>" +
      "<tr><td>Decimal</td><td>10</td><td>0–9</td></tr>" +
      "<tr><td>Heksadecimal</td><td>16</td><td>0–9, A–F</td></tr>" +
      "</tbody></table>"
    );
  }

  function weightWidget(val, base) {
    return (
      '<div class="row"><label>Numri <input class="input mono" id="w-val" value="' +
      esc(val) +
      '" /></label><label>Baza <select id="w-base" class="input">' +
      [2, 8, 10, 16]
        .map(function (b) {
          return '<option value="' + b + '"' + (b === base ? " selected" : "") + ">" + b + "</option>";
        })
        .join("") +
      '</select></label><button class="btn primary" data-act="weights">Shfaq</button></div>' +
      why("div2", "") +
      '<div id="w-out">' +
      weightHTML(val, base) +
      "</div>"
    );
  }
  function weightHTML(val, base) {
    var p = M.parse(val, Number(base));
    if (!p.valid) return "<p class=\"feedback bad\">" + esc(p.error) + "</p>";
    var terms = M.expansion(p);
    var cells = terms
      .map(function (t, i) {
        return (
          '<button type="button" class="weight-cell" data-act="wcell" data-i="' +
          i +
          '"><div class="mono">' +
          t.digit +
          "</div><div class=\"muted\">" +
          t.weight +
          "</div></button>"
        );
      })
      .join("");
    var formula = terms
      .map(function (t) {
        return t.digit + "×" + t.weight;
      })
      .join(" + ");
    var dec = M.convert(val, Number(base), 10).output;
    return (
      '<div class="weight-row" id="w-cells">' +
      cells +
      "</div><p class=\"formula\">" +
      esc(formula) +
      " = " +
      esc(dec) +
      M.sub(10) +
      "</p><p>MSB = shifra më e majtë e pjesës së plotë. LSB (për të plotën) = shifra më e djathtë, pesha " +
      base +
      "<sup>0</sup>.</p><div id=\"w-detail\" class=\"muted\"></div>"
    );
  }

  function convertWidget(val, from, to, mode) {
    return (
      '<div class="row"><input class="input mono" id="cv-in" value="' +
      esc(val) +
      '" /><button class="btn primary" data-act="runconv" data-from="' +
      from +
      '" data-to="' +
      to +
      '">Hapat</button>' +
      '<button class="btn" data-act="genex" data-from="' +
      from +
      '" data-to="' +
      to +
      '">Shembull tjetër</button></div>' +
      (from === 10 && to === 2 ? why("div2") + why("mul2") : "") +
      '<div id="cv-out">' +
      stepsHTML(M.convert(val, from, to), from, to) +
      "</div>"
    );
  }
  function stepsHTML(r, from, to) {
    var html = "<p><strong>Rezultati:</strong> <span class=\"mono\">" + esc(r.output) + M.sub(to) + "</span></p>";
    if (r.notes && r.notes.length) html += "<ul>" + r.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
    if (r.intSteps && r.intSteps.length) {
      html += "<h3>Pjesa e plotë (pjesëtim i përsëritur)</h3><table><thead><tr><th>Pjesëtimi</th><th>Herësi</th><th>Mbetja</th></tr></thead><tbody>";
      r.intSteps.forEach(function (s) {
        html += "<tr><td>" + esc(s.dividend) + " ÷ " + from + "</td><td>" + esc(s.quotient) + "</td><td class=\"mono\">" + esc(s.remainder) + "</td></tr>";
      });
      html += "</tbody></table><p class=\"muted\">Lexo mbetjet nga <strong>poshtë lart</strong>.</p>";
    }
    if (r.fracSteps && r.fracSteps.length) {
      html += "<h3>Pjesa thyesore (shumëzim i përsëritur)</h3><ol class=\"steps\">";
      r.fracSteps.forEach(function (s) {
        if (s.repeatingFrom != null) html += "<li>Fillon përsëritja.</li>";
        else html += "<li>" + esc(s.value) + " × " + (s.timesBase || "") + " → shifra <strong>" + esc(s.digit) + "</strong> (" + esc(s.product) + ")</li>";
      });
      html += "</ol>";
    }
    if (r.expansion && to === 10) {
      html += "<h3>Zgjerimi pozicional</h3><ol class=\"steps\">";
      r.expansion.forEach(function (t) {
        html += "<li>" + t.digit + " × " + t.weight + " = " + t.contribution + (t.active ? "" : " (zero)") + "</li>";
      });
      html += "</ol>";
    }
    if (r.groups && r.groups.length) html += groupsHTML(r.groups);
    return html;
  }
  function groupsHTML(groups) {
    var g = groups
      .map(function (x) {
        return '<div class="nibble"><div>' + esc(x.bits) + '</div><strong>' + esc(x.symbol) + "</strong><div class=\"muted\">" + x.side + "</div></div>";
      })
      .join("");
    return '<div class="group">' + g + "</div>";
  }
  function groupWidget(val, size) {
    return (
      '<label>Shkruaj binar<input class="input mono" id="gr-in" value="' +
      esc(val) +
      '" data-act-input="grouplive" data-size="' +
      size +
      '" /></label>' +
      (size === 4 ? why("group4") : why("group3")) +
      '<div id="gr-out">' +
      liveGroup(val, size) +
      "</div>"
    );
  }
  function liveGroup(val, size) {
    var p = M.parse(val, 2);
    if (!p.valid) return "<p class=\"feedback bad\">" + esc(p.error) + "</p>";
    var r = size === 4 ? M.convert(val, 2, 16) : M.convert(val, 2, 8);
    return groupsHTML(r.groups || []) + "<p>Rezultati: <span class=\"mono\">" + esc(r.output) + "</span></p>";
  }
  function viaBinWidget(val, from, to) {
    var r = M.convert(val, from, to);
    return (
      '<div class="row"><input class="input mono" id="vh-in" value="' +
      esc(val) +
      '" /><button class="btn primary" data-act="via" data-from="' +
      from +
      '" data-to="' +
      to +
      '">Trego zinxhirin</button></div><div id="vh-out">' +
      stepsHTML(r, from, to) +
      "</div>"
    );
  }
  function hexMapHTML() {
    var rows = M.hexMap()
      .map(function (r) {
        return "<tr><td>" + r.hex + "</td><td>" + r.dec + "</td><td class=\"mono\">" + r.bin + "</td></tr>";
      })
      .join("");
    return "<table><thead><tr><th>Hex</th><th>Dec</th><th>Binar (4 bite)</th></tr></thead><tbody>" + rows + "</tbody></table>";
  }

  function colArith(a, b, base, op) {
    return (
      '<p class="muted">Zgjidh kolonë pas kolone. Përgjigja e plotë nuk shfaqet deri sa të kërkosh hapin tjetër.</p>' +
      '<div class="row"><input class="input mono" id="ca" value="' +
      esc(a) +
      '" /><span>' +
      (op === "add" ? "+" : "−") +
      '</span><input class="input mono" id="cb" value="' +
      esc(b) +
      '" />' +
      '<button class="btn" data-act="colreset" data-op="' +
      op +
      '" data-base="' +
      base +
      '">Fillo</button></div>' +
      '<div id="col-box"></div>'
    );
  }
  function startCol(a, b, base, op) {
    var res = op === "add" ? M.add(a, b, base) : M.subtract(a, b, base);
    ui.col = { a: a, b: b, base: base, op: op, res: res, i: 0, revealed: [] };
    return colView();
  }
  function colView() {
    var c = ui.col;
    if (!c) return "";
    var cols = c.res.columns || [];
    var n = cols.length;
    var show = c.i;
    var head = "";
    var i;
    var carryRow = "";
    var aRow = "";
    var bRow = "";
    var rRow = "";
    for (i = 0; i < n; i++) {
      var col = cols[i];
      var vis = i >= n - show;
      carryRow += "<td class=\"carry\">" + (vis && col.carryOut ? col.carryOut : vis && col.borrowOut ? "h" : "") + "</td>";
      aRow += "<td>" + M.digitToChar(col.a) + "</td>";
      bRow += "<td>" + M.digitToChar(col.b) + "</td>";
      rRow += "<td>" + (vis ? M.digitToChar(col.digit) : "?") + "</td>";
    }
    var stepTxt = show ? esc((c.res.steps || [])[show - 1] || "") : "Fillo nga e djathta.";
    return (
      '<div class="col-arith"><table><tr>' +
      carryRow +
      "</tr><tr>" +
      aRow +
      "</tr><tr>" +
      bRow +
      "</tr><tr>" +
      rRow +
      "</tr></table></div>" +
      "<p>" +
      stepTxt +
      "</p>" +
      (c.op === "add" ? why("carry2") : why("borrow")) +
      '<div class="row"><button class="btn" data-act="colundo">Zhbëj</button><button class="btn primary" data-act="colnext">Hapi tjetër</button>' +
      '<button class="btn" data-act="colall">Shfaq të gjitha</button></div>' +
      (show >= n ? "<p><strong>Rezultati:</strong> " + esc(c.res.result) + "</p>" : "")
    );
  }

  function arithShow(a, b, base, op) {
    var fn = { add: M.add, sub: M.subtract, mul: M.multiply, div: M.divide }[op] || M.add;
    var r = fn(a, b, base);
    return (
      '<div class="row"><input class="input mono" id="as-a" value="' +
      esc(a) +
      '" /><input class="input mono" id="as-b" value="' +
      esc(b) +
      '" /><button class="btn primary" data-act="arithrun" data-op="' +
      op +
      '" data-base="' +
      base +
      '">Hapat</button></div><div id="as-out"><ol class="steps">' +
      (r.steps || [])
        .map(function (s) {
          return "<li>" + esc(s) + "</li>";
        })
        .join("") +
      '</ol><p class="formula">' +
      esc(r.result) +
      "</p></div>"
    );
  }

  function onesWidget(v) {
    return (
      '<p>Kliko bitet. Rregulli: 0→1, 1→0.</p><input class="input mono" id="ones-in" value="' +
      esc(v) +
      '" />' +
      '<div id="ones-bits">' +
      onesBits(v) +
      "</div>"
    );
  }
  function onesBits(v) {
    var inv = M.invertBits(v);
    var btns = v
      .split("")
      .map(function (b, i) {
        return '<button type="button" class="bit' + (b === "1" ? " on" : "") + '" data-act="onesbit" data-i="' + i + '">' + b + "</button>";
      })
      .join("");
    return '<div class="bits">' + btns + '</div><p>1\'s: <span class="mono">' + esc(inv) + "</span></p>";
  }
  function twosWidget(v) {
    var t = M.twosComplement(v);
    return (
      '<input class="input mono" id="tw-in" value="' +
      esc(v) +
      '" /><button class="btn primary" data-act="twosrun">Gjej 2\'s</button>' +
      why("twos") +
      '<ol class="steps" id="tw-out">' +
      t.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol>"
    );
  }
  function twosSubWidget(a, b) {
    var r = M.subtractByComplement(a, b, 2, "b");
    return (
      '<p>9 − 6 me 4 bite, si në leksion.</p><div class="row"><input class="input mono" id="ts-a" value="' +
      esc(a) +
      '" /><input class="input mono" id="ts-b" value="' +
      esc(b) +
      '" /><button class="btn primary" data-act="twossub">Hapat</button></div>' +
      why("twos") +
      '<ol class="steps" id="ts-out">' +
      r.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol><p>Rezultati: <strong>" +
      esc(r.result) +
      "</strong></p>"
    );
  }
  function bm1Widget(a, b, base) {
    var r = M.subtractByComplement(a, b, base, "bm1");
    var rb = M.subtractByComplement(a, b, base, "b");
    return (
      why("endaround") +
      "<p><strong>(B−1):</strong> " +
      esc(r.result) +
      "</p><ol class=\"steps\">" +
      r.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol><p><strong>B-komplement (krahasim):</strong> " +
      esc(rb.result) +
      " — bartja hidhet, nuk kthehet.</p>"
    );
  }
  function signedWidget(val, width, method) {
    var pos = M.signedBits(val, width, method);
    var neg = M.signedBits(-val, width, method);
    return (
      '<div class="row"><label>+<input class="input" id="sg-v" type="number" value="' +
      val +
      '" /></label><label>Bite <input class="input" id="sg-w" type="number" value="' +
      width +
      '" /></label><button class="btn primary" data-act="signed" data-m="' +
      method +
      '">Shfaq</button></div>' +
      why("signbit") +
      '<div id="sg-out"><p>+' +
      val +
      ' = <span class="mono">' +
      pos.bits +
      "</span></p><p>−" +
      val +
      ' = <span class="mono">' +
      neg.bits +
      "</span></p><ol class=\"steps\">" +
      neg.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol></div>"
    );
  }
  function signedPractice(d) {
    var p = M.signedBits(d.pos, d.width, "twos");
    var n = M.signedBits(-d.neg, d.width, "twos");
    return (
      "<p>+" +
      d.pos +
      " = <span class=\"mono\">" +
      p.bits +
      "</span></p><p>−" +
      d.neg +
      " me " +
      d.width +
      "-bit 2's:</p><ol class=\"steps\">" +
      n.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol><p class=\"mono\">" +
      n.bits +
      "</p>"
    );
  }
  function fpWidget(t, d) {
    var fn = { "fp-add": M.fpAdd, "fp-sub": M.fpSub, "fp-mul": M.fpMul, "fp-div": M.fpDiv }[t];
    var r = fn(d.m1, d.e1, d.m2, d.e2);
    return (
      '<div class="row">M1 <input class="input mono" id="fp-m1" value="' +
      esc(d.m1) +
      '" /> E1 <input class="input" id="fp-e1" value="' +
      d.e1 +
      '" /> M2 <input class="input mono" id="fp-m2" value="' +
      esc(d.m2) +
      '" /> E2 <input class="input" id="fp-e2" value="' +
      d.e2 +
      '" /><button class="btn primary" data-act="fprun" data-op="' +
      t +
      '">Llogarit</button></div>' +
      why("fpAlign") +
      '<div id="fp-out"><ol class="steps">' +
      r.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("") +
      "</ol><p class=\"formula\">" +
      esc(r.display) +
      "</p></div>"
    );
  }

  /* ---------- conversions hub ---------- */
  function pageConversions() {
    var bases = [2, 8, 10, 16];
    var names = { 2: "Binar", 8: "Oktal", 10: "Decimal", 16: "Hex" };
    var head = "<tr><th>Nga ↓ / Te →</th>" + bases.map(function (b) { return "<th>" + names[b] + "</th>"; }).join("") + "</tr>";
    var body = bases
      .map(function (f) {
        return (
          "<tr><th>" +
          names[f] +
          "</th>" +
          bases
            .map(function (t) {
              if (f === t) return '<td class="na">—</td>';
              return '<td><a href="#/conv/' + f + "/" + t + '">✓</a></td>';
            })
            .join("") +
          "</tr>"
        );
      })
      .join("");
    return (
      "<h1>Qendra e konvertimeve</h1><p class=\"lead\">Çdo drejtim: shpjegim, algoritëm, shembull, vizualizues, gjenerator ushtrimesh.</p>" +
      '<table class="matrix">' +
      head +
      body +
      "</table>" +
      '<p class="row" style="margin-top:1rem"><a class="btn primary" href="#/converter">Konvertues universal</a><a class="btn" href="#/practice/convert">Trainer</a><a class="btn" href="#/quiz/mixed">Kuiz</a><a class="btn" href="#/flash">Karta</a><a class="btn" href="#/teach">Mësojma</a></p>'
    );
  }
  function pageConvPair(from, to) {
    from = Number(from);
    to = Number(to);
    var sample = { 2: "1110.11", 8: "3724.61", 10: "154.8125", 16: "9A.D" }[from];
    return (
      '<p><a href="#/conversions">← Matrica</a></p><h1>' +
      esc(M.nameBase(from)) +
      " → " +
      esc(M.nameBase(to)) +
      "</h1>" +
      convertWidget(sample, from, to, "both") +
      '<p><a class="btn" href="#/practice/' +
      from +
      "->" +
      to +
      '">Ushtrime të këtij lloji</a>' +
      '<a class="btn" href="#/quiz/' +
      from +
      "->" +
      to +
      '">Merre kuizin</a></p>'
    );
  }
  function pageConverter() {
    return (
      "<h1>Konvertues universal</h1><p class=\"lead\">Jo vetëm përgjigja — hapat e algoritmit.</p>" +
      '<div class="row"><label>Numri <input class="input mono" id="u-n" value="154.8125" /></label>' +
      '<label>Nga <select id="u-from" class="input">' +
      optBases(10) +
      "</select></label>" +
      '<label>Te <select id="u-to" class="input">' +
      optBases(2) +
      '</select></label>' +
      '<button class="btn primary" data-act="uconv">Konverto + hapat</button>' +
      '<button class="btn" data-act="upractice">Ushtrim i këtij lloji</button></div>' +
      '<div id="u-out"></div>' +
      '<hr class="sep" /><h2>Para combos live</h2>' +
      '<p>Vendos një numër dhe shih të gjitha përfaqësimet. Hapat mbeten të dukshme te butoni më sipër.</p>' +
      '<div id="u-live"></div>'
    );
  }
  function optBases(sel) {
    return [2, 8, 10, 16]
      .map(function (b) {
        return '<option value="' + b + '"' + (b === sel ? " selected" : "") + ">" + M.nameBase(b) + "</option>";
      })
      .join("");
  }

  function pageTeach() {
    return (
      "<h1>Mësojma</h1><p class=\"lead\">Nuk jepet përgjigja menjëherë. Të pyes si tutor.</p>" +
      '<p>Shembull: konverto 45<sub>10</sub> në binar (pjesë e plotë).</p>' +
      '<div id="teach-box">' +
      teachStep() +
      "</div>"
    );
  }
  function teachStep() {
    ui.teach = ui.teach || { n: 45, steps: [], remainders: [], phase: "method" };
    var t = ui.teach;
    if (t.phase === "method") {
      return (
        "<p>Çfarë bëjmë me pjesën e plotë?</p>" +
        '<button class="btn" data-act="teach" data-v="mul">Shumëzo me 2</button>' +
        '<button class="btn" data-act="teach" data-v="div">Pjesëto me 2</button>' +
        '<button class="btn" data-act="teach" data-v="add">Shto 2</button>' +
        '<button class="btn" data-act="teach" data-v="grp">Grupo nga 4 bite</button>'
      );
    }
    if (t.phase === "div") {
      var cur = t.cur == null ? t.n : t.cur;
      if (cur === 0) {
        var bits = t.remainders.slice().reverse().join("");
        return "<p>Mbetjet nga poshtë lart: <strong class=\"mono\">" + bits + "</strong> = 45<sub>10</sub>.</p><button class=\"btn\" data-act=\"teachreset\">Sërish</button>";
      }
      return (
        "<p>Llogarit " +
        cur +
        " ÷ 2. Vendos herësin dhe mbetjen (p.sh. 22 r1).</p>" +
        '<input class="input" id="teach-in" placeholder="herës r mbetje" />' +
        '<button class="btn primary" data-act="teachdiv">Vazhdo</button><div id="teach-fb"></div>'
      );
    }
    return "";
  }

  /* ---------- arithmetic hub ---------- */
  function pageArith() {
    return (
      "<h1>Aritmetika</h1><div class=\"grid g2\">" +
      '<a class="card" href="#/lesson/bin-add">Mbledhja binare</a>' +
      '<a class="card" href="#/lesson/bin-sub">Zbritja binare</a>' +
      '<a class="card" href="#/lesson/bin-mul">Shumëzimi binar</a>' +
      '<a class="card" href="#/lesson/bin-div">Pjesëtimi binar</a>' +
      '<a class="card" href="#/lesson/hex-arith">Hex mbledhje/zbritje</a>' +
      '<a class="card" href="#/lesson/oct-arith">Oktal mbledhje</a></div>' +
      "<h2>Vizualizues</h2>" +
      colArith("1011", "1101", 2, "add") +
      '<p class="row"><a class="btn" href="#/practice/bin-add">Ushtrim aritmetike</a><a class="btn" href="#/quiz/bin-add">Kuiz</a></p>'
    );
  }
  function pageComplements() {
    return (
      "<h1>Komplemente</h1><div class=\"grid g2\">" +
      C.LESSONS.filter(function (L) {
        return L.path === "comp";
      })
        .map(function (L) {
          return '<a class="card" href="#/lesson/' + L.id + '">' + esc(L.title) + "</a>";
        })
        .join("") +
      "</div>" +
      '<p class="row"><a class="btn" href="#/practice/twos">Ushtrim komplementesh</a><a class="btn" href="#/quiz/twos">Kuiz</a><a class="btn" href="#/flash">Karta</a></p>'
    );
  }
  function pageSigned() {
    return (
      "<h1>Numra me shenjë</h1><div class=\"grid g2\">" +
      C.LESSONS.filter(function (L) {
        return L.path === "signed";
      })
        .map(function (L) {
          return '<a class="card" href="#/lesson/' + L.id + '">' + esc(L.title) + "</a>";
        })
        .join("") +
      "</div>" +
      signedWidget(25, 8, "twos") +
      '<p class="row"><a class="btn" href="#/practice/signed">Ushtrim</a><a class="btn" href="#/quiz/signed">Kuiz</a></p>'
    );
  }
  function pageFP() {
    return (
      "<h1>Floating point</h1><p>Sipas leksionit: mantisë dhe eksponent. Mbledhja/zbritja kërkon eksponentë të barabartë; shumëzimi M×M dhe E+E; pjesëtimi M/M dhe E−E.</p>" +
      C.LESSONS.filter(function (L) {
        return L.path === "fp";
      })
        .map(function (L) {
          return '<a class="card" href="#/lesson/' + L.id + '" style="display:block;margin:.5rem 0">' + esc(L.title) + "</a>";
        })
        .join("") +
      '<p class="row"><a class="btn" href="#/practice/fp">Ushtrim FP</a><a class="btn" href="#/quiz/fp">Kuiz</a></p>'
    );
  }

  function problemStepsHTML(p) {
    if (!p || !p.steps) return "";
    var st = p.steps;
    if (st.output != null || (st.intSteps && st.intSteps.length) || (st.groups && st.groups.length) || st.expansion) {
      return stepsHTML(st, p.from || 10, p.to || p.base || 2);
    }
    if (st.steps && st.steps.length) {
      return (
        "<ol class=\"steps\">" +
        st.steps
          .map(function (s) {
            return "<li>" + esc(s) + "</li>";
          })
          .join("") +
        "</ol>" +
        (st.bits ? "<p class=\"mono\">" + esc(st.bits) + "</p>" : st.display ? "<p class=\"formula\">" + esc(st.display) + "</p>" : "")
      );
    }
    return "";
  }

  function questionInputHTML(p, exam) {
    var html = "<p class=\"mono q-prompt\">" + esc(p.prompt).replace(/\n/g, "<br>") + "</p>";
    if (p.type === "mcq" || p.type === "choose") {
      html += (p.options || [])
        .map(function (op, i) {
          return (
            '<label class="q-opt"><input type="radio" name="qz-opt" value="' +
            esc(op) +
            '" /> <span class="mono">' +
            esc(op) +
            "</span></label>"
          );
        })
        .join("");
    } else if (p.type === "tf") {
      html +=
        '<div class="row"><button type="button" class="btn" data-act="qztf" data-v="true">E vërtetë</button>' +
        '<button type="button" class="btn" data-act="qztf" data-v="false">E gabuar</button></div>' +
        '<input type="hidden" id="qz-a" value="" />';
    } else {
      html += '<input class="input mono" id="qz-a" aria-label="Përgjigja" />';
    }
    if (!exam) {
      html +=
        '<div class="hint-bar"><button class="btn" data-act="qzhint" data-n="0">Ndihmë</button></div><div id="qz-hint" class="muted"></div>';
    }
    return html;
  }

  function readQuizAnswer(p) {
    if (p && (p.type === "mcq" || p.type === "choose")) {
      var sel = document.querySelector('input[name="qz-opt"]:checked');
      return sel ? sel.value : "";
    }
    return ((document.getElementById("qz-a") || {}).value || "").trim();
  }

  /* ---------- practice / quiz / exam ---------- */
  function pagePractice(kind) {
    kind = kind || "convert";
    var mode = kind === "weak" ? "weak" : kind === "daily" ? "daily" : kind === "exam" ? "exam" : "topic";
    if (kind === "weak") kind = S.weakest() || "convert";
    if (kind === "daily" || kind === "exam") kind = "mixed";
    return (
      "<h1>Ushtrime</h1>" +
      '<p class="lead">Probleme të reja çdo herë — motori llogarit përgjigjen, nuk ka listë të fiksuar.</p>' +
      '<div class="row">' +
      '<label>Mënyra <select id="pr-mode" class="input">' +
      [
        ["free", "Ushtrim i lirë"],
        ["topic", "Sipas temës"],
        ["weak", "Pikat e dobëta"],
        ["random", "Rastësor"],
        ["exam", "Si në provim"],
        ["daily", "Sfida ditore"],
      ]
        .map(function (x) {
          return '<option value="' + x[0] + '"' + (x[0] === mode ? " selected" : "") + ">" + x[1] + "</option>";
        })
        .join("") +
      "</select></label>" +
      '<label>Lloji <select id="pr-kind" class="input">' +
      T.PRACTICE_KINDS.map(function (x) {
        return '<option value="' + x[0] + '"' + (x[0] === kind ? " selected" : "") + ">" + x[1] + "</option>";
      }).join("") +
      '</select></label><label>Vështirësi <select id="pr-diff" class="input"><option value="easy">E lehtë</option><option value="medium" selected>Mesatare</option><option value="hard">E vështirë</option><option value="exam">Provimi</option></select></label>' +
      '<button class="btn primary" data-act="prnew">Gjenero ushtrim të ri</button>' +
      '<a class="btn" href="#/practice/weak">Ushtrim gabimesh</a></div>' +
      '<article class="card" id="pr-box"></article>'
    );
  }
  function resolvePracticeKind() {
    var mode = (document.getElementById("pr-mode") || {}).value || "topic";
    var kind = (document.getElementById("pr-kind") || {}).value || "convert";
    var diff = (document.getElementById("pr-diff") || {}).value || "medium";
    if (mode === "weak") {
      var w = S.weakestList(4);
      kind = w.length ? w[Math.floor(Math.random() * w.length)].topic : S.weakest() || "mixed";
    } else if (mode === "random") kind = "mixed";
    else if (mode === "exam") {
      kind = "mixed";
      diff = "exam";
    } else if (mode === "daily") {
      return { kind: "daily", diff: "medium", p: dailyChallenge() };
    }
    return { kind: kind, diff: diff };
  }
  function newPractice() {
    var r = resolvePracticeKind();
    var p = r.p || T.generateExercise(r.kind, r.diff);
    ui.practice = p;
    ui.practice.attempts = 0;
    ui.practice.hintsUsed = 0;
    var box = document.getElementById("pr-box");
    if (!box) return;
    box.innerHTML =
      "<p class=\"muted\">" +
      esc(T.topicLabel(p.topic || r.kind)) +
      '</p><p class="mono q-prompt">' +
      esc(p.prompt) +
      '</p><div class="row"><input class="input mono" id="pr-ans" aria-label="Përgjigja" /><button class="btn primary" data-act="prcheck">Kontrollo</button>' +
      '<button class="btn" data-act="prhint" data-n="0">Ndihmë</button>' +
      '<button class="btn" data-act="prsteps">Shfaq hapat</button></div>' +
      '<div id="pr-hint" class="muted"></div><div id="pr-fb"></div>';
  }
  function practiceCheck() {
    var p = ui.practice;
    if (!p) return;
    var ans = (document.getElementById("pr-ans") || {}).value;
    p.attempts = (p.attempts || 0) + 1;
    var res = T.checkAnswer(p, ans);
    S.recordAttempt({
      topic: p.topic || p.kind || "convert",
      question: p.prompt,
      user: ans,
      correct: p.answer,
      ok: res.ok,
      attempts: p.attempts,
      hints: p.hintsUsed || 0,
      source: "exercise",
    });
    var fb = document.getElementById("pr-fb");
    fb.innerHTML =
      (res.ok ? '<p class="feedback ok">Saktë.</p>' : '<p class="feedback bad">Jo plotësisht.</p><p>' + esc(res.miss || "") + "</p>") +
      "<p>Përgjigja jote: <span class=\"mono\">" +
      esc(ans) +
      '</span><br>E saktë: <span class="mono">' +
      esc(p.answer) +
      "</span></p><h3>Hapat</h3>" +
      problemStepsHTML(p) +
      '<p class="row"><button class="btn primary" data-act="prnew">Gjenero ushtrim të ri</button></p>';
  }

  function pageQuiz() {
    return (
      "<h1>Kuiz</h1><p>Mund të përdorësh ndihma. Për kushte provimi shko te <a href=\"#/exam\">Provimi</a>.</p>" +
      '<div class="row"><label>Pyetje <input class="input" id="qz-n" type="number" value="8" min="3" max="30" /></label>' +
      '<label>Vështirësi <select id="qz-d" class="input"><option value="easy">E lehtë</option><option value="medium" selected>Mesatare</option><option value="hard">E vështirë</option></select></label>' +
      '<button class="btn primary" data-act="qzstart">Fillo</button></div><div id="qz-box"></div>'
    );
  }
  function startQuiz(exam) {
    var n = Number((document.getElementById("qz-n") || { value: 8 }).value) || 8;
    var d = (document.getElementById("qz-d") || { value: "medium" }).value;
    var topics = (document.getElementById("ex-topics") || { value: "" }).value;
    var kinds = ["10->2", "2->10", "2->16", "10->16", "bin-add", "ones", "twos", "signed"];
    if (topics) kinds = topics.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var qs = [];
    var i;
    for (i = 0; i < n; i++) qs.push(M.randomProblem(kinds[i % kinds.length], d));
    ui.quiz = { qs: qs, i: 0, answers: [], t0: Date.now(), exam: !!exam, times: [] };
    renderQuizQ();
  }
  function renderQuizQ() {
    var q = ui.quiz;
    var box = document.getElementById("qz-box") || document.getElementById("ex-box");
    if (!q || !box) return;
    if (q.i >= q.qs.length) {
      box.innerHTML = quizResults();
      return;
    }
    var p = q.qs[q.i];
    q.qStart = Date.now();
    box.innerHTML =
      "<p>Pyetja " +
      (q.i + 1) +
      " / " +
      q.qs.length +
      "</p><p class=\"mono\">" +
      esc(p.prompt) +
      '</p><input class="input mono" id="qz-a" />' +
      (q.exam
        ? ""
        : '<div class="hint-bar"><button class="btn" data-act="qzhint" data-n="0">Ndihmë</button></div>') +
      '<button class="btn primary" data-act="qznext">Vazhdo</button>';
  }
  function quizResults() {
    var q = ui.quiz;
    var ok = 0;
    var rows = q.qs
      .map(function (p, i) {
        var a = q.answers[i] || "";
        var good = M.equal(a, p.answer, p.to || p.base || 10) || String(a).toUpperCase() === String(p.answer).toUpperCase();
        if (good) ok++;
        return (
          "<tr><td>" +
          esc(p.prompt) +
          "</td><td class=\"mono\">" +
          esc(a) +
          "</td><td class=\"mono\">" +
          esc(p.answer) +
          "</td><td>" +
          (good ? "✓" : "✗") +
          "</td><td>" +
          ((q.times[i] || 0) / 1000).toFixed(1) +
          "s</td></tr>"
        );
      })
      .join("");
    var pct = Math.round((ok / q.qs.length) * 100);
    S.get().quizHistory.push({ at: Date.now(), pct: pct, exam: q.exam });
    S.save();
    return (
      "<h2>Rezultati: " +
      ok +
      "/" +
      q.qs.length +
      " (" +
      pct +
      "%)</h2><table><thead><tr><th>Pyetja</th><th>E jote</th><th>Saktë</th><th></th><th>Koha</th></tr></thead><tbody>" +
      rows +
      "</tbody></table>"
    );
  }

  function pageExam() {
    return (
      "<h1>Provimi</h1><p>Pa ndihma, pa hapa paraprakisht, pa konvertues ndihmës në ekran.</p>" +
      '<div class="row"><label>Pyetje <input id="qz-n" class="input" type="number" value="10" /></label>' +
      '<label>Minuta <input id="ex-t" class="input" type="number" value="15" /></label>' +
      '<label>Vështirësi <select id="qz-d" class="input"><option value="exam">Provimi</option><option value="hard">E vështirë</option><option value="medium">Mesatare</option></select></label>' +
      '<label>Tema (opsionale) <input id="ex-topics" class="input" placeholder="10->2, twos, bin-add" /></label>' +
      '<button class="btn primary" data-act="examstart">Fillo kohën</button></div>' +
      '<p id="ex-timer" class="stat"></p><div id="ex-box"></div>'
    );
  }

  function pageProgress() {
    var st = S.get();
    var weak = S.weakest();
    var badges = C.BADGES.map(function (b) {
      return '<div class="badge' + (st.badges[b.id] ? " on" : "") + '"><strong>' + esc(b.name) + "</strong><div class=\"muted\">" + esc(b.desc) + "</div></div>";
    }).join("");
    var topics = Object.keys(st.practice.byTopic)
      .map(function (t) {
        var x = st.practice.byTopic[t];
        return "<tr><td>" + esc(t) + "</td><td>" + x.ok + "/" + x.n + "</td></tr>";
      })
      .join("");
    return (
      "<h1>Progresi</h1>" +
      pctBar(S.overall(C.LESSONS.length)) +
      "<p>Saktësi " +
      Math.round(S.accuracy() * 100) +
      "%</p>" +
      '<p><a class="btn primary" href="#/practice/' +
      esc(weak || "convert") +
      '">Rishiko pikat e dobëta</a></p>' +
      "<h2>Tema</h2><table>" +
      topics +
      "</table><h2>Shenja</h2><div class=\"grid g3\">" +
      badges +
      "</div>" +
      (st.review.length
        ? "<p>Rishikim: " +
          esc(
            st.review
              .slice(-3)
              .map(function (r) {
                return r.topic;
              })
              .join(", ")
          ) +
          "</p>"
        : "")
    );
  }

  function pageRef() {
    return (
      "<h1>Fletë referimi</h1>" +
      '<div class="grid g2"><article class="card"><h2>Bazat</h2><p>Binar=2 · Oktal=8 · Decimal=10 · Hex=16</p></article>' +
      '<article class="card"><h2>Binar ↔ Hex</h2><p>4 bite = 1 shifër hex</p>' +
      why("group4") +
      "</article>" +
      '<article class="card"><h2>Binar ↔ Oktal</h2><p>3 bite = 1 shifër oktale</p>' +
      why("group3") +
      "</article>" +
      '<article class="card"><h2>1\'s / 2\'s</h2><p>1\'s: inverto. 2\'s: 1\'s + 1.</p>' +
      why("twos") +
      "</article>" +
      '<article class="card"><h2>Mbledhja binare</h2><p>0+0=0 · 0+1=1 · 1+0=1 · 1+1=0 bartje 1</p>' +
      why("carry2") +
      "</article>" +
      '<article class="card"><h2>Zbritja binare</h2><p>0−1 = 1 me huazim. A&lt;B ⇒ −(B−A)</p></article>' +
      '<article class="card"><h2>Hex shifra</h2><p>A=10 B=11 C=12 D=13 E=14 F=15</p></article>' +
      '<article class="card"><h2>FP</h2><p>Mbledh/zbres: barazo E. Shumëzo: M×M, E+E. Pjesëto: M/M, E−E.</p>' +
      why("fpAlign") +
      "</article></div>" +
      "<p><a class=\"btn\" href=\"#/flash\">Karta memorizimi</a> · <a class=\"btn\" href=\"#/tests\">Testet e motorit</a></p>"
    );
  }
  function pageFlash() {
    var i = S.get().flash.i || 0;
    var c = C.FLASH[i % C.FLASH.length];
    return (
      "<h1>Karta</h1><article class=\"card flash\" data-act=\"flip\" id=\"flash-c\">" +
      (ui.flashFront !== false ? esc(c.q) : esc(c.a)) +
      "</article>" +
      '<div class="row"><button class="btn" data-act="flashp">E mëparshme</button><button class="btn primary" data-act="flip">Kthe</button><button class="btn" data-act="flashn">Tjetra</button></div>' +
      "<p class=\"muted\">" +
      (i + 1) +
      " / " +
      C.FLASH.length +
      "</p>"
    );
  }
  function pageTests() {
    var t = M.runSelfTests();
    return (
      "<h1>Testet e motorit</h1><p>" +
      (t.passed ? "Të gjitha kontrollimet kaluan." : "Ka dështime:") +
      "</p><ul>" +
      (t.fails || []).map(function (f) {
        return "<li class=\"mono\">" + esc(f) + "</li>";
      }).join("") +
      "</ul>"
    );
  }

  function render() {
    setMenu(false);
    applyTheme();
    drawSidebar();
    var r = parseRoute();
    var p0 = r.parts[0] || "";
    var html = "";
    if (!p0) html = pageDash();
    else if (p0 === "learn") html = pageLearn();
    else if (p0 === "lesson") html = pageLesson(r.parts[1]);
    else if (p0 === "conversions") html = pageConversions();
    else if (p0 === "conv") html = pageConvPair(r.parts[1], r.parts[2]);
    else if (p0 === "converter") html = pageConverter();
    else if (p0 === "teach") html = pageTeach();
    else if (p0 === "arithmetic") html = pageArith();
    else if (p0 === "complements") html = pageComplements();
    else if (p0 === "signed") html = pageSigned();
    else if (p0 === "floating") html = pageFP();
    else if (p0 === "practice") html = pagePractice(r.parts[1]);
    else if (p0 === "quiz") html = pageQuiz();
    else if (p0 === "exam") html = pageExam();
    else if (p0 === "progress") html = pageProgress();
    else if (p0 === "reference") html = pageRef();
    else if (p0 === "flash") html = pageFlash();
    else if (p0 === "tests") html = pageTests();
    else html = pageDash();
    view.innerHTML = html;
    if (p0 === "practice") newPractice();
    var resetBtn = document.querySelector("[data-act=colreset]");
    if (resetBtn && document.getElementById("col-box") && document.getElementById("ca")) {
      document.getElementById("col-box").innerHTML = startCol(
        document.getElementById("ca").value,
        document.getElementById("cb").value,
        Number(resetBtn.getAttribute("data-base") || 2),
        resetBtn.getAttribute("data-op") || "add"
      );
    }
    if (p0 === "converter") {
      var n = document.getElementById("u-n");
      if (n) n.addEventListener("input", liveAll);
      liveAll();
    }
    var gin = document.getElementById("gr-in");
    if (gin) {
      gin.addEventListener("input", function () {
        document.getElementById("gr-out").innerHTML = liveGroup(gin.value, Number(gin.getAttribute("data-size")));
      });
    }
    overlay.innerHTML = S.get().onboarded ? "" : onboardHTML();
    wrapTables(view);
    S.touchStreak();
  }

  function liveAll() {
    var n = document.getElementById("u-n");
    var f = document.getElementById("u-from");
    var box = document.getElementById("u-live");
    if (!n || !f || !box) return;
    var all = M.convertAll(n.value, Number(f.value));
    box.innerHTML =
      '<div class="live-grid">' +
      "<span>Decimal</span><span class=\"v dec\">" +
      esc(all[10]) +
      "</span><span>Binar</span><span class=\"v bin\">" +
      esc(all[2]) +
      "</span><span>Oktal</span><span class=\"v oct\">" +
      esc(all[8]) +
      "</span><span>Hex</span><span class=\"v hex\">" +
      esc(all[16]) +
      "</span></div>";
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    var st = S.get();

    if (act === "menu") setMenu(!sidebar.classList.contains("open"));
    if (act === "theme") {
      S.setTheme(st.theme === "dark" ? "light" : "dark");
      applyTheme();
      drawSidebar();
    }
    if (act === "onboard") {
      S.onboard(t.getAttribute("data-id"));
      overlay.innerHTML = "";
      if (t.getAttribute("data-route")) go(t.getAttribute("data-route"));
      else if (t.getAttribute("data-lesson")) go("#/lesson/" + t.getAttribute("data-lesson"));
      else render();
    }
    if (act === "why") {
      var box = t.nextElementSibling;
      if (box) {
        box.hidden = !box.hidden;
        box.textContent = t.getAttribute("data-why") || "";
      }
    }
    if (act === "obj") S.markObjective(t.getAttribute("data-lesson"), t.getAttribute("data-obj"));
    if (act === "check") {
      var inp = document.getElementById(t.getAttribute("data-input"));
      var want = t.getAttribute("data-ans");
      var got = inp ? inp.value : "";
      var ok = String(got).trim().toLowerCase().replace(/\s/g, "") === String(want).trim().toLowerCase().replace(/\s/g, "") || M.equal(got, want, 2) || M.equal(got, want, 8) || M.equal(got, want, 10) || M.equal(got, want, 16);
      var fb = document.getElementById(t.getAttribute("data-input") + "-fb");
      var miss = M.analyzeMistake(got, want, {});
      if (fb) fb.innerHTML = ok ? '<span class="feedback ok">Saktë.</span>' : '<span class="feedback bad">' + esc(miss) + "</span>";
      if (ok) S.markObjective(t.getAttribute("data-lesson"), t.getAttribute("data-obj"));
      else S.recordPractice(t.getAttribute("data-lesson"), false);
    }
    if (act === "hint") {
      var n = Number(t.getAttribute("data-n") || 0) + 1;
      t.setAttribute("data-n", String(n));
      var msg = t.getAttribute("data-h" + Math.min(n, 4));
      alert(msg);
    }
    if (act === "miniquiz") {
      var L = C.lesson(t.getAttribute("data-lesson"));
      var good = true;
      (L.quiz || []).forEach(function (q, i) {
        var sel = document.querySelector('input[name="' + L.id + "-q" + i + '"]:checked');
        if (!sel || Number(sel.value) !== q.a) good = false;
      });
      var el = document.getElementById("mq-" + L.id);
      if (el) el.innerHTML = good ? '<p class="feedback ok">Të 4 objektivat: mini-kuizi u kalua.</p>' : '<p class="feedback bad">Rishiko opsionet. Ndihma nuk jepet këtu — kthehu te rregulli.</p>';
      if (good) S.markObjective(L.id, "quiz");
    }
    if (act === "togbit") {
      var wrap = document.getElementById("bitw");
      var bits = wrap.getAttribute("data-bits").replace(/\./g, "").split("");
      var i = Number(t.getAttribute("data-i"));
      bits[i] = bits[i] === "1" ? "0" : "1";
      var s = bits.join("");
      wrap.setAttribute("data-bits", s);
      wrap.innerHTML = renderBits(s);
    }
    if (act === "weights") {
      document.getElementById("w-out").innerHTML = weightHTML(document.getElementById("w-val").value, document.getElementById("w-base").value);
    }
    if (act === "wcell") {
      var Lsn = C.lesson((parseRoute().parts[1] || "binary"));
      var val = (document.getElementById("w-val") || { value: (Lsn.demo || {}).value || "1011" }).value;
      var base = Number((document.getElementById("w-base") || { value: 2 }).value);
      var terms = M.expansion(M.parse(val, base));
      var tm = terms[Number(t.getAttribute("data-i"))];
      document.querySelectorAll(".weight-cell").forEach(function (c) {
        c.classList.remove("active");
      });
      t.classList.add("active");
      document.getElementById("w-detail").textContent = "Shifra " + tm.digit + " · pesha " + tm.weight + " · kontributi " + tm.contribution;
    }
    if (act === "runconv") {
      var v = document.getElementById("cv-in").value;
      document.getElementById("cv-out").innerHTML = stepsHTML(M.convert(v, Number(t.getAttribute("data-from")), Number(t.getAttribute("data-to"))), Number(t.getAttribute("data-from")), Number(t.getAttribute("data-to")));
    }
    if (act === "via") {
      document.getElementById("vh-out").innerHTML = stepsHTML(M.convert(document.getElementById("vh-in").value, Number(t.getAttribute("data-from")), Number(t.getAttribute("data-to"))));
    }
    if (act === "uconv") {
      var from = Number(document.getElementById("u-from").value);
      var to = Number(document.getElementById("u-to").value);
      var num = document.getElementById("u-n").value;
      document.getElementById("u-out").innerHTML = stepsHTML(M.convert(num, from, to), from, to);
      liveAll();
    }
    if (act === "upractice") {
      go("#/practice/" + document.getElementById("u-from").value + "->" + document.getElementById("u-to").value);
    }
    if (act === "colreset") {
      document.getElementById("col-box").innerHTML = startCol(document.getElementById("ca").value, document.getElementById("cb").value, Number(t.getAttribute("data-base")), t.getAttribute("data-op"));
    }
    if (act === "colnext" && ui.col) {
      ui.col.i = Math.min(ui.col.i + 1, ui.col.res.columns.length);
      document.getElementById("col-box").innerHTML = colView();
    }
    if (act === "colundo" && ui.col) {
      ui.col.i = Math.max(0, ui.col.i - 1);
      document.getElementById("col-box").innerHTML = colView();
    }
    if (act === "colall" && ui.col) {
      ui.col.i = ui.col.res.columns.length;
      document.getElementById("col-box").innerHTML = colView();
    }
    if (act === "arithrun") {
      var fn = { add: M.add, sub: M.subtract, mul: M.multiply, div: M.divide }[t.getAttribute("data-op")];
      var rr = fn(document.getElementById("as-a").value, document.getElementById("as-b").value, Number(t.getAttribute("data-base")));
      document.getElementById("as-out").innerHTML =
        '<ol class="steps">' +
        rr.steps.map(function (s) {
          return "<li>" + esc(s) + "</li>";
        }).join("") +
        '</ol><p class="formula">' +
        esc(rr.result) +
        "</p>";
    }
    if (act === "onesbit") {
      var src = document.getElementById("ones-in");
      var arr = src.value.split("");
      var ii = Number(t.getAttribute("data-i"));
      arr[ii] = arr[ii] === "1" ? "0" : "1";
      src.value = arr.join("");
      document.getElementById("ones-bits").innerHTML = onesBits(src.value);
    }
    if (act === "twosrun") {
      var tw = M.twosComplement(document.getElementById("tw-in").value);
      document.getElementById("tw-out").innerHTML = tw.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("");
    }
    if (act === "twossub") {
      var ts = M.subtractByComplement(document.getElementById("ts-a").value, document.getElementById("ts-b").value, 2, "b");
      document.getElementById("ts-out").innerHTML = ts.steps.map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("");
    }
    if (act === "signed") {
      var sv = Number(document.getElementById("sg-v").value);
      var sw = Number(document.getElementById("sg-w").value);
      var m = t.getAttribute("data-m");
      var pos = M.signedBits(sv, sw, m);
      var neg = M.signedBits(-sv, sw, m);
      document.getElementById("sg-out").innerHTML =
        "<p>+" + sv + ' = <span class="mono">' + pos.bits + "</span></p><p>−" + sv + ' = <span class="mono">' + neg.bits + "</span></p><ol class=\"steps\">" +
        neg.steps.map(function (s) {
          return "<li>" + esc(s) + "</li>";
        }).join("") +
        "</ol>";
    }
    if (act === "fprun") {
      var op = t.getAttribute("data-op");
      var fn2 = { "fp-add": M.fpAdd, "fp-sub": M.fpSub, "fp-mul": M.fpMul, "fp-div": M.fpDiv }[op];
      var fr = fn2(document.getElementById("fp-m1").value, document.getElementById("fp-e1").value, document.getElementById("fp-m2").value, document.getElementById("fp-e2").value);
      document.getElementById("fp-out").innerHTML =
        '<ol class="steps">' +
        fr.steps.map(function (s) {
          return "<li>" + esc(s) + "</li>";
        }).join("") +
        '</ol><p class="formula">' +
        esc(fr.display) +
        "</p>";
    }
    if (act === "prnew") newPractice();
    if (act === "prcheck") practiceCheck();
    if (act === "prhint") {
      var pn = Number(t.getAttribute("data-n")) + 1;
      t.setAttribute("data-n", String(pn));
      var hints = ["Mendoni bazën dhe rregullin.", "Cila operacion? Pjesëtim, grupim, invertim…", "Bëni hapin e parë si në leksion.", "Përgjigja: " + (ui.practice && ui.practice.answer)];
      alert(hints[Math.min(pn, 4) - 1]);
    }
    if (act === "qzstart") startQuiz(false);
    if (act === "examstart") {
      startQuiz(true);
      var mins = Number(document.getElementById("ex-t").value) || 15;
      var end = Date.now() + mins * 60000;
      clearInterval(ui.timer);
      ui.timer = setInterval(function () {
        var left = end - Date.now();
        var el = document.getElementById("ex-timer");
        if (!el) return clearInterval(ui.timer);
        if (left <= 0) {
          if (ui.quiz) ui.quiz.i = ui.quiz.qs.length;
          renderQuizQ();
          clearInterval(ui.timer);
          el.textContent = "Koha mbaroi.";
          return;
        }
        el.textContent = Math.ceil(left / 1000) + " s";
      }, 250);
    }
    if (act === "qznext" && ui.quiz) {
      ui.quiz.answers[ui.quiz.i] = (document.getElementById("qz-a") || {}).value || "";
      ui.quiz.times[ui.quiz.i] = Date.now() - ui.quiz.qStart;
      ui.quiz.i += 1;
      renderQuizQ();
    }
    if (act === "flip") {
      ui.flashFront = !ui.flashFront;
      var card = document.getElementById("flash-c");
      var fi = S.get().flash.i || 0;
      var fc = C.FLASH[fi % C.FLASH.length];
      if (card) card.textContent = ui.flashFront ? fc.q : fc.a;
    }
    if (act === "flashn") {
      st.flash.i = (st.flash.i || 0) + 1;
      S.save();
      ui.flashFront = true;
      render();
    }
    if (act === "flashp") {
      st.flash.i = Math.max(0, (st.flash.i || 0) - 1);
      S.save();
      ui.flashFront = true;
      render();
    }
    if (act === "daily") {
      var p = dailyChallenge();
      var a = document.getElementById("daily-in").value;
      var okd = M.equal(a, p.answer, p.to || p.base || 10) || String(a).toUpperCase() === String(p.answer).toUpperCase();
      document.getElementById("daily-fb").innerHTML = okd
        ? '<p class="feedback ok">Saktë. +20 XP</p>'
        : '<p class="feedback bad">' + esc(M.analyzeMistake(a, p.answer, { base: p.to || 10 })) + "</p><p>E saktë: " + esc(p.answer) + "</p>";
      if (okd) {
        S.addXP(20);
        st.daily = { date: S.today(), done: true };
        S.save();
      }
    }
    if (act === "teach") {
      if (t.getAttribute("data-v") === "div") {
        ui.teach.phase = "div";
        ui.teach.cur = 45;
        ui.teach.remainders = [];
      } else {
        alert("Për pjesën e plotë decimal → binar pjesëtojmë me 2, nuk " + t.textContent.trim().toLowerCase() + ".");
        return;
      }
      document.getElementById("teach-box").innerHTML = teachStep();
    }
    if (act === "teachdiv") {
      var raw = (document.getElementById("teach-in") || {}).value || "";
      var m = raw.match(/(\d+)\s*(r|mbetje|,)?\s*(\d)/i);
      var cur = ui.teach.cur;
      var q = Math.floor(cur / 2);
      var rem = cur % 2;
      var fb = document.getElementById("teach-fb");
      if (!m || Number(m[1]) !== q || Number(m[3]) !== rem) {
        fb.innerHTML = '<span class="feedback bad">Kontrollo: ' + cur + " ÷ 2 = " + q + " mbetje " + rem + ".</span>";
        return;
      }
      ui.teach.remainders.push(rem);
      ui.teach.cur = q;
      document.getElementById("teach-box").innerHTML = teachStep();
    }
    if (act === "teachreset") {
      ui.teach = { n: 45, remainders: [], phase: "method" };
      document.getElementById("teach-box").innerHTML = teachStep();
    }
    wrapTables(view);
  });

  if (scrim) {
    scrim.addEventListener("click", function () {
      setMenu(false);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  window.addEventListener("hashchange", render);
  applyTheme();
  render();
})();
