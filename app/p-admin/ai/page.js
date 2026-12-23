import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import AiSettingsClient from "@/components/templates/P-Admin/Ai/AiSettingsClient";

export const metadata = {
  title: "احسانی مارکت - دستیار هوش مصنوعی",
};

function page() {
  return (
    <AdminPageShell
      title="دستیار هوش مصنوعی"
      description="اتصال به هر سرویس سازگار با OpenAI برای چت صفحه دستیار فروشگاه"
      narrow
    >
      <AiSettingsClient />
    </AdminPageShell>
  );
}

export default page;
