/* ==========================================================================
   GALERI ERTE - RT 07 RW 03
   Cloud-Synced Frontend Engine (Supabase Database + Storage)
   ========================================================================== */

import {
  checkAdminSession,
  createGalleryItem,
  deleteGalleryItem,
  fetchGalleryItems,
  fetchHomeMedia,
  loginAdminSession,
  logoutAdminSession,
  removeStorageObject,
  saveHomeMedia,
  subscribeGalleryRealtime,
  subscribeHomeMediaRealtime,
  updateGalleryItem,
  uploadMediaToBucket,
} from './src/lib/supabaseClient.ts';

const STORAGE_KEY = 'galeri_erte_rt07_data_v1';
const SESSION_KEY = 'galeri_erte_rt07_session';

function isLoggedIn() {
  return localStorage.getItem(SESSION_KEY) === 'active';
}

function setLoggedIn(active) {
  if (active) {
    localStorage.setItem(SESSION_KEY, 'active');
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateIso(daysAgo) {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultData() {
  const today = getTodayIso();
  return {
    home: {
      headerTitle: 'Selamat Datang di Website',
      headerSubtitle: 'Guyub Rukun, Kompak, dan Peduli Lingkungan',
      heroPhoto: '/src/assets/images/hero_lingkungan_rt_1796206240809.jpg',
      heroBadgeEnabled: false,
      heroBadge: 'GALERI ERTE',
      heroTitle: 'LIKASAN RT 07 RW 03',
      welcomeQuote: 'JANGAN HANYA SLOGAN NYA SAJA GUYUB RUKUN WUJUDKANLAH SLOGAN ITU',
      infos: [
        {
          id: 'info-1',
          category: 'Kegiatan Warga',
          date: today,
          title: 'Kerja Bakti Rutin Minggu Bersih',
          body: 'Seluruh warga RT 07 RW 03 diharapkan hadir pada hari Minggu pukul 07.00 WIB di depan Balai RT untuk kegiatan bersih saluran air dan perapihan taman jalan.'
        },
        {
          id: 'info-2',
          category: 'Pengumuman RT',
          date: getPreviousDateIso(3),
          title: 'Pengambilan & Pencatatan Jimpitan Harian',
          body: 'Petugas ronda malam melaksanakan pengambilan jimpitan mulai pukul 22.00 WIB. Seluruh catatan pemasukan dan pengeluaran dapat dipantau melalui halaman Jimpitan.'
        },
        {
          id: 'info-3',
          category: 'Keamanan Lingkungan',
          date: getPreviousDateIso(6),
          title: 'Himbauan Tamu Wajib Lapor 1x24 Jam',
          body: 'Demi menjaga ketertiban dan keamanan bersama, warga yang menerima tamu menginap lebih dari 24 jam dimohon melapor kepada Ketua RT atau Seksi Keamanan.'
        }
      ]
    },
    struktur: {
      members: [
        { id: 'str-1', role: 'KETUA RT 7 RW 3', name: 'Bpk. KHOIRUL ANAM', tier: 1 },
        { id: 'str-2', role: 'WAKIL RT', name: 'Bpk. SUMARWAN', tier: 2 },
        { id: 'str-3', role: 'BENDAHARA', name: 'Bpk. JOKO SUPYAN', tier: 2 },
        { id: 'str-4', role: 'SEKSI KORDINATOR', name: 'Bpk. ARJO MANGUN PUTUT.SPD', tier: 2 }
      ],
      visi: 'Mewujudkan lingkungan RT 07 RW 03 yang aman, bersih, rukun, guyub, serta menjunjung tinggi semangat gotong royong antarwarga.',
      misi: [
        'Meningkatkan kebersamaan dan kerukunan warga melalui kegiatan sosial dan musyawarah rutin.',
        'Menjaga kebersihan, penghijauan, dan ketertiban lingkungan secara berkesinambungan.',
        'Mengelola keuangan jimpitan warga secara transparan, akuntabel, dan bermanfaat bagi kepentingan bersama.',
        'Memperkuat sistem keamanan lingkungan melalui ronda malam dan koordinasi antarblok.'
      ]
    },
    jimpitan: {
      saldoAwal: 3976900,
      transactions: [
        // Desember 2025 (Saldo s/d 30 Nov 2025: 3.976.900)
        { id: 'kas-001', type: 'pemasukan', date: '2025-12-03', description: 'Jimpitan Warga', amount: 43500 },
        { id: 'kas-002', type: 'pemasukan', date: '2025-12-04', description: 'Jimpitan Warga', amount: 18000 },
        { id: 'kas-003', type: 'pemasukan', date: '2025-12-05', description: 'Jimpitan Warga', amount: 26000 },
        { id: 'kas-004', type: 'pemasukan', date: '2025-12-06', description: 'Jimpitan Warga', amount: 20100 },
        { id: 'kas-005', type: 'pemasukan', date: '2025-12-07', description: 'Jimpitan Warga', amount: 16500 },
        { id: 'kas-006', type: 'pemasukan', date: '2025-12-08', description: 'Jimpitan Warga', amount: 18500 },
        { id: 'kas-007', type: 'pemasukan', date: '2025-12-11', description: 'Jimpitan Warga', amount: 36000 },
        { id: 'kas-008', type: 'pemasukan', date: '2025-12-12', description: 'Jimpitan Warga', amount: 20300 },
        { id: 'kas-009', type: 'pemasukan', date: '2025-12-15', description: 'Jimpitan Warga', amount: 31600 },
        { id: 'kas-010', type: 'pengeluaran', date: '2025-12-15', description: 'Pengeluaran Kas RT', amount: 100000 },
        { id: 'kas-011', type: 'pemasukan', date: '2025-12-17', description: 'Jimpitan Warga', amount: 23600 },
        { id: 'kas-012', type: 'pemasukan', date: '2025-12-18', description: 'Jimpitan Warga', amount: 22000 },
        { id: 'kas-013', type: 'pemasukan', date: '2025-12-22', description: 'Jimpitan Warga', amount: 41000 },
        { id: 'kas-014', type: 'pemasukan', date: '2025-12-24', description: 'Jimpitan Warga', amount: 31500 },
        { id: 'kas-015', type: 'pemasukan', date: '2025-12-27', description: 'Jimpitan Warga', amount: 42000 },
        { id: 'kas-016', type: 'pemasukan', date: '2025-12-31', description: 'Jimpitan Warga', amount: 45000 },

        // Januari 2026
        { id: 'kas-017', type: 'pemasukan', date: '2026-01-03', description: 'Jimpitan Warga', amount: 32700 },
        { id: 'kas-018', type: 'pemasukan', date: '2026-01-05', description: 'Jimpitan Warga', amount: 25000 },
        { id: 'kas-019', type: 'pemasukan', date: '2026-01-06', description: 'Jimpitan Warga', amount: 27000 },
        { id: 'kas-020', type: 'pemasukan', date: '2026-01-07', description: 'Jimpitan Warga', amount: 21500 },
        { id: 'kas-021', type: 'pemasukan', date: '2026-01-08', description: 'Jimpitan Warga', amount: 28300 },
        { id: 'kas-022', type: 'pemasukan', date: '2026-01-11', description: 'Jimpitan Warga', amount: 37100 },
        { id: 'kas-023', type: 'pemasukan', date: '2026-01-13', description: 'Jimpitan Warga', amount: 32500 },
        { id: 'kas-024', type: 'pengeluaran', date: '2026-01-15', description: 'Makam', amount: 100000 },
        { id: 'kas-025', type: 'pemasukan', date: '2026-01-17', description: 'Jimpitan Warga', amount: 55000 },
        { id: 'kas-026', type: 'pemasukan', date: '2026-01-18', description: 'Jimpitan Warga', amount: 29500 },
        { id: 'kas-027', type: 'pengeluaran', date: '2026-01-18', description: 'Pengeluaran Kas RT', amount: 150000 },
        { id: 'kas-028', type: 'pemasukan', date: '2026-01-21', description: 'Jimpitan Warga', amount: 26400 },
        { id: 'kas-029', type: 'pemasukan', date: '2026-01-23', description: 'Jimpitan Warga', amount: 38300 },
        { id: 'kas-030', type: 'pemasukan', date: '2026-01-25', description: 'Jimpitan Warga', amount: 40500 },
        { id: 'kas-031', type: 'pemasukan', date: '2026-01-27', description: 'Jimpitan Warga', amount: 23500 },
        { id: 'kas-032', type: 'pemasukan', date: '2026-01-28', description: 'Jimpitan Warga', amount: 22300 },
        { id: 'kas-033', type: 'pemasukan', date: '2026-01-29', description: 'Jimpitan Warga', amount: 32100 },

        // Februari 2026
        { id: 'kas-034', type: 'pemasukan', date: '2026-02-02', description: 'Jimpitan Warga', amount: 51600 },
        { id: 'kas-035', type: 'pemasukan', date: '2026-02-04', description: 'Jimpitan Warga', amount: 29700 },
        { id: 'kas-036', type: 'pemasukan', date: '2026-02-05', description: 'Jimpitan Warga', amount: 25200 },
        { id: 'kas-037', type: 'pemasukan', date: '2026-02-06', description: 'Jimpitan Warga', amount: 27000 },
        { id: 'kas-038', type: 'pemasukan', date: '2026-02-07', description: 'Jimpitan Warga', amount: 30000 },
        { id: 'kas-039', type: 'pemasukan', date: '2026-02-08', description: 'Jimpitan Warga', amount: 21000 },
        { id: 'kas-040', type: 'pemasukan', date: '2026-02-12', description: 'Jimpitan Warga', amount: 31700 },
        { id: 'kas-041', type: 'pemasukan', date: '2026-02-14', description: 'Jimpitan Warga', amount: 55000 },
        { id: 'kas-042', type: 'pengeluaran', date: '2026-02-15', description: 'Makam', amount: 100000 },
        { id: 'kas-043', type: 'pemasukan', date: '2026-02-17', description: 'Jimpitan Warga', amount: 28000 },
        { id: 'kas-044', type: 'pemasukan', date: '2026-02-19', description: 'Jimpitan Warga', amount: 40100 },
        { id: 'kas-045', type: 'pemasukan', date: '2026-02-20', description: 'Jimpitan Warga', amount: 24500 },

        // Maret 2026
        { id: 'kas-046', type: 'pemasukan', date: '2026-03-02', description: 'Jimpitan Warga', amount: 54600 },
        { id: 'kas-047', type: 'pemasukan', date: '2026-03-05', description: 'Jimpitan Warga', amount: 82200 },
        { id: 'kas-048', type: 'pengeluaran', date: '2026-03-05', description: 'Kekurangan terop', amount: 700000 },
        { id: 'kas-049', type: 'pengeluaran', date: '2026-03-05', description: 'Ngecat terop dan lampu', amount: 250500 },
        { id: 'kas-050', type: 'pemasukan', date: '2026-03-07', description: 'Jimpitan Warga', amount: 17000 },
        { id: 'kas-051', type: 'pemasukan', date: '2026-03-12', description: 'Jimpitan Warga', amount: 71900 },
        { id: 'kas-052', type: 'pemasukan', date: '2026-03-14', description: 'Jimpitan Warga', amount: 27300 },
        { id: 'kas-053', type: 'pengeluaran', date: '2026-03-15', description: 'Makam', amount: 100000 },

        // April 2026
        { id: 'kas-054', type: 'pemasukan', date: '2026-04-01', description: 'Jimpitan Warga', amount: 121800 },
        { id: 'kas-055', type: 'pemasukan', date: '2026-04-06', description: 'Jimpitan Warga', amount: 46200 },
        { id: 'kas-056', type: 'pemasukan', date: '2026-04-11', description: 'Jimpitan Warga', amount: 55200 },
        { id: 'kas-057', type: 'pemasukan', date: '2026-04-13', description: 'Jimpitan Warga', amount: 46400 },
        { id: 'kas-058', type: 'pengeluaran', date: '2026-04-15', description: 'Makam', amount: 100000 },

        // Mei 2026
        { id: 'kas-059', type: 'pengeluaran', date: '2026-05-03', description: 'Iuran perbaikan makam', amount: 200000 },
        { id: 'kas-060', type: 'pengeluaran', date: '2026-05-04', description: 'rokok kerja bakti makam', amount: 50000 },
        { id: 'kas-061', type: 'pemasukan', date: '2026-05-06', description: 'Jimpitan Warga', amount: 101000 },
        { id: 'kas-062', type: 'pengeluaran', date: '2026-05-15', description: 'Makam', amount: 100000 },
        { id: 'kas-063', type: 'pemasukan', date: '2026-05-17', description: 'Jimpitan Warga', amount: 75600 },

        // Juni 2026
        { id: 'kas-064', type: 'pemasukan', date: '2026-06-09', description: 'Jimpitan Warga', amount: 95800 },
        { id: 'kas-065', type: 'pemasukan', date: '2026-06-12', description: 'Jimpitan Warga', amount: 31300 },
        { id: 'kas-066', type: 'pengeluaran', date: '2026-06-15', description: 'Makam', amount: 100000 },
        { id: 'kas-067', type: 'pemasukan', date: '2026-06-17', description: 'Jimpitan Warga', amount: 51700 },
        { id: 'kas-068', type: 'pemasukan', date: '2026-06-19', description: 'Jimpitan Warga', amount: 27600 },
        { id: 'kas-069', type: 'pengeluaran', date: '2026-06-28', description: 'Iuran punden', amount: 500000 },
        { id: 'kas-070', type: 'pengeluaran', date: '2026-06-28', description: 'Perbaikan lampu & tiang bendera', amount: 325000 },
        { id: 'kas-071', type: 'pemasukan', date: '2026-06-29', description: 'Jimpitan Warga', amount: 65000 },
        { id: 'kas-072', type: 'pemasukan', date: '2026-06-30', description: 'Jimpitan Warga', amount: 22000 },
        { id: 'kas-073', type: 'pengeluaran', date: '2026-06-30', description: 'Lampu LED 4 buah', amount: 150000 },

        // Juli 2026
        { id: 'kas-074', type: 'pemasukan', date: '2026-07-02', description: 'Jimpitan Warga', amount: 35000 },
        { id: 'kas-075', type: 'pemasukan', date: '2026-07-07', description: 'Jimpitan Warga', amount: 50000 },
        { id: 'kas-076', type: 'pemasukan', date: '2026-07-13', description: 'Jimpitan Warga', amount: 57800 },
        { id: 'kas-077', type: 'pemasukan', date: '2026-07-15', description: 'Jimpitan Warga', amount: 36800 },
        { id: 'kas-078', type: 'pengeluaran', date: '2026-07-15', description: 'Makam', amount: 100000 },
        { id: 'kas-079', type: 'pemasukan', date: '2026-07-19', description: 'Jimpitan Warga', amount: 38400 },
        { id: 'kas-080', type: 'pemasukan', date: '2026-07-20', description: 'Jimpitan Warga', amount: 14000 },
        { id: 'kas-081', type: 'pemasukan', date: '2026-07-21', description: 'Jimpitan Warga', amount: 23000 },
        { id: 'kas-082', type: 'pemasukan', date: '2026-07-22', description: 'Jimpitan Warga', amount: 20000 },
        { id: 'kas-083', type: 'pemasukan', date: '2026-07-23', description: 'Jimpitan Warga', amount: 19700 },
        { id: 'kas-084', type: 'pemasukan', date: '2026-07-24', description: 'Jimpitan Warga', amount: 21500 },
        { id: 'kas-085', type: 'pemasukan', date: '2026-07-25', description: 'Jimpitan Warga', amount: 14000 },
        { id: 'kas-086', type: 'pemasukan', date: '2026-07-26', description: 'Jimpitan Warga', amount: 25300 },
        { id: 'kas-087', type: 'pemasukan', date: '2026-07-27', description: 'Jimpitan Warga', amount: 25000 },
        { id: 'kas-088', type: 'pemasukan', date: '2026-07-28', description: 'Jimpitan Warga', amount: 19600 },
        { id: 'kas-089', type: 'pemasukan', date: '2026-07-29', description: 'Jimpitan Warga', amount: 19100 },

        // Agustus 2026
        { id: 'kas-090', type: 'pemasukan', date: '2026-08-02', description: 'Jimpitan Warga', amount: 45000 },
        { id: 'kas-091', type: 'pemasukan', date: '2026-08-03', description: 'Jimpitan Warga', amount: 29000 },
        { id: 'kas-092', type: 'pengeluaran', date: '2026-08-03', description: 'Banner Agustusan pos kampling', amount: 100000 },
        { id: 'kas-093', type: 'pemasukan', date: '2026-08-05', description: 'Jimpitan Warga', amount: 29500 },
        { id: 'kas-094', type: 'pemasukan', date: '2026-08-06', description: 'Jimpitan Warga', amount: 14200 },
        { id: 'kas-095', type: 'pemasukan', date: '2026-08-08', description: 'Jimpitan Warga', amount: 34000 },
        { id: 'kas-096', type: 'pemasukan', date: '2026-08-09', description: 'Jimpitan Warga', amount: 27000 },
        { id: 'kas-097', type: 'pemasukan', date: '2026-08-11', description: 'Jimpitan Warga', amount: 31000 },
        { id: 'kas-098', type: 'pengeluaran', date: '2026-08-15', description: 'Makam', amount: 100000 },
        { id: 'kas-099', type: 'pemasukan', date: '2026-08-18', description: 'Jimpitan Warga', amount: 71000 },
        { id: 'kas-100', type: 'pemasukan', date: '2026-08-19', description: 'Jimpitan Warga', amount: 16500 },
        { id: 'kas-101', type: 'pemasukan', date: '2026-08-21', description: 'Jimpitan Warga', amount: 36500 },
        { id: 'kas-102', type: 'pemasukan', date: '2026-08-24', description: 'Jimpitan Warga', amount: 32000 },
        { id: 'kas-103', type: 'pemasukan', date: '2026-08-27', description: 'Jimpitan Warga', amount: 34000 },

        // September 2026 (Saldo Akhir: 3.347.400)
        { id: 'kas-104', type: 'pemasukan', date: '2026-09-01', description: 'Jimpitan Warga', amount: 42700 },
        { id: 'kas-105', type: 'pengeluaran', date: '2026-09-04', description: 'Konsumsi pengajian mushola', amount: 600000 },
        { id: 'kas-106', type: 'pemasukan', date: '2026-09-06', description: 'Jimpitan Warga', amount: 54400 },
        { id: 'kas-107', type: 'pemasukan', date: '2026-09-09', description: 'Jimpitan Warga', amount: 44100 },
        { id: 'kas-108', type: 'pemasukan', date: '2026-09-14', description: 'Jimpitan Warga', amount: 56200 },
        { id: 'kas-109', type: 'pemasukan', date: '2026-09-15', description: 'Jimpitan Warga', amount: 16000 }
      ]
    },
    galeri: [
      {
        id: 'gal-1',
        type: 'photo',
        title: 'Kerja Bakti Membersihkan Jalan & Taman',
        category: 'Kerja Bakti',
        date: getPreviousDateIso(4),
        url: '/src/assets/images/galeri_kerja_bakti_1796206240218.jpg',
        poster: ''
      },
      {
        id: 'gal-2',
        type: 'photo',
        title: 'Perayaan Lomba Kemerdekaan HUT RI',
        category: 'HUT RI',
        date: getPreviousDateIso(18),
        url: '/src/assets/images/galeri_hut_ri_1796206241407.jpg',
        poster: ''
      },
      {
        id: 'gal-3',
        type: 'photo',
        title: 'Suasana Ronda Malam di Pos Kamling',
        category: 'Ronda & Keamanan',
        date: getPreviousDateIso(7),
        url: '/src/assets/images/galeri_ronda_malam_1796206240808.jpg',
        poster: ''
      },
      {
        id: 'gal-4',
        type: 'photo',
        title: 'Musyawarah Warga & Pengurus RT 07',
        category: 'Rapat Warga',
        date: getPreviousDateIso(11),
        url: '/src/assets/images/galeri_rapat_warga_1796206241787.jpg',
        poster: ''
      },
      {
        id: 'gal-5',
        type: 'video',
        title: 'Video Dokumentasi Kegiatan Kebersamaan Warga',
        category: 'Video Kegiatan',
        date: getPreviousDateIso(2),
        url: '/src/assets/videos/kegiatan_warga_rt07.mp4',
        poster: '/src/assets/images/hero_lingkungan_rt_1796206240809.jpg'
      }
    ],
    cctv: {
      cameraLabel: 'Gerbang Utama & Pos Kamling RT 07 RW 03',
      streamUrl: ''
    }
  };
}

function buildLocalPersistPayload(data) {
  return {
    struktur: data.struktur,
    jimpitan: data.jimpitan,
    cctv: data.cctv,
  };
}

function loadData() {
  const defaults = getDefaultData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildLocalPersistPayload(defaults)));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid store');
    }
    const rawStruktur = parsed.struktur || defaults.struktur;
    const isOldPlaceholderStruktur =
      Array.isArray(rawStruktur.members) &&
      rawStruktur.members.some((m) => m.name === 'Bapak H. Sutrisno');
    const rawJimpitan = parsed.jimpitan || defaults.jimpitan;
    const isOldPlaceholderJimpitan =
      rawJimpitan.saldoAwal === 1250000 &&
      Array.isArray(rawJimpitan.transactions) &&
      rawJimpitan.transactions.some((t) => t.id === 'tx-1');
    return {
      home: defaults.home,
      struktur: isOldPlaceholderStruktur ? defaults.struktur : rawStruktur,
      jimpitan: isOldPlaceholderJimpitan ? defaults.jimpitan : rawJimpitan,
      galeri: [],
      cctv: parsed.cctv || defaults.cctv
    };
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildLocalPersistPayload(defaults)));
    } catch {
      // Ignore storage quota issues on fallback
    }
    return defaults;
  }
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildLocalPersistPayload(data)));
    return true;
  } catch {
    showToast('Penyimpanan browser penuh. Hapus cache browser terlebih dahulu.');
    return false;
  }
}

/* ==========================================================================
   HELPERS (Formatting & Safety)
   ========================================================================== */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('data:video/')
  ) {
    return trimmed;
  }
  return '';
}

function formatRupiah(amount) {
  const num = Number(amount) || 0;
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(num));
  return num < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

function formatDateId(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${months[monthIdx]} ${parts[0]}`;
}

function formatMonthId(ym) {
  const parts = String(ym).split('-');
  if (parts.length !== 2) return ym;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const idx = parseInt(parts[1], 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  return `${months[idx]} ${parts[0]}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function showToast(message) {
  const toast = document.getElementById('adminToast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toast._hideTimer);
  toast._hideTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2600);
}

/* ==========================================================================
   SHARED NAV AUTH ROUTE SYNC
   ========================================================================== */

function syncAuthNavLink() {
  const authLinks = document.querySelectorAll('[data-nav-auth]');
  const loggedIn = isLoggedIn();
  authLinks.forEach((link) => {
    link.setAttribute('href', loggedIn ? 'admin.html' : 'login.html');
  });
}

/* ==========================================================================
   PAGE 1: BERANDA (index.html)
   ========================================================================== */

function buildMediaFallbackHtml(isVideo) {
  return `
    <div class="media-fallback" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        ${
          isVideo
            ? '<rect x="2" y="6" width="14" height="12" rx="2"/><polygon points="16 10 22 7 22 17 16 14"/>'
            : '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>'
        }
      </svg>
      <span>${isVideo ? 'Video belum tersedia' : 'Foto tidak tersedia'}</span>
    </div>
  `;
}

function bindBrokenMediaFallback(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('img, video').forEach((mediaEl) => {
    const parent = mediaEl.parentElement;
    if (!parent) return;
    const src = mediaEl.getAttribute('src') || '';
    if (!src) {
      parent.classList.add('is-broken');
      return;
    }
    mediaEl.addEventListener('error', () => {
      parent.classList.add('is-broken');
    });
  });
}

function applyHomeHeroToDom(homeObj) {
  const headerTitle = document.getElementById('homeHeaderTitle');
  const heroFrame = document.getElementById('heroPhotoFrame');
  const heroImg = document.getElementById('heroPhotoImg');
  const heroBadge = document.getElementById('heroBadgeText');
  const heroTitle = document.getElementById('heroTitleText');
  const welcomeQuote = document.getElementById('welcomeQuoteText');

  if (headerTitle) {
    headerTitle.textContent = homeObj.headerTitle || 'Selamat Datang di Website';
  }

  if (heroImg && heroFrame) {
    const safeHero = sanitizeUrl(homeObj.heroPhoto);
    if (safeHero) {
      if (heroImg.getAttribute('src') !== safeHero) {
        heroImg.src = safeHero;
      }
      heroFrame.classList.remove('is-broken');
    } else {
      heroFrame.classList.add('is-broken');
    }
    if (!heroImg.dataset.errorBound) {
      heroImg.dataset.errorBound = '1';
      heroImg.addEventListener('error', () => {
        heroFrame.classList.add('is-broken');
      });
    }
  }

  if (heroBadge) {
    const badgeVal = (homeObj.heroBadge || '').trim();
    const shouldShow = Boolean(homeObj.heroBadgeEnabled) && badgeVal.length > 0;
    heroBadge.textContent = badgeVal;
    heroBadge.hidden = !shouldShow;
  }

  if (heroTitle) {
    heroTitle.textContent = homeObj.heroTitle || 'LIKASAN RT 07 RW 03';
  }

  if (welcomeQuote) {
    welcomeQuote.textContent =
      homeObj.welcomeQuote ||
      'JANGAN HANYA SLOGAN NYA SAJA GUYUB RUKUN WUJUDKANLAH SLOGAN ITU';
  }
}

function initHomePage() {
  const defaults = getDefaultData();
  let currentHome = { ...defaults.home };
  const infoContainer = document.getElementById('infoLingkunganContainer');
  const heroLoadingIndicator = document.getElementById('heroLoadingIndicator');
  const homeCloudErrorBox = document.getElementById('homeCloudErrorBox');
  const homeCloudErrorText = document.getElementById('homeCloudErrorText');
  const homeCloudRetryBtn = document.getElementById('homeCloudRetryBtn');

  function renderHomeInfos(infosList) {
    if (!infoContainer) return;
    const infos = Array.isArray(infosList) ? infosList : [];
    if (infos.length === 0) {
      infoContainer.innerHTML = '<div class="empty-state">Belum ada informasi terbaru.</div>';
      return;
    }
    const sorted = [...infos].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    infoContainer.innerHTML = `
      <div class="info-grid">
        ${sorted
          .map(
            (item) => `
          <article class="card info-card">
            <div class="info-meta">${escapeHtml(item.category)} &middot; ${escapeHtml(formatDateId(item.date))}</div>
            <h3 class="info-title">${escapeHtml(item.title)}</h3>
            <p class="info-body">${escapeHtml(item.body)}</p>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  }

  function setHomeLoading(loading) {
    if (heroLoadingIndicator) {
      heroLoadingIndicator.hidden = !loading;
    }
  }

  function setHomeError(message) {
    if (!homeCloudErrorBox || !homeCloudErrorText) return;
    if (!message) {
      homeCloudErrorBox.hidden = true;
      homeCloudErrorText.textContent = '';
      return;
    }
    homeCloudErrorText.textContent = message;
    homeCloudErrorBox.hidden = false;
  }

  applyHomeHeroToDom(currentHome);
  renderHomeInfos(currentHome.infos);

  let isFetchingHome = false;

  async function syncHomeMediaFromCloud(showLoadingIndicator = false) {
    if (isFetchingHome) return;
    isFetchingHome = true;
    if (showLoadingIndicator) setHomeLoading(true);
    setHomeError('');

    try {
      const res = await fetchHomeMedia();
      if (!res || !res.configured) {
        setHomeError('Koneksi Supabase belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
        return;
      }

      if (res.home) {
        currentHome = {
          ...defaults.home,
          headerTitle: res.home.headerTitle || defaults.home.headerTitle,
          heroPhoto: res.home.heroPhoto || defaults.home.heroPhoto,
          heroTitle: res.home.heroTitle || defaults.home.heroTitle,
          welcomeQuote: res.home.welcomeQuote || defaults.home.welcomeQuote,
          heroBadge: res.home.heroBadge ?? defaults.home.heroBadge,
          heroBadgeEnabled: Boolean(res.home.heroBadgeEnabled),
          infos: Array.isArray(res.home.infos) ? res.home.infos : defaults.home.infos,
        };
      } else {
        currentHome = { ...defaults.home };
      }

      applyHomeHeroToDom(currentHome);
      renderHomeInfos(currentHome.infos);
    } catch (err) {
      setHomeError(err?.message || 'Gagal menyinkronkan pengaturan beranda dari Supabase.');
    } finally {
      isFetchingHome = false;
      setHomeLoading(false);
    }
  }

  if (homeCloudRetryBtn && !homeCloudRetryBtn.dataset.bound) {
    homeCloudRetryBtn.dataset.bound = '1';
    homeCloudRetryBtn.addEventListener('click', () => {
      void syncHomeMediaFromCloud(true);
    });
  }

  void syncHomeMediaFromCloud(true);
  subscribeHomeMediaRealtime('galeri-erte-home-sync', () => {
    void syncHomeMediaFromCloud(false);
  });

  if (!window.__erteHomeSyncBound) {
    window.__erteHomeSyncBound = true;
    window.addEventListener('focus', () => {
      if (document.body.getAttribute('data-page') === 'home') {
        void syncHomeMediaFromCloud(false);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && document.body.getAttribute('data-page') === 'home') {
        void syncHomeMediaFromCloud(false);
      }
    });
    window.setInterval(() => {
      if (!document.hidden && document.body.getAttribute('data-page') === 'home') {
        void syncHomeMediaFromCloud(false);
      }
    }, 15000);
  }
}

/* ==========================================================================
   PAGE 2: STRUKTUR RT (struktur.html)
   ========================================================================== */

function renderOrgNode(member, isLeader = false) {
  if (isLeader) {
    return `
      <div class="struktur-card-leader">
        <div class="struktur-card-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path d="M3 9.5L12 4l9 5.5H3z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M5 10v8M9 10v8M15 10v8M19 10v8" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
            <path d="M3 18h18v2H3v-2z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="struktur-card-role-leader">${escapeHtml(member.role)}</div>
        <div class="struktur-card-name-leader">${escapeHtml(member.name)}</div>
      </div>
    `;
  }
  return `
    <div class="struktur-card-member">
      <div class="struktur-card-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="8" r="3.6" fill="#475569" stroke="#0f172a" stroke-width="1.5"/>
          <path d="M5 19.5c0-3.4 3.1-5.5 7-5.5s7 2.1 7 5.5" fill="#475569" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="struktur-card-role-member">${escapeHtml(member.role)}</div>
      <div class="struktur-card-name-member">${escapeHtml(member.name)}</div>
    </div>
  `;
}

function updateBranchConnectors() {
  // Horizontal blue bus in .struktur-branch-row spans cleanly across the branch group
}

function initStrukturPage() {
  const data = loadData();
  const treeEl = document.getElementById('orgTreeContainer');
  const visiEl = document.getElementById('visiContent');
  const misiEl = document.getElementById('misiContent');

  if (treeEl) {
    const members = Array.isArray(data.struktur.members) ? data.struktur.members : [];
    const tier1 = members.filter((m) => Number(m.tier) === 1);
    const tier2 = members.filter((m) => Number(m.tier) === 2);
    const tier3 = members.filter((m) => Number(m.tier) === 3);
    const tier4 = members.filter((m) => Number(m.tier) >= 4);

    const tiers = [tier1, tier2, tier3, tier4].filter((group) => group.length > 0);
    if (tiers.length === 0) {
      treeEl.innerHTML = '<div class="empty-state">Data struktur organisasi belum tersedia.</div>';
    } else {
      let html = '';
      tiers.forEach((group, idx) => {
        if (idx > 0) {
          html += '<div class="struktur-vline" aria-hidden="true"></div>';
        }
        if (group.length === 1) {
          html += renderOrgNode(group[0], idx === 0);
        } else {
          html += `
            <div class="struktur-branch-row">
              ${group
                .map(
                  (member) => `
                <div class="struktur-branch-item">
                  ${renderOrgNode(member, idx === 0)}
                </div>
              `
                )
                .join('')}
            </div>
          `;
        }
      });
      treeEl.innerHTML = html;
      window.requestAnimationFrame(updateBranchConnectors);
    }
  }

  if (visiEl) {
    visiEl.textContent = data.struktur.visi || '-';
  }

  if (misiEl) {
    const misi = Array.isArray(data.struktur.misi) ? data.struktur.misi : [];
    misiEl.innerHTML =
      misi.length > 0
        ? misi.map((point) => `<li>${escapeHtml(point)}</li>`).join('')
        : '<li>Belum ada poin misi.</li>';
  }
}

/* ==========================================================================
   PAGE 3: JIMPITAN (jimpitan.html)
   ========================================================================== */

function computeJimpitanSummary(jimpitan) {
  const saldoAwal = Number(jimpitan.saldoAwal) || 0;
  const transactions = Array.isArray(jimpitan.transactions) ? jimpitan.transactions : [];
  const today = getTodayIso();

  let totalPemasukan = 0;
  let totalPengeluaran = 0;
  let pemasukanHariIni = 0;
  let pengeluaranHariIni = 0;
  const incomes = [];
  const expenses = [];
  const monthlyMap = new Map();

  transactions.forEach((tx) => {
    const amount = Number(tx.amount) || 0;
    const isIncome = tx.type === 'pemasukan';
    const ym = String(tx.date || '').slice(0, 7) || 'Lainnya';

    if (!monthlyMap.has(ym)) {
      monthlyMap.set(ym, { ym, income: 0, expense: 0 });
    }
    const monthRow = monthlyMap.get(ym);

    if (isIncome) {
      totalPemasukan += amount;
      incomes.push(tx);
      monthRow.income += amount;
      if (tx.date === today) pemasukanHariIni += amount;
    } else {
      totalPengeluaran += amount;
      expenses.push(tx);
      monthRow.expense += amount;
      if (tx.date === today) pengeluaranHariIni += amount;
    }
  });

  incomes.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  expenses.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const monthlyList = Array.from(monthlyMap.values()).sort((a, b) =>
    String(b.ym).localeCompare(String(a.ym))
  );

  return {
    saldoAwal,
    saldoSaatIni: saldoAwal + totalPemasukan - totalPengeluaran,
    totalPemasukan,
    totalPengeluaran,
    pemasukanHariIni,
    pengeluaranHariIni,
    selisihHariIni: pemasukanHariIni - pengeluaranHariIni,
    incomes,
    expenses,
    monthlyList
  };
}

function formatDateDash(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function initJimpitanPage() {
  const data = loadData();
  const s = computeJimpitanSummary(data.jimpitan);
  const transactions = Array.isArray(data.jimpitan.transactions) ? data.jimpitan.transactions : [];
  const todayIso = getTodayIso();
  const currentYm = todayIso.slice(0, 7);

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('saldoSaatIni', formatRupiah(s.saldoSaatIni));
  setText('todayDateLabel', formatDateDash(todayIso));
  setText('pemasukanHariIni', formatRupiah(s.pemasukanHariIni));
  setText('pengeluaranHariIni', formatRupiah(s.pengeluaranHariIni));

  const selisihEl = document.getElementById('selisihHariIni');
  if (selisihEl) {
    selisihEl.textContent = formatRupiah(s.selisihHariIni);
    selisihEl.classList.remove('jimpitan-val--income', 'jimpitan-val--expense', 'jimpitan-val--balance');
    if (s.selisihHariIni > 0) selisihEl.classList.add('jimpitan-val--income');
    else if (s.selisihHariIni < 0) selisihEl.classList.add('jimpitan-val--expense');
    else selisihEl.classList.add('jimpitan-val--balance');
  }

  // Group all transactions by month (always include current month at top)
  const monthBuckets = new Map();
  monthBuckets.set(currentYm, []);
  transactions.forEach((tx) => {
    const ym = String(tx.date || '').slice(0, 7) || currentYm;
    if (!monthBuckets.has(ym)) monthBuckets.set(ym, []);
    monthBuckets.get(ym).push(tx);
  });

  const sortedMonths = Array.from(monthBuckets.keys()).sort((a, b) => b.localeCompare(a));
  sortedMonths.forEach((ym) => {
    monthBuckets.get(ym).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  });

  // Month Expense Dropdown
  const monthDropdown = document.getElementById('monthSelectDropdown');
  let selectedYm = currentYm;

  function updateMonthlyExpenseCard() {
    const list = monthBuckets.get(selectedYm) || [];
    const totalExpense = list
      .filter((tx) => tx.type !== 'pemasukan')
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    setText('selectedMonthLabel', formatMonthId(selectedYm));
    setText('selectedMonthExpense', formatRupiah(totalExpense));
  }

  if (monthDropdown) {
    monthDropdown.innerHTML = sortedMonths
      .map((ym) => `<option value="${escapeHtml(ym)}">${escapeHtml(formatMonthId(ym))}</option>`)
      .join('');
    monthDropdown.value = selectedYm;
    monthDropdown.addEventListener('change', (e) => {
      selectedYm = e.target.value;
      updateMonthlyExpenseCard();
    });
  }
  updateMonthlyExpenseCard();

  // Monthly Collapsible Accordions (first month open by default, others collapsed)
  const monthsContainer = document.getElementById('jimpitanMonthsContainer');
  const openMonths = new Set([sortedMonths[0]]);
  const expandedAllMonths = new Set();

  function renderMonthsAccordion() {
    if (!monthsContainer) return;
    monthsContainer.innerHTML = sortedMonths
      .map((ym) => {
        const txs = monthBuckets.get(ym) || [];
        const isOpen = openMonths.has(ym);
        const showAll = expandedAllMonths.has(ym);
        const visibleTxs = showAll ? txs : txs.slice(0, 3);
        const hasMore = txs.length > 3 && !showAll;

        let bodyHtml = '';
        if (isOpen) {
          if (txs.length === 0) {
            bodyHtml = `<div class="jimpitan-month-body"><p class="jimpitan-month-empty">Belum ada transaksi pada bulan ini.</p></div>`;
          } else {
            bodyHtml = `
              <div class="jimpitan-month-body">
                <div class="jimpitan-tx-list">
                  ${visibleTxs
                    .map((tx) => {
                      const isIncome = tx.type === 'pemasukan';
                      const amtClass = isIncome ? 'jimpitan-val--income' : 'jimpitan-val--expense';
                      const typeLabel = isIncome ? 'Pemasukan' : 'Pengeluaran';
                      const sign = isIncome ? '+' : '-';
                      return `
                    <div class="jimpitan-tx-row">
                      <div class="jimpitan-tx-info">
                        <p class="jimpitan-tx-desc">${escapeHtml(tx.description)}</p>
                        <p class="jimpitan-tx-meta">${escapeHtml(typeLabel)} &middot; ${escapeHtml(formatDateId(tx.date))}</p>
                      </div>
                      <div class="jimpitan-tx-amount ${amtClass} tabular-nums">${sign} ${escapeHtml(formatRupiah(tx.amount))}</div>
                    </div>
                  `;
                    })
                    .join('')}
                </div>
                ${
                  hasMore
                    ? `<div class="jimpitan-show-all-wrap">
                        <button type="button" class="jimpitan-show-all-btn" data-show-all-month="${escapeHtml(ym)}">
                          Lihat semua transaksi (${txs.length - 3} lainnya)
                        </button>
                      </div>`
                    : ''
                }
              </div>
            `;
          }
        }

        return `
          <div class="jimpitan-month-accordion">
            <div class="jimpitan-month-header">
              <div class="jimpitan-month-head-left">
                <span class="jimpitan-month-icon" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </span>
                <div>
                  <p class="jimpitan-month-name">${escapeHtml(formatMonthId(ym))}</p>
                  <p class="jimpitan-month-count">${txs.length} transaksi tercatat</p>
                </div>
              </div>
              <button
                type="button"
                class="jimpitan-month-toggle ${isOpen ? 'jimpitan-month-toggle--open' : 'jimpitan-month-toggle--closed'}"
                data-toggle-month="${escapeHtml(ym)}"
                aria-expanded="${isOpen ? 'true' : 'false'}"
              >
                <span>${isOpen ? '▲ Sembunyikan' : '▼ Buka'}</span>
              </button>
            </div>
            ${bodyHtml}
          </div>
        `;
      })
      .join('');
  }

  if (monthsContainer) {
    monthsContainer.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-toggle-month]');
      const showAllBtn = e.target.closest('[data-show-all-month]');
      if (toggleBtn) {
        const ym = toggleBtn.getAttribute('data-toggle-month');
        if (!ym) return;
        if (openMonths.has(ym)) openMonths.delete(ym);
        else openMonths.add(ym);
        renderMonthsAccordion();
      } else if (showAllBtn) {
        const ym = showAllBtn.getAttribute('data-show-all-month');
        if (!ym) return;
        expandedAllMonths.add(ym);
        renderMonthsAccordion();
      }
    });
  }

  renderMonthsAccordion();
}

/* ==========================================================================
   PAGE 4: GALERI & LIGHTBOX (galeri.html)
   ========================================================================== */

async function initGaleriPage() {
  let allItems = [];
  let isLoadingCloud = true;
  let cloudError = '';

  const searchInput = document.getElementById('gallerySearchInput');
  const searchClearBtn = document.getElementById('gallerySearchClearBtn');
  const statsLine = document.getElementById('galleryStatsLine');
  const filterBtns = document.querySelectorAll('[data-gallery-type]');
  const gridContainer = document.getElementById('galleryGridContainer');
  const navStrip = document.querySelector('.jimpitan-nav-strip');

  function syncStickyNavOffset() {
    if (!navStrip) return;
    const height = Math.ceil(navStrip.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--sticky-nav-offset', `${height}px`);
  }

  syncStickyNavOffset();
  window.addEventListener('resize', syncStickyNavOffset);
  if (typeof ResizeObserver !== 'undefined' && navStrip) {
    new ResizeObserver(syncStickyNavOffset).observe(navStrip);
  }

  const lightbox = document.getElementById('galleryLightbox');
  const lightboxMediaBox = document.getElementById('lightboxMediaBox');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxMeta = document.getElementById('lightboxMeta');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const thumbStrip = document.getElementById('lightboxThumbStrip');
  const closeBtn = document.getElementById('lightboxCloseBtn');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');

  let activeMediaType = 'all';
  let searchQuery = '';
  let filteredItems = [];
  let currentIndex = 0;

  function updateStatsLine() {
    if (!statsLine) return;
    if (isLoadingCloud) {
      statsLine.textContent = 'Memuat dokumentasi dari Supabase...';
      return;
    }
    if (cloudError && allItems.length === 0) {
      statsLine.textContent = 'Gagal memuat galeri dari Supabase';
      return;
    }
    const photoCount = allItems.filter((item) => item.type !== 'video').length;
    const videoCount = allItems.filter((item) => item.type === 'video').length;
    statsLine.textContent = `${photoCount} Foto · ${videoCount} Video · ${allItems.length} Dokumentasi`;
  }

  function renderGrid() {
    if (!gridContainer) return;
    if (isLoadingCloud && allItems.length === 0) {
      gridContainer.innerHTML = `
        <div class="empty-state cloud-loading-state" role="status" aria-live="polite">
          <span class="cloud-spinner" aria-hidden="true"></span>
          <span>Memuat galeri foto dan video warga dari Supabase...</span>
        </div>
      `;
      return;
    }

    if (cloudError && allItems.length === 0) {
      gridContainer.innerHTML = `
        <div class="empty-state cloud-error-state" role="alert">
          <p>${escapeHtml(cloudError)}</p>
          <button type="button" class="btn btn-outline btn-sm" id="galleryRetryBtn">Coba Lagi</button>
        </div>
      `;
      const retryBtn = document.getElementById('galleryRetryBtn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          void refreshGalleryFromCloud(true);
        });
      }
      return;
    }

    const q = searchQuery.trim().toLowerCase();
    filteredItems = allItems.filter((item) => {
      const isVideo = item.type === 'video';
      if (activeMediaType === 'photo' && isVideo) return false;
      if (activeMediaType === 'video' && !isVideo) return false;
      if (!q) return true;
      const typeLabel = isVideo ? 'video' : 'foto';
      return (
        String(item.title || '').toLowerCase().includes(q) ||
        typeLabel.includes(q)
      );
    });

    if (filteredItems.length === 0) {
      gridContainer.innerHTML =
        '<div class="empty-state">Tidak ada foto atau video yang sesuai dengan filter atau pencarian.</div>';
      return;
    }

    const useFeaturedSpotlight = filteredItems.length >= 2;

    gridContainer.innerHTML = `
      <div class="gallery-grid">
        ${filteredItems
          .map((item, idx) => {
            const safeUrl = sanitizeUrl(item.url);
            const safePoster = sanitizeUrl(item.poster);
            const isVideo = item.type === 'video';
            const isFeatured = useFeaturedSpotlight && idx === 0;
            const thumbHtml = isVideo
              ? safePoster
                ? `<img src="${escapeHtml(safePoster)}" alt="${escapeHtml(item.title)}" referrerpolicy="no-referrer" />`
                : `<video src="${escapeHtml(safeUrl)}" muted preload="metadata"></video>`
              : `<img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(item.title)}" referrerpolicy="no-referrer" />`;

            return `
            <button type="button" class="card gallery-card${isFeatured ? ' gallery-card--featured' : ''}" data-gallery-index="${idx}">
              <div class="gallery-thumb-wrap">
                ${thumbHtml}
                ${buildMediaFallbackHtml(isVideo)}
                ${
                  isVideo
                    ? `<div class="gallery-video-indicator" aria-hidden="true">
                        <span class="gallery-play-circle">
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                        </span>
                      </div>`
                    : ''
                }
              </div>
              ${isFeatured ? '<div class="gallery-featured-scrim" aria-hidden="true"></div>' : ''}
              <div class="gallery-card-body">
                <h3 class="gallery-card-title">${escapeHtml(item.title)}</h3>
                <div class="gallery-card-meta tabular-nums">${isVideo ? 'Video' : 'Foto'} &middot; ${escapeHtml(formatDateId(item.date))}</div>
                ${isFeatured ? '<span class="gallery-featured-cta">Buka Pratinjau &rarr;</span>' : ''}
              </div>
            </button>
          `;
          })
          .join('')}
      </div>
    `;
    bindBrokenMediaFallback(gridContainer);
  }

  function stopLightboxVideo() {
    if (!lightboxMediaBox) return;
    const vid = lightboxMediaBox.querySelector('video');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    }
  }

  function renderLightboxItem() {
    const item = filteredItems[currentIndex];
    if (!item || !lightboxMediaBox) return;
    stopLightboxVideo();

    const safeUrl = sanitizeUrl(item.url);
    const isVideo = item.type === 'video';
    if (isVideo) {
      lightboxMediaBox.innerHTML = `
        <video controls autoplay playsinline src="${escapeHtml(safeUrl)}">
          Browser Anda tidak mendukung pemutaran video HTML5.
        </video>
      `;
    } else {
      lightboxMediaBox.innerHTML = `
        <img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(item.title)}" referrerpolicy="no-referrer" />
      `;
    }

    if (lightboxTitle) lightboxTitle.textContent = item.title;
    if (lightboxMeta) {
      lightboxMeta.textContent = `${isVideo ? 'Video' : 'Foto'} · ${formatDateId(item.date)}`;
    }
    if (lightboxCounter) {
      lightboxCounter.textContent = `${currentIndex + 1} / ${filteredItems.length}`;
    }

    if (thumbStrip) {
      if (filteredItems.length <= 1) {
        thumbStrip.innerHTML = '';
        thumbStrip.hidden = true;
      } else {
        thumbStrip.hidden = false;
        thumbStrip.innerHTML = filteredItems
          .map((thumbItem, idx) => {
            const thumbIsVideo = thumbItem.type === 'video';
            const thumbPoster = sanitizeUrl(thumbItem.poster);
            const thumbSrc = sanitizeUrl(thumbItem.url);
            const thumbMedia =
              thumbIsVideo && !thumbPoster
                ? `<video src="${escapeHtml(thumbSrc)}" muted preload="metadata"></video>`
                : `<img src="${escapeHtml(thumbIsVideo ? thumbPoster : thumbSrc)}" alt="${escapeHtml(thumbItem.title)}" referrerpolicy="no-referrer" />`;
            return `
              <button
                type="button"
                class="lightbox-thumb-btn${idx === currentIndex ? ' active' : ''}"
                data-lightbox-thumb="${idx}"
                aria-label="Lihat ${escapeHtml(thumbItem.title)}"
                aria-current="${idx === currentIndex ? 'true' : 'false'}"
              >
                ${thumbMedia}
              </button>
            `;
          })
          .join('');
        const activeThumb = thumbStrip.querySelector('.lightbox-thumb-btn.active');
        if (activeThumb) {
          activeThumb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        }
      }
    }
  }

  function openLightbox(index) {
    if (!lightbox || filteredItems.length === 0) return;
    currentIndex = index;
    renderLightboxItem();
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightbox) return;
    stopLightboxVideo();
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    const url = new URL(window.location.href);
    if (url.searchParams.has('item')) {
      url.searchParams.delete('item');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }

  function stepLightbox(delta) {
    if (filteredItems.length === 0) return;
    currentIndex = (currentIndex + delta + filteredItems.length) % filteredItems.length;
    renderLightboxItem();
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextType = btn.getAttribute('data-gallery-type') || 'all';
      if (nextType === activeMediaType) return;
      activeMediaType = nextType;
      filterBtns.forEach((otherBtn) => {
        const isActive = otherBtn === btn;
        otherBtn.classList.toggle('active', isActive);
        otherBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      renderGrid();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value || '';
      if (searchClearBtn) {
        searchClearBtn.hidden = searchQuery.trim().length === 0;
      }
      renderGrid();
    });
  }

  if (searchClearBtn && searchInput) {
    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClearBtn.hidden = true;
      renderGrid();
      searchInput.focus();
    });
  }

  if (gridContainer) {
    gridContainer.addEventListener('click', (e) => {
      const card = e.target.closest('[data-gallery-index]');
      if (!card) return;
      const idx = parseInt(card.getAttribute('data-gallery-index') || '0', 10);
      openLightbox(idx);
    });
  }

  if (thumbStrip) {
    thumbStrip.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lightbox-thumb]');
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-lightbox-thumb') || '0', 10);
      if (!Number.isNaN(idx) && idx >= 0 && idx < filteredItems.length) {
        currentIndex = idx;
        renderLightboxItem();
      }
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (prevBtn) prevBtn.addEventListener('click', () => stepLightbox(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => stepLightbox(1));

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  let realtimeAttached = false;
  let lastCloudSignature = '';

  async function refreshGalleryFromCloud(isInitial = false) {
    if (isInitial) {
      isLoadingCloud = true;
      cloudError = '';
      updateStatsLine();
      renderGrid();
    }
    try {
      const res = await fetchGalleryItems();
      if (!res || !res.configured) {
        isLoadingCloud = false;
        allItems = [];
        cloudError =
          'Koneksi Supabase belum dikonfigurasi. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terlebih dahulu.';
        updateStatsLine();
        renderGrid();
        return;
      }

      const nextItems = [...(Array.isArray(res.items) ? res.items : [])].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      );
      const nextSignature = JSON.stringify(nextItems);
      isLoadingCloud = false;
      cloudError = '';

      if (nextSignature !== lastCloudSignature || isInitial) {
        lastCloudSignature = nextSignature;
        allItems = nextItems;
        updateStatsLine();
        renderGrid();
      }

      if (!realtimeAttached) {
        realtimeAttached = true;
        subscribeGalleryRealtime('galeri-erte-public-sync', () => {
          void refreshGalleryFromCloud(false);
        });
      }
    } catch (err) {
      isLoadingCloud = false;
      cloudError = err?.message || 'Gagal memuat galeri foto dari database Supabase.';
      updateStatsLine();
      renderGrid();
    }
  }

  await refreshGalleryFromCloud(true);

  const targetItemId = new URLSearchParams(window.location.search).get('item');
  if (targetItemId) {
    const matchIdx = filteredItems.findIndex((it) => String(it.id) === targetItemId);
    if (matchIdx !== -1) {
      openLightbox(matchIdx);
    }
  }

  if (!window.__erteGallerySyncBound) {
    window.__erteGallerySyncBound = true;
    window.addEventListener('focus', () => {
      void refreshGalleryFromCloud(false);
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        void refreshGalleryFromCloud(false);
      }
    });
    window.setInterval(() => {
      if (!document.hidden && document.body.getAttribute('data-page') === 'galeri') {
        void refreshGalleryFromCloud(false);
      }
    }, 15000);
  }
}

/* ==========================================================================
   PAGE 5: CCTV (cctv.html)
   ========================================================================== */

function initCctvPage() {
  const data = loadData();
  const container = document.getElementById('cctvContainer');
  if (!container) return;

  const streamUrl = sanitizeUrl(data.cctv && data.cctv.streamUrl);
  const label = (data.cctv && data.cctv.cameraLabel) || 'CCTV Lingkungan RT 07 RW 03';

  if (!streamUrl) {
    container.innerHTML = `
      <div class="card cctv-empty-card">
        <div class="cctv-icon-wrap" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M23 7l-7 5 7 5V7z" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
          </svg>
        </div>
        <p class="cctv-message">CCTV belum terhubung ke server streaming.</p>
        <p class="cctv-submessage">Admin dapat mengatur alamat server streaming melalui halaman Dashboard Admin.</p>
      </div>
    `;
    return;
  }

  const isVideoFile = /\.(mp4|webm|ogg)(\?.*)?$/i.test(streamUrl) || streamUrl.startsWith('data:video/');
  const playerHtml = isVideoFile
    ? `<video controls autoplay playsinline src="${escapeHtml(streamUrl)}"></video>`
    : `<iframe src="${escapeHtml(streamUrl)}" title="${escapeHtml(label)}" allowfullscreen></iframe>`;

  container.innerHTML = `
    <div class="card cctv-stream-card">
      <div class="cctv-player-wrap">${playerHtml}</div>
      <div class="card-padded">
        <h2 class="section-heading" style="margin-bottom: 4px;">${escapeHtml(label)}</h2>
        <p class="page-subtitle" style="margin: 0;">Alamat stream terhubung dari pengaturan admin RT 07 RW 03.</p>
      </div>
    </div>
  `;
}

/* ==========================================================================
   PAGE 6: LOGIN ADMIN (login.html)
   ========================================================================== */

async function initLoginPage() {
  if (isLoggedIn()) {
    const serverOk = await checkAdminSession();
    if (serverOk) {
      window.location.href = 'admin.html';
      return;
    }
    setLoggedIn(false);
  }

  const form = document.getElementById('loginForm');
  const errBox = document.getElementById('loginError');
  const userField = document.getElementById('loginUsername');
  const passField = document.getElementById('loginPassword');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = (userField?.value || '').trim();
    const p = passField?.value || '';

    if (errBox) errBox.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;

    try {
      const ok = await loginAdminSession(u, p);
      if (ok) {
        setLoggedIn(true);
        window.location.href = 'admin.html';
      } else if (errBox) {
        errBox.textContent = 'Username atau password salah. Silakan coba kembali.';
        errBox.style.display = 'block';
      }
    } catch (err) {
      if (errBox) {
        errBox.textContent =
          err?.message || 'Username atau password salah. Silakan coba kembali.';
        errBox.style.display = 'block';
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ==========================================================================
   PAGE 7: ADMIN DASHBOARD (admin.html)
   ========================================================================== */

function initAdminPage() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  void checkAdminSession().then((ok) => {
    if (!ok) {
      setLoggedIn(false);
      window.location.href = 'login.html';
    }
  });

  let data = loadData();
  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function setElText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function isValidIsoDate(val) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(val || ''))) return false;
    const [y, m, d] = val.split('-').map((n) => parseInt(n, 10));
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function showInlineAlert(el, message, type = 'error') {
    if (!el) return;
    el.textContent = message;
    el.className = `alert-box ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    el.style.display = 'block';
  }

  function clearInlineAlert(el) {
    if (!el) return;
    el.textContent = '';
    el.style.display = 'none';
  }

  function formatCompactRp(num) {
    const n = Math.abs(Number(num) || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}jt`;
    if (n >= 1000) return `${Math.round(n / 1000)}rb`;
    return String(n);
  }

  function formatShortMonth(ym) {
    const parts = String(ym).split('-');
    if (parts.length !== 2) return ym;
    const idx = parseInt(parts[1], 10) - 1;
    if (idx < 0 || idx > 11) return ym;
    return `${SHORT_MONTHS[idx]} '${parts[0].slice(-2)}`;
  }

  function getSortedTransactions(list) {
    return [...(Array.isArray(list) ? list : [])].sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
  }

  /* --- Tab Switching & Logout --- */
  const tabButtons = document.querySelectorAll('[data-admin-tab]');
  const panels = document.querySelectorAll('[data-admin-panel]');
  const subTabButtons = document.querySelectorAll('[data-jimpitan-subtab]');
  const subPanels = document.querySelectorAll('[data-jimpitan-subpanel]');
  const logoutBtn = document.getElementById('adminLogoutBtn');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-admin-tab');
      tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
      panels.forEach((p) => p.classList.toggle('active', p.getAttribute('data-admin-panel') === target));
    });
  });

  function switchJimpitanSubtab(target) {
    subTabButtons.forEach((b) => b.classList.toggle('active', b.getAttribute('data-jimpitan-subtab') === target));
    subPanels.forEach((p) => p.classList.toggle('active', p.getAttribute('data-jimpitan-subpanel') === target));
  }

  subTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-jimpitan-subtab');
      if (target) switchJimpitanSubtab(target);
    });
  });

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutAdminSession();
      setLoggedIn(false);
      window.location.href = 'index.html';
    });
  }

  /* --- Modal Konfirmasi Global (Hapus / Impor JSON) --- */
  const confirmModal = document.getElementById('confirmModal');
  const confirmModalTitle = document.getElementById('confirmModalTitle');
  const confirmModalMessage = document.getElementById('confirmModalMessage');
  const confirmModalDetail = document.getElementById('confirmModalDetail');
  const confirmModalCancelBtn = document.getElementById('confirmModalCancelBtn');
  const confirmModalYesBtn = document.getElementById('confirmModalYesBtn');
  let confirmCallback = null;

  function closeConfirmModal() {
    if (!confirmModal) return;
    confirmModal.classList.remove('is-open');
    confirmCallback = null;
  }

  function openConfirmModal({ title, message, detail, yesLabel = 'YA', yesClass = 'btn-danger', onConfirm }) {
    if (!confirmModal) return;
    if (confirmModalTitle) confirmModalTitle.textContent = title || 'Konfirmasi';
    if (confirmModalMessage) confirmModalMessage.textContent = message || '';
    if (confirmModalDetail) {
      confirmModalDetail.textContent = detail || '';
      confirmModalDetail.style.display = detail ? 'block' : 'none';
    }
    if (confirmModalYesBtn) {
      confirmModalYesBtn.textContent = yesLabel;
      confirmModalYesBtn.className = `btn ${yesClass}`;
    }
    confirmCallback = onConfirm;
    confirmModal.classList.add('is-open');
  }

  if (confirmModalCancelBtn) confirmModalCancelBtn.addEventListener('click', closeConfirmModal);
  if (confirmModalYesBtn) {
    confirmModalYesBtn.addEventListener('click', () => {
      const cb = confirmCallback;
      closeConfirmModal();
      if (typeof cb === 'function') cb();
    });
  }
  if (confirmModal) {
    confirmModal.addEventListener('click', (e) => {
      if (e.target === confirmModal) closeConfirmModal();
    });
  }

  /* --- Modal Edit Transaksi Jimpitan --- */
  const txEditModal = document.getElementById('txEditModal');
  const txEditModalCloseBtn = document.getElementById('txEditModalCloseBtn');
  const txEditCancelBtn = document.getElementById('txEditCancelBtn');
  const txEditModalForm = document.getElementById('txEditModalForm');
  const modalTxId = document.getElementById('modalTxId');
  const modalTxAlert = document.getElementById('modalTxAlert');
  const modalTxType = document.getElementById('modalTxType');
  const modalTxDate = document.getElementById('modalTxDate');
  const modalTxAmount = document.getElementById('modalTxAmount');
  const modalTxAmountPreview = document.getElementById('modalTxAmountPreview');
  const modalTxDesc = document.getElementById('modalTxDesc');
  const txEditSaveBtn = document.getElementById('txEditSaveBtn');

  function parseRupiahDigits(raw) {
    const digits = String(raw ?? '').replace(/\D+/g, '');
    return digits ? Number(digits) : 0;
  }

  function formatDotsFromDigits(raw) {
    const digits = String(raw ?? '').replace(/\D+/g, '');
    if (!digits) return '';
    const cleaned = digits.replace(/^0+(?=\d)/, '');
    return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatDotsFromNumber(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function updateAmountPreview(inputEl, previewEl) {
    if (!inputEl || !previewEl) return;
    const val = parseRupiahDigits(inputEl.value);
    previewEl.textContent = `Format: ${formatRupiah(Number.isFinite(val) && val > 0 ? val : 0)}`;
  }

  function bindAutoDotInput(inputEl, previewEl) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => {
      const rawVal = String(inputEl.value || '');
      const selStart = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : rawVal.length;
      const digitsBeforeCursor = rawVal.slice(0, selStart).replace(/\D+/g, '').length;
      const rawDigits = rawVal.replace(/\D+/g, '');
      const cleaned = rawDigits ? rawDigits.replace(/^0+(?=\d)/, '') : '';
      const formatted = cleaned ? cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
      const strippedZeros = rawDigits.length - cleaned.length;
      const targetDigitsBefore = Math.max(0, digitsBeforeCursor - strippedZeros);

      let newCursorPos = formatted.length;
      if (targetDigitsBefore === 0) {
        newCursorPos = 0;
      } else {
        let seen = 0;
        for (let i = 0; i < formatted.length; i += 1) {
          if (/\d/.test(formatted[i])) {
            seen += 1;
            if (seen === targetDigitsBefore) {
              newCursorPos = i + 1;
              break;
            }
          }
        }
      }

      inputEl.value = formatted;
      if (typeof inputEl.setSelectionRange === 'function') {
        try {
          inputEl.setSelectionRange(newCursorPos, newCursorPos);
        } catch {
          // Ignore selection range errors on unsupported inputs
        }
      }
      updateAmountPreview(inputEl, previewEl);
    });
  }

  function closeTxEditModal() {
    if (!txEditModal) return;
    txEditModal.classList.remove('is-open');
    clearInlineAlert(modalTxAlert);
  }

  function openTxEditModal(txId) {
    const txs = data.jimpitan?.transactions || [];
    const found = txs.find((t) => t.id === txId);
    if (!found || !txEditModal) return;
    clearInlineAlert(modalTxAlert);
    if (modalTxId) modalTxId.value = found.id;
    if (modalTxType) modalTxType.value = found.type === 'pengeluaran' ? 'pengeluaran' : 'pemasukan';
    if (modalTxDate) modalTxDate.value = found.date || getTodayIso();
    if (modalTxAmount) modalTxAmount.value = formatDotsFromNumber(Number(found.amount) || 0);
    if (modalTxDesc) modalTxDesc.value = found.description || '';
    updateAmountPreview(modalTxAmount, modalTxAmountPreview);
    txEditModal.classList.add('is-open');
  }

  bindAutoDotInput(modalTxAmount, modalTxAmountPreview);
  if (txEditModalCloseBtn) txEditModalCloseBtn.addEventListener('click', closeTxEditModal);
  if (txEditModal) {
    txEditModal.addEventListener('click', (e) => {
      if (e.target === txEditModal) closeTxEditModal();
    });
  }
  if (txEditCancelBtn) txEditCancelBtn.addEventListener('click', closeTxEditModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (confirmModal?.classList.contains('is-open')) closeConfirmModal();
      else if (txEditModal?.classList.contains('is-open')) closeTxEditModal();
      else if (printFallbackModal?.classList.contains('is-open')) closePrintFallbackModal();
      else if (shareDailyPhotoModal?.classList.contains('is-open')) closeShareDailyPhotoModal();
    }
  });

  /* --- References for Jimpitan Dashboard, Pemasukan, Pengeluaran, Riwayat, Laporan, Saldo --- */
  const dashMonthlyChart = document.getElementById('dashMonthlyChart');

  const incomeAddForm = document.getElementById('incomeAddForm');
  const incomeFormAlert = document.getElementById('incomeFormAlert');
  const incomeDateInput = document.getElementById('incomeDateInput');
  const incomeAmountInput = document.getElementById('incomeAmountInput');
  const incomeAmountPreview = document.getElementById('incomeAmountPreview');
  const incomeDescInput = document.getElementById('incomeDescInput');
  const incomeSubmitBtn = document.getElementById('incomeSubmitBtn');

  const expenseAddForm = document.getElementById('expenseAddForm');
  const expenseFormAlert = document.getElementById('expenseFormAlert');
  const expenseDateInput = document.getElementById('expenseDateInput');
  const expenseAmountInput = document.getElementById('expenseAmountInput');
  const expenseAmountPreview = document.getElementById('expenseAmountPreview');
  const expenseDescInput = document.getElementById('expenseDescInput');
  const expenseSubmitBtn = document.getElementById('expenseSubmitBtn');

  const categoryHistoryButtons = document.querySelectorAll('[data-open-history-category]');
  const categoryDrawer = document.getElementById('categoryDrawer');
  const categoryDrawerTitle = document.getElementById('categoryDrawerTitle');
  const categoryDrawerSearch = document.getElementById('categoryDrawerSearch');
  const categoryDrawerCloseBtn = document.getElementById('categoryDrawerCloseBtn');
  const categoryDrawerTableBody = document.getElementById('categoryDrawerTableBody');
  let activeCategoryDrawer = null;

  const reportMonthSelect = document.getElementById('reportMonthSelect');
  const reportYearSelect = document.getElementById('reportYearSelect');
  const printReportBtn = document.getElementById('printReportBtn');
  const repYearlyTableBody = document.getElementById('repYearlyTableBody');

  if (incomeDateInput && !incomeDateInput.value) incomeDateInput.value = getTodayIso();
  if (expenseDateInput && !expenseDateInput.value) expenseDateInput.value = getTodayIso();

  bindAutoDotInput(incomeAmountInput, incomeAmountPreview);
  bindAutoDotInput(expenseAmountInput, expenseAmountPreview);

  /* --- Render Dashboard & Grafik Bulanan --- */
  function renderDashboard() {
    const summary = computeJimpitanSummary(data.jimpitan);
    const txs = data.jimpitan?.transactions || [];
    const currentYm = getTodayIso().slice(0, 7);

    let pemasukanBulanIni = 0;
    let pengeluaranBulanIni = 0;
    const monthAgg = new Map();

    txs.forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      const ym = String(tx.date || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) {
        if (!monthAgg.has(ym)) monthAgg.set(ym, { ym, income: 0, expense: 0 });
        const bucket = monthAgg.get(ym);
        if (tx.type === 'pemasukan') bucket.income += amount;
        else bucket.expense += amount;
      }
      if (ym === currentYm) {
        if (tx.type === 'pemasukan') pemasukanBulanIni += amount;
        else pengeluaranBulanIni += amount;
      }
    });

    setElText('adminTodayDate', formatDateDash(getTodayIso()));
    setElText('dashSaldoSaatIni', formatRupiah(summary.saldoSaatIni));
    setElText('dashTotalPemasukan', formatRupiah(summary.totalPemasukan));
    setElText('dashTotalPengeluaran', formatRupiah(summary.totalPengeluaran));
    setElText('dashJumlahTransaksi', String(txs.length));
    setElText('dashPemasukanHariIni', formatRupiah(summary.pemasukanHariIni));
    setElText('dashPengeluaranHariIni', formatRupiah(summary.pengeluaranHariIni));
    setElText('dashPemasukanBulanIni', formatRupiah(pemasukanBulanIni));
    setElText('dashPengeluaranBulanIni', formatRupiah(pengeluaranBulanIni));
    setElText('expenseAvailableBalance', formatRupiah(summary.saldoSaatIni));

    if (!dashMonthlyChart) return;
    const months = Array.from(monthAgg.values()).sort((a, b) => a.ym.localeCompare(b.ym));
    if (months.length === 0) {
      dashMonthlyChart.innerHTML = '<div class="empty-state">Belum ada transaksi bulanan untuk ditampilkan pada grafik.</div>';
      return;
    }

    const maxVal = Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));
    dashMonthlyChart.innerHTML = `
      <div class="chart-bars-grid">
        ${months
          .map((m) => {
            const inPct = m.income > 0 ? Math.max(4, Math.round((m.income / maxVal) * 100)) : 0;
            const outPct = m.expense > 0 ? Math.max(4, Math.round((m.expense / maxVal) * 100)) : 0;
            const titleText = `${formatMonthId(m.ym)} — Pemasukan: ${formatRupiah(m.income)}, Pengeluaran: ${formatRupiah(m.expense)}`;
            return `
              <div class="chart-month-col" title="${escapeHtml(titleText)}">
                <div class="chart-bar-pair">
                  <div class="chart-bar chart-bar--income ${m.income === 0 ? 'chart-bar--zero' : ''}" style="height: ${inPct}%;" title="Pemasukan: ${escapeHtml(formatRupiah(m.income))}"></div>
                  <div class="chart-bar chart-bar--expense ${m.expense === 0 ? 'chart-bar--zero' : ''}" style="height: ${outPct}%;" title="Pengeluaran: ${escapeHtml(formatRupiah(m.expense))}"></div>
                </div>
                <span class="chart-month-label">${escapeHtml(formatShortMonth(m.ym))}</span>
                <span class="chart-month-totals tabular-nums">
                  <span style="color: var(--income-text);">+${escapeHtml(formatCompactRp(m.income))}</span><br />
                  <span style="color: var(--expense-text);">-${escapeHtml(formatCompactRp(m.expense))}</span>
                </span>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  /* --- Render Kategori Riwayat Pemasukan & Pengeluaran --- */
  function renderRecentTxSummary() {
    const summary = computeJimpitanSummary(data.jimpitan);
    setElText('recentIncomeTotal', formatRupiah(summary.totalPemasukan));
    setElText('recentIncomeCount', `${summary.incomes.length} transaksi`);
    setElText('recentExpenseTotal', formatRupiah(summary.totalPengeluaran));
    setElText('recentExpenseCount', `${summary.expenses.length} transaksi`);
  }

  /* --- Populate Year Selectors --- */
  function getAvailableYears() {
    const yearSet = new Set([getTodayIso().slice(0, 4)]);
    (data.jimpitan?.transactions || []).forEach((tx) => {
      const yr = String(tx.date || '').slice(0, 4);
      if (/^\d{4}$/.test(yr)) yearSet.add(yr);
    });
    return Array.from(yearSet).sort((a, b) => b.localeCompare(a));
  }

  function syncYearDropdowns(initDefaults = false) {
    const years = getAvailableYears();

    if (reportYearSelect) {
      const prevYear = reportYearSelect.value;
      reportYearSelect.innerHTML = years
        .map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`)
        .join('');

      if (initDefaults || !years.includes(prevYear)) {
        const sortedTxs = getSortedTransactions(data.jimpitan?.transactions);
        const latestYm = sortedTxs[0]?.date?.slice(0, 7) || getTodayIso().slice(0, 7);
        const [defYear, defMonth] = latestYm.split('-');
        reportYearSelect.value = years.includes(defYear) ? defYear : years[0];
        if (reportMonthSelect && /^\d{2}$/.test(defMonth)) {
          reportMonthSelect.value = defMonth;
        }
      } else {
        reportYearSelect.value = prevYear;
      }
    }
  }

  /* --- Render Laci Kategori (Saat Pemasukan atau Pengeluaran Diklik) --- */
  function renderCategoryDrawer() {
    categoryHistoryButtons.forEach((btn) => {
      btn.classList.toggle(
        'is-active',
        activeCategoryDrawer !== null && btn.getAttribute('data-open-history-category') === activeCategoryDrawer
      );
    });

    if (!categoryDrawer || !categoryDrawerTableBody) return;
    if (!activeCategoryDrawer) {
      categoryDrawer.hidden = true;
      return;
    }

    categoryDrawer.hidden = false;
    const isIncome = activeCategoryDrawer === 'pemasukan';
    const label = isIncome ? 'Pemasukan' : 'Pengeluaran';
    const amtClass = isIncome ? 'amount-income' : 'amount-expense';
    const sign = isIncome ? '+' : '-';
    const query = (categoryDrawerSearch?.value || '').trim().toLowerCase();

    const list = getSortedTransactions(data.jimpitan?.transactions).filter((tx) => {
      if (tx.type !== activeCategoryDrawer) return false;
      if (query && !String(tx.description || '').toLowerCase().includes(query)) return false;
      return true;
    });

    if (categoryDrawerTitle) {
      categoryDrawerTitle.textContent = `Daftar ${label} (${list.length} transaksi)`;
    }

    if (list.length === 0) {
      categoryDrawerTableBody.innerHTML = `<tr><td colspan="4"><div class="empty-state">Belum ada data ${escapeHtml(label.toLowerCase())}.</div></td></tr>`;
      return;
    }

    categoryDrawerTableBody.innerHTML = list
      .map(
        (tx) => `
      <tr>
        <td data-label="Tanggal">${escapeHtml(formatDateId(tx.date))}</td>
        <td data-label="Nominal" class="col-amount ${amtClass} tabular-nums">${sign} ${escapeHtml(formatRupiah(tx.amount))}</td>
        <td data-label="Keterangan">${escapeHtml(tx.description)}</td>
        <td data-label="Aksi">
          <div class="table-actions">
            <button type="button" class="btn btn-outline btn-sm" data-edit-tx="${escapeHtml(tx.id)}">Edit</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-tx="${escapeHtml(tx.id)}">Hapus</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }

  /* --- Render Laporan Keuangan (Harian, Bulanan, Tahunan) --- */
  function renderFinancialReport() {
    const todayIso = getTodayIso();
    const saldoAwal = Number(data.jimpitan?.saldoAwal) || 0;
    const txs = data.jimpitan?.transactions || [];
    const selYear = reportYearSelect?.value || todayIso.slice(0, 4);
    const selMonth = reportMonthSelect?.value || todayIso.slice(5, 7);
    const selYm = `${selYear}-${selMonth}`;

    let dailyIn = 0;
    let dailyOut = 0;
    let monthlyIn = 0;
    let monthlyOut = 0;
    let monthlyCumulative = saldoAwal;
    let yearlyIn = 0;
    let yearlyOut = 0;
    let yearlyCumulative = saldoAwal;

    const perMonthStats = Array.from({ length: 12 }, (_, idx) => ({
      mm: String(idx + 1).padStart(2, '0'),
      name: MONTH_NAMES[idx],
      income: 0,
      expense: 0,
      endingBalance: saldoAwal
    }));

    let balanceBeforeSelYear = saldoAwal;

    txs.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const isIncome = tx.type === 'pemasukan';
      const signed = isIncome ? amt : -amt;
      const d = String(tx.date || '');
      const ym = d.slice(0, 7);
      const yr = d.slice(0, 4);
      const mo = d.slice(5, 7);

      if (d === todayIso) {
        if (isIncome) dailyIn += amt;
        else dailyOut += amt;
      }
      if (ym === selYm) {
        if (isIncome) monthlyIn += amt;
        else monthlyOut += amt;
      }
      if (/^\d{4}-\d{2}$/.test(ym) && ym <= selYm) {
        monthlyCumulative += signed;
      }
      if (yr === selYear) {
        if (isIncome) yearlyIn += amt;
        else yearlyOut += amt;
        const mIdx = parseInt(mo, 10) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          if (isIncome) perMonthStats[mIdx].income += amt;
          else perMonthStats[mIdx].expense += amt;
        }
      }
      if (/^\d{4}$/.test(yr) && yr < selYear) {
        balanceBeforeSelYear += signed;
      }
      if (/^\d{4}$/.test(yr) && yr <= selYear) {
        yearlyCumulative += signed;
      }
    });

    let running = balanceBeforeSelYear;
    perMonthStats.forEach((m) => {
      running += m.income - m.expense;
      m.endingBalance = running;
    });

    setElText('printReportPeriodText', `Periode: ${formatMonthId(selYm)} (Tahun ${selYear}) • Dicetak ${formatDateId(todayIso)}`);
    setElText('repDailyIncome', formatRupiah(dailyIn));
    setElText('repDailyExpense', formatRupiah(dailyOut));
    setElText('repDailyDiff', formatRupiah(dailyIn - dailyOut));

    setElText('repMonthlyHeading', `Laporan Bulanan (${formatMonthId(selYm)})`);
    setElText('repMonthlyIncome', formatRupiah(monthlyIn));
    setElText('repMonthlyExpense', formatRupiah(monthlyOut));
    setElText('repMonthlyBalance', formatRupiah(monthlyCumulative));

    setElText('repYearlyHeading', `Laporan Tahunan (${selYear})`);
    setElText('repYearlyIncome', formatRupiah(yearlyIn));
    setElText('repYearlyExpense', formatRupiah(yearlyOut));
    setElText('repYearlyBalance', formatRupiah(yearlyCumulative));
    setElText('repTableHeading', `Rekapitulasi Bulanan Tahun ${selYear}`);

    if (repYearlyTableBody) {
      repYearlyTableBody.innerHTML = perMonthStats
        .map((m) => {
          const diff = m.income - m.expense;
          const diffCls = diff > 0 ? 'amount-income' : diff < 0 ? 'amount-expense' : '';
          return `
            <tr>
              <td data-label="Bulan">${escapeHtml(m.name)} ${escapeHtml(selYear)}</td>
              <td data-label="Pemasukan" class="col-amount amount-income tabular-nums">${escapeHtml(formatRupiah(m.income))}</td>
              <td data-label="Pengeluaran" class="col-amount amount-expense tabular-nums">${escapeHtml(formatRupiah(m.expense))}</td>
              <td data-label="Selisih" class="col-amount ${diffCls} tabular-nums">${escapeHtml(formatRupiah(diff))}</td>
              <td data-label="Saldo Akhir Bulan" class="col-amount kpi-amount--balance tabular-nums">${escapeHtml(formatRupiah(m.endingBalance))}</td>
            </tr>
          `;
        })
        .join('');
    }
  }

  /* --- Master Refresh --- */
  function refreshAllFinancialViews(initDefaults = false) {
    renderDashboard();
    renderRecentTxSummary();
    renderCategoryDrawer();
    syncYearDropdowns(initDefaults);
    renderFinancialReport();
  }

  /* --- Submit Pemasukan --- */
  let isSavingIncome = false;
  if (incomeAddForm) {
    incomeAddForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSavingIncome) return;
      clearInlineAlert(incomeFormAlert);

      const dateVal = (incomeDateInput?.value || '').trim();
      const amountVal = parseRupiahDigits(incomeAmountInput?.value);
      const descVal = (incomeDescInput?.value || '').trim();

      if (!isValidIsoDate(dateVal)) {
        showInlineAlert(incomeFormAlert, 'Tanggal pemasukan tidak valid.');
        return;
      }
      if (!Number.isFinite(amountVal) || amountVal <= 0) {
        showInlineAlert(incomeFormAlert, 'Nominal pemasukan harus berupa angka positif lebih dari Rp 0.');
        return;
      }
      if (!descVal) {
        showInlineAlert(incomeFormAlert, 'Keterangan pemasukan wajib diisi.');
        return;
      }

      isSavingIncome = true;
      if (incomeSubmitBtn) incomeSubmitBtn.disabled = true;

      data.jimpitan.transactions.unshift({
        id: generateId('kas'),
        type: 'pemasukan',
        date: dateVal,
        description: descVal,
        amount: Math.round(amountVal)
      });
      saveData(data);

      if (incomeAmountInput) incomeAmountInput.value = '';
      if (incomeDescInput) incomeDescInput.value = '';
      if (incomeDateInput) incomeDateInput.value = getTodayIso();
      updateAmountPreview(incomeAmountInput, incomeAmountPreview);
      refreshAllFinancialViews();
      showToast('Pemasukan Jimpitan berhasil disimpan.');

      window.setTimeout(() => {
        isSavingIncome = false;
        if (incomeSubmitBtn) incomeSubmitBtn.disabled = false;
      }, 250);
    });
  }

  /* --- Submit Pengeluaran (Validasi Saldo Ketat) --- */
  let isSavingExpense = false;
  if (expenseAddForm) {
    expenseAddForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSavingExpense) return;
      clearInlineAlert(expenseFormAlert);

      const dateVal = (expenseDateInput?.value || '').trim();
      const amountVal = parseRupiahDigits(expenseAmountInput?.value);
      const descVal = (expenseDescInput?.value || '').trim();

      if (!isValidIsoDate(dateVal)) {
        showInlineAlert(expenseFormAlert, 'Tanggal pengeluaran tidak valid.');
        return;
      }
      if (!Number.isFinite(amountVal) || amountVal <= 0) {
        showInlineAlert(expenseFormAlert, 'Nominal pengeluaran harus berupa angka positif lebih dari Rp 0.');
        return;
      }
      if (!descVal) {
        showInlineAlert(expenseFormAlert, 'Keterangan pengeluaran wajib diisi.');
        return;
      }

      const summary = computeJimpitanSummary(data.jimpitan);
      if (summary.saldoSaatIni <= 0 || amountVal > summary.saldoSaatIni) {
        showInlineAlert(expenseFormAlert, 'Saldo tidak mencukupi untuk melakukan pengeluaran.');
        return;
      }

      isSavingExpense = true;
      if (expenseSubmitBtn) expenseSubmitBtn.disabled = true;

      data.jimpitan.transactions.unshift({
        id: generateId('kas'),
        type: 'pengeluaran',
        date: dateVal,
        description: descVal,
        amount: Math.round(amountVal)
      });
      saveData(data);

      if (expenseAmountInput) expenseAmountInput.value = '';
      if (expenseDescInput) expenseDescInput.value = '';
      if (expenseDateInput) expenseDateInput.value = getTodayIso();
      updateAmountPreview(expenseAmountInput, expenseAmountPreview);
      refreshAllFinancialViews();
      showToast('Pengeluaran Jimpitan berhasil disimpan.');

      window.setTimeout(() => {
        isSavingExpense = false;
        if (expenseSubmitBtn) expenseSubmitBtn.disabled = false;
      }, 250);
    });
  }

  /* --- Submit Edit Transaksi (Modal) --- */
  let isSavingModalTx = false;
  if (txEditModalForm) {
    txEditModalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSavingModalTx) return;
      clearInlineAlert(modalTxAlert);

      const editId = modalTxId?.value || '';
      const newType = modalTxType?.value === 'pengeluaran' ? 'pengeluaran' : 'pemasukan';
      const newDate = (modalTxDate?.value || '').trim();
      const newAmount = parseRupiahDigits(modalTxAmount?.value);
      const newDesc = (modalTxDesc?.value || '').trim();

      if (!editId) return;
      if (!isValidIsoDate(newDate)) {
        showInlineAlert(modalTxAlert, 'Tanggal transaksi tidak valid.');
        return;
      }
      if (!Number.isFinite(newAmount) || newAmount <= 0) {
        showInlineAlert(modalTxAlert, 'Nominal harus berupa angka positif lebih dari Rp 0.');
        return;
      }
      if (!newDesc) {
        showInlineAlert(modalTxAlert, 'Keterangan wajib diisi.');
        return;
      }

      const saldoAwal = Number(data.jimpitan.saldoAwal) || 0;
      const otherTxs = data.jimpitan.transactions.filter((t) => t.id !== editId);
      const saldoTanpaTx = otherTxs.reduce(
        (acc, t) => acc + (t.type === 'pemasukan' ? Number(t.amount) || 0 : -(Number(t.amount) || 0)),
        saldoAwal
      );
      const roundedAmount = Math.round(newAmount);
      const saldoSetelahEdit = newType === 'pemasukan' ? saldoTanpaTx + roundedAmount : saldoTanpaTx - roundedAmount;

      if (newType === 'pengeluaran' && (saldoTanpaTx <= 0 || roundedAmount > saldoTanpaTx)) {
        showInlineAlert(modalTxAlert, 'Saldo tidak mencukupi untuk melakukan pengeluaran.');
        return;
      }
      if (saldoSetelahEdit < 0) {
        showInlineAlert(modalTxAlert, 'Saldo total tidak mencukupi setelah perubahan transaksi ini.');
        return;
      }

      isSavingModalTx = true;
      if (txEditSaveBtn) txEditSaveBtn.disabled = true;

      data.jimpitan.transactions = data.jimpitan.transactions.map((t) =>
        t.id === editId
          ? {
              id: t.id,
              type: newType,
              date: newDate,
              description: newDesc,
              amount: roundedAmount
            }
          : t
      );
      saveData(data);
      closeTxEditModal();
      refreshAllFinancialViews();
      showToast('Transaksi berhasil diperbarui.');

      window.setTimeout(() => {
        isSavingModalTx = false;
        if (txEditSaveBtn) txEditSaveBtn.disabled = false;
      }, 250);
    });
  }

  /* --- Delegasi Edit & Hapus di Semua Tabel Jimpitan --- */
  function handleTxTableAction(e) {
    const editBtn = e.target.closest('[data-edit-tx]');
    const delBtn = e.target.closest('[data-del-tx]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-tx');
      if (id) openTxEditModal(id);
    } else if (delBtn) {
      const id = delBtn.getAttribute('data-del-tx');
      const targetTx = (data.jimpitan?.transactions || []).find((t) => t.id === id);
      if (!targetTx) return;
      const jenis = targetTx.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';
      openConfirmModal({
        title: 'Konfirmasi Hapus Transaksi',
        message: 'Apakah Anda yakin ingin menghapus transaksi ini?',
        detail: `${jenis} • ${formatDateId(targetTx.date)} • ${formatRupiah(targetTx.amount)} — ${targetTx.description}`,
        yesLabel: 'YA',
        yesClass: 'btn-danger',
        onConfirm: () => {
          data.jimpitan.transactions = data.jimpitan.transactions.filter((t) => t.id !== id);
          saveData(data);
          refreshAllFinancialViews();
          showToast('Transaksi berhasil dihapus.');
        }
      });
    }
  }

  if (categoryDrawerTableBody) {
    categoryDrawerTableBody.addEventListener('click', handleTxTableAction);
  }

  categoryHistoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-open-history-category') || 'pemasukan';
      activeCategoryDrawer = activeCategoryDrawer === cat ? null : cat;
      if (categoryDrawerSearch) categoryDrawerSearch.value = '';
      renderCategoryDrawer();
    });
  });

  if (categoryDrawerSearch) {
    categoryDrawerSearch.addEventListener('input', renderCategoryDrawer);
  }

  if (categoryDrawerCloseBtn) {
    categoryDrawerCloseBtn.addEventListener('click', () => {
      activeCategoryDrawer = null;
      renderCategoryDrawer();
    });
  }

  /* --- Filter & Cetak Laporan Keuangan (Periode) --- */
  const downloadPrintableReportBtn = document.getElementById('downloadPrintableReportBtn');
  const printFallbackModal = document.getElementById('printFallbackModal');
  const printFallbackCloseBtn = document.getElementById('printFallbackCloseBtn');
  const printFallbackPreview = document.getElementById('printFallbackPreview');
  const printFallbackRetryBtn = document.getElementById('printFallbackRetryBtn');
  const printFallbackDownloadBtn = document.getElementById('printFallbackDownloadBtn');

  function closePrintFallbackModal() {
    if (printFallbackModal) printFallbackModal.classList.remove('is-open');
  }

  function buildPrintableReportDocument() {
    const todayIso = getTodayIso();
    renderFinancialReport();
    const printableArea = document.getElementById('printableReportArea');
    const selYear = reportYearSelect?.value || todayIso.slice(0, 4);
    const selMonth = reportMonthSelect?.value || todayIso.slice(5, 7);
    const filename = `laporan-jimpitan-rt07-rw03-${selYear}-${selMonth}.html`;
    const docTitle = 'Laporan Keuangan Jimpitan — GALERI ERTE RT 07 RW 03';
    const bodyMarkup = printableArea ? printableArea.innerHTML : '';

    return {
      filename,
      html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; }
    .toolbar { max-width: 920px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 10px; }
    .print-btn { background: #1565c0; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px; }
    .sheet { max-width: 920px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; }
    .print-only-header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .print-only-header h2 { margin: 0 0 4px; font-size: 18px; }
    .print-only-header p { margin: 0; font-size: 13px; color: #475569; }
    .report-cards-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
    .jimpitan-panel-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; background: #fff; }
    .section-heading { margin: 0 0 10px; font-size: 14px; color: #0f172a; }
    .report-metric-list { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
    .report-metric-row { display: flex; justify-content: space-between; gap: 8px; }
    .table-card-header { padding: 12px 14px; border-bottom: 1px solid #cbd5e1; background: #f8fafc; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    .col-amount { text-align: right; }
    .amount-income { color: #15803d; font-weight: 700; }
    .amount-expense { color: #dc2626; font-weight: 700; }
    .kpi-amount--balance { color: #1565c0; font-weight: 700; }
    .form-help { font-size: 12px; color: #64748b; }
    @media (max-width: 700px) { .report-cards-grid { grid-template-columns: 1fr; } }
    @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .sheet { border: 0; padding: 0; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="print-btn" onclick="window.print()">Cetak / Simpan PDF</button>
  </div>
  <div class="sheet">${bodyMarkup}</div>
</body>
</html>`
    };
  }

  function downloadStandaloneReport() {
    const doc = buildPrintableReportDocument();
    triggerFileDownload(doc.filename, doc.html, 'text/html;charset=utf-8;');
    showToast('File laporan siap cetak berhasil diunduh.');
  }

  function openPrintFallbackModal() {
    renderFinancialReport();
    const printableArea = document.getElementById('printableReportArea');
    if (printFallbackPreview && printableArea) {
      printFallbackPreview.innerHTML = printableArea.innerHTML;
      const headerEl = printFallbackPreview.querySelector('.print-only-header');
      if (headerEl) headerEl.style.display = 'block';
    }
    if (printFallbackModal) printFallbackModal.classList.add('is-open');
  }

  function triggerSafePrint() {
    renderFinancialReport();
    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    const startedAt = Date.now();
    try {
      window.print();
    } catch {
      // Fallback handled below
    }
    const elapsed = Date.now() - startedAt;
    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      if (!beforePrintFired && elapsed < 120) {
        openPrintFallbackModal();
      }
    }, 220);
  }

  if (reportMonthSelect) reportMonthSelect.addEventListener('change', renderFinancialReport);
  if (reportYearSelect) reportYearSelect.addEventListener('change', renderFinancialReport);

  if (printReportBtn) {
    printReportBtn.addEventListener('click', triggerSafePrint);
  }

  if (downloadPrintableReportBtn) {
    downloadPrintableReportBtn.addEventListener('click', downloadStandaloneReport);
  }
  if (printFallbackCloseBtn) printFallbackCloseBtn.addEventListener('click', closePrintFallbackModal);
  if (printFallbackDownloadBtn) {
    printFallbackDownloadBtn.addEventListener('click', downloadStandaloneReport);
  }
  if (printFallbackRetryBtn) {
    printFallbackRetryBtn.addEventListener('click', () => {
      closePrintFallbackModal();
      triggerSafePrint();
    });
  }
  if (printFallbackModal) {
    printFallbackModal.addEventListener('click', (e) => {
      if (e.target === printFallbackModal) closePrintFallbackModal();
    });
  }

  /* --- Bagikan Foto Laporan Harian + Link Web --- */
  const shareTodayPhotoBtn = document.getElementById('shareTodayPhotoBtn');
  const shareDailyPhotoModal = document.getElementById('shareDailyPhotoModal');
  const shareDailyPhotoCloseBtn = document.getElementById('shareDailyPhotoCloseBtn');
  const shareDailyPhotoImg = document.getElementById('shareDailyPhotoImg');
  const shareDailyWebUrl = document.getElementById('shareDailyWebUrl');
  const shareDailyCopyBtn = document.getElementById('shareDailyCopyBtn');
  const shareDailyDownloadBtn = document.getElementById('shareDailyDownloadBtn');
  const shareDailyNativeBtn = document.getElementById('shareDailyNativeBtn');
  let activeDailyPhotoBlob = null;
  let activeDailyPhotoObjectUrl = '';

  function getPublicJimpitanUrl() {
    try {
      return new URL('jimpitan.html', window.location.href).href;
    } catch {
      return `${window.location.origin}/jimpitan.html`;
    }
  }

  function closeShareDailyPhotoModal() {
    if (shareDailyPhotoModal) shareDailyPhotoModal.classList.remove('is-open');
    if (activeDailyPhotoObjectUrl) {
      URL.revokeObjectURL(activeDailyPhotoObjectUrl);
      activeDailyPhotoObjectUrl = '';
    }
    activeDailyPhotoBlob = null;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function truncateCanvasText(ctx, text, maxWidth) {
    const raw = String(text || '');
    if (ctx.measureText(raw).width <= maxWidth) return raw;
    let trimmed = raw;
    while (trimmed.length > 0 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}...`;
  }

  function buildDailyShareCaption() {
    const todayIso = getTodayIso();
    const summary = computeJimpitanSummary(data.jimpitan);
    const publicUrl = getPublicJimpitanUrl();
    return [
      `Laporan Keuangan Hari Ini — RT 07 RW 03`,
      `• Tanggal: ${formatDateDash(todayIso)}`,
      `• Pemasukan Hari Ini: ${formatRupiah(summary.pemasukanHariIni)}`,
      `• Pengeluaran Hari Ini: ${formatRupiah(summary.pengeluaranHariIni)}`,
      '',
      `Buka website:`,
      publicUrl
    ].join('\n');
  }

  function generateDailyReportPhotoBlob() {
    return new Promise((resolve) => {
      const todayIso = getTodayIso();
      const summary = computeJimpitanSummary(data.jimpitan);
      const publicUrl = getPublicJimpitanUrl();

      const width = 760;
      const height = 610;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      // Latar belakang lembut
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, width, height);

      // Kartu utama putih (persis seperti tampilan kartu Laporan Keuangan Hari Ini)
      drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d7e3f4';
      ctx.stroke();

      // Judul kartu
      ctx.fillStyle = '#1565c0';
      ctx.font = '700 24px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Laporan Keuangan Hari Ini', 60, 82);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('GALERI ERTE  •  RT 07 RW 03', 60, 108);

      // 3 Kotak bersusun persis seperti gambar
      const items = [
        {
          label: 'Tanggal',
          value: formatDateDash(todayIso),
          color: '#0f172a'
        },
        {
          label: 'Pemasukan Hari Ini',
          value: formatRupiah(summary.pemasukanHariIni),
          color: '#15803d'
        },
        {
          label: 'Pengeluaran Hari Ini',
          value: formatRupiah(summary.pengeluaranHariIni),
          color: '#dc2626'
        }
      ];

      const boxX = 60;
      const boxW = width - 120;
      const boxH = 108;
      const boxGap = 18;
      let startY = 136;

      items.forEach((item) => {
        drawRoundedRect(ctx, boxX, startY, boxW, boxH, 16);
        ctx.fillStyle = '#f4f7fb';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#e2eaf4';
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(item.label, boxX + 24, startY + 38);

        ctx.fillStyle = item.color;
        ctx.font = '800 30px "JetBrains Mono", "Plus Jakarta Sans", monospace';
        ctx.fillText(truncateCanvasText(ctx, item.value, boxW - 48), boxX + 24, startY + 82);

        startY += boxH + boxGap;
      });

      // Info link website ringkas di bawah
      ctx.fillStyle = '#64748b';
      ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(truncateCanvasText(ctx, `Web: ${publicUrl}`, boxW), boxX, height - 54);

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback ke textarea di bawah
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function downloadActiveDailyPhoto() {
    if (!activeDailyPhotoBlob) return;
    const filename = `laporan-harian-jimpitan-rt07-rw03-${getTodayIso()}.png`;
    const url = URL.createObjectURL(activeDailyPhotoBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function openShareDailyPhotoModal() {
    const blob = await generateDailyReportPhotoBlob();
    if (!blob) {
      showToast('Gagal membuat foto laporan hari ini.');
      return;
    }
    if (activeDailyPhotoObjectUrl) URL.revokeObjectURL(activeDailyPhotoObjectUrl);
    activeDailyPhotoBlob = blob;
    activeDailyPhotoObjectUrl = URL.createObjectURL(blob);

    if (shareDailyPhotoImg) shareDailyPhotoImg.src = activeDailyPhotoObjectUrl;
    if (shareDailyWebUrl) shareDailyWebUrl.textContent = getPublicJimpitanUrl();
    if (shareDailyPhotoModal) shareDailyPhotoModal.classList.add('is-open');
  }

  if (shareTodayPhotoBtn) {
    shareTodayPhotoBtn.addEventListener('click', () => {
      openShareDailyPhotoModal();
    });
  }

  if (shareDailyPhotoCloseBtn) {
    shareDailyPhotoCloseBtn.addEventListener('click', closeShareDailyPhotoModal);
  }

  if (shareDailyPhotoModal) {
    shareDailyPhotoModal.addEventListener('click', (e) => {
      if (e.target === shareDailyPhotoModal) closeShareDailyPhotoModal();
    });
  }

  if (shareDailyDownloadBtn) {
    shareDailyDownloadBtn.addEventListener('click', () => {
      downloadActiveDailyPhoto();
      showToast('Foto laporan hari ini berhasil diunduh.');
    });
  }

  if (shareDailyCopyBtn) {
    shareDailyCopyBtn.addEventListener('click', async () => {
      const ok = await copyTextSafe(buildDailyShareCaption());
      showToast(ok ? 'Teks laporan & link web berhasil disalin.' : 'Gagal menyalin link. Silakan salin manual.');
    });
  }

  if (shareDailyNativeBtn) {
    shareDailyNativeBtn.addEventListener('click', async () => {
      if (!activeDailyPhotoBlob) return;
      const filename = `laporan-harian-jimpitan-rt07-rw03-${getTodayIso()}.png`;
      const file = new File([activeDailyPhotoBlob], filename, { type: 'image/png' });
      const caption = buildDailyShareCaption();
      const publicUrl = getPublicJimpitanUrl();

      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        try {
          await navigator.share({
            title: 'Laporan Keuangan Hari Ini — RT 07 RW 03',
            text: caption,
            url: publicUrl,
            files: [file]
          });
          showToast('Foto & link laporan berhasil dibagikan.');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      downloadActiveDailyPhoto();
      await copyTextSafe(caption);
      showToast('Foto diunduh & teks link web disalin. Lampirkan foto dan tempel link di WhatsApp.');
    });
  }

  /* --- Utilitas Unduh File --- */
  function triggerFileDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* --- 7. KELOLA BERANDA (Sinkronisasi Penuh ke Supabase) --- */
  const heroUrlInput = document.getElementById('heroUrlInput');
  const heroFileInput = document.getElementById('heroFileInput');
  const heroBadgeEnabledInput = document.getElementById('heroBadgeEnabledInput');
  const heroBadgeInput = document.getElementById('heroBadgeInput');
  const heroTitleInput = document.getElementById('heroTitleInput');
  const welcomeQuoteInput = document.getElementById('welcomeQuoteInput');
  const homeSettingsForm = document.getElementById('homeSettingsForm');
  const homeFormAlert = document.getElementById('homeFormAlert');
  const homeSubmitBtn = document.getElementById('homeSubmitBtn');
  let pendingHeroStoragePath = '';
  let isUploadingHeroFile = false;
  let isSavingHomeSettings = false;
  let homeRealtimeAttached = false;

  const infoForm = document.getElementById('infoForm');
  const infoFormAlert = document.getElementById('infoFormAlert');
  const infoEditId = document.getElementById('infoEditId');
  const infoCategoryInput = document.getElementById('infoCategoryInput');
  const infoDateInput = document.getElementById('infoDateInput');
  const infoTitleInput = document.getElementById('infoTitleInput');
  const infoBodyInput = document.getElementById('infoBodyInput');
  const infoSubmitBtn = document.getElementById('infoSubmitBtn');
  const infoCancelBtn = document.getElementById('infoCancelBtn');
  const adminInfoList = document.getElementById('adminInfoList');

  function showFormStatus(el, message, tone = 'error') {
    if (!el) return;
    if (!message) {
      el.textContent = '';
      el.style.display = 'none';
      return;
    }
    const cls =
      tone === 'success'
        ? 'alert-success'
        : tone === 'info'
        ? 'alert-info'
        : 'alert-error';
    el.textContent = message;
    el.className = `alert-box ${cls}`;
    el.style.display = 'block';
  }

  function syncBadgeInputState() {
    if (!heroBadgeInput || !heroBadgeEnabledInput) return;
    heroBadgeInput.disabled = !heroBadgeEnabledInput.checked;
  }

  function syncBerandaForm() {
    if (heroUrlInput) heroUrlInput.value = data.home.heroPhoto || '';
    if (heroBadgeEnabledInput) heroBadgeEnabledInput.checked = Boolean(data.home.heroBadgeEnabled);
    if (heroBadgeInput) heroBadgeInput.value = data.home.heroBadge || '';
    syncBadgeInputState();
    if (heroTitleInput) heroTitleInput.value = data.home.heroTitle || 'LIKASAN RT 07 RW 03';
    if (welcomeQuoteInput) welcomeQuoteInput.value = data.home.welcomeQuote || '';
    if (infoDateInput && !infoDateInput.value) infoDateInput.value = getTodayIso();
  }

  async function loadCloudBeranda(showStatus = true) {
    if (showStatus) {
      showFormStatus(homeFormAlert, 'Memuat pengaturan beranda dari Supabase...', 'info');
    }
    try {
      const res = await fetchHomeMedia();
      if (!res || !res.configured) {
        showFormStatus(
          homeFormAlert,
          'Supabase belum terhubung. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terlebih dahulu.',
          'error'
        );
        return;
      }

      if (res.home) {
        data.home = {
          ...data.home,
          headerTitle: res.home.headerTitle || data.home.headerTitle,
          heroPhoto: res.home.heroPhoto || data.home.heroPhoto,
          heroTitle: res.home.heroTitle || data.home.heroTitle,
          welcomeQuote: res.home.welcomeQuote || data.home.welcomeQuote,
          heroBadge: res.home.heroBadge ?? data.home.heroBadge,
          heroBadgeEnabled: Boolean(res.home.heroBadgeEnabled),
          infos: Array.isArray(res.home.infos) ? res.home.infos : data.home.infos,
        };
        pendingHeroStoragePath = res.home.storagePath || '';
      }

      syncBerandaForm();
      renderAdminInfos();
      if (showStatus) showFormStatus(homeFormAlert, '');

      if (!homeRealtimeAttached) {
        homeRealtimeAttached = true;
        subscribeHomeMediaRealtime('galeri-erte-admin-home-sync', () => {
          if (!isUploadingHeroFile && !isSavingHomeSettings) {
            void loadCloudBeranda(false);
          }
        });
      }
    } catch (err) {
      showFormStatus(
        homeFormAlert,
        err?.message || 'Gagal memuat pengaturan beranda dari Supabase.',
        'error'
      );
    }
  }

  if (heroBadgeEnabledInput) {
    heroBadgeEnabledInput.addEventListener('change', () => {
      syncBadgeInputState();
      if (heroBadgeEnabledInput.checked && heroBadgeInput && !heroBadgeInput.value.trim()) {
        heroBadgeInput.value = 'GALERI ERTE';
        heroBadgeInput.focus();
      }
    });
  }

  function renderAdminInfos() {
    if (!adminInfoList) return;
    const infos = data.home.infos || [];
    if (infos.length === 0) {
      adminInfoList.innerHTML = '<div class="empty-state">Belum ada informasi terbaru.</div>';
      return;
    }
    adminInfoList.innerHTML = infos
      .map(
        (item) => `
      <div class="admin-item-row">
        <div class="admin-item-info">
          <p class="admin-item-title">${escapeHtml(item.title)}</p>
          <p class="admin-item-meta">${escapeHtml(item.category)} &middot; ${escapeHtml(formatDateId(item.date))}</p>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn btn-outline btn-sm" data-edit-info="${escapeHtml(item.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-info="${escapeHtml(item.id)}">Hapus</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  if (heroFileInput) {
    heroFileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      isUploadingHeroFile = true;
      const prevBtnLabel = homeSubmitBtn ? homeSubmitBtn.textContent : 'Simpan Beranda';
      heroFileInput.disabled = true;
      if (homeSubmitBtn) {
        homeSubmitBtn.disabled = true;
        homeSubmitBtn.textContent = 'Mengunggah foto...';
      }
      showFormStatus(homeFormAlert, 'Mengunggah foto beranda ke Supabase Storage (galeri-erte)...', 'info');

      try {
        const previousPath = pendingHeroStoragePath;
        const uploaded = await uploadMediaToBucket(file, 'beranda');
        pendingHeroStoragePath = uploaded.storagePath || '';
        if (heroUrlInput) heroUrlInput.value = uploaded.publicUrl;
        data.home.heroPhoto = uploaded.publicUrl;

        await saveHomeMedia(
          {
            heroPhoto: uploaded.publicUrl,
            storagePath: pendingHeroStoragePath,
            heroBadgeEnabled: Boolean(heroBadgeEnabledInput?.checked),
            heroBadge: (heroBadgeInput?.value || '').trim(),
            heroTitle: (heroTitleInput?.value || '').trim() || 'LIKASAN RT 07 RW 03',
            welcomeQuote: (welcomeQuoteInput?.value || '').trim(),
            headerTitle: data.home.headerTitle,
            infos: data.home.infos,
          },
          previousPath
        );
        showFormStatus(homeFormAlert, 'Foto utama beranda tersimpan di Supabase & tersinkronisasi.', 'success');
        showToast('Foto utama tersimpan permanen di Supabase & tersinkronisasi.');
      } catch (err) {
        const errMsg = err?.message || 'Gagal mengunggah foto beranda ke Supabase.';
        showFormStatus(homeFormAlert, errMsg, 'error');
        showToast(errMsg);
      } finally {
        isUploadingHeroFile = false;
        heroFileInput.disabled = false;
        heroFileInput.value = '';
        if (homeSubmitBtn) {
          homeSubmitBtn.disabled = false;
          homeSubmitBtn.textContent = prevBtnLabel;
        }
      }
    });
  }

  if (homeSettingsForm) {
    homeSettingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isUploadingHeroFile) {
        showFormStatus(homeFormAlert, 'Tunggu proses unggah foto beranda selesai...', 'info');
        return;
      }
      if (isSavingHomeSettings) return;

      const nextHeroPhoto =
        (heroUrlInput?.value || '').trim() ||
        data.home.heroPhoto ||
        getDefaultData().home.heroPhoto;
      const nextBadgeEnabled = Boolean(heroBadgeEnabledInput?.checked);
      const nextBadge = (heroBadgeInput?.value || '').trim();
      const nextHeroTitle = (heroTitleInput?.value || '').trim() || 'LIKASAN RT 07 RW 03';
      const nextWelcomeQuote = (welcomeQuoteInput?.value || '').trim();

      isSavingHomeSettings = true;
      const prevBtnLabel = homeSubmitBtn ? homeSubmitBtn.textContent : 'Simpan Beranda';
      if (homeSubmitBtn) {
        homeSubmitBtn.disabled = true;
        homeSubmitBtn.textContent = 'Menyimpan ke Supabase...';
      }
      showFormStatus(homeFormAlert, 'Menyimpan pengaturan beranda ke Supabase...', 'info');

      try {
        const previousPath = pendingHeroStoragePath;
        const keptStoragePath =
          nextHeroPhoto === data.home.heroPhoto ? pendingHeroStoragePath : '';
        const saved = await saveHomeMedia(
          {
            heroPhoto: nextHeroPhoto,
            storagePath: keptStoragePath,
            heroBadgeEnabled: nextBadgeEnabled,
            heroBadge: nextBadge,
            heroTitle: nextHeroTitle,
            welcomeQuote: nextWelcomeQuote,
            headerTitle: data.home.headerTitle,
            infos: data.home.infos,
          },
          previousPath
        );

        pendingHeroStoragePath = saved.storagePath || '';
        data.home.heroPhoto = saved.heroPhoto;
        data.home.heroBadgeEnabled = saved.heroBadgeEnabled;
        data.home.heroBadge = saved.heroBadge;
        data.home.heroTitle = saved.heroTitle;
        data.home.welcomeQuote = saved.welcomeQuote;
        syncBerandaForm();

        showFormStatus(homeFormAlert, 'Pengaturan Beranda tersimpan permanen di Supabase.', 'success');
        showToast('Pengaturan Beranda tersimpan permanen di Supabase.');
      } catch (err) {
        const errMsg = err?.message || 'Gagal menyimpan pengaturan Beranda ke Supabase.';
        showFormStatus(homeFormAlert, errMsg, 'error');
        showToast(errMsg);
      } finally {
        isSavingHomeSettings = false;
        if (homeSubmitBtn) {
          homeSubmitBtn.disabled = false;
          homeSubmitBtn.textContent = prevBtnLabel;
        }
      }
    });
  }

  function resetInfoForm() {
    if (infoEditId) infoEditId.value = '';
    if (infoCategoryInput) infoCategoryInput.value = '';
    if (infoDateInput) infoDateInput.value = getTodayIso();
    if (infoTitleInput) infoTitleInput.value = '';
    if (infoBodyInput) infoBodyInput.value = '';
    if (infoSubmitBtn) infoSubmitBtn.textContent = 'Tambah Informasi';
    if (infoCancelBtn) infoCancelBtn.style.display = 'none';
  }

  async function persistInfosToCloud(nextInfos, successMessage) {
    showFormStatus(infoFormAlert, 'Menyinkronkan informasi beranda ke Supabase...', 'info');
    try {
      const saved = await saveHomeMedia(
        {
          heroPhoto: data.home.heroPhoto || getDefaultData().home.heroPhoto,
          storagePath: pendingHeroStoragePath,
          heroBadgeEnabled: Boolean(data.home.heroBadgeEnabled),
          heroBadge: data.home.heroBadge || '',
          heroTitle: data.home.heroTitle || 'LIKASAN RT 07 RW 03',
          welcomeQuote: data.home.welcomeQuote || '',
          headerTitle: data.home.headerTitle,
          infos: nextInfos,
        },
        pendingHeroStoragePath
      );
      pendingHeroStoragePath = saved.storagePath || pendingHeroStoragePath;
      data.home.infos = nextInfos;
      renderAdminInfos();
      showFormStatus(infoFormAlert, successMessage, 'success');
      showToast(successMessage);
      return true;
    } catch (err) {
      const errMsg = err?.message || 'Gagal menyimpan informasi beranda ke Supabase.';
      showFormStatus(infoFormAlert, errMsg, 'error');
      showToast(errMsg);
      return false;
    }
  }

  if (infoForm) {
    infoForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = infoEditId?.value || '';
      const entry = {
        id: editId || generateId('info'),
        category: (infoCategoryInput?.value || '').trim(),
        date: infoDateInput?.value || getTodayIso(),
        title: (infoTitleInput?.value || '').trim(),
        body: (infoBodyInput?.value || '').trim()
      };
      const nextInfos = editId
        ? data.home.infos.map((i) => (i.id === editId ? entry : i))
        : [entry, ...data.home.infos];

      if (infoSubmitBtn) infoSubmitBtn.disabled = true;
      const ok = await persistInfosToCloud(
        nextInfos,
        editId ? 'Informasi berhasil diperbarui di Supabase.' : 'Informasi baru tersimpan di Supabase.'
      );
      if (infoSubmitBtn) infoSubmitBtn.disabled = false;
      if (ok) resetInfoForm();
    });
  }

  if (infoCancelBtn) {
    infoCancelBtn.addEventListener('click', () => {
      resetInfoForm();
      showFormStatus(infoFormAlert, '');
    });
  }

  if (adminInfoList) {
    adminInfoList.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit-info]');
      const delBtn = e.target.closest('[data-del-info]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-edit-info');
        const found = data.home.infos.find((i) => i.id === id);
        if (!found) return;
        infoEditId.value = found.id;
        infoCategoryInput.value = found.category;
        infoDateInput.value = found.date;
        infoTitleInput.value = found.title;
        infoBodyInput.value = found.body;
        infoSubmitBtn.textContent = 'Simpan Perubahan';
        infoCancelBtn.style.display = 'inline-flex';
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-info');
        const nextInfos = data.home.infos.filter((i) => i.id !== id);
        delBtn.disabled = true;
        await persistInfosToCloud(nextInfos, 'Informasi dihapus dari Supabase.');
        delBtn.disabled = false;
      }
    });
  }

  /* --- 8. KELOLA STRUKTUR RT --- */
  const strukturForm = document.getElementById('strukturForm');
  const strukturEditId = document.getElementById('strukturEditId');
  const strukturRoleInput = document.getElementById('strukturRoleInput');
  const strukturNameInput = document.getElementById('strukturNameInput');
  const strukturTierInput = document.getElementById('strukturTierInput');
  const strukturSubmitBtn = document.getElementById('strukturSubmitBtn');
  const strukturCancelBtn = document.getElementById('strukturCancelBtn');
  const adminStrukturList = document.getElementById('adminStrukturList');

  const visiMisiForm = document.getElementById('visiMisiForm');
  const visiInput = document.getElementById('visiInput');
  const misiInput = document.getElementById('misiInput');

  function syncStrukturForms() {
    if (visiInput) visiInput.value = data.struktur.visi || '';
    if (misiInput) misiInput.value = (data.struktur.misi || []).join('\n');
  }

  function renderAdminStruktur() {
    if (!adminStrukturList) return;
    const members = [...(data.struktur.members || [])].sort((a, b) => Number(a.tier) - Number(b.tier));
    if (members.length === 0) {
      adminStrukturList.innerHTML = '<div class="empty-state">Belum ada pengurus terdaftar.</div>';
      return;
    }
    const getTierLabel = (tier) => {
      const t = Number(tier);
      if (t === 1) return 'Baris 1 (Paling Atas — Ketua RT)';
      if (t === 2) return 'Baris 2 (Tengah — Pengurus Inti)';
      return 'Baris 3 (Bawah — Anggota / Seksi)';
    };
    adminStrukturList.innerHTML = members
      .map(
        (m) => `
      <div class="admin-item-row">
        <div class="admin-item-info">
          <p class="admin-item-title">${escapeHtml(m.role)} — ${escapeHtml(m.name)}</p>
          <p class="admin-item-meta">${escapeHtml(getTierLabel(m.tier))}</p>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn btn-outline btn-sm" data-edit-str="${escapeHtml(m.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-str="${escapeHtml(m.id)}">Hapus</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function resetStrukturForm() {
    if (strukturEditId) strukturEditId.value = '';
    if (strukturRoleInput) strukturRoleInput.value = '';
    if (strukturNameInput) strukturNameInput.value = '';
    if (strukturTierInput) strukturTierInput.value = '2';
    if (strukturSubmitBtn) strukturSubmitBtn.textContent = 'Tambah Pengurus';
    if (strukturCancelBtn) strukturCancelBtn.style.display = 'none';
  }

  if (strukturForm) {
    strukturForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = strukturEditId?.value || '';
      const entry = {
        id: editId || generateId('str'),
        role: (strukturRoleInput?.value || '').trim(),
        name: (strukturNameInput?.value || '').trim(),
        tier: parseInt(strukturTierInput?.value || '2', 10)
      };
      if (editId) {
        data.struktur.members = data.struktur.members.map((m) => (m.id === editId ? entry : m));
        showToast('Data pengurus diperbarui.');
      } else {
        data.struktur.members.push(entry);
        showToast('Pengurus baru ditambahkan.');
      }
      saveData(data);
      resetStrukturForm();
      renderAdminStruktur();
    });
  }

  if (strukturCancelBtn) strukturCancelBtn.addEventListener('click', resetStrukturForm);

  if (adminStrukturList) {
    adminStrukturList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-str]');
      const delBtn = e.target.closest('[data-del-str]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-edit-str');
        const found = data.struktur.members.find((m) => m.id === id);
        if (!found) return;
        strukturEditId.value = found.id;
        strukturRoleInput.value = found.role;
        strukturNameInput.value = found.name;
        strukturTierInput.value = String(found.tier);
        strukturSubmitBtn.textContent = 'Simpan Perubahan';
        strukturCancelBtn.style.display = 'inline-flex';
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-str');
        data.struktur.members = data.struktur.members.filter((m) => m.id !== id);
        saveData(data);
        renderAdminStruktur();
        showToast('Pengurus dihapus.');
      }
    });
  }

  if (visiMisiForm) {
    visiMisiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      data.struktur.visi = (visiInput?.value || '').trim();
      data.struktur.misi = (misiInput?.value || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      saveData(data);
      showToast('Visi & Misi berhasil disimpan.');
    });
  }

  /* --- 9. KELOLA GALERI (Supabase Database + Storage) --- */
  const galeriForm = document.getElementById('galeriForm');
  const galeriFormAlert = document.getElementById('galeriFormAlert');
  const galeriEditId = document.getElementById('galeriEditId');
  const galeriTitleInput = document.getElementById('galeriTitleInput');
  const galeriTypeInput = document.getElementById('galeriTypeInput');
  const galeriDateInput = document.getElementById('galeriDateInput');
  const galeriUrlInput = document.getElementById('galeriUrlInput');
  const galeriFileInput = document.getElementById('galeriFileInput');
  const galeriSubmitBtn = document.getElementById('galeriSubmitBtn');
  const galeriCancelBtn = document.getElementById('galeriCancelBtn');
  const adminGaleriList = document.getElementById('adminGaleriList');

  let cloudGalleryItems = [];
  let cloudGalleryConfigured = false;
  let isAdminGaleriLoading = true;
  let adminGaleriError = '';
  let pendingGaleriStoragePath = '';
  let unsavedUploadedStoragePath = '';
  let isUploadingGaleriFile = false;
  let isSavingGaleriItem = false;
  let adminRealtimeAttached = false;

  if (galeriDateInput && !galeriDateInput.value) galeriDateInput.value = getTodayIso();

  function renderAdminGaleri() {
    if (!adminGaleriList) return;
    if (isAdminGaleriLoading && cloudGalleryItems.length === 0) {
      adminGaleriList.innerHTML = `
        <div class="empty-state cloud-loading-state" role="status" aria-live="polite">
          <span class="cloud-spinner" aria-hidden="true"></span>
          <span>Memuat daftar foto dan video dari Supabase...</span>
        </div>
      `;
      return;
    }
    if (adminGaleriError && cloudGalleryItems.length === 0) {
      adminGaleriList.innerHTML = `
        <div class="empty-state cloud-error-state" role="alert">
          <p>${escapeHtml(adminGaleriError)}</p>
          <button type="button" class="btn btn-outline btn-sm" id="adminGaleriRetryBtn">Coba Lagi</button>
        </div>
      `;
      const retryBtn = document.getElementById('adminGaleriRetryBtn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          void refreshAdminGaleriFromCloud(true);
        });
      }
      return;
    }
    if (!cloudGalleryConfigured) {
      adminGaleriList.innerHTML =
        '<div class="empty-state cloud-error-state"><p>Supabase belum terhubung. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di pengaturan environment.</p></div>';
      return;
    }
    if (cloudGalleryItems.length === 0) {
      adminGaleriList.innerHTML =
        '<div class="empty-state">Belum ada foto atau video di database Supabase.</div>';
      return;
    }
    adminGaleriList.innerHTML = cloudGalleryItems
      .map(
        (g) => `
      <div class="admin-item-row">
        <div class="admin-item-info">
          <p class="admin-item-title">${escapeHtml(g.title)}</p>
          <p class="admin-item-meta">${g.type === 'video' ? 'Video' : 'Foto'} &middot; ${escapeHtml(formatDateId(g.date))}</p>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn btn-outline btn-sm" data-edit-gal="${escapeHtml(g.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-gal="${escapeHtml(g.id)}">Hapus</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  async function refreshAdminGaleriFromCloud(showLoading = false) {
    if (showLoading) {
      isAdminGaleriLoading = true;
      adminGaleriError = '';
      renderAdminGaleri();
    }
    try {
      const res = await fetchGalleryItems();
      isAdminGaleriLoading = false;
      cloudGalleryConfigured = Boolean(res && res.configured);
      if (cloudGalleryConfigured) {
        adminGaleriError = '';
        cloudGalleryItems = Array.isArray(res.items) ? res.items : [];
      } else {
        cloudGalleryItems = [];
        adminGaleriError =
          'Supabase belum terhubung. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di pengaturan environment.';
      }
      renderAdminGaleri();

      if (!adminRealtimeAttached && cloudGalleryConfigured) {
        adminRealtimeAttached = true;
        subscribeGalleryRealtime('galeri-erte-admin-sync', () => {
          void refreshAdminGaleriFromCloud(false);
        });
      }
    } catch (err) {
      isAdminGaleriLoading = false;
      adminGaleriError = err?.message || 'Gagal memuat daftar galeri dari Supabase.';
      renderAdminGaleri();
    }
  }

  if (galeriFileInput) {
    galeriFileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      isUploadingGaleriFile = true;
      const prevBtnText = galeriSubmitBtn ? galeriSubmitBtn.textContent : 'Tambah ke Galeri';
      galeriFileInput.disabled = true;
      if (galeriSubmitBtn) {
        galeriSubmitBtn.disabled = true;
        galeriSubmitBtn.textContent = 'Mengunggah ke Supabase...';
      }
      showFormStatus(galeriFormAlert, 'Mengunggah file ke bucket galeri-erte Supabase...', 'info');

      try {
        const oldUnsaved = unsavedUploadedStoragePath;
        const uploaded = await uploadMediaToBucket(file, 'galeri');
        if (oldUnsaved && oldUnsaved !== uploaded.storagePath) {
          await removeStorageObject(oldUnsaved).catch(() => undefined);
        }
        unsavedUploadedStoragePath = uploaded.storagePath || '';
        pendingGaleriStoragePath = uploaded.storagePath || '';
        if (galeriUrlInput) galeriUrlInput.value = uploaded.publicUrl;
        if (galeriTypeInput) {
          galeriTypeInput.value = file.type.startsWith('video/') ? 'video' : 'photo';
        }
        showFormStatus(
          galeriFormAlert,
          'File terunggah ke bucket galeri-erte. Klik simpan untuk menerbitkan ke semua perangkat.',
          'success'
        );
        showToast('File terunggah ke bucket galeri-erte. Klik simpan untuk menerbitkan.');
      } catch (err) {
        const errMsg = err?.message || 'Gagal mengunggah file ke Supabase Storage.';
        showFormStatus(galeriFormAlert, errMsg, 'error');
        showToast(errMsg);
        galeriFileInput.value = '';
      } finally {
        isUploadingGaleriFile = false;
        galeriFileInput.disabled = false;
        if (galeriSubmitBtn) {
          galeriSubmitBtn.disabled = false;
          galeriSubmitBtn.textContent = prevBtnText;
        }
      }
    });
  }

  function resetGaleriForm(cleanupUnsaved = false) {
    if (cleanupUnsaved && unsavedUploadedStoragePath) {
      const toRemove = unsavedUploadedStoragePath;
      unsavedUploadedStoragePath = '';
      void removeStorageObject(toRemove).catch(() => undefined);
    }
    if (galeriEditId) galeriEditId.value = '';
    if (galeriTitleInput) galeriTitleInput.value = '';
    if (galeriTypeInput) galeriTypeInput.value = 'photo';
    if (galeriDateInput) galeriDateInput.value = getTodayIso();
    if (galeriUrlInput) galeriUrlInput.value = '';
    if (galeriFileInput) galeriFileInput.value = '';
    pendingGaleriStoragePath = '';
    unsavedUploadedStoragePath = '';
    if (galeriSubmitBtn) galeriSubmitBtn.textContent = 'Tambah ke Galeri';
    if (galeriCancelBtn) galeriCancelBtn.style.display = 'none';
  }

  if (galeriForm) {
    galeriForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isUploadingGaleriFile) {
        showFormStatus(galeriFormAlert, 'Tunggu proses unggah file selesai...', 'info');
        return;
      }
      if (isSavingGaleriItem) return;

      const editId = galeriEditId?.value || '';
      const existing = editId ? cloudGalleryItems.find((g) => g.id === editId) : null;
      const urlVal = (galeriUrlInput?.value || '').trim();
      const storagePathToSave =
        pendingGaleriStoragePath ||
        (existing && existing.url === urlVal ? existing.storagePath || '' : '');

      const payload = {
        id: editId || '',
        type: galeriTypeInput?.value === 'video' ? 'video' : 'photo',
        title: (galeriTitleInput?.value || '').trim(),
        category: existing?.category || '',
        date: galeriDateInput?.value || getTodayIso(),
        url: urlVal,
        poster: existing?.poster || '',
        storagePath: storagePathToSave,
      };

      isSavingGaleriItem = true;
      const prevBtnText = galeriSubmitBtn ? galeriSubmitBtn.textContent : 'Tambah ke Galeri';
      if (galeriSubmitBtn) {
        galeriSubmitBtn.disabled = true;
        galeriSubmitBtn.textContent = 'Menyimpan ke Supabase...';
      }
      showFormStatus(galeriFormAlert, 'Menyimpan data galeri ke database Supabase...', 'info');

      try {
        if (editId) {
          await updateGalleryItem(payload, existing?.storagePath || '', existing?.url || '');
          showFormStatus(galeriFormAlert, 'Item galeri diperbarui & tersinkronisasi ke semua perangkat.', 'success');
          showToast('Item galeri diperbarui & tersinkronisasi ke semua perangkat.');
        } else {
          await createGalleryItem(payload);
          showFormStatus(galeriFormAlert, 'Foto/video tersimpan di Supabase & langsung muncul di semua perangkat.', 'success');
          showToast('Foto/video tersimpan di Supabase & langsung muncul di semua perangkat.');
        }
        unsavedUploadedStoragePath = '';
        resetGaleriForm(false);
        await refreshAdminGaleriFromCloud(false);
      } catch (err) {
        const errMsg = err?.message || 'Gagal menyimpan item galeri ke Supabase.';
        showFormStatus(galeriFormAlert, errMsg, 'error');
        showToast(errMsg);
      } finally {
        isSavingGaleriItem = false;
        if (galeriSubmitBtn) {
          galeriSubmitBtn.disabled = false;
          galeriSubmitBtn.textContent = galeriEditId?.value ? 'Simpan Perubahan' : 'Tambah ke Galeri';
          if (galeriEditId?.value && prevBtnText === 'Simpan Perubahan') {
            galeriSubmitBtn.textContent = 'Simpan Perubahan';
          }
        }
      }
    });
  }

  if (galeriCancelBtn) {
    galeriCancelBtn.addEventListener('click', () => {
      resetGaleriForm(true);
      showFormStatus(galeriFormAlert, '');
    });
  }

  if (adminGaleriList) {
    adminGaleriList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-gal]');
      const delBtn = e.target.closest('[data-del-gal]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-edit-gal');
        const found = cloudGalleryItems.find((g) => g.id === id);
        if (!found) return;
        showFormStatus(galeriFormAlert, '');
        galeriEditId.value = found.id;
        galeriTitleInput.value = found.title;
        galeriTypeInput.value = found.type;
        galeriDateInput.value = found.date;
        galeriUrlInput.value = found.url;
        pendingGaleriStoragePath = found.storagePath || '';
        unsavedUploadedStoragePath = '';
        galeriSubmitBtn.textContent = 'Simpan Perubahan';
        galeriCancelBtn.style.display = 'inline-flex';
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-gal');
        if (!id) return;
        const found = cloudGalleryItems.find((g) => g.id === id);
        openConfirmModal({
          title: 'Konfirmasi Hapus Foto / Video',
          message: 'Item ini akan dihapus permanen dari database Supabase dan file di Storage.',
          detail: found ? `${found.type === 'video' ? 'Video' : 'Foto'} • ${found.title}` : '',
          yesLabel: 'YA, HAPUS',
          yesClass: 'btn-danger',
          onConfirm: async () => {
            delBtn.disabled = true;
            delBtn.textContent = 'Menghapus...';
            showFormStatus(galeriFormAlert, 'Menghapus media dari Storage & database Supabase...', 'info');
            try {
              await deleteGalleryItem(id, found?.storagePath || '', found?.url || '');
              showFormStatus(galeriFormAlert, 'Media berhasil dihapus permanen dari Supabase Storage & database.', 'success');
              showToast('Foto dihapus permanen dari database & Supabase Storage.');
              if (galeriEditId?.value === id) resetGaleriForm(false);
              await refreshAdminGaleriFromCloud(false);
            } catch (err) {
              delBtn.disabled = false;
              delBtn.textContent = 'Hapus';
              const errMsg = err?.message || 'Gagal menghapus item galeri dari Supabase.';
              showFormStatus(galeriFormAlert, errMsg, 'error');
              showToast(errMsg);
            }
          }
        });
      }
    });
  }

  /* --- 10. KELOLA CCTV --- */
  const cctvForm = document.getElementById('cctvForm');
  const cctvLabelInput = document.getElementById('cctvLabelInput');
  const cctvUrlInput = document.getElementById('cctvUrlInput');
  const cctvClearBtn = document.getElementById('cctvClearBtn');

  function syncCctvForm() {
    if (cctvLabelInput) cctvLabelInput.value = data.cctv?.cameraLabel || '';
    if (cctvUrlInput) cctvUrlInput.value = data.cctv?.streamUrl || '';
  }

  if (cctvForm) {
    cctvForm.addEventListener('submit', (e) => {
      e.preventDefault();
      data.cctv = {
        cameraLabel: (cctvLabelInput?.value || '').trim() || 'CCTV Lingkungan RT 07 RW 03',
        streamUrl: (cctvUrlInput?.value || '').trim()
      };
      saveData(data);
      showToast('Pengaturan CCTV berhasil disimpan.');
    });
  }

  if (cctvClearBtn) {
    cctvClearBtn.addEventListener('click', () => {
      data.cctv.streamUrl = '';
      if (cctvUrlInput) cctvUrlInput.value = '';
      saveData(data);
      showToast('Koneksi streaming CCTV diputuskan.');
    });
  }

  refreshAllFinancialViews(true);
  syncBerandaForm();
  renderAdminInfos();
  syncStrukturForms();
  renderAdminStruktur();
  renderAdminGaleri();
  syncCctvForm();
  void loadCloudBeranda(true);
  void refreshAdminGaleriFromCloud(true);
}

/* ==========================================================================
   INITIALIZATION ROUTER
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  syncAuthNavLink();
  const page = document.body.getAttribute('data-page');

  if (page === 'home') initHomePage();
  else if (page === 'struktur') initStrukturPage();
  else if (page === 'jimpitan') initJimpitanPage();
  else if (page === 'galeri') void initGaleriPage();
  else if (page === 'cctv') initCctvPage();
  else if (page === 'login') void initLoginPage();
  else if (page === 'admin') initAdminPage();
});

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  syncAuthNavLink();
  const page = document.body.getAttribute('data-page');
  if (page === 'home') {
    initHomePage();
  } else if (page === 'galeri') {
    void initGaleriPage();
  }
});
