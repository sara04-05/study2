/* Gjenerues pyetjesh / ushtrimesh — përdor SN.math, pa përgjigje të hardkoduara. */
(function (global) {
  "use strict";

  var M = null;
  function math() {
    return M || (M = global.SN.math);
  }

  var TOPICS = [
    { id: "systems", label: "Sistemet numerike" },
    { id: "binary", label: "Binar" },
    { id: "decimal", label: "Decimal" },
    { id: "octal", label: "Oktal" },
    { id: "hex", label: "Heksadecimal" },
    { id: "dec-bin", label: "Decimal ↔ Binar" },
    { id: "dec-oct", label: "Decimal ↔ Oktal" },
    { id: "dec-hex", label: "Decimal ↔ Heksadecimal" },
    { id: "bin-oct", label: "Binar ↔ Oktal" },
    { id: "bin-hex", label: "Binar ↔ Heksadecimal" },
    { id: "oct-hex", label: "Oktal ↔ Heksadecimal" },
    { id: "bin-add", label: "Mbledhja binare" },
    { id: "bin-sub", label: "Zbritja binare" },
    { id: "bin-mul", label: "Shumëzimi binar" },
    { id: "bin-div", label: "Pjesëtimi binar" },
    { id: "hex-add", label: "Mbledhja heksadecimale" },
    { id: "hex-sub", label: "Zbritja heksadecimale" },
    { id: "oct-add", label: "Mbledhja oktale" },
    { id: "b-comp", label: "B-komplementi" },
    { id: "bm1", label: "(B−1)-komplementi" },
    { id: "ones", label: "Komplementi i parë (1's)" },
    { id: "twos", label: "Komplementi i dytë (2's)" },
    { id: "comp-sub", label: "Zbritja me komplemente" },
    { id: "sign-mag", label: "Shenjë-madhësi" },
    { id: "signed-ones", label: "1's me shenjë" },
    { id: "signed-twos", label: "2's me shenjë" },
    { id: "fp", label: "Floating-point" },
    { id: "mixed", label: "Kuiz i përzier" },
  ];

  var PRACTICE_KINDS = [
    ["convert", "Konvertim rastësor"],
    ["dec-bin", "Decimal ↔ binar"],
    ["dec-oct", "Decimal ↔ oktal"],
    ["dec-hex", "Decimal ↔ hex"],
    ["bin-oct", "Binar ↔ oktal"],
    ["bin-hex", "Binar ↔ hex"],
    ["oct-hex", "Oktal ↔ hex"],
    ["2->10", "Binar → decimal"],
    ["10->2", "Decimal → binar"],
    ["2->8", "Binar → oktal"],
    ["8->2", "Oktal → binar"],
    ["2->16", "Binar → hex"],
    ["16->2", "Hex → binar"],
    ["10->8", "Decimal → oktal"],
    ["8->10", "Oktal → decimal"],
    ["10->16", "Decimal → hex"],
    ["16->10", "Hex → decimal"],
    ["8->16", "Oktal → hex"],
    ["16->8", "Hex → oktal"],
    ["bin-add", "Mbledhje binare"],
    ["bin-sub", "Zbritje binare"],
    ["bin-mul", "Shumëzim binar"],
    ["bin-div", "Pjesëtim binar"],
    ["hex-add", "Mbledhje hex"],
    ["hex-sub", "Zbritje hex"],
    ["oct-add", "Mbledhje oktale"],
    ["ones", "1's complement"],
    ["twos", "2's complement"],
    ["b-comp", "B-komplementi"],
    ["bm1", "(B−1)-komplementi"],
    ["comp-sub", "Zbritje me 2's"],
    ["sign-mag", "Shenjë-madhësi"],
    ["signed-ones", "1's me shenjë"],
    ["signed-twos", "2's me shenjë"],
    ["signed", "Numra me shenjë"],
    ["fp", "Floating-point"],
    ["fp-add", "FP mbledhje"],
    ["fp-sub", "FP zbritje"],
    ["fp-mul", "FP shumëzim"],
    ["fp-div", "FP pjesëtim"],
    ["mixed", "Të përziera"],
  ];

  var LESSON_TOPIC = {
    fundamentals: "systems",
    "number-systems": "systems",
    weighted: "systems",
    decimal: "decimal",
    binary: "binary",
    octal: "octal",
    hex: "hex",
    "dec-bin-int": "10->2",
    "dec-bin-frac": "10->2",
    "bin-dec": "2->10",
    "dec-hex": "10->16",
    "dec-oct": "10->8",
    "bin-hex": "2->16",
    "bin-oct": "2->8",
    "oct-hex": "8->16",
    "bin-add": "bin-add",
    "bin-sub": "bin-sub",
    "bin-mul": "bin-mul",
    "bin-div": "bin-div",
    "hex-arith": "hex-add",
    "oct-arith": "oct-add",
    "complements-intro": "twos",
    ones: "ones",
    twos: "twos",
    "twos-sub": "comp-sub",
    "bm1-sub": "bm1",
    "signed-intro": "signed",
    "sign-mag": "sign-mag",
    "signed-ones": "signed-ones",
    "signed-twos": "signed-twos",
    "signed-practice": "signed-twos",
    "fp-intro": "fp",
    "fp-add": "fp-add",
    "fp-sub": "fp-sub",
    "fp-mul": "fp-mul",
    "fp-div": "fp-div",
  };

  var FLASH_FILTERS = [
    { id: "all", label: "Të gjitha" },
    { id: "binary", label: "Binar" },
    { id: "decimal", label: "Decimal" },
    { id: "octal", label: "Oktal" },
    { id: "hex", label: "Heksadecimal" },
    { id: "conversions", label: "Konvertime" },
    { id: "arithmetic", label: "Aritmetikë" },
    { id: "complements", label: "Komplemente" },
    { id: "signed", label: "Numra me shenjë" },
    { id: "fp", label: "Floating point" },
  ];

  function shuffle(a) {
    a = a.slice();
    var i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function uniq(arr) {
    var seen = {};
    return arr.filter(function (x) {
      var k = String(x).toUpperCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  function reverseDigits(s) {
    var p = String(s).split(".");
    var r = p[0].split("").reverse().join("").replace(/^0+(?=\d)/, "") || "0";
    if (p[1]) r += "." + p[1].split("").reverse().join("");
    return r;
  }

  function bump(s, base) {
    var m = math();
    var p = m.parse(s, base || 10);
    if (!p.valid) return s + "1";
    var add = m.add(m.format(p), "1", base || 10);
    return add.result;
  }

  function answerBase(p) {
    if (p.to) return p.to;
    if (p.base) return p.base;
    if (p.kind === "fp") return 2;
    return 10;
  }

  function hintsFor(p, difficulty) {
    var exam = difficulty === "exam";
    var k = p.kind || p.topic || "";
    var h1 = "Kujto rregullin e kësaj teme, jo përgjigjen përmendësh.";
    var h2 = "Zgjidh me algoritmin e leksionit, hap pas hapi.";
    var h3 = "Bëj vetëm hapin e parë, pastaj vazhdo.";
    var h4 = "Krahaso pjesën e plotë me thyesoren; mos i përzier.";
    if (k === "convert") {
      h1 = "Çdo bazë ka shifrat 0 … B−1. Vlera = shifër × B^pozicion.";
      if (p.from === 10) h2 = "Pjesa e plotë: pjesëto përsëritur me " + p.to + ". Pjesa thyesore: shumëzo përsëritur me " + p.to + ".";
      else if (p.to === 10) h2 = "Zgjero sipas peshave: çdo shifër × baza^pozicioni, pastaj mblidh.";
      else if (p.from === 2 && p.to === 16) h2 = "Grupo nga 4 bite (16 = 2⁴).";
      else if (p.from === 2 && p.to === 8) h2 = "Grupo nga 3 bite (8 = 2³).";
      else if ((p.from === 8 && p.to === 16) || (p.from === 16 && p.to === 8)) h2 = "Kalo nëpër binar si ndërmjetës.";
      else h2 = "Konverto fillimisht në decimal, pastaj në bazën e synuar.";
      if (p.from === 10 && p.steps && p.steps.intSteps && p.steps.intSteps[0]) {
        h3 = "Hapi i parë: " + p.question.split(".")[0] + " ÷ " + p.to + " — cila mbetje?";
      } else if (p.to === 10 && p.steps && p.steps.expansion && p.steps.expansion[0]) {
        h3 = "Hapi i parë: shifra më e majtë × pesha e saj.";
      } else if (p.steps && p.steps.groups && p.steps.groups[0]) {
        h3 = "Hapi i parë: grupi i parë i biteve = " + p.steps.groups[0].bits + ".";
      }
      h4 = "Mbetjet e pjesëtimit lexohen nga poshtë lart (MSB është mbetja e fundit).";
    }
    if (k === "add") {
      h1 = "Në bazën B, kur kolona arrin B, shkruaj 0 dhe bart 1.";
      h2 = p.base === 2 ? "Rregulli binar: 0+0=0, 0+1=1, 1+1=0 bartje 1, 1+1+1=1 bartje 1." : "Mblidh kolonë-kolonë nga e djathta, duke bartur kur shuma ≥ baza.";
      h3 = "Fillo nga LSB (e djathta). " + (p.a && p.b ? "Kolona e parë: " + String(p.a).slice(-1) + " + " + String(p.b).slice(-1) + "." : "");
      h4 = "Mos harro bartjen e kolonës së mëparshme.";
    }
    if (k === "sub") {
      h1 = "Nëse shifra e sipërme është më e vogël, huazo nga e majta.";
      h2 = p.base === 2 ? "Në binar, huazimi shton 2 në kolonën aktuale." : "Huazimi shton B njësi në kolonën aktuale.";
      h3 = "Krahaso operandët: nëse A < B, rezultati është negativ: −(B−A).";
      h4 = "Kontrollo çdo kolonë ku ke huazuar — ajo e majta zvogëlohet me 1.";
    }
    if (k === "mul") {
      h1 = "Shumëzimi binar është mbledhje e zhvendosur: 0 e anashkalon rreshtin, 1 e kopjon.";
      h2 = "Shumëzo me LSB të shumëzuesit së pari, pastaj zhvendos majtas për çdo bit tjetër.";
      h3 = "Bit i parë i shumëzuesit " + (p.b || "") + " vendos rreshtin e parë.";
      h4 = "Mblidh rreshtat e pjesshëm si mbledhje binare.";
    }
    if (k === "div") {
      h1 = "Pjesëtimi binar është si ai decimal: krahason, zbret, sjell bitin tjetër.";
      h2 = "Gjej sa herë pjesëtuesi hyn te pjesa aktuale (0 ose 1 në binar).";
      h3 = "Hapi i parë: a e kalon pjesëtuesi " + (p.b || "") + " pjesën e majtë të " + (p.a || "") + "?";
      h4 = "Mos harro pikën nëse ka pjesë thyesore.";
    }
    if (k === "ones" || p.topic === "bm1") {
      h1 = "Komplementi i parë / (B−1): çdo shifër d bëhet (B−1)−d.";
      h2 = "Për binar: inverto çdo bit (0↔1). Mos shto 1.";
      h3 = "Fillo nga LSB: biti i parë i " + (p.question || "") + " invertohet.";
      h4 = "Nëse ke të njëjtin string, ke harruar invertimin. Nëse ke +1, ke bërë 2's.";
    }
    if (k === "twos" || p.topic === "b-comp") {
      h1 = "B-komplementi = (B−1)-komplementi + 1. Për binar: 2's = 1's + 1.";
      h2 = "1) Inverto të gjitha bitet. 2) Shto 1.";
      h3 = "1's i " + (p.original || p.question || "") + " merret me invertim.";
      h4 = "Nëse përgjigja jote është invertimi pa +1, ke ndalur te 1's.";
    }
    if (k === "comp-sub") {
      h1 = "A − B me 2's = A + (2's i B), pastaj hidh bartjen extra.";
      h2 = "Barazo gjerësinë, gjej 2's e zbritësit, mbledh, interpreto bartjen.";
      h3 = "Hapi 1: 2's i operandit të dytë.";
      h4 = "Te 2's bartja extra HIDHET; te 1's ajo KTHEHET (end-around).";
    }
    if (k === "signed") {
      h1 = "MSB është biti i shenjës: 0 pozitiv, 1 negativ.";
      h2 =
        p.method === "sign-magnitude"
          ? "Shenjë-madhësi: vetëm MSB ndryshon; madhësia mbetet e njëjtë."
          : p.method === "ones"
          ? "1's me shenjë: inverto të gjitha bitet e pozitivit."
          : "2's me shenjë: inverto pastaj shto 1.";
      h3 = "Shkruaj së pari +" + (p.mag || "") + " me " + (p.width || "") + " bite, pastaj kodo negativin.";
      h4 = "Mos harro padding-un majtas me 0 për gjerësi fikse.";
    }
    if (k === "fp") {
      h1 = "N = M × 2^E. Operacionet veprojnë mbi mantisa dhe eksponentë veç e veç.";
      h2 =
        (p.topic === "fp-mul" && "Shumëzo mantisat, mblidh eksponentët.") ||
        (p.topic === "fp-div" && "Pjesëto mantisat, zbres eksponentët.") ||
        "Barazo eksponentët (zhvendos mantisën e E më të vogël djathtas), pastaj mblidh/zbres mantisat.";
      h3 = "Krahaso E1 dhe E2. Zhvendos atë me E më të vogël.";
      h4 = "Zhvendosja djathtas e mantisës rrit eksponentin efektiv pa ndryshuar vlerën.";
    }
    if (exam) {
      h1 = "Mendohu si në provim: cili algoritëm, cilat hapa, pa tabela të gatshme.";
      h2 = "Minimalisht: identifikoni operacionin dhe bazën.";
    }
    return [h1, h2, h3, h4];
  }

  function wrapBase(p) {
    p.topic = p.topic || p.kind || "convert";
    p.checkBase = answerBase(p);
    p.hints = p.hints || hintsFor(p);
    return p;
  }

  function makeMcq(p) {
    var m = math();
    var base = answerBase(p);
    var correct = String(p.answer);
    var opts = [correct];
    var rev = reverseDigits(correct);
    if (rev !== correct) opts.push(rev);
    try {
      opts.push(bump(correct, base));
    } catch (e) {}
    if (p.from && p.to && p.question) {
      var other = p.to === 10 ? 16 : 10;
      if (other !== p.from) opts.push(m.convert(p.question, p.from, other).output);
    }
    if (p.kind === "twos" && p.original) opts.push(m.onesComplement(p.original).bm1);
    if (p.kind === "ones" && p.original) opts.push(p.original);
    while (opts.length < 4) opts.push(correct + String(opts.length));
    opts = uniq(opts).filter(Boolean).slice(0, 6);
    if (opts.length < 2) opts.push(correct + "0");
    opts = shuffle(opts).slice(0, 4);
    if (opts.indexOf(correct) < 0) opts[0] = correct;
    opts = shuffle(opts);
    p.type = "mcq";
    p.options = opts;
    return p;
  }

  function makeTf(p) {
    var m = math();
    var truth = Math.random() < 0.5;
    var shown = String(p.answer);
    if (!truth) {
      shown = reverseDigits(shown);
      if (shown === String(p.answer)) shown = bump(shown, answerBase(p));
    }
    var stmt = p.prompt.replace(/\s*=\s*\?$/, "") + "  ⇒  " + shown;
    if (p.kind === "convert") stmt = p.question + m.sub(p.from) + " = " + shown + m.sub(p.to) + ".";
    else if (p.kind === "add" || p.kind === "sub" || p.kind === "mul" || p.kind === "div") stmt = p.prompt.replace("= ?", "= " + shown);
    p.type = "tf";
    p.statement = stmt;
    p.prompt = stmt + "  E vërtetë apo e gabuar?";
    p.tfTruth = truth;
    p.answer = truth ? "true" : "false";
    p.checkBase = 10;
    p.options = ["true", "false"];
    return p;
  }

  function makeChoose(diff) {
    var m = math();
    var froms = [2, 8, 10, 16];
    var from = froms[m.randInt(0, 3)];
    var n = m.randomNumber(from, diff === "easy" ? "easy" : diff);
    if (String(n).indexOf(".") >= 0 && diff === "easy") n = n.split(".")[0];
    var tos = froms.filter(function (b) {
      return b !== from;
    });
    var correctTo = tos[m.randInt(0, tos.length - 1)];
    var correctVal = m.convert(n, from, correctTo).output;
    var correct = correctVal + m.sub(correctTo);
    var opts = [correct];
    tos.forEach(function (to) {
      if (to === correctTo) return;
      var bogusInt = Number(m.convert(n.split(".")[0], from, 10).output) + m.randInt(1, 7);
      if (!isFinite(bogusInt) || bogusInt < 1) bogusInt = m.randInt(8, 40);
      var bogus = m.convert(String(Math.floor(Math.abs(bogusInt))), 10, to).output + m.sub(to);
      opts.push(bogus);
    });
    var extra = reverseDigits(correctVal) + m.sub(correctTo);
    if (opts.indexOf(extra) < 0) opts.push(extra);
    opts = shuffle(uniq(opts)).slice(0, 4);
    if (opts.indexOf(correct) < 0) {
      opts[opts.length - 1] = correct;
      opts = shuffle(opts);
    }
    return wrapBase({
      kind: "convert",
      topic: from + "->" + correctTo,
      type: "choose",
      from: from,
      to: correctTo,
      question: n,
      prompt: "Cila është konvertimi i saktë i " + n + m.sub(from) + "?",
      options: opts,
      answer: correct,
      answerValue: correctVal,
      steps: m.convert(n, from, correctTo),
      checkBase: correctTo,
    });
  }

  function makeStep(diff) {
    var m = math();
    var easy = diff === "easy";
    var v = easy ? m.randInt(11, 45) : diff === "medium" ? m.randInt(25, 90) : m.randInt(47, 180);
    var conv = m.convert(String(v), 10, 2);
    var parts = [];
    (conv.intSteps || []).forEach(function (s, i) {
      parts.push({
        prompt:
          (i === 0 ? "Konverto " + v + "₁₀ në binar.\n" : "") +
          "Sa është mbetja kur " +
          s.dividend +
          " pjesëtohet me 2?",
        answer: String(s.remainderValue),
        checkBase: 10,
      });
    });
    parts.push({
      prompt: "Tani lexo mbetjet nga poshtë lart. Cili është numri binar i " + v + "₁₀?",
      answer: conv.output,
      checkBase: 2,
    });
    if (parts.length < 2) {
      parts = [
        {
          prompt: "Konverto " + v + "₁₀ në binar. Cila është mbetja e parë (" + v + " ÷ 2)?",
          answer: String(v % 2),
          checkBase: 10,
        },
      ];
    }
    return wrapBase({
      kind: "convert",
      topic: "10->2",
      type: "step",
      from: 10,
      to: 2,
      question: String(v),
      prompt: parts[0].prompt,
      answer: parts[0].answer,
      parts: parts,
      partI: 0,
      steps: conv,
      checkBase: 10,
    });
  }

  function pickType(kind, difficulty, exam) {
    if (exam) return ["input", "calc", "choose", "step"][math().randInt(0, difficulty === "exam" ? 2 : 3)];
    if (kind === "fp" || String(kind).indexOf("fp") === 0) return Math.random() < 0.5 ? "input" : "calc";
    if (kind === "systems") return ["mcq", "tf", "input"][math().randInt(0, 2)];
    var bag =
      difficulty === "easy"
        ? ["mcq", "mcq", "tf", "input", "choose"]
        : difficulty === "medium"
        ? ["input", "mcq", "calc", "choose", "tf", "step"]
        : ["input", "calc", "choose", "step", "mcq"];
    return bag[math().randInt(0, bag.length - 1)];
  }

  function generateQuestion(topic, difficulty) {
    var m = math();
    difficulty = difficulty || "medium";
    topic = topic || "mixed";
    var exam = difficulty === "exam";
    var type = pickType(topic, difficulty, exam);

    if (type === "choose" && (topic === "mixed" || topic === "systems" || String(topic).indexOf("<->") >= 0 || topic.indexOf("dec") === 0 || topic.indexOf("bin") === 0 || topic === "convert" || topic.indexOf("->") >= 0)) {
      var ch = makeChoose(difficulty);
      ch.hints = hintsFor(ch, difficulty);
      return ch;
    }
    if (type === "step" && (topic === "mixed" || topic === "dec-bin" || topic === "10->2" || topic === "decimal" || topic === "binary")) {
      var st = makeStep(difficulty);
      st.hints = hintsFor(st, difficulty);
      return st;
    }

    var p = wrapBase(m.randomProblem(topic, difficulty));
    if (type === "mcq") makeMcq(p);
    else if (type === "tf") makeTf(p);
    else if (type === "calc") {
      p.type = "calc";
    } else {
      p.type = "input";
    }
    p.hints = hintsFor(p, difficulty);
    p.difficulty = difficulty;
    return p;
  }

  function generateSet(topic, difficulty, n) {
    var qs = [];
    var i, q, key, seen = {};
    var guard = 0;
    while (qs.length < n && guard < n * 8) {
      guard++;
      q = generateQuestion(topic, difficulty);
      key = q.prompt + "|" + q.answer;
      if (seen[key]) continue;
      seen[key] = true;
      qs.push(q);
    }
    while (qs.length < n) qs.push(generateQuestion(topic, difficulty));
    return qs;
  }

  function checkAnswer(q, raw) {
    var m = math();
    var user = String(raw == null ? "" : raw).trim();
    var want = String(q.answer == null ? "" : q.answer);
    var base = q.checkBase || answerBase(q);
    var ok = false;
    if (q.type === "tf") {
      var u = user.toLowerCase();
      var truth = q.tfTruth === true || want === "true";
      ok = (u === "true" || u === "po" || u === "1" || u === "vërtetë" || u === "e vërtetë") === truth;
      if (u === "false" || u === "jo" || u === "0" || u === "gabuar" || u === "e gabuar") ok = !truth;
    } else if (q.type === "choose") {
      ok = user.toUpperCase() === want.toUpperCase();
      if (!ok && q.answerValue) ok = m.equal(user, q.answerValue, q.to || 10);
    } else if (q.type === "mcq") {
      ok = user.toUpperCase() === want.toUpperCase() || m.equal(user, want, base);
    } else {
      ok = m.equal(user, want, base) || user.toUpperCase() === want.toUpperCase();
      if (!ok && q.kind === "fp") {
        var nu = user.replace(/\s/g, "").toUpperCase();
        var nw = want.replace(/\s/g, "").toUpperCase();
        ok = nu === nw || nu.replace("×", "X") === nw.replace("×", "X");
      }
    }
    var miss = ok
      ? null
      : m.analyzeMistake(user, q.type === "tf" ? want : q.answerValue || want, {
          base: base,
          kind: q.kind,
          to: q.to,
          original: q.original || q.question,
        });
    return { ok: ok, user: user, want: want, miss: miss };
  }

  function currentPart(q) {
    if (q.type !== "step" || !q.parts) return q;
    return q.parts[q.partI || 0] || q;
  }

  global.SN = global.SN || {};
  global.SN.tutor = {
    TOPICS: TOPICS,
    PRACTICE_KINDS: PRACTICE_KINDS,
    LESSON_TOPIC: LESSON_TOPIC,
    FLASH_FILTERS: FLASH_FILTERS,
    shuffle: shuffle,
    generateQuestion: generateQuestion,
    generateSet: generateSet,
    generateExercise: function (kind, diff) {
      return wrapBase(math().randomProblem(kind || "convert", diff || "medium"));
    },
    checkAnswer: checkAnswer,
    currentPart: currentPart,
    hintsFor: hintsFor,
    topicLabel: function (id) {
      var i;
      for (i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i].label;
      for (i = 0; i < PRACTICE_KINDS.length; i++) if (PRACTICE_KINDS[i][0] === id) return PRACTICE_KINDS[i][1];
      return id;
    },
  };
})(window);
