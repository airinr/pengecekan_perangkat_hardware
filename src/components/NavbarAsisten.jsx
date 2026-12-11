import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { showConfirmDialog } from "@/lib/swal";
import AppSidebar from "@/components/layout/AppSidebar";

export default function NavbarAsisten({
  collapsed,
  onToggleCollapse,
  logoSrc = "/assets/images/logo_unikom.ico",
  appName = "Asisten AP2SC",
}) {
  const navigate = useNavigate();
  const { setRole } = useRole();

  const handleLogout = useCallback(async () => {
    const ok = await showConfirmDialog({
      title: "Konfirmasi Logout",
      text: "Apakah Anda yakin ingin keluar dari akun asisten?",
      confirmButtonText: "Ya, Logout",
      cancelButtonText: "Batal",
    });
    if (!ok) return;

    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    setRole(null);
    navigate("/login");
  }, [navigate, setRole]);

  return (
    <AppSidebar
      role="asisten"
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      onLogout={handleLogout}
      appName={appName}
      logoSrc={logoSrc}
    />
  );
}
