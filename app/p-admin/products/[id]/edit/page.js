import React from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import EditProductModal from "@/components/templates/P-Admin/Products/EditProductModal";
import getAdminProduct from "@/funcs/getAdminProduct";
import getBrands from "@/funcs/getBrands";

export const metadata = {
  title: "احسانی مارکت - ویرایش محصول",
};

export default async function EditProductPage({ params }) {
  const { id } = await params;
  const token = (await cookies()).get("ramian-pakhsh-admin")?.value;
  const [productRes, brandsRes] = await Promise.all([
    getAdminProduct(token, id),
    getBrands(token),
  ]);

  if (!productRes?.status || !productRes?.data) {
    notFound();
  }

  return (
    <EditProductModal
      asPage
      productData={productRes.data}
      brands={brandsRes?.body || []}
    />
  );
}