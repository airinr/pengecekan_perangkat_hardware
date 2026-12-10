import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAbsensiSaya, submitAbsen } from "@/features/absensi/api";
import {
  ABSEN_HADIR,
  ABSEN_STATUS_OPTIONS,
  ABSEN_TIDAK_HADIR,
  formatTanggal,
  formatWaktu,
  getWibDateString,
  getWibPeriod,
  statusBadgeClass,
} from "@/features/absensi/constants";
import { showErrorAlert, showSuccessAlert } from "@/lib/swal";

const MAX_DESKRIPSI = 255;

export default function Absen() {
  const today = getWibDateString();
  const [status, setStatus] = useState(ABSEN_HADIR);
  const [deskripsi, setDeskripsi] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [todayRecord, setTodayRecord] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const loadTodayRecord = useCallback(
    async (signal) => {
      const { bulan, tahun } = getWibPeriod();
      const list = await fetchAbsensiSaya(bulan, tahun, signal);
      return list.find((item) => item.tanggalAbsen === today) ?? null;
    },
    [today],
  );

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const record = await loadTodayRecord(controller.signal);
        if (!controller.signal.aborted) setTodayRecord(record);
      } catch {
        // Kalau rekap gagal dimuat, form tetap bisa dipakai.
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    })();
    return () => controller.abort();
  }, [loadTodayRecord]);

  const deskripsiBersih = deskripsi.trim();
  const isHadir = status === ABSEN_HADIR;
  const canSubmit =
    !submitting && deskripsiBersih.length > 0 && deskripsiBersih.length <= MAX_DESKRIPSI;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setErrorMsg("");
    try {
      const payload = await submitAbsen({
        status,
        deskripsi: deskripsiBersih,
      });
      const saved = payload?.data ?? {
        status,
        deskripsi: deskripsiBersih,
        tanggalAbsen: today,
        waktuAbsen: new Date().toISOString(),
      };
      setTodayRecord(saved);
      setDeskripsi("");
      await showSuccessAlert(
        "Absen tercatat",
        `Status ${saved.status} pada ${formatTanggal(saved.tanggalAbsen || today)} pukul ${formatWaktu(saved.waktuAbsen)}.`,
      );
    } catch (err) {
      const message = err?.message || "Gagal menyimpan absen.";
      if (message.toLowerCase().includes("sudah")) {
        const record = await loadTodayRecord().catch(() => null);
        if (record) {
          setTodayRecord(record);
          return;
        }
      }
      setErrorMsg(message);
      await showErrorAlert("Absen gagal", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-16 sm:pt-6 pb-10">
      <div className="lg:ml-56 lg:pl-5 max-w-3xl">
        <div className="mb-5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Absen Harian
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            {formatTanggal(today, { withWeekday: true })} · Satu absen per hari
          </p>
        </div>

        {checking ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 text-sm text-slate-300">
            Memeriksa absen hari ini…
          </div>
        ) : todayRecord ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  Absen hari ini sudah tercatat
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-400">
                  Absen dikirim pukul {formatWaktu(todayRecord.waktuAbsen)}.
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadgeClass(todayRecord.status)}`}
              >
                {todayRecord.status}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/60 p-4">
              <div className="text-xs uppercase tracking-wide text-slate-400">
                {todayRecord.status === ABSEN_HADIR
                  ? "Kegiatan"
                  : "Alasan tidak hadir"}
              </div>
              <p className="mt-1.5 text-sm text-slate-200 whitespace-pre-line break-words">
                {todayRecord.deskripsi || "-"}
              </p>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Riwayat absensi bulanan dapat dilihat di halaman{" "}
              <Link
                to="/profile"
                className="font-semibold text-blue-400 hover:text-blue-300 underline underline-offset-2"
              >
                Profile
              </Link>
              .
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur p-6 shadow-xl"
          >
            <fieldset>
              <legend className="text-sm font-semibold text-slate-200">
                Status kehadiran
              </legend>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ABSEN_STATUS_OPTIONS.map((option) => {
                  const selected = status === option.value;
                  const isOptionHadir = option.value === ABSEN_HADIR;
                  return (
                    <label
                      key={option.value}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition active:scale-[0.99] ${
                        selected
                          ? isOptionHadir
                            ? "border-emerald-500/60 bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/40"
                            : "border-rose-500/60 bg-rose-500/10 ring-1 ring-inset ring-rose-500/40"
                          : "border-white/10 bg-slate-950/50 hover:bg-slate-800/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="status"
                        value={option.value}
                        checked={selected}
                        onChange={() => setStatus(option.value)}
                        className="sr-only"
                      />
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-full ${
                          isOptionHadir
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {isOptionHadir ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden
                          >
                            <path d="M6 6l12 12M18 6 6 18" />
                          </svg>
                        )}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-white">
                          {option.label}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {isOptionHadir
                            ? "Masuk dan menjalankan tugas"
                            : "Berhalangan hadir"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-5">
              <label
                htmlFor="deskripsi-absen"
                className="text-sm font-semibold text-slate-200"
              >
                {isHadir ? "Kegiatan yang dilakukan" : "Alasan tidak hadir"}
              </label>
              <textarea
                id="deskripsi-absen"
                rows={4}
                maxLength={MAX_DESKRIPSI}
                required
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder={
                  isHadir
                    ? "Contoh: Merapikan lab R.609 dan mengecek alat praktikum"
                    : "Contoh: Sakit, ada surat keterangan dokter"
                }
                className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {isHadir
                    ? "Tuliskan kegiatan yang kamu lakukan."
                    : "Tuliskan alasan kamu tidak hadir."}
                </span>
                <span
                  className={
                    deskripsi.length >= MAX_DESKRIPSI
                      ? "text-rose-400 font-medium"
                      : ""
                  }
                >
                  {deskripsi.length}/{MAX_DESKRIPSI}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-5 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-blue-500 hover:to-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {submitting ? "Menyimpan…" : "Kirim Absen"}
            </button>

            <p className="mt-3 text-[11px] text-slate-500">
              Status {ABSEN_TIDAK_HADIR} tetap tercatat sebagai absen hari ini
              dan tidak dapat diubah pada hari yang sama.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
