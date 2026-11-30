"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Search, Heart, ShoppingBag, X, User } from "lucide-react";
import { useShop } from "@/app/store/context";
import { parseVariantGroups } from "@/lib/arabicSearchEngine";

interface VariantOption {
  id: string;
  value: string;
  price?: number;
  stock?: number;
}

interface VariantGroup {
  id: string;
  title: string;
  type: "select" | "text";
  options: VariantOption[];
  allowPrice?: boolean;
  allowStock?: boolean;
}

interface Category {
  id: string;
  title: string;
  logo_url: string | null;
}

interface SearchResult {
  id: string;
  title: string;
  price: number;
  discount_price: number | null;
  images: string[] | null;
  variantGroups?: VariantGroup[];
}

type NavbarProps = {
  lang?: "en" | "ar";
  storeId?: string;
  storeName?: string;
  storeSlug?: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  promoText?: string | null;
  popularSearches?: string[];
  recommendedProducts?: { id: string; title: string }[];
  isMini?: boolean;
  transparentOnTop?: boolean;
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function getVariantDisplayText(
  variantGroups: VariantGroup[] | undefined,
): string {
  if (!variantGroups || variantGroups.length === 0) return "";
  const texts: string[] = [];
  for (const group of variantGroups) {
    if (group.type === "text") {
      for (const option of group.options) {
        if (option.value) texts.push(option.value);
      }
    }
  }
  return texts.join(" • ");
}

// How many categories to show inline before collapsing to "Shop All"
const MAX_INLINE_CATS = 5;

export default function Navbar({
  lang = "ar",
  storeId,
  storeName = "Store",
  storeSlug = "",
  logoUrl,
  primaryColor,
  popularSearches = [],
  promoText = "",
  recommendedProducts,
  isMini = false,
  transparentOnTop = false,
}: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  const { cartCount, favCount } = useShop();
  const router = useRouter();
  const pathname = usePathname();

  const isHomePage =
    pathname === "/" ||
    (storeSlug !== "" && pathname === `/${storeSlug}`) ||
    (storeSlug !== "" && pathname === `/store/${storeSlug}`);

  const isTransparent = transparentOnTop && isHomePage;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const isRTL = lang === "ar";

  useEffect(() => {
    const handleScroll = () => {
      const threshold = isTransparent ? 40 : 10;
      setIsScrolled(window.scrollY > threshold);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isTransparent]);

  useEffect(() => {
    const handleOpenSearch = () => setSearchOpen(true);
    window.addEventListener("open-search-modal", handleOpenSearch);
    return () =>
      window.removeEventListener("open-search-modal", handleOpenSearch);
  }, []);

  useEffect(() => {
    async function fetchNavbarCategories() {
      if (!storeId || isMini) {
        setLoadingCategories(false);
        return;
      }
      try {
        const res = await fetch(
          `/api/categories?store_id=${storeId}&lang=${lang}`,
        );
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        const list = data?.data || data?.categories || data || [];
        setCategories(Array.isArray(list) ? list : []);
      } catch {
        setCategories([]);
      } finally {
        setLoadingCategories(false);
      }
    }
    fetchNavbarCategories();
  }, [storeId, lang, isMini]);

  useEffect(() => {
    if (!searchOpen) return;
    if (searchQuery.trim() === "") {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    if (!storeId) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(searchQuery.trim())}&store_id=${storeId}`,
        );
        if (res.ok) {
          const json = await res.json();
          const results = json.data || [];
          const processedResults = results.map((product: any) => ({
            ...product,
            variantGroups: parseVariantGroups(product.variantGroups),
          }));
          setSearchResults(processedResults);
        } else {
          setSearchResults([]);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen, storeId]);

  useEffect(() => {
    document.body.style.overflow = searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen]);

  const t = {
    search: isRTL ? "ابحث عن المنتجات..." : "Search products...",
    noResults: isRTL ? "لا توجد نتائج" : "No results",
    favorites: isRTL ? "المفضلة" : "Favorites",
    cart: isRTL ? "السلة" : "Cart",
    shopAll: isRTL ? "تسوق الكل" : "Shop All",
    profile: isRTL ? "الحساب" : "Profile",
    popularSearches: isRTL ? "عمليات بحث شائعة" : "Popular Searches",
    recommended: isRTL ? "مقترحات لك" : "Recommended",
    tryAnother: isRTL
      ? "لم نجد نتائج مطابقة. جرب بحث آخر أو تحقق من الكلمات المفتاحية."
      : "No results found. Try another search.",
  };

  const hasPopularSearches = popularSearches.length > 0;
  const hasRecommended = recommendedProducts && recommendedProducts.length > 0;
  const hasEmptyStateContent = hasPopularSearches || hasRecommended;

  // Categories to show inline — full title, no truncation
  const inlineCats = categories.slice(0, MAX_INLINE_CATS);
  const hasOverflow = categories.length > MAX_INLINE_CATS;

  return (
    <>
      {/* TOP PROMO BAR */}
      {promoText && promoText.trim() !== "" && (
        <div
          dir={dir}
          className="w-full bg-brand-primary text-white text-center py-2.5 px-4 text-[13px] sm:text-sm tracking-wide font-medium relative z-[51]"
        >
          {promoText}
        </div>
      )}

      {/* HEADER */}
      <header
        dir={dir}
        className={`z-50 w-full transition-all duration-300 ease-in-out ${
          isMini
            ? "sticky top-0"
            : isTransparent
              ? `fixed left-0 right-0 ${
                  !isScrolled && promoText && promoText.trim() !== ""
                    ? "top-[40px]"
                    : "top-0"
                }`
              : "relative md:sticky md:top-0"
        } ${
          isScrolled
            ? "bg-white/95 backdrop-blur-lg shadow-sm border-b border-gray-200/50"
            : isTransparent
              ? "bg-transparent border-b border-transparent"
              : "bg-white/95 backdrop-blur-sm border-b border-gray-100"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-14 gap-6 md:gap-10">
            {/* ── Logo (fixed width, never shrinks) ── */}
            <Link
              href="/"
              className="flex items-center gap-2 group transition-opacity hover:opacity-90 flex-shrink-0"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-7 md:h-10 w-auto max-w-[120px] md:max-w-[180px] object-contain transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div
                  className="flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm transition-transform duration-300 group-hover:scale-105"
                  style={{ backgroundColor: primaryColor || "#111827" }}
                >
                  {storeName.charAt(0).toUpperCase()}
                </div>
              )}
            </Link>

            {/* ── Category Nav (flex-1, left-aligned, no truncation) ── */}
            {!isMini && (
              <nav className="hidden md:flex items-center gap-5 lg:gap-7 flex-1 min-w-0">
                {loadingCategories ? (
                  // Skeleton
                  Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-20 h-4 animate-pulse rounded-md flex-shrink-0 ${
                        isScrolled || !isTransparent
                          ? "bg-gray-100"
                          : "bg-white/20"
                      }`}
                    />
                  ))
                ) : (
                  <>
                    {inlineCats.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${encodeURIComponent(cat.title)}?lang=${lang}`}
                        className={`text-[15px] font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                          isScrolled || !isTransparent
                            ? "text-gray-800 hover:text-brand-primary"
                            : "text-white hover:text-white/80"
                        }`}
                      >
                        {cat.title}
                      </Link>
                    ))}

                    {hasOverflow && (
                      <Link
                        href="/categories"
                        className={`text-[15px] font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                          isScrolled || !isTransparent
                            ? "text-gray-500 hover:text-gray-900"
                            : "text-white/80 hover:text-white"
                        }`}
                      >
                        {t.shopAll}
                      </Link>
                    )}
                  </>
                )}
              </nav>
            )}

            {/* Spacer - mobile only */}
            <div className="flex-1 md:hidden" />

            {/* ── Action Icons (pushed to end) ── */}
            <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
              <button
                onClick={() => setSearchOpen(true)}
                className={`hidden md:flex transition-all duration-200 hover:scale-110 active:scale-95 ${
                  isScrolled || !isTransparent
                    ? "text-gray-700 hover:text-brand-primary"
                    : "text-white hover:text-white/80"
                }`}
                aria-label={t.search}
              >
                <Search className="w-[22px] h-[22px] md:w-[24px] md:h-[24px] stroke-[1.5]" />
              </button>

              {/* Profile */}
              {!isMini && (
                <Link
                  href="/profile"
                  className={`hidden md:flex transition-all duration-200 hover:scale-110 active:scale-95 ${
                    isScrolled || !isTransparent
                      ? "text-gray-700 hover:text-brand-primary"
                      : "text-white hover:text-white/80"
                  }`}
                  aria-label={t.profile}
                >
                  <User className="w-[22px] h-[22px] md:w-[24px] md:h-[24px] stroke-[1.5]" />
                </Link>
              )}

              {/* Favorites */}
              <Link
                href="/favorites"
                className={`relative flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 ${
                  isScrolled || !isTransparent
                    ? "text-gray-700 hover:text-brand-primary"
                    : "text-white hover:text-white/80"
                }`}
                aria-label={t.favorites}
              >
                <Heart className="w-[21px] h-[21px] md:w-[24px] md:h-[24px] stroke-[1.5]" />
                {favCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[19px] h-[19px] flex items-center justify-center px-1 text-[10px] font-bold bg-[#F45151] text-white rounded-full ring-2 ring-white shadow-sm">
                    {favCount > 99 ? "99+" : favCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link
                href="/cart"
                className={`relative flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 ${
                  isScrolled || !isTransparent
                    ? "text-gray-700 hover:text-brand-primary"
                    : "text-white hover:text-white/80"
                }`}
                aria-label={t.cart}
              >
                <ShoppingBag className="w-[20px] h-[20px] md:w-[23px] md:h-[23px] stroke-[1.5]" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[19px] h-[19px] flex items-center justify-center px-1 text-[10px] font-bold bg-[#F45151] text-white rounded-full ring-2 ring-white shadow-sm">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* SEARCH MODAL */}
      {searchOpen && (
        <div
          dir={dir}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[5vh] md:pt-[10vh] px-4 bg-zinc-900/60 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="relative bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="flex items-center px-4 py-3 border-b border-gray-100">
              <Search className="w-5 h-5 text-gray-400 stroke-[2]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search}
                className="flex-1 bg-transparent px-4 py-2.5 text-base md:text-lg outline-none placeholder:text-gray-400 text-gray-900"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Results Area */}
            <div className="p-4 bg-gray-50/50 min-h-[200px] max-h-[500px] overflow-y-auto">
              {searchQuery.trim() === "" ? (
                hasEmptyStateContent ? (
                  <div className="space-y-4">
                    {hasPopularSearches && (
                      <div>
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                          {t.popularSearches}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {popularSearches.map((term, i) => (
                            <button
                              key={i}
                              onClick={() => setSearchQuery(term)}
                              className="px-3.5 py-1.5 bg-white border border-gray-200 rounded-full text-[13px] hover:border-gray-400 text-gray-700 transition-colors shadow-sm"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {hasRecommended && (
                      <div>
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                          {t.recommended}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {recommendedProducts!.map((product) => (
                            <button
                              key={product.id}
                              onClick={() => setSearchQuery(product.title)}
                              className="px-3.5 py-1.5 bg-white border border-gray-200 rounded-full text-[13px] hover:border-gray-400 text-gray-700 transition-colors shadow-sm"
                            >
                              {product.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[120px] gap-2 opacity-60">
                    <Search className="w-8 h-8 text-gray-300 stroke-[1.5]" />
                    <span className="text-sm text-gray-500">{t.search}</span>
                  </div>
                )
              ) : searchLoading ? (
                <div className="flex items-center justify-center h-[120px]">
                  <div className="w-5 h-5 border-2 border-gray-200 border-t-brand-primary rounded-full animate-spin" />
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-0.5">
                  {searchResults.map((product) => {
                    const hasDiscount =
                      product.discount_price != null &&
                      product.discount_price > 0 &&
                      product.discount_price < product.price;
                    const displayPrice = hasDiscount
                      ? formatPrice(product.discount_price ?? product.price)
                      : formatPrice(product.price);
                    const variantText = getVariantDisplayText(
                      product.variantGroups,
                    );
                    return (
                      <Link
                        key={product.id}
                        href={`/product/${encodeURIComponent(product.title)}?lang=${lang}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-100 transition-colors"
                      >
                        {product.images && product.images.length > 0 && (
                          <img
                            src={product.images[0]}
                            alt={product.title}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-gray-100"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm md:text-base font-medium text-gray-900 truncate">
                            {product.title}
                          </p>
                          {variantText && (
                            <p className="text-xs text-gray-500 truncate mt-0.5">
                              {variantText}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-0.5">
                            <p className="text-sm md:text-base font-medium text-[rgb(var(--color-brand-primary))]">
                              {displayPrice}
                            </p>
                            {hasDiscount && (
                              <p className="text-xs md:text-sm font-medium text-gray-400 line-through">
                                {formatPrice(product.price)}
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[160px] text-center">
                  <p className="text-sm text-gray-600 mb-1">{t.noResults}</p>
                  <p className="text-xs text-gray-500">{t.tryAnother}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
