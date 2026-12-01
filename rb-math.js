/* ==========================================================================
   RB — FORMAT MATEMATIKA
   AI sering menulis rumus sebagai LaTeX (\frac{1}{2}, x^{2}, \sqrt{16}).
   Teks itu dulu tampil apa adanya ("\frac{1}{2}") dan sulit dibaca. Modul ini
   mengubahnya menjadi bentuk linear yang rapi (pecahan berslash, pangkat/
   indeks memakai <sup>/<sub>, simbol Unicode) tanpa library dan tanpa
   mengubah teks biasa.

   Dipakai oleh fmt() di index.html, jadi berlaku untuk pembahasan latihan,
   bank soal, dan jawaban tutor.
   ========================================================================== */
(function (root) {
  'use strict';

  var SYM = {
    times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', ast: '∗', star: '⋆',
    le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼', propto: '∝',
    infty: '∞', pi: 'π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ',
    epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ',
    iota: 'ι', kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ', nu: 'ν', xi: 'ξ',
    rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', upsilon: 'υ', phi: 'φ', Phi: 'Φ',
    chi: 'χ', psi: 'ψ', omega: 'ω', Omega: 'Ω',
    sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮', partial: '∂', nabla: '∇',
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
    Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', implies: '⇒', iff: '⇔',
    mapsto: '↦', uparrow: '↑', downarrow: '↓',
    degree: '°', circ: '°', angle: '∠', perp: '⊥', parallel: '∥', triangle: '△',
    forall: '∀', exists: '∃', nexists: '∄', emptyset: '∅', varnothing: '∅',
    in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃',
    supseteq: '⊇', cup: '∪', cap: '∩', setminus: '∖', land: '∧', lor: '∨', neg: '¬',
    ldots: '…', dots: '…', cdots: '⋯', therefore: '∴', because: '∵',
    sin: 'sin', cos: 'cos', tan: 'tan', cot: 'cot', sec: 'sec', csc: 'csc',
    arcsin: 'arcsin', arccos: 'arccos', arctan: 'arctan',
    log: 'log', ln: 'ln', lg: 'lg', lim: 'lim', max: 'max', min: 'min', det: 'det',
    gcd: 'gcd', lcm: 'lcm', mod: 'mod'
  };

  /* Pembungkus yang isinya dipertahankan apa adanya. */
  var WRAP = /\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g;

  function fmt(t) {
    var s = String(t == null ? '' : t);
    if (s.indexOf('\\') < 0 && s.indexOf('$') < 0 && s.indexOf('^') < 0
      && s.indexOf('_{') < 0 && !/_[0-9]/.test(s)) return s;

    /* pembatas matematika: \( \) \[ \] $ $$ */
    s = s.replace(/\\\(/g, '').replace(/\\\)/g, '')
      .replace(/\\\[/g, '').replace(/\\\]/g, '')
      .replace(/\$\$/g, '').replace(/\$/g, '');

    /* \frac{a}{b} -> (a)/(b)  (termasuk \dfrac dan \tfrac), maksimal 3 lapis */
    for (var i = 0; i < 3; i++) s = s.replace(WRAP, function (_, a, b) { return '(' + a + ')/(' + b + ')'; });

    /* \sqrt[n]{x} -> x^(1/n); \sqrt{x} -> √(x) */
    s = s.replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, function (_, n, x) { return x + '^(' + n + '/1)'.replace('/1', ''); });
    s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
    s = s.replace(/\\sqrt\s*([A-Za-z0-9])/g, '√($1)');

    /* \text{...}, \mathrm{...}, \mathbf{...}, \operatorname{...} -> isi */
    s = s.replace(/\\(?:text|textrm|textbf|textit|mathrm|mathbf|mathit|mathbb|mathcal|operatorname|boxed)\s*\{([^{}]*)\}/g, '$1');

    /* pangkat & indeks */
    s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>');
    s = s.replace(/\^([0-9A-Za-z])/g, '<sup>$1</sup>');
    s = s.replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>');
    s = s.replace(/_([0-9])/g, '<sub>$1</sub>');

    /* simbol \nama -> Unicode (hanya nama yang dikenal) */
    s = s.replace(/\\([A-Za-z]+)/g, function (m, name) {
      return Object.prototype.hasOwnProperty.call(SYM, name) ? SYM[name] : m;
    });

    /* sisa perintah pemformatan LaTeX */
    s = s.replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|big|Big)\b/g, '')
      .replace(/\\[,;:]|\\q?quad|\\ /g, ' ')
      .replace(/\\!/g, '')
      .replace(/\\([{}])/g, '$1')
      .replace(/\\\\/g, '')
      .replace(/\\([A-Za-z]+)/g, '');

    /* rapikan spasi ganda yang tersisa dari pembatas */
    s = s.replace(/[ \t]{2,}/g, ' ');
    return s;
  }

  root.rbMathFmt = fmt;
  if (typeof module !== 'undefined' && module.exports) module.exports = fmt;
})(typeof window !== 'undefined' ? window : globalThis);
