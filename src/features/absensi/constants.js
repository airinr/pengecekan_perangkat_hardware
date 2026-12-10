export const ABSEN_HADIR = "Hadir";
export const ABSEN_TIDAK_HADIR = "Tidak Hadir";

export const ABSEN_STATUS_OPTIONS = [
  { value: ABSEN_HADIR, label: "Hadir" },
  { value: ABSEN_TIDAK_HADIR, label: "Tidak Hadir" },
];

export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(Date.UTC(2024, i, 1)).toLocaleDateString("id-ID", {
    month: "long",
    timeZone: "UTC",
  }),
}));

const WIB_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getWibDateString(date = new Date()) {
  return WIB_DATE_FORMATTER.format(date);
}

export function getWibPeriod(date = new Date()) {
  const [tahun, bulan] = getWibDateString(date).split("-").map(Number);
  return { bulan, tahun };
}

export function getYearOptions(maxTahun = getWibPeriod().tahun) {
  const years = [];
  for (let y = maxTahun; y >= 2020; y--) years.push(y);
  return years;
}

function parseTanggalOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!match) return null;
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
}

export function formatTanggal(value, { withWeekday = false } = {}) {
  const date = parseTanggalOnly(value);
  if (!date) return String(value ?? "-");
  return date.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    ...(withWeekday ? { weekday: "long" } : {}),
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatWaktu(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const jam = date.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${jam} WIB`;
}

export function statusBadgeClass(status) {
  return status === ABSEN_HADIR
    ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
    : "bg-rose-500/15 text-rose-300 ring-rose-500/30";
}
