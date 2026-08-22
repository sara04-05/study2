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
      practice: { solved: 0, correct: 0, byTopic: {} },
      quizHistory: [],
      examHistory: [],
      mistakes: {},
      review: [],
      badges: {},
      daily: { date: null, done: false },
      flash: { i: 0, known: {} },
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var d = defaultState();
      Object.keys(d).forEach(function (k) {
        if (s[k] == null) s[k] = d[k];
      });
      return s;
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
    }
    addXP(ok ? 12 : 2);
  }

  function weakest() {
    var t,
      worst = null,
      worstR = 2;
    for (t in state.practice.byTopic) {
      var x = state.practice.byTopic[t];
      if (x.n >= 2) {
        var r = x.ok / x.n;
        if (r < worstR) {
          worstR = r;
          worst = t;
        }
      }
    }
    var m,
      max = 0;
    for (m in state.mistakes) {
      if (state.mistakes[m] > max) {
        max = state.mistakes[m];
        if (!worst) worst = m;
      }
    }
    return worst;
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
    addXP: addXP,
    weakest: weakest,
    accuracy: accuracy,
    overall: overall,
    touchStreak: touchStreak,
    today: today,
  };
})(window);
