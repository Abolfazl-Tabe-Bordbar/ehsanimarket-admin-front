import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import Cod24SettingsClient from "@/components/templates/P-Admin/Cod24/Cod24SettingsClient";

export const metadata = {
  title: "احسانی مارکت - Cod24",
};

function page() {
  return (
    <AdminPageShell
      title="Cod24"
      description="آدرس‌های مبدا و درخواست‌هایی که وب‌هوک Cod24 به فروشگاه فرستاده است"
    >
      <Cod24SettingsClient />
    </AdminPageShell>
  );
}

export default page;