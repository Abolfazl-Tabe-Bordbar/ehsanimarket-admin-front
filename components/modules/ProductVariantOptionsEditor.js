"use client";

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
      newFile: null,
    };
  });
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

  const previewSrc = (row) => {
    if (row.newFile) return URL.createObjectURL(row.newFile);
    if (row.image) return `${uploadUrl}/products/${row.image}`;
    return null;
  };

  return (
    <div className="space-y-2 col-span-2">
      <div>
        <p className="block text-sm font-bold">{title}</p>
        {hint ? <p className="text-xs text-gray-500 mt-0.5">{hint}</p> : null}
      </div>
      {list.map((row, index) => {
        const src = previewSrc(row);
        return (
          <div key={index} className="flex gap-2 items-center flex-wrap">
            <label className="relative shrink-0 cursor-pointer w-14 h-14 rounded-xl border border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 hover:border-[#004B8F]">
              {src ? (
                <img src={src} alt="" className="w-full h-full object-contain" />
              ) : (
                <AddPhotoAlternateOutlinedIcon className="text-gray-400" fontSize="small" />
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) updateAt(index, { newFile: file, image: null });
                  e.target.value = "";
                }}
              />
            </label>
            <input
              type="text"
              value={row.name}
              placeholder={placeholder}
              className="border rounded-full px-3 py-2 flex-1 min-w-[120px] text-sm text-gray-700 outline-gray-300"
              onChange={(e) => updateAt(index, { name: e.target.value })}
            />
            {src ? (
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