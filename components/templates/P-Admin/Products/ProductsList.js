"use client";

import React, { useEffect, useState } from "react";
import {
  buildProductsFilterQuery,
  getProductsFiltersFromParams,
  hasActiveProductFilters,
} from "./productFilterHelpers";
import { useRouter, useSearchParams } from "next/navigation";

import AdminSearchBar from "@/components/admin/ui/AdminSearchBar";
import CustomPagination from "@/components/modules/CustomPagination";
import EmptyMessage from "@/components/modules/EmptyMessage";
import ProductBox from "./ProductBox";
import ProductFilters from "./ProductFilters";
import ProductInventoryImportPanel from "./ProductInventoryImportPanel";
import getCookie from "@/funcs/cookies/getCookie";
import getProducts from "@/funcs/getProducts";
import getSearchProducts from "@/funcs/getSearchProducts";

function ProductsList({
  data,
  asnaf = [],
  brands = [],
  excelImportOpen = false,
  onCloseExcelImport,
  kcoUnsyncedIds = null,
  onKcoWarehouseSync,
}) {
  const [shownData, setShownData] = useState(data);

  const searchParams = useSearchParams();
  const router = useRouter();

  const itemsPerPage = 10;
  const totalPages = Math.ceil(shownData?.countAll / itemsPerPage);
  const filters = getProductsFiltersFromParams(searchParams);
  const searchValue = filters.q;
  const filterQuery = buildProductsFilterQuery(searchParams);
  const [searchInput, setSearchInput] = useState(searchValue);

  useEffect(() => {
    setSearchInput(searchValue);
  }, [searchValue]);

  const applyPendingCommentsFilter = (res) => {
    if (filters.pending_comments !== "yes" || !res) return res;

    const sourceRows = Array.isArray(res.body?.rows)
      ? res.body.rows
      : Array.isArray(res.body)
        ? res.body
        : [];

    const filteredRows = sourceRows.filter(
      (product) => Number(product.pendingCommentsCount || 0) > 0
    );

    if (Array.isArray(res.body?.rows)) {
      return {
        ...res,
        body: {
          ...res.body,
          rows: filteredRows,
          count: filteredRows.length,
        },
      };
    }

    return {
      ...res,
      body: filteredRows,
      countAll: filteredRows.length,
    };
  };

  const fetchProducts = () => {
    const page = Number(searchParams.get("p")) ? Number(searchParams.get("p")) - 1 : 0;
    const apiFilters = {
      senf_id: filters.senf_id,
      subcategory_id: filters.subcategory_id,
      brand_id: filters.brand_id,
      stock: filters.stock,
      discount: filters.discount,
      pending_comments: filters.pending_comments,
    };

    if (searchValue.trim()) {
      getSearchProducts({ name: searchValue.trim() }, page, itemsPerPage, apiFilters).then(
        (res) => {
          const nextData = applyPendingCommentsFilter({
            status: res?.status,
            body: {
              rows: res?.body?.rows,
              count: res?.body?.count,
            },
          });

          setShownData({
            status: nextData?.status,
            body: nextData?.body?.rows,
            countAll: nextData?.body?.count,
          });
        }
      );
      return;
    }

    getProducts(getCookie("ramian-pakhsh-admin"), page, itemsPerPage, apiFilters).then((res) =>
      setShownData(applyPendingCommentsFilter(res))
    );
  };

  const searchProductHandler = (value) => {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = value.trim();

    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }

    params.set("p", "1");
    router.push(`/p-admin/products?${params.toString()}`);
  };

  useEffect(() => {
    fetchProducts();
  }, [searchParams]);

  useEffect(() => {
    if (totalPages === 0) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("p", "1");
      router.push(`/p-admin/products?${params.toString()}`);
    } else if (Number(searchParams.get("p")) > totalPages) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("p", String(totalPages));
      router.push(`/p-admin/products?${params.toString()}`);
    }
  }, [shownData]);

  const isSearching = Boolean(searchValue.trim());
  const isFiltering = hasActiveProductFilters(filters);

  return (
    <div className="my-6 space-y-6">
      {excelImportOpen ? (
        <ProductInventoryImportPanel
          onImported={fetchProducts}
          onClose={onCloseExcelImport}
        />
      ) : null}

      <ProductFilters asnaf={asnaf} brands={brands} />

      <AdminSearchBar
        value={searchInput}
        onChange={setSearchInput}
        onSearch={searchProductHandler}
        onClear={() => searchProductHandler("")}
        placeholder="جستجو در نام محصول و یا کد محصول ......"
      />

      {!shownData?.body?.length ? (
        <EmptyMessage
          text={
            isSearching || isFiltering
              ? "محصولی با این فیلتر یافت نشد."
              : "هیچ محصولی ثبت نشده است."
          }
        />
      ) : (
        <>
          <p className="text-sm text-gray-500">
            {Number(shownData?.countAll || 0).toLocaleString("fa-IR")} محصول
          </p>
          <div className="admin-list">
            {shownData?.body?.map((product) => (
              <ProductBox
                key={product.id}
                {...product}
                brands={brands}
                getProductsHandler={fetchProducts}
                kcoWarehouseUnsynced={
                  kcoUnsyncedIds instanceof Set ? kcoUnsyncedIds.has(product.id) : false
                }
                onKcoWarehouseSync={onKcoWarehouseSync}
              />
            ))}
          </div>
          <CustomPagination
            currentPage={Number(searchParams.get("p")) || 1}
            totalPages={totalPages}
            extraQuery={filterQuery}
          />
        </>
      )}
    </div>
  );
}

export default ProductsList;
