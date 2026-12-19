"use client";

import SimpleListManager from "./SimpleListManager";
import {
  deleteCreditMessageTemplate,
  getCreditMessageTemplates,
  saveCreditMessageTemplate,
} from "@/funcs/support";
import { fa } from "./supportHelpers";
import { CREDIT_MESSAGE_VARIABLES_HELP } from "@/utils/fillCreditTicketMessage";

const FIELDS = [
  {
    key: "title",
    label: "نام پیام (برای انتخاب در تیکت)",
    type: "text",
    max: 80,
    placeholder: "مثلاً: درخواست اصل چک",
  },
  {
    key: "body",
    label: "متن پیام برای مشتری",
    type: "textarea",
    max: 3000,
    placeholder: `مثال:\n{{نام_کامل}} عزیز،\nخرید اعتباری شماره {{شماره_خرید}} در تاریخ {{تاریخ_خرید}}:\n{{اقلام_خرید}}\nلطفاً چک را تا ... ارسال کنید.`,
  },
  { key: "sort_order", label: "ترتیب نمایش", type: "number", placeholder: "خودکار" },
];

function CreditPurchaseMessages() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-violet-900 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2 leading-6">
        {CREDIT_MESSAGE_VARIABLES_HELP}
      </p>
      <SimpleListManager
        title="پیام‌های خرید اعتباری"
        itemLabel="پیام"
        fields={FIELDS}
        load={getCreditMessageTemplates}
        save={(form, id) =>
          saveCreditMessageTemplate(
            {
              title: String(form.title || "").trim(),
              body: String(form.body || "").trim(),
              sort_order: form.sort_order === "" ? undefined : form.sort_order,
            },
            id
          )
        }
        remove={deleteCreditMessageTemplate}
        columns={["ترتیب", "نام", "متن"]}
        renderCells={(item) => (
          <>
            <td className="text-xs text-gray-400">{fa(item.sort_order)}</td>
            <td className="whitespace-nowrap font-medium text-gray-800">{item.title}</td>
            <td className="max-w-[420px]">
              <p className="line-clamp-2 text-sm text-gray-600 whitespace-pre-line">{item.body}</p>
            </td>
          </>
        )}
      />
    </div>
  );
}

export default CreditPurchaseMessages;