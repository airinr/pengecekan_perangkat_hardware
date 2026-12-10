import { apiGet, apiPut } from "@/lib/apiClient";
import { computeStatus } from "./helpers";

export async function fetchPraktikumHistory(kodePraktikum, labCode, signal) {
  const payload = await apiGet(
    `/praktikum/getPraktikumHistory/${encodeURIComponent(kodePraktikum)}?lab=${encodeURIComponent(labCode)}`,
    { signal },
  );
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function fetchDetailHistory(idHistory) {
  const payload = await apiGet(
    `/praktikum/getDetailHistory/${encodeURIComponent(idHistory)}`,
  );
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function fetchHistoryStatus(idHistory) {
  try {
    const details = await fetchDetailHistory(idHistory);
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

export async function changeStatusApproval(idHistory, statusApproval) {
  return apiPut(
    `/praktikum/changeStatusApproval/${encodeURIComponent(idHistory)}`,
    { status_approval: statusApproval },
  );
}
