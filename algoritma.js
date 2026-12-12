"use strict";

/*
 * algoritma.js
 * Implementasi murni Binary Search Iteratif dan Rekursif (level atas, tanpa nested function, tanpa library pihak ketiga).
 */

function normalisasiKunci(nilai) {
  if (typeof nilai === "number") {
    return nilai;
  }
  if (nilai === null || nilai === undefined) {
    return "";
  }
  return String(nilai).trim().toLowerCase();
}

function ambilKunciItem(item) {
  if (item !== null && typeof item === "object") {
    if (item.kunciCari !== undefined) {
      return item.kunciCari;
    }
    if (item.judul !== undefined) {
      return normalisasiKunci(item.judul);
    }
    if (item.id !== undefined) {
      return item.id;
    }
  }
  return normalisasiKunci(item);
}

function bandingkanKunci(kunciA, kunciB) {
  if (typeof kunciA === "number" && typeof kunciB === "number") {
    if (kunciA === kunciB) {
      return 0;
    }
    return kunciA < kunciB ? -1 : 1;
  }
  var teksA = String(kunciA);
  var teksB = String(kunciB);
  if (teksA === teksB) {
    return 0;
  }
  return teksA < teksB ? -1 : 1;
}

function hitungBatasTeoritis(n) {
  if (!n || n <= 0) {
    return 0;
  }
  if (n === 1) {
    return 1;
  }
  return Math.ceil(Math.log2(n));
}

function hitungMaksPerbandingan(n) {
  if (!n || n <= 0) {
    return 0;
  }
  return Math.floor(Math.log2(n)) + 1;
}

function binarySearchIteratif(daftar, target) {
  if (!Array.isArray(daftar) || daftar.length === 0) {
    return {
      indeks: -1,
      ditemukan: false,
      langkah: 0,
      kedalamanMaks: 1
    };
  }

  var targetNormal = normalisasiKunci(target);
  var kiri = 0;
  var kanan = daftar.length - 1;
  var langkah = 0;

  while (kiri <= kanan) {
    var tengah = Math.floor((kiri + kanan) / 2);
    var kunciTengah = ambilKunciItem(daftar[tengah]);
    var hasilBanding = bandingkanKunci(kunciTengah, targetNormal);
    langkah = langkah + 1;

    if (hasilBanding === 0) {
      return {
        indeks: tengah,
        ditemukan: true,
        langkah: langkah,
        kedalamanMaks: 1
      };
    }

    if (hasilBanding < 0) {
      kiri = tengah + 1;
    } else {
      kanan = tengah - 1;
    }
  }

  return {
    indeks: -1,
    ditemukan: false,
    langkah: langkah,
    kedalamanMaks: 1
  };
}

function binarySearchRekursif(daftar, target, kiri, kanan, langkah, kedalaman) {
  if (!Array.isArray(daftar) || daftar.length === 0) {
    return {
      indeks: -1,
      ditemukan: false,
      langkah: 0,
      kedalamanMaks: 1
    };
  }

  var batasKiri = typeof kiri === "number" ? kiri : 0;
  var batasKanan = typeof kanan === "number" ? kanan : daftar.length - 1;
  var jumlahLangkah = typeof langkah === "number" ? langkah : 0;
  var tingkatKedalaman = typeof kedalaman === "number" ? kedalaman : 1;

  if (batasKiri > batasKanan) {
    return {
      indeks: -1,
      ditemukan: false,
      langkah: jumlahLangkah,
      kedalamanMaks: tingkatKedalaman
    };
  }

  var tengah = Math.floor((batasKiri + batasKanan) / 2);
  var targetNormal = normalisasiKunci(target);
  var kunciTengah = ambilKunciItem(daftar[tengah]);
  var hasilBanding = bandingkanKunci(kunciTengah, targetNormal);
  var langkahBaru = jumlahLangkah + 1;

  if (hasilBanding === 0) {
    return {
      indeks: tengah,
      ditemukan: true,
      langkah: langkahBaru,
      kedalamanMaks: tingkatKedalaman
    };
  }

  if (hasilBanding < 0) {
    return binarySearchRekursif(
      daftar,
      targetNormal,
      tengah + 1,
      batasKanan,
      langkahBaru,
      tingkatKedalaman + 1
    );
  }

  return binarySearchRekursif(
    daftar,
    targetNormal,
    batasKiri,
    tengah - 1,
    langkahBaru,
    tingkatKedalaman + 1
  );
}

function buatSalinanStack(stackAktif) {
  var salinan = [];
  for (var i = 0; i < stackAktif.length; i++) {
    var f = stackAktif[i];
    salinan.push({
      idFrame: f.idFrame,
      kedalaman: f.kedalaman,
      kiri: f.kiri,
      kanan: f.kanan,
      tengah: f.tengah,
      nilaiTengah: f.nilaiTengah,
      statusFrame: f.statusFrame
    });
  }
  return salinan;
}

function jejakBinarySearchRekursif(daftar, target, kiri, kanan, kedalaman, jejak, stackAktif, idCounter) {
  var daftarJejak = Array.isArray(jejak) ? jejak : [];
  var tumpukan = Array.isArray(stackAktif) ? stackAktif : [];
  var penghitung = idCounter && typeof idCounter.nilai === "number" ? idCounter : { nilai: 0 };

  if (!Array.isArray(daftar) || daftar.length === 0) {
    return {
      indeks: -1,
      ditemukan: false,
      langkah: 0,
      kedalamanMaks: 1,
      jejak: daftarJejak
    };
  }

  var batasKiri = typeof kiri === "number" ? kiri : 0;
  var batasKanan = typeof kanan === "number" ? kanan : daftar.length - 1;
  var tingkatKedalaman = typeof kedalaman === "number" ? kedalaman : 1;
  var targetNormal = normalisasiKunci(target);

  penghitung.nilai = penghitung.nilai + 1;
  var idFrameIni = penghitung.nilai;

  if (batasKiri > batasKanan) {
    var frameBasis = {
      idFrame: idFrameIni,
      kedalaman: tingkatKedalaman,
      kiri: batasKiri,
      kanan: batasKanan,
      tengah: -1,
      nilaiTengah: "-",
      statusFrame: "basis"
    };
    tumpukan.push(frameBasis);
    daftarJejak.push({
      nomorLangkah: daftarJejak.length + 1,
      aksi: "push",
      keputusan: "basis_kosong",
      idFrame: idFrameIni,
      kedalaman: tingkatKedalaman,
      kiri: batasKiri,
      kanan: batasKanan,
      tengah: -1,
      nilaiTengah: "-",
      keterangan: "Frame #" + idFrameIni + " dipanggil dengan kiri (" + batasKiri + ") > kanan (" + batasKanan + "). Basis rekursi tercapai, target tidak ditemukan.",
      stackSnapshot: buatSalinanStack(tumpukan)
    });

    tumpukan.pop();
    daftarJejak.push({
      nomorLangkah: daftarJejak.length + 1,
      aksi: "pop",
      keputusan: "kembali_tidak_ada",
      idFrame: idFrameIni,
      kedalaman: tingkatKedalaman,
      kiri: batasKiri,
      kanan: batasKanan,
      tengah: -1,
      nilaiTengah: "-",
      nilaiKembali: -1,
      keterangan: "Frame #" + idFrameIni + " selesai dan keluar (pop) dari call stack dengan mengembalikan indeks -1.",
      stackSnapshot: buatSalinanStack(tumpukan)
    });

    return {
      indeks: -1,
      ditemukan: false,
      langkah: 0,
      kedalamanMaks: tingkatKedalaman,
      jejak: daftarJejak
    };
  }

  var tengah = Math.floor((batasKiri + batasKanan) / 2);
  var itemTengah = daftar[tengah];
  var teksTengah = itemTengah && itemTengah.judul ? itemTengah.judul : String(ambilKunciItem(itemTengah));
  var kunciTengah = ambilKunciItem(itemTengah);
  var hasilBanding = bandingkanKunci(kunciTengah, targetNormal);

  var keputusan = "ditemukan";
  var teksKeputusan = "Nilai tengah cocok dengan target pada indeks " + tengah + ".";
  if (hasilBanding < 0) {
    keputusan = "ke_kanan";
    teksKeputusan = "Kunci tengah lebih kecil dari target; memanggil rekursi ke sub-array kanan [" + (tengah + 1) + " .. " + batasKanan + "].";
  } else if (hasilBanding > 0) {
    keputusan = "ke_kiri";
    teksKeputusan = "Kunci tengah lebih besar dari target; memanggil rekursi ke sub-array kiri [" + batasKiri + " .. " + (tengah - 1) + "].";
  }

  var frameIni = {
    idFrame: idFrameIni,
    kedalaman: tingkatKedalaman,
    kiri: batasKiri,
    kanan: batasKanan,
    tengah: tengah,
    nilaiTengah: teksTengah,
    statusFrame: keputusan
  };
  tumpukan.push(frameIni);

  daftarJejak.push({
    nomorLangkah: daftarJejak.length + 1,
    aksi: "push",
    keputusan: keputusan,
    idFrame: idFrameIni,
    kedalaman: tingkatKedalaman,
    kiri: batasKiri,
    kanan: batasKanan,
    tengah: tengah,
    nilaiTengah: teksTengah,
    keterangan: "Frame #" + idFrameIni + " masuk call stack (mid = " + tengah + "). " + teksKeputusan,
    stackSnapshot: buatSalinanStack(tumpukan)
  });

  var hasilAnak;
  if (hasilBanding === 0) {
    tumpukan.pop();
    daftarJejak.push({
      nomorLangkah: daftarJejak.length + 1,
      aksi: "pop",
      keputusan: "kembali_ditemukan",
      idFrame: idFrameIni,
      kedalaman: tingkatKedalaman,
      kiri: batasKiri,
      kanan: batasKanan,
      tengah: tengah,
      nilaiTengah: teksTengah,
      nilaiKembali: tengah,
      keterangan: "Frame #" + idFrameIni + " mengembalikan indeks " + tengah + " dan keluar (pop) dari call stack.",
      stackSnapshot: buatSalinanStack(tumpukan)
    });
    return {
      indeks: tengah,
      ditemukan: true,
      langkah: 1,
      kedalamanMaks: tingkatKedalaman,
      jejak: daftarJejak
    };
  }

  if (hasilBanding < 0) {
    hasilAnak = jejakBinarySearchRekursif(
      daftar,
      targetNormal,
      tengah + 1,
      batasKanan,
      tingkatKedalaman + 1,
      daftarJejak,
      tumpukan,
      penghitung
    );
  } else {
    hasilAnak = jejakBinarySearchRekursif(
      daftar,
      targetNormal,
      batasKiri,
      tengah - 1,
      tingkatKedalaman + 1,
      daftarJejak,
      tumpukan,
      penghitung
    );
  }

  tumpukan.pop();
  daftarJejak.push({
    nomorLangkah: daftarJejak.length + 1,
    aksi: "pop",
    keputusan: hasilAnak.ditemukan ? "kembali_ditemukan" : "kembali_tidak_ada",
    idFrame: idFrameIni,
    kedalaman: tingkatKedalaman,
    kiri: batasKiri,
    kanan: batasKanan,
    tengah: tengah,
    nilaiTengah: teksTengah,
    nilaiKembali: hasilAnak.indeks,
    keterangan: "Frame #" + idFrameIni + " meneruskan hasil indeks " + hasilAnak.indeks + " ke pemanggilnya dan keluar (pop).",
    stackSnapshot: buatSalinanStack(tumpukan)
  });

  return {
    indeks: hasilAnak.indeks,
    ditemukan: hasilAnak.ditemukan,
    langkah: 1 + hasilAnak.langkah,
    kedalamanMaks: hasilAnak.kedalamanMaks,
    jejak: daftarJejak
  };
}
