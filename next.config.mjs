/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // apk اپ فروشنده (~۵۰MB)؛ پیش‌فرض Next 16 حدود ۱۰MB است.
    proxyClientMaxBodySize: "300mb",
  },
};

export default nextConfig;
