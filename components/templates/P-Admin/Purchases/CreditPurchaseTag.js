import Link from "next/link";
import { isCreditPurchase } from "./purchaseHelpers";

function CreditPurchaseTag({ purchaseInfo }) {
  if (!isCreditPurchase(purchaseInfo)) return null;

  const ticketId = purchaseInfo?.credit_ticket_id;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-800">
        خرید اعتباری
      </span>
      {ticketId ? (
        <Link
          href={`/p-admin/tickets/${ticketId}`}
          className="inline-flex items-center rounded-full border border-violet-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-violet-700 hover:bg-violet-50"
        >
          تیکت چک #{ticketId}
        </Link>
      ) : null}
    </div>
  );
}

export default CreditPurchaseTag;