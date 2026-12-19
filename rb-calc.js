/* ==========================================================================
   RB — KALKULATOR TRADING (fungsi murni)
   Dipakai UI trading dan diuji langsung dengan node:test.
   Rumus: ukuran posisi = (balance × risiko%) ÷ (SL pip × nilai pip per lot).
   Nilai pip per lot standar: pasangan XXX/USD = $10; pasangan .../JPY
   menyesuaikan harga (1000 ÷ harga). XAUUSD = $10 per pip per lot.
   ========================================================================== */
(function (root) {
  'use strict';

  var PIP = {
    XAUUSD: 10, GOLD: 10, XAGUSD: 50,
    EURUSD: 10, GBPUSD: 10, AUDUSD: 10, NZDUSD: 10,
    USDCAD: 10, USDCHF: 10
  };

  function round2(v) { return Math.round((+v || 0) * 100) / 100; }

  function pipValuePerLot(pair, price) {
    var p = String(pair || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (/JPY$/.test(p)) {
      var px = +price > 0 ? +price : 150;
      return 1000 / px;
    }
    return PIP[p] || 10;
  }

  function positionSize(o) {
    o = o || {};
    var bal = +o.balance, risk = +o.riskPct, sl = +o.slPips;
    if (!(bal > 0)) throw new Error('Balance harus lebih dari 0.');
    if (!(risk > 0)) throw new Error('Risiko (%) harus lebih dari 0.');
    if (!(sl > 0)) throw new Error('SL (pip) harus lebih dari 0.');
    var pip = +o.pipValue > 0 ? +o.pipValue : pipValuePerLot(o.pair, o.price);
    var riskUsd = bal * risk / 100;
    var raw = riskUsd / (sl * pip);
    var lot = Math.max(0.01, round2(raw));
    return {
      riskUsd: round2(riskUsd),
      pipValue: round2(pip),
      lot: lot,
      raw: raw,
      riskAtLot: round2(lot * sl * pip),
      warn: risk > 5
    };
  }

  function reverseSl(o) {
    o = o || {};
    var bal = +o.balance, risk = +o.riskPct, lot = +o.lot;
    if (!(bal > 0)) throw new Error('Balance harus lebih dari 0.');
    if (!(risk > 0)) throw new Error('Risiko (%) harus lebih dari 0.');
    if (!(lot > 0)) throw new Error('Lot harus lebih dari 0.');
    var pip = +o.pipValue > 0 ? +o.pipValue : pipValuePerLot(o.pair, o.price);
    var riskUsd = bal * risk / 100;
    return {
      riskUsd: round2(riskUsd),
      pipValue: round2(pip),
      slPips: round2(riskUsd / (lot * pip)),
      warn: risk > 5
    };
  }

  function riskOf(o) {
    o = o || {};
    var lot = +o.lot, sl = +o.slPips;
    if (!(lot > 0)) throw new Error('Lot harus lebih dari 0.');
    if (!(sl > 0)) throw new Error('SL (pip) harus lebih dari 0.');
    var pip = +o.pipValue > 0 ? +o.pipValue : pipValuePerLot(o.pair, o.price);
    return { pipValue: round2(pip), riskUsd: round2(lot * sl * pip) };
  }

  var RBCalc = {
    positionSize: positionSize, reverseSl: reverseSl, riskOf: riskOf,
    pipValuePerLot: pipValuePerLot, round2: round2
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RBCalc;
  if (typeof window !== 'undefined') window.RBCalc = RBCalc;
})(typeof window !== 'undefined' ? window : globalThis);
