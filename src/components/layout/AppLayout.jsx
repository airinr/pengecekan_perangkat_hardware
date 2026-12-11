import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import NavbarAsisten from "@/components/NavbarAsisten";
import NavbarAdmin from "@/components/NavbarAdmin";
import FloatingPwaInstall from "@/components/common/FloatingPwaInstall";

const HIDE_PREFIX = ["/login", "/register", "/forgot-password"];
const HIDE_EXACT = ["/"];
const SIDEBAR_KEY = "ap2sc.sidebarCollapsed";

function readInitialCollapsed() {
  try {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved === "1" || saved === "0") return saved === "1";
  } catch {
    // localStorage bisa diblokir; pakai default
  }
  return window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches;
}

export default function AppLayout() {
  const { role } = useRole();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
    } catch {
      // aman diabaikan
    }
  }, [collapsed]);

  const showNavbarAsisten = role === "asisten";
  const showNavbarAdmin = role === "admin";
  const hideNavbar =
    HIDE_EXACT.includes(pathname) ||
    HIDE_PREFIX.some((p) => pathname.startsWith(p));
  const showNavbar = !hideNavbar && (showNavbarAsisten || showNavbarAdmin);

  return (
    <>
      {showNavbar && showNavbarAsisten && (
        <NavbarAsisten
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
        />
      )}
      {showNavbar && showNavbarAdmin && (
        <NavbarAdmin
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
        />
      )}
      <div
        className={showNavbar ? "app-content" : ""}
        style={
          showNavbar
            ? { "--sidebar-w": collapsed ? "4.5rem" : "14rem" }
            : undefined
        }
      >
        <Outlet />
      </div>
      <FloatingPwaInstall />
    </>
  );
}
