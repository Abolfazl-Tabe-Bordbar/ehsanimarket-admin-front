"use client";

import { useMemo } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { ACTIVITY_ACTION_LABELS } from "@/funcs/adminActivityLogs";

const ALL_OPTION = { id: "", label: "همه" };
const ADMIN_FONT = "IRANSans, sans-serif";

function ActivityActionSelect({ value, onChange }) {
  const options = useMemo(
    () => [
      ALL_OPTION,
      ...Object.entries(ACTIVITY_ACTION_LABELS).map(([id, label]) => ({ id, label })),
    ],
    []
  );

  const selected = options.find((o) => o.id === value) ?? ALL_OPTION;

  return (
    <Autocomplete
      options={options}
      value={selected}
      onChange={(_, option) => onChange(option?.id ?? "")}
      getOptionLabel={(option) => option?.label ?? ""}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      filterOptions={(opts, { inputValue }) => {
        const q = inputValue.trim().toLowerCase();
        if (!q) return opts;
        return opts.filter(
          (o) =>
            o.label.toLowerCase().includes(q) ||
            (o.id && o.id.toLowerCase().includes(q))
        );
      }}
      size="small"
      disableClearable={!value}
      noOptionsText="موردی یافت نشد"
      clearText="پاک کردن"
      openText="باز کردن"
      closeText="بستن"
      sx={{
        width: "100%",
        minWidth: 220,
        fontFamily: ADMIN_FONT,
        "& .MuiOutlinedInput-root": {
          borderRadius: "0.75rem",
          fontSize: "0.875rem",
          fontFamily: "inherit",
          backgroundColor: "#fff",
        },
        "& .MuiInputBase-input": {
          fontFamily: "inherit",
        },
        "& .MuiAutocomplete-option": {
          fontFamily: "inherit",
          fontSize: "0.875rem",
        },
        "& .MuiAutocomplete-noOptions": {
          fontFamily: "inherit",
          fontSize: "0.875rem",
        },
      }}
      dir="rtl"
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="جستجو یا انتخاب نوع فعالیت..."
          sx={{ fontFamily: ADMIN_FONT }}
        />
      )}
      slotProps={{
        paper: {
          className: "font-IRANSans",
          sx: { fontFamily: ADMIN_FONT },
        },
        popper: {
          className: "font-IRANSans",
        },
        listbox: {
          className: "font-IRANSans",
          style: { maxHeight: 280 },
        },
      }}
    />
  );
}

export default ActivityActionSelect;