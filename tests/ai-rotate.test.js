'use strict';
/* ==========================================================================
   Tes rotasi key & penyedia AI (penyebab panel "0/8 valid").
   Bila satu model sedang "overloaded" (5xx), mencoba semua key akun berurutan
   hanya menghabiskan batas waktu; key lain sebenarnya sehat. Yang diharapkan:
   paling banyak 2 percobaan untuk model tumbang, lalu PINDAH penyedia dan
   tetap menjawab.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const chat = require(path.resolve(__dirname, '..', 'api', 'chat.js'));
const PROVIDERS = ['GEMINI', 'ZAI', 'GROQ', 'CEREBRAS', 'NVIDIA', 'MISTRAL', 'GITHUB', 'CLOUDFLARE', 'OPENROUTER', 'SAMBANOVA', 'COHERE', 'SERPER', 'TAVILY', 'BRAVE', 'EXA', 'JINA'];

function clearKeys() {
  PROVIDERS.forEach(p => {
    delete process.env[p + '_API_KEYS'];
    delete process.env[p + '_API_KEY'];
    delete process.env[p + '_MODEL'];
    delete process.env[p + '_MODELS'];
    Object.keys(process.env).filter(n => n.startsWith(p + '_API_KEY_') && /^\d+$/.test(n.slice(p.length + 9))).forEach(n => delete process.env[n]);
  });
}

test('model overload 5xx: 2 percobaan lalu pindah penyedia (bukan habiskan semua key)', async () => {
  const realFetch = global.fetch;
  clearKeys();
  process.env.ZAI_API_KEY_1 = 'z1';
  process.env.ZAI_API_KEY_2 = 'z2';
  process.env.ZAI_API_KEY_3 = 'z3';
  process.env.ZAI_API_KEY_4 = 'z4';
  process.env.ZAI_MODELS = 'glm-4.7-flash';
  process.env.GEMINI_API_KEY_1 = 'g1';
  process.env.GEMINI_MODELS = 'gemini-3.8-flash';

  const zaiCalls = [];
  const geminiCalls = [];
  global.fetch = async (url) => {
    const u = String(url);
    if (u.indexOf('api.z.ai') >= 0) {
      zaiCalls.push(u);
      return { ok: false, status: 503, json: async () => ({ error: { message: 'The service may be temporarily overloaded, please try again later' } }) };
    }
    if (u.indexOf('generativelanguage') >= 0) {
      geminiCalls.push(u);
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"direction":"BUY"}' }] } }] }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    const aerr = [];
    const out = await chat.__test.llm('sys', [{ role: 'user', content: 'uji overload' }], 200, aerr, Date.now() + 20000,
      { field: 'xau', temp: 0.2, json: 'object' }, { tmo: 6000, order: ['zai', 'gemini'] });
    assert.ok(out, 'harus tetap menjawab lewat penyedia lain: ' + aerr.join(' | '));
    assert.equal(out.provider, 'gemini', 'pindah ke Gemini setelah Z.AI overload');
    assert.ok(zaiCalls.length <= 2, 'Z.AI tidak boleh mencoba semua key akun (dapat ' + zaiCalls.length + ' percobaan)');
    assert.ok(geminiCalls.length >= 1, 'Gemini harus dicoba');
    assert.ok(aerr.some(x => /overloaded|503|Z\.AI|zai/i.test(x)), 'alasan kegagalan dicatat: ' + aerr.join(' | '));
  } finally {
    global.fetch = realFetch;
    chat.__test.resetProviderState();
    clearKeys();
    delete process.env.ZAI_MODELS;
    delete process.env.GEMINI_MODELS;
  }
});

test('sisa waktu kurang dari 5 detik tidak memulai penyedia baru', async () => {
  const realFetch = global.fetch;
  clearKeys();
  process.env.GEMINI_API_KEY_1 = 'g1';
  let calls = 0;
  global.fetch = async () => { calls++; return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'x' }] } }] }) }; };
  try {
    const out = await chat.__test.llm('sys', [{ role: 'user', content: 'x' }], 50, [], Date.now() + 3000, { field: 'xau' }, { order: ['gemini'] });
    assert.equal(out, null, 'tidak memulai panggilan yang pasti melewati deadline');
    assert.equal(calls, 0, 'tidak ada permintaan jaringan');
  } finally {
    global.fetch = realFetch;
    chat.__test.resetProviderState();
    clearKeys();
  }
});
