# Rencana: Pertemuan, Approval Admin, dan Kolom Pertemuan di Riwayat

Sumber: perubahan backend yang belum di-commit di `../backend-si-hardware` dan tiga permintaan frontend:

1. Form pelaporan asisten wajib mengisi `pertemuan` (integer 1 sampai 16).
2. Admin butuh menu untuk melihat pelaporan yang masih `pending` dan mengubah status approval.
3. Tabel riwayat praktikum menampilkan kolom `pertemuan`.

Dokumen ini adalah rencana implementasi frontend. Backend sudah berubah dan satu endpoint tambahan sudah dibuat (lihat bagian 2 dan 3), tetapi belum dijalankan ke database.

---

## 1. Ringkasan Perubahan Backend (belum di-commit)

| File | Perubahan | Dampak ke frontend |
| --- | --- | --- |
| `src/migrations/20261209000000-add-pertemuan-and-status-approval-to-historykegiatan.js` | Kolom `pertemuan` (INTEGER, NOT NULL, CHECK 1..16) dan `status_approval` (ENUM `pending/approved/rejected`, default `pending`). Baris lama di-backfill `pertemuan = 1` dan `status_approval = 'approved'`. | Tidak ada perubahan kode, tetapi bentuk respons API berubah. |
| `src/models/historyKegiatanModel.js` | Dua field baru pada model, validasi `isInt`, `min 1`, `max 16`. | `pertemuan` dan `status_approval` ikut pada semua `findAll`. |
| `src/controllers/praktikumController.js` | `addPraktikumData` membaca `pertemuan` dari `req.body`, menolak nilai kosong/bukan integer/di luar 1..16, dan membuat laporan dengan `pertemuan` + `status_approval: 'pending'`. Menambah `changeStatusApproval`. | Request create wajib menyertakan `pertemuan`. Tanpa field itu backend membalas `400`. |
| `src/routes/praktikumRoutes.js` | `PUT /praktikum/changeStatusApproval/:idHistory` dengan `verifyToken`. | Butuh `apiPut` dan token admin. |
| `src/seeders/20251227100003-demo-history-kegiatan.js` | Semua data demo mengisi `pertemuan: 1` dan `status_approval: 'approved'`. | Data demo tidak memicu error seed. |
| `api-docs.md` | Dokumentasi `pertemuan`, `status_approval`, dan endpoint approval. | Kontrak API resmi untuk frontend. |
| `.gitignore` | Menambahkan `storage/`. | Tidak relevan untuk frontend. |

Arti status:

```mermaid
stateDiagram-v2
  [*] --> pending: asisten mengirim laporan
  pending --> approved: admin menyetujui
  pending --> rejected: admin menolak
  approved --> [*]
  rejected --> [*]
```

Catatan perilaku backend:

- `approved` dan `rejected` bersifat final. Request kedua ke `changeStatusApproval` membalas `409` dengan status terakhir.
- `changeStatusApproval` hanya menerima `approved` atau `rejected`, bukan `pending`.
- Backend tidak membatasi satu kombinasi kelas/praktikum/pertemuan. Duplikat `pertemuan` diperbolehkan.
- Perubahan stok (`dataLabModel.jumlahRusak`) tetap terjadi saat create, bukan saat approve. Laporan yang nanti ditolak tetap mengubah stok. Ini keputusan backend saat ini dan tidak diubah di rencana ini.

---

## 2. Penyesuaian Backend yang Sudah Dibuat

### Masalah

Menu approval admin membutuhkan daftar lintas praktikum. Endpoint yang ada tidak cocok:

- `GET /praktikum/getPraktikumHistory/:idPraktikum` hanya per satu `idPraktikum`, dan membalas `404` jika kosong.
- `GET /praktikum/viewPraktikum` wajib `tanggalMulai` dan `tanggalAkhir`, serta tidak menyertakan nama asisten, dosen, dan kelas.

Tanpa endpoint baru, halaman admin harus memanggil empat endpoint sekaligus lalu menggabungkan hasilnya dan menangani `404`, yang rapuh dan boros request.

### Perubahan

- `src/controllers/praktikumController.js`: fungsi `getApprovalList`, hanya untuk `ADM`, mendukung filter `?status=`, mengembalikan semua riwayat (default semua status) dengan relasi `userModel`, `dosenModel`, `kelasModel`, `tipePraktikumModel`, diurutkan `createdAt DESC`.
- `src/routes/praktikumRoutes.js`: `GET /praktikum/getApprovalList` dengan `verifyToken`.
- `api-docs.md`: section **Get Approval List**.

### Kontrak

**GET** `/praktikum/getApprovalList?status=pending`

- Auth: Bearer token, role `ADM`.
- Query `status` opsional: `pending`, `approved`, `rejected`.
- `200` selalu dikembalikan, termasuk `data: []` saat kosong, agar halaman bisa menampilkan empty state.
- `400` jika nilai `status` tidak dikenal.
- `403` jika bukan admin.

Contoh respons:

```json
{
  "message": "Approval list successfully get!",
  "data": [
    {
      "idHistory": "uuid",
      "idUser": "USR00001",
      "idPraktikum": "PRTK00001",
      "idLab": "LAB00001",
      "idDosen": "DSN00001",
      "idKelas": "KLS00001",
      "pertemuan": 3,
      "status_approval": "pending",
      "tanggal": "2026-12-09",
      "waktu": "09:00:00",
      "tindakLanjut": "Semua alat lengkap",
      "ttd": "https://host/uploads/xxx.jpg",
      "userModel": { "nama": "Nama Asisten" },
      "dosenModel": { "namaDosen": "Nama Dosen" },
      "kelasModel": { "namaKelas": "IF-1" },
      "tipePraktikumModel": { "namaPraktikum": "Merakit Komputer" }
    }
  ]
}
```

Verifikasi yang sudah dilakukan pada perubahan backend ini: `node --check` pada controller, route, dan migration. Database belum dijalankan, jadi migration dan endpoint belum diuji end-to-end.

---

## 3. Kondisi Frontend Saat Ini

- `src/pages/assistant/PraktikumForm.jsx` belum mengirim `pertemuan`. Semua submit baru akan gagal `400` setelah backend terpasang.
- `src/features/praktikum/usePraktikumHistory.js` belum memetakan `pertemuan`, sehingga riwayat tidak menampilkannya.
- `src/features/praktikum/constants.js` belum punya kolom `pertemuan` dan belum punya konstanta status approval.
- Belum ada route, halaman, atau menu approval untuk admin.
- `src/lib/apiClient.js` bagian `apiUpload` mengembalikan isi respons mentah saat error. Error JSON baru (`{"message":"Pertemuan wajib diisi!"}`) akan tampil sebagai JSON mentah, bukan pesan yang ramah.

---

## 4. Rencana Perubahan Frontend

### Fase 0: Fondasi (constants, helpers, api client)

#### `src/features/praktikum/constants.js`

Tambahkan setelah `STATUS_INCOMPLETE`:

```js
export const APPROVAL_PENDING = "pending";
export const APPROVAL_APPROVED = "approved";
export const APPROVAL_REJECTED = "rejected";

export const APPROVAL_OPTIONS = [
  { value: APPROVAL_PENDING, label: "Menunggu" },
  { value: APPROVAL_APPROVED, label: "Disetujui" },
  { value: APPROVAL_REJECTED, label: "Ditolak" },
];
```

Sisipkan kolom `pertemuan` pada `HISTORY_COLUMNS` setelah `tgl`:

```js
export const HISTORY_COLUMNS = [
  { key: "no", header: "#" },
  { key: "tgl", header: "Hari/Tanggal" },
  { key: "pertemuan", header: "Pertemuan" },
  { key: "kelas", header: "Kelas" },
  // ...
];
```

#### `src/features/praktikum/helpers.js`

Tambahkan dua normalizer, mengikuti pola helper yang sudah ada:

```js
export function getPertemuan(h) {
  const v = h?.pertemuan;
  return v === null || v === undefined ? "" : v;
}

export function getApprovalStatus(h) {
  const v = String(h?.status_approval ?? "").toLowerCase();
  return ["pending", "approved", "rejected"].includes(v) ? v : "";
}
```

Tambahkan juga pemetaan pesan error di `humanizeError`, sebelum pengecekan generik:

```js
if (msg.includes("pertemuan"))
  return "Pertemuan wajib diisi dengan angka bulat 1 sampai 16.";
```

#### `src/lib/apiClient.js`

Ganti blok error `apiUpload` agar memakai `parseError` yang sudah ada:

```js
if (!res.ok) throw new Error(await parseError(res));
```

Ini membuat error JSON dari backend tampil sebagai `message` saja. Error berupa teks biasa tetap ditangani `parseError` lewat fallback `res.text()`.

#### `src/features/praktikum/api.js`

Tambahkan:

```js
export async function fetchApprovalList(status, signal) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const payload = await apiGet(`/praktikum/getApprovalList${qs}`, { signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function changeStatusApproval(idHistory, statusApproval) {
  return apiPut(
    `/praktikum/changeStatusApproval/${encodeURIComponent(idHistory)}`,
    { status_approval: statusApproval },
  );
}
```

`apiPut` sudah ada di `apiClient.js`, tidak perlu fungsi baru.

---

### Fase 1: Form pelaporan asisten (`pertemuan`)

File: `src/pages/assistant/PraktikumForm.jsx`

#### State

Tambahkan `pertemuan` ke `header`:

```js
const [header, setHeader] = useState({
  tanggal: getTodayDate(),
  pertemuan: "",
  idDosen: "",
  // ...
});
```

#### UI

Tambahkan satu field setelah **Hari / Tanggal** di grid `Informasi Praktikum`:

```jsx
<div>
  <label htmlFor="pertemuan" className="block text-xs font-medium text-slate-300 mb-1.5">
    Pertemuan <span className="text-rose-400">*</span>
  </label>
  <input
    id="pertemuan"
    type="number"
    inputMode="numeric"
    min={1}
    max={16}
    step={1}
    required
    value={header.pertemuan}
    onChange={(e) =>
      setHeader((h) => ({ ...h, pertemuan: e.target.value }))
    }
    placeholder="1-16"
    className="w-full h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
  />
</div>
```

Grid tetap `lg:grid-cols-4`. Dengan sembilan field, satu sel kosong di baris terakhir pada desktop. Tidak perlu mengubah grid.

#### Validasi sebelum upload

Tambahkan sebelum validasi dosen:

```js
if (header.pertemuan === "")
  return openError("pertemuan");

const pertemuanNum = Number(header.pertemuan);
if (!Number.isInteger(pertemuanNum) || pertemuanNum < 1 || pertemuanNum > 16)
  return openError("pertemuan");
```

`openError("pertemuan")` akan diterjemahkan oleh `humanizeError` yang baru.

#### Kirim ke backend

Tambahkan pada `FormData`:

```js
fd.append("pertemuan", String(pertemuanNum));
```

#### Perilaku setelah sukses

- Jangan mereset `pertemuan` setelah submit. Asisten biasanya mengirim beberapa kelas pada pertemuan yang sama, dan auto-increment bisa salah. Nilai dipertahankan sampai diubah manual.
- Ubah teks sukses karena laporan sekarang menunggu approval:

```js
await showSuccessAlert(
  "Laporan Berhasil Terkirim!",
  "Laporan tersimpan dan menunggu persetujuan admin.",
);
```

#### Catatan mobile

Field baru mengikuti pola field lain: tinggi 44px (`h-11`), input angka memunculkan keyboard numerik, dan grid satu kolom di layar sempit. Tidak ada overflow horizontal karena input memakai `w-full`.

---

### Fase 2: Kolom `pertemuan` di riwayat

#### `src/features/praktikum/usePraktikumHistory.js`

Tambahkan pada objek hasil map:

```js
pertemuan: getPertemuan(h),
```

Import `getPertemuan` dari `./helpers`.

#### `src/features/praktikum/constants.js`

Sudah dikerjakan di Fase 0 (`HISTORY_COLUMNS`).

#### `src/pages/assistant/PraktikumHistory.jsx`

Tidak perlu perubahan logika. Kolom baru otomatis dirender oleh `TablePage`/`Table`. Pencarian teks juga otomatis ikut karena `TablePage` menurunkan `searchKeys` dari `columns`.

#### `src/components/ui/ExportCsvPanel.jsx`

Tambahkan `pertemuan` agar CSV konsisten dengan tabel:

```js
const CSV_HEADER = [
  "tanggal",
  "pertemuan",
  "kelas",
  // ...
];
```

dan pada mapping baris:

```js
row.tgl || "",
row.pertemuan ?? "",
row.kelas || "",
```

#### Catatan tampilan

`DataTable` sudah memakai `overflow-x-auto` dan menampilkan petunjuk geser di mobile. Menambah satu kolom hanya menambah lebar gulir, tidak merusak layout.

---

### Fase 3: Menu approval admin

#### 3.1 Route

File: `src/App.jsx`

- Import `PersetujuanPelaporan` dari `@/pages/admin/PersetujuanPelaporan`.
- Tambahkan route:

```jsx
<Route
  path="/admin/persetujuan"
  element={
    <RequireAuth allowRoles={["admin"]}>
      <PersetujuanPelaporan />
    </RequireAuth>
  }
/>
```

#### 3.2 Menu navbar

File: `src/components/NavbarAdmin.jsx`

Tambahkan `NavLink` setelah Dashboard:

```jsx
<NavLink
  to="/admin/persetujuan"
  className={({ isActive }) =>
    `${navLinkBase} ${isActive ? navLinkActive : ""}`
  }
>
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M9 2.25a.75.75 0 0 1 .75.75v.75h4.5V3a.75.75 0 0 1 1.5 0v.75h1.5A2.25 2.25 0 0 1 19.5 6v13.5A2.25 2.25 0 0 1 17.25 21H6.75A2.25 2.25 0 0 1 4.5 19.5V6a2.25 2.25 0 0 1 2.25-2.25h1.5V3A.75.75 0 0 1 9 2.25Zm-.75 7.5a.75.75 0 1 0 0 1.5h6a.75.75 0 0 0 0-1.5h-6Zm6.28 4.03a.75.75 0 1 0-1.06-1.06l-3.97 3.97-1.47-1.47a.75.75 0 1 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l4.5-4.5Z" />
  </svg>
  <span>Persetujuan</span>
</NavLink>
```

Label mengikuti bahasa menu lain (`Laboratorium`, `Asisten`, `Data Dosen`). Tidak perlu badge jumlah pending di navbar pada iterasi ini.

#### 3.3 Komponen badge status

File baru: `src/components/ui/ApprovalBadge.jsx`

```jsx
const TONE = {
  pending: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
};

const LABEL = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function ApprovalBadge({ value }) {
  if (!TONE[value]) return <span className="text-slate-400">-</span>;
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${TONE[value]}`}>
      {LABEL[value]}
    </span>
  );
}
```

Tiga warna status memakai palet yang sudah dipakai `StatusBadge` dan tabel lain (amber, emerald, rose), jadi tidak menambah warna baru ke sistem.

#### 3.4 Hook data

File baru: `src/features/praktikum/useApprovalList.js`

```js
import { useCallback, useEffect, useState } from "react";
import { fetchApprovalList } from "./api";

export function useApprovalList(status) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!status) return;
    const controller = new AbortController();
    let alive = true;

    (async () => {
      setLoading(true);
      setErr("");
      try {
        const data = await fetchApprovalList(status, controller.signal);
        if (alive) setRows(data);
      } catch (e) {
        if (e?.name === "AbortError") return;
        if (alive) {
          setErr(e?.message || "Gagal memuat daftar approval");
          setRows([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
      controller.abort();
    };
  }, [status, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { rows, loading, err, reload };
}
```

#### 3.5 Halaman

File baru: `src/pages/admin/PersetujuanPelaporan.jsx`

Struktur:

```jsx
export default function PersetujuanPelaporan() {
  const [tab, setTab] = useState(APPROVAL_PENDING);
  const { rows, loading, err, reload } = useApprovalList(tab);
  const [busyId, setBusyId] = useState("");
  const navigate = useNavigate();

  // map baris dan aksi approve/reject
  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-16 sm:pt-6 pb-6">
      <div className="lg:ml-56 lg:pl-5">
        <TablePage
          containerClassName="py-0"
          title="Persetujuan Laporan"
          note={loading ? "Memuat…" : err ? `Error: ${err}` : "Laporan baru berstatus menunggu sampai admin memutuskan."}
          toolbar={<TabBar value={tab} onChange={setTab} />}
          emptyMessage="Belum ada laporan pada status ini"
          emptySubtext="Laporan baru akan muncul di sini setelah asisten mengirimkannya."
          columns={columns}
          rows={tableRows}
          enableSearch
          dateKey="tgl"
        />
      </div>
    </div>
  );
}
```

#### 3.6 Toolbar di `TablePage`

`TablePage` belum punya slot untuk filter status dan teks empty state khusus. Tambahkan tiga prop opsional:

```jsx
export default function TablePage({
  // ...
  toolbar,
  emptyMessage,
  emptySubtext,
}) {
  // ...
  <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div>{/* judul + note, tidak berubah */}</div>
    <div className="flex flex-wrap items-center gap-2">
      {toolbar}
      {/* tombol addRoute yang sudah ada tetap di sini */}
    </div>
  </div>
  // ...
  <Table
    columns={columns}
    data={filteredRows}
    emptyMessage={emptyMessage}
    emptySubtext={emptySubtext}
  />
}
```

Perubahan ini kompatibel dengan semua pemakai `TablePage` yang sudah ada karena ketiga prop bersifat opsional.

Tab filter memakai grup tombol, bukan pola ARIA tabs, karena tidak ada panel terpisah:

```jsx
function TabBar({ value, onChange }) {
  return (
    <div
      className="inline-flex rounded-xl border border-white/10 bg-slate-900/60 p-1"
      role="group"
      aria-label="Filter status persetujuan"
    >
      {APPROVAL_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            value === opt.value
              ? "bg-blue-600 text-white"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
```

#### 3.7 Kolom tabel

| Kolom | Sumber | Catatan |
| --- | --- | --- |
| `tgl` | `h.tanggal` | Dipakai juga oleh filter tanggal `TablePage`. |
| `pertemuan` | `getPertemuan(h)` | Integer 1..16. |
| `praktikum` | `h.tipePraktikumModel.namaPraktikum` atau `praktikumNameFromCode(h.idPraktikum)` | Fallback jika relasi kosong. |
| `lab` | `labNameFromCode(h.idLab)` | `Lab 609` / `Lab 610`. |
| `kelas` | `getClassName(h)` | Relasi `kelasModel.namaKelas`. |
| `dosen` | `getDosenName(h)` | Relasi `dosenModel.namaDosen`. |
| `asisten` | `getUserName(h)` | Relasi `userModel.nama`. |
| `waktu` | `h.waktu` | Jam mulai. |
| `status` | `getApprovalStatus(h)` | Render `ApprovalBadge`. |
| `aksi` | `h.idHistory` | Lihat detail, Setujui, Tolak. |

Tombol aksi hanya muncul saat status `pending`:

```jsx
{
  key: "aksi",
  render: (_v, row) => (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" onClick={() => navigate(historiPath(row.idHistory))}>
        Detail
      </button>
      {row.status === APPROVAL_PENDING && (
        <>
          <button
            type="button"
            disabled={busyId === row.idHistory}
            onClick={() => onDecision(row, APPROVAL_APPROVED)}
          >
            Setujui
          </button>
          <button
            type="button"
            disabled={busyId === row.idHistory}
            onClick={() => onDecision(row, APPROVAL_REJECTED)}
          >
            Tolak
          </button>
        </>
      )}
    </div>
  ),
}
```

Gunakan `historiPath` dari `constants.js` agar URL detail konsisten (`/histori/:idHistory`).

#### 3.8 Aksi approval

```js
const onDecision = async (row, next) => {
  const ok = await showConfirmDialog({
    title: next === APPROVAL_APPROVED ? "Setujui laporan?" : "Tolak laporan?",
    text: `Laporan ${row.praktikum}, pertemuan ${row.pertemuan}, oleh ${row.asisten} akan ditandai ${
      next === APPROVAL_APPROVED ? "disetujui" : "ditolak"
    }. Status tidak bisa diubah lagi.`,
    confirmButtonText: next === APPROVAL_APPROVED ? "Ya, Setujui" : "Ya, Tolak",
    icon: next === APPROVAL_APPROVED ? "question" : "warning",
  });
  if (!ok) return;

  setBusyId(row.idHistory);
  try {
    await changeStatusApproval(row.idHistory, next);
    await showSuccessAlert(
      "Status diperbarui",
      `Laporan ditandai ${next === APPROVAL_APPROVED ? "disetujui" : "ditolak"}.`,
    );
    reload();
  } catch (e) {
    await showErrorAlert("Gagal mengubah status", e?.message || "Coba lagi.");
    // 409 berarti data sudah diproses admin lain: muat ulang agar status terbaru tampil.
    reload();
  } finally {
    setBusyId("");
  }
};
```

#### 3.9 State halaman

| State | Tampilan |
| --- | --- |
| Loading | `note` berisi "Memuat…", tabel menampilkan empty state sementara. |
| Error | `note` berisi `Error: <message>`, tabel kosong. |
| Kosong | Empty state bawaan `DataTable` dengan teks "Belum ada laporan pada status ini." |
| Sukses aksi | Dialog sukses, lalu reload tab aktif. |
| `409` | Dialog error berisi pesan backend, lalu reload. |
| `403` | Dialog error "Akses ditolak", reload tidak mengubah data. |

---

## 5. Opsional (di luar permintaan)

Menampilkan status approval juga di riwayat asisten, misalnya kolom "Persetujuan" dengan `ApprovalBadge`. Backend sudah mengirim `status_approval` pada `getPraktikumHistory`, jadi biayanya kecil. Belum dimasukkan ke rencana wajib karena permintaan hanya menyebut kolom `pertemuan`. Putuskan sebelum implementasi.

---

## 6. Edge Case yang Wajib Diuji

| Kasus | Perilaku yang diharapkan |
| --- | --- |
| `pertemuan` kosong | Submit diblokir di client, pesan "Pertemuan wajib diisi dengan angka bulat 1 sampai 16." |
| `pertemuan` 0, 17, 1.5, atau teks | Submit diblokir di client. Jika request dipaksa, backend membalas `400`. |
| `pertemuan` 1 dan 16 | Diterima, tersimpan, tampil di riwayat. |
| Riwayat lama hasil backfill | Menampilkan `pertemuan` 1. |
| Approve laporan pending | Status berubah `approved`, tombol aksi hilang setelah reload. |
| Approve dua kali | Request kedua `409`, UI menampilkan pesan dan reload. |
| Reject | Status `rejected`, tidak ada tombol aksi. |
| Non-admin memanggil endpoint | `403`. |
| Daftar pending kosong | Empty state, bukan error. |
| Token kedaluwarsa | `403`, pesan sesi login berakhir dari `humanizeError`/`parseError`. |
| Layar 375px | Tidak ada overflow horizontal pada form dan halaman approval. |

---

## 7. Verifikasi

Frontend:

1. `npm run lint`
2. `npm run build`
3. Uji manual:
   - Login asisten, buka `/laporan/609/merakit-pc`, isi pertemuan kosong, 0, 17, 1.5, 1, dan 16.
   - Pastikan laporan sukses muncul di `/lab/609/merakit-pc` dengan kolom Pertemuan.
   - Unduh CSV dan pastikan kolom `pertemuan` ada.
   - Login admin, buka `/admin/persetujuan`, pastikan tab Menunggu berisi laporan baru.
   - Klik Detail, lalu Setujui. Pastikan status berubah dan tombol hilang.
   - Ulangi approve pada laporan yang sama lewat request langsung untuk memastikan `409` ditangani.
   - Tolak satu laporan dan pastikan tampil di tab Ditolak.
4. Cek tampilan di lebar 375px, 768px, dan 1280px.

Backend:

1. `node --check` pada file yang berubah (sudah dilakukan).
2. Jalankan migration dan seeder di database development: `npm run dbtest` di `../backend-si-hardware`. Perintah ini menghapus dan membuat ulang seluruh data, jangan jalankan di database berisi data penting.
3. Uji endpoint dengan curl:
   - `GET /praktikum/getApprovalList?status=pending` dengan token admin.
   - `PUT /praktikum/changeStatusApproval/:idHistory` body `{ "status_approval": "approved" }`.
   - Ulangi request yang sama, harus `409`.
   - Pakai token asisten, harus `403`.

---

## 8. Risiko dan Keputusan

1. **Stok tidak digate approval.** Laporan `rejected` tetap mengubah `jumlahRusak` karena update stok terjadi saat create. Jika kebijakan berubah, update stok harus dipindah ke saat approve, termasuk penanganan race dan pengembalian stok saat reject. Ini perubahan backend terpisah, bukan bagian rencana ini.
2. **Backfill `pertemuan = 1`.** Data lama tidak punya informasi pertemuan. Nilai 1 adalah asumsi aman agar kolom bisa NOT NULL. Tampilkan apa adanya.
3. **Status final.** Tidak ada undo dari `approved`/`rejected`. Jika admin perlu meralat, backend harus dilonggarkan lebih dulu.
4. **Tanpa pagination.** `getApprovalList` mengembalikan seluruh baris. Volume laporan praktikum masih kecil. Jika data bertambah besar, tambahkan `limit`/`offset` atau filter lab/tanggal.
5. **`pertemuan` tidak unik.** Satu pertemuan bisa punya banyak laporan dari kelas atau praktikum berbeda. Ini disengaja.
6. **Deploy harus bersamaan.** Frontend lama yang tidak mengirim `pertemuan` akan gagal `400` setelah backend baru terpasang. Rilis form dan backend dalam satu waktu.

---

## 9. Urutan Implementasi

1. `constants.js`: `APPROVAL_*`, `APPROVAL_OPTIONS`, kolom `pertemuan`.
2. `helpers.js`: `getPertemuan`, `getApprovalStatus`, pesan error `pertemuan`.
3. `apiClient.js`: `apiUpload` memakai `parseError`.
4. `api.js`: `fetchApprovalList`, `changeStatusApproval`.
5. `PraktikumForm.jsx`: field, validasi, `FormData`, teks sukses.
6. `usePraktikumHistory.js`: map `pertemuan`.
7. `ExportCsvPanel.jsx`: kolom CSV.
8. `ApprovalBadge.jsx` dan `useApprovalList.js`.
9. `TablePage.jsx`: prop `toolbar`.
10. `PersetujuanPelaporan.jsx`.
11. `App.jsx`: route `/admin/persetujuan`.
12. `NavbarAdmin.jsx`: menu Persetujuan.
13. Jalankan lint, build, dan uji manual di bagian 7.

---

## 10. Kriteria Selesai

- Asisten tidak bisa mengirim laporan tanpa `pertemuan` yang valid 1 sampai 16, baik dari client maupun server.
- Laporan baru tersimpan sebagai `pending` dan terlihat oleh admin.
- Admin bisa melihat daftar pending, menyetujui, menolak, dan melihat detail laporan.
- Status final tidak bisa diubah dua kali dari UI, dan `409` ditangani dengan pesan yang jelas.
- Riwayat praktikum menampilkan kolom Pertemuan, termasuk pada export CSV.
- Tidak ada error lint atau build.
