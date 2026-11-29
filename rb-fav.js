/* ==========================================================================
   SINKRONISASI FAVORIT MUSIK (logika murni, tanpa DOM & tanpa Firebase).

   Setiap favorit adalah satu rekaman:
     { id, title, channel, thumb, deleted, at, pending }
   - `at`      : waktu perubahan terakhir (milidetik). Dipakai untuk memutuskan
                 data mana yang menang saat perangkat berbeda bertabrakan.
   - `deleted` : tombstone. Lagu yang dihapus TIDAK dibuang dari daftar, tetapi
                 ditandai, supaya perangkat lain tahu lagu itu memang dihapus
                 dan tidak memunculkannya lagi.
   - `pending` : perubahan lokal yang belum berhasil dikirim ke Firestore.
                 Favorit yang dibuat sebelum login ikut ditandai pending
                 sehingga terunggah setelah login.

   Modul ini dipakai rb-music.js dan diuji langsung di Node (tests/fav-sync).
   ========================================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RBFav = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ID = /^[A-Za-z0-9_-]{11}$/;

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function text(v, max) { return String(v == null ? '' : v).slice(0, max); }

  function rec(x) {
    x = x || {};
    return {
      id: text(x.videoId || x.id, 40),
      title: text(x.title, 200),
      channel: text(x.channel, 120),
      thumb: text(x.thumb, 300),
      deleted: x.deleted === true,
      at: num(x.at),
      pending: x.pending === true
    };
  }

  /* Buang rekaman rusak/duplikat, pertahankan urutan masuk. */
  function clean(list) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (x) {
      var r = rec(x);
      if (!ID.test(r.id) || seen[r.id]) return;
      seen[r.id] = 1;
      out.push(r);
    });
    return out;
  }
  function byAt(a, b) { return a.at - b.at; }

  /* Daftar yang tampil di UI: belum dihapus, urut waktu ditambahkan. */
  function active(list) {
    return clean(list).filter(function (r) { return !r.deleted; }).sort(byAt);
  }
  function has(list, id) {
    return clean(list).some(function (r) { return r.id === id && !r.deleted; });
  }

  /* Gabungkan cache lokal dengan data server.
     Aturan:
     1. Tombstone dari server SELALU menang — lagu yang dihapus di satu perangkat
        tidak boleh hidup lagi hanya karena perangkat lain masih menyimpan
        favorit yang belum sempat terkirim.
     2. Selain itu perubahan lokal yang belum terkirim (`pending`) menang dan
        akan diunggah; sisanya server adalah sumber kebenaran.
     Perbandingan cap waktu sengaja tidak dipakai karena jam perangkat bisa lebih
     maju daripada server. */
  function merge(local, server) {
    var map = {};
    clean(local).forEach(function (r) { map[r.id] = r; });
    clean(server).forEach(function (s) {
      var cur = map[s.id];
      s.pending = false;
      if (s.deleted) { map[s.id] = s; return; }
      if (cur && cur.pending) return;
      map[s.id] = s;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(byAt);
  }

  /* Tambah/hapus satu lagu. Hasilnya selalu bertanda pending (perlu dikirim). */
  function toggle(list, id, meta, now) {
    id = String(id || '');
    if (!ID.test(id)) return clean(list);
    var t = num(now) || Date.now(), add = !has(list, id), out = [];
    clean(list).forEach(function (r) { if (r.id !== id) out.push(r); });
    meta = meta || {};
    out.push({
      id: id,
      title: text(meta.title, 200),
      channel: text(meta.channel, 120),
      thumb: text(meta.thumb, 300),
      deleted: !add,
      at: t,
      pending: true
    });
    return out.sort(byAt);
  }

  function pending(list) { return clean(list).filter(function (r) { return r.pending; }); }

  /* Tandai rekaman yang berhasil dikirim sebagai sudah tersinkron. Waktu (`at`)
     TIDAK dinaikkan: jam perangkat bisa lebih maju daripada server, dan cap
     waktu yang terlalu baru akan mengalahkan penghapusan dari perangkat lain
     (lagu yang sudah dihapus muncul lagi). */
  function synced(list, ids) {
    var set = {};
    (ids || []).forEach(function (id) { set[String(id)] = 1; });
    return clean(list).map(function (r) {
      if (!set[r.id]) return r;
      return { id: r.id, title: r.title, channel: r.channel, thumb: r.thumb, deleted: r.deleted, at: r.at, pending: false };
    });
  }

  /* Favorit yang dibuat sebelum login (kunci "tamu") dipindahkan ke akun.
     Rekaman yang sudah ada di akun tidak ditimpa; sisanya masuk sebagai
     pending agar langsung diunggah ke Firestore setelah login. Rekaman akun
     yang belum terkirim tetap pending; rekaman akun dari server tidak diubah. */
  function migrateGuest(guest, account, now) {
    var t = num(now) || Date.now(), acc = [], have = {};
    clean(account).forEach(function (r) { have[r.id] = 1; acc.push(r); });
    clean(guest).forEach(function (r) {
      if (have[r.id] || r.deleted) return;
      have[r.id] = 1;
      acc.push({ id: r.id, title: r.title, channel: r.channel, thumb: r.thumb, deleted: false, at: Math.max(r.at, t), pending: true });
    });
    return acc.sort(byAt);
  }

  return {
    ID: ID,
    clean: clean,
    active: active,
    has: has,
    merge: merge,
    toggle: toggle,
    pending: pending,
    synced: synced,
    migrateGuest: migrateGuest
  };
});
