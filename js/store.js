(function (global) {
  "use strict";
  var KEY = "sn-progress-v1";

  function defaultState() {
    return {
      theme: "dark",
      onboarded: false,
      goal: null,
      lastLesson: "fundamentals",
      xp: 0,
      streak: 0,
      lastActive: null,
      completed: {},
      lessonObj: {},
      practice: { solved: 0, correct: 0, byTopic: {}, exercises: 0 },
      quizHistory: [],
      examHistory: [],
      mistakes: {},
      mistakeLog: [],
      review: [],
      badges: {},
      daily: { date: null, done: false, items: null },
      flash: { i: 0, known: {}, weak: {}, seen: {}, reviewed: 0, mastered: 0 },
      stats: {
        quizzes: 0,
        questions: 0,
        correct: 0,
        incorrect: 0,
        flashReviewed: 0,
        flashMastered: 0,
        exercises: 0,
      },
    };
  }

  function mergeState(s) {
    var d = defaultState();
    Object.keys(d).forEach(function (k) {
      if (s[k] == null) s[k] = d[k];
      else if (d[k] && typeof d[k] === "object" && !Array.isArray(d[k]) && typeof s[k] === "object" && s[k]) {
        Object.keys(d[k]).forEach(function (k2) {
          if (s[k][k2] == null) s[k][k2] = d[k][k2];
        });
      }
    });
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return mergeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function save(s) {
    localStorage.setItem(KEY, JSON.stringify(s));
  }

  var state = load();

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function touchStreak() {
    var t = today();
    if (state.lastActive === t) return;
    var y = new Date();
    y.setDate(y.getDate() - 1);
    var ys = y.toISOString().slice(0, 10);
    if (state.lastActive === ys) state.streak += 1;
    else state.streak = 1;
    state.lastActive = t;
    save(state);
  }

  function addXP(n) {
    state.xp += n;
    touchStreak();
    maybeBadges();
    save(state);
  }

  function markObjective(lessonId, obj) {
    state.lessonObj[lessonId] = state.lessonObj[lessonId] || {};
    state.lessonObj[lessonId][obj] = true;
    var o = state.lessonObj[lessonId];
    if (o.concept && o.guided && o.practice && o.quiz) {
      state.completed[lessonId] = true;
    }
    state.lastLesson = lessonId;
    addXP(8);
  }

  function recordPractice(topic, ok) {
    state.practice.solved += 1;
    if (ok) state.practice.correct += 1;
    state.practice.byTopic[topic] = state.practice.byTopic[topic] || { ok: 0, n: 0 };
    state.practice.byTopic[topic].n += 1;
    if (ok) state.practice.byTopic[topic].ok += 1;
    else {
      state.mistakes[topic] = (state.mistakes[topic] || 0) + 1;
      state.review.push({ topic: topic, at: Date.now() });
      if (state.review.length > 80) state.review = state.review.slice(-80);
    }
    addXP(ok ? 12 : 2);
  }

  function recordAttempt(info) {
    info = info || {};
    var topic = info.topic || "mixed";
    recordPractice(topic, !!info.ok);
    state.stats.questions += 1;
    if (info.ok) state.stats.correct += 1;
    else state.stats.incorrect += 1;
    if (info.source === "exercise") {
      state.practice.exercises = (state.practice.exercises || 0) + 1;
      state.stats.exercises += 1;
    }
    state.mistakeLog = state.mistakeLog || [];
    state.mistakeLog.push({
      topic: topic,
      question: info.question || "",
      user: info.user || "",
      correct: info.correct || "",
      ok: !!info.ok,
      attempts: info.attempts || 1,
      hints: info.hints || 0,
      at: Date.now(),
    });
    if (state.mistakeLog.length > 250) state.mistakeLog = state.mistakeLog.slice(-250);
    save(state);
  }

  function recordQuiz(pct, exam, n) {
    var rec = { at: Date.now(), pct: pct, exam: !!exam, n: n || 0 };
    state.quizHistory.push(rec);
    if (exam) state.examHistory.push(rec);
    state.stats.quizzes += 1;
    if (state.quizHistory.length > 40) state.quizHistory = state.quizHistory.slice(-40);
    save(state);
  }

  function recordFlash(id, knew) {
    state.flash.seen = state.flash.seen || {};
    state.flash.known = state.flash.known || {};
    state.flash.weak = state.flash.weak || {};
    state.flash.seen[id] = true;
    state.flash.reviewed = (state.flash.reviewed || 0) + 1;
    state.stats.flashReviewed += 1;
    if (knew) {
      state.flash.known[id] = true;
      delete state.flash.weak[id];
      state.flash.mastered = Object.keys(state.flash.known).length;
      state.stats.flashMastered = state.flash.mastered;
      addXP(4);
    } else {
      delete state.flash.known[id];
      state.flash.weak[id] = (state.flash.weak[id] || 0) + 1;
      addXP(1);
    }
  }

  function topicStats() {
    var t,
      list = [];
    for (t in state.practice.byTopic) {
      var x = state.practice.byTopic[t];
      if (!x || !x.n) continue;
      list.push({ topic: t, ok: x.ok, n: x.n, rate: x.ok / x.n });
    }
    list.sort(function (a, b) {
      return a.rate - b.rate || b.n - a.n;
    });
    return list;
  }

  function weakest() {
    var list = topicStats().filter(function (x) {
      return x.n >= 2;
    });
    return list.length ? list[0].topic : null;
  }

  function strongest() {
    var list = topicStats().filter(function (x) {
      return x.n >= 2;
    });
    return list.length ? list[list.length - 1].topic : null;
  }

  function weakestList(k) {
    return topicStats()
      .filter(function (x) {
        return x.n >= 2;
      })
      .slice(0, k || 5);
  }

  function maybeBadges() {
    var n = Object.keys(state.completed).length;
    if (n >= 1) state.badges.binaryBeginner = true;
    if (n >= 8) state.badges.conversionMaster = true;
    if (n >= 14) state.badges.arithmetic = true;
    if (n >= 20) state.badges.hexHero = true;
    if (n >= 26) state.badges.complement = true;
    if (n >= 32) state.badges.signed = true;
    if (n >= 36) state.badges.fp = true;
    if (state.practice.solved >= 40 && accuracy() >= 0.75) state.badges.examReady = true;
  }

  function accuracy() {
    if (!state.practice.solved) return 0;
    return state.practice.correct / state.practice.solved;
  }

  function overall(totalLessons) {
    return Math.round((Object.keys(state.completed).length / totalLessons) * 100);
  }

  global.SN = global.SN || {};
  global.SN.store = {
    get: function () {
      return state;
    },
    save: function () {
      save(state);
    },
    setTheme: function (t) {
      state.theme = t;
      save(state);
    },
    onboard: function (goal) {
      state.onboarded = true;
      state.goal = goal;
      save(state);
    },
    markObjective: markObjective,
    recordPractice: recordPractice,
    recordAttempt: recordAttempt,
    recordQuiz: recordQuiz,
    recordFlash: recordFlash,
    addXP: addXP,
    weakest: weakest,
    strongest: strongest,
    weakestList: weakestList,
    topicStats: topicStats,
    accuracy: accuracy,
    overall: overall,
    touchStreak: touchStreak,
    today: today,
  };
})(window);
