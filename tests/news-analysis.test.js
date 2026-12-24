'use strict';
/* ==========================================================================
   Tes analisis news XAUUSD (NFP, CPI, PPI, FOMC):
   - Aturan dovish/hawkish, data campuran, dan konfirmasi 3 tingkat.
   - Rute server, sumber data, dan tab Trading.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../lib/news-engine.js');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const CHAT = read('api/chat.js');
const INDEX = read('index.html');
const CORE = read('rb-core.js');
const UI = read('rb-ui.js');
const NEWS = read('rb-news.js');
const LOGIN = read('login.html');

const run = (type, data, inter, tech) => E.analyze({
  type, period: 'Uji', data: data || {}, intermarket: inter || {}, technical: tech || {},
  meta: { actualSource: 'BLS', forecastSource: 'Forex Factory', forecastTime: '2026-12-20 10:00 UTC' }
});

test('NFP dovish lengkap + intermarket + teknikal -> BULLISH terkonfirmasi', () => {
  const r = run('NFP', {
    nfp_actual: 70, nfp_forecast: 150, nfp_previous: 120,
    ur_actual: 4.3, ur_forecast: 4.1, ur_previous: 4.0,
    ahe_mom_actual: 0.2, ahe_mom_forecast: 0.3,
    ahe_yoy_actual: 3.5, ahe_yoy_forecast: 3.8,
    hours_actual: 34.2, hours_forecast: 34.4,
    participation_actual: 62.2, participation_forecast: 62.0,
    revision: -50
  }, { dxy: 'down', us02y: 'down', real10: 'down', xauusd: 'up' },
    { sweep: 'sell', displacement: 'bullish', choch: 'bullish', bos: 'bullish', fvg: 'bullish', ob: 'bullish', htf: 'bullish' });
  assert.equal(r.fundamental.bias, 'BULLISH');
  assert.ok(r.fundamental.score > 50);
  assert.equal(r.fundamental.mixed, false);
  assert.equal(r.intermarket.bias, 'BULLISH');
  assert.equal(r.technical.bias, 'BULLISH');
  assert.equal(r.technical.complete, true);
  assert.equal(r.final.bias, 'BULLISH');
  assert.equal(r.final.status, 'KONFIRMASI LENGKAP');
  assert.equal(r.final.confidence, 'TINGGI');
  assert.match(r.reportText, /ANALISIS NEWS XAUUSD — NFP/);
});

test('NFP campuran: payroll lemah tetapi upah kuat -> netral + peringatan', () => {
  const r = run('NFP', {
    nfp_actual: 90, nfp_forecast: 150,
    ur_actual: 4.0, ur_forecast: 4.1,
    ahe_mom_actual: 0.5, ahe_mom_forecast: 0.3,
    ahe_yoy_actual: 4.0, ahe_yoy_forecast: 3.8
  });
  assert.equal(r.fundamental.mixed, true);
  assert.equal(r.fundamental.bias, 'NEUTRAL');
  assert.ok(r.warnings.some(w => /upah meningkat kuat/i.test(w)));
  assert.equal(r.final.bias, 'NEUTRAL');
});

test('CPI headline rendah tetapi core tinggi -> campuran, tidak boleh langsung BUY', () => {
  const r = run('CPI', {
    cpi_mom_actual: 0.1, cpi_mom_forecast: 0.3,
    cpi_yoy_actual: 2.8, cpi_yoy_forecast: 3.0,
    core_mom_actual: 0.5, core_mom_forecast: 0.3,
    core_yoy_actual: 3.0, core_yoy_forecast: 2.9
  }, { dxy: 'down', real10: 'down' });
  assert.equal(r.fundamental.mixed, true);
  assert.equal(r.fundamental.bias, 'NEUTRAL');
  assert.ok(r.warnings.some(w => /Core CPI menguat/i.test(w)));
  assert.match(r.final.action, /Tidak ada bias arah/i);
});

test('CPI dovish lengkap + konfirmasi -> BULLISH', () => {
  const r = run('CPI', {
    cpi_mom_actual: 0.1, cpi_mom_forecast: 0.3,
    cpi_yoy_actual: 2.8, cpi_yoy_forecast: 3.0,
    core_mom_actual: 0.2, core_mom_forecast: 0.3,
    core_yoy_actual: 2.7, core_yoy_forecast: 2.9,
    shelter_actual: 0.2, shelter_forecast: 0.3,
    services_actual: 0.2, services_forecast: 0.3
  }, { dxy: 'down', us02y: 'down', real10: 'down', xauusd: 'up' },
    { sweep: 'sell', choch: 'bullish', fvg: 'bullish' });
  assert.equal(r.fundamental.bias, 'BULLISH');
  assert.equal(r.final.bias, 'BULLISH');
  assert.equal(r.final.status, 'KONFIRMASI LENGKAP');
});

test('PPI hawkish + intermarket bearish tanpa teknikal -> BEARISH, tunggu teknikal', () => {
  const r = run('PPI', {
    ppi_mom_actual: 0.5, ppi_mom_forecast: 0.2,
    ppi_yoy_actual: 3.5, ppi_yoy_forecast: 3.0,
    lessfe_actual: 0.4, lessfe_forecast: 0.2,
    lessfet_actual: 0.4, lessfet_forecast: 0.2,
    services_actual: 0.5, services_forecast: 0.2
  }, { dxy: 'up', us02y: 'up', real10: 'up' });
  assert.equal(r.fundamental.bias, 'BEARISH');
  assert.equal(r.intermarket.bias, 'BEARISH');
  assert.match(r.intermarket.regime, /cenderung bearish XAUUSD/i);
  assert.equal(r.final.bias, 'BEARISH');
  assert.match(r.final.status, /TUNGGU TEKNIKAL/);
});

test('PPI headline naik karena energi tetapi inti tenang -> peringatan komponen', () => {
  const r = run('PPI', {
    ppi_mom_actual: 0.5, ppi_mom_forecast: 0.2,
    ppi_yoy_actual: 3.2, ppi_yoy_forecast: 3.0,
    goods_actual: 1.0, goods_forecast: 0.2,
    services_actual: 0.1, services_forecast: 0.2,
    lessfe_actual: 0.1, lessfe_forecast: 0.2,
    lessfet_actual: 0.2, lessfet_forecast: 0.2
  });
  assert.ok(r.warnings.some(w => /periksa sumber kenaikan/i.test(w)));
});

test('FOMC hold sesuai ekspektasi tetapi statement/dot/SEP/press hawkish -> BEARISH', () => {
  const r = run('FOMC', {
    decision: 'hold', expected: 'hold',
    statement_score: 2, dot_change: 0.5,
    sep_gdp: 0.2, sep_ur: -0.1, sep_pce: 0.1, sep_core: 0.1, sep_rate: 0.3,
    press_tone: 'hawkish', minutes_tone: 'hawkish',
    fedwatch_before: 65, fedwatch_after: 35
  }, { dxy: 'up', us02y: 'up', real10: 'up' });
  assert.equal(r.fundamental.bias, 'BEARISH');
  assert.ok(r.fundamental.score < -40);
  assert.ok(r.warnings.some(w => /sudah sesuai ekspektasi/i.test(w)));
});

test('FOMC cut padahal pasar memperkirakan hold + dovish -> BULLISH', () => {
  const r = run('FOMC', {
    decision: 'cut', expected: 'hold',
    statement_tone: 'dovish', dot_change: -0.5, press_tone: 'dovish', minutes_tone: 'dovish',
    fedwatch_before: 30, fedwatch_after: 70
  }, { dxy: 'down', us02y: 'down', real10: 'down' }, { sweep: 'sell', choch: 'bullish', fvg: 'bullish' });
  assert.equal(r.fundamental.bias, 'BULLISH');
  assert.equal(r.final.bias, 'BULLISH');
  assert.equal(r.final.status, 'KONFIRMASI LENGKAP');
});

test('Intermarket: tabel hubungan dan sinyal campuran', () => {
  let x = E.intermarketEval({ dxy: 'down', us02y: 'down', real10: 'down' });
  assert.match(x.regime, /cenderung bullish XAUUSD/i);
  x = E.intermarketEval({ dxy: 'up', us02y: 'up', real10: 'up' });
  assert.match(x.regime, /cenderung bearish XAUUSD/i);
  x = E.intermarketEval({ dxy: 'down', us02y: 'up', real10: 'up' });
  assert.match(x.regime, /DXY turun, tetapi real yield naik.*sinyal campuran/i);
  x = E.intermarketEval({ dxy: 'up', us02y: 'down', real10: 'down' });
  assert.match(x.regime, /DXY naik, tetapi real yield turun.*sinyal campuran/i);
  x = E.intermarketEval({ dxy: 'up', xauusd: 'up' });
  assert.match(x.regime, /Gold naik bersama USD/i);
});

test('Teknikal: status belum diperiksa tidak dihitung sebagai sinyal', () => {
  const t = E.technicalEval({ sweep: 'unknown', choch: 'unknown', fvg: 'unknown' });
  assert.equal(t.known, false);
  assert.equal(t.bias, 'UNKNOWN');
  const b = E.technicalEval({ sweep: 'sell', displacement: 'bullish', choch: 'bullish', fvg: 'bullish' });
  assert.equal(b.bias, 'BULLISH');
  assert.equal(b.complete, true);
  const s = E.technicalEval({ sweep: 'buy', displacement: 'bearish', bos: 'bearish', ob: 'bearish' });
  assert.equal(s.bias, 'BEARISH');
  assert.equal(s.complete, true);
});

test('Teknikal berlawanan fundamental -> CAMPURAN, jangan entry', () => {
  const r2 = run('NFP', {
    nfp_actual: 60, nfp_forecast: 150, ur_actual: 4.3, ur_forecast: 4.1,
    ahe_mom_actual: 0.2, ahe_mom_forecast: 0.3
  }, { dxy: 'down', us02y: 'down', real10: 'down' }, { sweep: 'buy', choch: 'bearish', bos: 'bearish', fvg: 'bearish' });
  assert.equal(r2.fundamental.bias, 'BULLISH');
  assert.equal(r2.final.bias, 'CAMPURAN');
  assert.match(r2.final.status, /MELAWAN|BERTENTANGAN/i);
});

test('Sumber data & rute server terpasang dan terjaga izin Trading', () => {
  assert.match(CHAT, /require\('\.\.\/lib\/news-engine\.js'\)/);
  assert.match(CHAT, /action === 'newsData'\) return newsDataHandler/);
  assert.match(CHAT, /action === 'newsAnalyze'\) return newsAnalyzeHandler/);
  assert.match(CHAT, /bd0\.action === 'newsData' \|\| bd0\.action === 'newsAnalyze'/);
  assert.match(CHAT, /realYields/);
  assert.match(CHAT, /newsMarket/);
  assert.match(CHAT, /fedNewsDocs/);
  assert.match(CHAT, /daily_treasury_real_yield_curve/);
  assert.match(CHAT, /TVC:DXY/);
  assert.match(CHAT, /TVC:US02Y/);
  assert.match(CHAT, /ff_calendar_thisweek\.json|calendar\(\)/);
  assert.match(CHAT, /cmegroup\.com\/markets\/interest-rates\/cme-fedwatch-tool\.html/);
  assert.match(CHAT, /investing\.com\/economic-calendar/);
  assert.match(CHAT, /parseSEPText/);
  assert.match(CHAT, /newsDataCached/);
  assert.match(CHAT, /bls\.gov\/data/);
  assert.match(CHAT, /federalreserve\.gov\/monetarypolicy\/fomccalendars/);
});

test('Frontend: tab Trading memuat Analisis News dan modul rb-news', () => {
  assert.match(CORE, /\['news', '📰 Analisis News'\]/);
  assert.match(CORE, /\['alchemist', 'news', 'tutor'\]/);
  assert.match(CORE, /news: \(typeof pNewsAnalisis === 'function'/);
  assert.match(INDEX, /rb-news\.js\?v=2026/);
  const a = INDEX.indexOf('rb-alch-live.js');
  const b = INDEX.indexOf('rb-news.js');
  assert.ok(a > 0 && b > a, 'rb-news.js dimuat setelah rb-alch-live.js');
  assert.match(NEWS, /action: 'newsData'/);
  assert.match(NEWS, /action: 'newsAnalyze'/);
  assert.match(NEWS, /window\.pNewsAnalisis\s*=/);
  assert.match(NEWS, /window\.tcall/);
  assert.match(NEWS, /naPrefill|window\.naPrefill/);
  assert.match(NEWS, /naSaveHist/);
  assert.match(NEWS, /NFP/);
  assert.match(NEWS, /CPI/);
  assert.match(NEWS, /PPI/);
  assert.match(NEWS, /FOMC/);
  assert.match(NEWS, /Liquidity Sweep/);
  assert.match(NEWS, /CHoCH/);
  assert.match(NEWS, /BOS/);
  assert.match(NEWS, /FVG/);
  assert.match(NEWS, /Order Block/);
  assert.match(NEWS, /CME FedWatch/);
  assert.match(NEWS, /Investing\.com/);
  assert.match(UI, /Analisis News/);
  assert.doesNotMatch(LOGIN, /news, radar, signal/);
});
