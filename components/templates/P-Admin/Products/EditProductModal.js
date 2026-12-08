"use client";
import { uploadUrl } from "@/data/variables";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import Swal from "sweetalert2";

import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import KeyboardArrowDownOutlinedIcon from "@mui/icons-material/KeyboardArrowDownOutlined";
import Loader from "@/components/modules/Loader";
import TiptapEditor from "@/components/modules/TiptapEditor";
import ProductVariantOptionsEditor, {
  validateVariantOptionsList,
} from "@/components/modules/ProductVariantOptionsEditor";
import editProduct from "@/funcs/editProduct";
import getAsnaf from "@/funcs/getAsnaf";
import getCookie from "@/funcs/cookies/getCookie";
import getSenfSubcategories from "@/funcs/getSenfSubcategories";
import getBrands from "@/funcs/getBrands";
import { useForm } from "react-hook-form";

function EditProductModal({
  setIsEditProductModalShow,
  productData,
  brands: initialBrands = [],
  asPage = false,
}) {
  const router = useRouter();
  const [productImages, setProductImages] = useState([]);
  const [isProductImagesErrorShow, setIsProductImagesErrorShow] =
    useState(false);
  const [asnaf, setAsnaf] = useState([]);
  const [isGetAsnafPending, setIsGetAsnafPending] = useState(false);
  const [deleteImages, setDeleteImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [flag, setFlag] = useState(false);
  const [senfSubcategories, setSenfSubcategories] = useState([]);
  const [brands, setBrands] = useState(initialBrands);
  const [isGetSenfSubcategoriesPending, setisGetSenfSubcategoriesPending] =
    useState(false);
  const [senfSelectBoxValue, setSenfSelectBoxValue] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [isProductDescriptionErrorShow, setIsProductDescriptionErrorShow] =
    useState(false);
  const [colorOptions, setColorOptions] = useState([]);
  const [designOptions, setDesignOptions] = useState([]);

  const {
    register,
    formState: { errors },
    handleSubmit,
    setValue,
    getValues,
    setError,
  } = useForm();

  const onSubmit = (data) => {
    console.log({
      name: data.name,
      senf_id: String(data.subcategory) || String(data.senf),
      price: data.price,
      totalPrice: data.totalPrice,
      description: productDescription,
      features: data.features || [],
      images: productImages,
      delete_images: deleteImages,
      count: data.count,
      brand_id: data.brand_id || "",
    });
    if (productImages.length && productDescription?.length >= 8) {
      const colorCheck = validateVariantOptionsList(colorOptions, "رنگ‌ها");
      if (!colorCheck.ok) {
        Swal.fire({ icon: "warning", title: colorCheck.message });
        return;
      }
      const designCheck = validateVariantOptionsList(designOptions, "طرح‌ها");
      if (!designCheck.ok) {
        Swal.fire({ icon: "warning", title: designCheck.message });
        return;
      }

      setIsLoading(true);
      editProduct(
        {
          name: data.name,
          product_code: data.product_code,
          senf_id: String(data.subcategory) || String(data.senf),
          price: data.price,
          totalPrice: data.totalPrice,
          description: productDescription,
          features: data.features || [],
          images: productImages,
          delete_images: deleteImages,
          count: data.count,
          stock_sync_percent: data.stock_sync_percent,
          weight_kg: data.weight_kg,
          price_basis: data.price_basis ?? 1,
          customer_class_discount_eligible: !!data.customer_class_discount_eligible,
          is_refrigerated: !!data.is_refrigerated,
          brand_id:
            data.brand_id ||
            productData.brand_id ||
            productData.brand?.id ||
            "",
          color_options: colorOptions,
          design_options: designOptions,
        },
        productData.id,
        asPage
          ? {
              onSuccess: (data) => {
                Swal.fire({ icon: "success", title: data.message }).then(() =>
                  router.push("/p-admin/products")
                );
              },
            }
          : {}
      ).then(() => {
        setIsLoading(false);
        if (!asPage) {
          productData.getProductsHandler?.();
          setIsEditProductModalShow?.(false);
        }
      });
    } else {
      document.getElementById("editProductModal").scrollTo(0, 0);
    }
  };

  const senfChangeHandler = (value) => {
    if (value) {
      setError("senf", { message: "" });
    }
    setSenfSelectBoxValue(value);
    setValue("subcategory", "");
    setSenfSubcategories([]);
    setisGetSenfSubcategoriesPending(true);
    getSenfSubcategories(
      getCookie("ramian-pakhsh-admin"),
      value || undefined,
    ).then((res) => {
      setSenfSubcategories(res);
      setisGetSenfSubcategoriesPending(false);
    });
  };

  useEffect(() => {
    setValue("name", productData.name);
    setValue("product_code", productData.product_code || "");
    setValue("price", productData.price);
    setValue("totalPrice", productData.totalPrice);
    setValue("description", productData.description);
    setValue("features", productData.features);
    setColorOptions(
      Array.isArray(productData.color_options) ? productData.color_options : [],
    );
    setDesignOptions(
      Array.isArray(productData.design_options) ? productData.design_options : [],
    );
    setValue("count", productData.count);
    setValue("stock_sync_percent", productData.stock_sync_percent ?? 100);
    setValue(
      "weight_kg",
      Math.round(Number(productData.weight_kg ?? 0) * 1000) / 1000
    );
    setValue("price_basis", Number(productData.price_basis) > 0 ? Number(productData.price_basis) : 1);
    setValue(
      "customer_class_discount_eligible",
      productData.customer_class_discount_eligible !== false,
    );
    setValue("is_refrigerated", productData.is_refrigerated === true);
    setProductImages(productData.images_path);
    setProductDescription(productData.description);

    setIsGetAsnafPending(true);
    getAsnaf(getCookie("ramian-pakhsh-admin")).then((res) => {
      setAsnaf(res.body);
      setIsGetAsnafPending(false);
    });
    if (!initialBrands.length) {
      getBrands(getCookie("ramian-pakhsh-admin")).then((res) => {
        if (res?.status) setBrands(res.body || []);
      });
    }
  }, []);

  useEffect(() => {
    const brandId = productData.brand_id ?? productData.brand?.id;
    setValue("brand_id", brandId ? String(brandId) : "");
  }, [brands, productData.brand_id, productData.brand?.id, setValue]);

  useEffect(() => {
    if (asnaf?.length) {
      setSenfSelectBoxValue(productData.senf?.parent?.id);
      setValue("senf", productData.senf?.parent?.id);
      setisGetSenfSubcategoriesPending(true);
      getSenfSubcategories(
        getCookie("ramian-pakhsh-admin"),
        getValues("senf") || undefined,
      ).then((res) => {
        setSenfSubcategories(res);
        setisGetSenfSubcategoriesPending(false);
      });
    }
  }, [asnaf]);

  useEffect(() => {
    setValue("subcategory", productData.senf?.id);
  }, [senfSubcategories]);

  const formPanel = (
        <div
          id="editProductModal"
          className={`bg-white rounded-xl overflow-auto relative ${
            asPage ? "w-full max-w-5xl mx-auto p-4 md:p-6 pb-14" : "w-[900px] max-h-fit my-4 mx-2 p-5 pb-14"
          }`}
        >
          {!asPage ? (
          <div
            className="admin-modal-close"
            onClick={() => setIsEditProductModalShow?.(false)}
          >
            <span>
              <CloseIcon />
            </span>
          </div>
          ) : null}
          <div>
            <div>
              <label
                htmlFor="image"
                className="w-fit text-white bg-black text-xs md:text-sm rounded-full px-3 py-3 md:mr-4 flex items-center gap-2 cursor-pointer"
              >
                <AddPhotoAlternateOutlinedIcon
                  fontSize=""
                  className="text-xl md:text-2xl"
                />
                افزودن عکس محصول
              </label>
              <input
                type="file"
                id="image"
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  setProductImages([...productImages, e.target.files[0]]);
                  setIsProductImagesErrorShow(false);
                }}
              />
            </div>
            {isProductImagesErrorShow && (
              <p className="text-red-500 text-xs md:mr-4 mt-2">
                تصویر محصول اجباری است
              </p>
            )}
            <div className="flex flex-wrap gap-2 mt-6 text-xs md:text-base">
              {productImages?.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={
                      typeof image === "object"
                        ? URL.createObjectURL(image)
                        : `${uploadUrl}/products/${image}`
                    }
                    className="rounded w-[110px] h-[100px] object-contain"
                  />
                  <div
                    className="text-white bg-[#C92222] bg-opacity-90 absolute bottom-3 right-1/2 translate-x-1/2 rounded-sm flex px-0.5 cursor-pointer"
                    onClick={() => {
                      typeof image === "string" &&
                        setDeleteImages((prevValue) => [...prevValue, image]);

                      setProductImages(
                        productImages.filter((_, i) => i !== index),
                      );
                      productImages.length === 1 &&
                        setIsProductImagesErrorShow(true);
                    }}
                  >
                    حذف{" "}
                    <DeleteOutlinedIcon
                      fontSize=""
                      className="text-base md:text-2xl"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2">
            <form
              className="grid grid-cols-2 gap-y-4 md:gap-x-10"
              onSubmit={handleSubmit(onSubmit)}
            >
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="name" className="block text-sm font-bold">
                  نام محصول
                </label>
                <input
                  id="name"
                  type="text"
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                  {...register("name", { required: true })}
                />
                {errors.name?.type === "required" && (
                  <p className="text-red-500 text-xs mr-2">
                    نام محصول اجباری است
                  </p>
                )}
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="product_code" className="block text-sm font-bold">
                  کد محصول (GoodsId کارآمد)
                </label>
                <input
                  id="product_code"
                  type="text"
                  placeholder="اختیاری"
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                  {...register("product_code")}
                />
              </div>
              {/* <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="price" className="block text-sm font-bold">
                  قیمت محصول
                </label>
                <input
                  id="price"
                  type="number"
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                  {...register("price", { required: true })}
                />
                {errors.price?.type === "required" && (
                  <p className="text-red-500 text-xs mr-2">
                    قیمت محصول اجباری است
                  </p>
                )}
              </div> */}
              <div className="col-span-2 md:col-span-1 space-y-3">
                <label className="block text-sm font-bold text-gray-700">
                  قیمت محصول
                </label>

                <div className="border rounded-xl p-3 bg-gray-50 space-y-3">
                  {/* قیمت نهایی */}
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">
                      قیمت پس از تخفیف
                    </label>
                    <input
                      id="totalPrice"
                      type="number"
                      placeholder="مثلا 120000"
                      className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-400"
                      {...register("totalPrice", { required: true })}
                    />
                  </div>

                  {/* قیمت اصلی */}
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">
                      قیمت قبل از تخفیف
                    </label>
                    <input
                      id="price"
                      type="number"
                      placeholder="مثلا 150000"
                      className="w-full border rounded-lg px-3 py-2 text-sm text-gray-500 line-through outline-none focus:ring-2 focus:ring-gray-300"
                      {...register("price")}
                    />
                  </div>
                </div>

                {errors.price?.type === "required" && (
                  <p className="text-red-500 text-xs mr-2">
                    قیمت نهایی اجباری است
                  </p>
                )}
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="price_basis" className="block text-sm font-bold">
                  مبنای قیمت (تعداد)
                </label>
                <input
                  id="price_basis"
                  type="number"
                  min={1}
                  step={1}
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 dir-ltr"
                  {...register("price_basis", {
                    required: true,
                    min: 1,
                    valueAsNumber: true,
                  })}
                />
                <p className="text-xs text-gray-500">
                  ۱ = هر عدد؛ ۱۰۰ = قیمت بالا برای هر ۱۰۰ عدد
                </p>
              </div>
              <ProductVariantOptionsEditor
                title="رنگ‌ها (اختیاری)"
                hint="نام و در صورت نیاز عکس؛ با کلیک روی رنگ/طرح در سایت همان تصویر نمایش داده می‌شود."
                items={colorOptions}
                onChange={setColorOptions}
                placeholder="مثلاً آبی"
              />
              <ProductVariantOptionsEditor
                title="طرح‌ها (اختیاری)"
                hint="در صورت تعریف، مشتری هنگام خرید یکی را انتخاب می‌کند."
                items={designOptions}
                onChange={setDesignOptions}
                placeholder="مثلاً گلدار"
              />
              {getValues("features")?.map((feature, index) => (
                <div
                  className="col-span-2 grid grid-cols-2 gap-y-4 md:gap-x-10 relative"
                  key={index}
                >
                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label
                      htmlFor={`featureKey${index}`}
                      className="block text-sm font-bold"
                    >
                      نام ویژگی
                    </label>
                    <input
                      id={`featureKey${index}`}
                      type="text"
                      className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 appearance-none"
                      {...register(`features[${index}].name`, {
                        required: true,
                      })}
                    />
                    {errors[`features${[index]}.name`]?.type === "required" && (
                      <p className="text-red-500 text-xs mr-2">
                        نام ویژگی اجباری است
                      </p>
                    )}
                  </div>
                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label
                      htmlFor={`featureValue${index}`}
                      className="block text-sm font-bold"
                    >
                      مقدار ویژگی
                    </label>
                    <input
                      id={`featureValue${index}`}
                      type="name"
                      className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                      {...register(`features[${index}].value`, {
                        required: true,
                      })}
                    />
                    {errors[`featureValue${index}`]?.type === "required" && (
                      <p className="text-red-500 text-xs mr-2">
                        مقدار ویژگی اجباری است
                      </p>
                    )}
                  </div>
                  <span
                    className="absolute -bottom-6 left-0 cursor-pointer text-red-500 text-sm md:text-base"
                    onClick={() => {
                      setValue(
                        "features",
                        getValues("features").filter((_, i) => i !== index),
                      );
                      setFlag(!flag);
                    }}
                  >
                    حذف
                    <DeleteOutlinedIcon
                      fontSize=""
                      className="text-base md:text-2xl"
                    />
                  </span>
                </div>
              ))}
              <div
                className="flex gap-2 items-center col-span-2 cursor-pointer w-fit"
                onClick={() => {
                  setValue("features", [
                    ...getValues("features"),
                    { name: "", value: "" },
                  ]);
                  setFlag(!flag);
                }}
              >
                <span className="p-[7px] text-white bg-[#004B8F] rounded-full">
                  <AddOutlinedIcon />
                </span>
                <span className="text-[#004B8F] font-bold">
                  افزودن ویژگی جدید
                </span>
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="senf" className="block text-sm font-bold">
                  دسته بندی محصول
                </label>
                <div className="relative z-50">
                  <select
                    name=""
                    id="senf"
                    className="bg-transparent border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 appearance-none"
                    {...register("senf", { required: true })}
                    onChange={(e) => senfChangeHandler(e.target.value)}
                  >
                    <option value=""> دسته بندی را انتخاب کنید</option>
                    {isGetAsnafPending && (
                      <option value="" className="text-black">
                        در حال دریافت دسته بندی ها ...
                      </option>
                    )}
                    {asnaf?.length || isGetAsnafPending ? (
                      asnaf?.map((senf) => (
                        <option key={senf.id} value={senf.id}>
                          {senf.name}
                        </option>
                      ))
                    ) : (
                      <option value="" className="text-black">
                        دسته بندی وجود ندارد.
                      </option>
                    )}
                  </select>
                  {errors.senf?.type === "required" && (
                    <p className="text-red-500 text-xs mr-2">
                      انتخاب دسته بندی اجباری است
                    </p>
                  )}
                  <label
                    htmlFor="senf"
                    className="absolute left-2 top-0.5 text-[#4b4b4b] -z-[1]"
                  >
                    <KeyboardArrowDownOutlinedIcon fontSize="large" />
                  </label>
                </div>
                {/* {errors.senf?.type === "required" && (
                <p className="text-red-500 text-xs mr-2">
                        نام ویژگی اجباری است
                </p>
              )} */}
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label
                  htmlFor="subcategory"
                  className="block text-sm font-bold"
                >
                  زیردسته (اجباری)
                </label>
                <div className="relative z-50">
                  <select
                    name=""
                    id="subcategory"
                    className="bg-transparent border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 appearance-none"
                    {...register("subcategory", { required: true })}
                  >
                    <option value="">زیردسته را انتخاب کنید</option>
                    {isGetSenfSubcategoriesPending && getValues("senf") && (
                      <option value="" className="text-black">
                        در حال دریافت زیردسته ها ...
                      </option>
                    )}
                    {senfSelectBoxValue ? (
                      senfSubcategories?.body?.length ||
                      isGetSenfSubcategoriesPending ? (
                        senfSubcategories?.body?.map((subcategory) => (
                          <option
                            key={subcategory.id}
                            value={subcategory.id}
                            className="text-black"
                          >
                            {subcategory.name}
                          </option>
                        ))
                      ) : (
                        <option value="" className="text-black">
                          زیردسته وجود ندارد.
                        </option>
                      )
                    ) : (
                      <option value="">ابتدا دسته بندی را انتخاب کنید</option>
                    )}
                  </select>
                  {errors.subcategory?.type === "required" && (
                    <p className="text-red-500 text-xs mr-2">
                      انتخاب زیردسته اجباری است
                    </p>
                  )}
                  <label
                    htmlFor="senf"
                    className="absolute left-2 top-0.5 text-[#4b4b4b] -z-[1]"
                  >
                    <KeyboardArrowDownOutlinedIcon fontSize="large" />
                  </label>
                </div>
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="count" className="block text-sm font-bold">
                  تعداد محصول
                </label>
                <input
                  id="count"
                  type="number"
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                  {...register("count", { required: true })}
                />
                {errors.count?.type === "required" && (
                  <p className="text-red-500 text-xs mr-2">
                    تعداد محصول اجباری است
                  </p>
                )}
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="stock_sync_percent" className="block text-sm font-bold">
                  درصد موجودی کارآمد
                </label>
                <input
                  id="stock_sync_percent"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 dir-ltr"
                  {...register("stock_sync_percent", {
                    required: true,
                    min: 1,
                    max: 100,
                    valueAsNumber: true,
                  })}
                />
                <p className="text-xs text-gray-500">
                  هنگام همگام‌سازی از انبارها؛ پیش‌فرض ۱۰۰٪ (مثلاً ۴۰ یعنی ۴۰٪ جمع انبارها)
                </p>
              </div>
              <div className="space-y-2 col-span-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 shrink-0"
                    {...register("customer_class_discount_eligible")}
                    defaultChecked={productData.customer_class_discount_eligible !== false}
                  />
                  <span>
                    <span className="block text-sm font-bold">مشمول تخفیف کلاس مشتری</span>
                    <span className="text-xs text-gray-500">
                      اگر غیرفعال باشد، برای کاربران دارای کلاس مشتری (مثل عمده‌فروش) درصد تخفیف کلاس روی این
                      محصول اعمال نمی‌شود؛ تخفیف جشنواره و قیمت ویژه محصول همچنان می‌تواند برقرار باشد.
                    </span>
                  </span>
                </label>
              </div>
              <div className="space-y-2 col-span-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 shrink-0"
                    {...register("is_refrigerated")}
                  />
                  <span>
                    <span className="block text-sm font-bold">کالای یخچالی</span>
                    <span className="text-xs text-gray-500">
                      فقط به شهرهای تعریف‌شده در بخش «ارسال کالای یخچالی» (صفحه هزینه پست) قابل
                      ارسال است.
                    </span>
                  </span>
                </label>
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="weight_kg" className="block text-sm font-bold">
                  وزن (کیلوگرم)
                </label>
                <input
                  id="weight_kg"
                  type="number"
                  step="0.001"
                  min="0"
                  placeholder="مثلاً 0.200"
                  className="border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300"
                  {...register("weight_kg", {
                    required: true,
                    min: 0,
                    setValueAs: (v) => {
                      if (v === "" || v === null) return v;
                      const n = Number(v);
                      if (!Number.isFinite(n) || n < 0) return 0;
                      return Math.round(n * 1000) / 1000;
                    },
                  })}
                />
                <p className="text-xs text-gray-500 mr-1">تا ۳ رقم اعشار — مثلاً 0.200 یعنی ۲۰۰ گرم</p>
                {errors.weight_kg?.type === "required" && (
                  <p className="text-red-500 text-xs mr-2">وزن محصول اجباری است</p>
                )}
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label htmlFor="brand_id" className="block text-sm font-bold">
                  برند (اختیاری)
                </label>
                <div className="relative z-50">
                  <select
                    id="brand_id"
                    className="bg-transparent border rounded-full px-3 py-2 w-full text-sm text-gray-700 outline-gray-300 appearance-none"
                    {...register("brand_id")}
                  >
                    <option value="">بدون برند</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={String(brand.id)}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                  <label
                    htmlFor="brand_id"
                    className="absolute left-2 top-0.5 text-[#4b4b4b] -z-[1] pointer-events-none"
                  >
                    <KeyboardArrowDownOutlinedIcon fontSize="large" />
                  </label>
                </div>
              </div>
              <div className="space-y-2 col-span-2">
                <label
                  htmlFor="description"
                  className="block text-sm font-bold"
                >
                  توضیحات محصول
                </label>
                <TiptapEditor
                  content={productData?.description}
                  onChange={(content) => {
                    setProductDescription(content);
                    content?.length >= 8
                      ? setIsProductDescriptionErrorShow(false)
                      : setIsProductDescriptionErrorShow(true);
                  }}
                />
                {isProductDescriptionErrorShow && (
                  <p className="text-red-500 text-xs mr-2">
                    توضیحات محصول اجباری است
                  </p>
                )}
              </div>

              <div className="col-span-2">
                <button
                  className="bg-[#CA8549] text-white rounded-full py-2 w-3/4 md:w-2/4 block mx-auto mt-16"
                  onClick={() => {
                    productImages.length
                      ? setIsProductImagesErrorShow(false)
                      : setIsProductImagesErrorShow(true);

                    productDescription?.length >= 8
                      ? setIsProductDescriptionErrorShow(false)
                      : setIsProductDescriptionErrorShow(true);
                  }}
                >
                  ویرایش محصول
                </button>
              </div>
            </form>
          </div>
        </div>
  );

  return (
    <>
      {isLoading && <Loader />}
      {asPage ? (
        <AdminPageShell
          title={`ویرایش محصول: ${productData.name || ""}`}
          actions={
            <Link href="/p-admin/products" className="admin-btn-secondary">
              بازگشت به لیست
            </Link>
          }
        >
          {formPanel}
        </AdminPageShell>
      ) : (
        <div className="fixed w-full h-[100vh] flex justify-center top-0 left-0 bg-black bg-opacity-30 z-50">
          {formPanel}
        </div>
      )}
    </>
  );
}

export default EditProductModal;
