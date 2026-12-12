# Rencana: Tipe Praktikum "Pertemuan Biasa" dan Dropdown Pertemuan

Status: Implemented (2026-12-12).

Sumber permintaan:

1. Setiap lab mendapat kategori baru bernama **Pertemuan Biasa**, dihitung sebagai tipe praktikum.
2. Fungsinya sama seperti praktikum lain, tetapi **tidak memeriksa perangkat**.
3. Kolom **Pertemuan** di form pelaporan berubah dari input angka menjadi dropdown dengan pilihan per tipe praktikum.
4. Tipe praktikum baru ditambahkan di backend.

Dokumen ini mencakup perubahan backend (`../backend-si-hardware`) dan frontend (`pengecekan_perangkat_hardware`).

---

## 1. Ringkasan Keputusan

| Topik | Keputusan |
| --- | --- |
| Kode tipe baru | `PRTK00005`, nama `Pertemuan Biasa`, slug URL `pertemuan-biasa` |
| Penanda tanpa perangkat | Kolom baru `butuhPerangkat` (BOOLEAN) di `tipepraktikum-table`, default `true`; `PRTK00005` diisi `false` |
| Sumber pilihan pertemuan | Properti `pertemuan` pada `PRAKTIKUMS` di `src/features/praktikum/constants.js` |
| Validasi backend pertemuan | Tetap bilangan bulat 1–16; rentang per tipe hanya dijaga dropdown frontend |
| Status laporan tanpa perangkat | `Lengkap` tanpa memanggil `getDetailHistory` per baris |
| Stok perangkat | Tidak berubah saat laporan tanpa perangkat dibuat maupun disetujui |
| Cara menambah tipe | Migration backend + entri konstanta frontend; tidak ada endpoint daftar tipe dinamis |

Alasan memilih migration, bukan seeder: database yang sudah berjalan tidak selalu menjalankan ulang seeder. Migration bersifat versioned dan otomatis ikut `db:migrate` saat deploy.

Catatan: frontend tetap memegang slug, label, item form, dan pilihan pertemuan secara lokal. Backend tidak punya endpoint daftar tipe praktikum. Menambah tipe baru tetap butuh dua perubahan (backend + konstanta frontend). Itu konsisten dengan arsitektur sekarang dan menjaga rute `/lab/:labId/:slug` tetap statis.

---

## 2. Pemetaan Pertemuan

Rentang sengaja mempartisi 1–16 tanpa tumpang tindih:

| Tipe | Kode | Slug | Pertemuan | Perangkat |
| --- | --- | --- | --- | --- |
| Merakit Komputer | `PRTK00001` | `merakit-pc` | 3, 4, 5 | Ya |
| BIOS & Partisi | `PRTK00002` | `bios-partisi` | 6, 7, 8 | Ya |
| Jaringan Komputer | `PRTK00003` | `jarkom` | 9, 10, 11 | Ya |
| Troubleshooting | `PRTK00004` | `troubleshooting` | 12, 13, 14 | Ya |
| Pertemuan Biasa | `PRTK00005` | `pertemuan-biasa` | 1, 2, 15, 16 | Tidak |

Kenapa pemisahan ini penting: migration `20261212000000-add-kelasdosen-and-approval-audit-to-historykegiatan.js` membuat unique index `history_bap_unique` pada `(idUser, idKelasDosen, pertemuan)` untuk status `approved`. Index itu **tidak** menyertakan `idPraktikum`. Karena rentang pertemuan tiap tipe disjoint, laporan Pertemuan Biasa tidak akan memicu `409 BAP sudah pernah disetujui` terhadap laporan Merakit/BIOS/Jarkom/Troubleshooting pada kelas yang sama.

Data lama tidak dimigrasikan. Laporan yang sudah ada tetap menampilkan nilai `pertemuan` apa adanya; dropdown hanya membatasi pengiriman baru.

---

## 3. Kondisi Saat Ini (bukti)

| Lokasi | Kondisi |
| --- | --- |
| `src/features/praktikum/constants.js:28` | `PRAKTIKUMS` hanya berisi 4 tipe; semua dianggap butuh perangkat |
| `src/features/praktikum/constants.js:54` | `FORM_ITEMS_BY_CODE` hanya berisi item untuk 4 tipe |
| `src/pages/assistant/PraktikumForm.jsx:449-468` | Pertemuan masih `<input type="number" min=1 max=16>` |
| `src/pages/assistant/PraktikumForm.jsx:301-308` | Validasi pertemuan hanya rentang 1–16 |
| `src/pages/assistant/PraktikumForm.jsx:128-159` | `GET /datalab/getdatalab/:labCode` selalu dipanggil |
| `src/pages/assistant/PraktikumForm.jsx:330-337` | Submit menolak jika `dataAlat` kosong |
| `src/pages/assistant/PraktikumForm.jsx:637-640` | Section "Pemeriksaan Perangkat" selalu dirender |
| `src/features/praktikum/helpers.js:109-119` | `computeStatus([])` mengembalikan `Tidak Lengkap` |
| `src/features/praktikum/usePraktikumHistory.js:40-45` | Status tiap baris dihitung dari detail perangkat |
| `src/pages/admin/AdminLab609.jsx:596-599`, `AdminLab610.jsx:619-622` | Opsi kategori masih hardcoded 4 tipe |
| `src/pages/assistant/Dashboard.jsx` | Teks daftar praktikum masih hardcoded 4 tipe |
| `../backend-si-hardware/src/controllers/praktikumController.js:41-50` | `addPraktikumData` menolak `dataAlat` kosong |
| `../backend-si-hardware/src/models/tipePraktikumModel.js:9-23` | Belum ada penanda butuh/tidak butuh perangkat |
| `../backend-si-hardware/src/migrations/…` | Belum ada migration untuk tipe baru |

Catatan kecil: seeder demo backend menamai `PRTK00004` "Installasi Sistem Operasi", sedangkan frontend menampilkannya sebagai "Troubleshooting". Perbedaan ini sudah ada dan tidak diubah dalam rencana ini. Label frontend tetap menjadi sumber tampilan untuk form dan histori.

---

## 4. Perubahan Backend

### 4.1 Migration baru

File: `src/migrations/20261212000002-add-pertemuan-biasa-tipe-praktikum.js`

Isi:

```js
'use strict'

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('tipepraktikum-table', 'butuhPerangkat', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true
        })

        await queryInterface.sequelize.query(`
            INSERT INTO "tipepraktikum-table"
                ("idPraktikum", "namaPraktikum", "butuhPerangkat", "createdAt", "updatedAt")
            VALUES ('PRTK00005', 'Pertemuan Biasa', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT ("idPraktikum") DO UPDATE
            SET "namaPraktikum" = EXCLUDED."namaPraktikum",
                "butuhPerangkat" = false,
                "updatedAt" = CURRENT_TIMESTAMP
        `)
    },

    async down(queryInterface) {
        // PRTK00005 sengaja tidak dihapus: FK historyKegiatan onDelete CASCADE
        // akan menghapus laporan yang sudah memakai tipe ini.
        await queryInterface.removeColumn('tipepraktikum-table', 'butuhPerangkat')
    }
}
```

`ON CONFLICT` membuat migration aman bila `PRTK00005` sudah dibuat lewat `POST /praktikum/addTipePraktikum`.

Seeder `20251001082406-demo-role.js` **tidak** ditambah `PRTK00005`; kalau ditambah, fresh seed akan bentrok dengan baris dari migration. Seeder lama tetap hanya mengisi `PRTK00001`–`PRTK00004`.

### 4.2 Model

File: `src/models/tipePraktikumModel.js`

Tambahkan field setelah `namaPraktikum`:

```js
butuhPerangkat: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
},
```

Baris lama otomatis bernilai `true` lewat default kolom.

### 4.3 `addPraktikumData`

File: `src/controllers/praktikumController.js`

Perubahan:

1. Setelah `idPraktikum`/`idLab` divalidasi, ambil tipe praktikum:

```js
const tipePraktikum = await tipePraktikumModel.findByPk(idPraktikum, {
    attributes: ['idPraktikum', 'butuhPerangkat']
})
if (!tipePraktikum) {
    return res.status(404).json({ message: "Tipe praktikum tidak ditemukan." })
}
const butuhPerangkat = tipePraktikum.butuhPerangkat !== false
```

2. Blok parsing dan validasi `dataAlat` hanya dijalankan jika `butuhPerangkat`. Untuk tipe tanpa perangkat, `detailRows` tetap array kosong dan `dataAlat` dari request diabaikan.

3. `historyDetailModel.bulkCreate` hanya dipanggil jika `detailRows.length > 0`:

```js
const alatList = detailRows.length
    ? await historyDetailModel.bulkCreate(
        detailRows.map(row => ({ ...row, idHistory: historyKegiatan.idHistory })),
        { transaction: t }
    )
    : []
```

4. Respons tetap sama: `history` dan `historyDetail` (array kosong untuk Pertemuan Biasa).

Validasi `pertemuan` tetap `1..16`. Rentang per tipe tidak ditambahkan ke backend karena pilihan kurikulum hanya dipakai UI; menambahkannya butuh kolom/endpoint baru dan menduplikasi sumber kebenaran.

### 4.4 Approval dan stok

`changeStatusApproval` tidak perlu diubah. Untuk laporan tanpa perangkat, `historyDetailModel.findAll` mengembalikan array kosong, loop update stok tidak berjalan, dan BAP tetap dibuat. Unique index BAP tetap berlaku seperti biasa.

### 4.5 Dokumentasi API

File: `api-docs.md` (root backend).

Tambahkan:

- `butuhPerangkat` pada deskripsi `tipepraktikum-table`.
- Catatan pada **Add Praktikum**: `dataAlat` wajib untuk tipe dengan `butuhPerangkat = true`; boleh kosong/tidak dikirim untuk `butuhPerangkat = false`.
- Contoh respons sukses Pertemuan Biasa dengan `historyDetail: []`.

---

## 5. Perubahan Frontend

### 5.1 `src/features/praktikum/constants.js`

Ganti isi `PRAKTIKUMS` menjadi:

```js
export const PRAKTIKUMS = {
  "merakit-pc": {
    code: "PRTK00001",
    name: "Merakit Komputer",
    requiresDevices: true,
    pertemuan: [3, 4, 5],
  },
  "bios-partisi": {
    code: "PRTK00002",
    name: "BIOS & Partisi",
    requiresDevices: true,
    pertemuan: [6, 7, 8],
  },
  jarkom: {
    code: "PRTK00003",
    name: "Jaringan Komputer",
    requiresDevices: true,
    pertemuan: [9, 10, 11],
  },
  troubleshooting: {
    code: "PRTK00004",
    name: "Troubleshooting",
    requiresDevices: true,
    pertemuan: [12, 13, 14],
  },
  "pertemuan-biasa": {
    code: "PRTK00005",
    name: "Pertemuan Biasa",
    requiresDevices: false,
    pertemuan: [1, 2, 15, 16],
  },
};
```

`PRAKTIKUM_CODE_TO_SLUG` dan converter yang ada otomatis ikut karena dibangun dari `Object.entries(PRAKTIKUMS)`.

Tambahkan entri eksplisit pada `FORM_ITEMS_BY_CODE`:

```js
PRTK00005: [], // Pertemuan biasa tidak memeriksa perangkat.
```

Dengan begitu `defaultItems` di form bernilai `[]` dan tidak ada request data lab yang tidak perlu.

### 5.2 `src/features/praktikum/helpers.js`

Tambahkan dua helper:

```js
export function pertemuanOptionsFromCode(code) {
  const slug = praktikumSlugFromCode(code);
  return PRAKTIKUMS[slug]?.pertemuan ?? [];
}

export function praktikumNeedsDevices(code) {
  const slug = praktikumSlugFromCode(code);
  return PRAKTIKUMS[slug]?.requiresDevices !== false;
}
```

Import `PRAKTIKUMS` dan `praktikumSlugFromCode` dari `./constants`.

Perbarui pesan `humanizeError` untuk `pertemuan`:

```js
if (msg.includes("pertemuan"))
  return "Pilih pertemuan yang tersedia untuk tipe praktikum ini.";
```

Jangan mengubah `computeStatus`. Array detail kosong tetap `Tidak Lengkap` secara umum; status khusus tipe tanpa perangkat ditangani di hook riwayat.

### 5.3 `src/pages/assistant/PraktikumForm.jsx`

Tambahkan di dalam `PraktikumFormView`:

```js
const pertemuanOptions = useMemo(
  () => pertemuanOptionsFromCode(kodePraktikum),
  [kodePraktikum],
);
const butuhPerangkat = praktikumNeedsDevices(kodePraktikum);
```

#### Request data lab

`fetchDatalab` tidak dijalankan untuk tipe tanpa perangkat:

```js
const fetchDatalab = useCallback(async () => {
  if (!labCode || !butuhPerangkat) return;
  // ...
}, [labCode, butuhPerangkat]);
```

Tidak perlu mengubah state `rows`; nilainya sudah `[]` karena `defaultItems` kosong.

#### Dropdown pertemuan

Ganti blok `<input id="pertemuan" type="number" … />` dengan:

```jsx
<select
  id="pertemuan"
  required
  value={header.pertemuan}
  onChange={(e) =>
    setHeader((h) => ({ ...h, pertemuan: e.target.value }))
  }
  className="w-full h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
>
  <option value="">Pilih Pertemuan</option>
  {pertemuanOptions.map((n) => (
    <option key={n} value={n}>
      Pertemuan {n}
    </option>
  ))}
</select>
```

#### Validasi submit

Ganti pengecekan `1..16` dengan:

```js
const pertemuanNum = Number(header.pertemuan);
if (!pertemuanOptions.includes(pertemuanNum))
  return openError("pertemuan");
```

Pengecekan perangkat dibungkus:

```js
let dataAlat = [];
if (butuhPerangkat) {
  // adaCatatanKurang, penyusunan dataAlat, dan penolakan dataAlat kosong
}
```

Untuk tipe tanpa perangkat, `fd.append("dataAlat", "[]")` boleh tetap dikirim; backend mengabaikannya. Foto, tindak lanjut, dosen, kelas, dan waktu tetap wajib seperti tipe lain.

#### Tampilan

- Subtitle form menjadi kondisional:
  - Dengan perangkat: teks sekarang.
  - Tanpa perangkat: "Laporan pelaksanaan pertemuan biasa tanpa pemeriksaan perangkat."
- Seluruh blok section 2 (`Pemeriksaan Perangkat`) dibungkus `{butuhPerangkat && ( … )}`.
- Badge ringkas di sticky submit:
  - Tanpa perangkat: "Tanpa pemeriksaan perangkat" (hindari teks "0/0 Item Terisi" atau "Semua Lengkap" yang menyesatkan).
  - Dengan perangkat: logika sekarang.
- Placeholder tindak lanjut boleh tetap; tidak perlu variasi.

### 5.4 `src/features/praktikum/usePraktikumHistory.js`

Hindari N+1 request dan status salah untuk tipe tanpa perangkat:

```js
const butuhPerangkat = praktikumNeedsDevices(kodePraktikum);
const statusList = butuhPerangkat
  ? await Promise.all(
      data.map((h) => {
        const hid = getHistoryId(h);
        if (!hid || controller.signal.aborted) return STATUS_INCOMPLETE;
        return fetchHistoryStatus(hid);
      }),
    )
  : data.map(() => STATUS_COMPLETE);
```

Import `STATUS_COMPLETE` dari `./constants` dan `praktikumNeedsDevices` dari `./helpers`. Tambahkan `butuhPerangkat` ke dependency `useEffect` (nilainya turunan `kodePraktikum`, tetapi eksplisit lebih aman).

### 5.5 Halaman lain

| File | Perubahan |
| --- | --- |
| `src/pages/assistant/PraktikumHistory.jsx` | Tidak ada perubahan logika. Guard `PRAKTIKUMS[slug]` otomatis menerima tipe baru. Opsional: label tombol tambah menjadi `+ Lakukan pelaporan ${praktikumName}` agar tidak berbunyi "praktikum Pertemuan Biasa". |
| `src/pages/assistant/HistoryDetail.jsx` | Saat `rows.length === 0`, ganti catatan menjadi "Tidak ada detail perangkat. Laporan Pertemuan Biasa memang tidak memeriksa perangkat." |
| `src/pages/assistant/LabDetail.jsx` | Card baru otomatis muncul dari `Object.entries(PRAKTIKUMS)`. Ubah judul/deskripsi kondisional: tipe berperangkat memakai `Praktikum ${v.name}` dan `lab.name`; Pertemuan Biasa memakai `v.name` dan "Tanpa pemeriksaan perangkat". |
| `src/pages/assistant/Dashboard.jsx` | Ganti teks hardcoded 4 tipe dengan `Object.values(PRAKTIKUMS).map((v) => v.name).join(", ")`. |
| `src/pages/admin/AdminLab609.jsx` | Ganti 4 `<option>` hardcoded dengan `Object.entries(PRAKTIKUMS).map(([slug, v]) => <option key={slug} value={slug}>{v.name}</option>)`. |
| `src/pages/admin/AdminLab610.jsx` | Sama seperti 609. |
| `src/components/ui/CategorySelect.jsx` | Tidak perlu diubah; sudah iterasi `PRAKTIKUMS`. |
| `src/App.jsx` | Tidak perlu route baru; `/lab/:labId/pertemuan-biasa` dan `/laporan/:labId/pertemuan-biasa` ditangani rute yang ada. |
| `src/features/praktikum/api.js` | Tidak berubah. |

`ExportCsvPanel` tidak berubah. Kolom `status` akan berisi `Lengkap` dari hook yang baru.

---

## 6. Perilaku Setelah Perubahan

### Alur Pertemuan Biasa

```mermaid
flowchart LR
  A[Pilih lab] --> B[Kartu Pertemuan Biasa]
  B --> C[Form: header + dropdown 1/2/15/16]
  C --> D[Tanpa section perangkat]
  D --> E[Foto + tindak lanjut]
  E --> F[POST addPraktikum PRTK00005]
  F --> G[historyKegiatan pending, detail kosong]
  G --> H[Admin approve]
  H --> I[Stok tidak berubah, BAP pertemuan 1/2/15/16]
```

### Status

| Kondisi | Status tampilan |
| --- | --- |
| Tipe dengan perangkat, detail lengkap | `Lengkap` |
| Tipe dengan perangkat, ada rusak/kurang | `Tidak Lengkap` |
| Tipe tanpa perangkat | `Lengkap` (langsung dari kode tipe, tanpa fetch detail) |

### Stok dan BAP

- Create laporan tanpa perangkat: tidak ada `historyDetail`, tidak ada perubahan `dataLabModel`.
- Approve: loop detail kosong, stok tetap.
- Reject: tidak menyentuh stok, sama seperti sekarang.
- BAP: laporan approved muncul di rekap dengan `pertemuan` 1, 2, 15, atau 16 dan nama `Pertemuan Biasa`.
- Admin approval list: nama tipe berasal dari join backend, jadi langsung tampil tanpa perubahan frontend.

---

## 7. Edge Case dan Invariant

1. **`dataAlat` kosong** hanya diterima backend jika `tipePraktikum.butuhPerangkat === false`. Tipe lain tetap `400`.
2. **Tipe tidak dikenal** di URL submit: backend membalas `404`, bukan error FK `500`.
3. **Dropdown kosong** (`pertemuanOptions = []`) hanya terjadi untuk kode tak dikenal; route form sudah menolak kode tak dikenal lebih dulu.
4. **Unique BAP** aman karena rentang pertemuan disjoint; jangan mengubah pemetaan tanpa memeriksa index `history_bap_unique`.
5. **Laporan lama** dengan pertemuan di luar rentang baru tetap valid dan tidak diubah.
6. **Approval laporan lama** tetap berjalan; kolom `butuhPerangkat` default `true`.
7. **Rollback backend** tidak menghapus `PRTK00005` agar histori tidak ikut terhapus lewat FK cascade. Setelah rollback kolom, tipe itu kembali dianggap butuh perangkat; rollback frontend dulu atau jangan rollback backend selama laporan tanpa perangkat masih dipakai.
8. **Migrasi data**: migration tidak mengubah `pertemuan` laporan yang sudah ada.
9. **Dua sumber flag**: backend `butuhPerangkat` dan frontend `requiresDevices` harus diubah bersamaan. Kode `PRTK00005` dianggap kontrak tetap.

---

## 8. Urutan Eksekusi dan Deploy

1. Backend: migration + model + controller + `api-docs.md`.
2. Jalankan migration di lokal, lalu cek baris `PRTK00005`.
3. Frontend: constants + helpers + form + hook + halaman lain.
4. Verifikasi frontend.
5. Deploy backend lebih dulu, lalu frontend. Frontend yang lebih dulu akan mengirim `dataAlat=[]` dan kena `400` dari backend lama.

Perintah backend (dari root backend):

```bash
node --check src/controllers/praktikumController.js
node --check src/models/tipePraktikumModel.js
node --check src/migrations/20261212000002-add-pertemuan-biasa-tipe-praktikum.js
cd src && npx sequelize-cli db:migrate
```

`npm run dbtest` mereset seluruh database. Jangan dijalankan pada database berisi data nyata.

---

## 9. Verifikasi

### Otomatis

```bash
# frontend
npm run lint
npm run build
```

Target: `lint` tanpa error baru (warning lama boleh tetap), `build` sukses. Tidak ada test runner di repo ini.

### Manual backend

1. `db:migrate` sukses; `SELECT * FROM "tipepraktikum-table" WHERE "idPraktikum" = 'PRTK00005'` menghasilkan `butuhPerangkat = false`.
2. `POST /praktikum/addPraktikum/LAB00001/PRTK00005` dengan foto + header lengkap, tanpa `dataAlat` → `200`, `historyDetail: []`.
3. `POST` yang sama untuk `PRTK00001` tanpa `dataAlat` → tetap `400`.
4. Approve laporan `PRTK00005` → `200`; `jumlahRusak` di `datalab-table` tidak berubah.
5. `GET /praktikum/getApprovalList` menampilkan nama `Pertemuan Biasa`.

### Manual frontend (`npm run dev`)

| Cek | Ekspektasi |
| --- | --- |
| `/lab/609` dan `/lab/610` | Muncul 5 kartu, termasuk Pertemuan Biasa |
| Dropdown pertemuan tiap tipe | Merakit 3–5; BIOS 6–8; Jarkom 9–11; Troubleshooting 12–14; Pertemuan Biasa 1,2,15,16 |
| Form Pertemuan Biasa | Tidak ada section perangkat; Network tidak memanggil `/datalab/getdatalab/...` |
| Submit Pertemuan Biasa | Sukses, redirect ke histori, status `Lengkap` |
| Histori Pertemuan Biasa | Baris muncul dengan pertemuan yang dipilih; status dan approval badge benar |
| Detail histori Pertemuan Biasa | Tabel kosong dengan catatan yang menjelaskan tidak ada perangkat |
| Approve Pertemuan Biasa | Stok lab tidak berubah; BAP menampilkan pertemuan 1/2/15/16 |
| Form tipe lama | Section perangkat tetap ada; submit dan perubahan stok saat approve tetap seperti sebelumnya |
| Select kategori admin 609/610 | Berisi 5 tipe |
| Mobile 390×844 | Dropdown 44px, tidak ada overflow horizontal, section perangkat hilang tanpa menyisakan ruang kosong |

---

## 10. Non-Goals

- Tidak membuat endpoint `GET /praktikum/getTipePraktikum` atau UI admin untuk menambah tipe secara dinamis.
- Tidak mengubah `POST /praktikum/addTipePraktikum`; tipe yang dibuat lewat endpoint itu tetap `butuhPerangkat = true`.
- Tidak mengubah validasi backend `pertemuan` 1–16 menjadi per tipe.
- Tidak memperbaiki perbedaan label `PRTK00004` antara seeder backend dan konstanta frontend.
- Tidak mengubah stok, approval, BAP, atau format CSV di luar perilaku yang dijelaskan di atas.
