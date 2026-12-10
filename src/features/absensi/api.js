import { apiGet, apiPost } from "@/lib/apiClient";

function periodeQuery(bulan, tahun) {
  return `?bulan=${encodeURIComponent(bulan)}&tahun=${encodeURIComponent(tahun)}`;
}

export async function fetchAbsensiSaya(bulan, tahun, signal) {
  const payload = await apiGet(`/absen/me${periodeQuery(bulan, tahun)}`, {
    signal,
  });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function fetchAbsensiSemua(bulan, tahun, signal) {
  const payload = await apiGet(`/absen${periodeQuery(bulan, tahun)}`, {
    signal,
  });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function submitAbsen({ status, deskripsi }) {
  return apiPost("/absen", { status, deskripsi });
}
