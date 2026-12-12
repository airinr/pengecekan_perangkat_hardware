import { apiGet } from "@/lib/apiClient";

function periodeParams({ tahunAjar, semester, pertemuan }) {
  const params = new URLSearchParams({
    tahunAjar: String(tahunAjar),
    semester,
  });
  if (pertemuan !== "" && pertemuan !== null && pertemuan !== undefined) {
    params.set("pertemuan", String(pertemuan));
  }
  return params;
}

const EMPTY_REKAP = {
  periode: null,
  ringkasan: { totalBap: 0, totalAsisten: 0 },
  data: [],
};

export async function fetchBapPeriode(signal) {
  const payload = await apiGet("/bap/periode", { signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function fetchBapRekap({ tahunAjar, semester, pertemuan }, signal) {
  const payload = await apiGet(
    `/bap/rekap?${periodeParams({ tahunAjar, semester, pertemuan })}`,
    { signal },
  );
  return {
    periode: payload?.periode ?? null,
    ringkasan: {
      totalBap: Number(payload?.ringkasan?.totalBap ?? 0),
      totalAsisten: Number(payload?.ringkasan?.totalAsisten ?? 0),
    },
    data: Array.isArray(payload?.data) ? payload.data : [],
  };
}

export async function fetchBapDetail(
  { idUser, tahunAjar, semester, pertemuan },
  signal,
) {
  const params = periodeParams({ tahunAjar, semester, pertemuan });
  if (idUser) params.set("idUser", idUser);
  const payload = await apiGet(`/bap/detail?${params}`, { signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export { EMPTY_REKAP };
