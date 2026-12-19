import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import CannedRepliesTabs from "@/components/templates/P-Admin/Support/CannedRepliesTabs";

export const metadata = {
  title: "احسانی مارکت - پاسخ‌های آماده",
};

function page() {
  return (
    <AdminPageShell
      title="پیام‌های آماده تیکت"
      description="پاسخ‌های عمومی و پیام‌های مخصوص خرید اعتباری (چک)"
    >
      <CannedRepliesTabs />
    </AdminPageShell>
  );
}

export default page;