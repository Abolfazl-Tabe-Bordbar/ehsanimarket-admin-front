"use client";

import { useEffect, useId, useState } from "react";
import { uploadUrl } from "@/data/variables";

import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";

/** ردیف: { name, image?, newFile? } — image نام فایل ذخیره‌شده روی سرور است */
function emptyRow() {
  return { name: "", image: null, newFile: null };
}

function normalizeRows(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    if (typeof item === "string") {
      return { name: item, image: null, newFile: null };
    }
    return {
      name: String(item?.name ?? "").trim(),
      image: item?.image ? String(item.image) : null,
      newFile: item?.newFile instanceof File ? item.newFile : null,
    };
  });
}

export function validateVariantOptionsList(items, fieldLabel) {
  for (const row of normalizeRows(items)) {
    const name = String(row.name || "").trim();
    const hasNewImage = row.newFile instanceof File;
    const hasStoredImage = Boolean(row.image);
    if ((hasNewImage || hasStoredImage) && !name) {
      return {
        ok: false,
        message: `برای «${fieldLabel}»، بعد از انتخاب تصویر حتماً نام گزینه را وارد کنید.`,
      };
    }
  }
  return { ok: true };
}

export function buildVariantOptionsPayload(items) {
  const rows = normalizeRows(items);
  const payload = [];
  const files = [];
  for (const row of rows) {
    const name = String(row.name || "").trim();
    if (!name) continue;
    const entry = { name };
    if (row.newFile) {
      entry._upload = true;
      files.push(row.newFile);
    } else if (row.image) {
      entry.image = row.image;
    }
    payload.push(entry);
  }
  return { payload, files };
}

function VariantImagePicker({ row, onPick }) {
  const inputId = useId();
  const [blobUrl, setBlobUrl] = useState(null);

  useEffect(() => {
    if (!row.newFile) {
      setBlobUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(row.newFile);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [row.newFile]);

  const src = blobUrl || (row.image ? `${uploadUrl}/products/${row.image}` : null);

  return (
  <div className="relative shrink-0 w-14 h-14 rounded-xl border border-dashed border-gray-300 overflow-hidden bg-gray-50 hover:border-[#004B8F]">
      {src ? (
        <img
          src={src}
          alt=""
          className="w-full h-full object-contain pointer-events-none"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <AddPhotoAlternateOutlinedIcon className="text-gray-400" fontSize="small" />
        </div>
      )}
      <input
        id={inputId}
        type="file"
        accept="image/*"
        title="انتخاب تصویر"
        className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * ویرایش رنگ/طرح با عکس اختیاری
 */
export default function ProductVariantOptionsEditor({
  title,
  hint,
  items,
  onChange,
  placeholder = "مثلاً قرمز",
}) {
  const list = normalizeRows(items);

  const updateAt = (index, patch) => {
    const next = [...list];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const removeAt = (index) => {
    onChange(list.filter((_, i) => i !== index));
  };

  const addRow = () => {
    onChange([...list, emptyRow()]);
  };

  return (
    <div className="space-y-2 col-span-2">
      <div>
        <p className="block text-sm font-bold">{title}</p>
        {hint ? <p className="text-xs text-gray-500 mt-0.5">{hint}</p> : null}
      </div>
      {list.map((row, index) => {
        const hasPreview = Boolean(row.newFile || row.image);
        return (
          <div key={index} className="flex gap-2 items-center flex-wrap">
            <VariantImagePicker
              row={row}
              onPick={(file) => updateAt(index, { newFile: file, image: null })}
            />
            <input
              type="text"
              value={row.name}
              placeholder={placeholder}
              className="border rounded-full px-3 py-2 flex-1 min-w-[120px] text-sm text-gray-700 outline-gray-300"
              onChange={(e) => updateAt(index, { name: e.target.value })}
            />
            {hasPreview ? (
              <button
                type="button"
                className="text-xs text-gray-500 underline shrink-0"
                onClick={() => updateAt(index, { image: null, newFile: null })}
              >
                حذف عکس
              </button>
            ) : null}
            <button
              type="button"
              className="text-red-500 p-1 shrink-0"
              onClick={() => removeAt(index)}
              aria-label="حذف"
            >
              <DeleteOutlinedIcon fontSize="small" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        className="flex gap-2 items-center text-[#004B8F] font-bold text-sm"
        onClick={addRow}
      >
        <span className="p-[6px] text-white bg-[#004B8F] rounded-full">
          <AddOutlinedIcon sx={{ fontSize: 18 }} />
        </span>
        افزودن
      </button>
    </div>
  );
}