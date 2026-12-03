// /api/news — berita ekonomi dari wartaeconomi.co.id untuk tab "News Wartaeconomi".
// Sumber: RSS resmi situs (fallback: REST wp-json). Tidak ada angka atau berita
// karangan: bila feed gagal, balas ok:false beserta alasannya.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
/* Ejaan domain yang beredar ada dua: "wartaekonomi.co.id" (situs resmi) dan
   "wartaeconomi.co.id" (ejaan yang diminta pengguna). Keduanya dicoba supaya
   tab tetap berisi berita walau salah satu tidak resolve. Bisa ditimpa lewat
   env WARTA_FEED_URL. */
const FEEDS = [
  process.env.WARTA_FEED_URL,
  'https://wartaekonomi.co.id/feed',
  'https://wartaekonomi.co.id/rss',
  'https://wartaeconomi.co.id/feed/'
].filter(Boolean);
const APIS = [
  'https://wartaekonomi.co.id/wp-json/wp/v2/posts?per_page=14&_fields=link,title,date,excerpt',
  'https://wartaeconomi.co.id/wp-json/wp/v2/posts?per_page=14&_fields=link,title,date,excerpt'
];
const TTL = 10 * 60000;
let memo = { at: 0, data: null };

/* Snapshot pasar untuk tab Wartaeconomi: dipakai agar AI menjelaskan dampak
   berita memakai angka nyata (harga, DXY, yield, FRED, rilis berikutnya),
   bukan opini umum. Sumber sama dengan radar: TradingView, gold-api, FRED,
   dan kalender ekonomi. Cache 5 menit supaya hemat kuota upstream. */
const IMPACT_TTL = 5 * 60000;
let impactMemo = { at: 0, data: null };

async function impactSnapshot() {
  if (impactMemo.data && Date.now() - impactMemo.at < IMPACT_TTL) {
    return Object.assign({ cached: true }, impactMemo.data);
  }
  const C = require('../lib/xau-core');
  const [d, tv, sp, board, cal] = await Promise.all([
    C.candles().catch(() => null),
    C.tvRead().catch(() => null),
    C.spot().catch(() => null),
    C.fredBoard().catch(() => null),
    C.calendar().catch(() => [])
  ]);
  const rows5 = ((d && d.m5 && d.m5.rows) || []).filter(r => r && isFinite(r.c));
  const rows60 = ((d && d.h1 && d.h1.rows) || []).filter(r => r && isFinite(r.c));
  const dxy = (d && d.dxyTv && d.dxyTv.rows) || [];
  const tnx = (d && d.us10Tv && d.us10Tv.rows) || [];
  const price = tv && tv.ok ? Number(tv.price) : sp && sp.ok ? Number(sp.price) : rows5.length ? rows5[rows5.length - 1].c : null;
  const pct = (rows, n) => (rows && rows.length > n ? Math.round((rows[rows.length - 1].c / rows[rows.length - 1 - n].c - 1) * 10000) / 100 : null);
  const pp = (rows, n) => (rows && rows.length > n ? Math.round((rows[rows.length - 1].c - rows[rows.length - 1 - n].c) * 100) / 100 : null);
  const gold1h = rows5.length > 13 ? Math.round((rows5[rows5.length - 1].c - rows5[rows5.length - 13].c) / 0.1) : null;
  const events = (cal || [])
    .filter(e => e && e.cur === 'USD' && /high/i.test(e.impact || '') && isFinite(e.ts))
    .map(e => ({ title: e.title, at: new Date(e.ts).toISOString(), minutes: Math.round((e.ts - Date.now()) / 60000), forecast: e.forecast || '', previous: e.previous || '' }))
    .filter(e => e.minutes >= -30 && e.minutes <= 720)
    .sort((a, b) => Math.abs(a.minutes) - Math.abs(b.minutes))
    .slice(0, 3);
  const macro = ((board && board.items) || [])
    .filter(x => /DFII10|DTWEXBGS|T10YIE|DGS10/.test(String(x.id)))
    .slice(0, 4)
    .map(x => ({ id: x.id, label: x.label, value: x.value, unit: x.unit, chg5: x.chg5, date: x.date, source: x.source }));
  const data = {
    ok: price != null,
    at: new Date().toISOString(),
    price: price == null ? null : Math.round(price * 100) / 100,
    priceSource: tv && tv.ok ? 'TradingView Scanner' : sp && sp.ok ? 'gold-api spot' : 'candle live',
    fx: { dxy1h: pct(dxy, 4), yield10_1h: pp(tnx, 4), gold1hPips: gold1h },
    macro,
    events,
    note: 'Snapshot live: harga XAUUSD, DXY & yield 10Y 1 jam, seri FRED, dan rilis USD terdekat. Angka yang tidak terbaca dibiarkan kosong; tidak ada nilai pengganti.'
  };
  if (data.ok) impactMemo = { at: Date.now(), data };
  return data;
}

function clean(s) {
  return String(s == null ? '' : s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&#8217;/g, "'").replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"').replace(/&#8221;/g, '"').replace(/&#8211;/g, '–')
    .replace(/&#8230;/g, '…').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
    .trim();
}
function tag(xml, name) {
  const m = xml.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)<\\/' + name + '>', 'i'));
  return m ? clean(m[1]) : '';
}
function cats(xml) {
  const out = [];
  const re = /<category[^>]*>([\s\S]*?)<\/category>/gi;
  let m;
  while ((m = re.exec(xml))) {
    const v = clean(m[1]);
    if (v && out.indexOf(v) < 0) out.push(v);
  }
  return out.slice(0, 4);
}
function parseRss(xml) {
  const parts = String(xml).split(/<item[\s>]/i).slice(1);
  const items = [];
  for (const raw of parts) {
    const title = tag(raw, 'title');
    const link = tag(raw, 'link');
    if (!title || !/^https?:/.test(link)) continue;
    items.push({
      title: title,
      link: link,
      date: tag(raw, 'pubDate'),
      excerpt: tag(raw, 'description').slice(0, 320),
      cats: cats(raw)
    });
    if (items.length >= 14) break;
  }
  return items;
}
function parseJson(j) {
  if (!Array.isArray(j)) return [];
  return j.map(p => ({
    title: clean(p && p.title && (p.title.rendered || p.title)),
    link: clean(p && p.link),
    date: clean(p && p.date),
    excerpt: clean(p && p.excerpt && (p.excerpt.rendered || p.excerpt)).slice(0, 320),
    cats: []
  })).filter(x => x.title && /^https?:/.test(x.link));
}

async function grab(url, parse) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/json, text/xml, */*' },
    signal: AbortSignal.timeout(12000)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const body = await r.text();
  const items = parse(body);
  if (!items.length) throw new Error('feed kosong');
  return items;
}

module.exports = async (req, res) => {
  if (req && req.query && String(req.query.impact) === '1') {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const snap = await impactSnapshot();
      return res.status(200).json(snap);
    } catch (e) {
      return res.status(200).json({ ok: false, error: String((e && e.message) || e).slice(0, 240) });
    }
  }
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800');
  if (memo.data && Date.now() - memo.at < TTL) {
    return res.status(200).json(Object.assign({ cached: true }, memo.data));
  }
  let items = null, source = '', errors = [];
  for (const feed of FEEDS) {
    try {
      items = await grab(feed, parseRss);
      source = new URL(feed).host + ' — RSS ' + new URL(feed).pathname;
      break;
    } catch (e) {
      errors.push(feed + ': ' + (e && e.message));
    }
  }
  if (!items) {
    for (const api of APIS) {
      try {
        items = await grab(api, parseJson);
        source = new URL(api).host + ' — wp-json posts';
        break;
      } catch (e) {
        errors.push(api + ': ' + (e && e.message));
      }
    }
  }
  if (!items) {
    return res.status(502).json({ ok: false, error: 'Berita Warta Ekonomi belum bisa dibaca.', detail: errors });
  }
  const data = {
    ok: true,
    source: source,
    site: 'https://wartaekonomi.co.id/',
    fetchedAt: Date.now(),
    items: items
  };
  memo = { at: Date.now(), data: data };
  return res.status(200).json(data);
};
