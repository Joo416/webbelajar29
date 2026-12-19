/* =====================================================================
   OFFICIAL — dokumen & angka resmi untuk News Analisis.
   Sumber:
     • federalreserve.gov : statement FOMC, minutes FOMC, pidato, rilis pers
     • api.bls.gov        : seri resmi payrolls/pengangguran/CPI/PPI
   Semua teks diambil apa adanya dari halaman resmi, tanpa parafrase dan
   tanpa angka tambahan. Bila sumber gagal dibaca, statusnya jujur gagal;
   tidak ada isi pengganti yang dikarang.
   ===================================================================== */
'use strict';
const C = require('./xau-core');

const FED_FEEDS = [
  { id: 'monetary', name: 'Federal Reserve — Monetary Policy', url: 'https://www.federalreserve.gov/feeds/press_monetary.xml' },
  { id: 'all', name: 'Federal Reserve — Press Releases', url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { id: 'speeches', name: 'Federal Reserve — Speeches', url: 'https://www.federalreserve.gov/feeds/speeches.xml' }
];

function decode(s) {
  return String(s == null ? '' : s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
function plain(html) {
  return decode(String(html == null ? '' : html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')).trim();
}
function feedItems(xml) {
  const out = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(String(xml || '')))) {
    const b = m[1];
    const take = (t) => {
      const q = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i').exec(b);
      return decode((q || [])[1] || '');
    };
    const title = C.cut(take('title'), 200);
    const url = take('link').trim();
    if (!title || !/^https?:/.test(url)) continue;
    const at = Date.parse(take('pubDate'));
    out.push({
      title, url,
      at: isFinite(at) ? new Date(at).toISOString() : null,
      ageH: isFinite(at) ? Math.round((Date.now() - at) / 3600000) : null,
      category: C.cut(take('category'), 40),
      summary: C.cut(plain(take('description')), 220)
    });
  }
  return out;
}

/* Ambil badan statement FOMC dari halaman resmi. Halaman memuat menu
   navigasi dan tombol share sebelum teks; karena itu teks dipotong mulai
   kalimat pembuka statement sampai sebelum catatan implementasi/voting. */
function sliceStatement(text) {
  const t = String(text || '');
  const starts = [
    /The Federal Open Market Committee approved/i,
    /The Federal Open Market Committee decided/i,
    /Recent indicators/i,
    /Information received since/i,
    /The Committee decided/i
  ];
  let start = -1;
  for (const re of starts) {
    const m = re.exec(t);
    if (m && (start < 0 || m.index < start)) start = m.index;
  }
  if (start < 0) return '';
  const tail = t.slice(start);
  let end = tail.length;
  [/Implementation Note/i, /Last Update:/i, /Board of Governors of the Federal Reserve System/i, /Voting for the monetary policy action/i].forEach(re => {
    const m = re.exec(tail);
    if (m && m.index > 300) end = Math.min(end, m.index);
  });
  return C.cut(tail.slice(0, Math.min(end, 4000)), 4000);
}
/* Minutes: halaman memuat menu dan judul sebelum isi. Mulai dari judul
   terakhir (isi halaman), lalu cari bagian substantif pertama. */
function minutesExcerpt(text) {
  let t = String(text || '');
  const re = /Minutes of the Federal Open Market Committee[^.]{0,80}/gi;
  let last = null, m;
  while ((m = re.exec(t))) last = m;
  if (last) t = t.slice(last.index + last[0].length);
  const s = /(Staff Review of the Economic Situation|Developments in financial markets|The information reviewed|Recent indicators|Information received since|Participants' views)/i.exec(t);
  /* Tanpa penanda substantif, teks halaman hanya boilerplate. Jangan disalin:
     lebih baik kosong + tautan resmi daripada kutipan yang menyesatkan. */
  if (!s) return '';
  return C.cut(t.slice(s.index), 1600);
}
function sentences(text) {
  return String(text || '')
    .split(/(?<=[.!?])\s+(?=[A-Z(])/)
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => s.length >= 25 && s.length <= 520);
}
const keyOf = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

/* Perubahan bahasa statement antarrapat: inti dari sinyal hawkish/dovish. */
function sentenceDiff(prev, next) {
  const a = sentences(prev), b = sentences(next);
  const ak = new Set(a.map(keyOf)), bk = new Set(b.map(keyOf));
  return {
    added: b.filter(s => !ak.has(keyOf(s))).slice(0, 5),
    removed: a.filter(s => !bk.has(keyOf(s))).slice(0, 5),
    kept: b.filter(s => ak.has(keyOf(s))).length,
    prevCount: a.length, nextCount: b.length
  };
}

const HAWK = /inflation (remains|is) elevated|inflation remains above|tighten|restrictive|higher for longer|strong pace|robust|resilient|price stability|2 percent goal|inflation expectations|further progress|not yet|elevated/i;
const DOVE = /cooling|easing|soften|slowing|moderat|downside risk|weaken|decline|reduced|lower(ing)? the target range|less restrictive|progress toward/i;
function stanceOf(list) {
  const items = Array.isArray(list) ? list : sentences(list);
  let hawkish = 0, dovish = 0;
  const hawk = [], dove = [];
  items.forEach(s => {
    const h = HAWK.test(s), d = DOVE.test(s);
    if (h && !d) { hawkish++; if (hawk.length < 3) hawk.push(C.cut(s, 220)); }
    else if (d && !h) { dovish++; if (dove.length < 3) dove.push(C.cut(s, 220)); }
  });
  return {
    hawkish, dovish, hawk, dove,
    label: hawkish === 0 && dovish === 0 ? 'NETRAL' : hawkish > dovish ? 'CENDERUNG HAWKISH' : dovish > hawkish ? 'CENDERUNG DOVISH' : 'CAMPURAN'
  };
}
/* Nada harus diukur dari PERUBAHAN kalimat, bukan hitungan absolut.
   Statement FOMC hampir selalu memuat kalimat seperti "Inflation remains
   elevated" dan "price stability", jadi hitungan absolut selalu condong
   hawkish dan selalu menghasilkan SELL — itu bias alat, bukan sinyal rapat.
   Yang dipakai: kalimat yang DITAMBAH dan yang DIHAPUS dibanding statement
   sebelumnya. Menambah kalimat hawkish = hawkish; menghapus kalimat hawkish
   (atau menambah kalimat dovish) = dovish. Tanpa pembanding, skornya 0. */
function stanceShift(prevText, nextText) {
  const prev = String(prevText || ''), next = String(nextText || '');
  if (!prev || !next) {
    return {
      score: 0, changed: 0, added: 0, removed: 0, basis: 'tanpa pembanding',
      addedHawkish: 0, addedDovish: 0, removedHawkish: 0, removedDovish: 0,
      label: 'TANPA PEMBANDING', note: 'Statement sebelumnya tidak terbaca; nada tidak dihitung agar tidak menebak.'
    };
  }
  const diff = sentenceDiff(prev, next);
  const add = stanceOf(diff.added), rem = stanceOf(diff.removed);
  const raw = (add.hawkish + rem.dovish) - (add.dovish + rem.hawkish);
  const changed = diff.added.length + diff.removed.length;
  const score = changed ? Math.round(C.clip(raw / changed, -1, 1) * 100) / 100 : 0;
  const label = !changed ? 'NETRAL (tanpa perubahan)'
    : score >= 0.2 ? 'CENDERUNG HAWKISH' : score <= -0.2 ? 'CENDERUNG DOVISH' : 'CAMPURAN';
  return {
    score, changed, added: diff.added.length, removed: diff.removed.length, basis: 'perubahan kalimat',
    addedHawkish: add.hawkish, addedDovish: add.dovish, removedHawkish: rem.hawkish, removedDovish: rem.dovish,
    label,
    note: changed
      ? 'Perubahan vs statement sebelumnya: +' + diff.added.length + ' / −' + diff.removed.length + ' kalimat; '
        + add.hawkish + ' hawkish & ' + add.dovish + ' dovish masuk, ' + rem.hawkish + ' hawkish & ' + rem.dovish + ' dovish hilang → skor ' + score + '.'
      : 'Tidak ada kalimat yang berubah dibanding statement sebelumnya; nada tidak memberi arah.'
  };
}

function rateLine(text) {
  const t = String(text || '');
  const m = /(maintain|raise|lower|reduce)[^.]{0,140}?target range[^.]{0,90}/i.exec(t)
    || /(maintain|raise|lower)[^.]{0,90}?federal funds rate[^.]{0,70}/i.exec(t);
  return m ? C.cut(m[0], 240) : '';
}

const FOCUS_KEY = {
  FOMC: /fomc|federal funds|monetary policy|interest rate|powell/i,
  NFP: /employment|job|unemployment|labou?r|payroll|workforce/i,
  CPI: /inflation|consumer price|price stability|cpi/i,
  PPI: /inflation|producer price|price stability|ppi/i
};

/* Berita & dokumen resmi Fed untuk rilis yang dipilih. */
const fedDocs = (focus) => C.memo('fed:' + focus, 300000, async () => {
  const feeds = await Promise.all(FED_FEEDS.map(f =>
    C.get(f.url, { text: true, timeout: 12000 })
      .then(xml => ({ ...f, xml }))
      .catch(e => ({ ...f, xml: '', error: C.cut(e && e.message || e, 80) }))
  ));
  const items = [];
  const seen = new Set();
  feeds.forEach(f => feedItems(f.xml).forEach(x => {
    if (seen.has(x.url)) return;
    seen.add(x.url);
    items.push({ ...x, feed: f.name });
  }));
  items.sort((a, b) => (a.ageH == null ? 9999 : a.ageH) - (b.ageH == null ? 9999 : b.ageH));
  const key = FOCUS_KEY[focus] || FOCUS_KEY.CPI;
  const relevant = items.filter(x => key.test(x.title) || key.test(x.summary || '')).slice(0, 8);
  const out = {
    ok: items.length > 0, at: new Date().toISOString(),
    feeds: feeds.map(f => ({ name: f.name, url: f.url, ok: !!f.xml, error: f.error || '' })),
    items: items.slice(0, 14), relevant,
    statement: null, minutes: null,
    note: items.length
      ? 'Rilis pers & pidato resmi Federal Reserve; judul/tautan apa adanya, tanpa parafrase.'
      : 'Feed federalreserve.gov tidak terbaca saat ini; jangan mengisi kutipan Fed sendiri.'
  };
  if (focus === 'FOMC') {
    const st = items.filter(x => /fomc statement/i.test(x.title)).slice(0, 2);
    const docs = await Promise.all(st.map(async x => {
      try {
        const html = await C.get(x.url, { text: true, timeout: 14000 });
        const text = sliceStatement(plain(html));
        return { ...x, text, rate: rateLine(text), stance: stanceOf(text) };
      } catch (e) {
        return { ...x, text: '', error: C.cut(e && e.message || e, 100) };
      }
    }));
    if (docs[0] && docs[0].text) {
      const prevText = docs[1] && docs[1].text ? docs[1].text : '';
      out.statement = {
        ...docs[0],
        diff: prevText ? sentenceDiff(prevText, docs[0].text) : null,
        /* Sinyal arah: perubahan kalimat, bukan hitungan absolut. */
        shift: stanceShift(prevText, docs[0].text),
        previous: docs[1] ? { url: docs[1].url, at: docs[1].at, rate: docs[1].rate || '' } : null
      };
    }
    const mi = items.find(x => /minutes of the federal open market committee/i.test(x.title));
    if (mi) {
      try {
        const html = await C.get(mi.url, { text: true, timeout: 14000 });
        const ex = minutesExcerpt(plain(html));
        out.minutes = { ...mi, excerpt: ex, note: ex ? '' : 'Teks lengkap minutes ada di tautan resmi; panel tidak menyalin bagian boilerplate.' };
      } catch (e) {
        out.minutes = { ...mi, error: C.cut(e && e.message || e, 100) };
      }
    }
  }
  return out;
});

/* Angka resmi langsung dari BLS API v1 (tanpa key, kuota kecil → cache 30
   menit dan hanya seri inti). Dipakai memverifikasi angka FRED/kalender. */
const BLS_SERIES = {
  NFP: [
    { id: 'CES0000000001', k: 'Payrolls total (BLS)', unit: 'ribu', kind: 'diff' },
    { id: 'LNS14000000', k: 'Tingkat pengangguran (BLS)', unit: '%', kind: 'level' }
  ],
  CPI: [
    { id: 'CUSR0000SA0', k: 'CPI headline MoM (BLS)', unit: '% MoM', kind: 'mom' },
    { id: 'CUUR0000SA0', k: 'CPI headline YoY (BLS)', unit: '% YoY', kind: 'yoy' },
    { id: 'CUUR0000SA0L1E', k: 'CPI core YoY (BLS)', unit: '% YoY', kind: 'yoy' }
  ],
  PPI: [
    { id: 'WPUFD4', k: 'PPI final demand MoM (BLS)', unit: '% MoM', kind: 'mom' }
  ],
  FOMC: []
};
const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);
function blsCalc(rows, kind) {
  const asc = (rows || [])
    .filter(x => x && /^M\d\d$/.test(String(x.period)) && isFinite(Number(x.value)))
    .slice()
    .sort((a, b) => String(a.year + a.period).localeCompare(String(b.year + b.period)));
  const n = asc.length;
  if (n < 2) return null;
  const v = i => Number(asc[i].value);
  const periodOf = i => {
    const m = /^M(\d\d)$/.exec(asc[i].period);
    return asc[i].year + '-' + (m ? m[1] : '??');
  };
  if (kind === 'level') return { value: r2(v(n - 1)), prev: r2(v(n - 2)), period: periodOf(n - 1) };
  if (kind === 'diff') {
    if (n < 3) return null;
    return { value: r2(v(n - 1) - v(n - 2)), prev: r2(v(n - 2) - v(n - 3)), period: periodOf(n - 1) };
  }
  if (kind === 'mom') {
    if (!v(n - 2)) return null;
    return { value: r2((v(n - 1) / v(n - 2) - 1) * 100), prev: n >= 3 && v(n - 3) ? r2((v(n - 2) / v(n - 3) - 1) * 100) : null, period: periodOf(n - 1) };
  }
  if (kind === 'yoy') {
    if (n < 13 || !v(n - 13)) return null;
    return { value: r2((v(n - 1) / v(n - 13) - 1) * 100), prev: n >= 14 && v(n - 14) ? r2((v(n - 2) / v(n - 14) - 1) * 100) : null, period: periodOf(n - 1) };
  }
  return null;
}

/* Cache: 2 jam bila berhasil (data bulanan tidak berubah dalam sehari),
   10 menit bila gagal — API v1 punya kuota harian per IP, tetapi kegagalan
   kuota tidak boleh dikunci 2 jam karena angka BLS masih bisa terbaca lagi. */
const blsCache = new Map();
const blsFetch = (focus) => C.memo('bls:' + focus, 7200000, async () => {
  const specs = BLS_SERIES[focus] || [];
  if (!specs.length) return { ok: false, focus, series: [], note: 'FOMC memakai dokumen Federal Reserve, bukan seri BLS.' };
  const settled = await Promise.allSettled(specs.map(s =>
    C.get('https://api.bls.gov/publicAPI/v1/timeseries/data/' + s.id, { timeout: 12000 })
  ));
  const series = [];
  const errors = [];
  settled.forEach((r, i) => {
    const s = specs[i];
    if (r.status !== 'fulfilled' || !r.value) {
      const e = r.status === 'rejected' && r.reason && r.reason.message ? r.reason.message : 'permintaan gagal';
      errors.push(s.id + ': ' + C.cut(e, 110)); return;
    }
    const v = r.value;
    if (!v || v.status !== 'REQUEST_SUCCEEDED') { errors.push(s.id + ': ' + C.cut((v && v.message) || (v && v.status) || 'gagal', 110)); return; }
    const rows = ((v.Results && v.Results.series) || [])[0];
    const rowsData = rows && rows.data;
    const calc = blsCalc(rowsData, s.kind);
    if (!calc) { errors.push(s.id + ': data bulanan kurang'); return; }
    series.push({ id: s.id, k: s.k, unit: s.unit, kind: s.kind, value: calc.value, prev: calc.prev, period: calc.period, source: 'BLS API · ' + s.id });
  });
  return {
    ok: series.length > 0, focus, at: new Date().toISOString(), series, errors,
    error: errors.length ? errors.slice(0, 3).join('; ') : '',
    note: series.length
      ? 'Angka langsung dari BLS (lembaga yang menerbitkan rilis). Dipakai memverifikasi angka FRED/kalender, bukan menggantikannya.'
      : 'BLS API belum bisa dibaca; verifikasi memakai FRED + kalender. Jangan mengisi angka BLS sendiri.'
  };
});

function blsOfficial(focus) {
  const hit = blsCache.get(focus);
  const ttl = hit && hit.ok ? 7200000 : 600000;
  if (hit && Date.now() - hit.t < ttl) return Promise.resolve(hit.v);
  return blsFetch(focus).then(v => {
    blsCache.set(focus, { t: Date.now(), ok: !!v.ok, v });
    return v;
  });
}

/* Gabungan dokumen resmi + angka resmi untuk satu rilis. */
const docs = (focus) => C.memo('officialdocs:' + focus, 300000, async () => {
  const [fed, bls] = await Promise.all([
    fedDocs(focus).catch(e => ({ ok: false, items: [], relevant: [], feeds: [], note: 'Fed gagal dibaca: ' + C.cut(e && e.message || e, 120) })),
    blsOfficial(focus).catch(e => ({ ok: false, series: [], note: 'BLS gagal dibaca: ' + C.cut(e && e.message || e, 120) }))
  ]);
  return {
    ok: !!(fed.ok || (bls && bls.ok)), focus, at: new Date().toISOString(),
    fed, bls,
    note: 'Dokumen resmi Federal Reserve + angka resmi BLS. Isi teks apa adanya; tidak ada parafrase yang mengubah makna.'
  };
});

module.exports = {
  docs, fedDocs, blsOfficial, BLS_SERIES, FED_FEEDS,
  sliceStatement, sentenceDiff, sentences, stanceOf, stanceShift, rateLine, minutesExcerpt, plain, feedItems, blsCalc
};
