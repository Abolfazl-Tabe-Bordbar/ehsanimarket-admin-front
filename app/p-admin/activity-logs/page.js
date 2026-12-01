import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import ActivityLogsClient from "@/components/templates/P-Admin/ActivityLogs/ActivityLogsClient";

export const metadata = {
  title: "احسانی مارکت - لاگ فعالیت ادمین",
};

function page() {
  return (
    <AdminPageShell
      title="لاگ فعالیت"
      description="ثبت و مرور عملیات ادمین‌ها روی محصولات و سایر بخش‌ها (ذخیره در MongoDB)"
    >
      <ActivityLogsClient />
    </AdminPageShell>
  );
}

export default page;