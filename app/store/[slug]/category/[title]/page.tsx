import { supabaseAdmin } from "@/lib/supabase/server";
import CategoryPageClient from "./CategoryPageClient";
import { getCachedStoreData } from "@/lib/store-queries";
import { redirect } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: { slug: string; title: string };
}) {
  const categoryTitle = decodeURIComponent(params.title).trim();
  const data = await getCachedStoreData(params.slug);
  const store = Array.isArray(data?.store) ? data.store[0] : data?.store || {};
  const settings = Array.isArray(data?.settings)
    ? data.settings[0]
    : data?.settings || {};
  const storeName = store.store_name || "";
  const logoUrl = settings?.logo_url || "";

  return {
    title: categoryTitle,
    icons: logoUrl ? { icon: logoUrl, apple: logoUrl } : undefined,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: { slug: string; title: string };
  searchParams: { lang?: string };
}) {
  const slug = params.slug;
  const categoryTitle = decodeURIComponent(params.title).trim();
  const lang = searchParams.lang === "en" ? "en" : "ar";
  console.log("🔍 CategoryPage params:", {
    slug,
    categoryTitle,
    lang,
    rawParams: params,
    rawSearchParams: searchParams,
  });
  // fetch الـ store
  const { data: store } = await supabaseAdmin
    .from("stores")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (!store) return <div>Store not found</div>;

  // fetch الـ category
  const { data: category } = await supabaseAdmin
    .from("categories")
    .select("id, title, logo_url, parent_id")
    .ilike("title", categoryTitle)
    .eq("store_id", store.id)
    .maybeSingle();

  if (!category) return <div>Category not found</div>;
  if (!category.parent_id) {
    const { count } = await supabaseAdmin
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("parent_id", category.id);

    if (count && count > 0) {
      redirect(
        `/${slug}/categories/${encodeURIComponent(category.title)}?lang=${lang}`,
      );
    }
    // standalone → ما في redirect، كمّل عادي
  }

  // fetch الـ products
  const { data: products } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("category_id", category.id)
    .eq("is_active", true);

  const initialData = {
    id: category.id,
    title: category.title,
    banner_url: category.logo_url,
    products: products || [],
  };

  return (
    <CategoryPageClient
      initialData={initialData}
      slug={slug}
      title={categoryTitle}
      lang={lang}
    />
  );
}
