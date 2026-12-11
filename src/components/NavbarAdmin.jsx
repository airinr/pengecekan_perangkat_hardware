import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { showConfirmDialog } from "@/lib/swal";
import AppSidebar from "@/components/layout/AppSidebar";

export default function NavbarAdmin({
  collapsed,
  onToggleCollapse,
  logoSrc = "/assets/images/logo_unikom.ico",
  appName = "Admin AP2SC",
}) {
  const navigate = useNavigate();
  const { setRole } = useRole();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    const ok = await showConfirmDialog({
      title: "Konfirmasi Logout",
      text: "Apakah Anda yakin ingin keluar dari akun admin?",
      confirmButtonText: "Ya, Logout",
      cancelButtonText: "Batal",
    });
    if (!ok) return;

    setLoggingOut(true);
    try {
      const token = localStorage.getItem("token");
      const API_BASE = import.meta.env.VITE_API_URL || "";
      const NGROK_HEADERS = { "ngrok-skip-browser-warning": "true" };

      if (API_BASE && token) {
        try {
          await fetch(`${API_BASE}/auth/logout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              ...NGROK_HEADERS,
            },
          });
        } catch {
          // Abaikan error network; tetap lanjut bersihkan sisi client
        }
      }
    } finally {
      try {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        setRole(null);
        sessionStorage.clear();

        if ("caches" in window) {
          try {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          } catch {
            // aman diabaikan
          }
        }

        try {
          const bc = new BroadcastChannel("auth");
          bc.postMessage({ type: "LOGOUT" });
          bc.close();
        } catch {
          // aman diabaikan
        }

        navigate("/login", { replace: true });
      } catch {
        window.location.href = "/login";
      } finally {
        setLoggingOut(false);
      }
    }
  }, [loggingOut, navigate, setRole]);

  return (
    <AppSidebar
      role="admin"
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      onLogout={handleLogout}
      loggingOut={loggingOut}
      appName={appName}
      logoSrc={logoSrc}
    />
  );
}
