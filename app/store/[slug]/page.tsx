export const revalidate = 0;

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCachedStoreData } from "@/lib/store-queries";
import { supabaseAdmin } from "@/lib/supabase/server";

// Starter Plan Components
import HeroSection from "./components/landing/Hero";
import CategorySection from "./components/landing/CategorySection";
import Testimonial from "./components/landing/Testimonial";
import Sections from "./components/landing/Sections";
import Features from "./components/landing/Features";

// Mini Plan Components
import MiniCatalogue from "./Minicatalogue";

export default async function StorePage({
  params,
}: {
  params: { slug: string };
}) {
  const data = await getCachedStoreData(params.slug);
  if (!data) return notFound();

  const { store, settings } = data;

  // Defensive check: Unwrap array if Supabase returned multiple rows
  const actualStore = Array.isArray(store) ? store[0] : store || {};
  const actualSettings = Array.isArray(settings) ? settings[0] : settings || {};

  const lang = (actualStore as { language?: "en" | "ar" }).language || "en";
  const planType = (actualStore as { plan_type?: string }).plan_type;

  // Default to Starter if undefined, but preserve original for debugging
  const activePlan = planType || "Starter";

  // Cast settings to any to bypass the restricted type inference
  const storeSettings = actualSettings as any;
  const { data: heroSection } = await supabaseAdmin
    .from("store_sections")
    .select("variant, config")
    .eq("store_id", actualStore.id)
    .eq("section_type", "hero")
    .eq("is_active", true)
    .single();

  const { data: heroBanners } = await supabaseAdmin
    .from("hero_banners")
    .select("id, image, mobile_image, title, subtitle, active, order")
    .eq("store_id", actualStore.id)
    .eq("active", true)
    .order("order", { ascending: true });

  const { data: categoriesRaw } = await supabaseAdmin
    .from("categories")
    .select("id, title, logo_url, parent_id, display_order, products(id)")
    .eq("store_id", actualStore.id)
    .order("display_order", { ascending: true });

  const categories = (categoriesRaw || [])
    .map((cat: any) => {
      const hasChildren =
        categoriesRaw?.some((c: any) => c.parent_id === cat.id) ?? false;
      return {
        id: cat.id,
        title: cat.title,
        logo_url: cat.logo_url ?? null,
        parent_id: cat.parent_id ?? null,
        has_children: hasChildren,
      };
    })
    .filter((c: any) => !c.parent_id);
  // ===== MINI PLAN =====
  // Use case-insensitive check to prevent mismatch errors
  if (String(activePlan).toLowerCase() === "mini") {
    const { data: products, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("store_id", (actualStore as any).id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("❌ [page.tsx] Error fetching products:", error);
    }

    return (
      <MiniCatalogue
        storeId={(actualStore as any).id}
        storeSlug={params.slug}
        storeName={(actualStore as any).store_name || "Store"}
        storeDescription={storeSettings?.description}
        logoUrl={storeSettings?.logo_url}
        coverImage={
          storeSettings?.cover_image_url ||
          storeSettings?.cover_url ||
          storeSettings?.banner_url ||
          storeSettings?.image_url
        }
        instagram={storeSettings?.instagram_url}
        facebook={storeSettings?.facebook_url}
        tiktok={storeSettings?.tiktok_url}
        whatsapp={storeSettings?.whatsapp_number}
        twitter={storeSettings?.twitter_url}
        snapchat={storeSettings?.snapchat_url}
        lang={lang}
        products={products || []}
      />
    );
  }

  // ===== STARTER PLAN (DEFAULT) =====
  return (
    <main className="min-h-screen bg-brand-white flex flex-col gap-10 pb-16 relative">
      <div className="w-full">
        <HeroSection
          banners={heroBanners || []}
          variant={heroSection?.variant || "carousel"}
          lang={lang}
        />{" "}
      </div>

      <CategorySection
        storeId={(actualStore as any).id}
        lang={lang}
        displayStyle={
          storeSettings?.category_display_style ||
          (actualStore as any)?.category_display_style ||
          "grid"
        }
        initialCategories={categories}
      />
      <div className="w-full flex flex-col gap-10">
        <Suspense
          fallback={
            <div className="h-64 w-full animate-pulse bg-gray-100 rounded-lg" />
          }
        >
          <Sections
            storeId={(actualStore as any).id}
            storeSlug={params.slug}
            lang={lang}
          />
        </Suspense>
        <Features storeSlug={params.slug} lang={lang} />
        <Testimonial lang={lang} storeSlug={params.slug} />
      </div>
    </main>
  );
}
