/* Motor matematikor për sistemet numerike — pa hardcoded përgjigje. */
(function (global) {
  "use strict";

  var CHARS = "0123456789ABCDEF";

  function digitToChar(d) {
    return CHARS.charAt(d);
  }
  function charToDigit(c) {
    var i = CHARS.indexOf(String(c).toUpperCase());
    if (i < 0) throw new Error("Karakter i pavlefshëm: " + c);
    return i;
  }
  function stripLead(d) {
    var i = 0;
    while (i < d.length - 1 && d[i] === 0) i++;
    return d.slice(i);
  }
  function stripTrail(d) {
    var i = d.length;
    while (i > 0 && d[i - 1] === 0) i--;
    return d.slice(0, i);
  }
  function padLeft(d, w) {
    var a = d.slice();
    while (a.length < w) a.unshift(0);
    return a;
  }
  function padRight(d, w) {
    var a = d.slice();
    while (a.length < w) a.push(0);
    return a;
  }
  function powBig(base, exp) {
    var r = 1n;
    var b = BigInt(base);
    for (var i = 0; i < exp; i++) r *= b;
    return r;
  }
  function digitsToString(intD, fracD) {
    var intS = (intD.length ? intD : [0]).map(digitToChar).join("");
    var fracS = stripTrail(fracD || []).map(digitToChar).join("");
    return fracS ? intS + "." + fracS : intS;
  }
  function sub(base) {
    return { 2: "₂", 8: "₈", 10: "₁₀", 16: "₁₆" }[base] || "";
  }

  function parse(raw, base) {
    var cleaned = String(raw || "")
      .trim()
      .replace(/\s+/g, "")
      .replace(",", ".");
    var empty = { raw: raw, sign: 1, int: [0], frac: [], base: base, valid: false };
    if (!cleaned) return Object.assign(empty, { error: "Vendos një numër." });
    var sign = 1;
    if (cleaned.charAt(0) === "+") cleaned = cleaned.slice(1);
    else if (cleaned.charAt(0) === "-") {
      sign = -1;
      cleaned = cleaned.slice(1);
    }
    cleaned = cleaned.replace(/[₂₈₁₆]/g, "").replace(/_2$|_8$|_10$|_16$/i, "");
    var parts = cleaned.split(".");
    if (parts.length > 2) return Object.assign(empty, { error: "Më shumë se një pikë dhjetore." });
    var intStr = parts[0] === "" ? "0" : parts[0];
    var fracStr = parts[1] || "";
    try {
      var intD = stripLead(
        intStr.split("").map(function (c) {
          var d = charToDigit(c);
          if (d >= base) throw new Error("Shifra " + c.toUpperCase() + " nuk lejohet në bazën " + base + ".");
          return d;
        })
      );
      var fracD = stripTrail(
        fracStr.split("").map(function (c) {
          var d = charToDigit(c);
          if (d >= base) throw new Error("Shifra " + c.toUpperCase() + " nuk lejohet në bazën " + base + ".");
          return d;
        })
      );
      return { raw: raw, sign: sign, int: intD, frac: fracD, base: base, valid: true };
    } catch (e) {
      return Object.assign(empty, { error: e.message, sign: sign });
    }
  }

  function format(n) {
    var body = digitsToString(n.int, n.frac);
    return n.sign < 0 && body !== "0" ? "-" + body : body;
  }

  function equal(a, b, base) {
    var pa = parse(a, base);
    var pb = parse(b, base);
    if (!pa.valid || !pb.valid) return false;
    return format(pa).toUpperCase() === format(pb).toUpperCase();
  }

  function intToDec(digits, base) {
    var v = 0n;
    var b = BigInt(base);
    for (var i = 0; i < digits.length; i++) v = v * b + BigInt(digits[i]);
    return v;
  }

  function decToInt(value, base) {
    if (value < 0n) value = -value;
    if (value === 0n) return { digits: [0], steps: [] };
    var steps = [];
    var rem = [];
    var n = value;
    var b = BigInt(base);
    while (n > 0n) {
      var q = n / b;
      var r = Number(n % b);
      steps.push({
        dividend: n.toString(10),
        quotient: q.toString(10),
        remainder: digitToChar(r),
        remainderValue: r,
      });
      rem.push(r);
      n = q;
    }
    return { digits: rem.reverse(), steps: steps };
  }

  function fracToRat(frac, base) {
    var num = 0n;
    var b = BigInt(base);
    for (var i = 0; i < frac.length; i++) num = num * b + BigInt(frac[i]);
    return { num: num, den: powBig(base, frac.length) };
  }

  function ratToFrac(num, den, base, maxDigits) {
    maxDigits = maxDigits == null ? 16 : maxDigits;
    var digits = [];
    var steps = [];
    if (num === 0n || den === 0n) return { digits: digits, steps: steps };
    var b = BigInt(base);
    var n = num;
    var seen = {};
    for (var i = 0; i < maxDigits && n !== 0n; i++) {
      var key = n.toString();
      if (seen[key] != null) {
        steps.push({ repeatingFrom: seen[key] });
        break;
      }
      seen[key] = i;
      var before = n.toString() + "/" + den.toString();
      n = n * b;
      var digit = Number(n / den);
      n = n % den;
      digits.push(digit);
      steps.push({
        value: before,
        timesBase: base,
        product: digit + " + (" + n + "/" + den + ")",
        digit: digitToChar(digit),
        digitValue: digit,
        leftover: n === 0n ? "0" : n.toString() + "/" + den.toString(),
      });
    }
    return { digits: digits, steps: steps };
  }

  function toRational(p) {
    var intV = intToDec(p.int, p.base);
    if (!p.frac.length) return { num: intV * BigInt(p.sign), den: 1n };
    var fr = fracToRat(p.frac, p.base);
    var num = intV * fr.den + fr.num;
    return { num: num * BigInt(p.sign), den: fr.den };
  }

  function expansion(p) {
    var terms = [];
    var i, power, d;
    for (i = 0; i < p.int.length; i++) {
      power = p.int.length - 1 - i;
      d = p.int[i];
      terms.push({
        digit: digitToChar(d),
        power: power,
        weight: p.base + "^" + power,
        contribution: (BigInt(d) * powBig(p.base, power)).toString(10),
        active: d !== 0,
      });
    }
    for (i = 0; i < p.frac.length; i++) {
      d = p.frac[i];
      terms.push({
        digit: digitToChar(d),
        power: -(i + 1),
        weight: p.base + "^" + -(i + 1),
        contribution: d + "/" + powBig(p.base, i + 1).toString(),
        active: d !== 0,
      });
    }
    return terms;
  }

  function groupBits(intBits, fracBits, size) {
    var groups = [];
    var int = String(intBits).replace(/^0+/, "") || "0";
    while (int.length % size !== 0) int = "0" + int;
    var i, padded, value;
    for (i = 0; i < int.length; i += size) {
      padded = int.slice(i, i + size);
      value = parseInt(padded, 2);
      groups.push({ bits: padded, value: value, symbol: digitToChar(value), side: "int" });
    }
    if (fracBits && fracBits.length) {
      var frac = String(fracBits);
      while (frac.length % size !== 0) frac += "0";
      for (i = 0; i < frac.length; i += size) {
        padded = frac.slice(i, i + size);
        value = parseInt(padded, 2);
        groups.push({ bits: padded, value: value, symbol: digitToChar(value), side: "frac" });
      }
    }
    return groups;
  }

  function groupedConvert(input, from, to, size) {
    var p = parse(input, from);
    if (!p.valid) return { output: "", notes: [p.error], groups: [] };
    var groups, body, notes, intOut, fracOut, i, bits;
    if (from === 2) {
      groups = groupBits(p.int.map(String).join(""), p.frac.map(String).join(""), size);
      intOut = groups
        .filter(function (g) {
          return g.side === "int";
        })
        .map(function (g) {
          return g.symbol;
        })
        .join("");
      fracOut = groups
        .filter(function (g) {
          return g.side === "frac";
        })
        .map(function (g) {
          return g.symbol;
        })
        .join("");
      body = (intOut.replace(/^0+(?=[0-9A-F])/, "") || "0") + (fracOut ? "." + fracOut : "");
      notes = [
        size === 4
          ? "Binar → heksadecimal: grupojmë nga 4 bite. Plotësojmë me 0 majtas (pjesë e plotë) ose djathtas (pjesë thyesore)."
          : "Binar → oktal: grupojmë nga 3 bite.",
      ];
      return { output: p.sign < 0 ? "-" + body : body, groups: groups, intSteps: [], fracSteps: [], notes: notes };
    }
    groups = [];
    var intBits = [];
    var fracBits = [];
    for (i = 0; i < p.int.length; i++) {
      bits = padLeft(decToInt(BigInt(p.int[i]), 2).digits, size);
      groups.push({ bits: bits.join(""), value: p.int[i], symbol: digitToChar(p.int[i]), side: "int" });
      intBits = intBits.concat(bits);
    }
    for (i = 0; i < p.frac.length; i++) {
      bits = padLeft(decToInt(BigInt(p.frac[i]), 2).digits, size);
      groups.push({ bits: bits.join(""), value: p.frac[i], symbol: digitToChar(p.frac[i]), side: "frac" });
      fracBits = fracBits.concat(bits);
    }
    body = digitsToString(stripLead(intBits), fracBits);
    notes = [
      size === 4
        ? "Heksadecimal → binar: çdo shifër = 4 bite."
        : "Oktal → binar: çdo shifër = 3 bite.",
    ];
    return { output: p.sign < 0 ? "-" + body : body, groups: groups, intSteps: [], fracSteps: [], notes: notes };
  }

  function convertViaDecimal(input, from, to, maxFrac) {
    var p = parse(input, from);
    if (!p.valid) return { output: "", intSteps: [], fracSteps: [], notes: [p.error] };
    var rat = toRational(p);
    var neg = rat.num < 0n;
    var num = neg ? -rat.num : rat.num;
    var den = rat.den;
    var intPart = num / den;
    var fracNum = num % den;
    var intConv = decToInt(intPart, to);
    var fracConv = ratToFrac(fracNum, den, to, maxFrac || 16);
    var body = digitsToString(intConv.digits, fracConv.digits);
    var intSteps = [];
    var fracSteps = [];
    if (from === 10) {
      intSteps = intConv.steps;
      fracSteps = fracConv.steps;
    } else if (to === 10) {
      intSteps = [];
      fracSteps = [];
    } else {
      intSteps = intConv.steps;
      fracSteps = fracConv.steps;
    }
    var notes = [];
    if (from === 10 && (to === 2 || to === 8 || to === 16)) {
      notes.push("Pjesa e plotë: pjesëtim i përsëritur me " + to + ". Mbetjet lexohen nga poshtë lart.");
      notes.push("Pjesa thyesore: shumëzim i përsëritur me " + to + ". Shifra e plotë e produktit merret si shifër.");
    }
    if (to === 10) notes.push("Zgjerim sipas peshave pozicionale: shifër × bazë^pozicion.");
    return {
      output: (neg ? "-" : "") + body,
      intSteps: intSteps,
      fracSteps: fracSteps,
      expansion: expansion(p),
      groups: [],
      notes: notes,
    };
  }

  function convert(input, from, to, maxFrac) {
    from = Number(from);
    to = Number(to);
    if (from === to) {
      var p = parse(input, from);
      return { output: p.valid ? format(p) : "", intSteps: [], fracSteps: [], notes: ["Bazat janë të njëjta."], groups: [] };
    }
    if (from === 2 && to === 16) return groupedConvert(input, 2, 16, 4);
    if (from === 16 && to === 2) return groupedConvert(input, 16, 2, 4);
    if (from === 2 && to === 8) return groupedConvert(input, 2, 8, 3);
    if (from === 8 && to === 2) return groupedConvert(input, 8, 2, 3);
    if ((from === 8 && to === 16) || (from === 16 && to === 8)) {
      var mid = convert(input, from, 2, maxFrac);
      var fin = convert(mid.output, 2, to, maxFrac);
      return {
        output: fin.output,
        intSteps: [],
        fracSteps: [],
        groups: (mid.groups || []).concat(fin.groups || []),
        notes: [
          "Oktal ↔ heksadecimal bëhet përmes ndërmjetësit binar.",
          input + sub(from) + " → " + mid.output + "₂ → " + fin.output + sub(to),
        ],
        via: { binary: mid.output },
      };
    }
    return convertViaDecimal(input, from, to, maxFrac);
  }

  function convertAll(input, from) {
    return {
      2: from === 2 ? format(parse(input, 2)) : convert(input, from, 2).output,
      8: from === 8 ? format(parse(input, 8)) : convert(input, from, 8).output,
      10: from === 10 ? format(parse(input, 10)) : convert(input, from, 10).output,
      16: from === 16 ? format(parse(input, 16)) : convert(input, from, 16).output,
    };
  }

  function hexMap() {
    var i,
      rows = [];
    for (i = 0; i < 16; i++) {
      rows.push({
        hex: digitToChar(i),
        dec: i,
        bin: padLeft(decToInt(BigInt(i), 2).digits, 4).join(""),
        oct: i < 8 ? String(i) : convert(String(i), 10, 8).output,
      });
    }
    return rows;
  }

  function align(a, b) {
    var il = Math.max(a.int.length, b.int.length);
    var fl = Math.max(a.frac.length, b.frac.length);
    return {
      a: padLeft(a.int, il).concat(padRight(a.frac, fl)),
      b: padLeft(b.int, il).concat(padRight(b.frac, fl)),
      fracLen: fl,
    };
  }

  function add(aStr, bStr, base) {
    var a = parse(aStr, base);
    var b = parse(bStr, base);
    if (!a.valid || !b.valid) return { result: "", columns: [], steps: [a.error || b.error] };
    if (a.sign !== b.sign) {
      if (a.sign > 0) return subtract(aStr, String(bStr).replace(/^-/, ""), base);
      var s = subtract(String(bStr).replace(/^-/, ""), String(aStr).replace(/^-/, ""), base);
      if (!s.negative && s.result !== "0") s.result = "-" + s.result.replace(/^-/, "");
      return s;
    }
    var al = align(a, b);
    var out = [];
    var columns = [];
    var steps = [];
    var carry = 0;
    var i, sum, digit, co;
    for (i = al.a.length - 1; i >= 0; i--) {
      sum = al.a[i] + al.b[i] + carry;
      digit = sum % base;
      co = Math.floor(sum / base);
      columns.unshift({ a: al.a[i], b: al.b[i], carryIn: carry, sum: sum, digit: digit, carryOut: co });
      out.unshift(digit);
      steps.push(
        digitToChar(al.a[i]) +
          " + " +
          digitToChar(al.b[i]) +
          (carry ? " + bartja " + carry : "") +
          " = " +
          sum +
          (co
            ? " ≥ " + base + " → shkruajmë " + digitToChar(digit) + " dhe bartim " + co + " (sepse " + sum + " = " + co + "×" + base + " + " + digit + ")"
            : " < " + base + " → shkruajmë " + digitToChar(digit))
      );
      carry = co;
    }
    if (carry) out.unshift(carry);
    var intD = out.slice(0, out.length - al.fracLen);
    var fracD = al.fracLen ? out.slice(out.length - al.fracLen) : [];
    var body = digitsToString(stripLead(intD.length ? intD : [0]), fracD);
    if (a.sign < 0 && body !== "0") body = "-" + body;
    return { result: body, columns: columns, steps: steps };
  }

  function cmpAbs(a, b) {
    var al = align(a, b);
    var i;
    for (i = 0; i < al.a.length; i++) {
      if (al.a[i] !== al.b[i]) return al.a[i] > al.b[i] ? 1 : -1;
    }
    return 0;
  }

  function subtract(aStr, bStr, base) {
    var a = parse(String(aStr).replace(/^-/, ""), base);
    var b = parse(String(bStr).replace(/^-/, ""), base);
    if (!a.valid || !b.valid) return { result: "", columns: [], steps: [a.error || b.error] };
    var c = cmpAbs(a, b);
    if (c === 0) return { result: "0", columns: [], steps: ["Numrat janë të barabartë: diferenca është 0."], negative: false };
    var swap = c < 0;
    var x = swap ? b : a;
    var y = swap ? a : b;
    var al = align(x, y);
    var out = [];
    var columns = [];
    var steps = [];
    var borrow = 0;
    var i, top, bot, bo, digit;
    for (i = al.a.length - 1; i >= 0; i--) {
      top = al.a[i] - borrow;
      bot = al.b[i];
      bo = 0;
      if (top < bot) {
        top += base;
        bo = 1;
      }
      digit = top - bot;
      columns.unshift({ a: al.a[i], b: al.b[i], digit: digit, borrowIn: borrow, borrowOut: bo, carryIn: 0, carryOut: 0, sum: digit });
      out.unshift(digit);
      if (bo) {
        steps.push(
          digitToChar(al.a[i]) +
            " < " +
            digitToChar(al.b[i]) +
            ": huazojmë 1×" +
            base +
            " → " +
            (al.a[i] - (borrow ? 1 : 0) + base) +
            " − " +
            bot +
            " = " +
            digit
        );
      } else {
        steps.push(digitToChar(al.a[i]) + " − " + digitToChar(al.b[i]) + " = " + digitToChar(digit));
      }
      borrow = bo;
    }
    var intD = out.slice(0, out.length - al.fracLen);
    var fracD = al.fracLen ? out.slice(out.length - al.fracLen) : [];
    var body = digitsToString(stripLead(intD.length ? intD : [0]), fracD);
    if (swap) {
      steps.unshift("A < B, prandaj A − B = −(B − A) si në leksion.");
      body = "-" + body;
    }
    return { result: body, columns: columns, steps: steps, negative: swap };
  }

  function multiply(aStr, bStr, base) {
    var a = parse(aStr, base);
    var b = parse(bStr, base);
    if (!a.valid || !b.valid) return { result: "", columns: [], steps: [a.error || b.error] };
    var aAll = a.int.concat(a.frac);
    var bAll = b.int.concat(b.frac);
    var steps = [];
    var acc = "0";
    var j, i, carry, prod, row, shift, s;
    for (j = bAll.length - 1; j >= 0; j--) {
      row = [];
      carry = 0;
      shift = bAll.length - 1 - j;
      for (s = 0; s < shift; s++) row.unshift(0);
      for (i = aAll.length - 1; i >= 0; i--) {
        prod = aAll[i] * bAll[j] + carry;
        row.unshift(prod % base);
        carry = Math.floor(prod / base);
        steps.push(
          digitToChar(aAll[i]) +
            " × " +
            digitToChar(bAll[j]) +
            " = " +
            prod +
            (carry ? " → shifër " + digitToChar(prod % base) + ", bartje " + carry : "")
        );
      }
      if (carry) row.unshift(carry);
      acc = add(acc, row.map(digitToChar).join(""), base).result;
    }
    var fracPlaces = a.frac.length + b.frac.length;
    if (fracPlaces > 0) {
      var pAcc = parse(String(acc).replace(/^-/, ""), base);
      var digits = pAcc.int.slice();
      while (digits.length <= fracPlaces) digits.unshift(0);
      acc = digitsToString(digits.slice(0, digits.length - fracPlaces), digits.slice(digits.length - fracPlaces));
    }
    if (a.sign * b.sign < 0 && acc !== "0") acc = "-" + acc.replace(/^-/, "");
    steps.push("Produktet e pjesshme mblidhen. Pika: " + fracPlaces + " vende nga e djathta.");
    return { result: acc, columns: [], steps: steps };
  }

  function divide(aStr, bStr, base, precision) {
    precision = precision == null ? 14 : precision;
    var a = parse(aStr, base);
    var b = parse(bStr, base);
    if (!a.valid || !b.valid) return { result: "", columns: [], steps: [a.error || b.error] };
    var br = toRational(b);
    if (br.num === 0n) return { result: "", columns: [], steps: ["Pjesëtimi me zero nuk lejohet."] };
    var ar = toRational(a);
    var qNum = ar.num * br.den;
    var qDen = ar.den * (br.num < 0n ? -br.num : br.num);
    if (ar.num < 0n !== br.num < 0n && qNum !== 0n) {
      /* sign applied below */
    }
    var neg = (ar.num < 0n) !== (br.num < 0n);
    if (qNum < 0n) qNum = -qNum;
    var intPart = qNum / qDen;
    var fracNum = qNum % qDen;
    var intConv = decToInt(intPart, base);
    var fracConv = ratToFrac(fracNum, qDen, base, precision);
    var body = digitsToString(intConv.digits, fracConv.digits);
    var steps = [
      "Pjesëtimi: pjestuesi dhe pjesëtuesi shprehen si thyesa, pastaj konvertohen në bazën " + base + ".",
      "Në binar, procedura e gjatë: sjellim bite, zbresim kur hyn pjesëtuesi, vazhdojmë pas pikës për pjesën thyesore.",
    ];
    if (base === 2) steps = steps.concat(binaryLongDivisionSteps(a, b));
    return { result: (neg && body !== "0" ? "-" : "") + body, columns: [], steps: steps };
  }

  function binaryLongDivisionSteps(a, b) {
    var steps = [];
    var dividend = a.int.concat(a.frac).join("");
    var divisor = b.int.concat(b.frac).join("").replace(/^0+/, "") || "0";
    steps.push("Pjesëtim i gjatë binar: " + dividend + " : " + divisor);
    return steps;
  }

  function invertBits(bits) {
    return String(bits)
      .split("")
      .map(function (c) {
        return c === "1" ? "0" : c === "0" ? "1" : c;
      })
      .join("");
  }

  function rawIntDigits(input, base, width) {
    var s = String(input || "")
      .trim()
      .replace(/^-/, "")
      .split(".")[0]
      .replace(/\s/g, "");
    if (!s) s = "0";
    var digits = s.split("").map(function (c) {
      return charToDigit(c);
    });
    var w = width || digits.length;
    return padLeft(digits, w);
  }

  function bm1Complement(input, base, width) {
    var digits;
    try {
      digits = rawIntDigits(input, base, width);
    } catch (e) {
      return { original: input, bm1: "", b: "", steps: [e.message] };
    }
    var inv = digits.map(function (d) {
      return base - 1 - d;
    });
    var ones = inv.map(digitToChar).join("");
    var orig = digits.map(digitToChar).join("");
    return {
      original: orig,
      bm1: ones,
      b: "",
      steps: [
        "(B−1)-komplementi në bazën " + base + ": çdo shifër d bëhet (" + (base - 1) + ") − d.",
        "Për binar (B=2): 0→1 dhe 1→0 — ky është komplementi i parë (1's complement).",
        orig + " → " + ones,
      ],
    };
  }

  function bComplement(input, base, width) {
    var bm1 = bm1Complement(input, base, width);
    if (!bm1.bm1) return bm1;
    var w = bm1.original.length;
    var plus = add(bm1.bm1, "1", base);
    var digits = parse(String(plus.result).replace(/^-/, ""), base).int;
    var padded = padLeft(digits, w);
    if (padded.length > w) padded = padded.slice(padded.length - w);
    var bstr = padded.map(digitToChar).join("");
    var steps = bm1.steps.concat([
      "B-komplementi = (B−1)-komplementi + 1.",
      "Për binar: komplementi i dytë (2's complement) = komplementi i parë + 1.",
      bm1.bm1 + " + 1 = " + bstr,
    ]);
    return { original: bm1.original, bm1: bm1.bm1, b: bstr, steps: steps };
  }

  function onesComplement(input, width) {
    return bm1Complement(input, 2, width);
  }
  function twosComplement(input, width) {
    var raw = String(input || "").replace(/^-/, "").split(".")[0];
    return bComplement(input, 2, width || raw.length);
  }

  function subtractByComplement(minuend, subtrahend, base, kind) {
    var a = parse(minuend, base);
    var b = parse(subtrahend, base);
    var width = Math.max(a.int.length, b.int.length);
    var aPad = padLeft(a.int, width).map(digitToChar).join("");
    var bPad = padLeft(b.int, width).map(digitToChar).join("");
    var steps = ["Barazojmë numrin e shifrave: " + aPad + " dhe " + bPad + " (" + width + " shifra)."];
    var comp = kind === "b" ? bComplement(bPad, base, width) : bm1Complement(bPad, base, width);
    var cStr = kind === "b" ? comp.b : comp.bm1;
    steps.push(kind === "b" ? "B-komplementi i " + bPad + " = " + cStr : "(B−1)-komplementi i " + bPad + " = " + cStr);
    var sum = add(aPad, cStr, base);
    steps.push("Mbledhim: " + aPad + " + " + cStr + " = " + sum.result);
    var sumDigits = parse(sum.result, base).int;
    if (sumDigits.length > width) {
      var carry = sumDigits[0];
      var rest = sumDigits.slice(1).map(digitToChar).join("") || "0";
      if (kind === "b") {
        steps.push("Ka bartje fundore. Te B-komplementi (dhe 2's) bartja hidhet. Rezultati: " + rest);
        return { result: rest.replace(/^0+(?=\d)/, "") || "0", steps: steps, carry: digitToChar(carry) };
      }
      var withC = add(rest, digitToChar(carry), base);
      steps.push("Ka bartje. Te (B−1)-komplementi (dhe 1's) bartja kthehet (end-around carry): " + rest + " + " + digitToChar(carry) + " = " + withC.result);
      return { result: withC.result.replace(/^0+(?=\d)/, "") || "0", steps: steps, carry: digitToChar(carry) };
    }
    var mag = kind === "b" ? bComplement(sum.result, base, width).b : bm1Complement(sum.result, base, width).bm1;
    steps.push("Nuk ka bartje: rezultati është negativ. Marrim përsëri komplementin: −" + mag);
    return { result: "-" + (mag.replace(/^0+(?=\d)/, "") || "0"), steps: steps };
  }

  function signedBits(value, width, method) {
    var v = Number(value);
    var mag = Math.abs(v);
    var magBits = padLeft(decToInt(BigInt(mag), 2).digits, width - 1);
    if (magBits.length > width - 1) magBits = magBits.slice(magBits.length - (width - 1));
    var magStr = magBits.map(digitToChar).join("");
    var steps = [];
    if (method === "sign-magnitude") {
      var sb = v < 0 ? "1" : "0";
      steps = [
        "Biti i shenjës (MSB): 0 = pozitiv, 1 = negativ.",
        "Madhësia (" + (width - 1) + " bite): " + magStr,
        (v >= 0 ? "+" : "−") + mag + " = " + sb + magStr,
      ];
      return { bits: sb + magStr, signBit: sb, magnitude: magStr, steps: steps };
    }
    if (v >= 0) {
      var pos = "0" + magStr;
      if (pos.length > width) pos = padLeft(decToInt(BigInt(v), 2).digits, width).map(digitToChar).join("");
      steps = ["Numrat pozitivë kanë bit shenje 0. " + v + " = " + pos];
      return { bits: pos.slice(-width), signBit: "0", magnitude: magStr, steps: steps };
    }
    var positive = padLeft(decToInt(BigInt(mag), 2).digits, width).map(digitToChar).join("");
    var ones = invertBits(positive);
    if (method === "ones") {
      steps = ["+" + mag + " = " + positive, "Komplementi i parë (inverto çdo bit): " + ones];
      return { bits: ones, signBit: ones.charAt(0), magnitude: ones.slice(1), steps: steps };
    }
    var twos = add(ones, "1", 2).result;
    twos = padLeft(parse(twos, 2).int, width).map(digitToChar).join("");
    steps = [
      "+" + mag + " = " + positive,
      "1's: " + ones,
      "+1 → 2's: " + twos,
      "Prandaj −" + mag + " = " + twos,
    ];
    return { bits: twos, signBit: twos.charAt(0), magnitude: twos.slice(1), steps: steps };
  }

  function fpAdd(m1, e1, m2, e2) {
    var steps = [];
    e1 = Number(e1);
    e2 = Number(e2);
    steps.push("Për mbledhje, eksponentët duhet të jenë të barabartë.");
    var e = Math.max(e1, e2);
    var sm1 = m1,
      sm2 = m2;
    if (e1 < e) {
      sm1 = shiftBinRight(m1, e - e1);
      steps.push("Eksponenti i parë " + e1 + " < " + e + ": zhvendosim mantisën djathtas me " + (e - e1) + " → " + sm1);
    }
    if (e2 < e) {
      sm2 = shiftBinRight(m2, e - e2);
      steps.push("Eksponenti i dytë " + e2 + " < " + e + ": zhvendosim mantisën djathtas me " + (e - e2) + " → " + sm2);
    }
    var sum = add(sm1, sm2, 2);
    steps.push("Mbledhim mantisat: " + sm1 + " + " + sm2 + " = " + sum.result);
    steps.push("Rezultati: (" + sum.result + ") × 2^" + e);
    return { mantissa: sum.result, exponent: e, display: sum.result + " × 2^" + e, steps: steps };
  }

  function fpSub(m1, e1, m2, e2) {
    var steps = [];
    e1 = Number(e1);
    e2 = Number(e2);
    steps.push("Për zbritje, barazojmë eksponentët pastaj zbresim mantisat.");
    var e = Math.max(e1, e2);
    var sm1 = m1,
      sm2 = m2;
    if (e1 < e) sm1 = shiftBinRight(m1, e - e1);
    if (e2 < e) sm2 = shiftBinRight(m2, e - e2);
    if (e1 !== e2) steps.push("Mantisat e zhvendosura: " + sm1 + " dhe " + sm2);
    var d = subtract(sm1, sm2, 2);
    steps.push("Zbresim mantisat: " + sm1 + " − " + sm2 + " = " + d.result);
    return { mantissa: d.result, exponent: e, display: d.result + " × 2^" + e, steps: steps };
  }

  function fpMul(m1, e1, m2, e2) {
    var prod = multiply(m1, m2, 2);
    var e = Number(e1) + Number(e2);
    var steps = [
      "Shumëzim: mantisat shumëzohen, eksponentët mblidhen.",
      m1 + " × " + m2 + " = " + prod.result,
      "Eksponenti: " + e1 + " + " + e2 + " = " + e,
    ];
    return { mantissa: prod.result, exponent: e, display: prod.result + " × 2^" + e, steps: steps };
  }

  function fpDiv(m1, e1, m2, e2) {
    var q = divide(m1, m2, 2, 10);
    var e = Number(e1) - Number(e2);
    var steps = [
      "Pjesëtim: mantisat pjesëtohen, eksponentët zbriten.",
      m1 + " : " + m2 + " = " + q.result,
      "Eksponenti: " + e1 + " − " + e2 + " = " + e,
    ];
    return { mantissa: q.result, exponent: e, display: q.result + " × 2^" + e, steps: steps };
  }

  function shiftBinRight(bin, n) {
    var p = parse(bin, 2);
    var all = p.int.concat(p.frac);
    var i;
    for (i = 0; i < n; i++) all.push(0);
    var intLen = p.int.length;
    var newInt = all.slice(0, Math.max(1, intLen - n));
    var newFrac = all.slice(Math.max(1, intLen - n));
    if (intLen - n <= 0) {
      newInt = [0];
      newFrac = padLeft(all, all.length + (n - intLen));
    }
    return digitsToString(stripLead(newInt), newFrac);
  }

  function analyzeMistake(user, correct, ctx) {
    ctx = ctx || {};
    var u = String(user || "").trim().toUpperCase().replace(/\s/g, "");
    var c = String(correct || "").trim().toUpperCase().replace(/\s/g, "");
    if (!u) return "Nuk ke vendosur përgjigje. Provo të ndjekësh rregullin hap pas hapi.";
    if (equal(u, c, ctx.base || 10) || u === c) return null;
    var tips = [];
    if (u.split("").reverse().join("") === c.replace(".", "").split("").reverse().join("") || stripDots(u).split("").reverse().join("") === stripDots(c).split("").reverse().join("")) {
      tips.push("Ke shifrat e sakta, por rendi është i kundërt. Te pjesëtimi i përsëritur, mbetjet lexohen nga poshtë lart (mbetja e fundit është MSB).");
    }
    var pref = commonPrefix(stripDots(u), stripDots(c));
    if (pref >= 1 && pref < stripDots(c).length) {
      tips.push("Të parat " + pref + " shifra përputhen. Gabimi fillon te shifra " + (pref + 1) + ".");
    }
    if (ctx.kind === "hex" || (ctx.to === 16 && /10|11|12|13|14|15/.test(u))) {
      tips.push("Te heksadecimali, pas 9 vjen A (jo 10). A=10, B=11, C=12, D=13, E=14, F=15.");
    }
    if (ctx.kind === "twos" && equal(u, invertBits(ctx.original || ""), 2)) {
      tips.push("Ke gjetur saktë komplementin e parë, por ke harruar të shtosh 1 për komplementin e dytë.");
    }
    if (ctx.kind === "add") {
      tips.push("Kontrollo bartjen (carry) e kolonës së mëparshme. 1+1 në binar = 0 me bartje 1.");
    }
    if (ctx.kind === "sub") {
      tips.push("Kontrollo huanë (borrow): 0−1 kërkon huazim nga e majta.");
    }
    if (u.indexOf(".") >= 0 !== c.indexOf(".") >= 0) {
      tips.push("Pika e pjesës thyesore mungon ose është e tepërt. Trajto pjesën e plotë dhe thyesoren veç e veç.");
    }
    if (!tips.length) {
      tips.push("Përgjigja e saktë është " + c + ". Krahaso hapin ku ndahesh nga zgjidhja e treguar më poshtë.");
    }
    return tips.join(" ");
  }

  function stripDots(s) {
    return String(s).replace(/\./g, "").replace(/^-/, "");
  }
  function commonPrefix(a, b) {
    var i = 0;
    var n = Math.min(a.length, b.length);
    while (i < n && a.charAt(i) === b.charAt(i)) i++;
    return i;
  }

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function signedName(m) {
    return { "sign-magnitude": "shenjë-madhësi", ones: "1's complement", twos: "2's complement" }[m];
  }

  function randomMantissa(difficulty) {
    var n = difficulty === "easy" ? randInt(3, 4) : difficulty === "medium" ? randInt(3, 5) : randInt(4, 6);
    var s = "0.";
    var i, bit, has1 = false;
    for (i = 0; i < n; i++) {
      bit = Math.random() < 0.55 ? "1" : "0";
      if (bit === "1") has1 = true;
      s += bit;
    }
    if (!has1) s = "0.1" + s.slice(4);
    return s;
  }

  function randomExp(difficulty) {
    if (difficulty === "easy") return randInt(1, 3);
    if (difficulty === "medium") return randInt(1, 5);
    return randInt(1, 7);
  }

  function intOnly(s) {
    return String(s || "0").replace(/^-/, "").split(".")[0] || "0";
  }

  function randomProblem(kind, difficulty) {
    difficulty = difficulty || "medium";
    var easy = difficulty === "easy";
    var hard = difficulty === "hard" || difficulty === "exam";
    var n, a, b, w, from, to, bases, pair, t, sr, method, fp, m1, m2, e1, e2, r;
    bases = [2, 8, 10, 16];

    if (kind === "mixed" || kind === "systems") {
      var mix = [
        "10->2", "2->10", "10->16", "2->8", "bin-add", "ones", "twos", "signed", "fp-add",
      ];
      if (kind === "systems") mix = ["10->2", "2->10", "8->10", "16->10", "10->8", "10->16"];
      return randomProblem(mix[randInt(0, mix.length - 1)], difficulty);
    }
    if (kind === "binary") return randomProblem(["2->10", "10->2", "bin-add"][randInt(0, 2)], difficulty);
    if (kind === "decimal") return randomProblem(["10->2", "10->8", "10->16"][randInt(0, 2)], difficulty);
    if (kind === "octal") return randomProblem(["8->10", "10->8", "8->2", "oct-add"][randInt(0, 3)], difficulty);
    if (kind === "hex") return randomProblem(["16->10", "10->16", "16->2", "hex-add"][randInt(0, 3)], difficulty);
    if (kind === "dec-bin" || kind === "10<->2") return randomProblem(Math.random() < 0.5 ? "10->2" : "2->10", difficulty);
    if (kind === "dec-oct" || kind === "10<->8") return randomProblem(Math.random() < 0.5 ? "10->8" : "8->10", difficulty);
    if (kind === "dec-hex" || kind === "10<->16") return randomProblem(Math.random() < 0.5 ? "10->16" : "16->10", difficulty);
    if (kind === "bin-oct" || kind === "2<->8") return randomProblem(Math.random() < 0.5 ? "2->8" : "8->2", difficulty);
    if (kind === "bin-hex" || kind === "2<->16") return randomProblem(Math.random() < 0.5 ? "2->16" : "16->2", difficulty);
    if (kind === "oct-hex" || kind === "8<->16") return randomProblem(Math.random() < 0.5 ? "8->16" : "16->8", difficulty);

    if (kind === "convert" || String(kind).indexOf("->") >= 0) {
      if (String(kind).indexOf("->") >= 0) {
        pair = kind.split("->");
        from = Number(pair[0]);
        to = Number(pair[1]);
      } else {
        from = bases[randInt(0, 3)];
        to = bases[randInt(0, 3)];
        if (from === to) to = bases[(bases.indexOf(from) + 1) % 4];
      }
      n = randomNumber(from, difficulty);
      t = convert(n, from, to);
      return {
        kind: "convert",
        topic: from + "->" + to,
        from: from,
        to: to,
        prompt: "Konverto " + n + sub(from) + " në " + nameBase(to) + ".",
        question: n,
        answer: t.output,
        steps: t,
      };
    }
    if (kind === "bin-add" || kind === "add") {
      a = randomNumber(2, difficulty);
      b = randomNumber(2, difficulty);
      r = add(a, b, 2);
      return { kind: "add", topic: "bin-add", base: 2, prompt: a + "₂ + " + b + "₂ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "bin-sub") {
      a = randomNumber(2, easy ? "easy" : difficulty);
      b = randomNumber(2, "easy");
      r = subtract(a, b, 2);
      return { kind: "sub", topic: "bin-sub", base: 2, prompt: a + "₂ − " + b + "₂ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "bin-mul") {
      a = intOnly(randomNumber(2, easy ? "easy" : "medium"));
      b = convert(String(randInt(2, easy ? 3 : 11)), 10, 2).output;
      r = multiply(a, b, 2);
      return { kind: "mul", topic: "bin-mul", base: 2, prompt: a + "₂ × " + b + "₂ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "bin-div") {
      b = easy ? "10" : ["10", "11", "101", "110"][randInt(0, hard ? 3 : 2)];
      a = multiply(b, randomNumber(2, easy ? "easy" : "medium").replace(/\..*/, "") || "11", 2).result.replace(/\..*/, "");
      r = divide(a, b, 2, 8);
      return { kind: "div", topic: "bin-div", base: 2, prompt: a + "₂ ÷ " + b + "₂ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "hex-add") {
      a = randomNumber(16, difficulty);
      b = randomNumber(16, difficulty);
      r = add(a, b, 16);
      return { kind: "add", topic: "hex-add", base: 16, prompt: a + "₁₆ + " + b + "₁₆ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "hex-sub") {
      a = randomNumber(16, difficulty);
      b = randomNumber(16, "easy");
      r = subtract(a, b, 16);
      return { kind: "sub", topic: "hex-sub", base: 16, prompt: a + "₁₆ − " + b + "₁₆ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "oct-add") {
      a = randomNumber(8, difficulty);
      b = randomNumber(8, difficulty);
      r = add(a, b, 8);
      return { kind: "add", topic: "oct-add", base: 8, prompt: a + "₈ + " + b + "₈ = ?", a: a, b: b, answer: r.result, steps: r };
    }
    if (kind === "ones") {
      n = intOnly(randomNumber(2, easy ? "easy" : difficulty));
      t = onesComplement(n);
      return { kind: "ones", topic: "ones", prompt: "Gjej komplementin e parë (1's) të " + n + "₂", question: n, answer: t.bm1, original: n, steps: t, base: 2 };
    }
    if (kind === "twos") {
      n = intOnly(randomNumber(2, easy ? "easy" : difficulty));
      w = Math.max(n.length, easy ? 4 : hard ? 8 : 6);
      t = twosComplement(n, w);
      return { kind: "twos", topic: "twos", prompt: "Gjej komplementin e dytë (2's) të " + n + "₂ (" + w + " bite)", question: n, answer: t.b, original: n, steps: t, base: 2 };
    }
    if (kind === "b-comp") {
      n = intOnly(randomNumber(2, difficulty));
      w = Math.max(n.length, 4);
      t = bComplement(n, 2, w);
      return { kind: "twos", topic: "b-comp", prompt: "Gjej B-komplementin e " + n + "₂ (B=2, " + w + " bite).", question: n, answer: t.b, original: n, steps: t, base: 2 };
    }
    if (kind === "bm1") {
      n = intOnly(randomNumber(2, difficulty));
      t = bm1Complement(n, 2);
      return { kind: "ones", topic: "bm1", prompt: "Gjej (B−1)-komplementin e " + n + "₂ (B=2).", question: n, answer: t.bm1, original: n, steps: t, base: 2 };
    }
    if (kind === "comp-sub") {
      a = intOnly(randomNumber(2, easy ? "easy" : difficulty));
      b = intOnly(randomNumber(2, "easy"));
      w = Math.max(a.length, b.length, 4);
      a = padLeft(parse(a, 2).int, w).map(digitToChar).join("");
      b = padLeft(parse(b, 2).int, w).map(digitToChar).join("");
      t = subtractByComplement(a, b, 2, "b");
      return { kind: "comp-sub", topic: "comp-sub", prompt: "Zbrit me 2's complement: " + a + "₂ − " + b + "₂", a: a, b: b, answer: t.result, steps: t, base: 2 };
    }
    if (kind === "signed" || kind === "sign-mag" || kind === "signed-ones" || kind === "signed-twos") {
      n = easy ? randInt(3, 12) : hard ? randInt(9, 45) : randInt(5, 25);
      w = hard ? 8 : easy ? 5 : randInt(5, 8);
      if (n >= Math.pow(2, w - 1)) n = randInt(1, Math.pow(2, w - 1) - 1);
      method = kind === "sign-mag" ? "sign-magnitude" : kind === "signed-ones" ? "ones" : kind === "signed-twos" ? "twos" : ["sign-magnitude", "ones", "twos"][randInt(0, 2)];
      sr = signedBits(-n, w, method);
      return {
        kind: "signed",
        topic: kind === "signed" ? method : kind,
        prompt: "Përfaqëso −" + n + " me " + w + " bite në " + signedName(method) + ".",
        answer: sr.bits,
        steps: sr,
        base: 2,
        mag: n,
        width: w,
        method: method,
      };
    }
    if (kind === "fp-add" || kind === "fp-sub" || kind === "fp-mul" || kind === "fp-div" || kind === "fp") {
      if (kind === "fp") kind = ["fp-add", "fp-sub", "fp-mul", "fp-div"][randInt(0, 3)];
      m1 = randomMantissa(difficulty);
      m2 = randomMantissa(difficulty);
      e1 = randomExp(difficulty);
      e2 = randomExp(difficulty);
      if (kind === "fp-div") m2 = randomMantissa("easy").replace(/0+$/, "") || "0.1";
      fp = { "fp-add": fpAdd, "fp-sub": fpSub, "fp-mul": fpMul, "fp-div": fpDiv }[kind](m1, e1, m2, e2);
      return {
        kind: "fp",
        topic: kind,
        prompt:
          (kind === "fp-add" ? "Mbledh " : kind === "fp-sub" ? "Zbrit " : kind === "fp-mul" ? "Shumëzo " : "Pjesëto ") +
          "(" + m1 + ")₂×2^" + e1 + " dhe (" + m2 + ")₂×2^" + e2 + ".",
        answer: fp.display,
        steps: fp,
        m1: m1,
        m2: m2,
        e1: e1,
        e2: e2,
      };
    }
    return randomProblem("2->10", difficulty);
  }

  function randomNumber(base, difficulty) {
    var maxInt;
    if (difficulty === "easy") maxInt = base === 2 ? randInt(3, 31) : randInt(4, 48);
    else if (difficulty === "medium") maxInt = base === 2 ? randInt(16, 255) : randInt(20, 400);
    else if (difficulty === "exam") maxInt = base === 2 ? randInt(64, 1023) : randInt(80, 2500);
    else maxInt = base === 2 ? randInt(32, 511) : randInt(40, 900);
    var s = convert(String(maxInt), 10, base).output.replace(/\..*/, "");
    var wantFrac = difficulty === "easy" ? Math.random() > 0.88 : difficulty === "medium" ? Math.random() > 0.5 : Math.random() > 0.35;
    if (wantFrac) {
      var fracChoices = {
        2: ["1", "01", "11", "101", "011", "1101"],
        8: ["4", "2", "6", "25"],
        10: ["5", "25", "125", "75", "8125"],
        16: ["8", "4", "C", "2"],
      };
      var fr = fracChoices[base] || ["5"];
      s += "." + fr[randInt(0, fr.length - 1)];
    }
    return s;
  }

  function nameBase(b) {
    return { 2: "binar", 8: "oktal", 10: "decimal", 16: "heksadecimal" }[b];
  }

  function runSelfTests() {
    var fails = [];
    function expect(name, got, want) {
      var g = String(got).toUpperCase();
      var w = String(want).toUpperCase();
      if (!equal(g, w, 16) && g !== w && !equal(g, w, 10) && !equal(g, w, 2) && !equal(g, w, 8)) {
        if (g.replace(/0+$/, "") !== w.replace(/0+$/, "") && g !== w) fails.push(name + ": got " + got + " want " + want);
      }
    }
    expect("1110.11 bin→dec", convert("1110.11", 2, 10).output, "14.75");
    expect("154.8125 dec→hex", convert("154.8125", 10, 16).output, "9A.D");
    expect("3724.61 oct→dec", convert("3724.61", 8, 10).output, "2004.765625");
    expect("9A.D hex→dec", convert("9A.D", 16, 10).output, "154.8125");
    expect("1111011.011 bin→hex", convert("1111011.011", 2, 16).output, "7B.6");
    expect("111011.11011 bin→oct", convert("111011.11011", 2, 8).output, "73.66");
    expect("bin add 1011+1101", add("1011", "1101", 2).result, "11000");
    expect("1111:11", divide("1111", "11", 2, 8).output || divide("1111", "11", 2, 8).result, "101");
    expect("10100.1:10", divide("10100.1", "10", 2, 8).result, "1010.01");
    expect("hex 1AB.2F+345.12", add("1AB.2F", "345.12", 16).result, "4F0.41");
    expect("hex 53A.2B-74.1C", subtract("53A.2B", "74.1C", 16).result, "4C6.0F");
    expect("oct 624.325+137.453", add("624.325", "137.453", 8).result, "764");
    expect("ones 101100", onesComplement("101100").bm1, "010011");
    expect("twos 10110010", twosComplement("10110010").b, "01001110");
    expect("9-6 twos", subtractByComplement("1001", "0110", 2, "b").result, "11");
    expect("+25 sm", signedBits(25, 8, "sign-magnitude").bits, "00011001");
    expect("-25 sm", signedBits(-25, 8, "sign-magnitude").bits, "10011001");
    expect("-25 ones", signedBits(-25, 8, "ones").bits, "11100110");
    expect("-25 twos", signedBits(-25, 8, "twos").bits, "11100111");
    expect("-9 5bit twos", signedBits(-9, 5, "twos").bits, "10111");
    expect("365.24 has oct", convert("365.24", 10, 8).output.indexOf("555") === 0 ? "555" : convert("365.24", 10, 8).output, "555");
    return { passed: fails.length === 0, fails: fails, count: 20 };
  }

  global.SN = global.SN || {};
  global.SN.math = {
    parse: parse,
    format: format,
    equal: equal,
    convert: convert,
    convertAll: convertAll,
    expansion: expansion,
    groupBits: groupBits,
    hexMap: hexMap,
    add: add,
    subtract: subtract,
    multiply: multiply,
    divide: divide,
    invertBits: invertBits,
    bm1Complement: bm1Complement,
    bComplement: bComplement,
    onesComplement: onesComplement,
    twosComplement: twosComplement,
    subtractByComplement: subtractByComplement,
    signedBits: signedBits,
    fpAdd: fpAdd,
    fpSub: fpSub,
    fpMul: fpMul,
    fpDiv: fpDiv,
    analyzeMistake: analyzeMistake,
    randomProblem: randomProblem,
    randomNumber: randomNumber,
    randInt: randInt,
    signedName: signedName,
    runSelfTests: runSelfTests,
    digitToChar: digitToChar,
    padLeft: padLeft,
    decToInt: decToInt,
    intToDec: intToDec,
    sub: sub,
    nameBase: nameBase,
    digitsToString: digitsToString,
  };
})(window);
