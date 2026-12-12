export const PERTEMUAN_OPTIONS = Array.from({ length: 16 }, (_, i) => i + 1);

export function periodeKey({ tahunAjar, semester }) {
  return `${tahunAjar}-${semester}`;
}

export function periodeLabel({ tahunAjar, tahunSelesai, semester }) {
  return `${tahunAjar}/${tahunSelesai} · ${semester}`;
}

export function formatTanggalBap(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!match) return String(value ?? "-");
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return date.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatApprovedAt(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const teks = date.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${teks} WIB`;
}
