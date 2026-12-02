import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import SellerAppReleasesMain from "@/components/templates/P-Admin/Sellers/SellerAppReleasesMain";

export const metadata = {
  title: "احسانی مارکت - اپ فروشندگان",
};

function page() {
  return (
    <AdminPageShell
      title="نسخه‌های اپ فروشندگان"
      description="آپلود و مدیریت بیلد اندروید و ویندوز اپ فروشنده با ورژن‌بندی"
    >
      <SellerAppReleasesMain />
    </AdminPageShell>
  );
}

export default page;