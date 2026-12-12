import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import PickupDeliveryClient from "@/components/templates/P-Admin/PickupDelivery/PickupDeliveryClient";

export const metadata = {
  title: "احسانی مارکت - تحویل حضوری",
};

export default function Page() {
  return (
    <AdminPageShell
      title="تحویل حضوری از شعبه"
      description="تعریف شعب و هزینه جمع‌آوری سبد برای تحویل حضوری"
    >
      <PickupDeliveryClient />
    </AdminPageShell>
  );
}