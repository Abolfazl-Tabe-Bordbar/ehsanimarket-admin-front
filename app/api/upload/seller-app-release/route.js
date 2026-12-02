import { apiBaseUrl } from "@/data/variables";
import { AUTH_COOKIE } from "@/data/authCookies";
import { isSameOriginRequest } from "@/lib/apiProxy";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const apiRoot = apiBaseUrl.replace(/\/$/, "");

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ status: false, message: "درخواست نامعتبر است" }, { status: 403 });
  }

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) {
    return Response.json({ status: false, message: "وارد پنل نشده‌اید" }, { status: 401 });
  }

  let form;
  try {
    form = await request.formData();
  } catch (error) {
    console.error("seller-app-release upload parse:", error?.message);
    return Response.json(
      { status: false, message: "بدنهٔ درخواست نامعتبر است. اگر فایل بزرگ است، حد آپلود سرور را بررسی کنید." },
      { status: 413 }
    );
  }

  let uploadToken;
  try {
    const tokenRes = await fetch(`${apiRoot}/admins/seller-app-releases/upload-token`, {
      headers: { cookies: token },
      cache: "no-store",
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson?.upload_token) {
      return Response.json(
        { status: false, message: tokenJson?.message || "دریافت مجوز آپلود از API ممکن نشد" },
        { status: tokenRes.status || 502 }
      );
    }
    uploadToken = tokenJson.upload_token;
  } catch (error) {
    console.error("seller-app-release upload-token:", error?.message);
    return Response.json({ status: false, message: "ارتباط با API برقرار نشد" }, { status: 502 });
  }

  const upstream = new FormData();
  for (const [key, value] of form.entries()) {
    upstream.append(key, value);
  }

  const upstreamUrl = `${apiRoot}/admins/seller-app-releases`;

  let res;
  try {
    res = await fetch(upstreamUrl, {
      method: "POST",
      headers: { "X-Seller-App-Upload-Token": uploadToken },
      body: upstream,
      cache: "no-store",
    });
  } catch (error) {
    console.error("seller-app-release upstream:", upstreamUrl, error?.message);
    return Response.json({ status: false, message: "ارتباط با API برقرار نشد" }, { status: 502 });
  }

  const data = await res.json().catch(() => ({ status: false, message: "پاسخ نامعتبر از API" }));
  return Response.json(data, { status: res.status });
}