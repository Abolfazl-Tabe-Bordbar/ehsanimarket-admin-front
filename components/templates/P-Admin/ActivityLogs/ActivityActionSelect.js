"use client";

import { useMemo } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { ACTIVITY_ACTION_LABELS } from "@/funcs/adminActivityLogs";

const ALL_OPTION = { id: "", label: "همه" };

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
        "& .MuiOutlinedInput-root": {
          borderRadius: "0.5rem",
          fontSize: "0.875rem",
          backgroundColor: "#fff",
        },
      }}
      dir="rtl"
      renderInput={(params) => (
        <TextField {...params} placeholder="جستجو یا انتخاب نوع فعالیت..." />
      )}
      slotProps={{
        listbox: { style: { maxHeight: 280 } },
      }}
    />
  );
}

export default ActivityActionSelect;