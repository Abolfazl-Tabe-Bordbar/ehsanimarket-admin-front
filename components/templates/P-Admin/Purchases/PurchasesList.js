"use client";

import React, { useEffect, useState } from "react";
import PurchaseBox from "./PurchaseBox";
import EmptyMessage from "@/components/modules/EmptyMessage";
import { useRouter, useSearchParams } from "next/navigation";
import getPurchases from "@/funcs/getPurchases";
import getRejectionReasons from "@/funcs/getRejectionReasons";
import getApprovalMessages from "@/funcs/getApprovalMessages";
import CustomPagination from "@/components/modules/CustomPagination";
import getCookie from "@/funcs/cookies/getCookie";
import {
  purchaseMessageStageByTab,
  purchaseTabKeyFromStatusAfterPaid,
  purchaseTabToStatusAfterPaid,
} from "./purchaseHelpers";

const emptyMessages = {
  pending: "خرید در انتظار تایید وجود ندارد.",
  preparing: "سفارشی در حال آماده‌سازی نیست.",
  shipping: "سفارشی در حال ارسال نیست.",
  shipped: "سفارش ارسال‌شده‌ای وجود ندارد.",
  "not-send": "سفارش رد‌شده‌ای وجود ندارد.",
  credit: "خرید اعتباری ثبت‌شده‌ای وجود ندارد.",
};

function PurchasesList({ purchases, tabStatus }) {
  const [shownData, setShownData] = useState(purchases);
  const [rejectionReasons, setRejectionReasons] = useState([]);
  const [stageMessages, setStageMessages] = useState([]);
  const [messagesByStage, setMessagesByStage] = useState({
    approve: [],
    preparing: [],
    shipping: [],
  });

  const searchParams = useSearchParams();
  const router = useRouter();

  const itemsPerPage = 5;
  const totalPages = Math.ceil((shownData?.countAll || 0) / itemsPerPage);
  const isCreditTab = tabStatus === "credit";
  const statusAfterPaid = purchaseTabToStatusAfterPaid[tabStatus];
  const messageStage = purchaseMessageStageByTab[tabStatus];

  const getPurchasesHandler = () => {
    getPurchases(
      getCookie("ramian-pakhsh-admin"),
      Number(searchParams.get("p")) ? Number(searchParams.get("p")) - 1 : 0,
      itemsPerPage,
      statusAfterPaid,
      null,
      isCreditTab ? { paymentMethod: "credit" } : {}
    ).then((res) => {
      setShownData(res);
    });
  };

  useEffect(() => {
    getPurchasesHandler();
  }, [searchParams, tabStatus]);

  useEffect(() => {
    const token = getCookie("ramian-pakhsh-admin");
    if (tabStatus === "pending" || tabStatus === "credit") {
      getRejectionReasons(token).then((res) => {
        setRejectionReasons(res?.body || []);
      });
    } else {
      setRejectionReasons([]);
    }

    if (tabStatus === "credit") {
      Promise.all([
        getApprovalMessages(token, "approve"),
        getApprovalMessages(token, "preparing"),
        getApprovalMessages(token, "shipping"),
      ]).then(([approveRes, preparingRes, shippingRes]) => {
        setMessagesByStage({
          approve: approveRes?.body || [],
          preparing: preparingRes?.body || [],
          shipping: shippingRes?.body || [],
        });
      });
      setStageMessages([]);
      return;
    }

    if (messageStage) {
      getApprovalMessages(token, messageStage).then((res) => {
        setStageMessages(res?.body || []);
      });
    } else {
      setStageMessages([]);
    }
    setMessagesByStage({ approve: [], preparing: [], shipping: [] });
  }, [tabStatus, messageStage]);

  useEffect(() => {
    if (!totalPages) return;

    const currentPage = Number(searchParams.get("p")) || 1;
    if (currentPage > totalPages) {
      router.replace(`/p-admin/purchases?p=${totalPages}&status=${tabStatus}`);
    }
  }, [shownData, tabStatus, totalPages, searchParams, router]);

  return (
    <div className="mt-6">
      {shownData?.data?.length ? (
        <>
          <div className="admin-list">
            {shownData.data.map((purchase) => {
              const cardStatus = isCreditTab
                ? purchaseTabKeyFromStatusAfterPaid(purchase.status_after_paid)
                : tabStatus;
              return (
              <PurchaseBox
                key={purchase.id}
                purchaseInfo={purchase}
                status={cardStatus}
                getPurchasesHandler={getPurchasesHandler}
                rejectionReasons={rejectionReasons}
                approvalMessages={
                  isCreditTab
                    ? messagesByStage.approve
                    : cardStatus === "pending"
                      ? stageMessages
                      : []
                }
                stageMessages={
                  isCreditTab
                    ? cardStatus === "preparing"
                      ? messagesByStage.preparing
                      : cardStatus === "shipping"
                        ? messagesByStage.shipping
                        : []
                    : purchaseMessageStageByTab[cardStatus]
                      ? stageMessages
                      : []
                }
              />
              );
            })}
          </div>
          <CustomPagination
            currentPage={Number(searchParams.get("p")) || 1}
            totalPages={totalPages}
            status={tabStatus}
          />
        </>
      ) : (
        <EmptyMessage text={emptyMessages[tabStatus] || "موردی یافت نشد."} />
      )}
    </div>
  );
}

export default PurchasesList;
