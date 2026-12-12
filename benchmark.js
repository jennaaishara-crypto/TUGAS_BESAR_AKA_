"use strict";

/*
 * benchmark.js
 * Parser CSV, pemuatan dataset terurut, demo pencarian interaktif,
 * dan mesin benchmark Iteratif vs Rekursif (Best, Average, Worst Case).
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

function deteksiPemisahCSV(teks) {
  var barisPertama = "";
  var dalamKutip = false;
  for (var i = 0; i < teks.length; i++) {
    var ch = teks.charAt(i);
    if (ch === "\"") {
      dalamKutip = !dalamKutip;
    } else if ((ch === "\n" || ch === "\r") && !dalamKutip) {
      if (barisPertama.trim().length > 0) {
        break;
      }
    } else {
      barisPertama += ch;
    }
  }

  var jumlahKoma = 0;
  var jumlahTitikKoma = 0;
  var jumlahTab = 0;
  dalamKutip = false;

  for (var j = 0; j < barisPertama.length; j++) {
    var c = barisPertama.charAt(j);
    if (c === "\"") {
      dalamKutip = !dalamKutip;
    } else if (!dalamKutip) {
      if (c === ",") jumlahKoma++;
      else if (c === ";") jumlahTitikKoma++;
      else if (c === "\t") jumlahTab++;
    }
  }

  if (jumlahTitikKoma > jumlahKoma && jumlahTitikKoma >= jumlahTab) {
    return ";";
  }
  if (jumlahTab > jumlahKoma && jumlahTab > jumlahTitikKoma) {
    return "\t";
  }
  return ",";
}

function parseCSV(teksCSV) {
  if (typeof teksCSV !== "string" || teksCSV.trim().length === 0) {
    return { header: [], baris: [] };
  }

  var bersih = teksCSV;
  if (bersih.charCodeAt(0) === 0xfeff) {
    bersih = bersih.slice(1);
  }

  var pemisah = deteksiPemisahCSV(bersih);
  var semuaBaris = [];
  var barisSaatIni = [];
  var kolomSaatIni = "";
  var dalamKutip = false;

  for (var i = 0; i < bersih.length; i++) {
    var ch = bersih.charAt(i);
    var lanjut = bersih.charAt(i + 1);

    if (dalamKutip) {
      if (ch === "\"") {
        if (lanjut === "\"") {
          kolomSaatIni += "\"";
          i++;
        } else {
          dalamKutip = false;
        }
      } else {
        kolomSaatIni += ch;
      }
    } else {
      if (ch === "\"") {
        dalamKutip = true;
      } else if (ch === pemisah) {
        barisSaatIni.push(kolomSaatIni.trim());
        kolomSaatIni = "";
      } else if (ch === "\r") {
        if (lanjut === "\n") {
          i++;
        }
        barisSaatIni.push(kolomSaatIni.trim());
        if (barisSaatIni.some(function (sel) { return sel.length > 0; })) {
          semuaBaris.push(barisSaatIni);
        }
        barisSaatIni = [];
        kolomSaatIni = "";
      } else if (ch === "\n") {
        barisSaatIni.push(kolomSaatIni.trim());
        if (barisSaatIni.some(function (sel) { return sel.length > 0; })) {
          semuaBaris.push(barisSaatIni);
        }
        barisSaatIni = [];
        kolomSaatIni = "";
      } else {
        kolomSaatIni += ch;
      }
    }
  }

  if (kolomSaatIni.length > 0 || barisSaatIni.length > 0) {
    barisSaatIni.push(kolomSaatIni.trim());
    if (barisSaatIni.some(function (sel) { return sel.length > 0; })) {
      semuaBaris.push(barisSaatIni);
    }
  }

  if (semuaBaris.length === 0) {
    return { header: [], baris: [] };
  }

  var barisAwal = semuaBaris[0];
  var kataHeaderUmum = [
    "id", "judul", "title", "headline", "berita", "nama", "name",
    "kategori", "category", "tanggal", "date", "sumber", "source", "url", "link", "isi", "content"
  ];
  var terdeteksiHeader = barisAwal.some(function (kolom) {
    var k = kolom.toLowerCase().replace(/[^a-z0-9_]/g, "");
    return kataHeaderUmum.indexOf(k) !== -1;
  });

  if (terdeteksiHeader || semuaBaris.length > 1) {
    var header = barisAwal.map(function (h, idx) {
      return h && h.length > 0 ? h : "kolom_" + (idx + 1);
    });
    var isiBaris = terdeteksiHeader ? semuaBaris.slice(1) : semuaBaris;
    if (!terdeteksiHeader) {
      header = barisAwal.map(function (_, idx) {
        return idx === 0 ? "judul" : "kolom_" + (idx + 1);
      });
    }
    return { header: header, baris: isiBaris };
  }

  return {
    header: ["judul"],
    baris: semuaBaris
  };
}

function cariIndeksKolom(header, kandidatNama) {
  for (var i = 0; i < header.length; i++) {
    var norm = header[i].toLowerCase().replace(/[^a-z0-9]/g, "");
    for (var j = 0; j < kandidatNama.length; j++) {
      if (norm === kandidatNama[j] || norm.indexOf(kandidatNama[j]) !== -1) {
        return i;
      }
    }
  }
  return -1;
}

function pilihKolomUtama(header, baris) {
  var idxJudul = cariIndeksKolom(header, [
    "judul", "title", "headline", "berita", "nama", "name", "topik", "subject"
  ]);
  if (idxJudul !== -1) {
    return idxJudul;
  }

  if (header.length === 1) {
    return 0;
  }

  var sampleLimit = Math.min(baris.length, 50);
  var panjangRata = new Array(header.length).fill(0);
  var hanyaAngka = new Array(header.length).fill(true);

  for (var r = 0; r < sampleLimit; r++) {
    for (var c = 0; c < header.length; c++) {
      var val = (baris[r][c] || "").trim();
      panjangRata[c] += val.length;
      if (val.length > 0 && !/^\d+$/.test(val)) {
        hanyaAngka[c] = false;
      }
    }
  }

  var terbaik = 0;
  var skorTerbaik = -1;
  for (var col = 0; col < header.length; col++) {
    var skor = panjangRata[col] + (hanyaAngka[col] ? -1000 : 100);
    if (skor > skorTerbaik) {
      skorTerbaik = skor;
      terbaik = col;
    }
  }
  return terbaik;
}

function muatData(teksCSV, namaFile) {
  var hasilParse = parseCSV(teksCSV);
  if (!hasilParse.baris || hasilParse.baris.length === 0) {
    throw new Error("File CSV kosong atau tidak memiliki baris data yang valid.");
  }

  var header = hasilParse.header;
  var baris = hasilParse.baris;
  var idxJudul = pilihKolomUtama(header, baris);
  var idxId = cariIndeksKolom(header, ["id", "kode", "no", "nomor"]);
  var idxKategori = cariIndeksKolom(header, ["kategori", "category", "topik", "rubrik", "tag"]);
  var idxTanggal = cariIndeksKolom(header, ["tanggal", "date", "waktu", "published"]);

  var daftarBersih = [];
  for (var i = 0; i < baris.length; i++) {
    var row = baris[i];
    var nilaiJudul = (row[idxJudul] || "").trim();
    if (!nilaiJudul) {
      continue;
    }

    var idItem = idxId !== -1 && row[idxId] ? row[idxId].trim() : String(i + 1);
    var kategoriItem = idxKategori !== -1 && row[idxKategori] ? row[idxKategori].trim() : "Umum";
    var tanggalItem = idxTanggal !== -1 && row[idxTanggal] ? row[idxTanggal].trim() : "-";

    daftarBersih.push({
      indeksAsli: i + 1,
      id: idItem,
      judul: nilaiJudul,
      kategori: kategoriItem,
      tanggal: tanggalItem,
      kunciCari: normalisasiKunci(nilaiJudul)
    });
  }

  if (daftarBersih.length === 0) {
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

  var contoh = [];
  if (daftarBersih.length > 0) {
    contoh.push(daftarBersih[0].judul);
    if (daftarBersih.length > 2) {
      contoh.push(daftarBersih[Math.floor(daftarBersih.length / 2)].judul);
    }
    if (daftarBersih.length > 1) {
      contoh.push(daftarBersih[daftarBersih.length - 1].judul);
    }
  }

  return {
    ok: true,
    namaFile: stateDataset.namaFile,
    jumlah: daftarBersih.length,
    kolomKunci: stateDataset.kolomKunci,
    batasTeoritis: stateDataset.batasTeoritis,
    maksPerbandingan: stateDataset.maksPerbandingan,
    contohKunci: contoh
  };
}

function cariBeritaDemo(kueri, modeDemo) {
  if (!stateDataset.sudahDimuat || stateDataset.dataTerurut.length === 0) {
    throw new Error("Dataset belum dimuat. Silakan unggah file CSV terlebih dahulu.");
  }

  var target = (kueri || "").trim();
  if (!target) {
    throw new Error("Masukkan judul atau kata kunci pencarian terlebih dahulu.");
  }

  var mode = modeDemo || "keduanya";
  var daftar = stateDataset.dataTerurut;
  var n = daftar.length;
  var ulangUkur = 200;

  var hasilIteratif = null;
  var hasilRekursif = null;
  var jejakRekursif = null;

  if (mode === "keduanya" || mode === "iteratif") {
    hasilIteratif = binarySearchIteratif(daftar, target);
    var t0 = performance.now();
    for (var i = 0; i < ulangUkur; i++) {
      binarySearchIteratif(daftar, target);
    }
    var t1 = performance.now();
    hasilIteratif.waktuMs = (t1 - t0) / ulangUkur;
  }

  if (mode === "keduanya" || mode === "rekursif") {
    hasilRekursif = binarySearchRekursif(daftar, target, 0, n - 1, 0, 1);
    var t2 = performance.now();
    for (var j = 0; j < ulangUkur; j++) {
      binarySearchRekursif(daftar, target, 0, n - 1, 0, 1);
    }
    var t3 = performance.now();
    hasilRekursif.waktuMs = (t3 - t2) / ulangUkur;
    var hasilJejak = jejakBinarySearchRekursif(daftar, target, 0, n - 1, 1, [], [], { nilai: 0 });
    jejakRekursif = hasilJejak.jejak;
  }

  var hasilUtama = hasilIteratif || hasilRekursif;
  var itemDitemukan = hasilUtama.ditemukan ? daftar[hasilUtama.indeks] : null;

  return {
    kueri: target,
    mode: mode,
    n: n,
    kolomKunci: stateDataset.kolomKunci,
    batasTeoritis: hitungBatasTeoritis(n),
    maksPerbandingan: hitungMaksPerbandingan(n),
    ditemukan: hasilUtama.ditemukan,
    indeks: hasilUtama.indeks,
    item: itemDitemukan,
    iteratif: hasilIteratif,
    rekursif: hasilRekursif,
    jejakRekursif: jejakRekursif
  };
}

function siapkanArrayUkuran(n) {
  var sumber = stateDataset.dataTerurut;
  var panjangSumber = sumber.length;

  if (n <= panjangSumber) {
    return {
      arrayUji: sumber.slice(0, n),
      diperluas: false
    };
  }

  var hasil = new Array(n);
  var rasio = Math.ceil(n / panjangSumber);
  var terisi = 0;

  for (var i = 0; i < panjangSumber && terisi < n; i++) {
    var itemAsli = sumber[i];
    for (var sub = 0; sub < rasio && terisi < n; sub++) {
      var akhiran = sub === 0 ? "" : " #" + String(sub).padStart(4, "0");
      hasil[terisi] = {
        judul: itemAsli.judul + akhiran,
        kunciCari: itemAsli.kunciCari + akhiran
      };
      terisi++;
    }
  }

  hasil.sort(function (a, b) {
    return bandingkanKunci(a.kunciCari, b.kunciCari);
  });

  return {
    arrayUji: hasil,
    diperluas: true
  };
}

function jalankanBenchmark(opsi) {
  if (!stateDataset.sudahDimuat || stateDataset.dataTerurut.length === 0) {
    throw new Error("Dataset belum dimuat. Unggah CSV pada Langkah 1 sebelum menjalankan benchmark.");
  }

  var mode = (opsi && opsi.mode) || "keduanya";
  var skenarioDipilih = (opsi && opsi.skenario) || "semua";
  var jumlahUlang = parseInt(opsi && opsi.jumlahUlang, 10);
  if (isNaN(jumlahUlang) || jumlahUlang < 1) {
    jumlahUlang = 500;
  }
  if (jumlahUlang > 50000) {
    jumlahUlang = 50000;
  }

  var daftarUkuran = (opsi && Array.isArray(opsi.daftarUkuran) && opsi.daftarUkuran.length > 0)
    ? opsi.daftarUkuran
    : [1, 10, 20, 50, 100, 500, 1000, 5000, 10000];

  var ukuranUnik = [];
  for (var u = 0; u < daftarUkuran.length; u++) {
    var val = parseInt(daftarUkuran[u], 10);
    if (!isNaN(val) && val >= 1 && ukuranUnik.indexOf(val) === -1) {
      ukuranUnik.push(val);
    }
  }
  ukuranUnik.sort(function (a, b) { return a - b; });

  if (ukuranUnik.length === 0) {
    throw new Error("Masukkan minimal satu ukuran n yang valid (bilangan bulat >= 1).");
  }

  var daftarSkenario = skenarioDipilih === "semua"
    ? ["best", "average", "worst"]
    : [skenarioDipilih];

  var hasilPerSkenario = {};
  var semuaBaris = [];
  var adaEkstrapolasi = false;

  for (var s = 0; s < daftarSkenario.length; s++) {
    var skenario = daftarSkenario[s];
    var barisSkenario = [];

    for (var k = 0; k < ukuranUnik.length; k++) {
      var n = ukuranUnik[k];
      var paket = siapkanArrayUkuran(n);
      var arrayUji = paket.arrayUji;
      if (paket.diperluas) {
        adaEkstrapolasi = true;
      }

      var daftarTarget = new Array(jumlahUlang);
      if (skenario === "best") {
        var indeksTengah = Math.floor((n - 1) / 2);
        var targetBest = arrayUji[indeksTengah].kunciCari;
        for (var b = 0; b < jumlahUlang; b++) {
          daftarTarget[b] = targetBest;
        }
      } else if (skenario === "worst") {
        var targetWorst = "zzzzzz__tidak_ada_di_dataset__" + n;
        for (var w = 0; w < jumlahUlang; w++) {
          daftarTarget[w] = targetWorst;
        }
      } else {
        for (var a = 0; a < jumlahUlang; a++) {
          var idxAcak = (a * 7919 + 104729) % n;
          daftarTarget[a] = arrayUji[idxAcak].kunciCari;
        }
      }

      // Warm-up singkat agar mesin JS stabil
      binarySearchIteratif(arrayUji, daftarTarget[0]);
      binarySearchRekursif(arrayUji, daftarTarget[0], 0, n - 1, 0, 1);

      var totalLangkahIter = 0;
      var tMulaiIter = performance.now();
      for (var r1 = 0; r1 < jumlahUlang; r1++) {
        var resIter = binarySearchIteratif(arrayUji, daftarTarget[r1]);
        totalLangkahIter += resIter.langkah;
      }
      var tSelesaiIter = performance.now();

      var totalLangkahRek = 0;
      var totalKedalamanRek = 0;
      var tMulaiRek = performance.now();
      for (var r2 = 0; r2 < jumlahUlang; r2++) {
        var resRek = binarySearchRekursif(arrayUji, daftarTarget[r2], 0, n - 1, 0, 1);
        totalLangkahRek += resRek.langkah;
        totalKedalamanRek += resRek.kedalamanMaks;
      }
      var tSelesaiRek = performance.now();

      var totalWaktuIterMs = tSelesaiIter - tMulaiIter;
      var totalWaktuRekMs = tSelesaiRek - tMulaiRek;
      var waktuIterMs = totalWaktuIterMs / jumlahUlang;
      var waktuRekMs = totalWaktuRekMs / jumlahUlang;
      var langkahIter = totalLangkahIter / jumlahUlang;
      var langkahRek = totalLangkahRek / jumlahUlang;
      var kedalamanRek = totalKedalamanRek / jumlahUlang;
      var selisihMs = waktuIterMs - waktuRekMs;

      var barisObj = {
        skenario: skenario,
        n: n,
        diperluas: paket.diperluas,
        batasTeoritis: hitungBatasTeoritis(n),
        maksTeoritis: hitungMaksPerbandingan(n),
        langkahIteratif: langkahIter,
        langkahRekursif: langkahRek,
        kedalamanIteratif: 1,
        kedalamanRekursif: kedalamanRek,
        waktuIteratifMs: waktuIterMs,
        waktuRekursifMs: waktuRekMs,
        totalWaktuIteratifMs: totalWaktuIterMs,
        totalWaktuRekursifMs: totalWaktuRekMs,
        selisihWaktuMs: selisihMs
      };

      barisSkenario.push(barisObj);
      semuaBaris.push(barisObj);
    }

    hasilPerSkenario[skenario] = barisSkenario;
  }

  var jumlahIterLebihCepat = 0;
  var jumlahRekLebihCepat = 0;
  var akumulasiIterMs = 0;
  var akumulasiRekMs = 0;
  var akumulasiLangkah = 0;

  for (var x = 0; x < semuaBaris.length; x++) {
    var row = semuaBaris[x];
    akumulasiIterMs += row.waktuIteratifMs;
    akumulasiRekMs += row.waktuRekursifMs;
    akumulasiLangkah += row.langkahIteratif;
    if (row.selisihWaktuMs < -0.000001) {
      jumlahIterLebihCepat++;
    } else if (row.selisihWaktuMs > 0.000001) {
      jumlahRekLebihCepat++;
    }
  }

  var rataIterMs = akumulasiIterMs / semuaBaris.length;
  var rataRekMs = akumulasiRekMs / semuaBaris.length;
  var selisihPersen = rataRekMs > 0
    ? ((rataRekMs - rataIterMs) / rataRekMs) * 100
    : 0;

  return {
    waktuDijalankan: new Date().toLocaleString("id-ID"),
    mode: mode,
    skenarioDipilih: skenarioDipilih,
    daftarSkenario: daftarSkenario,
    daftarUkuran: ukuranUnik,
    jumlahUlang: jumlahUlang,
    ukuranDatasetAsli: stateDataset.rawCount,
    adaEkstrapolasi: adaEkstrapolasi,
    hasilPerSkenario: hasilPerSkenario,
    semuaBaris: semuaBaris,
    ringkasan: {
      totalPengukuran: semuaBaris.length,
      rataWaktuIteratifMs: rataIterMs,
      rataWaktuRekursifMs: rataRekMs,
      rataLangkah: akumulasiLangkah / semuaBaris.length,
      jumlahIterLebihCepat: jumlahIterLebihCepat,
      jumlahRekLebihCepat: jumlahRekLebihCepat,
      keunggulanIteratifPersen: selisihPersen,
      nTerbesar: ukuranUnik[ukuranUnik.length - 1]
    }
  };
}

function buatContohCSVBerita(jumlahBaris) {
  var total = jumlahBaris || 5000;
  var kategoriDaftar = ["Ekonomi", "Teknologi", "Pendidikan", "Nasional", "Sains", "Infrastruktur", "Kesehatan"];
  var topikDaftar = [
    "Transformasi Digital UMKM",
    "Pengembangan Infrastruktur Riset",
    "Inovasi Kecerdasan Buatan",
    "Kebijakan Energi Terbarukan",
    "Optimalisasi Jaringan Logistik",
    "Penguatan Literasi Data Mahasiswa",
    "Modernisasi Sistem Transportasi Publik",
    "Ekspor Komoditas Industri Kreatif",
    "Keamanan Siber Sektor Akademik",
    "Efisiensi Komputasi Skala Besar"
  ];
  var kotaDaftar = ["Bandung", "Jakarta", "Yogyakarta", "Surabaya", "Semarang", "Medan", "Makassar", "Malang"];

  var baris = ["id,judul,kategori,tanggal"];
  for (var i = 1; i <= total; i++) {
    var topik = topikDaftar[(i * 7) % topikDaftar.length];
    var kota = kotaDaftar[(i * 11) % kotaDaftar.length];
    var kategori = kategoriDaftar[(i * 3) % kategoriDaftar.length];
    var hari = String((i % 28) + 1).padStart(2, "0");
    var bulan = String(((i * 5) % 12) + 1).padStart(2, "0");
    var judul = topik + " di " + kota + " Edisi " + String(i).padStart(5, "0");
    baris.push(i + ",\"" + judul + "\"," + kategori + ",2026-" + bulan + "-" + hari);
  }
  return baris.join("\n");
}
