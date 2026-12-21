import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import ExpressShippingClient from "@/components/templates/P-Admin/ExpressShipping/ExpressShippingClient";

export const metadata = {
  title: "احسانی مارکت - ارسال سریع",
};

export default function Page() {
  return (
    <AdminPageShell
      title="درخواست‌های ارسال سریع"
      description="فعال‌سازی ارسال کمتر از ۶۰ دقیقه برای مشتریان شهر بوشهر"
    >
      <ExpressShippingClient />
    </AdminPageShell>
  );
}
