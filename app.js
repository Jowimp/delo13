(function () {
  'use strict';

  var Q = window.QUEST;
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var SESSION_KEY = 'delo13:session';
  var SOUND_KEY = 'delo13:sound';

  var state = { code: null, name: null, p: null };
  var skipAll = false;

  /* ==================== хранилище ==================== */
  function def() { return { started: false, introRead: false, done: [], stageStep: {}, hints: {}, finished: false }; }
  var Store = {
    key: function (c) { return 'delo13:progress:' + c; },
    load: function (c) {
      try {
        var raw = localStorage.getItem(Store.key(c));
        if (raw) {
          var d = JSON.parse(raw);
          if (!d.stageStep) d.stageStep = {};
          return Object.assign(def(), d);
        }
      } catch (e) {}
      return def();
    },
    save: function () { try { localStorage.setItem(Store.key(state.code), JSON.stringify(state.p)); } catch (e) {} },
    session: function () { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } },
    setSession: function (o) { if (o) localStorage.setItem(SESSION_KEY, JSON.stringify(o)); else localStorage.removeItem(SESSION_KEY); }
  };

  /* ==================== звук и музыка ==================== */
  var Sound = {
    ctx: null,
    get on() { return localStorage.getItem(SOUND_KEY) !== 'off'; },
    set on(v) { localStorage.setItem(SOUND_KEY, v ? 'on' : 'off'); },
    ac: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone: function (freq, dur, type, gain, delay) {
      if (!this.on) return;
      var ac = this.ac(); if (!ac) return;
      var t = ac.currentTime + (delay || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain || 0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise: function (dur, gain, cutoff) {
      if (!this.on) return;
      var ac = this.ac(); if (!ac) return;
      var len = Math.floor(ac.sampleRate * dur);
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff || 1200;
      var g = ac.createGain(); g.gain.value = gain || 0.1;
      src.connect(f).connect(g).connect(ac.destination);
      src.start();
    },
    type: function () { this.tone(900 + Math.random() * 500, 0.03, 'square', 0.012); },
    key: function () { this.tone(320, 0.06, 'sine', 0.03); },
    stamp: function () { this.noise(0.2, 0.18, 900); this.tone(85, 0.28, 'sine', 0.12); },
    pop: function () { this.tone(660, 0.08, 'triangle', 0.06); this.tone(990, 0.1, 'triangle', 0.04, 0.06); },
    glitch: function () { this.tone(70, 0.18, 'sawtooth', 0.07); this.noise(0.12, 0.07, 3000); }
  };

  var Music = {
    nodes: [], playing: false,
    start: function() {
      if (this.playing || !Sound.on) return;
      var ac = Sound.ac(); if (!ac) return;
      this.playing = true;
      
      // Ветер
      var len = ac.sampleRate * 5;
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.05;
      var src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
      var g = ac.createGain(); g.gain.value = 0.4;
      src.connect(f).connect(g).connect(ac.destination);
      src.start();
      this.nodes.push(src);

      // Пианино и скрипы
      var self = this;
      function playNote() {
        if (!self.playing) return;
        var osc = ac.createOscillator(); osc.type = 'triangle';
        var gain = ac.createGain();
        var notes = [146.83, 174.61, 220.00, 261.63, 293.66]; // D minor pentatonic
        osc.frequency.value = notes[Math.floor(Math.random() * notes.length)] / 2;
        gain.gain.setValueAtTime(0, ac.currentTime);
        gain.gain.linearRampToValueAtTime(0.15, ac.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 4);
        osc.connect(gain).connect(ac.destination);
        osc.start(); osc.stop(ac.currentTime + 4.1);
        setTimeout(playNote, Math.random() * 5000 + 3000);
      }
      function playCreak() {
        if (!self.playing) return;
        var osc = ac.createOscillator(); osc.type = 'sawtooth';
        var gain = ac.createGain();
        var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 10;
        osc.frequency.setValueAtTime(100, ac.currentTime);
        osc.frequency.linearRampToValueAtTime(150, ac.currentTime + 0.5);
        gain.gain.setValueAtTime(0, ac.currentTime);
        gain.gain.linearRampToValueAtTime(0.03, ac.currentTime + 0.1);
        gain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.6);
        osc.connect(f).connect(gain).connect(ac.destination);
        osc.start(); osc.stop(ac.currentTime + 0.7);
        setTimeout(playCreak, Math.random() * 15000 + 10000);
      }
      setTimeout(playNote, 1000);
      setTimeout(playCreak, 5000);
    },
    stop: function() {
      this.playing = false;
      this.nodes.forEach(n => { try { n.stop(); } catch(e){} });
      this.nodes = [];
    }
  };

  /* ==================== утилиты ==================== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^0-9a-zа-я]/g, ''); }
  function ansEq(a, b) { var x = norm(a), y = norm(b); return x !== '' && x === y; }
  function resolve(a) { return String(a); }
  function roman(n) { return ['', 'I', 'II', 'III'][n] || String(n); }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  function go(hash) { if (location.hash === '#' + hash) route(); else location.hash = hash; }

  function typeInto(node, text, speed, shouldSkip) {
    return new Promise(resolveP => {
      var i = 0; node.textContent = '';
      function tick() {
        if (shouldSkip && shouldSkip()) { node.textContent = text; resolveP(); return; }
        i++; node.textContent = text.slice(0, i);
        if (i % 5 === 0) Sound.type();
        if (i < text.length) setTimeout(tick, speed || 12);
        else resolveP();
      }
      setTimeout(tick, 140);
    });
  }

  function formatVerdict(text) {
    return esc(text).replace(/УЛИКА\.?([^.;\n]+)/g, '<span class="stamp-out">УЛИКА.$1</span>')
                    .replace(/УЛИКА ВНЕСЕНА\.?([^.;\n]+)/g, '<span class="stamp-out">УЛИКА ВНЕСЕНА.$1</span>')
                    .replace(/ВЫЧЕРКНУТ\.?([^.;\n]+)/g, '<span class="stamp-out">ВЫЧЕРКНУТ: $1</span>');
  }

  function nextStage() {
    for (var i = 0; i < Q.stages.length; i++) {
      if (state.p.done.indexOf(Q.stages[i].id) === -1) return Q.stages[i].id;
    }
    return 0;
  }

  function bindSeal(node) {
    if (!node) return;
    var timer = null;
    function start() { timer = setTimeout(() => { if (confirm('Сбросить дело и начать заново?')) { state.p = def(); Store.save(); go('/case'); route(); } }, 5000); }
    function stop() { clearTimeout(timer); }
    node.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => node.addEventListener(e, stop));
  }

  function topbar() {
    return '<div class="topbar">' +
      '<span class="seal-mini" id="seal-top">№13</span>' +
      '<span class="badge">' + Q.headerTitle + '</span>' +
      '<span style="margin-left:auto; margin-right: 15px;">ПАПКА №13</span>' +
      '<a class="link" href="#/case" style="margin-right:15px">МАТЕРИАЛЫ ДЕЛА</a>' +
      '<a class="link logout-btn" href="#" id="logout-btn">СМЕНИТЬ ДЕТЕКТИВА</a>' +
    '</div>';
  }

  function bindTopbar() {
    bindSeal(app.querySelector('#seal-top'));
    var logout = app.querySelector('#logout-btn');
    if (logout) {
      logout.addEventListener('click', function(e) {
        e.preventDefault();
        if (confirm('Сменить детектива?')) {
          Store.setSession(null);
          state.code = null; state.name = null; state.p = null;
          go('/');
        }
      });
    }
  }

  /* ==================== роутинг ==================== */
  function route() {
    var hash = location.hash.replace(/^#/, '') || '/';
    
    if (!state.code) return renderGate();
    if (!state.p.started) return renderActivate();
    if (state.p.finished) return renderClosed();
    if (!state.p.introRead && hash !== '/case') { location.hash = '/case'; return; }

    if (hash === '/case') return renderCase();
    if (hash === '/finale') return renderFinale();
    if (hash.indexOf('/stage/') === 0) {
      var n = parseInt(hash.split('/')[2], 10);
      return renderStage(n);
    }

    var nx = nextStage();
    if (nx) { location.hash = '/stage/' + nx; return; }
    location.hash = '/finale';
  }

  /* ==================== 1. вход по значку ==================== */
  function renderGate() {
    app.innerHTML =
      '<div class="screen center-screen"><div class="paper narrow center">' +
        '<div class="seal" id="seal">№13</div>' +
        '<h1 class="display">СЕКРЕТНО</h1>' +
        '<p class="lead">Материалы следственного дела выдаются только по номеру значка.</p>' +
        '<form id="gate-form" class="ans-form">' +
          '<input id="gate-code" class="input big" inputmode="numeric" autocomplete="off" placeholder="номер значка">' +
          '<button class="btn" type="submit">ВОЙТИ</button>' +
        '</form>' +
        '<p class="err" id="gate-err"></p>' +
        '<p class="tiny">Нет значка — вы не должны были это открывать.</p>' +
      '</div></div>';

    app.querySelector('#gate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = app.querySelector('#gate-code');
      var err = app.querySelector('#gate-err');
      var v = norm(input.value);

      if (v === norm(Q.adminCode)) { location.href = 'admin.html'; return; }

      var p = null;
      for (var i = 0; i < Q.participants.length; i++) {
        if (norm(Q.participants[i].code) === v) { p = Q.participants[i]; break; }
      }
      if (!p) {
        Sound.glitch();
        input.classList.remove('glitching'); void input.offsetWidth; input.classList.add('glitching');
        err.textContent = 'ЗАПИСЬ НЕ НАЙДЕНА В АРХИВЕ. Проверьте написание.';
        return;
      }
      state.code = p.code; state.name = p.name;
      state.p = Store.load(p.code);
      Store.setSession({ code: p.code, name: p.name });
      Sound.pop();
      Music.start();
      go(state.p.started ? '/' : '/activate');
    });
  }

  /* ==================== 2. код печати ==================== */
  function renderActivate() {
    app.innerHTML =
      '<div class="screen center-screen"><div class="paper narrow center">' +
        '<div class="seal" id="seal">№13</div>' +
        '<p class="doc-mark" style="border:none; padding:0; margin-bottom:20px;">АРХИВ СЫСКНЫХ ДЕЛ. ЭЛЕКТРОННАЯ ВЕРСИЯ. ПАПКА №13</p>' +
        '<p class="lead" style="text-align:left;">Папка, которую трижды убирали с полки, и трижды находили там же. Работники архива просят не передавать её в руки лиц, не связанных со следствием. Передали её вам - значит, вы связаны.</p>' +
        '<p class="lead" style="text-align:left; margin-bottom: 25px;">Вы держите жуткое дело…Архив открыт. Первая улика ждёт вас в переулке, где иски не заканчиваются со смертью истца.</p>' +
        '<form id="act-form" class="ans-form">' +
          '<input id="act-code" class="input big" autocomplete="off" placeholder="ОТКРЫТЬ ДЕЛО">' +
          '<button class="btn" type="submit">СНЯТЬ ПЕЧАТЬ</button>' +
        '</form>' +
        '<p class="err" id="act-err"></p>' +
        '<p class="tiny" style="margin-top:20px;">Подсказка - ответ на вопрос в папке номер 13</p>' +
        '<p class="tiny">(Ответ будет - 6, шесть)</p>' +
        '<p class="tiny" style="margin-top:25px; opacity:0.6;">Детектив: ' + esc(state.name) + '</p>' +
      '</div></div>';

    bindSeal(app.querySelector('#seal'));

    app.querySelector('#act-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = app.querySelector('#act-code');
      var err = app.querySelector('#act-err');
      var val = norm(input.value);
      var isOk = Q.activationCode.some(c => norm(c) === val);

      if (!isOk) {
        Sound.glitch();
        input.classList.remove('glitching'); void input.offsetWidth; input.classList.add('glitching');
        err.textContent = 'ЗАПИСЬ НЕ НАЙДЕНА В АРХИВЕ. Проверьте написание.';
        return;
      }
      Sound.stamp();
      Music.start();
      state.p.started = true; Store.save();
      go('/case');
    });
  }

  /* ==================== 3. материалы дела ==================== */
  function renderCase() {
    app.innerHTML =
      '<div class="screen">' + topbar() +
        '<div class="paper">' +
          '<p class="kicker">Архив · папка №13 · электронная копия</p>' +
          '<h1 class="display">ДЕЛО №13</h1>' +
          Q.caseIntro +
          suspectsBlock() +
          '<div style="margin-top:26px;text-align:center">' +
            '<button class="btn" id="start-btn">К ПЕРВОЙ ТОЧКЕ</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindTopbar();

    app.querySelector('#start-btn').addEventListener('click', function () {
      Sound.key();
      if (!state.p.introRead) { state.p.introRead = true; Store.save(); }
      var nx = nextStage();
      go(nx ? '/stage/' + nx : '/finale');
    });
  }

  function suspectsBlock() {
    var crossed = crossedSet();
    var html = '<div class="suspects-inline" style="margin-top:28px">' +
      '<p class="kicker">СПИСОК ПОДОЗРЕВАЕМЫХ</p><ul style="list-style:none;padding:0;margin:0">';
    Q.suspects.forEach(function (s) {
      var out = crossed.has(s.id);
      html += '<li class="' + (out ? 'out' : '') + '" style="display:flex;gap:10px;padding:7px 0;border-bottom:1px dotted var(--line);opacity:' + (out ? '.54' : '1') + '">' +
        '<span class="dot" style="width:8px;height:8px;border-radius:50%;background:' + (out ? 'var(--red)' : 'var(--accent)') + ';margin-top:8px;flex:none"></span>' +
        '<div><b style="font-family:var(--mono);font-size:12px;letter-spacing:.06em;font-weight:400;' + (out ? 'text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px' : '') + '">' + esc(s.name) + '</b>' +
        '<small style="display:block;font-family:var(--mono);font-size:10px;letter-spacing:.1em;color:var(--ink-dim)">' + esc(s.day) + '</small></div></li>';
    });
    return html + '</ul></div>';
  }

  function crossedSet() {
    var set = {};
    state.p.done.forEach(function (id) {
      var s = Q.stages.filter(function (x) { return x.id === id; })[0];
      if (s && s.crossedOut) s.crossedOut.forEach(function (c) { set[c] = true; });
    });
    return { has: function (id) { return !!set[id]; } };
  }

  /* ==================== 4. этап ==================== */
  function renderStage(n) {
    var stage = Q.stages.filter(s => s.id === n)[0];
    if (!stage) { go('/'); return; }

    var isDone = state.p.done.indexOf(stage.id) !== -1;
    var isNextStep = state.p.stageStep && state.p.stageStep[stage.id] === 'next';

    var sideHtml = '<ul>';
    Q.suspects.forEach(function (s) {
      var out = crossedSet().has(s.id);
      sideHtml += '<li class="' + (out ? 'out' : '') + '">' +
        '<span class="dot"></span><div><b>' + esc(s.name) + '</b><small>' + (out ? '✕ УЛИКА ПОЛУЧЕНА' : 'проверка не завершена') + '</small></div></li>';
    });
    sideHtml += '</ul>';

    app.innerHTML =
      '<div class="screen">' + topbar() +
        '<div class="stage-grid">' +
          '<main class="paper">' +
            '<p class="kicker">ТОЧКА ' + stage.id + ' ИЗ ' + Q.stages.length + ' · ' + esc(stage.address) + '</p>' +
            '<h2 class="display">' + esc(stage.title) + '</h2>' +
            '<figure class="figure"><img src="' + stage.image + '" alt="' + esc(stage.title) + '">' +
              '<figcaption>' + esc(stage.caption || '') + '</figcaption></figure>' +
            '<div id="stage-body"></div>' +
          '</main>' +
          '<aside class="paper suspects"><p class="kicker">СПИСОК ПОДОЗРЕВАЕМЫХ</p>' + sideHtml + '</aside>' +
        '</div>' +
      '</div>';

    bindTopbar();

    var body = app.querySelector('#stage-body');
    if (isDone) {
      body.innerHTML = '<div class="verdict"><span class="typed">' + formatVerdict(stage.caseText) + '</span></div>' +
                       '<div style="margin-top:20px"><button class="btn" onclick="location.hash=\'' + (nextStage() ? '#/stage/' + nextStage() : '#/finale') + '\'">ДАЛЬШЕ</button></div>';
    } else if (isNextStep) {
      renderNextQuestion(body, stage);
    } else {
      renderMainQuestion(body, stage);
    }
  }

  function renderMainQuestion(box, stage) {
    box.innerHTML =
      '<div class="question">' + stage.question + '</div>' +
      '<form id="ans-form" class="ans-form">' +
        '<input id="ans" class="input" autocomplete="off" placeholder="код или слово">' +
        '<button class="btn" type="submit">ВНЕСТИ В ДЕЛО</button>' +
      '</form>' +
      '<div class="hints" id="hints"></div>';

    renderHints(stage);

    box.querySelector('#ans-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = box.querySelector('#ans');
      var ok = stage.answers.some(a => ansEq(input.value, resolve(a)));
      if (!ok) {
        Sound.glitch();
        input.classList.remove('glitching'); void input.offsetWidth; input.classList.add('glitching');
        toast('ЗАПИСЬ НЕ НАЙДЕНА В АРХИВЕ. Проверьте написание.');
        return;
      }
      Sound.stamp();
      state.p.stageStep = state.p.stageStep || {};
      state.p.stageStep[stage.id] = 'next';
      Store.save();
      renderStage(stage.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function renderHints(stage) {
    var box = app.querySelector('#hints');
    if (!box) return;
    var used = state.p.hints[stage.id] || 0;
    var html = '<p class="kicker">ПОДСКАЗКИ СЛЕДСТВИЯ</p><div class="hint-btns">';
    [1, 2, 3].forEach(i => { 
      if (stage.hints.length >= i) {
        html += '<button class="hint-btn" data-i="' + i + '"' + (i <= used ? ' disabled' : '') + '>ПОКАЗАТЬ ПОДСКАЗКУ ' + roman(i) + '</button>'; 
      }
    });
    html += '</div><div class="hint-list">';
    stage.hints.slice(0, used).forEach((t, i) => { html += '<p class="hint"><b>' + roman(i + 1) + '.</b> ' + esc(t) + '</p>'; });
    html += '</div>';
    box.innerHTML = html;

    box.querySelectorAll('.hint-btn').forEach(b => {
      b.addEventListener('click', function () {
        state.p.hints[stage.id] = Math.max(state.p.hints[stage.id] || 0, parseInt(b.dataset.i, 10));
        Store.save();
        Sound.key();
        renderHints(stage);
      });
    });
  }

  function renderNextQuestion(box, stage) {
    box.innerHTML =
      '<div class="verdict"><span class="typed">' + formatVerdict(stage.caseText) + '</span></div>' +
      (stage.cipher ? '<div class="cipher" id="cipher-block" style="margin-top:20px">' +
        '<p class="kicker">ШИФР К СЛЕДУЮЩЕЙ ТОЧКЕ</p>' +
        '<p class="cipher-text">' + esc(stage.cipher) + '</p>' +
      '</div>' : '') +
      '<div class="question" style="margin-top:20px">' + (stage.nextQuestion || 'Введите ответ, чтобы продолжить.') + '</div>' +
      '<form id="next-form" class="ans-form">' +
        '<input id="next-ans" class="input" autocomplete="off" placeholder="ответ">' +
        '<button class="btn" type="submit">СЛЕДУЮЩИЙ ПУНКТ</button>' +
      '</form>' +
      '<button class="btn ghost" id="show-cipher" style="margin-top:10px">Показать шифр заново</button>';

    box.querySelector('#show-cipher').addEventListener('click', function() {
      var block = box.querySelector('#cipher-block');
      if (block) {
        block.scrollIntoView({ behavior: 'smooth' });
        var txt = block.querySelector('.cipher-text');
        if (txt) {
          txt.style.transition = 'color 0.3s';
          txt.style.color = '#fff';
          setTimeout(() => txt.style.color = 'var(--accent)', 1000);
        }
      }
    });

    box.querySelector('#next-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = box.querySelector('#next-ans');
      var ok = stage.nextAnswers.some(a => ansEq(input.value, resolve(a)));
      if (!ok) {
        Sound.glitch();
        input.classList.remove('glitching'); void input.offsetWidth; input.classList.add('glitching');
        toast('ЗАПИСЬ НЕ НАЙДЕНА В АРХИВЕ. Проверьте написание.');
        return;
      }
      Sound.stamp();
      if (state.p.done.indexOf(stage.id) === -1) state.p.done.push(stage.id);
      Store.save();
      var nx = nextStage();
      go(nx ? '/stage/' + nx : '/finale');
    });
  }

  /* ==================== 5. финал ==================== */
  function renderFinale() {
    app.innerHTML =
      '<div class="screen">' + topbar() +
        '<div class="paper narrow center">' +
          '<p class="kicker">' + esc(Q.finale.address) + '</p>' +
          '<figure class="figure"><img src="' + Q.finale.image + '" alt="Верхняя Набережная"></figure>' +
          '<h2 class="display">СКАЖИ ИМЯ</h2>' +
          '<p class="tiny">имя, что стоит на доме, где всё началось.</p>' +
          '<form id="fin-form" class="ans-form">' +
            '<input id="fin" class="input big" autocomplete="off" placeholder="имя">' +
            '<button class="btn" type="submit">СКАЗАТЬ</button>' +
          '</form>' +
          '<p class="err" id="fin-err"></p>' +
          '<button class="btn ghost" id="show-fin-hint" style="margin-top:15px">Показать подсказку</button>' +
          '<p class="tiny" id="fin-hint-text" style="display:none; margin-top:10px;">' + esc(Q.finale.hint) + '</p>' +
        '</div>' +
      '</div>';

    bindTopbar();

    app.querySelector('#show-fin-hint').addEventListener('click', function() {
      this.style.display = 'none';
      app.querySelector('#fin-hint-text').style.display = 'block';
      Sound.key();
    });

    app.querySelector('#fin-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = app.querySelector('#fin');
      var err = app.querySelector('#fin-err');
      if (!Q.finale.answers.some(a => ansEq(input.value, a))) {
        Sound.glitch();
        input.classList.remove('glitching'); void input.offsetWidth; input.classList.add('glitching');
        err.textContent = 'Имя не совпало.';
        return;
      }
      playEnding();
    });
  }

  function playEnding() {
    skipAll = false;
    app.innerHTML =
      '<div class="screen ending-screen">' +
        '<pre class="ending" id="ending"></pre>' +
        '<button class="btn ghost" id="skip-ending" style="margin-top:20px; display:none;">пропустить печать</button>' +
      '</div>';

    var node = app.querySelector('#ending');
    var skipBtn = app.querySelector('#skip-ending');
    
    setTimeout(() => { if(skipBtn) skipBtn.style.display = 'inline-block'; }, 5000);

    skipBtn.addEventListener('click', function () { 
      skipAll = true; 
      this.remove(); 
    });

    typeInto(node, Q.finale.text, 60, function () { return skipAll; }).then(function () {
      var skipBtn = app.querySelector('#skip-ending');
      if (skipBtn) skipBtn.remove();

      var closed = document.createElement('div');
      closed.className = 'closed';
      closed.innerHTML = 'ДЕЛО №13 ЗАКРЫТО';
      closed.style.marginTop = '40px';
      app.querySelector('.ending-screen').appendChild(closed);
      
      Sound.stamp();
      state.p.finished = true; Store.save();
      
      var restart = document.createElement('button');
      restart.className = 'btn ghost';
      restart.style.marginTop = '40px';
      restart.textContent = 'НАЧАТЬ ЗАНОВО';
      restart.onclick = function() {
        if(confirm('Начать заново?')) {
          state.p = def(); Store.save(); go('/case'); route();
        }
      };
      app.querySelector('.ending-screen').appendChild(restart);
    });
  }

  /* ==================== 6. закрыто ==================== */
  function renderClosed() {
    app.innerHTML =
      '<div class="screen center-screen"><div class="paper narrow center">' +
        '<p class="kicker">архив · папка №13</p>' +
        '<h1 class="display">ДЕЛО №13 ЗАКРЫТО</h1>' +
        '<p class="lead">Список пуст. Семь имён — семь помет.<br>Убийца — не человек.</p>' +
        '<p class="tiny" style="margin-top:18px">Дальше — глинтвейн в «Кроликах». Столик у стены свободен.</p>' +
        '<div style="margin-top:26px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
          '<button class="btn ghost" id="reopen">начать заново</button>' +
          '<a class="btn ghost" href="#/case">перечитать дело</a>' +
        '</div>' +
        '<div class="seal" id="seal" style="margin:28px auto 0">№13</div>' +
        '<p class="tiny">Детектив: ' + esc(state.name) + '</p>' +
      '</div></div>';

    bindSeal(app.querySelector('#seal'));
    app.querySelector('#reopen').addEventListener('click', function () {
      if (!confirm('Сбросить и пройти заново?')) return;
      state.p = def(); Store.save();
      go('/case'); route();
    });
  }

  /* ==================== запуск ==================== */
  function init() {
    var s = Store.session();
    if (s && s.code) { state.code = s.code; state.name = s.name; state.p = Store.load(s.code); }

    var st = document.getElementById('sound-toggle');
    function paintSound() { st.textContent = Sound.on ? '◍' : '◌'; st.classList.toggle('off', !Sound.on); }
    paintSound();
    st.addEventListener('click', function () {
      Sound.on = !Sound.on;
      paintSound();
      if (Sound.on) { Sound.pop(); Music.start(); } else { Music.stop(); }
    });

    window.addEventListener('hashchange', route);
    route();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
