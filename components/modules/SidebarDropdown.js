"use client";

import React, { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import getCookie from "@/funcs/cookies/getCookie";
import isLogin from "@/funcs/isLogin";
import AdminNavList from "@/components/admin/ui/AdminNavList";
import { getNavItemByPath } from "@/components/admin/navConfig";

function SidebarDropdownContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [ordersCount, setOrdersCount] = useState(0);
  const [ticketCount, setTicketCount] = useState(0);
  const [expressShippingCount, setExpressShippingCount] = useState(0);
  const [permissions, setPermissions] = useState(null);
  const currentItem = getNavItemByPath(pathname, searchParams.get("stage"));
  const CurrentIcon = currentItem?.icon;

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    isLogin(getCookie("ramian-pakhsh-admin")).then((res) => {
      setOrdersCount(res?.orders || 0);
      setTicketCount(res?.tickets || 0);
      setExpressShippingCount(res?.expressShipping || 0);
      setPermissions(Array.isArray(res?.permissions) ? res.permissions : []);
    });
  }, []);

  return (
    <div className="md:hidden px-4 pt-4">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between rounded-2xl bg-brand-navy text-white px-4 py-3.5 shadow-md shadow-brand-navy/20"
      >
        <div className="flex items-center gap-2.5 text-sm font-bold">
          {CurrentIcon && (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <CurrentIcon fontSize="small" />
            </span>
          )}
          {currentItem?.label || "منوی پنل"}
        </div>
        <span
          className={`transition-transform duration-200 ${isOpen ? "rotate-90" : "-rotate-90"}`}
        >
          <ArrowBackIosNewIcon fontSize="small" />
        </span>
      </button>

      <div
        className={`fixed inset-0 z-50 md:hidden ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          aria-label="بستن منو"
          className={`absolute inset-0 bg-black/45 transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setIsOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 right-0 flex w-[min(86vw,320px)] flex-col bg-brand-navy-dark shadow-2xl shadow-black/30 transition-transform duration-300 ease-out ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <p className="text-sm font-bold text-white">منوی پنل</p>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
              aria-label="بستن منو"
            >
              <ArrowBackIosNewIcon fontSize="small" />
            </button>
          </div>
          <nav className="admin-sidebar-scroll admin-scroll-y flex-1 overflow-y-auto px-3 py-4">
            <AdminNavList
              badgeCount={ordersCount}
              ticketCount={ticketCount}
              expressShippingCount={expressShippingCount}
              permissions={permissions}
              onNavigate={() => setIsOpen(false)}
            />
          </nav>
        </aside>
      </div>
    </div>
  );
}

function SidebarDropdownFallback() {
  return (
    <div className="md:hidden px-4 pt-4">
      <div className="h-14 rounded-2xl bg-brand-navy/20 animate-pulse" />
    </div>
  );
}

function SidebarDropdown() {
  return (
    <Suspense fallback={<SidebarDropdownFallback />}>
      <SidebarDropdownContent />
    </Suspense>
  );
}

export default SidebarDropdown;
