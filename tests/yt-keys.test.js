/* Rotasi key YouTube Data API: sampai 5 akun berbeda, pindah otomatis saat
   satu key kena limit (quota habis), dan key itu dilewati sementara. */
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const YT = require(path.resolve(__dirname, '..', 'api', 'yt.js'));
const T = YT.__test;

function setKeys(values) {
  for (let i = 1; i <= 5; i++) delete process.env['YOUTUBE_API_KEY_' + i];
  delete process.env.YOUTUBE_API_KEY;
  delete process.env.YOUTUBE_API_KEYS;
  values.forEach((k, i) => { process.env['YOUTUBE_API_KEY_' + (i + 1)] = k; });
}

test('YouTube: 5 key berbeda dikenali berurutan tanpa duplikat', () => {
  const saved = { ...process.env };
  try {
    setKeys(['K1', 'K2', 'K3', 'K4', 'K5']);
    T.resetYtKeys();
    assert.deepEqual(T.ytKeys(), ['K1', 'K2', 'K3', 'K4', 'K5']);
    process.env.YOUTUBE_API_KEY_3 = 'K1'; // duplikat tidak dihitung dua kali
    assert.deepEqual(T.ytKeys(), ['K1', 'K2', 'K4', 'K5']);
  } finally {
    Object.keys(process.env).forEach(k => { if (!(k in saved)) delete process.env[k]; });
    Object.assign(process.env, saved);
    T.resetYtKeys();
  }
});

test('YouTube: key kena kuota otomatis dilewati ke key berikutnya (bukan gagal)', async () => {
  const savedFetch = global.fetch, saved = { ...process.env };
  const seen = [];
  try {
    setKeys(['K1', 'K2', 'K3']);
    T.resetYtKeys();
    global.fetch = async (url) => {
      const k = new URL(String(url)).searchParams.get('key');
      seen.push(k);
      if (k === 'K1') return new Response(JSON.stringify({ error: { errors: [{ reason: 'quotaExceeded' }] } }), { status: 403, headers: { 'content-type': 'application/json' } });
      return new Response(JSON.stringify({ items: [{ id: { videoId: 'abc123DEF45' }, snippet: { title: 'Belajar Matematika', channelTitle: 'Guru' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const r = await T.officialAny('matematika');
    assert.equal(r.keyIndex, 1, 'harus memakai key kedua');
    assert.equal(r.items.length, 1);
    assert.equal(r.items[0].id, 'abc123DEF45');
    assert.deepEqual(seen, ['K1', 'K2'], 'K1 dicoba lalu pindah ke K2');

    /* K1 sedang cooldown: permintaan berikutnya langsung ke K2, lalu key ketiga
       dipakai bila K2 juga kena limit. */
    seen.length = 0;
    global.fetch = async (url) => {
      const k = new URL(String(url)).searchParams.get('key');
      seen.push(k);
      if (k === 'K2') return new Response(JSON.stringify({ error: { errors: [{ reason: 'rateLimitExceeded' }] } }), { status: 429, headers: { 'content-type': 'application/json' } });
      return new Response(JSON.stringify({ items: [{ id: { videoId: 'xyz987ABC65' }, snippet: { title: 'IPA', channelTitle: 'Guru' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const r2 = await T.officialAny('ipa');
    assert.ok(!seen.includes('K1'), 'key yang kena limit tidak dicoba lagi');
    assert.equal(r2.keyIndex, 2);
    assert.equal(r2.items[0].id, 'xyz987ABC65');
  } finally {
    global.fetch = savedFetch;
    Object.keys(process.env).forEach(k => { if (!(k in saved)) delete process.env[k]; });
    Object.assign(process.env, saved);
    T.resetYtKeys();
  }
});

test('YouTube: semua key habis limit → laporan error jelas untuk fallback', async () => {
  const savedFetch = global.fetch, saved = { ...process.env };
  try {
    setKeys(['A', 'B']);
    T.resetYtKeys();
    global.fetch = async () => new Response(JSON.stringify({ error: { errors: [{ reason: 'quotaExceeded' }] } }), { status: 403, headers: { 'content-type': 'application/json' } });
    const r = await T.officialAny('sejarah');
    assert.equal(r.items.length, 0);
    assert.equal(r.exhausted, true);
    assert.equal(r.errs.length, 2, 'setiap key dilaporkan');
    assert.match(r.errs[0], /quotaExceeded/);
  } finally {
    global.fetch = savedFetch;
    Object.keys(process.env).forEach(k => { if (!(k in saved)) delete process.env[k]; });
    Object.assign(process.env, saved);
    T.resetYtKeys();
  }
});
