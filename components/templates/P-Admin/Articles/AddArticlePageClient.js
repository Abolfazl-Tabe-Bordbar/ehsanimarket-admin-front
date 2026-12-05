"use client";

import { useEffect, useState } from "react";
import Loader from "@/components/modules/Loader";
import getArticleMeta from "@/funcs/getArticleMeta";
import getCookie from "@/funcs/cookies/getCookie";
import AddArticleModal from "./AddArticleModal";

export default function AddArticlePageClient() {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    getArticleMeta(getCookie("ramian-pakhsh-admin")).then(setMeta);
  }, []);

  if (!meta) return <Loader />;

  return <AddArticleModal asPage meta={meta} />;
}