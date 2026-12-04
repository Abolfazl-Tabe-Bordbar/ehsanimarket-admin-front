"use client";
import React, { useState } from "react";
import ReasonList from "./ReasonList";
import AddReasonPanel from "./AddReasonPanel";

function SellerCancelReasonsClient({ data }) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <div className="flex justify-end mb-4">
        <button
          type="button"
          className="admin-btn-primary"
          onClick={() => setIsAddOpen((prev) => !prev)}
        >
          {isAddOpen ? "بستن فرم" : "افزودن دلیل لغو"}
        </button>
      </div>

      {isAddOpen ? (
        <AddReasonPanel
          onClose={() => setIsAddOpen(false)}
          onSuccess={() => setRefreshKey((p) => p + 1)}
        />
      ) : null}

      <ReasonList data={data} refreshKey={refreshKey} />
    </>
  );
}

export default SellerCancelReasonsClient;