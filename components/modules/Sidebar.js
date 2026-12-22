"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import getAdminStatus from "@/funcs/getAdminStatus";
import AdminNavList from "@/components/admin/ui/AdminNavList";

function Sidebar() {
  const [ordersCount, setOrdersCount] = useState(0);
  const [ticketCount, setTicketCount] = useState(0);
  const [expressShippingCount, setExpressShippingCount] = useState(0);
  const [permissions, setPermissions] = useState(null);

  useEffect(() => {
    const load = () =>
      getAdminStatus().then((res) => {
        setOrdersCount(res?.orders || 0);
        setTicketCount(res?.tickets || 0);
        setExpressShippingCount(res?.expressShipping || 0);
        setPermissions(Array.isArray(res?.permissions) ? res.permissions : []);
      });
    load();
    const timer = setInterval(load, 60 * 1000);
    const onRefresh = () => load();
    window.addEventListener("admin-status-refresh", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("admin-status-refresh", onRefresh);
    };
  }, []);

  return (
    <aside className="hidden md:flex md:w-[260px] lg:w-[272px] shrink-0 flex-col bg-brand-navy-dark border-l border-white/5 h-screen sticky top-0">
      <div className="border-b border-white/10 py-5 px-6">
        <Image
          src="/images/logo-1.png"
          alt="احسانی مارکت"
          width={110}
          height={58}
          className="mx-auto brightness-0 invert opacity-95"
        />
        <p className="text-center text-[11px] text-white/40 mt-2 tracking-wide">
          پنل مدیریت
        </p>
      </div>
      <nav className="admin-sidebar-scroll admin-scroll-y flex-1 overflow-y-auto px-3 py-5">
        <AdminNavList
          badgeCount={ordersCount}
          ticketCount={ticketCount}
          expressShippingCount={expressShippingCount}
          permissions={permissions}
        />
      </nav>
      <div className="border-t border-white/10 px-4 py-4">
        <p className="text-[11px] text-white/35 text-center leading-relaxed">
          احسانی مارکت
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
