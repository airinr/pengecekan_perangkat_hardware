import { useEffect, useMemo, useState } from "react";
import TablePage from "@/components/ui/TablePage";
import PeriodePicker from "@/features/absensi/PeriodePicker";
import { fetchAbsensiSemua } from "@/features/absensi/api";
import {
  ABSEN_HADIR,
  MONTH_OPTIONS,
  formatTanggal,
  formatWaktu,
  getWibPeriod,
  statusBadgeClass,
} from "@/features/absensi/constants";

export default function AbsensiAsisten() {
  const [periode, setPeriode] = useState(() => getWibPeriod());
  const [rowsRaw, setRowsRaw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErr("");
    fetchAbsensiSemua(periode.bulan, periode.tahun, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRowsRaw(data);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setRowsRaw([]);
        setErr(error?.message || "Gagal memuat absensi.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [periode]);

  const ringkasan = useMemo(() => {
    const hadir = rowsRaw.filter((row) => row.status === ABSEN_HADIR).length;
    return {
      hadir,
      tidakHadir: rowsRaw.length - hadir,
      total: rowsRaw.length,
    };
  }, [rowsRaw]);

  const bulanLabel =
    MONTH_OPTIONS.find((month) => month.value === periode.bulan)?.label ??
    periode.bulan;

  const rows = useMemo(
    () =>
      rowsRaw.map((row, index) => ({
        id: row.idAbsen ?? index,
        no: index + 1,
        tanggal: formatTanggal(row.tanggalAbsen),
        tanggalAbsen: row.tanggalAbsen,
        nama: row.nama || "-",
        nim: row.nim || "-",
        status: row.status,
        deskripsi: row.deskripsi || "-",
        jam: formatWaktu(row.waktuAbsen),
      })),
    [rowsRaw],
  );

  const columns = [
    { key: "no", header: "#" },
    { key: "tanggal", header: "Tanggal" },
    { key: "nama", header: "Nama" },
    { key: "nim", header: "NIM" },
    {
      key: "status",
      header: "Status",
      render: (value) => (
        <span
          className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusBadgeClass(value)}`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "deskripsi",
      header: "Keterangan",
      render: (value) => (
        <div className="max-w-[26rem] whitespace-pre-line break-words">
          {value}
        </div>
      ),
    },
    { key: "jam", header: "Jam Absen" },
  ];

  const note = loading
    ? "Memuat data absensi…"
    : err
      ? `Error: ${err}`
      : `${bulanLabel} ${periode.tahun} · ${ringkasan.hadir} hadir · ${ringkasan.tidakHadir} tidak hadir · ${ringkasan.total} catatan`;

  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-16 sm:pt-6 pb-6">
      <div className="lg:ml-56 lg:pl-5">
        <TablePage
          containerClassName="py-0"
          title="Absensi Assistant"
          note={note}
          toolbar={
            <PeriodePicker
              bulan={periode.bulan}
              tahun={periode.tahun}
              onChange={setPeriode}
            />
          }
          columns={columns}
          rows={rows}
          enableSearch
          searchPlaceholder="Cari nama, NIM, atau keterangan…"
          searchKeys={["nama", "nim", "status", "deskripsi", "tanggal", "jam"]}
          dateKey="tanggalAbsen"
          emptyMessage={`Belum ada absensi pada ${bulanLabel} ${periode.tahun}`}
          emptySubtext="Catatan akan muncul di sini setelah assistant mengisi absen pada periode tersebut."
        />
      </div>
    </div>
  );
}
