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
