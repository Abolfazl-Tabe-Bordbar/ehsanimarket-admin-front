"use client";
import Link from "next/link";

function AddArticleButton() {
  return (
    <Link href="/p-admin/articles/new" className="admin-btn-primary">
      افزودن مقاله
    </Link>
  );
}

export default AddArticleButton;