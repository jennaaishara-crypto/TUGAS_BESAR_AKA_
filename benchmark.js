"use strict";

/*
 * benchmark.js
 * Parser CSV, pemuatan dataset terurut, demo pencarian, dan mesin benchmark.
 */

var stateDataset = {
  sudahDimuat: false,
  namaFile: "",
  kolomHeader: [],
  kolomKunci: "judul",
  rawCount: 0,
  dataTerurut: [],
  batasTeoritis: 0,
  maksPerbandingan: 0
};

function deteksiPemisahCSV(barisPertama) {
  var koma = (barisPertama.match(/,/g) || []).length;
  var titikKoma = (barisPertama.match(/;/g) || []).length;
  var tab = (barisPertama.match(/\t/g) || []).length;
  if (titikKoma > koma && titikKoma >= tab) return ";";
  if (tab > koma && tab > titikKoma) return "\t";
  return ",";
}

function pecahBarisCSV(baris, pemisah) {
  var hasil = [];
  var kolom = "";
  var dalamKutip = false;

  for (var i = 0; i < baris.length; i++) {
    var ch = baris[i];
    if (ch === "\"" && dalamKutip && baris[i + 1] === "\"") {
      kolom += "\"";
      i++;
    } else if (ch === "\"") {
      dalamKutip = !dalamKutip;
    } else if (ch === pemisah && !dalamKutip) {
      hasil.push(kolom.trim());
      kolom = "";
    } else {
      kolom += ch;
    }
  }
  hasil.push(kolom.trim());
  return hasil;
}

function parseCSV(teksCSV) {
  if (typeof teksCSV !== "string" || !teksCSV.trim()) {
    return { header: [], baris: [] };
  }

  var barisMentah = teksCSV.replace(/^\uFEFF/, "").split(/\r?\n/).filter(function (b) {
    return b.trim().length > 0;
  });
  if (barisMentah.length === 0) {
    return { header: [], baris: [] };
  }

  var pemisah = deteksiPemisahCSV(barisMentah[0]);
  var semuaBaris = barisMentah.map(function (b) {
    return pecahBarisCSV(b, pemisah);
  });

  var kataHeader = ["id", "judul", "title", "headline", "berita", "nama", "name", "kategori", "category", "tanggal", "date"];
  var adaHeader = semuaBaris[0].some(function (k) {
    return kataHeader.indexOf(k.toLowerCase().replace(/[^a-z0-9_]/g, "")) !== -1;
  });

  var header = semuaBaris[0].map(function (h, i) {
    return adaHeader && h ? h : (i === 0 ? "judul" : "kolom_" + (i + 1));
  });
  return { header: header, baris: adaHeader ? semuaBaris.slice(1) : semuaBaris };
}

function cariIndeksKolom(header, kandidat) {
  for (var i = 0; i < header.length; i++) {
    var norm = header[i].toLowerCase().replace(/[^a-z0-9]/g, "");
    for (var j = 0; j < kandidat.length; j++) {
      if (norm === kandidat[j] || norm.indexOf(kandidat[j]) !== -1) return i;
    }
  }
  return -1;
}

function muatData(teksCSV, namaFile) {
  var parsed = parseCSV(teksCSV);
  if (!parsed.baris.length) {
    throw new Error("File CSV kosong atau tidak memiliki baris data yang valid.");
  }

  var header = parsed.header;
  var idxJudul = cariIndeksKolom(header, ["judul", "title", "headline", "berita", "nama", "name", "topik", "subject"]);
  if (idxJudul === -1) idxJudul = 0;

  var idxId = cariIndeksKolom(header, ["id", "kode", "no", "nomor"]);
  var idxKat = cariIndeksKolom(header, ["kategori", "category", "topik", "rubrik", "tag"]);
  var idxTgl = cariIndeksKolom(header, ["tanggal", "date", "waktu", "published"]);

  var daftarBersih = [];
  for (var i = 0; i < parsed.baris.length; i++) {
    var row = parsed.baris[i];
    var judul = (row[idxJudul] || "").trim();
    if (!judul) continue;

    daftarBersih.push({
      id: idxId !== -1 && row[idxId] ? row[idxId] : String(i + 1),
      judul: judul,
      kategori: idxKat !== -1 && row[idxKat] ? row[idxKat] : "Umum",
      tanggal: idxTgl !== -1 && row[idxTgl] ? row[idxTgl] : "-",
      kunciCari: normalisasiKunci(judul)
    });
  }

  if (!daftarBersih.length) {
    throw new Error("Tidak ada baris dengan nilai kunci pencarian yang valid pada file CSV.");
  }

  daftarBersih.sort(function (a, b) {
    return bandingkanKunci(a.kunciCari, b.kunciCari);
  });

  stateDataset.sudahDimuat = true;
  stateDataset.namaFile = namaFile || "dataset.csv";
  stateDataset.kolomHeader = header;
  stateDataset.kolomKunci = header[idxJudul] || "judul";
  stateDataset.rawCount = daftarBersih.length;
  stateDataset.dataTerurut = daftarBersih;
  stateDataset.batasTeoritis = hitungBatasTeoritis(daftarBersih.length);
  stateDataset.maksPerbandingan = hitungMaksPerbandingan(daftarBersih.length);

  var n = daftarBersih.length;
  var contoh = [daftarBersih[0].judul];
  if (n > 2) contoh.push(daftarBersih[Math.floor(n / 2)].judul);
  if (n > 1) contoh.push(daftarBersih[n - 1].judul);

  return {
    ok: true,
    namaFile: stateDataset.namaFile,
    jumlah: n,
    kolomKunci: stateDataset.kolomKunci,
    batasTeoritis: stateDataset.batasTeoritis,
    maksPerbandingan: stateDataset.maksPerbandingan,
    contohKunci: contoh
  };
}

function ukurRataWaktuDemo(fn, ulang) {
  var t0 = performance.now();
  for (var i = 0; i < ulang; i++) fn();
  return (performance.now() - t0) / ulang;
}

function cariBeritaDemo(kueri, modeDemo) {
  if (!stateDataset.sudahDimuat || !stateDataset.dataTerurut.length) {
    throw new Error("Dataset belum dimuat. Silakan unggah file CSV terlebih dahulu.");
  }

  var target = (kueri || "").trim();
  if (!target) {
    throw new Error("Masukkan judul atau kata kunci pencarian terlebih dahulu.");
  }

  var targetCari = normalisasiKunci(target);
  var mode = modeDemo || "keduanya";
  var daftar = stateDataset.dataTerurut;
  var n = daftar.length;
  var ulang = 200;
  var iter = null;
  var rek = null;

  if (mode === "keduanya" || mode === "iteratif") {
    iter = binarySearchIteratif(daftar, targetCari);
    iter.waktuMs = ukurRataWaktuDemo(function () { binarySearchIteratif(daftar, targetCari); }, ulang);
  }
  if (mode === "keduanya" || mode === "rekursif") {
    rek = binarySearchRekursif(daftar, targetCari, 0, n - 1, 0, 1);
    rek.waktuMs = ukurRataWaktuDemo(function () { binarySearchRekursif(daftar, targetCari, 0, n - 1, 0, 1); }, ulang);
  }

  var utama = iter || rek;
  return {
    kueri: target,
    mode: mode,
    n: n,
    kolomKunci: stateDataset.kolomKunci,
    batasTeoritis: hitungBatasTeoritis(n),
    maksPerbandingan: hitungMaksPerbandingan(n),
    ditemukan: utama.ditemukan,
    indeks: utama.indeks,
    item: utama.ditemukan ? daftar[utama.indeks] : null,
    iteratif: iter,
    rekursif: rek
  };
}

function siapkanArrayUkuran(n) {
  var sumber = stateDataset.dataTerurut;
  if (n <= sumber.length) {
    return { arrayUji: sumber.slice(0, n), diperluas: false };
  }

  var hasil = new Array(n);
  for (var i = 0; i < n; i++) {
    var asal = sumber[i % sumber.length];
    var putaran = Math.floor(i / sumber.length);
    var akhiran = putaran === 0 ? "" : " #" + String(putaran).padStart(4, "0");
    hasil[i] = { judul: asal.judul + akhiran, kunciCari: asal.kunciCari + akhiran };
  }
  hasil.sort(function (a, b) { return bandingkanKunci(a.kunciCari, b.kunciCari); });

  return { arrayUji: hasil, diperluas: true };
}

function buatDaftarTarget(skenario, arrayUji, jumlahUlang) {
  var n = arrayUji.length;
  var target = new Array(jumlahUlang);
  if (skenario === "best") return target.fill(arrayUji[Math.floor((n - 1) / 2)].kunciCari);
  if (skenario === "worst") return target.fill("zzzzzz__tidak_ada__" + n);
  for (var i = 0; i < jumlahUlang; i++) {
    target[i] = arrayUji[(i * 7919 + 104729) % n].kunciCari;
  }
  return target;
}

function ukurAlgoritma(daftarTarget, fn) {
  var totalLangkah = 0;
  var t0 = performance.now();
  for (var i = 0; i < daftarTarget.length; i++) {
    totalLangkah += fn(daftarTarget[i]).langkah;
  }
  var totalMs = performance.now() - t0;
  return {
    rataWaktuMs: totalMs / daftarTarget.length,
    rataLangkah: totalLangkah / daftarTarget.length
  };
}

function jalankanBenchmark(opsi) {
  if (!stateDataset.sudahDimuat || !stateDataset.dataTerurut.length) {
    throw new Error("Dataset belum dimuat. Unggah CSV pada Langkah 1 sebelum menjalankan benchmark.");
  }

  var mode = (opsi && opsi.mode) || "keduanya";
  var skenarioDipilih = (opsi && opsi.skenario) || "semua";
  var jumlahUlang = Math.min(50000, Math.max(1, parseInt(opsi && opsi.jumlahUlang, 10) || 500));

  var mentahUkuran = (opsi && Array.isArray(opsi.daftarUkuran) && opsi.daftarUkuran.length)
    ? opsi.daftarUkuran
    : [1, 10, 20, 50, 100, 500, 1000, 5000, 10000];
  var ukuranUnik = Array.from(new Set(mentahUkuran.map(Number).filter(function (v) {
    return Number.isInteger(v) && v >= 1;
  }))).sort(function (a, b) { return a - b; });

  if (!ukuranUnik.length) {
    throw new Error("Masukkan minimal satu ukuran n yang valid (bilangan bulat >= 1).");
  }

  var daftarSkenario = skenarioDipilih === "semua" ? ["best", "average", "worst"] : [skenarioDipilih];
  var hasilPerSkenario = {};
  var semuaBaris = [];
  var adaEkstrapolasi = false;

  for (var s = 0; s < daftarSkenario.length; s++) {
    var skenario = daftarSkenario[s];
    var barisSkenario = [];

    for (var k = 0; k < ukuranUnik.length; k++) {
      var n = ukuranUnik[k];
      var paket = siapkanArrayUkuran(n);
      var arr = paket.arrayUji;
      if (paket.diperluas) adaEkstrapolasi = true;

      var target = buatDaftarTarget(skenario, arr, jumlahUlang);
      binarySearchIteratif(arr, target[0]);
      binarySearchRekursif(arr, target[0], 0, n - 1, 0, 1);

      var iter = ukurAlgoritma(target, function (t) { return binarySearchIteratif(arr, t); });
      var rek = ukurAlgoritma(target, function (t) { return binarySearchRekursif(arr, t, 0, n - 1, 0, 1); });

      var baris = {
        skenario: skenario,
        n: n,
        batasTeoritis: hitungBatasTeoritis(n),
        langkahIteratif: iter.rataLangkah,
        langkahRekursif: rek.rataLangkah,
        waktuIteratifMs: iter.rataWaktuMs,
        waktuRekursifMs: rek.rataWaktuMs
      };
      barisSkenario.push(baris);
      semuaBaris.push(baris);
    }
    hasilPerSkenario[skenario] = barisSkenario;
  }

  var iterLebihCepat = 0;
  var totalIterMs = 0;
  var totalRekMs = 0;
  var totalLangkah = 0;

  for (var x = 0; x < semuaBaris.length; x++) {
    var b = semuaBaris[x];
    totalIterMs += b.waktuIteratifMs;
    totalRekMs += b.waktuRekursifMs;
    totalLangkah += b.langkahIteratif;
    if (b.waktuIteratifMs - b.waktuRekursifMs < -0.000001) iterLebihCepat++;
  }

  var rataIter = totalIterMs / semuaBaris.length;
  var rataRek = totalRekMs / semuaBaris.length;

  return {
    waktuDijalankan: new Date().toLocaleString("id-ID"),
    mode: mode,
    daftarSkenario: daftarSkenario,
    jumlahUlang: jumlahUlang,
    ukuranDatasetAsli: stateDataset.rawCount,
    adaEkstrapolasi: adaEkstrapolasi,
    hasilPerSkenario: hasilPerSkenario,
    ringkasan: {
      totalPengukuran: semuaBaris.length,
      rataWaktuIteratifMs: rataIter,
      rataWaktuRekursifMs: rataRek,
      rataLangkah: totalLangkah / semuaBaris.length,
      jumlahIterLebihCepat: iterLebihCepat,
      keunggulanIteratifPersen: rataRek > 0 ? ((rataRek - rataIter) / rataRek) * 100 : 0,
      nTerbesar: ukuranUnik[ukuranUnik.length - 1]
    }
  };
}

function buatContohCSVBerita(jumlahBaris) {
  var total = jumlahBaris || 5000;
  var kategori = ["Ekonomi", "Teknologi", "Pendidikan", "Nasional", "Sains", "Infrastruktur", "Kesehatan"];
  var topik = [
    "Transformasi Digital UMKM", "Pengembangan Infrastruktur Riset", "Inovasi Kecerdasan Buatan",
    "Kebijakan Energi Terbarukan", "Optimalisasi Jaringan Logistik", "Penguatan Literasi Data Mahasiswa"
  ];
  var kota = ["Bandung", "Jakarta", "Yogyakarta", "Surabaya", "Semarang", "Medan", "Makassar", "Malang"];

  var baris = ["id,judul,kategori,tanggal"];
  for (var i = 1; i <= total; i++) {
    var judul = topik[(i * 7) % topik.length] + " di " + kota[(i * 11) % kota.length] + " Edisi " + String(i).padStart(5, "0");
    var tgl = "2026-" + String(((i * 5) % 12) + 1).padStart(2, "0") + "-" + String((i % 28) + 1).padStart(2, "0");
    baris.push(i + ",\"" + judul + "\"," + kategori[(i * 3) % kategori.length] + "," + tgl);
  }
  return baris.join("\n");
}
