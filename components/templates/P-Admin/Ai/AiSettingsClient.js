"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import Loader from "@/components/modules/Loader";
import { getAiSettings, saveAiSettings, testAiConnection } from "@/funcs/ai";

function AiSettingsClient() {
  const [settings, setSettings] = useState(null);
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [token, setToken] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    getAiSettings().then((res) => {
      if (!res?.status) {
        setSettings({ error: res?.message || "خواندن تنظیمات ناموفق بود" });
        return;
      }
      setSettings(res.body);
      setBaseUrl(res.body?.base_url || "");
      setModel(res.body?.model || "");
    });
  }, []);

  const save = async ({ clearToken = false } = {}) => {
    setBusy(true);
    setTestResult(null);
    const res = await saveAiSettings({
      base_url: baseUrl,
      model,
      token: clearToken ? undefined : token,
      clear_token: clearToken,
    });
    setBusy(false);
    if (res?.status) {
      setSettings(res.body);
      setToken("");
    }
  };

  const removeToken = async () => {
    const confirm = await Swal.fire({
      title: "حذف توکن",
      text: "بعد از حذف، دستیار فروشگاه تا ثبت توکن جدید کار نمی‌کند.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "حذف شود",
      cancelButtonText: "انصراف",
    });
    if (confirm.isConfirmed) save({ clearToken: true });
  };

  const test = async () => {
    setTestBusy(true);
    setTestResult(null);
    const res = await testAiConnection({
      base_url: baseUrl,
      model,
      token: token.trim() || undefined,
    });
    setTestBusy(false);
    setTestResult({
      ok: Boolean(res?.status),
      message: res?.message || (res?.status ? "اتصال برقرار شد" : "اتصال برقرار نشد"),
      models: res?.body?.models || [],
    });
  };

  return (
    <section className="admin-section space-y-4">
      {(busy || testBusy) && <Loader />}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <h2 className="text-base font-bold text-[#253c8a]">اتصال LLM (سازگار با OpenAI)</h2>
        {settings?.configured ? (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            پیکربندی شده
          </span>
        ) : settings && !settings.error ? (
          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold text-gray-500">
            ناقص
          </span>
        ) : null}
      </div>

      <p className="text-xs leading-6 text-gray-500">
        آدرس پایه باید شامل مسیر نسخه باشد؛ مثلاً{" "}
        <span dir="ltr" className="font-mono">
          https://api.openai.com/v1
        </span>{" "}
        یا معادل Groq، OpenRouter، LiteLLM و سرویس‌های مشابه. توکن فقط روی سرور ذخیره می‌شود و دوباره نمایش داده
        نمی‌شود. صفحه چت کاربر:{" "}
        <span dir="ltr" className="font-mono">
          /ai
        </span>
      </p>

      {settings?.error ? <p className="text-sm text-red-500">{settings.error}</p> : null}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-gray-700">آدرس پایه (Base URL)</span>
        <input
          type="url"
          dir="ltr"
          className="admin-input font-mono"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="https://api.openai.com/v1"
          autoComplete="off"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-gray-700">مدل (Model)</span>
        <input
          type="text"
          dir="ltr"
          className="admin-input font-mono"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="gpt-4o-mini"
          autoComplete="off"
        />
      </label>

      {settings?.has_token ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600">
          <span>
            توکن فعلی:{" "}
            <span dir="ltr" className="font-mono">
              {settings.token_hint}
            </span>
          </span>
          <button type="button" onClick={removeToken} className="text-red-500 hover:underline">
            حذف توکن
          </button>
        </div>
      ) : null}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-gray-700">
          {settings?.has_token ? "توکن جدید (برای جایگزینی)" : "توکن API"}
        </span>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            dir="ltr"
            autoComplete="off"
            className="admin-input pl-10 font-mono"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="sk-..."
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            aria-label={show ? "مخفی کردن" : "نمایش"}
          >
            {show ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
          </button>
        </div>
      </label>

      {testResult ? (
        <p
          className={`rounded-xl px-3 py-2 text-xs leading-6 ${
            testResult.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {testResult.message}
          {testResult.models?.length ? (
            <span className="mt-1 block font-mono" dir="ltr">
              {testResult.models.slice(0, 8).join(", ")}
            </span>
          ) : null}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          className="admin-btn-accent"
          disabled={!baseUrl.trim() || !model.trim()}
          onClick={() => save()}
        >
          ذخیره
        </button>
        <button
          type="button"
          className="admin-btn-secondary"
          disabled={!baseUrl.trim() || !model.trim() || testBusy}
          onClick={test}
        >
          تست ارتباط
        </button>
      </div>
    </section>
  );
}

export default AiSettingsClient;
