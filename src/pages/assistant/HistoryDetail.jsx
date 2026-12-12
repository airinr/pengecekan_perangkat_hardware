import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import TablePage from "@/components/ui/TablePage";
import { fetchDetailHistory } from "@/features/praktikum/api";
import { getRejectionReason } from "@/features/praktikum/helpers";

const columns = [
  { key: "no", header: "#" },
  { key: "idDataLab", header: "ID Data Lab" },
  { key: "namaBarang", header: "Nama Barang" },
  { key: "jumlahAwal", header: "Jumlah Awal" },
  { key: "jumlahAkhir", header: "Jumlah Akhir" },
  { key: "jumlahRusak", header: "Jumlah Rusak" },
  { key: "catatan", header: "Catatan" },
];

const getIdDataLab = (it) =>
  it?.idDataLab ?? it?.dataLabModel?.idDataLab ?? it?.dataLabModel?.kode ?? "";

const getNamaBarang = (it) =>
  it?.namaBarang ??
  it?.barang?.nama ??
  it?.barangModel?.namaBarang ??
  it?.dataLabModel?.namaBarang ??
  it?.dataLabModel?.barangModel?.namaBarang ??
  "";

export default function HistoryDetail() {
  const { idHistory } = useParams();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr("");
      setHistory(null);
      try {
        const { details, history: header } = await fetchDetailHistory(
          idHistory || "",
        );
        if (alive) {
          setHistory(header);
          setRows(
            details.map((it, i) => ({
              no: i + 1,
              idDataLab: getIdDataLab(it),
              namaBarang: getNamaBarang(it),
              jumlahAwal: it?.jumlahAwal ?? "",
              jumlahAkhir: it?.jumlahAkhir ?? "",
              jumlahRusak: it?.jumlahRusak ?? "",
              catatan: it?.catatan ?? "—",
            })),
          );
        }
      } catch (e) {
        if (alive) setErr(e?.message || "Gagal memuat detail history");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [idHistory]);

  const rejectionReason = getRejectionReason(history);

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-3 pb-8">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-ink bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-hairline/10 mb-2 active:scale-95 transition"
        >
          ← Kembali
        </button>
      </div>
      {rejectionReason && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 sm:px-4 sm:py-3"
        >
          <p className="text-xs font-semibold text-rose-300 sm:text-sm">
            Laporan ditolak admin
          </p>
          <p className="mt-1 whitespace-pre-line text-xs text-ink sm:text-sm">
            {rejectionReason}
          </p>
        </div>
      )}
      <TablePage
        title="Detail History"
        containerClassName="py-0"
        enableSearch={false}
        columns={columns}
        rows={rows}
        note={
          loading
            ? "Memuat detail histori…"
            : err
              ? `Error: ${err}`
              : rows.length === 0
                ? "Tidak ada detail perangkat. Laporan Pertemuan Biasa memang tidak memeriksa perangkat."
                : "*Berikut detail histori"
        }
      />
    </div>
  );
}
