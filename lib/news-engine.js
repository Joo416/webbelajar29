/* =====================================================================
   RUANG BELAJAR — MESIN ANALISIS NEWS XAUUSD (NFP / CPI / PPI / FOMC)
   Aturan tetap, transparan, dan deterministik. Tidak memanggil jaringan.
   Semua angka berasal dari input pengguna atau sumber resmi yang
   diserahkan oleh pemanggil. Positif = dovish = mendukung XAUUSD.
   ===================================================================== */
'use strict';

const TYPES = ['NFP', 'CPI', 'PPI', 'FOMC'];
const BIAS = { BULLISH: 'BULLISH', BEARISH: 'BEARISH', NEUTRAL: 'NEUTRAL', MIXED: 'CAMPURAN' };

function num(v) {
  if (v == null) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/,/g, '').replace(/%/g, '').replace(/\s+/g, '');
  if (!s) return null;
  const m = /^(-?\d+(?:\.\d+)?)(k|rb|ribu)?$/i.exec(s);
  if (!m) { const x = Number(s); return Number.isFinite(x) ? x : null; }
  const x = Number(m[1]);
  return m[2] ? x : x;
}
function kNum(v) {
  const x = num(v);
  if (x == null) return null;
  return Math.abs(x) > 5000 ? x / 1000 : x;
}
const r2 = v => (v == null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
const r4 = v => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10000) / 10000);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = (v, unit) => (v == null ? '—' : String(v) + (unit || ''));

/* Satu komponen: actual vs forecast. higherIsDovish=true berarti nilai
   lebih tinggi dari forecast bersifat dovish untuk Gold (mis. pengangguran). */
function component(cfg) {
  const o = {
    key: cfg.key, label: cfg.label, weight: cfg.weight, unit: cfg.unit || '',
    actual: cfg.actual, forecast: cfg.forecast, previous: cfg.previous == null ? null : cfg.previous,
    surprise: null, direction: 'unknown', score: 0, used: false, note: ''
  };
  if (o.actual == null || o.forecast == null) { o.note = o.actual == null && o.forecast == null ? 'Actual dan Forecast belum diisi' : o.actual == null ? 'Actual belum diisi' : 'Forecast belum diisi'; return o; }
  const d = r4(o.actual - o.forecast);
  o.surprise = d;
  if (cfg.previous != null) o.changePrev = r4(o.actual - cfg.previous);
  const eps = cfg.eps == null ? (cfg.unit === 'K' ? 1 : 0.005) : cfg.eps;
  if (Math.abs(d) <= eps) { o.direction = 'netral'; o.used = true; o.note = 'Sesuai Forecast'; return o; }
  const sign = cfg.higherIsDovish ? (d > 0 ? 1 : -1) : (d > 0 ? -1 : 1);
  const scale = cfg.scale || 0.2;
  const mag = clamp(Math.abs(d) / scale, 0, 1);
  o.score = r4(sign * Math.max(0.12, mag));
  o.direction = o.score > 0 ? 'dovish' : 'hawkish';
  o.used = true;
  o.note = cfg.note || '';
  return o;
}

function buildNFP(d) {
  const nfpA = kNum(d.nfp_actual), nfpF = kNum(d.nfp_forecast), nfpP = kNum(d.nfp_previous);
  const rev = kNum(d.revision);
  const urA = num(d.ur_actual), urF = num(d.ur_forecast), urP = num(d.ur_previous);
  const comps = [];
  comps.push(component({ key: 'nfp', label: 'Nonfarm Payrolls', unit: 'K', actual: nfpA, forecast: nfpF, previous: nfpP, weight: 25, scale: 75, higherIsDovish: false }));
  comps.push(component({ key: 'ur', label: 'Unemployment Rate', unit: '%', actual: urA, forecast: urF, previous: urP, weight: 15, scale: 0.2, higherIsDovish: true }));
  comps.push(component({ key: 'ahe_mom', label: 'Average Hourly Earnings MoM', unit: '%', actual: num(d.ahe_mom_actual), forecast: num(d.ahe_mom_forecast), previous: num(d.ahe_mom_previous), weight: 15, scale: 0.2, higherIsDovish: false }));
  comps.push(component({ key: 'ahe_yoy', label: 'Average Hourly Earnings YoY', unit: '%', actual: num(d.ahe_yoy_actual), forecast: num(d.ahe_yoy_forecast), previous: num(d.ahe_yoy_previous), weight: 10, scale: 0.3, higherIsDovish: false }));
  comps.push(component({ key: 'hours', label: 'Average Weekly Hours', unit: 'jam', actual: num(d.hours_actual), forecast: num(d.hours_forecast), previous: num(d.hours_previous), weight: 5, scale: 0.2, higherIsDovish: false, eps: 0.01 }));
  comps.push(component({ key: 'revision', label: 'Previous Revisions', unit: 'K', actual: rev, forecast: 0, previous: null, weight: 10, scale: 50, higherIsDovish: false, eps: 0.5 }));
  /* Participation dinilai bersama pengangguran, bukan suara terpisah. */
  const pa = num(d.participation_actual), pf = num(d.participation_forecast), pp = num(d.participation_previous);
  const part = component({ key: 'participation', label: 'Labor Force Participation Rate', unit: '%', actual: pa, forecast: pf, previous: pp, weight: 5, scale: 0.2, higherIsDovish: false, eps: 0.01 });
  if (part.used && part.direction !== 'netral' && comps[1].used && comps[1].direction !== 'netral') {
    const urUp = comps[1].direction === 'dovish';
    const partUp = (pa - pf) > 0;
    if (urUp && partUp) { part.score = 0.15; part.direction = 'dovish'; part.note = 'Pengangguran naik karena lebih banyak orang masuk angkatan kerja: sinyal dovish melemah.'; }
    else if (urUp && !partUp) { part.score = 0.8; part.direction = 'dovish'; part.note = 'Pengangguran naik dan partisipasi turun: pelemahan tenaga kerja lebih nyata.'; }
    else if (!urUp && partUp) { part.score = -0.5; part.direction = 'hawkish'; part.note = 'Pengangguran turun dan partisipasi naik: pasar tenaga kerja kuat.'; }
    else { part.score = -0.15; part.direction = 'hawkish'; part.note = 'Pengangguran turun tetapi partisipasi turun: sinyal hawkish lemah.'; }
  } else if (part.used) part.note = 'Dinilai bersama Unemployment Rate.';
  comps.push(part);
  return comps;
}

function buildCPI(d) {
  return [
    component({ key: 'cpi_mom', label: 'Headline CPI MoM', unit: '%', actual: num(d.cpi_mom_actual), forecast: num(d.cpi_mom_forecast), previous: num(d.cpi_mom_previous), weight: 12, scale: 0.2, higherIsDovish: false }),
    component({ key: 'cpi_yoy', label: 'Headline CPI YoY', unit: '%', actual: num(d.cpi_yoy_actual), forecast: num(d.cpi_yoy_forecast), previous: num(d.cpi_yoy_previous), weight: 8, scale: 0.3, higherIsDovish: false }),
    component({ key: 'core_mom', label: 'Core CPI MoM', unit: '%', actual: num(d.core_mom_actual), forecast: num(d.core_mom_forecast), previous: num(d.core_mom_previous), weight: 25, scale: 0.2, higherIsDovish: false }),
    component({ key: 'core_yoy', label: 'Core CPI YoY', unit: '%', actual: num(d.core_yoy_actual), forecast: num(d.core_yoy_forecast), previous: num(d.core_yoy_previous), weight: 15, scale: 0.3, higherIsDovish: false }),
    component({ key: 'shelter', label: 'Shelter MoM', unit: '%', actual: num(d.shelter_actual), forecast: num(d.shelter_forecast), previous: num(d.shelter_previous), weight: 12, scale: 0.2, higherIsDovish: false }),
    component({ key: 'services', label: 'Services less energy MoM', unit: '%', actual: num(d.services_actual), forecast: num(d.services_forecast), previous: num(d.services_previous), weight: 15, scale: 0.2, higherIsDovish: false })
  ];
}

function buildPPI(d) {
  return [
    component({ key: 'ppi_mom', label: 'Final Demand PPI MoM', unit: '%', actual: num(d.ppi_mom_actual), forecast: num(d.ppi_mom_forecast), previous: num(d.ppi_mom_previous), weight: 15, scale: 0.2, higherIsDovish: false }),
    component({ key: 'ppi_yoy', label: 'Final Demand PPI YoY', unit: '%', actual: num(d.ppi_yoy_actual), forecast: num(d.ppi_yoy_forecast), previous: num(d.ppi_yoy_previous), weight: 10, scale: 0.3, higherIsDovish: false }),
    component({ key: 'goods', label: 'Final Demand Goods MoM', unit: '%', actual: num(d.goods_actual), forecast: num(d.goods_forecast), previous: num(d.goods_previous), weight: 5, scale: 0.3, higherIsDovish: false }),
    component({ key: 'services', label: 'Final Demand Services MoM', unit: '%', actual: num(d.services_actual), forecast: num(d.services_forecast), previous: num(d.services_previous), weight: 15, scale: 0.2, higherIsDovish: false }),
    component({ key: 'lessfe', label: 'Less Foods & Energy MoM', unit: '%', actual: num(d.lessfe_actual), forecast: num(d.lessfe_forecast), previous: num(d.lessfe_previous), weight: 10, scale: 0.2, higherIsDovish: false }),
    component({ key: 'lessfet', label: 'Less Foods, Energy & Trade Services MoM', unit: '%', actual: num(d.lessfet_actual), forecast: num(d.lessfet_forecast), previous: num(d.lessfet_previous), weight: 25, scale: 0.2, higherIsDovish: false }),
    component({ key: 'revision', label: 'Previous Revision', unit: 'pp', actual: num(d.revision), forecast: 0, previous: null, weight: 5, scale: 0.2, higherIsDovish: false, eps: 0.005 })
  ];
}

function toneScore(tone) {
  const t = String(tone || '').toLowerCase();
  if (/hawk|ketat|restriktif/.test(t)) return -1;
  if (/dov|longgar|easing/.test(t)) return 1;
  return 0;
}
function decisionRank(x) {
  const t = String(x || '').toLowerCase();
  if (/hike|naik|raise/.test(t)) return 2;
  if (/cut|turun|lower/.test(t)) return 0;
  if (/hold|tetap|tahan/.test(t)) return 1;
  return null;
}
function buildFOMC(d) {
  const comps = [];
  const act = decisionRank(d.decision), exp = decisionRank(d.expected);
  let decisionComp = { key: 'decision', label: 'Federal Funds Rate Decision', weight: 20, unit: '', actual: d.decision || null, forecast: d.expected || null, previous: null, surprise: null, direction: 'unknown', score: 0, used: false, note: '' };
  if (act != null && exp != null) {
    const diff = act - exp;
    decisionComp.surprise = diff;
    decisionComp.used = true;
    if (diff === 0) { decisionComp.direction = 'netral'; decisionComp.note = 'Keputusan sesuai ekspektasi pasar.'; }
    else {
      /* lebih hawkish dari ekspektasi = negatif untuk Gold */
      decisionComp.score = diff > 0 ? -1 : 1;
      decisionComp.direction = decisionComp.score > 0 ? 'dovish' : 'hawkish';
      decisionComp.note = diff > 0 ? 'Lebih hawkish daripada ekspektasi pasar.' : 'Lebih dovish daripada ekspektasi pasar.';
    }
  } else decisionComp.note = 'Keputusan dan ekspektasi belum diisi';
  comps.push(decisionComp);

  const st = num(d.statement_score);
  const stTone = d.statement_tone || (st != null ? (st > 0 ? 'hawkish' : st < 0 ? 'dovish' : 'neutral') : '');
  let stComp = { key: 'statement', label: 'FOMC Statement & Forward Guidance', weight: 20, unit: '', actual: stTone || null, forecast: 'netral', previous: null, surprise: st, direction: 'unknown', score: 0, used: false, note: '' };
  if (st != null) {
    stComp.used = true;
    stComp.score = r4(clamp(-st / 3, -1, 1));
    stComp.direction = stComp.score > 0 ? 'dovish' : stComp.score < 0 ? 'hawkish' : 'netral';
    stComp.note = 'Skor perubahan kalimat hawkish(+)/dovish(−) = ' + st + '.';
  } else if (stTone) {
    stComp.used = true; stComp.score = toneScore(stTone); stComp.direction = stComp.score > 0 ? 'dovish' : stComp.score < 0 ? 'hawkish' : 'netral';
    stComp.note = 'Nada statement: ' + stTone + '.';
  } else stComp.note = 'Nada statement belum diisi';
  comps.push(stComp);

  const dot = num(d.dot_change);
  let dotComp = { key: 'dot', label: 'Dot Plot (perubahan median tahun depan)', weight: 15, unit: 'pp', actual: dot, forecast: 0, previous: null, surprise: dot, direction: 'unknown', score: 0, used: false, note: '' };
  if (dot != null) {
    dotComp.used = true;
    dotComp.score = r4(clamp(-dot / 0.5, -1, 1));
    dotComp.direction = dot === 0 ? 'netral' : dotComp.score > 0 ? 'dovish' : 'hawkish';
    dotComp.note = dot === 0 ? 'Dot plot tidak berubah.' : dot > 0 ? 'Median suku bunga proyeksi naik ' + dot + 'pp: hawkish.' : 'Median suku bunga proyeksi turun ' + Math.abs(dot) + 'pp: dovish.';
  } else dotComp.note = 'Perubahan dot plot belum diisi';
  comps.push(dotComp);

  /* SEP: GDP naik / pengangguran turun / inflasi naik / Fed funds naik = hawkish */
  const sepKeys = [
    ['sep_gdp', 'SEP: Real GDP', 1, 8, 0.5],
    ['sep_ur', 'SEP: Unemployment Rate', -1, 8, 0.3],
    ['sep_pce', 'SEP: PCE Inflation', 1, 8, 0.3],
    ['sep_core', 'SEP: Core PCE', 1, 8, 0.3],
    ['sep_rate', 'SEP: Federal Funds Rate', 1, 8, 0.5]
  ];
  let sepAssessed = false, sepHawk = 0, sepDove = 0;
  sepKeys.forEach(([k, label, sign, weight, scale]) => {
    const v = num(d[k]);
    const c = { key: k, label, weight, unit: 'pp', actual: v, forecast: 0, previous: null, surprise: v, direction: 'unknown', score: 0, used: false, note: '' };
    if (v != null) {
      sepAssessed = true; c.used = true;
      /* sign=1: nilai lebih tinggi hawkish; sign=-1: pengangguran lebih tinggi dovish */
      c.score = r4(clamp((sign === 1 ? -1 : 1) * v / scale, -1, 1));
      c.direction = c.score > 0 ? 'dovish' : c.score < 0 ? 'hawkish' : 'netral';
      if (c.direction === 'hawkish') sepHawk++; else if (c.direction === 'dovish') sepDove++;
      c.note = v > 0 ? 'Proyeksi naik ' + v + 'pp dari sebelumnya.' : v < 0 ? 'Proyeksi turun ' + Math.abs(v) + 'pp dari sebelumnya.' : 'Proyeksi tidak berubah.';
    } else c.note = 'Belum diisi';
    comps.push(c);
  });
  if (sepAssessed) {
    const s = comps.filter(c => /^sep_/.test(c.key) && c.used);
    const wsum = s.reduce((a, c) => a + c.weight, 0);
    const sc = wsum ? Math.round(100 * s.reduce((a, c) => a + c.weight * c.score, 0) / wsum) / 100 : 0;
    comps.push({ key: 'sep_total', label: 'SEP keseluruhan', weight: 0, unit: '', actual: null, forecast: null, previous: null, surprise: null, direction: sc > 0 ? 'dovish' : sc < 0 ? 'hawkish' : 'netral', score: sc, used: true, note: sepHawk + ' proyeksi hawkish, ' + sepDove + ' dovish.' });
  }

  const press = toneScore(d.press_tone);
  let pComp = { key: 'press', label: 'FOMC Press Conference', weight: 15, unit: '', actual: d.press_tone || null, forecast: 'netral', previous: null, surprise: null, direction: 'unknown', score: 0, used: false, note: '' };
  if (d.press_tone) { pComp.used = true; pComp.score = press; pComp.direction = pComp.score > 0 ? 'dovish' : pComp.score < 0 ? 'hawkish' : 'netral'; pComp.note = 'Nada konferensi pers: ' + d.press_tone + '.'; }
  else pComp.note = 'Nada konferensi pers belum diisi';
  comps.push(pComp);

  const min = toneScore(d.minutes_tone);
  let mComp = { key: 'minutes', label: 'FOMC Minutes', weight: 5, unit: '', actual: d.minutes_tone || null, forecast: 'netral', previous: null, surprise: null, direction: 'unknown', score: 0, used: false, note: '' };
  if (d.minutes_tone) { mComp.used = true; mComp.score = min; mComp.direction = mComp.score > 0 ? 'dovish' : mComp.score < 0 ? 'hawkish' : 'netral'; mComp.note = 'Nada minutes: ' + d.minutes_tone + '.'; }
  else mComp.note = 'Nada minutes belum diisi';
  comps.push(mComp);

  const fb = num(d.fedwatch_before), fa = num(d.fedwatch_after);
  let fwComp = { key: 'fedwatch', label: 'CME FedWatch (probabilitas rate cut %)', weight: 10, unit: '%', actual: fa, forecast: fb, previous: null, surprise: fa != null && fb != null ? r2(fa - fb) : null, direction: 'unknown', score: 0, used: false, note: '' };
  if (fa != null && fb != null) {
    fwComp.used = true;
    const dlt = fa - fb; /* peluang cut naik = dovish */
    fwComp.score = r4(clamp(dlt / 20, -1, 1));
    fwComp.direction = fwComp.score > 0 ? 'dovish' : fwComp.score < 0 ? 'hawkish' : 'netral';
    fwComp.note = 'Probabilitas cut berubah ' + (dlt > 0 ? '+' : '') + r2(dlt) + 'pp (' + (dlt > 0 ? 'dovish' : dlt < 0 ? 'hawkish' : 'tetap') + ').';
  } else fwComp.note = 'Probabilitas FedWatch sebelum/sesudah belum diisi';
  comps.push(fwComp);
  return comps;
}

function weightedBias(comps) {
  const used = comps.filter(c => c.used && c.key !== 'sep_total' && c.weight > 0);
  const anySep = comps.some(c => /^sep_/.test(c.key) && c.key !== 'sep_total' && c.used);
  const totalW = comps.filter(c => c.key !== 'sep_total' && (c.weight > 0) && (anySep || !/^sep_/.test(c.key)) && (c.key !== 'revision' || c.used)).reduce((a, c) => a + c.weight, 0);
  const wsum = used.reduce((a, c) => a + c.weight, 0);
  if (!wsum) return { score: null, bias: 'NEUTRAL', coverage: 0, mixed: false, pos: 0, neg: 0 };
  const contrib = used.reduce((a, c) => a + c.score * c.weight, 0);
  const score = Math.round(100 * contrib / wsum);
  const pos = used.reduce((a, c) => a + Math.max(0, c.score) * c.weight, 0) / wsum;
  const neg = used.reduce((a, c) => a + Math.max(0, -c.score) * c.weight, 0) / wsum;
  const mixed = pos >= 0.18 && neg >= 0.18;
  const bias = mixed ? 'NEUTRAL' : score >= 15 ? 'BULLISH' : score <= -15 ? 'BEARISH' : 'NEUTRAL';
  return { score, bias, coverage: totalW ? r2(Math.min(1, wsum / totalW)) : 0, mixed, pos: r2(pos), neg: r2(neg) };
}

function intermarketEval(im) {
  const src = im || {};
  const vals = { dxy: src.dxy, us02y: src.us02y, us10y: src.us10y, real10: src.real10, xauusd: src.xauusd };
  const norm = v => {
    const t = String(v || '').toLowerCase();
    if (/^up|naik|rising/i.test(t)) return 1;
    if (/^down|turun|falling/i.test(t)) return -1;
    if (/side|datar/i.test(t)) return 0;
    return null;
  };
  const weights = { dxy: 1, us02y: 1, us10y: 0.5, real10: 1, xauusd: 0.5 };
  const rows = [];
  let sum = 0, wKnown = 0;
  const labels = { dxy: 'DXY', us02y: 'US02Y', us10y: 'US10Y', real10: 'US10Y Real Yield', xauusd: 'Reaksi XAUUSD' };
  const notes = {
    dxy: ['DXY menguat: tekanan untuk XAUUSD.', 'DXY melemah: dukungan untuk XAUUSD.', 'DXY sideways: netral.'],
    us02y: ['US02Y naik: ekspektasi Fed hawkish.', 'US02Y turun: ekspektasi Fed dovish.', 'US02Y sideways: netral.'],
    us10y: ['US10Y naik: yield nominal naik.', 'US10Y turun: yield nominal turun.', 'US10Y sideways: netral.'],
    real10: ['Real yield naik: biaya peluang emas naik (bearish).', 'Real yield turun: biaya peluang emas turun (bullish).', 'Real yield sideways: netral.'],
    xauusd: ['XAUUSD naik: respons harga positif.', 'XAUUSD turun: respons harga negatif.', 'XAUUSD sideways: respons terbatas.']
  };
  Object.keys(labels).forEach(k => {
    const raw = norm(vals[k]);
    let sc = 0;
    if (raw != null) {
      wKnown += weights[k];
      if (k === 'xauusd') sc = raw > 0 ? 1 : raw < 0 ? -1 : 0;
      else sc = raw > 0 ? -1 : raw < 0 ? 1 : 0; /* DXY/yield naik = bearish gold */
      sum += weights[k] * sc;
    }
    const idx = raw == null ? -1 : raw > 0 ? 0 : raw < 0 ? 1 : 2;
    rows.push({ key: k, label: labels[k], reaction: raw == null ? 'belum diperiksa' : raw > 0 ? 'naik' : raw < 0 ? 'turun' : 'sideways', score: raw == null ? 0 : sc, note: idx < 0 ? 'Belum diperiksa.' : notes[k][idx] });
  });
  const dx = norm(vals.dxy), y2 = norm(vals.us02y), ry = norm(vals.real10), au = norm(vals.xauusd);
  let regime, regimeBias = 'NETRAL';
  if (dx === -1 && y2 === -1 && ry === -1) { regime = 'DXY turun, US02Y turun, real yield turun → cenderung bullish XAUUSD'; regimeBias = 'BULLISH'; }
  else if (dx === 1 && y2 === 1 && ry === 1) { regime = 'DXY naik, US02Y naik, real yield naik → cenderung bearish XAUUSD'; regimeBias = 'BEARISH'; }
  else if (dx === -1 && ry === 1) { regime = 'DXY turun, tetapi real yield naik → sinyal campuran'; regimeBias = 'MIXED'; }
  else if (dx === 1 && ry === -1) { regime = 'DXY naik, tetapi real yield turun → sinyal campuran'; regimeBias = 'MIXED'; }
  else if (dx === 1 && au === 1) { regime = 'Gold naik bersama USD → bisa terjadi dalam kondisi safe haven atau faktor khusus Gold'; regimeBias = 'MIXED'; }
  else if (dx == null && y2 == null && ry == null && au == null) { regime = 'Belum ada data intermarket yang diperiksa'; regimeBias = 'UNKNOWN'; }
  else {
    const parts = [];
    if (dx != null) parts.push('DXY ' + (dx > 0 ? 'naik' : dx < 0 ? 'turun' : 'sideways'));
    if (y2 != null) parts.push('US02Y ' + (y2 > 0 ? 'naik' : y2 < 0 ? 'turun' : 'sideways'));
    if (ry != null) parts.push('real yield ' + (ry > 0 ? 'naik' : ry < 0 ? 'turun' : 'sideways'));
    regime = (parts.join(', ') || 'Data belum lengkap') + ' → sinyal campuran / belum selaras';
    regimeBias = 'MIXED';
  }
  const raw = wKnown ? sum / wKnown : 0;
  let bias = 'UNKNOWN';
  if (wKnown > 0) bias = raw >= 0.25 ? 'BULLISH' : raw <= -0.25 ? 'BEARISH' : 'NEUTRAL';
  if (regimeBias === 'MIXED' && bias !== 'NEUTRAL') {
    /* tabel kondisi campuran tetap ditampilkan, tetapi skor arah dipakai apa adanya */
  }
  return { rows, regime, regimeBias, bias, score: wKnown ? Math.round(raw * 100) : null, known: wKnown > 0 };
}

function technicalEval(t) {
  const src = t || {};
  const map = v => {
    const s = String(v || '').toLowerCase();
    if (/unknown|belum|^$/.test(s)) return null;
    if (/none|tidak ada|tanpa/i.test(s)) return 0;
    if (/bull|naik|sell.?side|sell side|ssl/i.test(s)) return 1;
    if (/bear|turun|buy.?side|buy side|bsl/i.test(s)) return -1;
    return null;
  };
  /* sweep: sell-side = bullish, buy-side = bearish */
  const sweepRaw = String(src.sweep || '').toLowerCase();
  let sweep = null;
  if (/unknown|belum|^$/i.test(sweepRaw)) sweep = null;
  else if (/sell/i.test(sweepRaw) || /bull/i.test(sweepRaw)) sweep = 1;
  else if (/buy/i.test(sweepRaw) || /bear/i.test(sweepRaw)) sweep = -1;
  else if (/none|tidak/i.test(sweepRaw)) sweep = 0;
  const items = [
    { key: 'sweep', label: 'Liquidity Sweep', weight: 1.2, v: sweep, bull: 'sweep sell-side liquidity', bear: 'sweep buy-side liquidity' },
    { key: 'displacement', label: 'Displacement', weight: 1, v: map(src.displacement), bull: 'bullish displacement', bear: 'bearish displacement' },
    { key: 'choch', label: 'CHoCH', weight: 1.2, v: map(src.choch), bull: 'bullish CHoCH', bear: 'bearish CHoCH' },
    { key: 'bos', label: 'BOS', weight: 1, v: map(src.bos), bull: 'bullish BOS', bear: 'bearish BOS' },
    { key: 'fvg', label: 'FVG', weight: 0.8, v: map(src.fvg), bull: 'bullish FVG', bear: 'bearish FVG' },
    { key: 'ob', label: 'Order Block', weight: 0.8, v: map(src.ob), bull: 'bullish Order Block', bear: 'bearish Order Block' },
    { key: 'htf', label: 'Tren D1/H4/H1', weight: 0.5, v: /range|side/i.test(String(src.htf || '')) ? 0 : map(src.htf), bull: 'tren bullish', bear: 'tren bearish' }
  ];
  let sum = 0, w = 0;
  const checklist = items.map(it => {
    if (it.v == null) return { key: it.key, label: it.label, state: 'belum diperiksa', score: 0, note: '' };
    w += it.weight; sum += it.weight * it.v;
    const state = it.v > 0 ? 'bullish' : it.v < 0 ? 'bearish' : 'netral';
    return { key: it.key, label: it.label, state, score: it.v, note: it.v > 0 ? it.bull : it.v < 0 ? it.bear : 'tidak ada sinyal' };
  });
  const raw = w ? sum / w : 0;
  const bias = !w ? 'UNKNOWN' : raw >= 0.25 ? 'BULLISH' : raw <= -0.25 ? 'BEARISH' : 'NEUTRAL';
  const get = k => checklist.find(x => x.key === k).state;
  const bullComplete = (get('sweep') === 'bullish' || get('sweep') === 'netral') && (get('sweep') === 'bullish') && (get('choch') === 'bullish' || get('bos') === 'bullish') && (get('fvg') === 'bullish' || get('ob') === 'bullish');
  const bearComplete = get('sweep') === 'bearish' && (get('choch') === 'bearish' || get('bos') === 'bearish') && (get('fvg') === 'bearish' || get('ob') === 'bearish');
  return { checklist, bias, score: w ? Math.round(raw * 100) : null, complete: bias === 'BULLISH' ? bullComplete : bias === 'BEARISH' ? bearComplete : false, known: w > 0 };
}

function warningsFor(type, comps, wb, d) {
  const W = [];
  const by = k => (comps.find(c => c.key === k) || {});
  if (wb.mixed) W.push('Komponen memberi arah yang bertentangan (dovish dan hawkish sama-sama berarti). Jangan paksa satu arah; tunggu konfirmasi pasar.');
  if (type === 'NFP') {
    if (by('nfp').direction === 'dovish' && (by('ahe_mom').direction === 'hawkish' || by('ahe_yoy').direction === 'hawkish')) W.push('NFP rendah tidak selalu bullish Gold: upah meningkat kuat dapat membuat pasar lebih fokus pada risiko inflasi.');
    if (by('ur').direction === 'dovish' && by('participation').direction === 'dovish' && /melemah/i.test(by('participation').note || '')) W.push('Pengangguran naik karena partisipasi naik: sinyal pelemahan tenaga kerja tidak sekuat bila partisipasi turun.');
  }
  if (type === 'CPI') {
    const headDove = by('cpi_mom').direction === 'dovish' || by('cpi_yoy').direction === 'dovish';
    if (headDove && (by('core_mom').direction === 'hawkish' || by('core_yoy').direction === 'hawkish')) W.push('Headline CPI melambat tetapi Core CPI menguat: jangan langsung BUY; periksa sumber penurunan headline dan tunggu reaksi US02Y/real yield.');
    if (headDove && (by('shelter').direction === 'hawkish' || by('services').direction === 'hawkish')) W.push('Headline melambat tetapi shelter/services masih kuat: tekanan inflasi jasa bisa persisten.');
  }
  if (type === 'PPI') {
    const headHawk = by('ppi_mom').direction === 'hawkish' || by('ppi_yoy').direction === 'hawkish';
    const coreQuiet = by('lessfet').used && by('lessfet').direction !== 'hawkish' && (!by('services').used || by('services').direction !== 'hawkish');
    if (headHawk && coreQuiet) W.push('Headline PPI naik tetapi ukuran inti (less food/energy/trade) dan jasa tidak ikut panas: periksa sumber kenaikan (bisa dari energi/makanan).');
    W.push('PPI bukan Core CPI atau Core PCE. Gunakan sebagai tambahan untuk membaca tekanan harga produsen.');
  }
  if (type === 'FOMC') {
    if (by('decision').direction === 'netral' && (by('dot').direction === 'hawkish' || by('statement').direction === 'hawkish' || by('sep_total').direction === 'hawkish')) W.push('Keputusan suku bunga sudah sesuai ekspektasi; informasi baru yang hawkish datang dari statement/dot plot/SEP/press conference.');
    if (by('decision').direction === 'netral' && (by('dot').direction === 'dovish' || by('statement').direction === 'dovish' || by('press').direction === 'dovish')) W.push('Keputusan suku bunga sudah sesuai ekspektasi; sinyal dovish berasal dari statement/dot plot/press conference.');
    W.push('Dot Plot adalah penilaian individual peserta, bukan janji keputusan. FedWatch dihitung dari harga futures; CME memblokir akses otomatis sehingga probabilitas diisi manual dari situs resmi.');
  }
  const missing = comps.filter(c => c.weight > 0 && c.key !== 'revision' && !c.used);
  if (missing.length) W.push('Data belum diisi: ' + missing.map(c => c.label).join(', ') + '. Keyakinan diturunkan.');
  return W;
}

function finalDecision(fund, inter, tech) {
  const fb = fund.bias;
  if (fb === 'NEUTRAL') {
    return { bias: 'NEUTRAL', status: 'NETRAL / TUNGGU', action: 'Tidak ada bias arah dari data. Tunggu rilis atau data tambahan.', confidence: 'RENDAH', intermarketMatch: null, technicalMatch: null };
  }
  const dir = fb === 'BULLISH' ? 1 : -1;
  const iMatch = inter.bias === fb;
  const iOpp = (inter.bias === 'BULLISH' && dir === -1) || (inter.bias === 'BEARISH' && dir === 1);
  const tMatch = tech.bias === fb;
  const tOpp = (tech.bias === 'BULLISH' && dir === -1) || (tech.bias === 'BEARISH' && dir === 1);
  let bias = fb, status, action;
  if (iOpp) { bias = 'CAMPURAN'; status = 'SINYAL CAMPURAN – JANGAN ENTRY'; action = 'Fundamental dan intermarket bertentangan. Tunggu harga dan yield selaras.'; }
  else if (tOpp) { bias = 'CAMPURAN'; status = 'STRUKTUR TEKNIKAL MELAWAN – TUNGGU'; action = 'Bias fundamental ' + fb + ', tetapi struktur teknikal berlawanan. Jangan entry melawan struktur.'; }
  else if (iMatch && tMatch && tech.complete) { status = 'KONFIRMASI LENGKAP'; action = 'Potensi ' + (fb === 'BULLISH' ? 'BUY' : 'SELL') + ' setelah retracement ke area entry valid (bukan sinyal).'; }
  else if (iMatch && tMatch) { status = 'KONFIRMASI INTERMARKET + TEKNIKAL (BELUM LENGKAP)'; action = 'Potensi ' + (fb === 'BULLISH' ? 'BUY' : 'SELL') + ': lengkapi dulu checklist sweep/displacement/CHoCH-BOS/FVG-OB.'; }
  else if (iMatch) { status = 'INTERMARKET KONFIRMASI – TUNGGU TEKNIKAL'; action = 'Tunggu konfirmasi struktur: sweep, displacement, CHoCH/BOS, lalu entry di FVG/OB.'; }
  else if (tMatch) { status = 'TEKNIKAL KONFIRMASI – INTERMARKET BELUM SEJALAN'; action = 'Kurangi keyakinan/ukuran; pastikan yield dan DXY segera mendukung.'; }
  else { status = 'BIAS FUNDAMENTAL BELUM TERKONFIRMASI'; action = 'JANGAN entry dulu. Periksa intermarket (DXY, US02Y, real yield) dan struktur teknikal.'; }
  let conf = 'RENDAH';
  if (fund.confidence === 'TINGGI' && iMatch && tMatch && tech.complete) conf = 'TINGGI';
  else if (fund.confidence !== 'RENDAH' && (iMatch || tMatch) && !iOpp && !tOpp) conf = 'SEDANG';
  return { bias, status, action, confidence: conf, intermarketMatch: iMatch, technicalMatch: tMatch, intermarketOpposes: iOpp, technicalOpposes: tOpp };
}

function analyze(input) {
  const b = input || {};
  const type = String(b.type || '').toUpperCase();
  if (!TYPES.includes(type)) throw new Error('Jenis news harus NFP, CPI, PPI, atau FOMC');
  const d = b.data || {};
  let comps;
  if (type === 'NFP') comps = buildNFP(d);
  else if (type === 'CPI') comps = buildCPI(d);
  else if (type === 'PPI') comps = buildPPI(d);
  else comps = buildFOMC(d);
  const wb = weightedBias(comps);
  const warnings = warningsFor(type, comps, wb, d);
  const inter = intermarketEval(b.intermarket || {});
  const tech = technicalEval(b.technical || {});
  let conf = 'RENDAH';
  if (wb.score != null && !wb.mixed) {
    if (Math.abs(wb.score) >= 45 && wb.coverage >= 0.75) conf = 'TINGGI';
    else if (Math.abs(wb.score) >= 25 && wb.coverage >= 0.5) conf = 'SEDANG';
  }
  const fund = { score: wb.score, bias: wb.bias, confidence: conf, coverage: wb.coverage, mixed: wb.mixed, caveat: wb.mixed ? 'Komponen campuran' : '' };
  const interOut = Object.assign({}, inter, {
    confirm: (fund.bias === 'NEUTRAL' || inter.bias === 'UNKNOWN' || inter.bias === 'NEUTRAL') ? null : (inter.bias === fund.bias ? 'mendukung' : 'bertentangan')
  });
  const techOut = Object.assign({}, tech, {
    confirm: (fund.bias === 'NEUTRAL' || tech.bias === 'UNKNOWN' || tech.bias === 'NEUTRAL') ? null : (tech.bias === fund.bias ? 'mendukung' : 'bertentangan')
  });
  const fin = finalDecision(fund, inter, techOut);
  const compOut = comps.filter(c => c.key !== 'sep_total').map(c => ({
    key: c.key, label: c.label, actual: c.actual, forecast: c.forecast, previous: c.previous,
    surprise: c.surprise, unit: c.unit, direction: c.direction, score: c.score, weight: c.weight, used: c.used, note: c.note
  }));
  const sepTotal = comps.find(c => c.key === 'sep_total') || null;
  const period = String(b.period || '').trim();
  const meta = b.meta || {};
  const out = {
    type, period, generatedAt: new Date().toISOString(),
    components: compOut,
    sepTotal: sepTotal ? { direction: sepTotal.direction, score: sepTotal.score, note: sepTotal.note } : null,
    fundamental: fund,
    intermarket: interOut,
    technical: techOut,
    final: fin,
    warnings,
    meta: { actualSource: meta.actualSource || '', forecastSource: meta.forecastSource || '', forecastTime: meta.forecastTime || '', notes: String(b.notes || '') },
    notes: String(b.notes || ''),
    disclaimer: 'Edukasi, bukan sinyal atau saran finansial. Checklist bukan jaminan profit.'
  };
  out.reportText = buildReport(out);
  return out;
}

function dirId(x) {
  return x === 'dovish' ? 'Dovish (mendukung Gold)' : x === 'hawkish' ? 'Hawkish (menekan Gold)' : x === 'netral' ? 'Netral' : 'Belum diisi';
}
function buildReport(o) {
  const L = [];
  L.push('ANALISIS NEWS XAUUSD — ' + o.type + (o.period ? ' (' + o.period + ')' : ''));
  L.push('Waktu analisis: ' + o.generatedAt.replace('T', ' ').slice(0, 19) + ' UTC');
  L.push('');
  L.push('KESIMPULAN');
  L.push('Bias fundamental: ' + o.fundamental.bias + ' (skor ' + (o.fundamental.score == null ? 'n/a' : o.fundamental.score) + ', keyakinan ' + o.fundamental.confidence + ', cakupan data ' + Math.round((o.fundamental.coverage || 0) * 100) + '%)');
  L.push('Intermarket: ' + o.intermarket.regime + ' [' + o.intermarket.bias + ']');
  L.push('Teknikal: ' + o.technical.bias + (o.technical.complete ? ' (pola ICT/SMC lengkap)' : ' (pola belum lengkap)'));
  L.push('Bias akhir: ' + o.final.bias + ' — ' + o.final.status);
  L.push('Tindakan: ' + o.final.action + ' | Keyakinan akhir: ' + o.final.confidence);
  L.push('');
  L.push('1. DATA & SURPRISE');
  o.components.forEach(c => {
    const ss = c.actual == null && c.forecast == null ? 'belum diisi' : ('Actual ' + fmt(c.actual, c.unit) + ' vs Forecast ' + fmt(c.forecast, c.unit) + (c.previous != null ? ' | Previous ' + fmt(c.previous, c.unit) : '') + (c.surprise != null ? ' | surprise ' + (c.surprise > 0 ? '+' : '') + c.surprise + c.unit : ''));
    L.push('- ' + c.label + ': ' + ss + ' → ' + dirId(c.direction) + (c.note ? ' | ' + c.note : ''));
  });
  if (o.sepTotal) L.push('- ' + o.sepTotal.note);
  L.push('');
  L.push('2. INTERMARKET');
  o.intermarket.rows.forEach(r => L.push('- ' + r.label + ': ' + r.reaction + ' | ' + r.note));
  L.push('Kondisi: ' + o.intermarket.regime + ' | Konfirmasi terhadap fundamental: ' + (o.intermarket.confirm || 'belum'));
  L.push('');
  L.push('3. KONFIRMASI TEKNIKAL (ICT/SMC)');
  o.technical.checklist.forEach(c => L.push('- ' + c.label + ': ' + c.state + (c.note ? ' (' + c.note + ')' : '')));
  L.push('Konfirmasi terhadap fundamental: ' + (o.technical.confirm || 'belum'));
  L.push('');
  if (o.warnings.length) {
    L.push('4. CATATAN & PERINGATAN');
    o.warnings.forEach(w => L.push('- ' + w));
    L.push('');
  }
  if (o.notes) { L.push('CATATAN ANALISIS TAMBAHAN'); L.push(o.notes); L.push(''); }
  L.push('VALIDITAS DATA');
  L.push('- Sumber Actual: ' + (o.meta.actualSource || 'belum dicatat (gunakan BLS / Federal Reserve untuk sumber primer)'));
  L.push('- Sumber Forecast: ' + (o.meta.forecastSource || 'belum dicatat') + (o.meta.forecastTime ? ' | waktu ambil: ' + o.meta.forecastTime : ''));
  L.push('- Jangan mencampur konsensus tanpa mencatat asal; bandingkan dengan sumber lain.');
  L.push('- ' + o.disclaimer);
  return L.join('\n');
}

module.exports = { analyze, TYPES, num, kNum, component, buildNFP, buildCPI, buildPPI, buildFOMC, intermarketEval, technicalEval, finalDecision, buildReport };
