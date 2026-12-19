'use strict';
/* ==========================================================================
   Tes logika sinkronisasi favorit musik (rb-fav.js).

   Fokus pada dua masalah nyata:
   1. Lagu yang dihapus di satu perangkat tidak boleh muncul lagi di perangkat
      lain (tombstone + stempel waktu menang).
   2. Favorit yang dibuat sebelum login harus ikut terunggah setelah login
      (migrateGuest menandai pending).
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const FAV = require(path.resolve(__dirname, '..', 'rb-fav.js'));
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb', C = 'ccccccccccc';

test('tambah favorit: tampil di daftar dan tercatat perlu diunggah', () => {
  let list = FAV.toggle([], A, { title: 'Lagu A', channel: 'Kanal' }, 1000);
  assert.deepEqual(FAV.active(list).map(x => x.id), [A]);
  assert.equal(FAV.active(list)[0].title, 'Lagu A');
  assert.equal(FAV.pending(list).length, 1);
  assert.equal(FAV.pending(list)[0].deleted, false);
});

test('hapus favorit menjadi tombstone, bukan hilang begitu saja', () => {
  let list = FAV.toggle([], A, { title: 'Lagu A' }, 1000);
  list = FAV.toggle(list, A, {}, 2000);
  assert.deepEqual(FAV.active(list), []);
  const rec = list.find(x => x.id === A);
  assert.ok(rec, 'rekaman tetap disimpan sebagai penanda hapus');
  assert.equal(rec.deleted, true);
  assert.equal(rec.pending, true, 'penghapusan juga harus dikirim ke server');
});

test('hapus di satu perangkat tidak muncul lagi di perangkat lain', () => {
  /* perangkat B menyimpan salinan lokal yang sudah tersinkron */
  const local = FAV.synced(FAV.toggle([], A, { title: 'Lagu A' }, 1000), [A]);
  /* perangkat A menghapus lalu server menyimpan tombstone */
  const server = [{ id: A, title: 'Lagu A', deleted: true, at: 5000 }];
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged), [], 'lagu yang dihapus tidak boleh muncul lagi');
  assert.equal(merged.find(x => x.id === A).deleted, true);
});

test('hapus lokal yang lebih baru tidak dibatalkan data server lama', () => {
  const local = FAV.toggle(FAV.toggle([], A, { title: 'Lagu A' }, 1000), A, {}, 9000);
  const server = [{ id: A, title: 'Lagu A', deleted: false, at: 2000 }];
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged), []);
  assert.equal(FAV.pending(merged).length, 1, 'penghapusan tetap perlu diunggah');
});

test('data server menang atas salinan lokal yang sudah tersinkron', () => {
  /* salinan lokal sudah bersih (pending=false): server yang menentukan */
  const local = FAV.synced(FAV.toggle([], A, { title: 'Lagu A' }, 1000), [A]);
  const server = [{ id: A, title: 'Lagu A (judul baru)', deleted: false, at: 7000 }];
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged).map(x => x.id), [A]);
  assert.equal(FAV.active(merged)[0].title, 'Lagu A (judul baru)');
  assert.equal(FAV.pending(merged).length, 0, 'salinan server tidak perlu dikirim ulang');
});

test('perubahan lokal yang belum terkirim menang atas data biasa dari server', () => {
  const local = FAV.toggle([], A, { title: 'Lagu A' }, 1000); /* pending */
  const server = [{ id: A, title: 'Judul di server', deleted: false, at: 9000 }];
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged).map(x => x.id), [A]);
  assert.equal(FAV.active(merged)[0].title, 'Lagu A');
  assert.equal(FAV.pending(merged).length, 1);
});

test('hapus di satu perangkat menang atas favorit lain yang belum terkirim', () => {
  /* perangkat B menambah favorit saat offline: belum pernah sampai ke server */
  const pendingAdd = FAV.toggle([], A, { title: 'Lagu A' }, 9000000);
  assert.equal(FAV.pending(pendingAdd).length, 1);
  /* perangkat A menghapus lagu yang sama; tombstone sudah ada di server */
  const server = [{ id: A, title: 'Lagu A', deleted: true, at: 5000 }];
  const merged = FAV.merge(pendingAdd, server);
  assert.deepEqual(FAV.active(merged), [], 'lagu yang dihapus tidak boleh muncul lagi');
  assert.equal(merged.find(x => x.id === A).deleted, true);
  assert.equal(FAV.pending(merged).length, 0, 'favorit yang kalah tidak boleh diunggah dan menghidupkan lagi lagunya');
});

test('penghapusan lokal yang belum terkirim tetap bertahan meski server masih menyimpan lagunya', () => {
  let local = FAV.toggle([], A, { title: 'Lagu A' }, 1000);
  local = FAV.toggle(local, A, {}, 2000); /* pending delete */
  const server = [{ id: A, title: 'Lagu A', deleted: false, at: 8000 }];
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged), []);
  assert.equal(FAV.pending(merged).length, 1, 'penghapusan tetap perlu dikirim ke server');
});

test('favorit sebelum login ikut terbawa dan ditandai perlu diunggah', () => {
  const guest = [
    ...FAV.toggle(FAV.toggle([], A, { title: 'Lagu A' }, 1000), B, { title: 'Lagu B' }, 2000)
  ];
  /* akun sudah punya satu favorit yang tersinkron dari server */
  const account = [{ id: C, title: 'Lagu C', at: 500, pending: false }];
  const list = FAV.migrateGuest(guest, account, 3000);
  assert.deepEqual(FAV.active(list).map(x => x.id).sort(), [A, B, C].sort());
  const up = FAV.pending(list).map(x => x.id).sort();
  assert.deepEqual(up, [A, B], 'hanya favorit dari masa sebelum login yang perlu diunggah');
});

test('migrasi tidak menimpa favorit akun dan tidak membawa penanda hapus', () => {
  const guest = [
    { id: A, title: 'Versi tamu', at: 9000 },
    { id: B, title: 'Sudah dihapus', deleted: true, at: 2000 }
  ];
  const account = [{ id: A, title: 'Versi akun', at: 1000 }];
  const list = FAV.migrateGuest(guest, account, 10000);
  assert.equal(FAV.active(list).find(x => x.id === A).title, 'Versi akun');
  assert.equal(FAV.active(list).some(x => x.id === B), false);
});

test('synced hanya membersihkan penanda untuk yang berhasil terkirim', () => {
  let list = FAV.toggle(FAV.toggle([], A, { title: 'A' }, 1000), B, { title: 'B' }, 1000);
  list = FAV.synced(list, [A]);
  const up = FAV.pending(list).map(x => x.id);
  assert.deepEqual(up, [B]);
  assert.equal(list.find(x => x.id === A).at, 1000, 'waktu aksi tidak dinaikkan saat unggah');
});

test('jam perangkat yang terlalu maju tidak membangkitkan lagu yang dihapus', () => {
  /* perangkat A menghapus pada waktu server 5000 */
  const server = [{ id: A, title: 'Lagu A', deleted: true, at: 5000 }];
  /* perangkat B punya jam jauh di depan (mis. 9.000.000) lalu mengunggah lagu */
  let local = FAV.toggle([], A, { title: 'Lagu A' }, 9000000);
  local = FAV.synced(local, [A]);
  const merged = FAV.merge(local, server);
  assert.deepEqual(FAV.active(merged), [], 'penanda hapus dari server tetap menang pada salinan yang sudah tersinkron');
});

test('rekaman rusak/duplikat dibersihkan, data janggal tidak merusak daftar', () => {
  const list = FAV.clean([
    { id: 'pendek', title: 'x' },
    null,
    { id: A, title: 'pertama' },
    { id: A, title: 'duplikat' },
    { videoId: B, title: 'dari firestore' }
  ]);
  assert.deepEqual(list.map(x => x.id), [A, B]);
  assert.equal(list[0].title, 'pertama');
  assert.equal(list[1].deleted, false);
  assert.equal(list[1].pending, false);
});

test('urutan favorit mengikuti waktu ditambahkan', () => {
  let list = FAV.toggle([], B, { title: 'B' }, 2000);
  list = FAV.toggle(list, A, { title: 'A' }, 1000);
  assert.deepEqual(FAV.active(list).map(x => x.id), [A, B]);
});
