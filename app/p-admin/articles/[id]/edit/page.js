import React from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import EditArticleModal from "@/components/templates/P-Admin/Articles/EditArticleModal";
import getArticle from "@/funcs/getArticle";
import getArticleMeta from "@/funcs/getArticleMeta";

export const metadata = {
  title: "احسانی مارکت - ویرایش مقاله",
};

export default async function EditArticlePage({ params }) {
  const { id } = await params;
  const token = (await cookies()).get("ramian-pakhsh-admin")?.value;
  const [articleRes, meta] = await Promise.all([
    getArticle(token, id),
    getArticleMeta(token),
  ]);

  if (!articleRes?.status || !articleRes?.data) {
    notFound();
  }

  return (
    <EditArticleModal asPage articleData={articleRes.data} meta={meta} />
  );
}