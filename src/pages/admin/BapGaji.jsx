import { useEffect, useMemo, useState } from "react";
import { Table } from "@/components/ui/DataTable";
import {
  EMPTY_REKAP,
  fetchBapDetail,
  fetchBapPeriode,
  fetchBapRekap,
} from "@/features/bap/api";
import {
  PERTEMUAN_OPTIONS,
  formatApprovedAt,
  formatTanggalBap,
  periodeKey,
  periodeLabel,
} from "@/features/bap/constants";

const selectClass =
  "h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed";

function PertemuanChips({ values }) {
  if (!values?.length) return <span className="text-slate-500">-</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {values.map((value) => (
        <span
          key={value}
          className="inline-flex min-w-6 items-center justify-center rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-200 ring-1 ring-inset ring-slate-700"
        >
          {value}
        </span>
      ))}
    </div>
  );
}

export default function BapGaji({ self = false }) {
  const [periodes, setPeriodes] = useState([]);
  const [periodeKeyState, setPeriodeKeyState] = useState("");
  const [pertemuan, setPertemuan] = useState("");
  const [loadingPeriode, setLoadingPeriode] = useState(true);
  const [periodeErr, setPeriodeErr] = useState("");

  const [rekap, setRekap] = useState(EMPTY_REKAP);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [detail, setDetail] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErr, setDetailErr] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoadingPeriode(true);
    setPeriodeErr("");
    fetchBapPeriode(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPeriodes(data);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setPeriodes([]);
        setPeriodeErr(e?.message || "Gagal memuat periode.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPeriode(false);
      });
    return () => controller.abort();
  }, []);

  const selectedPeriode = useMemo(
    () => periodes.find((p) => periodeKey(p) === periodeKeyState) ?? null,
    [periodes, periodeKeyState],
  );

  useEffect(() => {
    if (periodes.length === 0) return;
    if (!periodes.some((p) => periodeKey(p) === periodeKeyState)) {
      setPeriodeKeyState(periodeKey(periodes[0]));
    }
  }, [periodes, periodeKeyState]);

  useEffect(() => {
    setSelectedUser(null);
  }, [periodeKeyState, pertemuan]);

  useEffect(() => {
    if (!selectedPeriode) {
      setRekap(EMPTY_REKAP);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setErr("");
    fetchBapRekap(
      {
        tahunAjar: selectedPeriode.tahunAjar,
        semester: selectedPeriode.semester,
        pertemuan,
      },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setRekap(data);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setRekap(EMPTY_REKAP);
        setErr(e?.message || "Gagal memuat rekap BAP.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selectedPeriode, pertemuan]);

  useEffect(() => {
    if (!self) return;
    setSelectedUser(rekap.data[0] ?? null);
  }, [self, rekap.data]);

  useEffect(() => {
    if (!selectedUser || !selectedPeriode) return;
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailErr("");
    setDetail([]);
    fetchBapDetail(
      {
        idUser: selectedUser.idUser,
        tahunAjar: selectedPeriode.tahunAjar,
        semester: selectedPeriode.semester,
        pertemuan,
      },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setDetail(data);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setDetail([]);
        setDetailErr(e?.message || "Gagal memuat bukti BAP.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [selectedUser, selectedPeriode, pertemuan]);

  const columns = [
    ...(self
      ? []
      : [
          {
            key: "nama",
            header: "Asisten",
            render: (_v, row) => (
              <div>
                <div className="font-medium text-ink">{row.nama || "-"}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {row.nim || "-"}
                </div>
              </div>
            ),
          },
        ]),
    {
      key: "kelas",
      header: "Kelas & Dosen",
      render: (_v, row) => (
        <ul className="space-y-1">
          {row.kelas.map((k) => (
            <li key={k.idKelasDosen}>
              <span className="font-medium text-ink">{k.namaKelas}</span>
              <span className="text-slate-400"> · {k.namaDosen}</span>
              <span className="ml-1.5 text-[11px] text-slate-500">
                {k.jumlahBap} BAP
              </span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "pertemuan",
      header: "Pertemuan",
      render: (value) => <PertemuanChips values={value} />,
    },
    {
      key: "jumlahBap",
      header: "Jumlah BAP",
      align: "center",
      render: (value) => (
        <span className="text-sm font-semibold text-ink">{value}</span>
      ),
    },
    ...(self
      ? []
      : [
          {
            key: "aksi",
            header: "Aksi",
            render: (_v, row) => {
              const active = selectedUser?.idUser === row.idUser;
              return (
                <button
                  type="button"
                  aria-expanded={active}
                  aria-controls="bap-detail"
                  onClick={() =>
                    setSelectedUser((current) =>
                      current?.idUser === row.idUser ? null : row,
                    )
                  }
                  className={`rounded-lg px-2.5 py-2 text-xs font-medium ring-1 transition active:scale-95 ${
                    active
                      ? "bg-blue-600 text-white ring-blue-500"
                      : "bg-slate-800 text-slate-100 ring-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {active ? "Tutup bukti" : "Lihat bukti"}
                </button>
              );
            },
          },
        ]),
  ];

  const detailColumns = [
    {
      key: "tanggal",
      header: "Tanggal",
      render: (value) => formatTanggalBap(value),
    },
    { key: "pertemuan", header: "Pertemuan", align: "center" },
    { key: "namaKelas", header: "Kelas" },
    {
      key: "dosen",
      header: "Dosen",
      render: (_v, row) => row.namaDosen || "-",
    },
    {
      key: "praktikum",
      header: "Praktikum",
      render: (_v, row) => row.namaPraktikum || row.idPraktikum,
    },
    {
      key: "lab",
      header: "Lab",
      render: (_v, row) => row.ruanganLab || row.idLab,
    },
    {
      key: "approvedAt",
      header: "Disetujui",
      render: (value, row) => (
        <div>
          <div>{formatApprovedAt(value)}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            oleh {row.approvedByName || row.approvedBy || "-"}
          </div>
        </div>
      ),
    },
  ];

  const detailRows = detail.map((item) => ({
    ...item,
    id: item.idHistory,
  }));

  const periodeNote = loadingPeriode
    ? "Memuat periode…"
    : periodeErr
      ? `Gagal memuat periode: ${periodeErr}`
      : periodes.length === 0
        ? "Belum ada periode kelas-dosen."
        : self
          ? `${rekap.ringkasan.totalBap} BAP · ${rekap.data[0]?.kelas.length ?? 0} kelas`
          : `${rekap.ringkasan.totalBap} BAP · ${rekap.ringkasan.totalAsisten} asisten`;

  const tableNote = loading
    ? "Memuat rekap BAP…"
    : err
      ? `Gagal memuat rekap: ${err}`
      : selectedPeriode
        ? self
          ? "Jumlah BAP Anda pada periode ini."
          : "Jumlah BAP dihitung dari laporan berstatus disetujui pada periode ini."
        : "Pilih periode untuk melihat rekap.";

  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-3 pb-6">
      <header className="mb-4">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
          {self ? "BAP Saya" : "BAP Gaji"}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {self
            ? "Rekap BAP Anda dari laporan praktikum yang sudah disetujui admin. Hanya laporan milik akun ini yang dihitung."
            : "Rekap bukti pembayaran asisten. Satu BAP adalah satu laporan praktikum yang sudah disetujui admin. Laporan lama tanpa periode tidak dihitung."}
        </p>
      </header>

      <section
        aria-label="Filter BAP"
        className="mb-4 rounded-2xl border border-hairline/10 bg-slate-900/60 p-3 sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,18rem)_minmax(0,12rem)_auto] lg:items-end">
          <div>
            <label
              htmlFor="bap-periode"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Periode
            </label>
            <select
              id="bap-periode"
              value={periodeKeyState}
              onChange={(e) => setPeriodeKeyState(e.target.value)}
              disabled={loadingPeriode || periodes.length === 0}
              className={selectClass}
            >
              {loadingPeriode && <option value="">Memuat periode…</option>}
              {!loadingPeriode && periodes.length === 0 && (
                <option value="">Belum ada periode</option>
              )}
              {periodes.map((p) => (
                <option key={periodeKey(p)} value={periodeKey(p)}>
                  {periodeLabel(p)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bap-pertemuan"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Pertemuan
            </label>
            <select
              id="bap-pertemuan"
              value={pertemuan}
              onChange={(e) => setPertemuan(e.target.value)}
              disabled={!selectedPeriode}
              className={selectClass}
            >
              <option value="">Semua pertemuan</option>
              {PERTEMUAN_OPTIONS.map((value) => (
                <option key={value} value={String(value)}>
                  Pertemuan {value}
                </option>
              ))}
            </select>
          </div>

          <dl className="flex items-center gap-5 rounded-xl border border-hairline/10 bg-slate-950/60 px-4 py-2.5 sm:col-span-2 lg:col-span-1 lg:justify-self-end">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                Total BAP
              </dt>
              <dd className="text-lg font-semibold text-ink">
                {rekap.ringkasan.totalBap}
              </dd>
            </div>
            <div className="border-l border-hairline/10 pl-5">
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {self ? "Kelas" : "Asisten"}
              </dt>
              <dd className="text-lg font-semibold text-ink">
                {self
                  ? (rekap.data[0]?.kelas.length ?? 0)
                  : rekap.ringkasan.totalAsisten}
              </dd>
            </div>
          </dl>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">{periodeNote}</p>
      </section>

      {err && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
        >
          {err}
        </div>
      )}

      <p className="mb-2 text-xs text-slate-400">{tableNote}</p>

      <Table
        columns={columns}
        data={rekap.data}
        emptyMessage={
          selectedPeriode
            ? self
              ? "Belum ada BAP disetujui untuk akun Anda pada periode ini"
              : "Belum ada BAP disetujui pada periode ini"
            : "Belum ada periode kelas-dosen"
        }
        emptySubtext={
          selectedPeriode
            ? self
              ? "BAP muncul setelah laporan praktikum Anda disetujui admin."
              : "BAP muncul setelah laporan praktikum asisten disetujui admin."
            : "Tambahkan kelas-dosen terlebih dahulu, lalu setujui laporan praktikum."
        }
      />

      {selectedUser && (
        <section
          id="bap-detail"
          aria-live="polite"
          className="mt-4 rounded-2xl border border-hairline/10 bg-slate-900/60 p-3 sm:p-4"
        >
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                {self ? "Rincian BAP" : `Bukti BAP — ${selectedUser.nama || "-"}`}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {self ? "" : `${selectedUser.nim || "-"} · `}
                {selectedPeriode ? periodeLabel(selectedPeriode) : ""}
                {pertemuan ? ` · Pertemuan ${pertemuan}` : " · Semua pertemuan"}
              </p>
            </div>
            {!self && (
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg px-2.5 py-2 text-xs font-medium bg-slate-800 text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700 transition active:scale-95"
              >
                Tutup
              </button>
            )}
          </div>

          {detailErr && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
            >
              {detailErr}
            </div>
          )}

          <p className="mb-2 text-xs text-slate-400">
            {detailLoading
              ? self
                ? "Memuat rincian BAP…"
                : "Memuat bukti BAP…"
              : `${detail.length} laporan disetujui`}
          </p>

          <Table
            columns={detailColumns}
            data={detailRows}
            emptyMessage="Tidak ada bukti BAP pada filter ini"
            emptySubtext={
              self
                ? "Ubah periode atau pertemuan untuk melihat BAP lain."
                : "Ubah periode atau pertemuan, atau setujui laporan asisten terlebih dahulu."
            }
          />
        </section>
      )}
    </div>
  );
}
