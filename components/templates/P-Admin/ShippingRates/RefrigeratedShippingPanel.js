"use client";

import { useEffect, useMemo, useState } from "react";
import AcUnitOutlinedIcon from "@mui/icons-material/AcUnitOutlined";
import Loader from "@/components/modules/Loader";
import { IRAN_LOCATIONS } from "@/data/iranLocations";
import getRefrigeratedShippingCities from "@/funcs/getRefrigeratedShippingCities";
import saveRefrigeratedShippingCities from "@/funcs/saveRefrigeratedShippingCities";

function RefrigeratedShippingPanel() {
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getRefrigeratedShippingCities()
      .then((res) => {
        if (res?.status && Array.isArray(res.body?.city_names)) {
          setSelectedCities(res.body.city_names);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const cities = useMemo(() => {
    const match = IRAN_LOCATIONS.find((item) => item.province === selectedProvince);
    return match?.cities || [];
  }, [selectedProvince]);

  const addCity = (city) => {
    if (!city || selectedCities.includes(city)) return;
    setSelectedCities((prev) => [...prev, city]);
  };

  const removeCity = (city) => {
    setSelectedCities((prev) => prev.filter((item) => item !== city));
  };

  const saveHandler = () => {
    setIsSaving(true);
    saveRefrigeratedShippingCities(selectedCities).finally(() => setIsSaving(false));
  };

  return (
    <div className="admin-card mb-6 space-y-4 border border-sky-200/60 bg-gradient-to-l from-sky-50/80 to-white">
      {(isLoading || isSaving) && <Loader />}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
          <AcUnitOutlinedIcon />
        </div>
        <div>
          <h2 className="text-base font-bold text-brand-navy">ارسال کالای یخچالی</h2>
          <p className="mt-1 text-xs leading-6 text-gray-600">
            محصولاتی که در فرم کالا گزینه «کالای یخچالی» برایشان فعال است فقط به شهرهای انتخاب‌شده
            زیر ارسال می‌شوند. نام شهر باید با شهر ثبت‌شده در پروفایل مشتری یکسان باشد.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <select
          className="admin-input"
          value={selectedProvince}
          onChange={(e) => setSelectedProvince(e.target.value)}
        >
          <option value="">انتخاب استان</option>
          {IRAN_LOCATIONS.map((item) => (
            <option key={item.province} value={item.province}>
              {item.province}
            </option>
          ))}
        </select>
        <select
          className="admin-input"
          disabled={!selectedProvince}
          value=""
          onChange={(e) => addCity(e.target.value)}
        >
          <option value="">افزودن شهر</option>
          {cities.map((city) => (
            <option key={city} value={city} disabled={selectedCities.includes(city)}>
              {city}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2 min-h-[2rem]">
        {selectedCities.length ? (
          selectedCities.map((city) => (
            <button
              type="button"
              key={city}
              onClick={() => removeCity(city)}
              className="rounded-full border border-sky-300 bg-sky-100 px-3 py-1 text-xs font-medium text-sky-900"
            >
              {city} ×
            </button>
          ))
        ) : (
          <p className="text-xs text-gray-400">هنوز شهری برای ارسال یخچالی انتخاب نشده است.</p>
        )}
      </div>

      <button type="button" className="admin-btn-primary !py-2 text-sm" onClick={saveHandler}>
        ذخیره شهرهای یخچالی
      </button>
    </div>
  );
}

export default RefrigeratedShippingPanel;