"use client";

import { useState } from "react";
import CannedReplies from "./CannedReplies";
import CreditPurchaseMessages from "./CreditPurchaseMessages";

const TABS = [
  { id: "general", label: "پاسخ‌های آماده" },
  { id: "credit", label: "پیام‌های خرید اعتباری" },
];

export default function CannedRepliesTabs() {
  const [tab, setTab] = useState("general");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-xl bg-gray-100 p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.id ? "bg-white text-brand-navy shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "general" ? <CannedReplies /> : <CreditPurchaseMessages />}
    </div>
  );
}