"use strict";

/*
 * ui.js
 * Pengendali antarmuka editorial workbench, dark mode berbasis variabel JS,
 * stepper 3 tahap, visualisasi Chart.js per skenario, ekspor PNG berlatar putih,
 * dan generator ringkasan laporan LMS.
 */

var modeGelap = false;
var instansiGrafik = [];
var hasilBenchmarkTerakhir = null;
var petaGrafikAktif = {};
var stateStackViz = {
  jejak: [],
  indeks: 0,
  timer: null
};

var konfigurasiTemaJS = {
  terang: {
    "--bg-canvas": "#FBF9F5",
    "--bg-surface": "#FFFFFF",
    "--bg-inset": "#F4F0E8",
    "--bg-hover": "#EFEAE0",
    "--border-hairline": "#E2DDD2",
    "--border-strong": "#C9C2B4",
    "--text-primary": "#1C1917",
    "--text-secondary": "#57534E",
    "--text-muted": "#78716C",
    "--iteratif-color": "#1D4ED8",
    "--iteratif-soft": "rgba(29, 78, 216, 0.09)",
    "--iteratif-border": "rgba(29, 78, 216, 0.28)",
    "--rekursif-color": "#DC2626",
    "--rekursif-accent": "#EA580C",
    "--rekursif-soft": "rgba(220, 38, 38, 0.09)",
    "--rekursif-border": "rgba(220, 38, 38, 0.28)",
    "--status-info-bg": "#EFF6FF",
    "--status-info-text": "#1E40AF",
    "--status-info-border": "#BFDBFE",
    "--status-loading-bg": "#FFFBEB",
    "--status-loading-text": "#92400E",
    "--status-loading-border": "#FDE68A",
    "--status-sukses-bg": "#ECFDF5",
    "--status-sukses-text": "#065F46",
    "--status-sukses-border": "#A7F3D0",
    "--status-error-bg": "#FEF2F2",
    "--status-error-text": "#991B1B",
    "--status-error-border": "#FECACA",
    "--diff-faster-iter": "#1D4ED8",
    "--diff-faster-rek": "#DC2626"
  },
  gelap: {
    "--bg-canvas": "#0F141B",
    "--bg-surface": "#161D27",
    "--bg-inset": "#1E2734",
    "--bg-hover": "#253041",
    "--border-hairline": "#2A3544",
    "--border-strong": "#3B4A5E",
    "--text-primary": "#F3F4F6",
    "--text-secondary": "#CBD5E1",
    "--text-muted": "#94A3B8",
    "--iteratif-color": "#60A5FA",
    "--iteratif-soft": "rgba(96, 165, 250, 0.14)",
    "--iteratif-border": "rgba(96, 165, 250, 0.35)",
    "--rekursif-color": "#FB7185",
    "--rekursif-accent": "#FB923C",
    "--rekursif-soft": "rgba(251, 113, 133, 0.14)",
    "--rekursif-border": "rgba(251, 113, 133, 0.35)",
    "--status-info-bg": "#172554",
    "--status-info-text": "#BFDBFE",
    "--status-info-border": "#1E3A8A",
    "--status-loading-bg": "#451A03",
    "--status-loading-text": "#FDE68A",
    "--status-loading-border": "#78350F",
    "--status-sukses-bg": "#064E3B",
    "--status-sukses-text": "#A7F3D0",
    "--status-sukses-border": "#065F46",
    "--status-error-bg": "#450A0A",
    "--status-error-text": "#FECACA",
    "--status-error-border": "#7F1D1D",
    "--diff-faster-iter": "#60A5FA",
    "--diff-faster-rek": "#FB923C"
  }
};

function ambilElemen(id) {
  return document.getElementById(id);
}

function escapeHTML(teks) {
  return String(teks)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatAngka(nilai, desimal) {
  if (typeof nilai !== "number" || isNaN(nilai)) {
    return "-";
  }
  return nilai.toFixed(typeof desimal === "number" ? desimal : 4);
}

function terapkanTemaJS(gunakanGelap) {
  modeGelap = Boolean(gunakanGelap);
  var palet = modeGelap ? konfigurasiTemaJS.gelap : konfigurasiTemaJS.terang;
  var rootStyle = document.documentElement.style;
  var kunci = Object.keys(palet);

  for (var i = 0; i < kunci.length; i++) {
    rootStyle.setProperty(kunci[i], palet[kunci[i]]);
  }

  document.documentElement.setAttribute("data-theme", modeGelap ? "dark" : "light");

  var tombolTema = ambilElemen("tombolTema");
  var ikonTema = ambilElemen("ikonTema");
  var teksTema = ambilElemen("teksTema");
  if (tombolTema && ikonTema && teksTema) {
    tombolTema.setAttribute("aria-pressed", modeGelap ? "true" : "false");
    ikonTema.textContent = modeGelap ? "☀" : "☾";
    teksTema.textContent = modeGelap ? "Mode Terang" : "Mode Gelap";
  }

  try {
    localStorage.setItem("aka_bs_tema_gelap", modeGelap ? "1" : "0");
  } catch (e) {
    // Abaikan jika penyimpanan lokal dibatasi pada protokol file://
  }

  if (hasilBenchmarkTerakhir) {
    renderHasilBenchmark(hasilBenchmarkTerakhir);
  }
}

function aturStatus(tipe, pesan) {
  var elStatus = ambilElemen("status");
  if (!elStatus) {
    return;
  }

  var labelMap = {
    info: "INFO",
    loading: "MEMUAT",
    sukses: "SUKSES",
    error: "GALAT"
  };

  elStatus.className = "status-alert status-" + (labelMap[tipe] ? tipe : "info");
  elStatus.innerHTML =
    '<span class="status-badge-label">' +
    (labelMap[tipe] || "INFO") +
    "</span><span>" +
    escapeHTML(pesan) +
    "</span>";
}

function perbaruiStepper(tahapAktif, sudahDataset, sudahBenchmark) {
  var step1 = ambilElemen("step-1");
  var step2 = ambilElemen("step-2");
  var step3 = ambilElemen("step-3");
  if (!step1 || !step2 || !step3) {
    return;
  }

  step1.className = "step-item " + (sudahDataset ? "step-done" : "step-active");

  if (!sudahDataset) {
    step2.className = "step-item step-locked";
    step3.className = "step-item step-locked";
    return;
  }

  step2.className = "step-item " + (tahapAktif === 2 ? "step-active" : "step-done");
  step3.className =
    "step-item " +
    (sudahBenchmark ? "step-done" : tahapAktif === 3 ? "step-active" : "");
}

function perbaruiKunciPanel(terbuka) {
  var panelDemo = ambilElemen("panel-demo");
  var panelBench = ambilElemen("panel-benchmark");
  var kunciDemo = ambilElemen("kunciDemo");
  var kunciBenchmark = ambilElemen("kunciBenchmark");

  var idKontrol = [
    "inputCari",
    "modeDemo",
    "tombolAcak",
    "tombolCari",
    "pilihMode",
    "pilihSkenario",
    "inputUkuran",
    "inputUlang",
    "tombolJalan"
  ];

  for (var i = 0; i < idKontrol.length; i++) {
    var el = ambilElemen(idKontrol[i]);
    if (el) {
      el.disabled = !terbuka;
    }
  }

  if (panelDemo) {
    panelDemo.classList.toggle("panel-terkunci", !terbuka);
    panelDemo.setAttribute("aria-disabled", terbuka ? "false" : "true");
  }
  if (panelBench) {
    panelBench.classList.toggle("panel-terkunci", !terbuka);
    panelBench.setAttribute("aria-disabled", terbuka ? "false" : "true");
  }
  if (kunciDemo) {
    kunciDemo.classList.toggle("hidden", terbuka);
  }
  if (kunciBenchmark) {
    kunciBenchmark.classList.toggle("hidden", terbuka);
  }
}

function tampilkanInfoDataset(ringkasan) {
  var elInfo = ambilElemen("infoMaks");
  if (!elInfo) {
    return;
  }

  var contohHTML = "";
  if (ringkasan.contohKunci && ringkasan.contohKunci.length > 0) {
    contohHTML =
      '<div style="margin-top: 10px; font-size: 12.5px; color: var(--text-muted);">' +
      "Contoh kunci pencarian: <strong>" +
      ringkasan.contohKunci.map(escapeHTML).join("</strong> · <strong>") +
      "</strong></div>";
  }

  elInfo.innerHTML =
    '<div class="info-maks-grid">' +
    '<div class="info-maks-item"><span>Jumlah Data Terurut (n maks)</span><strong>' +
    ringkasan.jumlah.toLocaleString("id-ID") +
    " baris</strong></div>" +
    '<div class="info-maks-item"><span>Kolom Kunci Pencarian</span><strong>' +
    escapeHTML(ringkasan.kolomKunci) +
    "</strong></div>" +
    '<div class="info-maks-item"><span>Batas Teoritis ⌈log₂ n⌉</span><strong>' +
    ringkasan.batasTeoritis +
    " langkah</strong></div>" +
    '<div class="info-maks-item"><span>Maks. Perbandingan ⌊log₂ n⌋ + 1</span><strong>' +
    ringkasan.maksPerbandingan +
    " langkah</strong></div>" +
    "</div>" +
    contohHTML;

  elInfo.classList.remove("hidden");
}

function prosesTeksCSV(teksCSV, namaFile) {
  aturStatus("loading", "Membaca dan mengurutkan dataset CSV (" + namaFile + ")...");

  setTimeout(function () {
    try {
      var ringkasan = muatData(teksCSV, namaFile);
      tampilkanInfoDataset(ringkasan);
      perbaruiKunciPanel(true);
      perbaruiStepper(2, true, Boolean(hasilBenchmarkTerakhir));
      aturStatus(
        "sukses",
        'Dataset "' +
          ringkasan.namaFile +
          '" berhasil dimuat dan diurutkan (' +
          ringkasan.jumlah.toLocaleString("id-ID") +
          " baris). Panel Demo & Benchmark kini aktif."
      );
    } catch (err) {
      aturStatus("error", err && err.message ? err.message : "Gagal memproses berkas CSV.");
    }
  }, 30);
}

function tanganiBerkasCSV(file) {
  if (!file) {
    return;
  }
  if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
    aturStatus("error", "Format berkas tidak didukung. Harap pilih berkas berekstensi .csv.");
    return;
  }

  aturStatus("loading", "Membaca berkas " + file.name + "...");
  var reader = new FileReader();
  reader.onload = function (ev) {
    var isi = ev && ev.target ? ev.target.result : "";
    prosesTeksCSV(isi, file.name);
  };
  reader.onerror = function () {
    aturStatus("error", "Terjadi galat saat membaca berkas dari disk.");
  };
  reader.readAsText(file, "UTF-8");
}

function renderHasilDemo(data) {
  var wadah = ambilElemen("hasilDemo");
  if (!wadah) {
    return;
  }

  var badgeHTML = data.ditemukan
    ? '<span class="demo-badge demo-badge-found">✓ Ditemukan pada indeks [' + data.indeks + "]</span>"
    : '<span class="demo-badge demo-badge-missing">✕ Tidak ditemukan (indeks -1)</span>';

  var detailItemHTML = "";
  if (data.ditemukan && data.item) {
    detailItemHTML =
      '<div class="demo-item-detail">' +
      '<div class="demo-item-title">' +
      escapeHTML(data.item.judul) +
      "</div>" +
      '<div class="demo-item-sub">ID: ' +
      escapeHTML(data.item.id) +
      " · Kategori: " +
      escapeHTML(data.item.kategori) +
      " · Tanggal: " +
      escapeHTML(data.item.tanggal) +
      " · Indeks Terurut: " +
      data.indeks +
      "</div></div>";
  }

  var kotakAlgoHTML = "";
  if (data.iteratif) {
    kotakAlgoHTML +=
      '<div class="algo-box algo-box-iteratif">' +
      '<div class="algo-box-title algo-title-iteratif">Binary Search Iteratif</div>' +
      '<div class="algo-metrics">' +
      '<div class="algo-metric"><span>Langkah Aktual</span><strong>' +
      data.iteratif.langkah +
      " langkah</strong></div>" +
      '<div class="algo-metric"><span>Waktu Rata-rata</span><strong>' +
      formatAngka(data.iteratif.waktuMs, 5) +
      " ms</strong></div>" +
      '<div class="algo-metric"><span>Indeks Hasil</span><strong>' +
      data.iteratif.indeks +
      "</strong></div>" +
      '<div class="algo-metric"><span>Kedalaman Call Stack</span><strong>' +
      data.iteratif.kedalamanMaks +
      " frame (O(1))</strong></div>" +
      "</div></div>";
  }

  if (data.rekursif) {
    kotakAlgoHTML +=
      '<div class="algo-box algo-box-rekursif">' +
      '<div class="algo-box-title algo-title-rekursif">Binary Search Rekursif</div>' +
      '<div class="algo-metrics">' +
      '<div class="algo-metric"><span>Langkah Aktual</span><strong>' +
      data.rekursif.langkah +
      " langkah</strong></div>" +
      '<div class="algo-metric"><span>Waktu Rata-rata</span><strong>' +
      formatAngka(data.rekursif.waktuMs, 5) +
      " ms</strong></div>" +
      '<div class="algo-metric"><span>Indeks Hasil</span><strong>' +
      data.rekursif.indeks +
      "</strong></div>" +
      '<div class="algo-metric"><span>Kedalaman Call Stack</span><strong>' +
      data.rekursif.kedalamanMaks +
      " frame (O(log n))</strong></div>" +
      "</div></div>";
  }

  var wadahStackHTML = "";
  if (data.jejakRekursif && data.jejakRekursif.length > 0) {
    wadahStackHTML =
      '<div class="stack-viz-section">' +
      '<div class="stack-viz-header">' +
      "<div>" +
      '<h3 class="stack-viz-title">Visualisasi Call Stack Rekursif (Langkah demi Langkah)</h3>' +
      '<p class="stack-viz-sub">Amati setiap pemanggilan frame rekursif (PUSH) dan pengembalian hasil (POP) pada memori stack.</p>' +
      "</div>" +
      '<div class="stack-controls">' +
      '<button type="button" id="btnStackAwal" class="btn btn-secondary btn-sm">Awal</button>' +
      '<button type="button" id="btnStackPrev" class="btn btn-secondary btn-sm">Sebelumnya</button>' +
      '<button type="button" id="btnStackPlay" class="btn btn-primary btn-sm">Putar</button>' +
      '<button type="button" id="btnStackNext" class="btn btn-secondary btn-sm">Berikutnya</button>' +
      '<button type="button" id="btnStackAkhir" class="btn btn-secondary btn-sm">Akhir</button>' +
      '<span id="stackStepCounter" class="stack-step-counter"></span>' +
      "</div></div>" +
      '<div id="stackTimeline" class="stack-timeline"></div>' +
      '<div class="stack-stage-grid">' +
      '<div class="stack-frames-box">' +
      '<div class="stack-box-label"><span>Tumpukan Call Stack Aktif</span><span id="stackDepthLabel"></span></div>' +
      '<div id="stackFramesList" class="stack-frames-list"></div>' +
      "</div>" +
      '<div id="stackDetailBox" class="stack-detail-box"></div>' +
      "</div></div>";
  } else if (data.mode === "iteratif") {
    wadahStackHTML =
      '<div class="stack-viz-section">' +
      '<div class="stack-viz-header">' +
      "<div>" +
      '<h3 class="stack-viz-title" style="color: var(--iteratif-color);">Visualisasi Call Stack</h3>' +
      '<p class="stack-viz-sub">Mode Iteratif hanya menggunakan 1 frame konstan O(1). Pilih mode "Keduanya" atau "Rekursif Saja" untuk melihat simulasi call stack rekursif langkah demi langkah.</p>' +
      "</div></div></div>";
  }

  wadah.innerHTML =
    '<div class="demo-card">' +
    '<div class="demo-card-top">' +
    badgeHTML +
    '<div class="demo-meta-row">' +
    "<span>Ukuran n: <strong>" +
    data.n.toLocaleString("id-ID") +
    "</strong></span>" +
    "<span>Batas ⌈log₂ n⌉: <strong>" +
    data.batasTeoritis +
    "</strong></span>" +
    "<span>Maks ⌊log₂ n⌋ + 1: <strong>" +
    data.maksPerbandingan +
    "</strong></span>" +
    "</div></div>" +
    detailItemHTML +
    '<div class="demo-algo-grid">' +
    kotakAlgoHTML +
    "</div>" +
    wadahStackHTML +
    "</div>";

  if (data.jejakRekursif && data.jejakRekursif.length > 0) {
    inisialisasiVisualisasiStack(data.jejakRekursif);
  } else {
    hentikanPutarStack();
  }
}

function hentikanPutarStack() {
  if (stateStackViz.timer) {
    clearInterval(stateStackViz.timer);
    stateStackViz.timer = null;
  }
  var btnPlay = ambilElemen("btnStackPlay");
  if (btnPlay) {
    btnPlay.textContent = "Putar";
  }
}

function labelKeputusanStack(kode) {
  if (kode === "ditemukan") return "Cocok (Target Ditemukan)";
  if (kode === "ke_kanan") return "Geser ke Kanan (mid + 1 .. kanan)";
  if (kode === "ke_kiri") return "Geser ke Kiri (kiri .. mid - 1)";
  if (kode === "basis_kosong") return "Basis Rekursi (kiri > kanan)";
  if (kode === "kembali_ditemukan") return "Return Indeks Ditemukan";
  if (kode === "kembali_tidak_ada") return "Return -1 (Tidak Ditemukan)";
  return kode;
}

function renderLangkahStack(indeksBaru) {
  var jejak = stateStackViz.jejak;
  if (!jejak || jejak.length === 0) {
    return;
  }

  if (indeksBaru < 0) indeksBaru = 0;
  if (indeksBaru >= jejak.length) indeksBaru = jejak.length - 1;
  stateStackViz.indeks = indeksBaru;

  var langkah = jejak[indeksBaru];
  var counter = ambilElemen("stackStepCounter");
  if (counter) {
    counter.textContent = "Langkah " + (indeksBaru + 1) + " / " + jejak.length;
  }

  var depthLabel = ambilElemen("stackDepthLabel");
  if (depthLabel) {
    depthLabel.textContent = "Kedalaman: " + langkah.stackSnapshot.length + " frame";
  }

  var timeline = ambilElemen("stackTimeline");
  if (timeline) {
    var btnList = timeline.querySelectorAll(".stack-step-btn");
    for (var b = 0; b < btnList.length; b++) {
      btnList[b].classList.toggle("step-btn-active", b === indeksBaru);
    }
  }

  var framesList = ambilElemen("stackFramesList");
  if (framesList) {
    if (langkah.stackSnapshot.length === 0) {
      framesList.innerHTML =
        '<div class="stack-empty-msg">Call stack kosong — seluruh frame rekursif telah selesai dan dikembalikan.</div>';
    } else {
      var htmlFrames = "";
      for (var i = 0; i < langkah.stackSnapshot.length; i++) {
        var f = langkah.stackSnapshot[i];
        var adalahPuncak = i === langkah.stackSnapshot.length - 1;
        htmlFrames +=
          '<div class="stack-frame-card ' +
          (adalahPuncak ? "stack-frame-top" : "") +
          '">' +
          '<div class="stack-frame-head">' +
          "<span>Frame #" +
          f.idFrame +
          " · kedalaman " +
          f.kedalaman +
          "</span>" +
          (adalahPuncak ? '<span class="stack-frame-tag">PUNCAK STACK</span>' : "") +
          "</div>" +
          '<div class="stack-frame-meta">kiri=' +
          f.kiri +
          " · kanan=" +
          f.kanan +
          " · mid=" +
          f.tengah +
          "</div>" +
          '<div class="stack-frame-val">nilai[mid]: ' +
          escapeHTML(f.nilaiTengah) +
          "</div></div>";
      }
      framesList.innerHTML = htmlFrames;
    }
  }

  var detailBox = ambilElemen("stackDetailBox");
  if (detailBox) {
    var badgeKelas = langkah.aksi === "push" ? "badge-push" : "badge-pop";
    var badgeTeks = langkah.aksi === "push" ? "PUSH FRAME" : "POP FRAME";
    var nilaiKembaliTeks =
      langkah.aksi === "pop" ? "Return " + langkah.nilaiKembali : labelKeputusanStack(langkah.keputusan);

    detailBox.innerHTML =
      '<span class="stack-action-badge ' +
      badgeKelas +
      '">' +
      badgeTeks +
      " · Frame #" +
      langkah.idFrame +
      "</span>" +
      '<p class="stack-narasi">' +
      escapeHTML(langkah.keterangan) +
      "</p>" +
      '<div class="stack-kv-grid">' +
      '<div class="stack-kv-item"><span>Kedalaman Panggilan</span><strong>' +
      langkah.kedalaman +
      "</strong></div>" +
      '<div class="stack-kv-item"><span>Rentang [kiri .. kanan]</span><strong>[' +
      langkah.kiri +
      " .. " +
      langkah.kanan +
      "]</strong></div>" +
      '<div class="stack-kv-item"><span>Indeks Tengah (mid)</span><strong>' +
      (langkah.tengah >= 0 ? langkah.tengah : "-") +
      "</strong></div>" +
      '<div class="stack-kv-item"><span>Status / Hasil</span><strong>' +
      escapeHTML(nilaiKembaliTeks) +
      "</strong></div>" +
      "</div>";
  }

  var btnAwal = ambilElemen("btnStackAwal");
  var btnPrev = ambilElemen("btnStackPrev");
  var btnNext = ambilElemen("btnStackNext");
  var btnAkhir = ambilElemen("btnStackAkhir");
  if (btnAwal) btnAwal.disabled = indeksBaru === 0;
  if (btnPrev) btnPrev.disabled = indeksBaru === 0;
  if (btnNext) btnNext.disabled = indeksBaru === jejak.length - 1;
  if (btnAkhir) btnAkhir.disabled = indeksBaru === jejak.length - 1;
}

function inisialisasiVisualisasiStack(jejak) {
  hentikanPutarStack();
  stateStackViz.jejak = jejak;
  stateStackViz.indeks = 0;

  var timeline = ambilElemen("stackTimeline");
  if (timeline) {
    var htmlChip = "";
    for (var i = 0; i < jejak.length; i++) {
      var j = jejak[i];
      var simbol = j.aksi === "push" ? "+" : "-";
      var kelasPop = j.aksi === "pop" ? " step-btn-pop" : "";
      htmlChip +=
        '<button type="button" class="stack-step-btn' +
        kelasPop +
        '" data-step="' +
        i +
        '" title="Langkah ' +
        (i + 1) +
        ": " +
        j.aksi.toUpperCase() +
        " Frame #" +
        j.idFrame +
        '">' +
        simbol +
        "F" +
        j.idFrame +
        "</button>";
    }
    timeline.innerHTML = htmlChip;

    var tombolChip = timeline.querySelectorAll(".stack-step-btn");
    for (var c = 0; c < tombolChip.length; c++) {
      tombolChip[c].addEventListener("click", function () {
        hentikanPutarStack();
        var idx = parseInt(this.getAttribute("data-step"), 10);
        renderLangkahStack(idx);
      });
    }
  }

  var btnAwal = ambilElemen("btnStackAwal");
  var btnPrev = ambilElemen("btnStackPrev");
  var btnPlay = ambilElemen("btnStackPlay");
  var btnNext = ambilElemen("btnStackNext");
  var btnAkhir = ambilElemen("btnStackAkhir");

  if (btnAwal) {
    btnAwal.addEventListener("click", function () {
      hentikanPutarStack();
      renderLangkahStack(0);
    });
  }
  if (btnPrev) {
    btnPrev.addEventListener("click", function () {
      hentikanPutarStack();
      renderLangkahStack(stateStackViz.indeks - 1);
    });
  }
  if (btnNext) {
    btnNext.addEventListener("click", function () {
      hentikanPutarStack();
      renderLangkahStack(stateStackViz.indeks + 1);
    });
  }
  if (btnAkhir) {
    btnAkhir.addEventListener("click", function () {
      hentikanPutarStack();
      renderLangkahStack(stateStackViz.jejak.length - 1);
    });
  }
  if (btnPlay) {
    btnPlay.addEventListener("click", function () {
      if (stateStackViz.timer) {
        hentikanPutarStack();
        return;
      }
      if (stateStackViz.indeks >= stateStackViz.jejak.length - 1) {
        renderLangkahStack(0);
      }
      btnPlay.textContent = "Jeda";
      stateStackViz.timer = setInterval(function () {
        if (stateStackViz.indeks >= stateStackViz.jejak.length - 1) {
          hentikanPutarStack();
          return;
        }
        renderLangkahStack(stateStackViz.indeks + 1);
      }, 850);
    });
  }

  renderLangkahStack(0);
}

function namaSkenarioIndonesia(kode) {
  if (kode === "best") return "Best Case (Elemen Tengah)";
  if (kode === "average") return "Average Case (Target Acak)";
  if (kode === "worst") return "Worst Case (Tidak Ditemukan)";
  return kode;
}

function bersihkanGrafikLama() {
  for (var i = 0; i < instansiGrafik.length; i++) {
    if (instansiGrafik[i] && typeof instansiGrafik[i].destroy === "function") {
      instansiGrafik[i].destroy();
    }
  }
  instansiGrafik = [];
}

function ambilDataURLPutih(chartObj, canvasEl) {
  if (!canvasEl) {
    return null;
  }

  var salinan = document.createElement("canvas");
  salinan.width = canvasEl.width;
  salinan.height = canvasEl.height;
  var ctx = salinan.getContext("2d");

  // Jika sedang dalam mode gelap, ubah sementara warna label grafik ke warna gelap agar terbaca kontras di atas latar putih
  var warnaTeksAsli = null;
  var warnaGridAsli = null;
  if (chartObj && modeGelap) {
    warnaTeksAsli = chartObj.options.scales.x.ticks.color;
    warnaGridAsli = chartObj.options.scales.x.grid.color;

    chartObj.options.plugins.legend.labels.color = "#1C1917";
    chartObj.options.scales.x.ticks.color = "#1C1917";
    chartObj.options.scales.x.title.color = "#1C1917";
    chartObj.options.scales.x.grid.color = "rgba(28, 25, 23, 0.12)";
    chartObj.options.scales.y.ticks.color = "#1C1917";
    chartObj.options.scales.y.title.color = "#1C1917";
    chartObj.options.scales.y.grid.color = "rgba(28, 25, 23, 0.12)";
    if (chartObj.options.scales.y1) {
      chartObj.options.scales.y1.ticks.color = "#1C1917";
      chartObj.options.scales.y1.title.color = "#1C1917";
    }
    chartObj.update("none");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, salinan.width, salinan.height);
  ctx.drawImage(canvasEl, 0, 0);

  if (chartObj && modeGelap) {
    chartObj.options.plugins.legend.labels.color = warnaTeksAsli;
    chartObj.options.scales.x.ticks.color = warnaTeksAsli;
    chartObj.options.scales.x.title.color = warnaTeksAsli;
    chartObj.options.scales.x.grid.color = warnaGridAsli;
    chartObj.options.scales.y.ticks.color = warnaTeksAsli;
    chartObj.options.scales.y.title.color = warnaTeksAsli;
    chartObj.options.scales.y.grid.color = warnaGridAsli;
    if (chartObj.options.scales.y1) {
      chartObj.options.scales.y1.ticks.color = warnaTeksAsli;
      chartObj.options.scales.y1.title.color = warnaTeksAsli;
    }
    chartObj.update("none");
  }

  return salinan.toDataURL("image/png");
}

function unduhPNGPutih(chartObj, canvasEl, skenario) {
  var dataURL = ambilDataURLPutih(chartObj, canvasEl);
  if (!dataURL) {
    return;
  }

  var tautan = document.createElement("a");
  tautan.download = "binary-search-" + skenario + "-benchmark.png";
  tautan.href = dataURL;
  document.body.appendChild(tautan);
  tautan.click();
  document.body.removeChild(tautan);
}

function gambarGrafikFallbackCanvas(canvasEl, barisData, mode) {
  var ctx = canvasEl.getContext("2d");
  var w = canvasEl.parentElement ? canvasEl.parentElement.clientWidth : 640;
  var h = 290;
  canvasEl.width = w;
  canvasEl.height = h;

  var palet = modeGelap ? konfigurasiTemaJS.gelap : konfigurasiTemaJS.terang;
  ctx.fillStyle = palet["--bg-surface"];
  ctx.fillRect(0, 0, w, h);

  var padL = 62;
  var padR = 24;
  var padT = 28;
  var padB = 42;
  var plotW = w - padL - padR;
  var plotH = h - padT - padB;

  var nilaiIter = barisData.map(function (b) {
    return mode === "langkah" ? b.langkahIteratif : b.waktuIteratifMs;
  });
  var nilaiRek = barisData.map(function (b) {
    return mode === "langkah" ? b.langkahRekursif : b.waktuRekursifMs;
  });
  var maksVal = Math.max.apply(null, nilaiIter.concat(nilaiRek).concat([0.0001]));

  ctx.strokeStyle = palet["--border-hairline"];
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  function gambarGaris(nilaiArr, warna) {
    ctx.strokeStyle = warna;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (var i = 0; i < nilaiArr.length; i++) {
      var x = padL + (nilaiArr.length === 1 ? plotW / 2 : (i / (nilaiArr.length - 1)) * plotW);
      var y = padT + plotH - (nilaiArr[i] / maksVal) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  gambarGaris(nilaiIter, palet["--iteratif-color"]);
  gambarGaris(nilaiRek, palet["--rekursif-color"]);

  ctx.fillStyle = palet["--text-muted"];
  ctx.font = "11px monospace";
  for (var i = 0; i < barisData.length; i++) {
    var xLabel = padL + (barisData.length === 1 ? plotW / 2 : (i / (barisData.length - 1)) * plotW);
    ctx.fillText(String(barisData[i].n), xLabel - 10, padT + plotH + 18);
  }
}

function buatGrafikSkenario(canvasEl, skenario, barisData, mode) {
  var palet = modeGelap ? konfigurasiTemaJS.gelap : konfigurasiTemaJS.terang;
  var warnaIter = palet["--iteratif-color"];
  var warnaRek = palet["--rekursif-color"];
  var warnaTeks = palet["--text-secondary"];
  var warnaGrid = modeGelap ? "rgba(148, 163, 184, 0.14)" : "rgba(28, 25, 23, 0.08)";

  if (typeof Chart === "undefined") {
    gambarGrafikFallbackCanvas(canvasEl, barisData, mode);
    return null;
  }

  var labels = barisData.map(function (b) {
    return "n=" + b.n;
  });

  var datasets = [];
  var scales = {
    x: {
      title: { display: true, text: "Ukuran Masukan (n)", color: warnaTeks },
      ticks: { color: warnaTeks },
      grid: { color: warnaGrid }
    },
    y: {
      beginAtZero: true,
      title: {
        display: true,
        text: mode === "langkah" ? "Jumlah Langkah Perbandingan" : "Waktu Rata-rata (ms)",
        color: warnaTeks
      },
      ticks: { color: warnaTeks },
      grid: { color: warnaGrid }
    }
  };

  if (mode === "langkah") {
    datasets.push({
      label: "Iteratif (Langkah)",
      data: barisData.map(function (b) { return b.langkahIteratif; }),
      borderColor: warnaIter,
      backgroundColor: warnaIter,
      borderWidth: 2.5,
      tension: 0.2,
      pointRadius: 4
    });
    datasets.push({
      label: "Rekursif (Langkah)",
      data: barisData.map(function (b) { return b.langkahRekursif; }),
      borderColor: warnaRek,
      backgroundColor: warnaRek,
      borderWidth: 2.5,
      borderDash: [6, 4],
      tension: 0.2,
      pointRadius: 4
    });
    datasets.push({
      label: "Batas Teoritis ⌈log₂ n⌉",
      data: barisData.map(function (b) { return b.batasTeoritis; }),
      borderColor: palet["--text-muted"],
      borderWidth: 1.5,
      borderDash: [3, 3],
      pointRadius: 2,
      fill: false
    });
  } else {
    datasets.push({
      label: "Iteratif (ms)",
      data: barisData.map(function (b) { return Number(b.waktuIteratifMs.toFixed(6)); }),
      borderColor: warnaIter,
      backgroundColor: warnaIter,
      borderWidth: 2.5,
      tension: 0.2,
      pointRadius: 4,
      yAxisID: "y"
    });
    datasets.push({
      label: "Rekursif (ms)",
      data: barisData.map(function (b) { return Number(b.waktuRekursifMs.toFixed(6)); }),
      borderColor: warnaRek,
      backgroundColor: warnaRek,
      borderWidth: 2.5,
      tension: 0.2,
      pointRadius: 4,
      yAxisID: "y"
    });

    if (mode === "keduanya") {
      datasets.push({
        label: "Langkah Aktual (Iter/Rek)",
        data: barisData.map(function (b) { return b.langkahIteratif; }),
        borderColor: palet["--text-muted"],
        backgroundColor: palet["--text-muted"],
        borderWidth: 1.5,
        borderDash: [5, 4],
        pointRadius: 2.5,
        yAxisID: "y1"
      });
      scales.y1 = {
        beginAtZero: true,
        position: "right",
        title: { display: true, text: "Jumlah Langkah", color: warnaTeks },
        ticks: { color: warnaTeks },
        grid: { drawOnChartArea: false }
      };
    }
  }

  return new Chart(canvasEl.getContext("2d"), {
    type: "line",
    data: {
      labels: labels,
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "top",
          labels: { color: warnaTeks, usePointStyle: true, boxWidth: 10 }
        },
        tooltip: {
          callbacks: {
            title: function (items) {
              return namaSkenarioIndonesia(skenario) + " · " + items[0].label;
            }
          }
        }
      },
      scales: scales
    }
  });
}

function renderHasilBenchmark(laporan) {
  var wadah = ambilElemen("hasil");
  if (!wadah || !laporan) {
    return;
  }

  bersihkanGrafikLama();
  var r = laporan.ringkasan;
  var selisihLabel =
    r.keunggulanIteratifPersen >= 0
      ? "Iteratif lebih cepat " + r.keunggulanIteratifPersen.toFixed(1) + "%"
      : "Rekursif lebih cepat " + Math.abs(r.keunggulanIteratifPersen).toFixed(1) + "%";

  var catatanEkstrapolasi = laporan.adaEkstrapolasi
    ? '<p style="font-size:12.5px; color: var(--text-muted); margin: 0 0 16px;">Catatan: Nilai n yang melebihi jumlah baris CSV asli (' +
      laporan.ukuranDatasetAsli.toLocaleString("id-ID") +
      " baris) diperluas secara deterministik dalam keadaan terurut untuk menguji skala kurva O(log n).</p>"
    : "";

  var htmlRingkasan =
    '<div class="summary-grid">' +
    '<div class="summary-card">' +
    '<div class="summary-label">Rata-rata Waktu Iteratif</div>' +
    '<div class="summary-value col-iteratif">' +
    formatAngka(r.rataWaktuIteratifMs, 5) +
    " ms</div>" +
    '<div class="summary-sub">Ruang konstan O(1)</div></div>' +
    '<div class="summary-card">' +
    '<div class="summary-label">Rata-rata Waktu Rekursif</div>' +
    '<div class="summary-value col-rekursif">' +
    formatAngka(r.rataWaktuRekursifMs, 5) +
    " ms</div>" +
    '<div class="summary-sub">Call stack O(log n)</div></div>' +
    '<div class="summary-card">' +
    '<div class="summary-label">Perbandingan Efisiensi</div>' +
    '<div class="summary-value">' +
    selisihLabel +
    "</div>" +
    '<div class="summary-sub">Iteratif unggul di ' +
    r.jumlahIterLebihCepat +
    " dari " +
    r.totalPengukuran +
    " titik uji</div></div>" +
    '<div class="summary-card">' +
    '<div class="summary-label">Rata-rata Langkah &amp; Skala</div>' +
    '<div class="summary-value">' +
    formatAngka(r.rataLangkah, 2) +
    " langkah</div>" +
    '<div class="summary-sub">Uji hingga n = ' +
    r.nTerbesar.toLocaleString("id-ID") +
    " (" +
    laporan.jumlahUlang +
    "x ulang)</div></div></div>";

  var barisTabelHTML = "";
  for (var i = 0; i < laporan.semuaBaris.length; i++) {
    var b = laporan.semuaBaris[i];
    var kelasSelisih = "diff-neutral";
    var teksSelisih = "0.00000 ms (Seimbang)";
    if (b.selisihWaktuMs < -0.000005) {
      kelasSelisih = "diff-iter-faster";
      teksSelisih = formatAngka(b.selisihWaktuMs, 5) + " ms (Iteratif cepat)";
    } else if (b.selisihWaktuMs > 0.000005) {
      kelasSelisih = "diff-rek-faster";
      teksSelisih = "+" + formatAngka(b.selisihWaktuMs, 5) + " ms (Rekursif cepat)";
    }

    barisTabelHTML +=
      "<tr>" +
      "<td>" +
      escapeHTML(namaSkenarioIndonesia(b.skenario)) +
      "</td>" +
      "<td>" +
      b.n.toLocaleString("id-ID") +
      "</td>" +
      "<td>" +
      b.batasTeoritis +
      "</td>" +
      '<td class="col-iteratif">' +
      formatAngka(b.langkahIteratif, 2) +
      "</td>" +
      '<td class="col-rekursif">' +
      formatAngka(b.langkahRekursif, 2) +
      "</td>" +
      "<td>" +
      formatAngka(b.kedalamanRekursif, 1) +
      "</td>" +
      '<td class="col-iteratif">' +
      formatAngka(b.waktuIteratifMs, 5) +
      "</td>" +
      '<td class="col-rekursif">' +
      formatAngka(b.waktuRekursifMs, 5) +
      "</td>" +
      '<td class="' +
      kelasSelisih +
      '">' +
      teksSelisih +
      "</td>" +
      "</tr>";
  }

  var htmlTabel =
    '<div class="table-wrapper">' +
    '<table class="bench-table">' +
    "<thead><tr>" +
    "<th>Skenario</th>" +
    "<th>n</th>" +
    "<th>⌈log₂ n⌉</th>" +
    "<th>Langkah Iter</th>" +
    "<th>Langkah Rek</th>" +
    "<th>Stack Rek</th>" +
    "<th>Waktu Iter (ms)</th>" +
    "<th>Waktu Rek (ms)</th>" +
    "<th>Selisih (Iter - Rek)</th>" +
    "</tr></thead>" +
    "<tbody>" +
    barisTabelHTML +
    "</tbody></table></div>";

  var htmlGrafik = '<div class="charts-grid">';
  for (var s = 0; s < laporan.daftarSkenario.length; s++) {
    var sken = laporan.daftarSkenario[s];
    htmlGrafik +=
      '<div class="chart-card">' +
      '<div class="chart-card-header">' +
      "<div>" +
      '<h3 class="chart-card-title">Grafik ' +
      escapeHTML(namaSkenarioIndonesia(sken)) +
      "</h3>" +
      '<p class="chart-card-sub">Perbandingan Binary Search Iteratif (Biru) vs Rekursif (Merah/Oranye)</p>' +
      "</div>" +
      '<button type="button" class="btn btn-secondary btn-sm btn-download-png" data-skenario="' +
      escapeHTML(sken) +
      '">Download PNG (Latar Putih)</button>' +
      "</div>" +
      '<div class="chart-canvas-wrap">' +
      '<canvas id="canvas-chart-' +
      escapeHTML(sken) +
      '"></canvas>' +
      "</div></div>";
  }
  htmlGrafik += "</div>";

  var bilahAksiHTML =
    '<div class="bench-action-bar">' +
    '<span class="upload-note">Waktu benchmark: <strong>' +
    escapeHTML(laporan.waktuDijalankan) +
    "</strong></span>" +
    "</div>";

  wadah.innerHTML = bilahAksiHTML + htmlRingkasan + catatanEkstrapolasi + htmlTabel + htmlGrafik;

  var petaGrafik = {};
  for (var k = 0; k < laporan.daftarSkenario.length; k++) {
    var namaSken = laporan.daftarSkenario[k];
    var canvasEl = ambilElemen("canvas-chart-" + namaSken);
    if (canvasEl) {
      var chartObj = buatGrafikSkenario(
        canvasEl,
        namaSken,
        laporan.hasilPerSkenario[namaSken],
        laporan.mode
      );
      if (chartObj) {
        instansiGrafik.push(chartObj);
      }
      petaGrafik[namaSken] = { chartObj: chartObj, canvasEl: canvasEl };
    }
  }
  petaGrafikAktif = petaGrafik;

  var tombolUnduhList = wadah.querySelectorAll(".btn-download-png");
  for (var t = 0; t < tombolUnduhList.length; t++) {
    tombolUnduhList[t].addEventListener("click", function () {
      var targetSken = this.getAttribute("data-skenario");
      var entri = petaGrafik[targetSken];
      if (entri) {
        unduhPNGPutih(entri.chartObj, entri.canvasEl, targetSken);
      }
    });
  }
}

function inisialisasiUI() {
  var simpananGelap = false;
  try {
    simpananGelap = localStorage.getItem("aka_bs_tema_gelap") === "1";
  } catch (e) {
    simpananGelap = false;
  }
  terapkanTemaJS(simpananGelap);
  perbaruiKunciPanel(false);
  perbaruiStepper(1, false, false);

  var tombolTema = ambilElemen("tombolTema");
  if (tombolTema) {
    tombolTema.addEventListener("click", function () {
      terapkanTemaJS(!modeGelap);
    });
  }

  var inputFile = ambilElemen("inputFile");
  var dropzone = ambilElemen("dropzoneCSV");

  if (inputFile) {
    inputFile.addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) {
        tanganiBerkasCSV(file);
      }
    });
  }

  if (dropzone) {
    dropzone.addEventListener("dragover", function (e) {
      e.preventDefault();
      dropzone.classList.add("dropzone-aktif");
    });
    dropzone.addEventListener("dragleave", function () {
      dropzone.classList.remove("dropzone-aktif");
    });
    dropzone.addEventListener("drop", function (e) {
      e.preventDefault();
      dropzone.classList.remove("dropzone-aktif");
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) {
        tanganiBerkasCSV(files[0]);
      }
    });
  }

  var tombolContoh = ambilElemen("tombolContohCSV");
  if (tombolContoh) {
    tombolContoh.addEventListener("click", function () {
      var csvContoh = buatContohCSVBerita(5000);
      prosesTeksCSV(csvContoh, "contoh_berita_5000.csv");
    });
  }

  var tombolAcak = ambilElemen("tombolAcak");
  var inputCari = ambilElemen("inputCari");
  var modeDemo = ambilElemen("modeDemo");

  if (tombolAcak) {
    tombolAcak.addEventListener("click", function () {
      if (!stateDataset.sudahDimuat || stateDataset.dataTerurut.length === 0) {
        return;
      }
      var idx = Math.floor(Math.random() * stateDataset.dataTerurut.length);
      var item = stateDataset.dataTerurut[idx];
      if (inputCari) {
        inputCari.value = item.judul;
      }
      try {
        var hasil = cariBeritaDemo(item.judul, modeDemo ? modeDemo.value : "keduanya");
        renderHasilDemo(hasil);
        perbaruiStepper(2, true, Boolean(hasilBenchmarkTerakhir));
      } catch (err) {
        aturStatus("error", err.message);
      }
    });
  }

  var formDemo = ambilElemen("formDemo");
  if (formDemo) {
    formDemo.addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        var kueri = inputCari ? inputCari.value : "";
        var mode = modeDemo ? modeDemo.value : "keduanya";
        var hasil = cariBeritaDemo(kueri, mode);
        renderHasilDemo(hasil);
        perbaruiStepper(2, true, Boolean(hasilBenchmarkTerakhir));
      } catch (err) {
        aturStatus("error", err && err.message ? err.message : "Gagal menjalankan demo pencarian.");
      }
    });
  }

  var formBenchmark = ambilElemen("formBenchmark");
  var tombolJalan = ambilElemen("tombolJalan");

  if (formBenchmark) {
    formBenchmark.addEventListener("submit", function (e) {
      e.preventDefault();
      var pilihMode = ambilElemen("pilihMode");
      var pilihSkenario = ambilElemen("pilihSkenario");
      var inputUkuran = ambilElemen("inputUkuran");
      var inputUlang = ambilElemen("inputUlang");

      var teksUkuran = inputUkuran ? inputUkuran.value : "";
      var daftarUkuran = teksUkuran
        .split(",")
        .map(function (s) { return parseInt(s.trim(), 10); })
        .filter(function (num) { return !isNaN(num) && num >= 1; });

      var jumlahUlang = inputUlang ? parseInt(inputUlang.value, 10) : 1000;

      if (tombolJalan) {
        tombolJalan.disabled = true;
        tombolJalan.textContent = "Menghitung...";
      }
      aturStatus("loading", "Menjalankan benchmark empiris Binary Search...");

      setTimeout(function () {
        try {
          var laporan = jalankanBenchmark({
            mode: pilihMode ? pilihMode.value : "waktu",
            skenario: pilihSkenario ? pilihSkenario.value : "semua",
            daftarUkuran: daftarUkuran,
            jumlahUlang: jumlahUlang
          });
          hasilBenchmarkTerakhir = laporan;
          renderHasilBenchmark(laporan);
          perbaruiStepper(3, true, true);
          aturStatus(
            "sukses",
            "Benchmark selesai: " +
              laporan.ringkasan.totalPengukuran +
              " titik uji dieksekusi dengan " +
              laporan.jumlahUlang +
              " pengulangan per titik."
          );
        } catch (err) {
          aturStatus("error", err && err.message ? err.message : "Terjadi kesalahan saat benchmark.");
        } finally {
          if (tombolJalan) {
            tombolJalan.disabled = false;
            tombolJalan.textContent = "Jalankan Benchmark";
          }
        }
      }, 30);
    });
  }
}

document.addEventListener("DOMContentLoaded", inisialisasiUI);
