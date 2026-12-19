"use strict";

/*
 * algoritma.js
 * Implementasi murni Binary Search Iteratif dan Rekursif.
 */

function normalisasiKunci(nilai) {
  if (typeof nilai === "number") return nilai;
  if (nilai == null) return "";
  return String(nilai).trim().toLowerCase();
}

function bandingkanKunci(kunciA, kunciB) {
  var keduaAngka = typeof kunciA === "number" && typeof kunciB === "number";
  var a = keduaAngka ? kunciA : String(kunciA);
  var b = keduaAngka ? kunciB : String(kunciB);
  return a === b ? 0 : a < b ? -1 : 1;
}

function hitungBatasTeoritis(n) {
  if (!n || n <= 0) return 0;
  return n === 1 ? 1 : Math.ceil(Math.log2(n));
}

function hitungMaksPerbandingan(n) {
  return !n || n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1;
}

function binarySearchIteratif(daftar, target) {
  var kiri = 0;
  var kanan = daftar.length - 1;
  var langkah = 0;

  while (kiri <= kanan) {
    var tengah = Math.floor((kiri + kanan) / 2);
    var nilaiTengah = daftar[tengah].kunciCari;
    langkah++;

    if (nilaiTengah === target) {
      return { indeks: tengah, ditemukan: true, langkah: langkah, kedalamanMaks: 1 };
    }
    if (nilaiTengah < target) {
      kiri = tengah + 1;
    } else {
      kanan = tengah - 1;
    }
  }

  return { indeks: -1, ditemukan: false, langkah: langkah, kedalamanMaks: 1 };
}

function binarySearchRekursif(daftar, target, kiri = 0, kanan = daftar.length - 1, langkah = 0, kedalaman = 1) {
  if (kiri > kanan) {
    return { indeks: -1, ditemukan: false, langkah: langkah, kedalamanMaks: kedalaman };
  }

  var tengah = Math.floor((kiri + kanan) / 2);
  var nilaiTengah = daftar[tengah].kunciCari;
  langkah++;

  if (nilaiTengah === target) {
    return { indeks: tengah, ditemukan: true, langkah: langkah, kedalamanMaks: kedalaman };
  }
  if (nilaiTengah < target) {
    return binarySearchRekursif(daftar, target, tengah + 1, kanan, langkah, kedalaman + 1);
  }
  return binarySearchRekursif(daftar, target, kiri, tengah - 1, langkah, kedalaman + 1);
}
