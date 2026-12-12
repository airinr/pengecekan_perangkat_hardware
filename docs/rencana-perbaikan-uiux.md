# Rencana Eksekusi — Perbaikan UI/UX

Sumber tiket: `docs/tiket.md` (3 item). Dikerjakan sebagai satu rangkaian perubahan.

Status: "Implemented"

Batasan:
- Tanpa perubahan API, bentuk payload, rute, dan konstanta domain (`src/features/praktikum/constants.js`).
- Tanpa dependency baru. Tailwind tetap via CDN.
- `Table` yang sudah dipakai halaman lain harus tetap kompatibel (props baru opsional).
- Baseline saat ini: `npm run lint` = 0 error, 27 warning lama; `npm run build` = sukses (warning chunk size lama).

---

## Kondisi saat ini (bukti)

| Masalah | Lokasi |
|---|---|
| Sidebar fixed `w-56` tanpa mode collapse | `NavbarAdmin.jsx`, `NavbarAsisten.jsx` |
| Offset konten ditulis per halaman, tidak seragam | 20+ halaman: `lg:ml-56`, `lg:pl-5`, `pt-16 sm:pt-6`, `lg:w-[calc(100vw-14rem)]` |
| Sidebar tampil di `md` (768px) tetapi offset baru di `lg` (1024px) | konten tertutup sidebar pada 768–1023px |
| `sm:pt-6` menghapus padding atas padahal topbar mobile masih tampil sampai 767px | semua halaman ber-`pt-16 sm:pt-6` |
| Spacer hanya ada di asisten | `NavbarAsisten.jsx` baris `<div className="md:pl-56" />` |
| Kartu statistik + header besar + tabel `py-3.5` + tanpa rantai `min-h-0` | `DaftarKelas.jsx` |
| Header, select kategori, stats, kontrol, tabel, dan Reports bertumpuk vertikal | `AdminLab609.jsx`, `AdminLab610.jsx` |
| Belum ada mode tabel ringkas / mengisi tinggi | `DataTable.jsx` |

---

## Keputusan desain

1. **Satu shell layout** mereservasi ruang sidebar dan topbar. Halaman tidak lagi menulis offset sidebar sendiri. Ini sekaligus memperbaiki dead zone 768–1023px.
2. **Sidebar collapse** ke rail ikon 72px (`4.5rem`), state disimpan di `localStorage`. Lebar sidebar diekspos sebagai CSS variable `--sidebar-w`; konten mengikuti lewat satu kelas `.app-content`.
3. **Dropdown grup dihapus, diganti section label datar.** Semua tautan selalu terlihat; di mode collapse hanya ikon + `title`/`aria-label`. Ini menghilangkan state buka/tutup ganda dan membuat rail ikon sederhana.
4. **Halaman tabel admin memakai tinggi viewport**: header/toolbar `shrink-0`, area tabel `flex-1 min-h-0`, scroll hanya di dalam tabel. Di mobile (<768px) halaman tetap scroll natural.
5. **Reports Lab dipindah ke tab** di dalam tinggi viewport, bukan dirender di bawah tabel.
6. Mode `dense` + `fill` ditambahkan ke `Table`; halaman lain tidak berubah.

---

## Fase 0 — Primitif layout

### 0.1 `src/components/layout/PageShell.jsx` (baru)

Shell untuk halaman yang harus fit viewport.

```jsx
export default function PageShell({ children, className = "" }) {
  return (
    <div
      className={`flex flex-col gap-3 px-3 pb-6 pt-3 sm:px-5 md:h-dvh md:min-h-0 md:overflow-hidden md:pb-3 ${className}`}
    >
      {children}
    </div>
  );
}
```

- Di mobile tidak mengunci tinggi (scroll natural).
- Di `md+` tinggi pas viewport; `overflow-hidden` mencegah scroll dokumen.

### 0.2 `src/index.css`

Tambahkan hanya utilitas shell (jangan ubah style global lain):

```css
.app-content {
  padding-top: 3.5rem;
}

@media (min-width: 768px) {
  .app-content {
    padding-top: 0;
    padding-left: var(--sidebar-w, 14rem);
    transition: padding-left 200ms ease;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-content {
    transition: none;
  }
}
```

### 0.3 `src/components/ui/DataTable.jsx`

Tambahkan props opsional; default sama seperti sekarang:

```jsx
export function Table({
  columns = [],
  data = [],
  emptyMessage,
  emptySubtext,
  dense = false,
  fill = false,
}) { ... }
```

- `dense`: header `px-3 py-2`, sel `px-3 py-2 text-xs`; header boleh wrap (`whitespace-normal`), bukan `whitespace-nowrap`.
- `fill`: root `flex h-full min-h-0 flex-col`; container scroll `min-h-0 flex-1 overflow-auto`.
- Sticky header dipertahankan.
- Tanpa `fill`, struktur dan tampilan lama tidak berubah.

---

## Fase 1 — Sidebar collapsible (tiket 1)

### 1.1 `src/components/layout/navConfig.jsx` (baru)

Ekspor `adminNav` dan `asistenNav`; ikon SVG dipindah apa adanya dari navbar lama.

```js
// item
{ type: "link", label: "Dashboard", to: "/dashboard_admin", icon: <IconDashboard /> }

// section
{ type: "section", label: "Laboratorium" }
```

**Admin** (urutan):
- Dashboard `/dashboard_admin`
- Persetujuan `/admin/persetujuan`
- Absensi `/admin/absensi`
- Section `Laboratorium`: Lab 609 `/admin/lab/609`, Lab 610 `/admin/lab/610`
- Section `Manajemen`: Daftar Asisten `/daftar_asisten`, Data Dosen `/admin/dosen`, Data Kelas `/admin/kelas`
- Profile `/profile`

**Asisten** (urutan):
- Dashboard `/dashboard_asisten`
- Section `Perangkat`: Lab 609 `/perangkat/609`, Lab 610 `/perangkat/610`
- Section `Laporan`: Lab 609 `/lab/609`, Lab 610 `/lab/610`
- Absen `/absen`
- Profile `/profile`

Catatan: item yang saat ini dikomentari (`Jadwal Asisten`) dan `Master Barang` yang tidak ada di menu tetap tidak ditambahkan.

### 1.2 `src/components/layout/AppSidebar.jsx` (baru)

Props: `{ role, collapsed, onToggleCollapse, onLogout, loggingOut }`.

Desktop (`md+`):
- `<aside>` fixed `inset-y-0 left-0 z-40 hidden md:flex flex-col`; `w-56` ↔ `w-[4.5rem]`, `transition-[width] duration-200`.
- Header: logo; nama aplikasi hanya saat expanded. Subtitle tetap `Admin Panel` / `Hardware Management`.
- Navigasi `<nav aria-label="Navigasi utama">` dengan `overflow-y-auto`.
- Link aktif memakai gaya lama (`bg-blue-600/40 ... ring-1`), `min-h-[44px]`.
- Collapsed: `justify-center px-0`, label `<span className="sr-only">`, `title` = label (plus nama section untuk item duplikat seperti “Laporan · Lab 609”), `aria-label` tetap.
- Section: expanded = label kecil uppercase; collapsed = garis pemisah.
- Footer: tombol collapse (ikon chevron, label “Ciutkan sidebar”/“Perluas sidebar”, `aria-expanded={!collapsed}`, `aria-controls`) di atas tombol logout. Expanded menampilkan teks; collapsed ikon saja + `title`.
- Logo aplikasi + copyright hanya saat expanded.

Mobile (<768px):
- Topbar tetap `h-14`, `z-40`.
- Ganti panel `max-h-[550px]` dengan drawer penuh: backdrop `fixed inset-0 z-50 bg-black/60`, panel `fixed inset-y-0 right-0 z-50 w-[min(18rem,85vw)] overflow-y-auto` (header + close + semua item + logout). Tidak ada item terpotong.
- Tutup saat: backdrop diklik, tombol close, `Escape`, dan perubahan `pathname`.
- Saat terbuka: `document.body.style.overflow = "hidden"` (restore di cleanup), fokus ke tombol close, kembalikan fokus ke toggle saat ditutup.

Ikon dan warna mengikuti masing-masing role: admin `from-blue-700 to-blue-600`, asisten `from-blue-800 to-blue-700`; mobile panel `bg-blue-900/95` admin, `bg-blue-950/95` asisten.

### 1.3 `src/components/NavbarAdmin.jsx` dan `NavbarAsisten.jsx`

- Turunkan menjadi wrapper tipis: pertahankan handler logout masing-masing (admin: endpoint logout + clear cache + broadcast; asisten: clear storage + `navigate`), lalu render `<AppSidebar ... />`.
- Hapus `Dropdown`, `Chevron`, `MenuItems`, markup topbar/sidebar lama.
- Hapus spacer `<div className="md:pl-56" />` di asisten.
- Props baru dari `AppLayout`: `collapsed`, `onToggleCollapse`.

### 1.4 `src/components/layout/AppLayout.jsx`

```jsx
const SIDEBAR_KEY = "ap2sc.sidebarCollapsed";

const [collapsed, setCollapsed] = useState(() => {
  try {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved === "1" || saved === "0") return saved === "1";
  } catch { /* localStorage bisa diblokir */ }
  return window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches;
});

useEffect(() => {
  try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); } catch {}
}, [collapsed]);
```

Render:

```jsx
{!hideNavbar && role === "asisten" && <NavbarAsisten collapsed={collapsed} onToggleCollapse={...} />}
{!hideNavbar && role === "admin" && <NavbarAdmin collapsed={collapsed} onToggleCollapse={...} />}

<div
  className={hideNavbar ? "" : "app-content"}
  style={hideNavbar ? undefined : { "--sidebar-w": collapsed ? "4.5rem" : "14rem" }}
>
  <Outlet />
</div>
```

- Hapus wrapper `w-full` lama.
- Default collapse di 768–1023px hanya saat belum ada preferensi tersimpan.
- `/`, `/login`, `/register`, `/forgot-password` tidak memakai `.app-content`.

### 1.5 Sapu offset lama (wajib satu perubahan dengan Fase 1)

Hapus `lg:ml-56`, `lg:pl-5`, `lg:w-[calc(100vw-14rem)]`, `pt-16 sm:pt-6`, `container mx-auto`-offset dari:

- `src/components/ui/TablePage.jsx` (default `containerClassName` → `py-4 sm:py-6`)
- `src/components/ui/CategorySelect.jsx`
- `src/components/ui/ExportCsvPanel.jsx`
- `src/pages/Profile.jsx`
- `src/pages/admin/AbsensiAsisten.jsx`, `AddJadwalAsisten.jsx`, `AdminLab609.jsx`, `AdminLab610.jsx`, `AktifitasAsisten.jsx`, `DaftarAsisten.jsx`, `DaftarDosen.jsx`, `DaftarKelas.jsx`, `Dashboard.jsx`, `JadwalAsisten.jsx`, `MasterBarang.jsx`, `PersetujuanPelaporan.jsx`
- `src/pages/assistant/Absen.jsx`, `Dashboard.jsx`, `HistoryDetail.jsx`, `LabDetail.jsx`, `PerangkatLab.jsx`, `PraktikumForm.jsx`, `PraktikumHistory.jsx`

Aturan ganti:
- `pt-16 sm:pt-6` → `pt-3` (topbar sudah disediakan `.app-content`).
- Hapus `lg:ml-56` / `lg:pl-5` pada container yang berada di bawah layout.
- `min-h-screen` pada halaman ber-navbar → `min-h-[calc(100dvh-3.5rem)] md:min-h-dvh` (mis. `Dashboard`, `Profile`, `PraktikumForm`).
- Padding horizontal pakai `px-3 sm:px-4/5`; jangan menambah padding kiri sidebar lagi.
- Setelah sapu: `rg -n "ml-56|pl-56|pt-16|lg:w-\[calc\(100vw-14rem\)\]" src` harus kosong.

---

## Fase 2 — `admin/kelas` fit viewport (tiket 2)

File: `src/pages/admin/DaftarKelas.jsx`.

- Root ganti ke `<PageShell>`.
- Header lebih ringkas: judul `text-xl`, subjudul `text-xs`; tombol Tambah/Import/Refresh `px-2.5 py-1.5 text-xs`.
- Hapus kartu besar “Total Kelas”; ganti dengan pill di toolbar: `Total: {rows.length}` dan `{filtered.length} ditampilkan`.
- Alert `success`/`error` tetap, `text-xs`, di atas kartu tabel.
- Kartu tabel: `flex min-h-0 flex-1 flex-col`; toolbar `shrink-0`; area tabel `flex min-h-0 flex-1 flex-col p-2`.
- `<Table dense fill columns={columns} data={filtered} ... />`.
- Hapus pembungkus `overflow-x-auto` ganda dan cabang empty custom; gunakan `emptyMessage`/`emptySubtext` milik `Table`.
- Tombol aksi baris: `px-2 py-1 text-[11px]`.
- Modal Tambah/Edit/Detail/Import: kartu `max-h-[90dvh] overflow-y-auto` agar tidak terpotong saat halaman dikunci.
- Perilaku fetch, debounce search, CRUD, import CSV tidak berubah.

Hasil: pada `md+` dokumen tidak scroll; hanya body tabel yang scroll bila baris melebihi tinggi tersedia. Di mobile tetap scroll halaman.

---

## Fase 3 — `admin/lab/609` dan `admin/lab/610` fit viewport (tiket 3)

File: `src/pages/admin/AdminLab609.jsx`, `src/pages/admin/AdminLab610.jsx` (perubahan simetris; jangan ubah `LAB_ID`).

- Root ganti ke `<PageShell>`.
- Header satu baris: judul + subjudul kiri; kanan: select kategori (compact, `aria-label="Pilih kategori laporan"`, `max-w-[13rem]`), Tambah/Refresh/Export `text-xs`.
- Statistik jadi strip ringkas: tiga pill `Total`, `Normal`, `Rusak/Hilang` dengan nilai inline; tetap mengikuti `filteredSortedRows`.
- Tambahkan tab `Perangkat` dan `Reports (N)`:
  - `role="tablist"`, tombol `role="tab"`, `aria-selected`, panel `role="tabpanel"`.
  - `N` = jumlah `rows` berstatus `Tidak Lengkap` (tidak terpengaruh search tabel Perangkat).
- Panel `Perangkat`:
  - Toolbar search + sort + arah (`shrink-0`).
  - Tabel `dense fill` di area `min-h-0 flex-1 relative`; overlay loading tetap.
  - Tombol aksi baris jadi ikon (Book = Deskripsi, Pencil = Edit) `h-8 w-8` dengan `title` + `aria-label`, atau teks `text-[11px]` jika ruang cukup; jaga target klik nyaman.
- Panel `Reports`:
  - Ganti tabel mentah dengan `Table dense fill` (kolom sama + checkbox tindak lanjut), `incompleteRows` dihitung dari `rows`; empty state “Tidak ada perangkat rusak/hilang”.
  - Checkbox + modal konfirmasi + `markResolved` tidak berubah.
- Modal (tambah/edit, konfirmasi, deskripsi): kartu `max-h-[90dvh] overflow-y-auto`.
- Perilaku fetch, sorting, filter, export CSV, dan semua request API tidak berubah.

Hasil: pada `md+` halaman tidak scroll; Reports bisa diakses tanpa mendorong tabel ke bawah. Mobile tetap natural scroll.

---

## Urutan eksekusi

1. Fase 0: `PageShell`, utilitas CSS, props `Table`.
2. Fase 1: `navConfig`, `AppSidebar`, refactor kedua navbar, `AppLayout`, lalu sapu offset di semua halaman (satu commit/perubahan).
3. Fase 2: `DaftarKelas`.
4. Fase 3: `AdminLab609` + `AdminLab610`.
5. Verifikasi di bawah, lalu bersihkan sisa class offset.

---

## Verifikasi

Perintah:

```bash
npm run lint    # target: 0 error; warning lama boleh tetap
npm run build   # target: sukses
rg -n "ml-56|pl-56|pt-16|lg:w-\[calc\(100vw-14rem\)\]" src   # target: tidak ada hasil
```

Manual dengan `npm run dev`:

| Cek | Ukuran | Ekspektasi |
|---|---|---|
| Sidebar collapse/expand, reload | 1366×768 | Rail 72px/224px, state persist, label hanya ikon + tooltip saat collapsed |
| Tidak ada konten tertutup sidebar | 768×1024 | Padding konten mengikuti sidebar (default collapsed bila belum ada preferensi) |
| `/admin/kelas` | 1366×768, 1280×720, 1024×600 | `document.documentElement.scrollHeight <= window.innerHeight`; hanya tabel yang scroll |
| `/admin/lab/609`, `/admin/lab/610` | sama | Tanpa scroll dokumen; tab Reports menampilkan data rusak; checkbox + modal konfirmasi tetap jalan |
| Mobile drawer | 390×844 | Drawer setinggi layar, logout terlihat, body tidak scroll di belakang, Escape/backdrop menutup |
| Mobile halaman | 390×844 | Tidak ada horizontal overflow; halaman scroll natural |
| Regresi fungsi | — | Kelas: tambah/edit/hapus/import/cari. Lab: tambah/edit/deskripsi/export/sort/cari. Navigasi aktif benar di semua rute. |

Kriteria selesai:
- [x] Tiket 1: sidebar collapsible, persist, aksesibel, mobile drawer tidak terpotong.
- [x] Tiket 2: `/admin/kelas` fit viewport desktop, tabel fleksibel.
- [x] Tiket 3: `/admin/lab/609` dan `/admin/lab/610` fit viewport desktop, Reports via tab.
- [x] Tidak ada `lg:ml-56`/`pt-16` tersisa; dead zone 768–1023px hilang.
- [x] `lint` dan `build` hijau.
