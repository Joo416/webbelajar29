/* ==========================================================================
   RUANG BELAJAR V28 — Strategi Alchemist lengkap (pemula → mahir)
   Melengkapi modul di rb-content.js tanpa menghapus materi lama.
   ========================================================================== */

const ALCH_LABELS = {
  mulai: ' Mulai', dasar: ' Dasar Pasar', roadmap: ' Roadmap', istilah: ' Istilah',
  story: ' Storyline', level: ' Level', topdown: ' Top-down', sesi: ' Sesi',
  entry: ' Playbook', combo: ' Combo π (AMD+SMC+Fibo)', kasus: ' Studi Kasus', posisi: ' Manajemen Posisi',
  tfmap: ' Peta Timeframe', m5: ' Konfirmasi M5', risiko: ' Risiko', kalkulator: ' Kalkulator', cek: '✅ Checklist',
  psiko: ' Psikologi', backtest: ' Backtest', rencana: ' Rencana', kuis: ' Kuis'
};
const ALCH_GROUPS = [
  { id: 'pemula', label: ' Pemula', tabs: ['mulai', 'dasar', 'roadmap', 'istilah', 'story', 'level'] },
  { id: 'analisa', label: ' Analisa', tabs: ['topdown', 'sesi', 'entry', 'combo', 'kasus'] },
  { id: 'eksekusi', label: ' Eksekusi', tabs: ['tfmap', 'm5', 'posisi', 'risiko', 'kalkulator', 'cek'] },
  { id: 'mahir', label: ' Mahir', tabs: ['psiko', 'backtest', 'rencana'] },
  { id: 'uji', label: ' Uji', tabs: ['kuis'] }
];

/* ---------- tambahan istilah ---------- */
ALCH_TERMS.push(
  ['Bid / Ask', 'Harga beli & jual', 'Bid = harga yang ditawarkan pembeli; ask = harga penjual. Selisihnya spread.', 'Menentukan biaya masuk dan kualitas eksekusi.'],
  ['Pip', 'Satuan gerak harga', 'Pip adalah satuan pergerakan harga. EURUSD 1 pip = 0,0001; XAUUSD umumnya 0,1.', 'Dipakai untuk menghitung SL, TP, dan ukuran lot.'],
  ['Point', 'Pip kecil', 'Pada banyak broker 1 pip = 10 point (digit tambahan).', 'Cek spesifikasi broker sebelum menghitung.'],
  ['Lot', 'Ukuran kontrak', '1 lot standar = 100.000 unit mata uang; emas 100 oz; mini 0,1; micro 0,01.', 'Menentukan nilai per pip dan risiko.'],
  ['Leverage', 'Daya ungkit', 'Rasio posisi terhadap margin yang disetor, mis. 1:100.', 'Memperbesar untung sekaligus rugi; bukan izin risiko besar.'],
  ['Margin', 'Jaminan posisi', 'Dana yang dikunci broker untuk membuka posisi.', 'Margin habis = margin call, bukan stop loss.'],
  ['Margin call', 'Peringatan ekuitas', 'Broker menutup posisi paksa saat ekuitas tidak cukup.', 'Hindari dengan lot kecil dan stop loss.'],
  ['Swap', 'Bunga inap', 'Biaya atau kredit karena posisi menginap.', 'Penting untuk swing trading, bukan intraday.'],
  ['Market order', 'Order pasar', 'Eksekusi langsung pada harga terbaik saat itu.', 'Cepat, tetapi bisa slippage.'],
  ['Limit order', 'Order batas', 'Eksekusi hanya pada harga yang diminta atau lebih baik.', 'Cocok untuk entry di POI.'],
  ['Stop order', 'Order henti', 'Aktif setelah harga melewati level tertentu.', 'Dipakai untuk breakout, bukan retest.'],
  ['Trailing stop', 'Stop bergerak', 'Stop mengikuti harga saat posisi untung.', 'Mengunci profit, tetapi bisa keluar terlalu cepat.'],
  ['Partial close', 'Tutup sebagian', 'Menutup sebagian posisi di target antara.', 'Menurunkan tekanan psikologis.'],
  ['Break even (BE)', 'Stop di titik entry', 'Memindahkan stop ke harga masuk setelah untung.', 'Menghilangkan risiko, tetapi mengurangi ruang napas.'],
  ['Time stop', 'Batas waktu', 'Menutup posisi bila setup tidak bergerak dalam waktu tertentu.', 'Mencegah modal tertahan di ide yang salah.'],
  ['Position sizing', 'Ukuran posisi', 'Menghitung lot dari risiko, bukan dari keinginan untung.', 'Inti bertahan hidup di pasar.'],
  ['Premium / Discount', 'Mahal / murah', 'Harga di atas 50% range = premium; di bawah = discount.', 'Beli di discount, jual di premium dalam trend.'],
  ['PD array', 'Kumpulan zona', 'Order block, FVG, breaker, mitigation, dan likuiditas.', 'Kosakata untuk memilih POI.'],
  ['Inducement', 'Jebakan likuiditas', 'Level kecil yang memancing entry sebelum level utama diuji.', 'Jangan entry sebelum inducement disapu.'],
  ['Displacement', 'Impuls kuat', 'Pergerakan cepat dengan body besar yang meninggalkan FVG.', 'Bukti niat institusional, bukan sekadar koreksi.'],
  ['Breaker block', 'Blok gagal', 'Order block yang gagal lalu dipakai dari arah berlawanan.', 'Zona entry setelah struktur berubah.'],
  ['Mitigation block', 'Blok mitigasi', 'Zona tempat institusi menutup posisi lama.', 'Sering menjadi tempat retest sebelum lanjut.'],
  ['Equal highs / lows', 'High/low sejajar', 'Dua high atau low hampir sama; menyimpan stop trader.', 'Target sapuan likuiditas yang jelas.'],
  ['Asian range', 'Range Asia', 'Range yang terbentuk pada sesi Tokyo.', 'Acuan klasik untuk sapuan sesi London.'],
  ['Judas swing', 'Gerakan palsu awal', 'Gerakan awal sesi yang menjebak sebelum arah sebenarnya.', 'Sering menyapu range Asia lalu berbalik.'],
  ['SMT divergence', 'Divergensi antar pasar', 'Satu pair membuat high baru, pair berkorelasi tidak.', 'Petunjuk kelemahan gerakan.'],
  ['DXY', 'Indeks dolar', 'Indeks kekuatan USD terhadap sekeranjang mata uang.', 'Konteks makro untuk pair USD dan emas.'],
  ['Korelasi', 'Hubungan pair', 'Dua instrumen bergerak searah atau berlawanan.', 'Jangan menumpuk risiko pada posisi yang sama arahnya.'],
  ['Profit factor', 'Rasio untung/rugi', 'Total untung dibagi total rugi.', 'Di atas 1,3 mulai sehat untuk sistem sederhana.'],
  ['Risk of ruin', 'Risiko bangkrut', 'Peluang kehilangan modal karena ukuran risiko terlalu besar.', 'Turun drastis dengan risiko 1% per trade.'],
  ['Win rate', 'Persentase menang', 'Jumlah trade menang dibagi total trade.', 'Tidak berarti tanpa RR dan expectancy.'],
  ['Over-trading', 'Terlalu banyak entry', 'Membuka posisi melebihi rencana karena bosan atau balas dendam.', 'Musuh utama konsistensi.'],
  ['FOMO', 'Takut ketinggalan', 'Entry setelah harga bergerak jauh karena takut kehilangan momen.', 'Entry menjadi jauh dari invalidasi.'],
  ['Slippage', 'Selisih eksekusi', 'Harga eksekusi berbeda dari harga yang diminta.', 'Membesar saat berita dan pasar tipis.']
);

/* ---------- istilah lanjutan + timeframe pemakaian (V31) ---------- */
ALCH_TERMS.push(
  ['Turtle soup', 'Sapuan stop', 'Sapuan high/low lama lalu harga balik cepat; jebakan breakout.', 'Entry reversal setelah sweep + MSS M5.', 'M15 · M5'],
  ['Power of Three', 'AMD', 'Accumulation–Manipulation–Distribution: range harian, lalu sapuan, lalu distribusi.', 'Menentukan kapan sweep harian biasanya terjadi.', 'D1 · H4 · M15'],
  ['IPDA', 'Interbank Price Delivery Algorithm', 'Kerangka pengiriman harga antarbank dengan siklus 20/40/60 hari untuk likuiditas.', 'Menentukan target waktu dan draw on liquidity.', 'MN · W1 · D1'],
  ['Draw on liquidity', 'DOL', 'Level likuiditas yang sedang dituju harga.', 'Menentukan arah storyline dan TPmax.', 'D1 · H4'],
  ['Dealing range', 'Range kerja', 'Range swing terakhir antara high dan low yang relevan.', 'Membagi premium/discount untuk memilih POI.', 'H4 · H1'],
  ['Premium / discount', 'PD', 'Harga di atas 50% dealing range = premium; di bawah = discount.', 'Beli di discount, jual di premium saat trend.', 'H4 · H1 · M15'],
  ['PD array', 'Kumpulan zona', 'Order block, FVG, breaker, mitigation, dan liquidity void.', 'Memilih POI yang paling logis, bukan semua zona.', 'H1 · M15 · M5'],
  ['Break of Structure', 'BOS', 'Penembusan struktur searah tren.', 'Konfirmasi tren berlanjut, bukan reversal.', 'M15 · M5'],
  ['Market Structure Shift', 'MSS', 'Penembusan struktur melawan tren yang disertai displacement.', 'Pemicu entry utama setelah sapuan likuiditas.', 'M15 · M5'],
  ['Change of Character', 'CHoCH', 'Sinyal awal perubahan karakter tren sebelum MSS penuh.', 'Peringatan dini; butuh konfirmasi displacement.', 'M15 · M5'],
  ['Displacement', 'Impuls', 'Candle body besar di atas ATR yang meninggalkan imbalance.', 'Bukti niat institusional; syarat FVG valid.', 'M5 · M15'],
  ['Fair Value Gap', 'FVG', 'Celah tiga candle akibat displacement yang belum diisi.', 'Zona entry di 50% (consequent encroachment).', 'M5 · M15'],
  ['Consequent encroachment', 'CE 50%', 'Titik tengah FVG yang sering menjadi lokasi entry presisi.', 'Limit entry dengan stop lebih ketat.', 'M5'],
  ['Order block', 'OB', 'Candle berlawanan terakhir sebelum pergerakan impulsif.', 'Zona retest institusional untuk entry.', 'H1 · M15 · M5'],
  ['Breaker block', 'BB', 'Order block yang gagal lalu dipakai dari arah berlawanan.', 'Zona entry setelah struktur berubah.', 'H1 · M15'],
  ['Mitigation block', 'MB', 'Zona tempat posisi lama ditutup sebelum harga lanjut.', 'Retest sebelum melanjutkan tren.', 'H1 · M15'],
  ['Liquidity void', 'LV', 'Area yang dilewati terlalu cepat sehingga tipis transaksi.', 'Target rebalance atau TP antara.', 'M15 · M5'],
  ['Equal highs / lows', 'EQH / EQL', 'Dua high atau low hampir sama tempat stop trader berkumpul.', 'Target sapuan sebelum entry.', 'H1 · M15'],
  ['Optimal Trade Entry', 'OTE', 'Zona retracement 62–79% dari impuls terakhir.', 'Entry lanjutan dengan RR besar.', 'M15 · M5'],
  ['Killzone', 'Jam aktif', 'Jendela likuiditas tinggi: London 07–10 UTC, New York 12–15 UTC.', 'Waktu terbaik untuk eksekusi.', 'M15 · M5 (jam)'],
  ['Silver bullet', 'SB', 'Jendela 10–11 dan 14–15 UTC dengan setup FVG di M5.', 'Model intraday populer di kalangan trader ICT.', 'M5'],
  ['Judas swing', 'Sapuan sesi', 'Gerakan palsu awal sesi yang menyapu range Asia lalu berbalik.', 'Entry reversal setelah sapuan.', 'M15 · M5'],
  ['SMT divergence', 'Divergensi', 'Emas dan DXY/yield tidak saling mengonfirmasi ekstrem baru.', 'Petunjuk kelemahan gerakan.', 'M15 · H1'],
  ['Real yield', 'Yield riil', 'Yield nominal dikurangi inflasi; lawan utama harga emas.', 'Konteks makro XAUUSD.', 'D1 · W1'],
  ['DXY', 'Indeks dolar', 'Kekuatan USD terhadap sekeranjang mata uang utama.', 'Korelasi terbalik dengan emas.', 'H1 · D1'],
  ['COT report', 'Posisi spekulan', 'Laporan CFTC posisi managed money pada emas.', 'Konteks mingguan, bukan sinyal timing.', 'W1'],
  ['News blackout', 'Zona larangan berita', 'Tidak entry 30 menit sebelum/sesudah rilis High impact.', 'Melindungi dari spread melebar dan slippage.', 'Kalender (semua TF)'],
  ['Risk of ruin', 'Risiko bangkrut', 'Peluang kehilangan modal karena risiko per trade terlalu besar.', 'Dasar batas risiko 0,5–1% per trade.', 'Manajemen (semua TF)'],
  ['TP ladder', 'TP berjenjang', 'TP2/TPmax dengan runner.', 'Mengunci profit tanpa memotong tren.', 'Eksekusi (semua TF)'],
  ['Backtest sample', 'Sampel uji', 'Minimal 100 trade satu model agar statistik valid.', 'Membuktikan edge sebelum uang riil.', 'Manajemen (semua TF)'],
  ['Session liquidity', 'Likuiditas sesi', 'Volume berbeda tiap sesi: Asia tipis, London/New York tebal.', 'Menentukan besar target yang realistis.', 'M15 · M5 (jam)'],
  ['Multi-timeframe alignment', 'Konfluensi TF', 'Semua timeframe menunjuk arah dan zona yang sama.', 'Filter agar hanya mengambil setup A+.', 'D1 · H4 · H1 · M15 · M5']
);

/* Satu istilah = satu baris. Entri yang sama dari versi lama (mis. 'Order
   block' atau 'Premium / Discount') digabung; definisi terbaru menang. */
(function alDedupeTerms() {
  const seen = new Map();
  ALCH_TERMS.forEach(function (t) { seen.set(rb26Norm(t[0]), t); });
  ALCH_TERMS.length = 0;
  seen.forEach(function (t) { ALCH_TERMS.push(t); });
})();

/* ---------- tambahan model entry ---------- */
ALCH_MODELS.push(
  {
    name: '6. OCL retest (MSNR murni)',
    ctx: 'Level close–open yang fresh diuji ulang searah storyline, tanpa perlu pola tambahan.',
    cond: ['Level OCL fresh dan searah storyline HTF.', 'Sentuhan pertama atau kedua, bukan ketiga yang lelah.', 'Ada reaksi jelas: close kembali menjauh dari band.'],
    entry: 'Setelah candle menyentuh band lalu close kembali ke arah storyline.',
    sl: 'Di luar tepi jauh band + buffer ATR.',
    tp: 'OCL berikutnya atau external liquidity.',
    inval: 'Close melewati tepi jauh band selama dua candle.'
  },
  {
    name: '7. FVG continuation',
    ctx: 'Trend sudah berjalan, harga kembali mengisi imbalance sebelum lanjut.',
    cond: ['Ada displacement yang meninggalkan FVG.', 'Struktur masih searah (BOS terakhir searah).', 'FVG belum pernah diisi.'],
    entry: 'Limit di 50% FVG atau tepi pertama saat harga masuk.',
    sl: 'Di luar FVG dan swing pelindung.',
    tp: 'High/low terakhir, lalu external liquidity.',
    inval: 'FVG ditembus close dan struktur entry berubah.'
  },
  {
    name: '8. Order block mitigation',
    ctx: 'Harga kembali ke order block yang menciptakan impuls terakhir.',
    cond: ['OB fresh dan berada di premium/discount yang benar.', 'Ada BOS/MSS yang mengonfirmasi arah.', 'Tidak ada roadblock tebal sebelum target.'],
    entry: 'Limit di 50% OB atau setelah reaksi pertama di tepi OB.',
    sl: 'Di luar OB dengan buffer.',
    tp: 'Likuiditas berikutnya atau level HTF.',
    inval: 'OB ditembus close tanpa reaksi.'
  },
  {
    name: '9. Engulfing reversal di SBR/RBS',
    ctx: 'Level role-flip diuji, lalu candle engulfing menolak level tersebut.',
    cond: ['Level SBR/RBS sudah terbentuk dari break sebelumnya.', 'Candle engulfing menutup di sisi yang benar.', 'Level masih dalam area premium/discount yang logis.'],
    entry: 'Setelah candle engulfing close, atau retest 50% candle tersebut.',
    sl: 'Di luar level role-flip.',
    tp: 'Swing berikutnya searah engulfing.',
    inval: 'Candle berikutnya menelan balik engulfing (dua kali gagal = buang).'
  },
  {
    name: '10. Sapuan range Asia (Judas swing)',
    ctx: 'Sesi London menyapu high/low range Asia lalu berbalik dengan MSS.',
    cond: ['Range Asia sudah terbentuk dan jelas.', 'Salah satu sisi disapu pada pembukaan London.', 'MSS di M15/M5 setelah sapuan.', 'Ada FVG/OB dari impuls balik.'],
    entry: 'Entry di FVG/OB setelah MSS, bukan di titik sapuan.',
    sl: 'Di luar ekstrem sapuan.',
    tp: 'Sisi berlawanan range Asia, lalu level HTF.',
    inval: 'Harga bertahan di luar range dan membuat struktur baru searah sapuan.'
  }
);

/* ---------- model konfirmasi M5 (V31) ---------- */
ALCH_MODELS.push({
  name: '11. M5 sweep → MSS → FVG/OB (konfirmasi baku)',
  ctx: 'Model konfirmasi entry yang paling banyak dipakai trader profesional: likuiditas disapu di M5, struktur berubah, lalu harga kembali ke FVG 50% atau order block.',
  cond: ['Level H4/H1 sudah ditandai dan storyline searah.', 'Sapuan high/low jelas di M5 dengan close kembali ke dalam range.', 'MSS/CHoCH M5 terkonfirmasi dan ada displacement (body di atas ATR M5).', 'FVG/OB dari impuls konfirmasi belum terisi.'],
  entry: 'Limit di 50% FVG atau tepi OB setelah candle konfirmasi close. Market hanya bila harga sudah menyentuh zona dan ditolak.',
  sl: 'Di luar swing pelindung atau ekstrem sapuan ditambah buffer ATR; minimal 30 pip pada XAUUSD.',
  tp: 'TP2 minimal 200 pip (target utama), TPmax ke sisi berlawanan range atau high/low 20 hari.',
  inval: 'FVG ditembus close, MSS gagal, atau harga membuat ekstrem baru searah sapuan.'
});

/* ---------- tambahan kuis ---------- */
ALCH_QUIZ.push(
  { q: 'Nilai 1 pip EURUSD untuk 1 lot standar adalah …', o: ['$0,10', '$1', '$10', '$100'], a: 2, e: '1 lot standar = 100.000 unit. 0,0001 × 100.000 = $10 per pip.', lv: 'Pemula' },
  { q: 'Risiko $10 dengan stop 20 pip pada EURUSD (1 lot = $10/pip) berarti lot maksimal …', o: ['0,05 lot', '0,5 lot', '1 lot', '5 lot'], a: 0, e: 'Lot = risiko ÷ (pip × nilai pip per lot) = 10 ÷ (20 × 10) = 0,05 lot.', lv: 'Pemula' },
  { q: 'Dalam trend naik, area beli yang lebih logis adalah …', o: ['Premium (atas range)', 'Discount (bawah range)', 'Tepat di high', 'Di luar range'], a: 1, e: 'Beli di discount memberi stop lebih dekat dan RR lebih besar.', lv: 'Menengah' },
  { q: 'BOS berbeda dari MSS karena …', o: ['BOS selalu reversal', 'BOS melanjutkan struktur searah tren', 'BOS hanya terjadi di M1', 'BOS tidak butuh close'], a: 1, e: 'Break of Structure meneruskan tren; Market Structure Shift menandakan perubahan arah.', lv: 'Menengah' },
  { q: 'Inducement sebaiknya …', o: ['Diabaikan sepenuhnya', 'Disapu dulu sebelum entry di level utama', 'Dijadikan target utama', 'Dipakai sebagai stop loss'], a: 1, e: 'Inducement adalah likuiditas jebakan; menunggu disapu membuat entry di level utama lebih aman.', lv: 'Menengah' },
  { q: 'Time stop berarti …', o: ['Stop loss dipindah mengikuti waktu', 'Menutup posisi bila setup tidak bergerak dalam batas waktu', 'Menunggu berita', 'Menambah lot tiap jam'], a: 1, e: 'Time stop membebaskan modal dari ide yang tidak bekerja.', lv: 'Mahir' },
  { q: 'Profit factor 1,5 artinya …', o: ['Win rate 150%', 'Total untung 1,5× total rugi', 'Risiko 1,5% per trade', 'RR 1:1,5'], a: 1, e: 'Profit factor = total untung ÷ total rugi.', lv: 'Mahir' },
  { q: 'Expectancy positif berarti …', o: ['Pasti untung setiap trade', 'Rata-rata hasil per trade positif dalam sampel cukup', 'Tidak pernah kena stop', 'Win rate di atas 90%'], a: 1, e: 'Expectancy mengukur rata-rata hasil per trade, bukan kepastian tiap trade.', lv: 'Mahir' },
  { q: 'Menambah lot setelah rugi (martingale) berbahaya karena …', o: ['Spread mengecil', 'Risiko tumbuh eksponensial dan satu rugi bisa menghapus banyak profit', 'Tidak bisa ditutup', 'Selalu melanggar hukum'], a: 1, e: 'Ukuran posisi yang tumbuh setelah rugi mempercepat drawdown besar.', lv: 'Eksekusi' },
  { q: 'Sebelum entry di FVG, syarat paling penting adalah …', o: ['FVG terlihat besar', 'Ada displacement dan struktur searah', 'FVG berada di tengah chart', 'Sudah ada tiga candle'], a: 1, e: 'FVG tanpa displacement dan struktur hanyalah celah biasa.', lv: 'Menengah' }
);

/* ---------- roadmap 8 minggu ---------- */
const ALCH_ROADMAP = [
  { w: 'Minggu 1', lv: 'Pemula', t: 'Bahasa pasar', f: 'Pair, pip, lot, leverage, spread, order type, dan cara membaca candle.', d: 'Buka 3 chart, tulis spesifikasi kontrak dan nilai pip tiap instrumen.', p: 'Satu halaman catatan istilah + screenshot chart beranotasi.' },
  { w: 'Minggu 2', lv: 'Pemula', t: 'Level MSNR', f: 'Close–open level, band, fresh/unfresh, SBR/RBS, roadblock.', d: 'Tandai 20 level D1 pada satu pair, beri label F/U/RB.', p: '20 level benar tanpa melihat kunci.' },
  { w: 'Minggu 3', lv: 'Menengah', t: 'Storyline & top-down', f: 'MN/W/D1 → H4 → H1 → M15. Rejection, breakout, roadblock.', d: 'Tulis storyline satu kalimat untuk 10 chart historis.', p: '10 storyline dengan alasannya.' },
  { w: 'Minggu 4', lv: 'Menengah', t: 'POI & entry', f: 'OCL, FVG, OB, QML; memilih satu model dan entry di POI.', d: 'Backtest 20 trade dengan satu model saja.', p: 'Jurnal 20 trade + RR rata-rata.' },
  { w: 'Minggu 5', lv: 'Menengah', t: 'Manajemen posisi', f: 'Partial, BE, trailing, time stop, korelasi.', d: 'Ulangi 20 trade dengan aturan partial 50% di 1R.', p: 'Perbandingan hasil dengan/tanpa partial.' },
  { w: 'Minggu 6', lv: 'Mahir', t: 'Risiko & psikologi', f: 'Position sizing, batas harian, tilt, revenge trading.', d: 'Tetapkan aturan keras dan jalankan 1 minggu di demo.', p: 'Tidak ada pelanggaran aturan selama 5 hari.' },
  { w: 'Minggu 7', lv: 'Mahir', t: 'Backtest 100 trade', f: 'Win rate, expectancy, profit factor, max drawdown.', d: 'Kumpulkan 100 trade dengan satu model dan satu sesi.', p: 'Statistik lengkap + kurva ekuitas.' },
  { w: 'Minggu 8', lv: 'Mahir', t: 'Rencana & evaluasi', f: 'Trading plan tertulis, review mingguan, perbaikan proses.', d: 'Tulis rencana final dan review 10 trade terakhir.', p: 'Rencana siap dijalankan + daftar 3 perbaikan.' }
];

/* ---------- helper ---------- */
function alCard(title, body) { return '<div class="card"><h3>' + title + '</h3>' + body + '</div>'; }
function alList(items) { return '<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
function alSteps(items) { return '<div class="rb-flow" style="margin-top:10px">' + items.map(function (x) { return '<div class="rb-step"><b>' + x[0] + '</b>' + x[1] + '</div>'; }).join('') + '</div>'; }

/* ---------- modul baru ---------- */
function alDasarHtml() {
  return alCard(' Dasar pasar yang wajib dipahami',
    '<div class="rb-note">Sebelum belajar entry, pahami dulu apa yang sebenarnya kamu beli dan jual. Sebagian besar kerugian pemula berasal dari salah ukuran posisi, bukan salah arah.</div>'
    + alSteps([
      ['Pair & quote', 'EURUSD berarti nilai EUR diukur dalam USD. XAUUSD adalah emas terhadap USD. Base = yang diperdagangkan, quote = mata uang pembanding.'],
      ['Long / short', 'Long untung saat harga naik; short untung saat harga turun. Di forex kamu selalu membeli satu mata uang dan menjual yang lain.'],
      ['Pip & point', 'Pip adalah satuan gerak. EURUSD 0,0001; USDJPY 0,01; XAUUSD umumnya 0,1. Point bisa 1/10 pip tergantung broker.'],
      ['Lot & nilai pip', '1 lot standar EURUSD = 100.000 unit → ±$10 per pip. Emas 1 lot = 100 oz → ±$10 per 0,1 gerak.'],
      ['Leverage & margin', 'Leverage memperbesar daya beli, margin adalah jaminan. Leverage tinggi tidak menambah edge, hanya mempercepat kerugian bila lot salah.']
    ])
    + '<div class="rb-scroll" style="margin-top:12px"><table class="rb-table"><thead><tr><th>Istilah</th><th>Arti singkat</th><th>Pengaruh ke trade</th></tr></thead><tbody>'
    + '<tr><td><b>Spread</b></td><td>Selisih bid–ask</td><td>Biaya langsung; RR mengecil.</td></tr>'
    + '<tr><td><b>Komisi</b></td><td>Biaya broker per lot</td><td>Hitung ke biaya per trade.</td></tr>'
    + '<tr><td><b>Swap</b></td><td>Bunga inap</td><td>Relevan untuk posisi berhari-hari.</td></tr>'
    + '<tr><td><b>Slippage</b></td><td>Selisih harga eksekusi</td><td>Membesar saat berita.</td></tr>'
    + '<tr><td><b>Margin call</b></td><td>Ekuitas tidak cukup</td><td>Posisi ditutup paksa; hindari dengan stop.</td></tr>'
    + '<tr><td><b>Order</b></td><td>Market, limit, stop</td><td>Menentukan cara masuk dan kualitas harga.</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-callout"><b>Contoh hitung cepat:</b> saldo $1.000, risiko 1% = $10. Stop 20 pip EURUSD. Lot = 10 ÷ (20 × 10) = 0,05 lot. Bukan 0,5 lot.</div>'
    + '<div class="rb-callout warn"><b>Aturan pemula:</b> demo minimal 30 hari, maksimal 1% risiko per trade, dan satu model entry saja sampai konsisten.</div>'
    + '<button class="btn alt full" type="button" onclick="alSet(\'kalkulator\')">🧮 Buka kalkulator risiko</button>');
}

function alRoadmapHtml() {
  return alCard(' Roadmap 8 minggu: pemula → mahir',
    '<div class="rb-note">Ikuti berurutan. Jangan lompat ke strategi mahir sebelum 20 trade satu model tercatat di jurnal. Setiap minggu punya bukti belajar yang bisa diperiksa.</div>'
    + '<div class="rb-accordion">' + ALCH_ROADMAP.map(function (r, i) {
      return '<details' + (i === 0 ? ' open' : '') + '><summary>' + r.w + ' · ' + r.t + ' <span class="rb-pill" style="margin-left:6px">' + r.lv + '</span></summary>'
        + '<div class="rb-acc-body"><div class="small"><b>Fokus:</b> ' + r.f + '</div>'
        + '<div class="small" style="margin-top:6px"><b>Latihan:</b> ' + r.d + '</div>'
        + '<div class="small" style="margin-top:6px"><b>Bukti lulus:</b> ' + r.p + '</div></div></details>';
    }).join('') + '</div>'
    + '<div class="rb-callout ok"><b>Aturan naik level:</b> 50 trade demo dengan satu model, expectancy positif, dan max drawdown di bawah 10%. Bila belum, ulangi minggu yang sama.</div>');
}

function alTopdownHtml() {
  return alCard(' Analisis top-down (kerangka kerja harian)',
    '<div class="rb-note">Alchemist selalu dari besar ke kecil. Arah dari HTF, level dari H4/H1, pemicu dari M15/M5. Jangan pernah entry hanya karena TF kecil terlihat bagus.</div>'
    + alSteps([
      ['1. Konteks MN/W', 'Tren besar atau range? Di mana harga terhadap range tahunan? Ini menentukan apakah layak mencari buy atau sell.'],
      ['2. Storyline D1', 'Cari rejection di level HTF, lalu breakout internal/external. Tulis satu kalimat: "D1 bullish karena …".'],
      ['3. Level H4/H1', 'Tandai OCL, SBR/RBS, roadblock, dan zona premium/discount. Pilih 2–3 level yang paling fresh.'],
      ['4. POI H1', 'Pilih satu POI: FVG, OB, QML, atau level OCL. Tandai batas atas–bawahnya, bukan satu garis.'],
      ['5. Pemicu M15/M5', 'Tunggu sweep likuiditas + MSS/CHoCH + displacement. Tanpa ini, POI hanya area, bukan entry.'],
      ['6. Eksekusi', 'Entry di POI, stop di luar struktur, target likuiditas berikutnya. Catat RR sebelum menekan tombol.']
    ])
    + '<div class="rb-callout"><b>Premium & discount:</b> ambil range swing terakhir. Di atas 50% = premium (mahal untuk buy), di bawah 50% = discount (murah untuk buy). Trend naik: beli di discount. Trend turun: jual di premium.</div>'
    + '<div class="rb-scroll" style="margin-top:12px"><table class="rb-table"><thead><tr><th>Yang terlihat</th><th>Keputusan</th></tr></thead><tbody>'
    + '<tr><td>D1 bullish, harga di discount, POI fresh</td><td>Cari buy; tunggu MSS bullish.</td></tr>'
    + '<tr><td>D1 bullish, harga di premium</td><td>Jangan buy; tunggu pullback ke discount.</td></tr>'
    + '<tr><td>D1 range, harga di tepi atas</td><td>Cari sell menuju sisi bawah, atau tunggu breakout valid.</td></tr>'
    + '<tr><td>Roadblock tebal sebelum target</td><td>Kecilkan target atau lewati setup.</td></tr>'
    + '<tr><td>Tidak ada POI fresh</td><td>Tidak ada trade. Ini keputusan yang benar.</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-card-head" style="margin-top:12px"><h3 style="font-size:.94rem">Template analisis</h3><button class="x" type="button" onclick="alCopyText(alTopdownTemplate(),this)">📋 Salin</button></div>'
    + '<textarea class="rb-plan" id="alTdText" style="min-height:190px">' + rb26Safe(alTopdownTemplate()) + '</textarea>'
    + '<div class="rb-note">Salin ke jurnal sebelum entry. Bila ada kolom yang tidak bisa diisi, berarti setup belum siap.</div>');
}
function alTopdownTemplate() {
  return 'ANALISIS TOP-DOWN\n'
    + 'Tanggal / sesi   : \nPair             : \nKonteks MN/W     : \nStoryline D1     : \nRange & premium  : \nPOI H1           : \nLikuiditas target: \nPemicu M15       : \nEntry            : \nStop loss        : \nTarget           : \nRR               : \nInvalidasi       : \nAlasan entry     : ';
}

function alPosisiHtml() {
  return alCard(' Manajemen posisi setelah entry',
    '<div class="rb-note">Entry yang benar bisa menjadi rugi bila posisi dikelola buruk. Aturan di bawah harus ditulis sebelum entry, bukan diputuskan saat harga bergerak.</div>'
    + alSteps([
      ['Partial 50% di 1R', 'Ambil separuh posisi saat untung 1× risiko. Sisa posisi dibiarkan mengejar target utama.'],
      ['BE setelah 1R', 'Pindahkan stop ke entry hanya setelah harga benar-benar meninggalkan zona. Terlalu cepat = sering kena noise.'],
      ['Trailing dengan struktur', 'Geser stop ke swing terakhir atau di belakang FVG, bukan tiap candle.'],
      ['Time stop', 'Bila 60–90 menit setup tidak bergerak dan sesi mulai sepi, tutup atau kurangi posisi.'],
      ['Tidak menambah saat rugi', 'Scaling in hanya boleh saat posisi sudah untung dan struktur baru terbentuk.'],
      ['Korelasi', 'EURUSD buy + GBPUSD buy + XAUUSD buy = satu taruhan USD. Hitung total risiko gabungan.']
    ])
    + '<div class="rb-scroll" style="margin-top:12px"><table class="rb-table"><thead><tr><th>Situasi</th><th>Tindakan</th></tr></thead><tbody>'
    + '<tr><td>Harga +1R</td><td>Tutup 50%, stop sisa ke BE.</td></tr>'
    + '<tr><td>Harga +2R, ada FVG baru</td><td>Trailing stop di bawah FVG.</td></tr>'
    + '<tr><td>Harga kembali ke entry setelah partial</td><td>Stop BE kena; trade selesai, tidak revenge.</td></tr>'
    + '<tr><td>Setup diam 90 menit</td><td>Time stop; modal kembali.</td></tr>'
    + '<tr><td>Dua posisi searah USD</td><td>Kurangi lot atau pilih satu.</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-callout warn"><b>Jangan:</b> memindahkan stop menjauh, menambah lot untuk "menyelamatkan" posisi, atau menutup profit terlalu cepat karena takut.</div>');
}

function alPsikoHtml() {
  return alCard(' Psikologi & disiplin eksekusi',
    '<div class="rb-note">Strategi yang sama bisa menghasilkan hasil berbeda tergantung siapa yang menjalankannya. Kelola diri seperti mengelola risiko.</div>'
    + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Masalah</th><th>Tanda</th><th>Penawar</th></tr></thead><tbody>'
    + '<tr><td><b>FOMO</b></td><td>Entry setelah harga jauh bergerak</td><td>Aturan: hanya entry di POI; bila terlewat, tunggu setup berikutnya.</td></tr>'
    + '<tr><td><b>Revenge trading</b></td><td>Langsung entry setelah rugi</td><td>Wajib jeda 30 menit; maksimal 2 rugi per hari.</td></tr>'
    + '<tr><td><b>Overconfidence</b></td><td>Lot naik setelah 3 kali menang</td><td>Lot tetap dari rumus risiko, bukan dari emosi.</td></tr>'
    + '<tr><td><b>Loss aversion</b></td><td>Stop dipindah agar tidak kena</td><td>Stop ditetapkan sebelum entry dan tidak diubah.</td></tr>'
    + '<tr><td><b>Analysis paralysis</b></td><td>Terlalu banyak indikator, tidak pernah entry</td><td>Satu model, tiga level, satu keputusan.</td></tr>'
    + '<tr><td><b>Bosan</b></td><td>Entry di luar sesi karena ingin aktif</td><td>Batasi 2–3 trade per hari; lebih baik tidak trade.</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-callout"><b>Rutinitas 10 menit:</b> 3 menit cek kalender & berita, 4 menit tandai level, 2 menit tulis rencana, 1 menit atur alarm sesi. Setelah sesi: 5 menit review dan screenshot.</div>'
    + '<div class="rb-callout warn"><b>Aturan keras:</b> stop harian −3%, maksimal 2 rugi beruntun, tidak trade saat emosi, dan tidak mengejar kerugian di hari yang sama.</div>');
}

function alBacktestHtml() {
  return alCard(' Backtest & ukur sistemmu',
    '<div class="rb-note">Backtest bukan mencari masa lalu yang sempurna, tetapi mengumpulkan bukti apakah aturanmu punya edge. Lakukan manual dulu agar mata terlatih.</div>'
    + alSteps([
      ['Pilih 1 model', 'Contoh: CRT bullish + FVG, hanya sesi London. Jangan campur 5 model.'],
      ['Tentukan sampel', '100 trade atau 3 bulan chart. Ambil pair yang sama setiap kali.'],
      ['Ikuti aturan ketat', 'Entry hanya bila checklist terpenuhi. Catat trade yang dilewati juga.'],
      ['Catat 8 kolom', 'Tanggal, pair, sesi, arah, entry, SL, TP, hasil R, dan kesalahan.'],
      ['Hitung statistik', 'Win rate, rata-rata R, expectancy, profit factor, max drawdown, losing streak.'],
      ['Perbaiki satu variabel', 'Ubah satu hal per 50 trade, lalu bandingkan. Jangan mengubah semuanya sekaligus.']
    ])
    + '<div class="rb-scroll" style="margin-top:12px"><table class="rb-table"><thead><tr><th>Metrik</th><th>Rumus</th><th>Target awal</th></tr></thead><tbody>'
    + '<tr><td>Win rate</td><td>Menang ÷ total</td><td>40–55% (dengan RR 1:2)</td></tr>'
    + '<tr><td>Rata-rata R</td><td>Total R ÷ total trade</td><td>&gt; 0,2R</td></tr>'
    + '<tr><td>Expectancy</td><td>(WR × avg win) − (LR × avg loss)</td><td>Positif</td></tr>'
    + '<tr><td>Profit factor</td><td>Total untung ÷ total rugi</td><td>&gt; 1,3</td></tr>'
    + '<tr><td>Max drawdown</td><td>Penurunan puncak ekuitas</td><td>&lt; 10%</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-callout ok"><b>Tantangan 30 trade:</b> satu model, satu sesi, risiko tetap. Setelah 30 trade, baru lihat statistik. Bila expectancy negatif, periksa konsistensi aturan sebelum menyalahkan strategi.</div>'
    + '<div class="rb-note">Catat alasan entry dan kesalahan di catatan pribadimu, bukan hanya hasil. Kalkulator ukuran posisi ada di sub-tab <b>🧮 Kalkulator</b> pada tab ini.</div>'
    + '<button class="btn alt full" type="button" onclick="alSet(\'rencana\')">▶️ Lanjut ke rencana trading</button>');
}

const ALC_PAIRS = {
  XAUUSD: { pip: 0.1, pv: 10, label: 'XAUUSD (emas, 1 lot = 100 oz)' },
  EURUSD: { pip: 0.0001, pv: 10, label: 'EURUSD (1 lot = 100.000)' },
  GBPUSD: { pip: 0.0001, pv: 10, label: 'GBPUSD (1 lot = 100.000)' },
  USDJPY: { pip: 0.01, pv: 6.7, label: 'USDJPY (perkiraan)' },
  BTCUSD: { pip: 1, pv: 1, label: 'BTCUSD (1 lot = 1 BTC)' },
  US30: { pip: 1, pv: 1, label: 'US30 (perkiraan)' }
};
function alCalcHtml() {
  const opts = Object.keys(ALC_PAIRS).map(function (k) { return '<option value="' + k + '">' + ALC_PAIRS[k].label + '</option>'; }).join('');
  return alCard(' Kalkulator risiko & ukuran lot',
    '<div class="rb-note">Hitung lot dari risiko yang kamu terima, bukan dari target profit. Nilai pip adalah perkiraan; cocokkan dengan spesifikasi broker sebelum eksekusi.</div>'
    + '<div class="row" style="margin-top:10px"><div><label style="margin-top:0">Saldo (USD)</label><input id="alcBal" inputmode="decimal" value="1000" oninput="alCalc()"></div>'
    + '<div><label style="margin-top:0">Risiko per trade (%)</label><input id="alcRisk" inputmode="decimal" value="1" oninput="alCalc()"></div></div>'
    + '<div style="margin-top:8px"><label style="margin-top:0">Instrumen</label><select id="alcPair" onchange="alCalc()">' + opts + '</select></div>'
    + '<div class="row" style="margin-top:8px"><div><label style="margin-top:0">Harga entry</label><input id="alcEntry" inputmode="decimal" value="2400" oninput="alCalc()"></div>'
    + '<div><label style="margin-top:0">Stop loss</label><input id="alcSL" inputmode="decimal" value="2395" oninput="alCalc()"></div></div>'
    + '<div style="margin-top:8px"><label style="margin-top:0">Target (opsional)</label><input id="alcTP" inputmode="decimal" value="2410" oninput="alCalc()"></div>'
    + '<div id="alcOut" class="rb-calc-out"></div><div id="alcWarn" class="rb-callout warn" style="display:none"></div>'
    + '<div class="rb-note" style="margin-top:10px">Rumus: <b>lot = (saldo × risiko%) ÷ (jarak SL dalam pip × nilai pip per lot)</b>. Bulatkan ke bawah sesuai langkah lot broker.</div>');
}
function alCalcNum(id) { const el = document.getElementById(id); const v = el ? parseFloat(String(el.value).replace(',', '.')) : NaN; return isFinite(v) ? v : NaN; }
function alCalc() {
  const out = document.getElementById('alcOut'), warn = document.getElementById('alcWarn');
  if (!out) return;
  const bal = alCalcNum('alcBal'), rp = alCalcNum('alcRisk');
  const entry = alCalcNum('alcEntry'), sl = alCalcNum('alcSL'), tp = alCalcNum('alcTP');
  const sel = document.getElementById('alcPair');
  const p = ALC_PAIRS[(sel && sel.value) || 'XAUUSD'] || ALC_PAIRS.XAUUSD;
  if (!(bal > 0) || !(rp > 0) || !isFinite(entry) || !isFinite(sl)) {
    out.innerHTML = '<div style="grid-column:1/-1"><span>Status</span><b style="font-size:.85rem">Isi saldo, risiko, entry, dan stop loss.</b></div>';
    if (warn) warn.style.display = 'none';
    return;
  }
  const dist = Math.abs(entry - sl);
  if (!(dist > 0)) {
    out.innerHTML = '<div style="grid-column:1/-1"><span>Status</span><b style="font-size:.85rem">Entry dan stop loss tidak boleh sama.</b></div>';
    if (warn) warn.style.display = 'none';
    return;
  }
  const riskUsd = bal * rp / 100;
  const pips = dist / p.pip;
  const raw = riskUsd / (pips * p.pv);
  const lot = Math.floor(raw * 100 + 1e-9) / 100;
  const used = lot < 0.01 ? 0.01 : lot;
  const realRisk = used * pips * p.pv;
  const rr = isFinite(tp) ? Math.abs(tp - entry) / dist : 0;
  const profit = rr > 0 ? realRisk * rr : 0;
  out.innerHTML =
    '<div><span>Risiko</span><b>$' + riskUsd.toFixed(2) + '</b></div>'
    + '<div><span>Ukuran lot</span><b>' + (lot > 0 ? lot.toFixed(2) : '0,01 (min)') + '</b></div>'
    + '<div><span>Jarak SL</span><b>' + pips.toFixed(1) + ' pip</b></div>'
    + '<div><span>Rasio RR</span><b>' + (rr > 0 ? '1 : ' + rr.toFixed(2) : '—') + '</b></div>'
    + '<div><span>Risiko aktual</span><b>$' + realRisk.toFixed(2) + '</b></div>'
    + '<div><span>Potensi profit</span><b>' + (rr > 0 ? '$' + profit.toFixed(2) : '—') + '</b></div>';
  if (warn) {
    if (lot < 0.01) {
      warn.style.display = '';
      warn.innerHTML = '<b>Lot minimum 0,01.</b> Risiko aktual $' + realRisk.toFixed(2) + ' lebih besar dari target $' + riskUsd.toFixed(2) + '. Perkecil stop atau tambah saldo, jangan paksa lot minimum.';
    } else if (realRisk > riskUsd * 1.05) {
      warn.style.display = '';
      warn.innerHTML = '<b>Risiko melebihi target.</b> Turunkan lot atau perlebar jarak stop dengan hitungan ulang.';
    } else {
      warn.style.display = 'none';
    }
  }
}

function alPlanDefault() {
  return 'RENCANA TRADING — [nama]\n'
    + '================================\n'
    + '1. Instrumen  : XAUUSD / EURUSD (pilih maksimal 2)\n'
    + '2. Sesi       : London 14.00–17.00 WIB / New York 19.00–22.00 WIB\n'
    + '3. Model      : CRT + FVG (satu model utama)\n'
    + '4. Risiko     : maksimal 1% ekuitas per trade\n'
    + '5. Batas harian: maksimal 2 trade, stop setelah -3% atau 2 rugi\n'
    + '6. Checklist  : storyline, level fresh, sweep, MSS, POI, RR >= 1:2\n'
    + '7. Manajemen  : partial 50% di 1R, sisa trailing struktur\n'
    + '8. Larangan   : tidak entry saat berita besar, tidak revenge, tidak geser stop\n'
    + '9. Review     : screenshot sebelum entry, isi jurnal, review tiap Jumat\n\n'
    + 'CATATAN MINGGU INI:\n- \n- \n';
}
function alPlanHtml() {
  let txt = '';
  try { txt = localStorage.getItem('rb_alch_plan') || ''; } catch (e) { }
  if (!txt) txt = alPlanDefault();
  return alCard(' Rencana trading & rutinitas',
    '<div class="rb-note">Rencana yang tidak ditulis hanyalah niat. Isi template ini, simpan, lalu jalankan minimal 20 trade sebelum mengubah aturan.</div>'
    + '<div class="rb-accordion"><details open><summary>Template rencana (bisa diedit)</summary><div class="rb-acc-body">'
    + '<textarea id="alPlanText" class="rb-plan" oninput="alPlanSave(this.value)">' + rb26Safe(txt) + '</textarea>'
    + '<div class="row" style="margin-top:8px"><button class="btn alt" type="button" onclick="alPlanCopy(this)">📋 Salin rencana</button><button class="btn alt" type="button" onclick="alPlanReset()">↺ Kembalikan template</button></div>'
    + '<div class="small mut" id="alPlanStat" style="margin-top:8px">Tersimpan otomatis di perangkat ini.</div>'
    + '</div></details></div>'
    + '<div class="rb-card-head" style="margin-top:10px"><h3 style="font-size:.94rem">Rutinitas harian</h3></div>'
    + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Waktu</th><th>Aktivitas</th></tr></thead><tbody>'
    + '<tr><td>Sebelum sesi</td><td>Cek kalender berita, tandai level D1/H4, tulis bias dan invalidasi.</td></tr>'
    + '<tr><td>30 menit pertama</td><td>Amati sapuan likuiditas; jangan langsung entry.</td></tr>'
    + '<tr><td>Sesi aktif</td><td>Entry hanya bila checklist terpenuhi; maksimal 2 trade.</td></tr>'
    + '<tr><td>Setelah sesi</td><td>Catat jurnal, screenshot, nilai kepatuhan aturan (bukan hanya profit).</td></tr>'
    + '<tr><td>Jumat</td><td>Review 10 trade, cari satu perbaikan proses untuk minggu depan.</td></tr>'
    + '</tbody></table></div>'
    + '<div class="rb-callout warn"><b>Berhenti bila:</b> dua rugi beruntun, emosi tidak stabil, atau sudah mencapai batas harian. Menutup chart adalah bagian dari strategi.</div>');
}
function alPlanSave(v) {
  try { localStorage.setItem('rb_alch_plan', String(v)); } catch (e) { }
  const s = document.getElementById('alPlanStat');
  if (s) s.textContent = 'Tersimpan otomatis · ' + new Date().toLocaleTimeString('id-ID');
}
function alPlanReset() {
  if (!confirm('Kembalikan template rencana? Tulisanmu akan diganti.')) return;
  try { localStorage.removeItem('rb_alch_plan'); } catch (e) { }
  pAlchemist();
}
function alPlanCopy(btn) {
  const el = document.getElementById('alPlanText');
  if (el) alCopyText(el.value, btn);
}
function alCopyText(t, btn) {
  const done = function () {
    if (btn) { const old = btn.textContent; btn.textContent = '✅ Tersalin'; setTimeout(function () { btn.textContent = old; }, 1600); }
    else if (typeof v21Toast === 'function') v21Toast('Tersalin');
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(t)).then(done, function () { alCopyFallback(t, done); });
    } else alCopyFallback(t, done);
  } catch (e) { alCopyFallback(t, done); }
}
function alCopyFallback(t, done) {
  try {
    const ta = document.createElement('textarea');
    ta.value = String(t); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    done();
  } catch (e) { if (typeof v21Toast === 'function') v21Toast('Gagal menyalin'); }
}

/* ---------- studi kasus tambahan ---------- */
function alBearSvg() {
  return '<svg class="rb-chart" viewBox="0 0 720 340" role="img" aria-label="Skema entry bearish: range harian, sapuan high, MSS bearish, FVG, stop loss dan target">'
    + '<defs><linearGradient id="alchBg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,123,138,.10)"/><stop offset="1" stop-color="rgba(255,123,138,0)"/></linearGradient></defs>'
    + '<rect x="0" y="0" width="720" height="340" fill="url(#alchBg2)"/>'
    + '<rect x="52" y="72" width="612" height="188" rx="8" fill="none" stroke="#8b9dff" stroke-opacity=".5" stroke-dasharray="6 5"/>'
    + '<text x="60" y="66" fill="#8b9dff" font-size="12" font-family="sans-serif">Range acuan — high</text>'
    + '<text x="60" y="278" fill="#8b9dff" font-size="12" font-family="sans-serif">Range acuan — low</text>'
    + '<g stroke="#4ade9d" fill="#4ade9d" stroke-width="1.2">'
    + '<line x1="96" y1="150" x2="96" y2="212"/><rect x="90" y="160" width="12" height="40" rx="2"/>'
    + '<line x1="120" y1="126" x2="120" y2="188"/><rect x="114" y="134" width="12" height="42" rx="2"/>'
    + '<line x1="144" y1="102" x2="144" y2="164"/><rect x="138" y="110" width="12" height="42" rx="2"/>'
    + '<line x1="168" y1="86" x2="168" y2="148"/><rect x="162" y="94" width="12" height="42" rx="2"/>'
    + '</g>'
    + '<line x1="192" y1="52" x2="192" y2="124" stroke="#4ade9d" stroke-width="1.4"/>'
    + '<rect x="186" y="60" width="12" height="38" rx="2" fill="#4ade9d"/>'
    + '<text x="172" y="44" fill="#4ade9d" font-size="11" font-family="sans-serif">sweep high</text>'
    + '<line x1="222" y1="70" x2="222" y2="166" stroke="#ff7b8a" stroke-width="1.4"/>'
    + '<rect x="216" y="78" width="12" height="78" rx="2" fill="#ff7b8a"/>'
    + '<text x="206" y="182" fill="#ff7b8a" font-size="11" font-family="sans-serif">MSS bearish</text>'
    + '<rect x="248" y="140" width="150" height="26" rx="4" fill="rgba(94,234,212,.16)" stroke="#5eead4" stroke-opacity=".7" stroke-dasharray="4 4"/>'
    + '<text x="254" y="157" fill="#5eead4" font-size="11" font-family="sans-serif">FVG / imbalance</text>'
    + '<g stroke="#4ade9d" fill="#4ade9d" stroke-width="1.1">'
    + '<line x1="286" y1="126" x2="286" y2="178"/><rect x="280" y="134" width="12" height="34" rx="2"/>'
    + '<line x1="310" y1="122" x2="310" y2="172"/><rect x="304" y="130" width="12" height="32" rx="2"/>'
    + '</g>'
    + '<line x1="322" y1="152" x2="640" y2="152" stroke="#8b9dff" stroke-width="1.2" stroke-dasharray="5 4"/>'
    + '<text x="576" y="146" fill="#8b9dff" font-size="11" font-family="sans-serif">entry short</text>'
    + '<line x1="322" y1="84" x2="640" y2="84" stroke="#ff7b8a" stroke-width="1.2" stroke-dasharray="5 4"/>'
    + '<text x="580" y="78" fill="#ff7b8a" font-size="11" font-family="sans-serif">stop loss</text>'
    + '<line x1="322" y1="258" x2="640" y2="258" stroke="#4ade9d" stroke-width="1.2" stroke-dasharray="5 4"/>'
    + '<text x="584" y="274" fill="#4ade9d" font-size="11" font-family="sans-serif">target</text>'
    + '<g stroke="#ff7b8a" fill="#ff7b8a" stroke-width="1.1">'
    + '<line x1="352" y1="168" x2="352" y2="224"/><rect x="346" y="176" width="12" height="38" rx="2"/>'
    + '<line x1="382" y1="188" x2="382" y2="240"/><rect x="376" y="196" width="12" height="36" rx="2"/>'
    + '<line x1="412" y1="176" x2="412" y2="232"/><rect x="406" y="184" width="12" height="40" rx="2"/>'
    + '<line x1="442" y1="200" x2="442" y2="250"/><rect x="436" y="208" width="12" height="34" rx="2"/>'
    + '<line x1="472" y1="216" x2="472" y2="262"/><rect x="466" y="224" width="12" height="30" rx="2"/>'
    + '</g>'
    + '<circle cx="322" cy="152" r="4" fill="#8b9dff"/>'
    + '<text x="52" y="328" fill="#95a3b7" font-size="11" font-family="sans-serif">Urutan: range → sapuan high → MSS bearish → entry di FVG → target low range.</text>'
    + '</svg>';
}
function alCasePick(n) { ALCH.caseN = n; pAlchemist(); }
function alCaseHtml() {
  const n = ALCH.caseN || 1;
  const pill = function (i, label) { return '<button type="button" class="x" style="' + (n === i ? 'border-color:var(--accent);color:var(--accent);background:var(--accent-soft)' : '') + '" onclick="alCasePick(' + i + ')">' + label + '</button>'; };
  const head = '<div class="card"><div class="rb-card-head"><h3>🔬 Studi kasus</h3><span class="rb-pill">Edukasi</span></div>'
    + '<div class="rb-note">Tiga skenario untuk melatih mata: satu berhasil, satu berhasil dari sisi jual, satu gagal. Perhatikan urutannya, bukan angka pastinya.</div>'
    + '<div class="rb-pill-row" style="gap:6px">' + pill(1, 'Bullish CRT') + pill(2, 'Bearish CRT') + pill(3, 'Gagal') + '</div></div>';
  if (n === 2) {
    return head + '<div class="card"><h3>Bearish: sapuan high lalu distribusi</h3>'
      + '<div class="rb-note">Skenario pada XAUUSD H1 dalam range D1. Storyline bearish setelah gagal bertahan di atas high.</div>'
      + alChartBox(alBearSvg(), 'Studi kasus bearish: range → sapuan high → MSS bearish → FVG → target')
      + alSteps([
        ['Konteks', 'D1 berada di premium range dan gagal membuat close di atas high sebelumnya.'],
        ['Sapuan', 'Harga menyapu high range, tetapi close kembali di dalam range.'],
        ['Konfirmasi', 'M15 membentuk MSS bearish dan meninggalkan FVG.'],
        ['Entry', 'Limit di FVG setelah retest; stop di atas high sapuan; target low range.']
      ])
      + '<div class="rb-callout ok"><b>Kekuatan setup:</b> sweep + MSS + FVG + target jelas, dengan stop relatif dekat.</div>'
      + '<div class="rb-callout warn"><b>Risiko:</b> berita AS dapat membalik arah; kurangi lot bila kalender padat.</div></div>';
  }
  if (n === 3) {
    return head + '<div class="card"><h3>Gagal: MSS tanpa displacement</h3>'
      + '<div class="rb-note">Contoh setup yang terlihat benar tetapi tidak layak dieksekusi. Belajar menghindari trade buruk sama pentingnya dengan menemukan trade baik.</div>'
      + alSteps([
        ['Tampilan awal', 'Harga menyapu low range, seolah siap reversal bullish.'],
        ['MSS lemah', 'Struktur berubah, tetapi candle kecil dan tanpa FVG yang jelas.'],
        ['Entry dipaksa', 'Entry di tengah range karena takut ketinggalan.'],
        ['Hasil', 'Harga kembali menyapu low, stop kena. Tidak ada kesalahan arah pasar; kesalahan ada di kualitas setup.']
      ])
      + '<div class="rb-scroll" style="margin-top:10px"><table class="rb-table"><thead><tr><th>Kesalahan</th><th>Seharusnya</th></tr></thead><tbody>'
      + '<tr><td>MSS tanpa displacement</td><td>Tunggu impuls dengan body besar dan FVG.</td></tr>'
      + '<tr><td>Entry di tengah range</td><td>Entry hanya di POI dengan invalidasi jelas.</td></tr>'
      + '<tr><td>Stop terlalu rapat</td><td>Stop di luar struktur, bukan di dalam noise.</td></tr>'
      + '<tr><td>Tidak cek berita</td><td>Lewati 30 menit sebelum/sesudah rilis besar.</td></tr>'
      + '</tbody></table></div>'
      + '<div class="rb-callout warn"><b>Pelajaran:</b> sweep bukan sinyal entry. Entry baru sah setelah struktur berubah dengan displacement dan ada POI.</div></div>';
  }
  return head + '<div class="card"><h3>Bullish: CRT + FVG</h3>'
    + '<div class="rb-note">Skenario edukasi pada XAUUSD H1. Perhatikan urutannya, bukan angka pastinya.</div>'
    + alStudyCaseSvg()
    + alSteps([
      ['Konteks', 'D1 membentuk range. Storyline belum jelas; tunggu manipulasi.'],
      ['Sapuan', 'Harga menyapu low range lalu close kembali di dalam range.'],
      ['Konfirmasi', 'M15 membentuk MSS bullish dan meninggalkan FVG.'],
      ['Entry', 'Limit di tepi FVG; stop di bawah low sapuan; target high range.']
    ])
    + '<div class="rb-callout ok"><b>Kenapa masuk akal:</b> likuiditas diambil, struktur berubah, entry dekat invalidasi sehingga RR besar.</div>'
    + '<div class="rb-callout warn"><b>Kenapa bisa gagal:</b> berita besar, FVG dilewati tanpa reaksi, atau storyline D1 ternyata bearish kuat.</div></div>';
}

/* ---------- kuis dengan ambang lulus proporsional ---------- */
function alQuizHtml() {
  const done = Object.keys(ALCH.quiz).length;
  const right = ALCH_QUIZ.filter(function (q, i) { return ALCH.quiz[i] === q.a; }).length;
  const pass = Math.ceil(ALCH_QUIZ.length * 0.75);
  return '<div class="card"><div class="rb-card-head"><h3>🧠 Kuis Alchemist</h3><span class="rb-pill">' + right + '/' + ALCH_QUIZ.length + ' benar</span></div>'
    + '<div class="rb-note">' + ALCH_QUIZ.length + ' pertanyaan dari pemula sampai mahir. Pembahasan muncul setelah memilih. Ambang lulus: ' + pass + '/' + ALCH_QUIZ.length + '.</div>'
    + '<div style="margin-top:10px">' + ALCH_QUIZ.map(function (q, i) {
      const pick = ALCH.quiz[i];
      const answered = pick != null;
      return '<div class="rb-quiz"><div style="font-weight:700;font-size:.86rem;line-height:1.5">' + (i + 1) + '. ' + rb26Safe(q.q) + (q.lv ? ' <span class="rb-pill" style="font-size:.64rem">' + rb26Safe(q.lv) + '</span>' : '') + '</div>'
        + q.o.map(function (o, k) {
          const cls = answered ? (k === q.a ? 'ok' : k === pick ? 'no' : '') : '';
          return '<button type="button" class="rb-opt ' + cls + '" ' + (answered ? 'disabled' : '') + ' onclick="alQuizPick(' + i + ',' + k + ')">' + String.fromCharCode(65 + k) + '. ' + rb26Safe(o) + '</button>';
        }).join('')
        + (answered ? '<div class="rb-callout ' + (pick === q.a ? 'ok' : 'warn') + '" style="margin:8px 0 0">' + (pick === q.a ? '✅ Benar. ' : '❌ Belum tepat. ') + rb26Safe(q.e) + '</div>' : '')
        + '</div>';
    }).join('') + '</div>'
    + '<button class="btn alt full" type="button" onclick="ALCH.quiz={};pAlchemist()">Ulangi kuis</button>'
    + (done === ALCH_QUIZ.length ? '<div class="rb-callout ' + (right >= pass ? 'ok' : 'warn') + '"><b>Skor akhir: ' + right + '/' + ALCH_QUIZ.length + '.</b> ' + (right >= pass ? 'Lanjut ke backtest 100 trade dan jalankan rencana.' : 'Baca ulang kelompok Pemula dan Analisa sebelum mengulang kuis.') + '</div>' : '')
    + '</div>';
}

/* ==========================================================================
   CONTOH CHART REAL-TIME PER ISTILAH
   Satu modal TradingView (dimuat saat diklik) + level entry/SL/TP dan alasan.
   ========================================================================== */
const ALCH_CHART_CASES = {
  sweep: {
    tf: 'M5', title: 'Sapuan likuiditas → MSS → FVG 50%',
    entry: 'Limit di 50% FVG (consequent encroachment) yang lahir dari displacement setelah MSS. Jangan entry di titik sweep.',
    sl: 'Di luar ekstrem sweep ditambah buffer ATR M5; minimal 30 pip dari entry pada XAUUSD.',
    tp: 'TP2 200 pip (target utama), TPmax ke sisi berlawanan range atau high/low 20 hari.',
    why: 'Sweep mengambil stop, MSS membuktikan struktur berubah, dan displacement meninggalkan FVG. Entry di retest FVG memberi invalidasi jelas dan RR besar.',
    invalid: 'Close melewati tepi FVG, MSS gagal, atau harga membuat ekstrem baru searah sweep.'
  },
  ob: {
    tf: 'M15', title: 'Order block retest',
    entry: 'Limit di 50% order block (candle berlawanan terakhir sebelum impuls) atau setelah reaksi pertama di tepinya.',
    sl: 'Di luar tepi OB + buffer ATR; jangan menaruh stop di dalam zona.',
    tp: 'Likuiditas berikutnya, high/low range, lalu TPmax di level HTF.',
    why: 'OB adalah jejak order institusi yang belum selesai. Retest pertama memberi lokasi entry dekat invalidasi.',
    invalid: 'OB ditembus close tanpa reaksi, atau struktur entry berubah.'
  },
  ote: {
    tf: 'M5', title: 'OTE 62–79% dari leg impuls',
    entry: 'Limit pada retracement 62–79% leg impuls terakhir, idealnya bertemu FVG atau OB.',
    sl: 'Di luar awal leg (swing pelindung) + buffer ATR.',
    tp: 'Fibonacci 0% leg, lalu ekstensi 1.272–1.618 atau likuiditas luar.',
    why: 'OTE memberi harga retracement dalam tren tanpa mengejar candle; stop relatif dekat sehingga RR membesar.',
    invalid: 'Harga menembus awal leg atau retracement melewati 100%.'
  },
  breaker: {
    tf: 'M15', title: 'Breaker block setelah struktur berubah',
    entry: 'Retest breaker (OB yang gagal) setelah BOS/MSS berlawanan arah.',
    sl: 'Di luar breaker dan swing yang membatalkan perubahan struktur.',
    tp: 'Likuiditas sisi berlawanan, lalu level HTF berikutnya.',
    why: 'Breaker adalah zona tempat posisi lama terjebak; retest-nya sering menjadi entry searah struktur baru.',
    invalid: 'Harga kembali ke sisi lama breaker dengan close kuat.'
  },
  premium: {
    tf: 'H1', title: 'Premium / discount dealing range',
    entry: 'Buy hanya di discount (bawah 50% range), sell hanya di premium (atas 50% range), searah storyline.',
    sl: 'Di luar swing range atau di luar POI + buffer ATR.',
    tp: '50% range, lalu sisi berlawanan range sebagai target utama.',
    why: 'Membeli di discount memberi stop lebih dekat dan ruang profit lebih besar dibanding mengejar di premium.',
    invalid: 'Range ditembus close dan struktur membentuk dealing range baru.'
  },
  judas: {
    tf: 'M15', title: 'Judas swing / sapuan range Asia',
    entry: 'Setelah London menyapu high/low Asia dan MSS M5, entry di FVG/OB dari impuls balik.',
    sl: 'Di luar ekstrem sapuan Asia + buffer ATR.',
    tp: 'Sisi berlawanan range Asia, lalu external liquidity.',
    why: 'Sapuan awal sesi menjebak breakout trader; entry setelah MSS menghindari sisi salah dari manipulasi.',
    invalid: 'Harga bertahan di luar range dan membuat struktur baru searah sapuan.'
  },
  silver: {
    tf: 'M5', title: 'Silver bullet 10–11 / 14–15 UTC',
    entry: 'Entry di FVG M5 pertama setelah sapuan kecil dan displacement pada jendela waktu Silver Bullet.',
    sl: 'Di luar swing kecil + buffer ATR M5.',
    tp: 'Likuiditas terdekat; TP2 minimal 200 pip, sisanya trailing struktur.',
    why: 'Jendela waktu ini sering menghasilkan satu impuls bersih; entry di FVG mengikuti alur institusional tanpa menebak.',
    invalid: 'FVG terisi penuh tanpa reaksi atau jendela waktu berakhir tanpa displacement.'
  },
  crt: {
    tf: 'M15', title: 'CRT: sapuan range candle acuan',
    entry: 'Tandai high/low candle D1/H4. Setelah satu sisi disapu dan MSS M15, entry di FVG/OB konfirmasi.',
    sl: 'Di luar ekstrem sapuan range acuan.',
    tp: 'Sisi berlawanan range acuan; partial di internal liquidity.',
    why: 'CRT memakai high/low sebagai kolam likuiditas. Entry setelah manipulasi menghindari breakout palsu.',
    invalid: 'Close di luar range ke arah sapuan dan bertahan di sana.'
  },
  bos: {
    tf: 'M15', title: 'BOS continuation + retest',
    entry: 'Setelah BOS searah tren, entry pada retest level BOS atau FVG yang ditinggalkan.',
    sl: 'Di bawah swing terakhir (buy) atau di atas swing terakhir (sell) + buffer.',
    tp: 'Swing berikutnya searah tren; TPmax di external liquidity.',
    why: 'BOS menunjukkan tren berlanjut; retest memberi entry dengan invalidasi yang lebih ketat daripada breakout pertama.',
    invalid: 'Failed break: close kembali melewati level BOS ke sisi semula.'
  },
  qm: {
    tf: 'H1', title: 'Quasimodo (QM) di level left shoulder',
    entry: 'Entry di level left shoulder (QML) setelah pola shoulder–head–return dan structure break.',
    sl: 'Di luar head/apex pola.',
    tp: 'Level HTF berikutnya atau external liquidity.',
    why: 'QM memberi reversal dengan stop di luar titik invalidasi pola; entry di QML lebih baik daripada mengejar head.',
    invalid: 'Harga membuat high/low baru melewati apex.'
  },
  third: {
    tf: 'H1', title: 'Third touch + konfluensi HTF',
    entry: 'Entry setelah candle reaksi di sentuhan ketiga level MSNR yang bertemu POI HTF.',
    sl: 'Di luar band level + buffer ATR, bukan di dalam band.',
    tp: 'External liquidity terdekat atau level HTF berikutnya.',
    why: 'Sentuhan ketiga yang masih fresh dan berkonfluensi memberi reaksi terukur; stop di luar band tidak mudah tersapu.',
    invalid: 'Close melewati tepi jauh level atau storyline HTF berubah.'
  },
  engulfing: {
    tf: 'M15', title: 'Engulfing zone di SBR/RBS',
    entry: 'Setelah candle engulfing close, entry di retest 50% candle tersebut atau tepi zona engulfing.',
    sl: 'Di luar level role-flip dan candle engulfing.',
    tp: 'Swing berikutnya searah engulfing.',
    why: 'Engulfing menunjukkan penolakan kuat di level; retest memberi entry dekat invalidasi.',
    invalid: 'Candle berikutnya menelan balik engulfing (dua kali gagal = buang).'
  },
  ocl: {
    tf: 'H1', title: 'OCL / MSNR level retest',
    entry: 'Entry saat harga menyentuh band OCL lalu close kembali menjauh searah storyline.',
    sl: 'Di luar tepi jauh band + buffer ATR.',
    tp: 'OCL berikutnya atau external liquidity.',
    why: 'OCL adalah pertemuan close–open yang menjadi memori order; reaksi pertama masih fresh dan layak ditradingkan.',
    invalid: 'Close melewati tepi jauh band selama dua candle.'
  },
  smt: {
    tf: 'M15', title: 'SMT divergence XAUUSD vs DXY/yield',
    entry: 'Setelah XAU membuat high/low baru tetapi DXY/yield tidak mengonfirmasi, tunggu MSS M5 lalu entry di FVG/OB.',
    sl: 'Di luar ekstrem divergensi + buffer ATR.',
    tp: 'Likuiditas berlawanan atau level HTF; TPmax di range ekstrem.',
    why: 'Divergensi menunjukkan gerakan tidak didukung pasar lain; entry setelah MSS menghindari menebak reversal mentah.',
    invalid: 'Korelasi kembali normal dan XAU membuat ekstrem baru yang dikonfirmasi DXY.'
  },
  ipda: {
    tf: 'D1', title: 'IPDA / draw on liquidity / Power of Three',
    entry: 'Tentukan DOL harian; tunggu accumulation–manipulation–distribution. Entry di FVG/OB setelah manipulation disapu.',
    sl: 'Di luar ekstrem manipulasi harian.',
    tp: 'DOL berikutnya (high/low harian atau likuiditas mingguan).',
    why: 'IPDA memberi kerangka waktu: harga sering menyapu satu sisi range lalu bergerak ke likuiditas seberang.',
    invalid: 'DOL sudah tercapai atau distribusi gagal dan range harian baru terbentuk.'
  },
  risk: {
    tf: 'M15', title: 'Penerapan risiko pada chart live',
    entry: 'Chart ini bukan pola entry. Entry tetap di POI model; yang dihitung di sini adalah ukuran lot dari jarak SL.',
    sl: 'SL logis di luar struktur, bukan angka yang dipaksakan agar lot terlihat besar.',
    tp: 'TP2 minimal 2R; TPmax mengikuti likuiditas, bukan harapan.',
    why: 'Risiko 0,5–1% per trade membuat satu kesalahan tidak menghapus banyak profit. Lot dihitung dari SL, bukan dari target.',
    invalid: 'Jika risiko aktual melebihi batas harian, setup dibatalkan walau arah terlihat bagus.'
  },
  execution: {
    tf: 'M5', title: 'Biaya eksekusi pada chart live',
    entry: 'Chart ini menunjukkan konteks harga. Entry tetap di POI; perhatikan spread, slippage, dan jenis order sebelum menekan tombol.',
    sl: 'Jarak SL dihitung dalam pip; 1 pip XAUUSD umumnya 0,1. Pastikan buffer ATR lebih besar dari spread.',
    tp: 'TP dihitung dari entry + pip; biaya spread/komisi mengurangi hasil bersih.',
    why: 'Istilah eksekusi tidak menciptakan sinyal, tetapi menentukan apakah edge tetap positif setelah biaya.',
    invalid: 'Jika spread melebar saat rilis atau slippage membuat entry jauh dari rencana, batalkan order.'
  },
  macro: {
    tf: 'D1', title: 'Konteks makro pada chart harian',
    entry: 'Chart ini bukan sinyal entry. Gunakan DXY, yield riil, dan kalender untuk menentukan boleh atau tidak mencari setup.',
    sl: 'SL tetap dari struktur; makro yang berlawanan memperkecil lot atau membatalkan trade.',
    tp: 'Target struktur, bukan target yang mengabaikan risiko rilis.',
    why: 'Emas bergerak melawan yield riil dan USD. Konteks makro yang salah membuat setup teknikal bagus sering gagal.',
    invalid: 'Rilis High impact ≤30 menit atau perubahan nada The Fed membatalkan rencana intraday.'
  }
};
const ALCH_TERM_CASE = {
  'BOS': 'bos', 'MSS': 'sweep', 'CHoCH': 'sweep', 'FVG': 'sweep', 'OB': 'ob', 'OTE': 'premium',
  'DOL': 'ipda', 'EQH': 'sweep', 'EQL': 'sweep', 'BSL': 'sweep', 'SSL': 'sweep',
  'PDH': 'sweep', 'PDL': 'sweep', 'PWH': 'sweep', 'PWL': 'sweep', 'SMT': 'smt', 'AMD': 'ipda',
  'CRT': 'crt', 'QM': 'qm', 'IDM': 'sweep', 'KZ': 'judas',
  'MSNR': 'ocl', 'Storyline': 'bos', 'HTF / LTF': 'sweep', 'POI': 'sweep', 'OCL': 'ocl', 'Band level': 'ocl', 'Touch': 'ocl', 'Miss': 'ocl', 'Fresh': 'ocl', 'Unfresh': 'ocl', 'SBR': 'bos', 'RBS': 'bos', 'Roadblock': 'premium', 'Rejection': 'engulfing', 'Breakout internal': 'bos', 'Breakout external': 'bos', 'Sweep': 'sweep', 'Internal liquidity': 'sweep', 'External liquidity': 'sweep', 'Engulfing zone': 'engulfing', 'Order block': 'ob', 'QM / QML': 'qm', 'Apex': 'qm', 'Third touch': 'third', 'Break & retest': 'bos', 'Confluence': 'sweep', 'Killzone': 'judas', 'A+ setup': 'sweep', 'Turtle soup': 'sweep', 'Power of Three': 'ipda', 'IPDA': 'ipda', 'Draw on liquidity': 'ipda', 'Dealing range': 'premium', 'Premium / discount': 'premium', 'PD array': 'sweep', 'Break of Structure': 'bos', 'Market Structure Shift': 'sweep', 'Change of Character': 'sweep', 'Displacement': 'sweep', 'Fair Value Gap': 'sweep', 'Consequent encroachment': 'sweep', 'Breaker block': 'breaker', 'Mitigation block': 'breaker', 'Liquidity void': 'sweep', 'Equal highs / lows': 'sweep', 'Optimal Trade Entry': 'ote', 'Silver bullet': 'silver', 'Judas swing': 'judas', 'SMT divergence': 'smt', 'Real yield': 'macro', 'DXY': 'macro', 'COT report': 'macro', 'News blackout': 'risk', 'TP ladder': 'risk', 'Backtest sample': 'risk', 'Session liquidity': 'judas', 'Multi-timeframe alignment': 'sweep',
  'Bid / Ask': 'execution', 'Pip': 'execution', 'Point': 'execution', 'Lot': 'execution', 'Leverage': 'execution', 'Margin': 'execution', 'Margin call': 'execution', 'Swap': 'execution', 'Market order': 'execution', 'Limit order': 'execution', 'Stop order': 'execution', 'Trailing stop': 'execution', 'Partial close': 'execution', 'Break even (BE)': 'execution', 'Time stop': 'risk', 'Position sizing': 'risk', 'Inducement': 'sweep', 'Asian range': 'judas', 'Profit factor': 'risk', 'Risk of ruin': 'risk', 'Win rate': 'risk', 'Over-trading': 'risk', 'FOMO': 'risk', 'Slippage': 'execution', 'Korelasi': 'macro'
};
function alTfKey(tf) {
  const s = String(tf || '').toUpperCase();
  if (s.indexOf('M15') >= 0) return 'M15';
  if (s.indexOf('M5') >= 0) return 'M5';
  if (s.indexOf('M1') >= 0) return 'M1';
  if (s.indexOf('H4') >= 0) return 'H4';
  if (s.indexOf('H1') >= 0) return 'H1';
  if (s.indexOf('D1') >= 0) return 'D1';
  return 'M15';
}
function alTermCase(t) {
  const name = String(t[0] || '');
  let key = ALCH_TERM_CASE[name];
  if (!key) {
    if (/risk per trade|position sizing|r multiple|profit factor|win rate|expectancy|drawdown|journal|backtest|over-?trading|fomo|revenge|confirmation|risk of ruin|time stop/i.test(name)) key = 'risk';
    else if (/pip|point|lot|leverage|margin|swap|order|spread|slippage|partial|break even/i.test(name)) key = 'execution';
    else if (/dxy|yield|cot|news blackout|korelasi|real yield|ipda|draw on liquidity|power of three/i.test(name)) key = 'macro';
    else if (/killzone|asia|judas|silver/i.test(name)) key = 'judas';
    else key = 'sweep';
  }
  const c = ALCH_CHART_CASES[key] || ALCH_CHART_CASES.sweep;
  let tfKey = alTfKey(t[4] || c.tf);
  /* TF penanda disesuaikan dengan jenis level: level harian butuh H1/D1,
     level mingguan butuh D1, dan POI intraday tetap M15/H1. */
  if (/PWH|PWL/i.test(name)) tfKey = 'D1';
  else if (/PDH|PDL/i.test(name)) tfKey = 'H1';
  else if (/IPDA|Draw on liquidity|Power of Three|AMD|CRT|Candle Range/i.test(name)) tfKey = 'D1';
  else if (/Premium|Dealing range|OTE/i.test(name)) tfKey = 'H4';
  else if (/COT report|Real yield|DXY|Korelasi/i.test(name)) tfKey = 'D1';
  else if (/HTF \/ LTF|Multi-timeframe/i.test(name)) tfKey = 'H4';
  else if (/SMT divergence|SMT/i.test(name)) tfKey = 'H1';
  else if (/A\+ setup|Confluence|Roadblock|PD array|Internal liquidity|External liquidity|POI/i.test(name)) tfKey = 'H1';
  return { key: key, tf: t[4] || c.tf, tfKey: tfKey, def: t[2] || '', use: t[3] || '', c: c };
}

/* ==========================================================================
   ISTILAH → CHART → ENTRY
   Setiap kelompok istilah punya skema anatomi yang digambar dari candle.
   Chart XAUUSD real-time tetap dibuka lewat alTermChart(i). Skema ini tidak
   mengubah arah mesin, SL struktur + ATR, atau TP2 minimal 2R.
   ========================================================================== */
function alEsc(s) { return rb26Safe(String(s == null ? '' : s)); }

const ALCH_SVG = (function () {
  const W = 720, H = 340;
  /* Label kolom kanan (entry/SL/TP/zona) dikumpulkan dulu, lalu dirapatkan
     dengan jarak minimum supaya tidak saling menimpa saat level berdekatan. */
  let labels = [];
  function y(v) { return Math.round((300 - v * 2.2) * 10) / 10; }
  function x(i) { return 46 + i * 18; }
  function fromCloses(closes, pad) {
    pad = pad || 1.2;
    return closes.map(function (c, i) {
      const o = i ? closes[i - 1] : c;
      return [o, c, Math.max(o, c) + pad, Math.min(o, c) - pad];
    });
  }
  function candles(rows) {
    return rows.map(function (r, i) {
      const o = r[0], c = r[1], h = r[2], l = r[3];
      const up = c >= o, col = up ? '#4ade9d' : '#ff7b8a';
      const yo = y(o), yc = y(c), yh = y(h), yl = y(l);
      const top = Math.min(yo, yc), bot = Math.max(yo, yc), xx = x(i);
      return '<line x1="' + xx + '" y1="' + yh + '" x2="' + xx + '" y2="' + yl + '" stroke="' + col + '" stroke-width="1.3"/>'
        + '<rect x="' + (xx - 5) + '" y="' + top + '" width="10" height="' + Math.max(2, bot - top) + '" rx="1.5" fill="' + col + '"/>';
    }).join('');
  }
  function zone(a, b, label, col) {
    const y1 = y(Math.max(a, b)), y2 = y(Math.min(a, b));
    col = col || '#5eead4';
    labels.push({ y: y1 - 5, mid: Math.round((y1 + y2) / 2), text: label, col: col, lead: true });
    return '<rect x="40" y="' + y1 + '" width="474" height="' + Math.max(3, y2 - y1) + '" rx="4" fill="' + col + '" fill-opacity=".10" stroke="' + col + '" stroke-opacity=".65" stroke-dasharray="4 4"/>';
  }
  function line(v, label, col, dash) {
    const yy = y(v);
    labels.push({ y: yy - 4, mid: yy, text: label, col: col, lead: true });
    return '<line x1="40" y1="' + yy + '" x2="682" y2="' + yy + '" stroke="' + col + '" stroke-width="1.2" stroke-dasharray="' + (dash || '5 4') + '"/>';
  }
  function flushLabels() {
    if (!labels.length) return '';
    const items = labels.slice().sort(function (a, b) { return a.y - b.y; });
    labels = [];
    const GAP = 15, TOP = 30, BOTTOM = 294;
    for (let i = 1; i < items.length; i++) {
      if (items[i].y - items[i - 1].y < GAP) items[i].y = items[i - 1].y + GAP;
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const max = i === items.length - 1 ? BOTTOM : items[i + 1].y - GAP;
      if (items[i].y > max) items[i].y = max;
    }
    if (items[0].y < TOP) {
      const d = TOP - items[0].y;
      items.forEach(function (it) { it.y += d; });
    }
    return items.map(function (it) {
      /* Latar label menutup garis level yang lewat di belakang teks. */
      const w = Math.min(170, Math.round(String(it.text).length * 6.1) + 8);
      const bg = '<rect x="514" y="' + (it.y - 11) + '" width="' + w + '" height="14" rx="3" fill="var(--bg)" fill-opacity=".94"/>';
      const lead = it.lead && Math.abs(it.y - it.mid) > 3
        ? '<line x1="514" y1="' + it.mid + '" x2="517" y2="' + it.y + '" stroke="' + it.col + '" stroke-opacity=".5" stroke-width="1"/>'
        : '';
      return bg + lead + '<text x="518" y="' + it.y + '" fill="' + it.col + '" font-size="11" font-family="sans-serif">' + alEsc(it.text) + '</text>';
    }).join('');
  }
  function tag(px, py, text, col, anchor) {
    return '<text x="' + px + '" y="' + py + '" fill="' + (col || 'var(--mut)') + '" font-size="11" font-family="sans-serif" text-anchor="' + (anchor || 'start') + '">' + alEsc(text) + '</text>';
  }
  function badge(px, py, n, col) {
    return '<circle cx="' + px + '" cy="' + py + '" r="9" fill="' + (col || '#8b9dff') + '"/>'
      + '<text x="' + px + '" y="' + (py + 3.5) + '" fill="#08101c" font-size="10" font-weight="700" text-anchor="middle" font-family="sans-serif">' + n + '</text>';
  }
  function frame(title, body, foot) {
    return '<svg class="rb-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + alEsc(title) + '">'
      + '<line x1="40" y1="300" x2="682" y2="300" stroke="var(--line2)" stroke-width="1"/>'
      + '<line x1="40" y1="34" x2="40" y2="300" stroke="var(--line2)" stroke-width="1"/>'
      + body
      + flushLabels()
      + '<text x="46" y="326" fill="var(--mut)" font-size="11" font-family="sans-serif">' + alEsc(foot || '') + '</text>'
      + '</svg>';
  }

  function sweep(title, foot) {
    const rows = [
      [96, 94, 97, 93], [94, 92, 95, 91], [92, 90, 93, 89], [90, 88, 91, 87],
      [88, 86, 89, 85], [86, 84, 87, 83], [84, 82, 85, 81], [82, 80, 83, 79],
      [80, 78, 81, 77], [78, 76, 79, 75.4], [76, 75.2, 76.2, 75.2],
      [75.2, 80, 81, 75.4], [80, 84, 85, 79.8], [84, 86, 87, 80],
      [86, 83, 87, 82], [83, 81, 84, 80.5], [81, 78, 82, 77.8],
      [78, 82, 84, 77.9], [82, 86, 88, 81], [86, 90, 92, 85],
      [90, 94, 96, 89], [94, 98, 100, 93]
    ];
    return frame(title || 'Anatomi sweep → CHoCH/MSS → FVG → entry', candles(rows)
      + zone(76, 80, 'FVG 76–80 · CE 78', '#5eead4')
      + line(78, 'entry LIMIT 78', '#8b9dff')
      + line(75, 'SL 75 · 30 pip', '#ff7b8a')
      + line(98, 'TP2 98 · 200 pip', '#4ade9d')
      + badge(62, 176, 1, '#ff7b8a') + tag(78, 180, 'sweep SSL 75,2', '#ff7b8a')
      + badge(62, 208, 2) + tag(78, 212, 'CHoCH/MSS', '#4ade9d')
      + badge(62, 240, 3) + tag(78, 244, 'displacement', '#4ade9d')
      + badge(330, 176, 4) + tag(346, 180, 'BOS', '#4ade9d')
      + badge(330, 208, 5) + tag(346, 212, 'retest FVG', '#5eead4')
      + badge(330, 240, 6) + tag(346, 244, 'LIMIT 50%', '#8b9dff'),
      foot || 'Urutan: POI HTF → sweep → CHoCH/MSS + displacement → FVG/OB → retrace 50% → LIMIT. Entry bukan di titik sweep.');
  }

  function ob() {
    const rows = [
      [96, 94, 97, 93], [94, 92, 95, 91], [92, 90, 93, 89], [90, 88, 91, 87],
      [88, 86, 89, 85], [86, 84, 87, 83], [84, 82, 85, 81], [82, 80, 83, 79],
      [80, 78, 81, 77.2], [78, 86, 88, 77.5], [86, 84, 87, 83], [84, 82, 85, 81],
      [82, 80, 83, 79.5], [80, 86, 88, 79.8], [86, 90, 92, 85], [90, 94, 96, 89]
    ];
    return frame('Anatomi order block (OB) retest', candles(rows)
      + zone(77.2, 81, 'OB 77–81 · entry 50%', '#5eead4')
      + line(79, 'entry LIMIT 79', '#8b9dff')
      + line(76, 'SL 76 · 30 pip', '#ff7b8a')
      + line(99, 'TP2 99 · 200 pip', '#4ade9d')
      + tag(70, 270, 'candle bearish terakhir', '#ff7b8a')
      + tag(126, 190, 'impulse meninggalkan OB', '#4ade9d')
      + tag(236, 286, 'retest 50% OB', '#5eead4')
      + tag(360, 258, 'SL di luar OB · TP likuiditas', '#8b9dff'),
      'OB = candle berlawanan terakhir sebelum impuls. Entry di 50% OB atau retest pertama; SL 30 pip harus di luar OB.');
  }

  function premium() {
    const rows = fromCloses([70, 74, 78, 82, 86, 90, 94, 98, 102, 106, 108, 104, 100, 96, 92, 88, 84, 80, 76, 72, 76, 82, 88, 94, 100, 106]);
    return frame('Premium / discount, dealing range & OTE', candles(rows)
      + line(110, 'range high 110', '#8b9dff')
      + line(70, 'range low 70', '#8b9dff')
      + line(90, 'EQ 50%', 'var(--mut)')
      + line(100, 'roadblock 100', 'var(--warn)')
      + zone(85, 92, 'OTE 62–79% · discount BUY', '#5eead4')
      + line(88, 'entry BUY 88', '#8b9dff')
      + line(85, 'SL 85 · 30 pip', '#ff7b8a')
      + line(108, 'TP2 108 · 200 pip', '#4ade9d')
      + tag(46, 48, 'premium > 50% → fokus jual', '#ff7b8a')
      + tag(66, 250, 'discount < 50% → beli', '#4ade9d'),
      'BELI hanya di discount (entry ≤50% range), JUAL hanya di premium (entry ≥50%). OTE 62–79% adalah zona entry, bukan sinyal reversal.');
  }

  function bos() {
    const rows = fromCloses([70, 72, 74, 76, 78, 80, 78, 76, 78, 82, 84, 86, 84, 82, 84, 88, 92, 96]);
    return frame('BOS, break & retest, third touch', candles(rows)
      + line(81, 'level BOS 81', '#8b9dff')
      + line(82, 'entry retest 82', '#8b9dff')
      + line(79, 'SL 79 · 30 pip', '#ff7b8a')
      + line(102, 'TP2 102 · 200 pip', '#4ade9d')
      + tag(96, 200, 'BOS searah tren', '#4ade9d')
      + tag(214, 246, 'retest = sentuhan ketiga', '#5eead4'),
      'BOS meneruskan tren; entry di retest level BOS/FVG, bukan di breakout pertama. Failed break = close kembali ke sisi lama.');
  }

  function qm() {
    const rows = fromCloses([92, 90, 88, 86, 84, 82, 80, 82, 86, 88, 84, 80, 78, 82, 86, 90, 86, 82, 80, 84, 88, 92, 96, 100]);
    return frame('Quasimodo (QM) bullish & QML', candles(rows)
      + line(88, 'neckline / return 88', '#8b9dff')
      + line(80, 'QML entry 80', '#5eead4')
      + line(77, 'SL 77 · 30 pip', '#ff7b8a')
      + line(100, 'TP2 100 · 200 pip', '#4ade9d')
      + tag(62, 240, 'left shoulder 80', '#8b9dff')
      + tag(150, 286, 'head 78', '#ff7b8a')
      + tag(300, 250, 'QML retest', '#5eead4'),
      'QM: left shoulder → head → return → structure break. Entry di level left shoulder (QML), SL di luar head, TP likuiditas berikutnya.');
  }

  function crt() {
    const rows = fromCloses([84, 86, 88, 90, 92, 90, 88, 86, 84, 82, 80, 78, 76.5, 75.2, 80, 84, 82, 80, 84, 88, 92, 96, 100, 104]);
    return frame('CRT / Judas: sapuan range acuan', candles(rows)
      + zone(76, 104, 'range acuan (D1/H4/Asia)', '#8b9dff')
      + line(80, 'entry FVG 80', '#8b9dff')
      + line(77, 'SL 77 · 30 pip', '#ff7b8a')
      + line(100, 'TP2 100 · 200 pip', '#4ade9d')
      + tag(120, 288, 'sweep low 75,2', '#ff7b8a')
      + tag(214, 252, 'MSS + FVG', '#4ade9d')
      + tag(340, 236, 'target sisi berlawanan range', '#4ade9d'),
      'CRT/Judas: high/low candle acuan adalah kolam likuiditas. Tunggu satu sisi disapu, MSS M15/M5, lalu entry di FVG/OB — bukan di titik sapuan.');
  }

  function ocl() {
    const rows = fromCloses([80, 82, 84, 86, 88, 90, 92, 94, 96, 98, 96, 94, 92, 90, 88, 86, 88, 90, 92, 94, 96, 98, 100, 104, 108, 110]);
    return frame('OCL / band close–open MSNR', candles(rows)
      + zone(88, 90, 'band OCL 88–90', '#5eead4')
      + line(89, 'entry retest 89', '#8b9dff')
      + line(86, 'SL 86 · 30 pip', '#ff7b8a')
      + line(109, 'TP2 109 · 200 pip', '#4ade9d')
      + tag(60, 292, 'touch', '#5eead4')
      + tag(180, 236, 'miss: balik sebelum level', 'var(--mut)')
      + tag(300, 210, 'fresh retest', '#4ade9d'),
      'OCL = pertemuan close dan open candle berikutnya. Sentuhan sah di tepi band; break baru sah bila close melewati tepi jauh.');
  }

  function smt() {
    const body = '<rect x="40" y="42" width="642" height="104" rx="6" fill="#4ade9d" fill-opacity=".05" stroke="var(--line2)"/>'
      + '<polyline points="60,128 120,108 180,132 240,112 300,84 360,98 420,62" fill="none" stroke="#4ade9d" stroke-width="2"/>'
      + tag(430, 66, 'XAUUSD: higher high', '#4ade9d')
      + '<rect x="40" y="170" width="642" height="104" rx="6" fill="#ff7b8a" fill-opacity=".05" stroke="var(--line2)"/>'
      + '<polyline points="60,196 120,214 180,190 240,208 300,230 360,214 420,238" fill="none" stroke="#ff7b8a" stroke-width="2"/>'
      + tag(430, 242, 'DXY: lower high', '#ff7b8a')
      + tag(60, 286, 'SMT divergence → tunggu MSS M5 → entry FVG; SL 30 pip; TP2 200 pip.', 'var(--mut)');
    return frame('SMT divergence: emas vs DXY / yield', body, 'Divergensi hanya petunjuk; entry tetap menunggu MSS/CHoCH + FVG/OB. Jangan entry hanya karena dua chart berbeda.');
  }

  function risk() {
    const sy = function (v) { return Math.round((280 - (v - 3490) * 6.3) * 10) / 10; };
    const body = '<line x1="60" y1="' + sy(3520) + '" x2="500" y2="' + sy(3520) + '" stroke="#4ade9d" stroke-width="1.4" stroke-dasharray="5 4"/>'
      + '<text x="508" y="' + (sy(3520) + 4) + '" fill="#4ade9d" font-size="12" font-family="sans-serif">TP2 3520 · +200 pip</text>'
      + '<line x1="60" y1="' + sy(3500) + '" x2="500" y2="' + sy(3500) + '" stroke="#8b9dff" stroke-width="1.4"/>'
      + '<text x="508" y="' + (sy(3500) + 4) + '" fill="#8b9dff" font-size="12" font-family="sans-serif">entry LIMIT 3500</text>'
      + '<line x1="60" y1="' + sy(3497) + '" x2="500" y2="' + sy(3497) + '" stroke="#ff7b8a" stroke-width="1.4" stroke-dasharray="5 4"/>'
      + '<text x="508" y="' + (sy(3497) + 4) + '" fill="#ff7b8a" font-size="12" font-family="sans-serif">SL 3497 · 30 pip</text>'
      + '<rect x="60" y="128" width="280" height="64" rx="8" fill="var(--bg)" stroke="var(--line2)"/>'
      + '<text x="72" y="152" fill="var(--tx)" font-size="12" font-weight="700" font-family="sans-serif">R:R = 200 / 30 = 1:6,7</text>'
      + '<text x="72" y="172" fill="var(--mut)" font-size="11" font-family="sans-serif">lot = risiko $ ÷ (30 pip × nilai pip per lot)</text>'
      + '<rect x="360" y="128" width="322" height="64" rx="8" fill="var(--bg)" stroke="var(--line2)"/>'
      + '<text x="372" y="152" fill="var(--tx)" font-size="12" font-weight="700" font-family="sans-serif">Risiko 0,5–1% ekuitas</text>'
      + '<text x="372" y="172" fill="var(--mut)" font-size="11" font-family="sans-serif">SL 30 pip tidak dilebarkan; TP2 minimal 200 pip.</text>';
    return frame('Menempatkan entry, SL, dan TP secara presisi', body, 'Entry selalu LIMIT di POI. Jika level invalidasi struktur lebih dari 30 pip, tunggu entry lebih dekat atau batalkan — jangan melebarkan SL.');
  }

  function ipda() {
    const rows = fromCloses([88, 90, 88, 86, 88, 90, 92, 90, 88, 86, 88, 90, 88, 86, 84, 82, 80, 78, 76, 80, 84, 88, 92, 96, 100, 104, 108]);
    return frame('IPDA / Power of Three: accumulation → manipulation → distribution', candles(rows)
      + zone(80, 96, 'accumulation (range)', '#8b9dff')
      + line(76, 'manipulation / sweep 76', '#ff7b8a')
      + line(108, 'distribution → DOL 108', '#4ade9d')
      + tag(64, 214, 'accumulation', '#8b9dff')
      + tag(150, 292, 'manipulation', '#ff7b8a')
      + tag(300, 180, 'distribution', '#4ade9d'),
      'Power of Three: range (accumulation) → sapuan (manipulation) → arah (distribution). Entry setelah manipulation selesai dan MSS/FVG muncul.');
  }

  function engulfing() {
    const rows = [
      [90, 88, 91, 87], [88, 86, 89, 85], [86, 84, 87, 83], [84, 82, 85, 81],
      [82, 80, 83, 79], [80, 78, 81, 77.5], [78, 84, 86, 77.8], [84, 82, 85, 81],
      [82, 80, 83, 79.5], [80, 86, 88, 79.8], [86, 90, 92, 85], [90, 94, 96, 89],
      [94, 98, 100, 93], [98, 102, 104, 97]
    ];
    return frame('Engulfing zone di SBR/RBS', candles(rows)
      + zone(78, 84, 'engulfing zone 78–84', '#5eead4')
      + line(81, 'entry 50% 81', '#8b9dff')
      + line(78, 'SL 78 · 30 pip', '#ff7b8a')
      + line(101, 'TP2 101 · 200 pip', '#4ade9d')
      + tag(96, 232, 'bearish candle', '#ff7b8a')
      + tag(200, 196, 'bullish engulfing', '#4ade9d')
      + tag(260, 272, 'retest 50% candle', '#5eead4'),
      'Engulfing = candle bullish menelan body candle bearish sebelumnya. Entry di retest 50% candle engulfing; SL 30 pip di luar low; dua kali gagal = buang zona.');
  }

  function breaker() {
    const rows = fromCloses([96, 94, 92, 90, 88, 86, 84, 82, 84, 88, 92, 90, 90, 94, 98, 102, 106, 110]);
    return frame('Breaker block setelah struktur berubah', candles(rows)
      + zone(88, 92, 'breaker 88–92 (OB gagal)', '#5eead4')
      + line(90, 'entry retest 90', '#8b9dff')
      + line(87, 'SL 87 · 30 pip', '#ff7b8a')
      + line(110, 'TP2 110 · 200 pip', '#4ade9d')
      + tag(60, 262, 'OB bearish gagal', '#ff7b8a')
      + tag(180, 214, 'break di atas OB', '#4ade9d')
      + tag(300, 240, 'retest dari atas', '#5eead4'),
      'Breaker = order block yang gagal lalu dipakai dari arah berlawanan. Entry di retest breaker setelah BOS/MSS; SL 30 pip di luar breaker.');
  }

  function third() {
    const rows = fromCloses([86, 84, 82, 80, 82, 84, 82, 80, 82, 86, 84, 82, 80, 82, 86, 90, 94, 98, 102]);
    return frame('Third touch + konfluensi HTF', candles(rows)
      + line(80, 'level support 80', '#8b9dff')
      + line(81, 'entry 81', '#5eead4')
      + line(78, 'SL 78 · 30 pip', '#ff7b8a')
      + line(101, 'TP2 101 · 200 pip', '#4ade9d')
      + tag(70, 276, 'touch 1', 'var(--mut)')
      + tag(160, 276, 'touch 2', 'var(--mut)')
      + tag(240, 276, 'touch 3 → entry', '#4ade9d'),
      'Sentuhan ketiga yang masih fresh dan searah storyline adalah kandidat entry. Entry setelah candle reaksi; SL 30 pip di luar band; TP external liquidity.');
  }

  return { sweep: sweep, flow: function () { return sweep('Alur gabungan: arah → POI → sweep → MSS → FVG → LIMIT', 'Enam langkah yang sama dipakai alur penyusunan sinyal: HTF → POI → sweep → MSS/CHoCH → FVG/OB → LIMIT. SL 30 pip, TP2 ≥200 pip.'); }, ob: ob, premium: premium, bos: bos, qm: qm, crt: crt, ocl: ocl, smt: smt, risk: risk, ipda: ipda, engulfing: engulfing, breaker: breaker, third: third };
})();

const ALCH_SVG_MAP = {
  sweep: 'sweep', silver: 'sweep', ob: 'ob', breaker: 'breaker', engulfing: 'engulfing',
  premium: 'premium', ote: 'premium', bos: 'bos', third: 'third', qm: 'qm',
  crt: 'crt', judas: 'crt', ocl: 'ocl', smt: 'smt', macro: 'smt',
  ipda: 'ipda', risk: 'risk', execution: 'risk'
};
function alSvgFor(key) {
  const fn = ALCH_SVG[ALCH_SVG_MAP[key] || 'sweep'];
  return typeof fn === 'function' ? fn() : ALCH_SVG.sweep();
}
function alCaseSvg(key) {
  return '<div class="rb-term-chart">' + alSvgFor(key) + '</div>';
}
/* Bungkus chart SVG mandiri (skema alur / studi kasus) agar bisa di-zoom HD. */
function alChartBox(svgHtml, title) {
  return '<div class="rb-chart-wrap"><div class="rb-chart-holder" data-zoom-title="' + alEsc(title || 'Chart XAUUSD') + '">' + svgHtml + '</div>'
    + '<div class="rb-chart-tools"><button type="button" class="x rb-zoom-btn" onclick="alZoomChart(this)">🔍 Zoom chart HD</button><span class="small mut">Klik chart atau tombol ini untuk zoom dan menggeser.</span></div></div>';
}
/* Tab Istilah memuat 18 chart. Placeholder dulu; SVG baru dibuat saat
   section-nya terlihat sehingga tab tetap ringan. */
function alCaseChartSlot(key) {
  const c = ALCH_CHART_CASES[key] || ALCH_CHART_CASES.sweep;
  return '<div class="rb-term-chart-wrap"><div class="rb-term-chart" data-alch-chart="' + alEsc(key) + '" data-zoom-title="' + alEsc(c.title) + '" aria-busy="true"></div>'
    + '<div class="rb-chart-tools"><button type="button" class="x rb-zoom-btn" onclick="alZoomChart(this)">🔍 Zoom chart HD</button><span class="small mut">Klik chart atau tombol ini untuk zoom dan menggeser.</span></div></div>';
}
let ALCH_CHART_TICK = 0, ALCH_CHART_BOUND = false, ALCH_CHART_POLL = 0;
function alTermDraw(el) {
  if (!el || el.getAttribute('data-alch-on')) return;
  el.setAttribute('data-alch-on', '1');
  var termName = el.getAttribute('data-term-art');
  if (termName && typeof alchTermArtHtml === 'function') el.innerHTML = alchTermArtHtml(termName);
  else el.innerHTML = alSvgFor(el.getAttribute('data-alch-chart'));
  el.removeAttribute('aria-busy');
}
function alTermPaintVisible() {
  ALCH_CHART_TICK = 0;
  const vh = window.innerHeight || 800;
  Array.prototype.forEach.call(document.querySelectorAll('[data-term-art]:not([data-alch-on]),[data-alch-chart]:not([data-alch-on])'), function (el) {
    const r = el.getBoundingClientRect();
    if (r.bottom > -400 && r.top < vh + 400) alTermDraw(el);
  });
  /* Chart istilah dari candle TradingView digambar malas, satu per satu. */
  if (typeof alLivePaint === 'function') alLivePaint();
}
function alTermSchedule() {
  if (ALCH_CHART_TICK) return;
  /* setTimeout, bukan requestAnimationFrame: tetap jalan saat tab/panel
     tidak aktif atau tidak menggambar frame. */
  ALCH_CHART_TICK = setTimeout(alTermPaintVisible, 60);
}
function alTermMount() {
  if (!document.querySelector('[data-term-art]:not([data-alch-on]),[data-alch-chart]:not([data-alch-on]),[data-alch-live]:not([data-alch-live-on])')) return;
  if (!ALCH_CHART_BOUND) {
    ALCH_CHART_BOUND = true;
    document.addEventListener('scroll', alTermSchedule, true);
    window.addEventListener('resize', alTermSchedule);
  }
  alTermPaintVisible();
  setTimeout(alTermPaintVisible, 250);
  /* Jaring pengaman: sebagian browser/panel tidak mengirim event scroll
     (mis. render ditunda). Polling ringan berhenti sendiri setelah semua
     chart tergambar atau tab ditinggalkan. */
  if (!ALCH_CHART_POLL) {
    let tries = 0;
    ALCH_CHART_POLL = setInterval(function () {
      tries++;
      if (!document.getElementById('alchterms') || tries > 60) {
        clearInterval(ALCH_CHART_POLL);
        ALCH_CHART_POLL = 0;
        return;
      }
      alTermPaintVisible();
    }, 500);
  }
}

function alEntryGuideHtml() {
  const steps = [
    ['1. Arah HTF', 'D1/H4: BOS searah tren atau CHoCH yang disertai displacement. Hasilnya hanya satu arah: BUY atau SELL.'],
    ['2. POI', 'Tandai OB/FVG H4/H1 yang fresh. Untuk BUY, harga entry harus di discount (≤50% dealing range); untuk SELL di premium (≥50%).'],
    ['3. Sweep', 'Tunggu EQH/EQL, PDH/PDL, PWH/PWL, atau high/low sesi disapu. Sweep adalah bahan bakar, bukan sinyal entry.'],
    ['4. Konfirmasi', 'CHoCH/MSS di M15/M5 + displacement (body besar, meninggalkan FVG). Tanpa displacement, setup belum sah.'],
    ['5. Zona entry', 'Tandai FVG/OB dari dorongan tersebut. Entry di 50% FVG (CE) atau proximal OB — bukan di tengah range.'],
    ['6. LIMIT + SL/TP', 'Pasang LIMIT di zona. SL 30 pip di luar struktur; TP2 minimal 200 pip; R:R minimal 1:2. Jangan market chase.'],
    ['7. Batal', 'M5 close melewati zona, sweep gagal, tidak ada retrace, spread melebar, atau rilis High impact ≤30 menit.']
  ];
  const rules = [
    ['SL 30 pip', 'Tidak diubah. Jika level invalidasi struktur lebih dari 30 pip, tunggu entry lebih dekat atau batalkan — jangan lebarkan SL.'],
    ['TP2 ≥200 pip', 'TP2 tetap minimal 200 pip; TPmax ke likuiditas nyata (EQL/EQH, PDH/PDL, PWH/PWL, sesi).'],
    ['R:R ≥1:2', 'Dengan SL 30 dan TP2 200, R:R = 1:6,7. Jika TP2 tidak mencapai 200 pip, setup tidak dipakai.'],
    ['Risiko 0,5–1%', 'Lot dihitung dari jarak SL, bukan dari target. Jangan menambah lot setelah rugi.'],
    ['Konfluensi ≥3', 'HTF + POI + sweep/MSS + FVG/OB. Kurang dari tiga alasan independen = tunggu.'],
    ['News blackout', 'Tidak entry 30 menit sebelum/sesudah rilis High impact (CPI/NFP/PPI/FOMC).']
  ];
  return '<div class="card"><div class="rb-card-head"><h3>🧩 Gabungkan semua istilah → satu entry valid</h3><span class="rb-pill">Alchemist</span></div>'
    + '<div class="rb-note">Urutan ini dipakai saat menyusun sinyal: <b>arah dulu, level kedua, entry terakhir</b>. Timeframe kecil hanya mempertajam entry; tidak boleh melawan bias D1/H4.</div>'
    + alSteps(steps)
    + '<div class="rb-term-rules">' + rules.map(function (r) { return '<div class="rb-term-rule"><b>' + alEsc(r[0]) + '</b>' + alEsc(r[1]) + '</div>'; }).join('') + '</div>'
    + '<div class="rb-callout warn" style="margin-top:10px"><b>Aturan entry paling penting:</b> LIMIT di 50% FVG atau proximal OB, SL 30 pip di luar struktur, TP2 ≥200 pip. Jika invalidasi struktur lebih jauh dari 30 pip, jangan paksakan — tunggu entry yang lebih dekat.</div></div>';
}

/* Slot gambar referensi: diisi dari situs tepercaya yang terpasang di app
   (TradingView, Investopedia, BabyPips, CME, Gold.org, LBMA, Wikipedia) lewat
   aksi alchImages. Bila tidak ada gambar, catatan fallback ditampilkan dan
   contoh anatomi di kartu istilah tetap dipakai. */
function alImgSlotHtml(term, label) {
  return '<div class="rb-term-img" data-alch-img="' + alEsc(term) + '" aria-busy="true"><div class="small mut">Memuat gambar referensi ' + alEsc(label || term) + ' dari situs tepercaya…</div></div>';
}
function alRealChartsHtml() {
  const figures = [
    ['AMD', 'AMD / Power of Three', 'Gambar referensi: <b>Accumulation</b> (range) → <b>Manipulation</b> (sapuan) → <b>Distribution</b> (arah). Dasar IPDA/Po3 dan CRT.'],
    ['BOS', 'BOS, CHoCH, likuiditas', 'Gambar referensi: <b>BOS</b> searah tren, <b>CHoCH</b> saat struktur berubah, dan <b>liquidity</b> di high/low.'],
    ['FVG', 'Fair Value Gap / FVG', 'Gambar referensi: celah tiga candle akibat displacement — magnet retest dan zona entry 50% (CE).']
  ];
  return '<div class="card"><div class="rb-card-head"><h3>📸 Gambar istilah dari situs tepercaya</h3><span class="rb-pill">referensi nyata</span></div>'
    + '<div class="rb-note">Gambar diambil dari situs sumber yang terpasang di app (TradingView, Investopedia, BabyPips, CME, Gold.org, LBMA, Wikipedia). <b>Klik gambar untuk zoom HD</b>; tautan <b>Sumber ↗</b> di keterangan membuka halaman aslinya. Bila gambar tidak bisa dimuat, chart candle XAUUSD nyata di tiap istilah tetap ditampilkan.</div>'
    + '<div class="rb-term-gallery">' + figures.map(function (f) {
      return '<figure class="rb-term-photo">' + alImgSlotHtml(f[0], f[1]) + '<figcaption><b>' + alEsc(f[1]) + '</b><br>' + f[2] + '</figcaption></figure>';
    }).join('') + '</div></div>';
}

function alTermsHtml() {
  const q = rb26Norm(ALCH.term);
  const groups = new Map();
  ALCH_TERMS.forEach(function (t, i) {
    if (q && rb26Norm(t.join(' ')).indexOf(q) < 0) return;
    const key = alTermCase(t).key;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ t: t, i: i });
  });
  const order = ['sweep', 'ob', 'premium', 'bos', 'qm', 'crt', 'ocl', 'smt', 'ipda', 'risk', 'execution', 'macro', 'third', 'breaker', 'ote', 'judas', 'silver', 'engulfing'];
  const keys = order.filter(function (k) { return groups.has(k); });
  groups.forEach(function (_, k) { if (order.indexOf(k) < 0) keys.push(k); });
  const index = keys.map(function (k) {
    const c = ALCH_CHART_CASES[k] || ALCH_CHART_CASES.sweep;
    return '<button type="button" class="x" onclick="document.getElementById(\'alchsec-' + k + '\').scrollIntoView({behavior:\'smooth\',block:\'start\'})">' + alEsc(c.title.split('·')[0].trim()) + '</button>';
  }).join('');
  const sections = keys.map(function (k) {
    const c = ALCH_CHART_CASES[k] || ALCH_CHART_CASES.sweep;
    const rows = groups.get(k);
    return '<section class="card rb-term-sec" id="alchsec-' + k + '">'
      + '<div class="rb-card-head"><h3>' + alEsc(c.title) + '</h3><span class="rb-pill">' + rows.length + ' istilah</span></div>'
      + '<div class="rb-terms">' + rows.map(function (r) {
        const t = r.t, tc = alTermCase(t);
        const meta = typeof alchTermArtMeta === 'function' ? alchTermArtMeta(t[0]) : { sourceLabel: 'Sumber tepercaya', sourceUrl: '' };
        const src = meta.sourceUrl ? ' <a class="rb-term-srclink" href="' + alEsc(meta.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Sumber: ' + alEsc(meta.sourceLabel) + ' ↗</a>' : '';
        return '<div class="rb-term"><div class="rb-term-head"><span class="rb-term-abbr">' + alEsc(t[1]) + '</span><b class="rb-term-name">' + alEsc(t[0]) + '</b></div>'
          + '<p class="rb-term-def">' + alEsc(t[2]) + '</p>'
          + '<div class="rb-term-meta"><span class="rb-term-k">Dipakai</span><span>' + alEsc(t[3]) + '</span></div>'
          + '<div class="rb-term-meta"><span class="rb-term-k">Timeframe</span><span>' + alEsc(tc.tf) + '</span></div>'
          + '<div class="rb-term-chart-wrap"><div class="rb-term-chart rb-term-art" data-term-art="' + alEsc(t[0]) + '" data-zoom-title="Contoh ' + alEsc(t[0]) + ' — ' + alEsc(t[1]) + '" aria-busy="true"><div class="rb-term-art-load">Memuat contoh gambar ' + alEsc(t[0]) + '…</div></div>'
          + '<div class="rb-chart-tools"><button type="button" class="x rb-zoom-btn" onclick="alZoomChart(this)">🔍 Zoom HD</button><span class="small mut">Klik gambar untuk zoom dan menggeser.</span></div></div>'
          + '<div class="rb-term-artcap"><b>Contoh ' + alEsc(t[0]) + '</b> · ' + alEsc(t[1]) + src + '</div>'
          + '<button type="button" class="x rb-term-open" onclick="alTermChart(' + r.i + ')">🔎 Chart live + TradingView</button></div>';
      }).join('') + '</div>'
      + '</section>';
  }).join('');
  return alEntryGuideHtml()
    + '<div class="card"><div class="rb-card-head"><h3>📚 Daftar istilah (' + ALCH_TERMS.length + ')</h3><span class="rb-pill">' + keys.length + ' kelompok</span></div>'
    + '<div class="rb-note">Cari istilah, lalu baca arti, TF pemakaian, dan <b>gambar contoh akurat untuk istilah itu sendiri</b>. Setiap gambar digambar ulang sesuai definisi sumber tepercaya; <b>klik gambar atau tombol Zoom HD</b> untuk memperbesar dan menggeser. Tombol <b>Chart live + TradingView</b> membuka chart candle XAUUSD terbaru, gambar referensi dari situs tepercaya (dengan fallback), aturan deteksi, dan invalidasi. <span class="mut">Angka SL/TP mengikuti mesin: SL 30 pip, TP2 ≥200 pip. Pola SMC adalah interpretasi aturan, bukan garis resmi TradingView.</span></div>'
    + '<input placeholder="Cari istilah (mis. FVG, OB, MSS, premium)..." autocomplete="off" value="' + alEsc(ALCH.term) + '" oninput="alTerm(this.value)" style="margin:8px 0">'
    + '<div class="rb-pill-row rb-term-index">' + index + '</div></div>'
    + (sections || '<div class="rb-muted-box">Istilah tidak ditemukan.</div>');
}
function alTvInterval(tf) {
  const s = String(tf || '').toUpperCase();
  if (/M15/.test(s)) return '15';
  if (/M5/.test(s)) return '5';
  if (/M1/.test(s)) return '1';
  if (/H4/.test(s)) return '240';
  if (/H1/.test(s)) return '60';
  if (/D1|W1|MN/.test(s)) return 'D';
  return '15';
}
function alTermChartClose() {
  const box = document.getElementById('rbAlchChart');
  if (box) box.hidden = true;
  document.body.classList.remove('rb-chart-open');
}
function alTermChart(i) {
  const t = ALCH_TERMS[i];
  if (!t) return;
  const x = alTermCase(t), c = x.c;
  let box = document.getElementById('rbAlchChart');
  if (!box) {
    box = document.createElement('div');
    box.id = 'rbAlchChart';
    box.className = 'rb-chart-modal';
    box.hidden = true;
    box.onclick = function (e) { if (e.target === box) alTermChartClose(); };
    document.body.appendChild(box);
  }
  const iv = alTvInterval(x.tf);
  const url = 'https://s.tradingview.com/widgetembed/?symbol=OANDA%3AXAUUSD&interval=' + iv + '&theme=dark&style=1&timezone=Etc%2FUTC&locale=id&hidesidetoolbar=1&symboledit=0&saveimage=0&withdateranges=1&studies=%5B%5D';
  box.innerHTML = '<div class="rb-chart-sheet" onclick="event.stopPropagation()">'
    + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px"><div><div class="small mut">Contoh chart real-time · XAUUSD · ' + esc(c.title) + '</div><h3>' + esc(t[0]) + ' — ' + esc(x.tf) + '</h3></div><button class="x rb-chart-close" type="button" onclick="alTermChartClose()" aria-label="Tutup">✕</button></div>'
    + '<div class="small mut" style="margin-top:4px"><b>' + esc(t[1]) + '</b> · ' + esc(x.def) + '</div>'
    + '<div class="rb-chart-frame"><iframe src="' + esc(url) + '" title="TradingView XAUUSD ' + esc(t[0]) + '" loading="lazy" allowtransparency="true" scrolling="no"></iframe></div>'
    + '<div class="rb-chart-levels"><div><span>Entry — kenapa di situ</span><b>' + esc(c.entry) + '</b></div><div><span>Stop loss — kenapa di situ</span><b>' + esc(c.sl) + '</b></div><div><span>Take profit — kenapa di situ</span><b>' + esc(c.tp) + '</b></div></div>'
    + '<div class="rb-note" style="margin-top:10px"><b>Alasan setup:</b> ' + esc(c.why) + '</div>'
    + '<div class="rb-callout warn" style="margin-top:8px"><b>Invalidasi:</b> ' + esc(c.invalid) + '</div>'
    + '<div class="small mut" style="margin-top:8px">Dipakai untuk: ' + esc(x.use) + '. Chart ini alat verifikasi visual; level sinyal utama tetap dihitung mesin dari candle live. <a href="https://www.tradingview.com/chart/?symbol=OANDA%3AXAUUSD" target="_blank" rel="noopener" style="color:var(--b)">Buka chart penuh ↗</a></div>'
    + '</div>';
  box.hidden = false;
  document.body.classList.add('rb-chart-open');
}
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  const zoom = document.getElementById('rbZoom');
  if (zoom && !zoom.hidden) return; /* biarkan overlay zoom yang menutup dirinya sendiri */
  alTermChartClose();
});

/* ---------- peta timeframe & konfirmasi M5 ---------- */
function alTfMapHtml() {
  const rows = [
    ['D1', 'Bias & likuiditas', 'Tren, draw on liquidity, PDH/PDL, weekly open', 'Menentukan hanya BUY atau SELL'],
    ['H4', 'Struktur besar', 'BOS/CHoCH, order block H4, premium/discount', 'Zona POI utama swing'],
    ['H1', 'Konteks sesi', 'Range Asia, Judas, session high/low', 'Arah intraday & target sesi'],
    ['M15', 'Setup', 'BOS, sweep, FVG, OB, SND, EQH/EQL, OTE', 'Zona entry dan invalidasi'],
    ['M5', 'Trigger', 'CHoCH M5, reclaim FVG, candle displacement', 'Konfirmasi sebelum entry'],
    ['M1', 'Eksekusi', 'Sweep mikro, spread, reaksi di POI', 'Timing entry & stop rapat']
  ];
  return alCard(' Peta timeframe Alchemist', '<div class="rb-note">ATURAN: satu arah final per sesi. Timeframe kecil hanya mempertajam entry, tidak boleh melawan bias D1/H4. Bila M5 melawan, tunggu — jangan buka trade kedua arah.</div>'
    + '<div style="overflow-x:auto;margin-top:10px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="text-align:left;color:var(--mut)"><th style="padding:7px">TF</th><th style="padding:7px">Fungsi</th><th style="padding:7px">Yang ditandai</th><th style="padding:7px">Keputusan</th></tr></thead><tbody>'
    + rows.map(r => '<tr style="border-top:1px solid var(--line)"><td style="padding:7px"><b>' + r[0] + '</b></td><td style="padding:7px">' + r[1] + '</td><td style="padding:7px;color:var(--mut)">' + r[2] + '</td><td style="padding:7px">' + r[3] + '</td></tr>').join('')
    + '</tbody></table></div>'
    + alList(['Konfluensi minimal 3: struktur + POI + likuiditas searah.', 'Jika H4 dan M15 bertabrakan, kurangi ukuran atau tunggu.', 'Target pertama selalu likuiditas terdekat, bukan angka bulat.'])
    + '<div class="small mut" style="margin-top:8px">Peta ini panduan membaca, bukan sinyal.</div>');
}
function alM5Html() {
  return alCard(' Konfirmasi M5 sebelum entry', '<div class="rb-note">M15 menentukan zona; M5 menentukan izin masuk. Tanpa konfirmasi M5, entry LIMIT di POI masih boleh, tetapi risikonya lebih besar.</div>'
    + alSteps([
      ['1. Zona M15 valid', 'Harga menyentuh FVG/OB/SND yang searah bias D1–H4.'],
      ['2. Sweep likuiditas', 'Ada sapuan high/low kecil lalu harga kembali masuk zona (tanda gagal breakout).'],
      ['3. CHoCH/BOS M5', 'Struktur M5 berbalik searah bias; candle close di atas/bawah swing terakhir.'],
      ['4. Displacement + FVG', 'Candle impuls meninggalkan FVG M5 yang belum terisi — area entry presisi.'],
      ['5. Entry & SL', 'Entry di retest FVG/OB M5; SL 30 pip dari entry, bukan dari zona.'],
      ['6. Target', 'TP2 minimal 200 pip, TPmax/trailing ke likuiditas berikutnya.']
    ])
    + '<div class="rb-callout warn" style="margin-top:10px"><b>Batal entry:</b> M5 close kembali melewati zona, muncul sweep berlawanan, atau rilis USD high-impact dalam 30 menit.</div>'
    + '<div class="small mut" style="margin-top:8px">Tanda M5 dihitung otomatis dari candle live di tab ini dan diperbarui tanpa tombol, termasuk setelah tab kembali aktif.</div>');
}

/* ---------- COMBO π: AMD + ICT simple + SMC + Fibonacci momentum ----------
   Halaman ini merangkum materi combo yang diberikan pengguna apa adanya:
   urutan AMD, empat bagian ICT simple, SMC versi π, SBR/RBS, lalu resep
   Fibonacci + candle momentum dengan angka limit 70 / SL 100 / TP -15.
   Semua contoh angka adalah LEVEL FIBO (skala indikator), bukan harga XAU.
   ------------------------------------------------------------------------ */
function alComboHtml() {
  const box = (t, b) => '<div class="exp" style="color:var(--tx);margin-top:8px"><b>' + t + '</b><div class="small" style="margin-top:3px;line-height:1.6">' + b + '</div></div>';
  const table = (head, rows) => '<div class="rb-scroll" style="margin-top:8px"><table class="rb-table"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  return '<div class="card"><div class="rb-card-head"><h3>🧪 Combo π — satu alur, empat lapis metode</h3><span class="rb-pill y">AMD → ICT → SMC → Fibo</span></div>'
    + '<div class="rb-note">Materi ini menggabungkan metode yang kamu berikan: <b>AMD (Accumulation–Manipulation–Distribution)</b>, <b>ICT konsep simple</b> (pola ABC, market structure, FVG, likuiditas), <b>SMC versi π</b> (market structure, engulfing, FVG, CHoCH, BOS), dan <b>Fibonacci + candle momentum</b>. Aturannya satu: setiap lapis harus searah. Kalau satu lapis melawan, setup dibatalkan — bukan dipaksa.</div>'
    + box('1. AMD — siklus institusi (dasar semua entry)',
      '<b>Accumulation</b>: harga sideways (biasanya range Asia) sambil institusi mengumpulkan posisi. <b>Manipulation</b>: harga menembus batas range (Judas swing / stop hunt) untuk memancing retail dan mengambil stop loss. <b>Distribution</b>: setelah likuiditas diambil, harga bergerak sebenarnya dengan displacement.<br><b>Aturan entry:</b> jangan entry saat akumulasi, jangan entry saat manipulasi. Entry hanya setelah manipulasi selesai (harga close kembali ke dalam range) dan distribusi terlihat (candle impuls + FVG).')
    + box('2. ICT simple — empat bagian (by Al)',
      '<b>a. Pola ABC</b>: pasar membentuk Higher High + Higher Low (bullish) atau Lower High + Lower Low (bearish) di dalam kotak SNR. Bullish fokus BUY, bearish fokus SELL — jangan melawan pola.<br><b>b. Market structure</b>: <i>CHoCH</i> = body candle wajib menembus body/wick candle sebelumnya di area terdekat (perubahan karakter). <i>BOS</i> = tetap sah walau hanya body/ekor/wick menembus candle/ekor sebelumnya (tren berlanjut).<br><b>c. Fair Value Gap</b>: celah antara wick candle ke-1 dan wick candle ke-3 karena ketidakseimbangan buyer/seller. Celah adalah utang: harga cenderung kembali menutupnya.<br><b>d. Likuiditas</b>: setelah harga naik/turun signifikan lalu ditarik balik (rejection/pullback) ke arah berlawanan — contoh bullish berubah bearish. Sapuan ini yang menjadi bahan bakar entry.')
    + box('3. SMC versi π — lima alat, satu bahasa',
      '<b>Market structure</b>: arah tren. Untuk scalping, H1 sudah cukup melihat arah hari ini.<br><b>Engulfing</b>: candle sebelumnya lebih kecil dari candle sesudahnya yang sekaligus membalik arah. Fokus M15; setelah ketemu, marking zona lalu turun M1/M5 untuk mengambil likuiditas dan pasang limit.<br><b>FVG</b>: dipakai M5 ke atas. Contoh: market menyentuh zona 13–15 lalu membuat FVG baru di 98–00 → marking lagi dan follow sell. <i>Celah adalah hutang, market harus menutupnya.</i><br><b>CHoCH & BOS</b>: CHoCH butuh body menembus area candle terdekat; BOS sah dengan body/ekor/wick.<br><b>SBR / RBS</b>: resistance yang ditembus valid berubah jadi support (dan sebaliknya). Setelah 2–3 sentuhan, berhenti mengejar arah lama; tunggu retest level itu sebagai area entry. Low baru disebut valid jika titik terendah sudah di-break atau break lower high.')
    + box('4. Resep Fibonacci + candle momentum (khusus swing & scalping)',
      '<b>Langkah:</b><br>1) Tarik Fibonacci di <b>satu candle terpanjang H1–H4</b> (candle momentum, bukan sembarang candle).<br>2) Ambil <b>golden ratio 61.8–78.6%</b>.<br>3) Perkecil ke M5: ambil <b>SND/OB/FVG terdekat</b> dengan zona golden ratio, beri buffer <b>10–20 pip</b>.<br>4) Tutup garis ke <b>liquidity sweep H1</b> tertinggi/terendah; pasang SL di situ.<br>5) Entry di <b>SNR/SND M5 terdekat dengan SL likuiditas</b> memakai LIMIT, bukan market.<br><b>Cara ingat angka:</b> limit di angka <b>70</b>, SL di angka <b>100</b>, TP di angka <b>−15</b> pada skala Fibonacci. Berlaku untuk scalping <b>80–150–200 pip</b>. HTF hanya untuk mencari bias market structure; entry tetap M1–M5–M15.')
    + table(['Alat', 'Arti di materi π', 'Fungsi saat entry'], [
      ['BOS', 'RBS / SBR (break struktur)', 'Konfirmasi tren berlanjut'],
      ['CHoCH', 'MSS (market structure shift)', 'Sinyal awal pembalikan, butuh displacement'],
      ['LIQ', 'SNR / liquidity sweep', 'Bahan bakar: stop retail diambil dulu'],
      ['SND', 'Supply & Demand', 'Zona entry setelah retest'],
      ['OB', 'Candle berlawanan terakhir sebelum impuls', 'POI utama untuk limit order'],
      ['FVG', 'Celah 3 candle (BISI/SIBI)', 'Magnet retest; entry di 50% celah'],
      ['IDM', 'Inducement di depan POI', 'Harus disapu dulu sebelum OB sah'],
      ['OTE', '61.8–78.6% (sweet 70.5%)', 'Zona limit presisi, SL sempit']
    ])
    + box('5. Urutan eksekusi combo (checklist 8 baris)',
      '1) Tentukan bias HTF (D1/H4/H1): HH+HL = BUY, LH+LL = SELL.<br>2) Tunggu range Asia / akumulasi terbentuk.<br>3) Tunggu manipulasi: sweep BSL/SSL atau Judas swing, lalu close balik ke range.<br>4) Cari POI: OB/FVG unmitigated di discount (<50%) untuk BUY, premium (>50%) untuk SELL.<br>5) Tunggu IDM di depan POI disapu.<br>6) Konfirmasi M5: CHoCH/BOS + displacement/engulfing, searah bias.<br>7) Pasang LIMIT di tepi zona / 50% FVG / golden ratio; SL 30 pip di balik sweep; TP2 minimal 200 pip ke likuiditas berikutnya.<br>8) Batal jika M5 close di luar zona, sweep dilanggar, atau harga sudah lebih dari 3 ATR dari POI.')
    + box('6. Contoh penerapan (skenario, bukan janji)',
      'H1 bullish (HH+HL) → range Asia 20 pip → London menyapu low Asia (manipulasi) lalu close balik di atas low → M5 membentuk CHoCH naik + FVG → harga retest 50% FVG di zona discount → LIMIT BUY di tepi atas FVG, SL 30 pip di bawah sweep, TP1 80–150 pip, TP2 ≥200 pip ke EQH/PDH berikutnya. Kalau saat retest harga justru close di bawah sweep, setup batal — tunggu sweep berikutnya.')
    + box('7. Kesalahan yang paling sering terjadi',
      '• Entry saat akumulasi karena bosan. • Mengejar candle distribusi tanpa retest. • Menganggap BOS sebagai reversal (BOS = lanjut, CHoCH/MSS = berbalik). • Memakai FVG yang sudah mitigated. • Entry sebelum IDM disapu. • Memakai fibo di candle biasa, bukan candle momentum terpanjang. • Memasang SL lebih lebar dari 30 pip lalu berharap TP 200 pip tanpa hitungan RR. • Melawan bias HTF karena sinyal M1.')
    + '<div class="card" style="margin-top:10px;background:var(--card2)"><b class="small">🔗 Hubungan ke mesin</b><div class="rb-note" style="margin-top:3px">Semua aturan di halaman ini dijelaskan sebagai materi edukasi: AMD per sesi, BOS/CHoCH M5–M15, sweep BSL/SSL, FVG/OB/IDM, breaker/mitigation/IFVG/BPR, rejection block, premium-discount/OTE, fib candle momentum, kill zone, dan SMT. Kartu “Metode gabungan & cara entry” menampilkan skor konfluensi tiap metode, sehingga kamu bisa melihat lapis mana yang belum searah sebelum memasang limit.</div></div>'
    + '<div class="small mut" style="margin-top:8px">Batas: materi ini edukasi teknikal, bukan jaminan. Tidak ada strategi yang bebas SL; yang membuat konsisten adalah seleksi setup, SL tetap, TP minimal, dan evaluasi hasil.</div>'
    + '</div>';
}

/* ---------- kerangka halaman ---------- */
function alGroup(g) {
  const G = ALCH_GROUPS.filter(function (x) { return x.id === g; })[0];
  if (!G) return;
  ALCH.group = g;
  ALCH.tab = G.tabs[0];
  pAlchemist();
}
function alSet(tab) {
  ALCH.tab = tab;
  const G = ALCH_GROUPS.filter(function (x) { return x.tabs.indexOf(tab) >= 0; })[0];
  if (G) ALCH.group = G.id;
  pAlchemist();
}
function pAlchemist() {
  const total = ALCH_GROUPS.reduce(function (n, g) { return n + g.tabs.length; }, 0);
  let G = ALCH_GROUPS.filter(function (g) { return g.id === ALCH.group; })[0];
  if (!G || G.tabs.indexOf(ALCH.tab) < 0) {
    G = ALCH_GROUPS.filter(function (g) { return g.tabs.indexOf(ALCH.tab) >= 0; })[0] || ALCH_GROUPS[0];
    ALCH.group = G.id;
  }
  if (G.tabs.indexOf(ALCH.tab) < 0) ALCH.tab = G.tabs[0];
  const B = {
    mulai: alStartHtml, dasar: alDasarHtml, roadmap: alRoadmapHtml, istilah: function () { return '<div id="alchterms">' + alTermsHtml() + '</div>'; },
    story: alStoryHtml, level: alLevelHtml, topdown: alTopdownHtml, sesi: alSessionHtml, entry: alEntryHtml, combo: alComboHtml,
    kasus: alCaseHtml, posisi: alPosisiHtml, risiko: alRiskHtml, kalkulator: alCalcHtml, cek: alCheckHtml,
    psiko: alPsikoHtml, backtest: alBacktestHtml, rencana: alPlanHtml, kuis: alQuizHtml,
    tfmap: alTfMapHtml, m5: alM5Html
  };
  const body = (B[ALCH.tab] || alStartHtml)();
  const groups = ALCH_GROUPS.map(function (g) {
    return '<button type="button" class="' + (g.id === G.id ? 'on' : '') + '" onclick="alGroup(\'' + g.id + '\')">' + g.label + '<span class="n">' + g.tabs.length + '</span></button>';
  }).join('');
  const tabs = G.tabs.map(function (id) {
    return '<button type="button" class="' + (ALCH.tab === id ? 'on' : '') + '" onclick="alSet(\'' + id + '\')">' + (ALCH_LABELS[id] || id) + '</button>';
  }).join('');
  $('pane').innerHTML = '<div class="rb-alch-body"><div class="card rb-hero-alch"><div class="rb-hero-main"><div class="rb-hero-copy">'
    + '<div class="rb-eyebrow">Trading · kurikulum</div><h2> Strategi Alchemist</h2>'
    + '<div class="rb-note">Jalur lengkap dari pemula sampai mahir: dasar pasar, storyline MSNR, level, playbook entry, manajemen posisi, risiko, psikologi, backtest, dan rencana eksekusi.</div>'
    + '<div class="rb-pill-row"><span class="rb-pill y">Edukasi</span><span class="rb-pill">MSNR</span><span class="rb-pill">SMC / ICT</span><span class="rb-pill">CRT</span><span class="rb-pill">QM</span></div>'
    + '</div><div class="ring" style="--p:100"><div class="ring-in"><b>' + total + '</b><span>modul</span></div></div></div></div>'
    + '<div class="rb-achg">' + groups + '</div>'
    + '<div class="stabs" style="margin-bottom:12px">' + tabs + '</div>'
    + '<div>' + body + '</div></div>';
  if (ALCH.tab === 'kalkulator' && typeof alCalc === 'function') setTimeout(alCalc, 0);
  alTermMount();
}
