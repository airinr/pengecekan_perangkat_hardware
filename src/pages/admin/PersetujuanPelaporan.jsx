import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TablePage from "@/components/ui/TablePage";
import ApprovalBadge from "@/components/ui/ApprovalBadge";
import {
  APPROVAL_APPROVED,
  APPROVAL_OPTIONS,
  APPROVAL_PENDING,
  APPROVAL_REJECTED,
  historiPath,
  labNameFromCode,
  praktikumNameFromCode,
} from "@/features/praktikum/constants";
import { changeStatusApproval } from "@/features/praktikum/api";
import { useApprovalList } from "@/features/praktikum/useApprovalList";
import {
  getApprovalStatus,
  getClassName,
  getDosenName,
  getHistoryId,
  getPertemuan,
  getRejectionReason,
  getUserName,
} from "@/features/praktikum/helpers";
import {
  showConfirmDialog,
  showErrorAlert,
  showRejectionReasonDialog,
  showSuccessAlert,
} from "@/lib/swal";

function TabBar({ value, onChange }) {
  return (
    <div
      className="inline-flex rounded-xl border border-hairline/10 bg-slate-900/60 p-1"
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
              : "bg-transparent text-slate-300 hover:bg-slate-800"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function PersetujuanPelaporan() {
  const [status, setStatus] = useState(APPROVAL_PENDING);
  const [busyId, setBusyId] = useState("");
  const { rows, loading, err, reload } = useApprovalList(status);
  const navigate = useNavigate();

  const submitDecision = async (row, next, rejectionReason = "") => {
    const isApprove = next === APPROVAL_APPROVED;
    setBusyId(row.idHistory);
    try {
      await changeStatusApproval(row.idHistory, next, rejectionReason);
      await showSuccessAlert(
        "Status diperbarui",
        `Laporan ditandai ${isApprove ? "disetujui" : "ditolak"}.`,
      );
      reload();
    } catch (e) {
      await showErrorAlert("Gagal mengubah status", e?.message || "Coba lagi.");
      // 409 berarti laporan sudah diproses; muat ulang agar status terbaru tampil.
      reload();
    } finally {
      setBusyId("");
    }
  };

  const decide = async (row, next) => {
    const isApprove = next === APPROVAL_APPROVED;
    const context = `Laporan ${row.praktikum}, pertemuan ${row.pertemuan}, oleh ${row.asisten}`;

    if (!isApprove) {
      // Backend mewajibkan rejectionReason saat menolak; alasan tampil ke pembuat laporan.
      const reason = await showRejectionReasonDialog({
        title: "Tolak laporan?",
        text: `${context} akan ditandai ditolak. Status tidak bisa diubah lagi.`,
      });
      if (!reason) return;
      await submitDecision(row, next, reason);
      return;
    }

    const ok = await showConfirmDialog({
      title: "Setujui laporan?",
      text: `${context} akan ditandai disetujui. Status tidak bisa diubah lagi.`,
      confirmButtonText: "Ya, Setujui",
      icon: "question",
    });
    if (!ok) return;
    await submitDecision(row, next);
  };

  const columns = [
    { key: "no", header: "#" },
    { key: "tgl", header: "Hari/Tanggal" },
    { key: "pertemuan", header: "Pertemuan", align: "center" },
    { key: "praktikum", header: "Praktikum" },
    { key: "lab", header: "Lab" },
    { key: "kelas", header: "Kelas" },
    { key: "dosen", header: "Dosen" },
    { key: "asisten", header: "Asisten" },
    { key: "waktu", header: "Waktu" },
    {
      key: "status",
      header: "Status",
      render: (v, row) => (
        <div className="flex flex-col items-start gap-1">
          <ApprovalBadge value={v} />
          {row.alasan && (
            <span
              className="max-w-[18rem] whitespace-pre-line text-xs text-rose-300"
              title={row.alasan}
            >
              {row.alasan}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (_v, row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => row.idHistory && navigate(historiPath(row.idHistory))}
            disabled={!row.idHistory}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium bg-slate-800 text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition active:scale-95"
          >
            Detail
          </button>

          {row.status === APPROVAL_PENDING &&
            (busyId === row.idHistory ? (
              <span className="px-2 py-1.5 text-xs text-slate-400">
                Memproses…
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => decide(row, APPROVAL_APPROVED)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition active:scale-95"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  onClick={() => decide(row, APPROVAL_REJECTED)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium bg-rose-600 text-white hover:bg-rose-500 transition active:scale-95"
                >
                  Tolak
                </button>
              </>
            ))}
        </div>
      ),
    },
  ];

  const tableRows = rows.map((h, i) => ({
    no: i + 1,
    idHistory: getHistoryId(h),
    tgl: h?.tanggal ?? "",
    pertemuan: getPertemuan(h),
    praktikum:
      h?.tipePraktikumModel?.namaPraktikum ||
      praktikumNameFromCode(h?.idPraktikum),
    lab: labNameFromCode(h?.idLab),
    kelas: getClassName(h),
    dosen: getDosenName(h),
    asisten: getUserName(h) || "-",
    waktu: h?.waktu ?? "",
    status: getApprovalStatus(h),
    alasan: getRejectionReason(h),
  }));

  const note = loading
    ? "Memuat daftar laporan…"
    : err
      ? `Error: ${err}`
      : status === APPROVAL_PENDING
        ? "Laporan menunggu keputusan admin."
        : status === APPROVAL_APPROVED
          ? "Laporan yang sudah disetujui."
          : "Laporan yang ditolak.";

  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-3 pb-6">
      <div>
        <TablePage
          containerClassName="py-0"
          title="Persetujuan Laporan"
          note={note}
          toolbar={<TabBar value={status} onChange={setStatus} />}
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
