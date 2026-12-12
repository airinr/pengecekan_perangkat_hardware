import { apiGet, apiPut } from "@/lib/apiClient";
import { APPROVAL_REJECTED } from "./constants";
import { computeStatus } from "./helpers";

export async function fetchPraktikumHistory(kodePraktikum, labCode, signal) {
  const payload = await apiGet(
    `/praktikum/getPraktikumHistory/${encodeURIComponent(kodePraktikum)}?lab=${encodeURIComponent(labCode)}`,
    { signal },
  );
  return Array.isArray(payload?.data) ? payload.data : [];
}

// Semua laporan milik asisten yang login (pending/approved/rejected) dari token.
export async function fetchMyHistories(signal) {
  const payload = await apiGet("/praktikum/getMyHistories", { signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

// Backend mengirim detail alat plus header kegiatan (status + rejectionReason).
export async function fetchDetailHistory(idHistory) {
  const payload = await apiGet(
    `/praktikum/getDetailHistory/${encodeURIComponent(idHistory)}`,
  );
  return {
    details: Array.isArray(payload?.data) ? payload.data : [],
    history: payload?.history ?? null,
  };
}

export async function fetchHistoryStatus(idHistory) {
  try {
    const { details } = await fetchDetailHistory(idHistory);
    return computeStatus(details);
  } catch {
    return "Tidak Lengkap";
  }
}

export async function fetchApprovalList(status, signal) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const payload = await apiGet(`/praktikum/getApprovalList${qs}`, { signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function changeStatusApproval(
  idHistory,
  statusApproval,
  rejectionReason = "",
) {
  const body =
    statusApproval === APPROVAL_REJECTED
      ? { status_approval: statusApproval, rejectionReason: rejectionReason.trim() }
      : { status_approval: statusApproval };
  return apiPut(
    `/praktikum/changeStatusApproval/${encodeURIComponent(idHistory)}`,
    body,
  );
}
