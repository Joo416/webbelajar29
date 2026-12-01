/* ==========================================================================
   RB — MODE FOKUS (timer belajar & istirahat)
   Satu interval 1 detik berbasis timestamp, jadi tetap akurat walau tab
   sempat ditidurkan perangkat. Tidak ada animasi berat, tidak ada library.

   Alur: Fokus belajar -> Istirahat -> Fokus -> ... dan setelah `cycles`
   sesi belajar, istirahat panjang. Semua durasi bisa diatur dan disimpan di
   perangkat (localStorage) supaya pengaturan tidak hilang saat muat ulang.
   ========================================================================== */
(function (root) {
  'use strict';

  var KEY = 'rb_focus_v1';
  var DEF = { study: 25, rest: 5, long: 15, cycles: 4, auto: true, sound: true };
  var cfg = { study: DEF.study, rest: DEF.rest, long: DEF.long, cycles: DEF.cycles, auto: DEF.auto, sound: DEF.sound };
  var S = { phase: 'study', cycle: 0, left: DEF.study * 60, endAt: 0, running: false };
  var timer = 0, actx = null;

  /* ---------- bagian murni (diuji tanpa DOM) ---------- */
  function clamp(n, lo, hi, d) {
    n = Math.round(Number(n));
    if (!isFinite(n)) n = d;
    return Math.max(lo, Math.min(hi, n));
  }
  function phaseMinutes(p, c) {
    c = c || cfg;
    var d = DEF[p] != null ? DEF[p] : DEF.study;
    return clamp(c[p] != null ? c[p] : d, 1, 180, d);
  }
  function phaseLabel(p) {
    return p === 'rest' ? 'Istirahat' : p === 'long' ? 'Istirahat panjang' : 'Fokus belajar';
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  /* `cycle` = jumlah sesi belajar yang sudah selesai. */
  function nextPhase(phase, cycle, c) {
    c = c || cfg;
    if (phase === 'study') {
      var n = (Number(cycle) || 0) + 1;
      var every = Math.max(1, clamp(c.cycles, 1, 12, DEF.cycles));
      return { phase: n % every === 0 ? 'long' : 'rest', cycle: n };
    }
    return { phase: 'study', cycle: Number(cycle) || 0 };
  }

  /* ---------- penyimpanan ---------- */
  function save() {
    try {
      root.localStorage.setItem(KEY, JSON.stringify({
        cfg: cfg, phase: S.phase, cycle: S.cycle, left: S.left,
        running: S.running, endAt: S.endAt
      }));
    } catch (e) { }
  }
  function restore() {
    var o = null;
    try { o = JSON.parse(root.localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o) return;
    if (o.cfg) Object.keys(DEF).forEach(function (k) {
      if (o.cfg[k] == null) return;
      cfg[k] = k === 'auto' || k === 'sound' ? !!o.cfg[k] : clamp(o.cfg[k], 1, 180, DEF[k]);
    });
    if (o.phase === 'rest' || o.phase === 'long' || o.phase === 'study') S.phase = o.phase;
    S.cycle = Math.max(0, Math.round(+o.cycle || 0));
    S.left = clamp(o.left, 0, 180 * 60, phaseMinutes(S.phase) * 60);
    if (o.running && +o.endAt > Date.now()) {
      S.running = true;
      S.endAt = +o.endAt;
      S.left = Math.max(0, Math.round((S.endAt - Date.now()) / 1000));
      loop(true);
    } else if (o.running) {
      /* Waktu habis saat web ditutup: mulai fase berikutnya dengan tenang. */
      var nx = nextPhase(S.phase, S.cycle, cfg);
      S.phase = nx.phase; S.cycle = nx.cycle;
      S.left = phaseMinutes(S.phase) * 60;
    }
  }

  /* ---------- suara ---------- */
  function beep() {
    if (!cfg.sound) return;
    try {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      [0, 0.22].forEach(function (delay, i) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = i ? 880 : 660;
        g.gain.setValueAtTime(0.0001, actx.currentTime + delay);
        g.gain.exponentialRampToValueAtTime(0.16, actx.currentTime + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + delay + 0.2);
        o.connect(g); g.connect(actx.destination);
        o.start(actx.currentTime + delay);
        o.stop(actx.currentTime + delay + 0.22);
      });
    } catch (e) { }
  }

  /* ---------- inti timer ---------- */
  function loop(on) {
    clearInterval(timer);
    timer = 0;
    if (!S.running) { paint(); return; }
    timer = setInterval(tick, 1000);
    if (on) paint();
  }
  function tick() {
    if (!S.running) return;
    var left = Math.max(0, Math.round((S.endAt - Date.now()) / 1000));
    if (left !== S.left) { S.left = left; paint(); }
    if (left <= 0) endPhase();
  }
  function endPhase() {
    beep();
    var nx = nextPhase(S.phase, S.cycle, cfg);
    S.phase = nx.phase;
    S.cycle = nx.cycle;
    S.left = phaseMinutes(S.phase) * 60;
    if (cfg.auto) {
      S.running = true;
      S.endAt = Date.now() + S.left * 1000;
    } else {
      S.running = false;
      clearInterval(timer); timer = 0;
    }
    save();
    paint();
    if (cfg.auto) loop();
    if (typeof root.v21Toast === 'function') {
      root.v21Toast(phaseLabel(S.phase) + ' ' + mmss(S.left) + ' — waktunya ' + (S.phase === 'study' ? 'belajar' : 'istirahat'));
    }
  }

  function toggle() {
    if (S.running) {
      S.left = Math.max(0, Math.round((S.endAt - Date.now()) / 1000));
      S.running = false;
      clearInterval(timer); timer = 0;
    } else {
      if (S.left <= 0) S.left = phaseMinutes(S.phase) * 60;
      S.endAt = Date.now() + S.left * 1000;
      S.running = true;
      loop();
    }
    save();
    paint();
  }
  function skip() {
    var nx = nextPhase(S.phase, S.cycle, cfg);
    S.phase = nx.phase;
    S.cycle = nx.cycle;
    S.left = phaseMinutes(S.phase) * 60;
    if (S.running) S.endAt = Date.now() + S.left * 1000;
    save();
    paint();
    loop();
  }
  function reset() {
    S.phase = 'study';
    S.cycle = 0;
    S.left = phaseMinutes('study') * 60;
    S.running = false;
    clearInterval(timer); timer = 0;
    save();
    paint();
  }
  function setCfg(k, v) {
    if (!(k in DEF)) return;
    if (k === 'auto' || k === 'sound') cfg[k] = !!v;
    else if (k === 'cycles') cfg[k] = clamp(v, 1, 12, DEF.cycles);
    else cfg[k] = clamp(v, 1, 180, DEF[k]);
    /* Fase yang sedang diam mengikuti durasi baru. */
    if (!S.running) S.left = phaseMinutes(S.phase) * 60;
    save();
    paint();
  }
  function preset(study, rest) {
    cfg.study = clamp(study, 1, 180, DEF.study);
    cfg.rest = clamp(rest, 1, 180, DEF.rest);
    S.phase = 'study';
    S.cycle = 0;
    S.running = false;
    S.left = cfg.study * 60;
    clearInterval(timer); timer = 0;
    save();
    paint();
    if (typeof root.v21Toast === 'function') root.v21Toast('Fokus ' + cfg.study + ' menit · istirahat ' + cfg.rest + ' menit');
  }

  /* ---------- tampilan ---------- */
  function $(id) { return root.document.getElementById(id); }
  function paint() {
    var t = $('rbf-time');
    if (t) t.textContent = mmss(S.left);
    var ph = $('rbf-phase');
    if (ph) ph.textContent = phaseLabel(S.phase) + (S.running ? '' : ' · jeda');
    var badge = $('rbf-badge');
    if (badge) badge.textContent = S.phase === 'study' ? 'Sesi ' + (S.cycle + 1) : 'Istirahat ' + S.cycle;
    var btn = $('rbf-toggle');
    if (btn) btn.textContent = S.running ? '⏸ Jeda' : '▶ Mulai';
    var pill = $('rbf-pill');
    if (pill) {
      pill.textContent = (S.phase === 'study' ? '⏱ ' : '☕ ') + mmss(S.left);
      pill.className = 'rbf-pill' + (S.running ? ' on' : '') + (S.phase === 'study' ? '' : ' rest');
      pill.hidden = !S.running;
      pill.setAttribute('aria-label', phaseLabel(S.phase) + ' ' + mmss(S.left) + (S.running ? '' : ' (jeda)'));
    }
    var st = $('rbf-study'), rs = $('rbf-rest'), lg = $('rbf-long'), cy = $('rbf-cycles');
    if (st && root.document.activeElement !== st) st.value = cfg.study;
    if (rs && root.document.activeElement !== rs) rs.value = cfg.rest;
    if (lg && root.document.activeElement !== lg) lg.value = cfg.long;
    if (cy && root.document.activeElement !== cy) cy.value = cfg.cycles;
    var au = $('rbf-auto'), so = $('rbf-sound');
    if (au) au.checked = !!cfg.auto;
    if (so) so.checked = !!cfg.sound;
  }

  function cardHtml() {
    return '<div class="card rbf-card" id="rbf-card">'
      + '<div class="rb-card-head"><h3>⏱️ Mode fokus</h3><span class="rbf-badge" id="rbf-badge">Sesi 1</span></div>'
      + '<div class="rbf-main"><div class="rbf-time" id="rbf-time">25:00</div>'
      + '<div><div class="rbf-phase" id="rbf-phase">Fokus belajar</div>'
      + '<div class="rb-note" style="margin:0">Belajar tanpa jeda sampai timer selesai, lalu istirahat otomatis.</div></div></div>'
      + '<div class="rbf-presets"><button type="button" class="x" onclick="rbFocusPreset(25,5)">25 / 5</button>'
      + '<button type="button" class="x" onclick="rbFocusPreset(50,10)">50 / 10</button>'
      + '<button type="button" class="x" onclick="rbFocusPreset(90,20)">90 / 20</button></div>'
      + '<div class="rbf-controls"><button type="button" class="btn" id="rbf-toggle" onclick="rbFocusToggle()">▶ Mulai</button>'
      + '<button type="button" class="btn alt" onclick="rbFocusSkip()">Lewati</button>'
      + '<button type="button" class="btn alt" onclick="rbFocusReset()">Reset</button></div>'
      + '<details class="rbf-cfgwrap"><summary class="x">⚙️ Atur durasi</summary>'
      + '<div class="rbf-cfg">'
      + '<label>Belajar (menit)<input id="rbf-study" type="number" min="1" max="180" inputmode="numeric" onchange="rbFocusSet(\'study\',this.value)"></label>'
      + '<label>Istirahat<input id="rbf-rest" type="number" min="1" max="180" inputmode="numeric" onchange="rbFocusSet(\'rest\',this.value)"></label>'
      + '<label>Istirahat panjang<input id="rbf-long" type="number" min="1" max="180" inputmode="numeric" onchange="rbFocusSet(\'long\',this.value)"></label>'
      + '<label>Istirahat panjang tiap<input id="rbf-cycles" type="number" min="1" max="12" inputmode="numeric" onchange="rbFocusSet(\'cycles\',this.value)"></label>'
      + '</div><div class="rbf-checks">'
      + '<label class="rbf-check"><input id="rbf-auto" type="checkbox" onchange="rbFocusSet(\'auto\',this.checked)"> Lanjut otomatis</label>'
      + '<label class="rbf-check"><input id="rbf-sound" type="checkbox" onchange="rbFocusSet(\'sound\',this.checked)"> Bunyi saat fase berganti</label>'
      + '</div></details></div>';
  }

  function mount() {
    var hero = root.document.querySelector('#pane .rb-hero');
    if (!hero) return;
    var old = $('rbf-card');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    hero.insertAdjacentHTML('afterend', cardHtml());
    paint();
  }

  function mountPill() {
    if ($('rbf-pill')) return;
    var b = root.document.createElement('button');
    b.id = 'rbf-pill';
    b.type = 'button';
    b.className = 'rbf-pill';
    b.hidden = true;
    b.setAttribute('onclick', 'rbFocusGo()');
    root.document.body.appendChild(b);
  }

  function go() {
    if (typeof root.v21Home === 'function') root.v21Home();
    else if (root.S && typeof root.home === 'function') { root.S.tab = 'beranda'; root.home(); }
    setTimeout(function () {
      var c = $('rbf-card');
      if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
  }

  /* ---------- ekspor ---------- */
  var API = {
    cfg: cfg, state: S,
    mmss: mmss, nextPhase: nextPhase, phaseMinutes: phaseMinutes, phaseLabel: phaseLabel,
    toggle: toggle, skip: skip, reset: reset, set: setCfg, preset: preset,
    mount: mount, paint: paint
  };
  root.RBFO = API;

  root.rbFocusToggle = toggle;
  root.rbFocusSkip = skip;
  root.rbFocusReset = reset;
  root.rbFocusSet = setCfg;
  root.rbFocusPreset = preset;
  root.rbFocusGo = go;

  /* ---------- sambungkan ke Beranda ---------- */
  restore();
  function hook() {
    mountPill();
    if (typeof root.pBeranda === 'function' && !root.pBeranda.__rbf) {
      var base = root.pBeranda;
      var wrapped = function () {
        var r = base.apply(this, arguments);
        try { mount(); } catch (e) { if (root.console) console.warn('Timer fokus:', e && e.message); }
        return r;
      };
      wrapped.__rbf = true;
      root.pBeranda = wrapped;
    }
    paint();
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', hook);
  else hook();
})(typeof window !== 'undefined' ? window : globalThis);
