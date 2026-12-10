import { useCallback, useEffect, useState } from "react";
import { fetchApprovalList } from "./api";

export function useApprovalList(status) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!status) return;
    const controller = new AbortController();
    let alive = true;

    (async () => {
      setLoading(true);
      setErr("");
      try {
        const data = await fetchApprovalList(status, controller.signal);
        if (alive) setRows(data);
      } catch (e) {
        if (e?.name === "AbortError") return;
        if (alive) {
          setErr(e?.message || "Gagal memuat daftar approval");
          setRows([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
      controller.abort();
    };
  }, [status, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { rows, loading, err, reload };
}
