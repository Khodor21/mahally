"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  CheckCircle2,
  ShoppingBag,
  CreditCard,
  Minus,
  Plus,
  ChevronRight,
  X,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  BookText,
  Star,
  Gift,
} from "lucide-react";
import { useShop } from "@/app/store/context";
import ShareIcons from "./components/ShareIcons";
import FavoriteToast from "./components/FavoriteToast";

// --- Types & Interfaces ---
export interface VariantOption {
  id: string;
  value: string;
  price?: number;
  stock?: number;
  meta?: {
    hex?: string;
  };
}

export interface VariantGroup {
  id: string;
  title: string;
  type: "select" | "text" | "color" | "size";
  allowPrice: boolean;
  allowStock: boolean;
  options: VariantOption[];
}

export interface SelectedVariants {
  [groupId: string]: VariantOption;
}

export interface ProductReview {
  name: string;
  gender: string;
  start: number;
  comment: string;
}

export interface Product {
  id: string | number;
  title: string;
  description?: string;
  price?: number | string;
  discount_price?: number | string | null;
  stock?: number;
  images?: string[];
  categories?: { title: string };
  variantGroups?: string | VariantGroup[];
  preorder_enabled?: boolean;
  preorder_label?: string | null;
  gift?: boolean;
  review?: ProductReview | null;
}

export type ProductClientUIProps = {
  product: Product;
  storeSlug: string;
  lang?: "ar" | "en";
  children?: React.ReactNode;
};

// --- Utility Functions & Hooks ---
function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function calculateDiscount(original: number, discounted: number): number {
  if (original === 0) return 0;
  return Math.round(((original - discounted) / original) * 100);
}

function useAddedFlash(duration = 5000): [boolean, (val: boolean) => void] {
  const [added, setAddedRaw] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setAdded = (val: boolean) => {
    if (val) {
      setAddedRaw(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setAddedRaw(false);
      }, duration);
    } else {
      setAddedRaw(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return [added, setAdded];
}

// --- Main Component ---
export default function ProductClientUI({
  product,
  storeSlug,
  lang = "ar",
  children,
}: ProductClientUIProps) {
  const router = useRouter();
  const {
    addToCart,
    toggleFavorite,
    isFavorite,
    cartItems,
    updateCartQty,
    removeFromCart,
    setGiftOrder,
  } = useShop();
  const dir = lang === "ar" ? "rtl" : "ltr";

  const t = {
    ar: {
      home: "الرئيسية",
      products: "جميع المنتجات",
      category: "تصنيف المنتج",
      stock: "متوفر في المخزون",
      quantity: "الكمية",
      total: "الإجمالي",
      addToCart: "إضافة للسلة",
      buyNow: "اشتري الآن",
      details: "تفاصيل المنتج",
      reviews: "تقييمات المنتج",
      noDescription: "لا يوجد وصف متاح.",
      noReviews: "لا توجد تقييمات حتى الآن.",
      shareText: "تفقد هذا المنتج:",
      copied: "تم نسخ رابط المنتج!",
      addedToCart: "تمت الإضافة إلى سلة التسوق",
      checkout: "اتمام الطلب",
      cart: "عرض السلة",
      options: "الخيارات المتاحة",
      selectOption: "اختر الخيار",
      maxStockReached: "تم الوصول للحد الأقصى للمخزون المتوفر",
      addedToFav: "تمت الإضافة للمفضلة",
      removedFromFav: "تم الإزالة من المفضلة",
      sale: "خصم",
      outOfStock: "غير متوفر حالياً",
      preorder: product.preorder_label || "طلب مسبق",
    },
    en: {
      home: "Home",
      products: "Products",
      category: "Product Category",
      stock: "In Stock",
      quantity: "Quantity",
      total: "Total",
      addToCart: "Add To Cart",
      buyNow: "Buy Now",
      details: "Product Details",
      reviews: "Product Reviews",
      noDescription: "No description available.",
      noReviews: "No reviews yet.",
      shareText: "Check out this product:",
      copied: "Product URL copied!",
      addedToCart: "Added to cart",
      checkout: "Checkout",
      cart: "View Cart",
      options: "Available Options",
      selectOption: "Select option",
      maxStockReached: "Max available stock reached",
      addedToFav: "Added to favorites",
      removedFromFav: "Removed from favorites",
      sale: "Sale",
      outOfStock: "Out of stock",
      preorder: product.preorder_label || "طلب مسبق",
    },
  }[lang];

  const images = product.images?.length ? product.images : ["/placeholder.jpg"];
  const hasMultipleImages = images.length > 1;

  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("details");

  // --- Variant Groups Logic ---
  const variantGroups: VariantGroup[] = useMemo(() => {
    if (!product.variantGroups) return [];
    if (typeof product.variantGroups === "string") {
      try {
        return JSON.parse(product.variantGroups) as VariantGroup[];
      } catch (err) {
        console.error("Failed to parse variantGroups JSON", err);
        return [];
      }
    }
    return product.variantGroups as VariantGroup[];
  }, [product.variantGroups]);

  // Track selected option for each variant group
  const [selectedVariants, setSelectedVariants] = useState<SelectedVariants>(
    {},
  );
  // after selectedVariants state
  const [showSizeCalc, setShowSizeCalc] = useState(false);
  const [calcHeight, setCalcHeight] = useState("");
  const [calcWeight, setCalcWeight] = useState("");
  const [calcFit, setCalcFit] = useState<"regular" | "relaxed" | "slim">(
    "regular",
  );

  const recommendedSize = useMemo(() => {
    const h = parseFloat(calcHeight);
    const w = parseFloat(calcWeight);
    if (!h || !w || h < 100 || w < 30) return null;
    const bmi = w / (h / 100) ** 2;
    const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
    let idx =
      bmi < 18.5
        ? 0
        : bmi < 21
          ? 1
          : bmi < 24
            ? 2
            : bmi < 27
              ? 3
              : bmi < 31
                ? 4
                : 5;
    if (calcFit === "relaxed" && idx < 5) idx++;
    if (calcFit === "slim" && idx > 0) idx--;
    return sizes[idx];
  }, [calcHeight, calcWeight, calcFit]);

  // Initialize: prefer first in-stock option per group
  useEffect(() => {
    const initialSelected: SelectedVariants = {};
    variantGroups.forEach((group) => {
      const firstAvailable =
        group.options.find((o) => !group.allowStock || (o.stock ?? 0) > 0) ||
        group.options[0];
      if (firstAvailable) {
        initialSelected[group.id] = firstAvailable;
      }
    });
    setSelectedVariants(initialSelected);
  }, [variantGroups]);

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useAddedFlash(5000);
  const [progress, setProgress] = useState(100);

  const [stockWarning, setStockWarning] = useAddedFlash(4000);
  const [stockWarningProgress, setStockWarningProgress] = useState(100);

  const [favToast, setFavToast] = useState(false);
  const [favAction, setFavAction] = useState<"added" | "removed">("added");
  const [favProgress, setFavProgress] = useState(100);

  const productId = String(product.id);
  const favorited = isFavorite(productId);

  // --- SAFE PRICING LOGIC ---
  const basePriceNum = Number(product.price || 0);
  const discountPriceNum = Number(product.discount_price || 0);

  const hasBaseDiscount =
    discountPriceNum > 0 && discountPriceNum < basePriceNum;

  const calculatePrice = (): number => {
    let totalPrice = hasBaseDiscount ? discountPriceNum : basePriceNum;
    variantGroups.forEach((group) => {
      const variantPrice = selectedVariants[group.id]?.price;
      if (group.allowPrice && variantPrice !== undefined) {
        totalPrice = Number(variantPrice);
      }
    });
    return totalPrice;
  };

  const calculateStock = (): number => {
    const stockTrackingGroups = variantGroups.filter((g) => g.allowStock);
    if (stockTrackingGroups.length === 0) {
      return Number(product.stock || 0);
    }
    let minStock = Number(product.stock) || 99999;
    stockTrackingGroups.forEach((group) => {
      const selectedOption = selectedVariants[group.id];
      if (selectedOption?.stock !== undefined) {
        minStock = Math.min(minStock, Number(selectedOption.stock));
      }
    });
    return minStock === 99999 ? Number(product.stock || 0) : minStock;
  };

  const activePrice = calculatePrice();
  const activeStock = calculateStock();

  const hasVariantPriceOverride = useMemo(() => {
    return variantGroups.some(
      (group) =>
        group.allowPrice && selectedVariants[group.id]?.price !== undefined,
    );
  }, [variantGroups, selectedVariants]);

  const showDiscountUI = hasBaseDiscount && !hasVariantPriceOverride;
  const discountPercent = showDiscountUI
    ? calculateDiscount(basePriceNum, discountPriceNum)
    : 0;
  function makeCartKey(
    productId: string,
    variantSelections?: Record<
      string,
      { id: string; value: string; stock?: number }
    >,
  ): string {
    if (!variantSelections || Object.keys(variantSelections).length === 0)
      return productId;
    const sorted = Object.entries(variantSelections)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([gId, opt]) => `${gId}:${opt.id}`)
      .join("|");
    return `${productId}__${sorted}`;
  }

  const variantDescription = variantGroups
    .map(
      (group) =>
        `${group.title}: ${selectedVariants[group.id]?.value || "N/A"}`,
    )
    .join(", ");

  const variantSelectionsForCart = useMemo(() => {
    if (Object.keys(selectedVariants).length === 0) return undefined;
    return Object.entries(selectedVariants).reduce(
      (acc, [groupId, option]) => {
        acc[groupId] = {
          id: option.id,
          value: option.value,
          stock: option.stock,
        };
        return acc;
      },
      {} as Record<string, any>,
    );
  }, [selectedVariants]);
  const cartKey = useMemo(
    () => makeCartKey(productId, variantSelectionsForCart),
    [productId, variantSelectionsForCart],
  );
  useEffect(() => {
    setQuantity(1);
  }, [cartKey]);
  const existingCartQty = useMemo(() => {
    if (!cartItems || !Array.isArray(cartItems)) return 0;
    const item = cartItems.find((i) => i.cartKey === cartKey);
    return item ? item.qty : 0;
  }, [cartItems, cartKey]);

  useEffect(() => {
    if (existingCartQty > 0) {
      setQuantity(existingCartQty);
    } else {
      setQuantity(1);
    }
  }, [existingCartQty]);
  const normalizedProduct = {
    ...product,
    id: productId,
    quantity: quantity,
    price: activePrice,
    variantDescription: variantDescription || undefined,
    image: images[0],
    discount_price:
      product.discount_price != null
        ? Number(product.discount_price)
        : undefined,
  };

  // --- Handlers ---
  const increment = () => {
    setQuantity((prev) => {
      const newQty = Math.min(prev + 1, activeStock);
      if (existingCartQty > 0) updateCartQty(cartKey, newQty);
      return newQty;
    });
  };

  const decrement = () => {
    setQuantity((prev) => {
      const newQty = Math.max(prev - 1, 0);
      if (existingCartQty > 0) {
        if (newQty === 0) removeFromCart(cartKey);
        else updateCartQty(cartKey, newQty);
      }
      return newQty;
    });
  };

  useEffect(() => {
    if (existingCartQty === 0 && quantity > activeStock && activeStock > 0) {
      setQuantity(Math.max(1, activeStock));
    }
  }, [activeStock, existingCartQty, quantity]);

  const canPreorder = product.preorder_enabled === true && activeStock < 1;

  const isStockLimitReached = () => {
    if (canPreorder) return false;
    if (existingCartQty === 0) {
      return quantity > activeStock;
    }
    return false;
  };

  const isActionDisabled =
    (activeStock < 1 && !canPreorder) || isStockLimitReached();
  const isAtMaxQty = activeStock > 0 && quantity >= activeStock;

  // Label for the active stock source (variant option value or null)
  const activeStockVariantLabel: { title: string; value: string } | null =
    useMemo(() => {
      const trackingGroup = variantGroups.find((g) => g.allowStock);
      if (!trackingGroup) return null;
      const value = selectedVariants[trackingGroup.id]?.value;
      if (!value) return null;
      return { title: trackingGroup.title, value };
    }, [variantGroups, selectedVariants]);

  const maxQtyMessage = isAtMaxQty
    ? activeStockVariantLabel
      ? lang === "ar"
        ? `وصلت للحد الأقصى لـ ${activeStockVariantLabel.title} "${activeStockVariantLabel.value}"`
        : `Max reached for ${activeStockVariantLabel.title} "${activeStockVariantLabel.value}"`
      : lang === "ar"
        ? `وصلت للحد الأقصى — ${activeStock} قطع فقط متوفرة`
        : `That's all we have — only ${activeStock} in stock`
    : null;
  // في ProductClientUI.tsx، في الـ gift button handler:

  const handleSendAsGift = () => {
    if (isActionDisabled) {
      setStockWarning(true);
      return;
    }

    setGiftOrder({
      items: [
        {
          product: normalizedProduct,
          qty: quantity,
          variantSelections: variantSelectionsForCart,
          cartKey: cartKey,
        },
      ],
      senderName: "",
      senderPhone: "",
      recipientName: "",
      recipientPhone: "",
      recipientAddress: "",
      recipientCity: "",
      giftMessage: "",
      giftOccasion: "",
    });

    router.push("/gift-checkout");
  };
  const handleAddToCart = () => {
    if (isActionDisabled) {
      setStockWarning(true);
      return;
    }
    if (existingCartQty > 0) {
      setAdded(true); // already in cart with this exact variant combo
    } else {
      addToCart(normalizedProduct, quantity, variantSelectionsForCart);
      setAdded(true);
    }
  };

  const handleBuyNow = () => {
    if (isActionDisabled) {
      setStockWarning(true);
      return;
    }
    addToCart(normalizedProduct, quantity, variantSelectionsForCart);
    router.push("/cart");
  };

  const handleToggleFavorite = () => {
    const currentlyFav = isFavorite(productId);
    toggleFavorite(normalizedProduct);
    setFavAction(currentlyFav ? "removed" : "added");
    setFavToast(true);
  };

  const handleThumbnailClick = (idx: number) => {
    setCurrentImgIndex(idx);
  };

  const handleVariantOptionChange = (
    groupId: string,
    option: VariantOption,
  ) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [groupId]: option,
    }));
  };

  // --- Effects ---
  useEffect(() => {
    if (added) {
      setProgress(100);
      const timer = setTimeout(() => setProgress(0), 50);
      return () => clearTimeout(timer);
    } else {
      setProgress(100);
    }
  }, [added]);

  useEffect(() => {
    if (stockWarning) {
      setStockWarningProgress(100);
      const timer = setTimeout(() => setStockWarningProgress(0), 50);
      return () => clearTimeout(timer);
    } else {
      setStockWarningProgress(100);
    }
  }, [stockWarning]);

  useEffect(() => {
    if (favToast) {
      setFavProgress(100);
      const timer1 = setTimeout(() => setFavProgress(0), 50);
      const timer2 = setTimeout(() => setFavToast(false), 3000);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    } else {
      setFavProgress(100);
    }
  }, [favToast]);

  useEffect(() => {
    if (!hasMultipleImages) return;
    const timer = setInterval(() => {
      setCurrentImgIndex((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [images.length, hasMultipleImages]);

  const formattedPrice = formatPrice(activePrice);
  const totalPrice = formatPrice(activePrice * quantity);

  return (
    <>
      <div
        dir={dir}
        className="animate-in fade-in duration-500 relative pb-36 md:pb-0"
      >
        <nav className="flex items-center md:gap-2 text-sm text-gray-500 mb-8 font-medium">
          <Link
            href={`/`}
            className="hover:text-brand-primary transition-colors flex-shrink-0"
          >
            {t.home}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 flex-shrink-0" />
          <Link
            href={`/products`}
            className="hover:text-brand-primary transition-colors flex-shrink-0"
          >
            {t.products}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 flex-shrink-0" />
          <span className="text-gray-900 truncate max-w-[150px] sm:max-w-xs md:max-w-sm">
            {product.title}
          </span>
        </nav>

        {/* MAIN TOP SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-8">
          {/* IMAGE GALLERY */}
          <div className="flex flex-col-reverse md:flex-row gap-4 h-auto md:h-[600px]">
            {hasMultipleImages && (
              <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto hidden-scrollbar w-full md:w-24 shrink-0 pb-2 md:pb-0">
                {images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => handleThumbnailClick(idx)}
                    className={`relative aspect-square w-20 md:w-full rounded overflow-hidden border-2 transition-all ${
                      currentImgIndex === idx
                        ? "border-brand-primary shadow-md"
                        : "border-gray-100 hover:border-gray-300 opacity-70"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Thumbnail ${idx}`}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <div className="relative flex-1 rounded-2xl overflow-hidden aspect-square md:aspect-auto flex items-center justify-center">
              {showDiscountUI && (
                <div className="absolute top-4 left-4 z-20 bg-rose-500 text-white text-sm font-bold px-3 py-1.5 rounded-sm shadow-sm">
                  -{discountPercent}%
                </div>
              )}
              {images.map((img: string, idx: number) => (
                <div
                  key={idx}
                  className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                    currentImgIndex === idx
                      ? "opacity-100 scale-100 z-10 pointer-events-auto"
                      : "opacity-0 scale-95 z-0 pointer-events-none"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${product.title} - image ${idx + 1}`}
                    fill
                    className={`object-contain object-center rounded ${
                      activeStock < 1 && !canPreorder ? "grayscale" : ""
                    }`}
                    priority={idx === 0}
                  />
                </div>
              ))}

              {activeStock < 1 && !canPreorder && (
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  <p className="text-xs md:text-sm font-bold text-white bg-red-700 rounded-xs px-3 py-1 drop-shadow-md">
                    {t.outOfStock}
                  </p>
                </div>
              )}
              {canPreorder && (
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  <p className="text-xs md:text-sm font-bold text-white bg-amber-500 rounded-xs px-3 py-1 drop-shadow-md">
                    {t.preorder}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* PRODUCT DETAILS */}
          <div className="flex flex-col">
            <div className="flex justify-end gap-2 mb-4">
              <button
                onClick={handleToggleFavorite}
                className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition"
                aria-label="Toggle Favorite"
              >
                {favorited ? (
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                ) : (
                  <Heart className="w-4 h-4 text-gray-600 hover:text-red-500" />
                )}
              </button>
            </div>

            <h3 className="text-xl md:text-2xl font-medium text-black leading-tight mb-4">
              {product.title}
            </h3>

            {/* Price & Stock Row */}
            <div className="flex justify-between items-end mb-6">
              <div className="flex flex-col">
                {showDiscountUI && (
                  <span className="text-sm font-medium text-gray-400 line-through mb-1">
                    {formatPrice(basePriceNum)}
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <span className="text-2xl md:text-3xl font-bold text-brand-primary">
                    {formattedPrice}
                  </span>
                  {showDiscountUI && (
                    <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-rose-100 text-rose-700">
                      {t.sale} -{discountPercent}%
                    </span>
                  )}
                </div>
              </div>
              {activeStock > 0 && (
                <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-xs py-1.5 rounded-md">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.stock}
                </div>
              )}
              {canPreorder && (
                <div className="flex items-center gap-1.5 text-amber-600 font-bold text-xs py-1.5 rounded-md">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.preorder}
                </div>
              )}
            </div>

            {/* Variant Groups Selector */}
            {variantGroups.length > 0 && (
              <div className="mb-6 space-y-5">
                {variantGroups.map((group) => {
                  const isSingleOption = group.options.length === 1;
                  const singleOption = group.options[0];
                  const selectedOptionIsOos =
                    group.allowStock &&
                    (selectedVariants[group.id]?.stock ?? 1) === 0;

                  return (
                    <div key={group.id}>
                      {isSingleOption ? (
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-800">
                            {group.title}
                          </span>
                          <span className="text-sm text-gray-600">
                            {singleOption.value}
                            {group.allowPrice &&
                              singleOption.price !== undefined && (
                                <span className="text-xs ml-1.5 opacity-70">
                                  ({singleOption.price!.toFixed(2)})
                                </span>
                              )}
                          </span>
                        </div>
                      ) : (
                        <>
                          <label className="font-medium text-gray-800 mb-2.5 block">
                            {group.title}
                          </label>
                          {/* Select Type (Chip Buttons) */}
                          {group.type === "color" ? (
                            <div className="flex flex-wrap gap-2.5">
                              {group.options.map((option) => {
                                const isOos =
                                  group.allowStock && (option.stock ?? 0) === 0;
                                const isSelected =
                                  selectedVariants[group.id]?.id === option.id;
                                return (
                                  <button
                                    key={option.id}
                                    onClick={() =>
                                      !isOos &&
                                      handleVariantOptionChange(
                                        group.id,
                                        option,
                                      )
                                    }
                                    disabled={isOos}
                                    title={option.value}
                                    className={`w-8 h-8 rounded-full border-2 transition-all relative ${
                                      isOos
                                        ? "opacity-30 cursor-not-allowed"
                                        : "cursor-pointer hover:scale-110"
                                    } ${isSelected ? "border-brand-primary scale-110" : "border-transparent"}`}
                                    style={{
                                      backgroundColor:
                                        option.meta?.hex ?? "#ccc",
                                    }}
                                  >
                                    {isSelected && (
                                      <span className="absolute inset-0 flex items-center justify-center">
                                        <CheckCircle2 className="w-4 h-4 text-white drop-shadow" />
                                      </span>
                                    )}
                                    {isOos && (
                                      <span className="absolute inset-0 flex items-center justify-center">
                                        <X className="w-3 h-3 text-white/70" />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                              {selectedVariants[group.id] && (
                                <span className="self-center text-xs text-gray-500 font-medium">
                                  {selectedVariants[group.id].value}
                                </span>
                              )}
                            </div>
                          ) : group.type === "size" ? (
                            <>
                              <div className="flex flex-wrap gap-2">
                                {group.options.map((option) => {
                                  const isOos =
                                    group.allowStock &&
                                    (option.stock ?? 0) === 0;
                                  const isSelected =
                                    selectedVariants[group.id]?.id ===
                                    option.id;
                                  const isRecommended =
                                    recommendedSize === option.value;
                                  return (
                                    <button
                                      key={option.id}
                                      onClick={() =>
                                        !isOos &&
                                        handleVariantOptionChange(
                                          group.id,
                                          option,
                                        )
                                      }
                                      disabled={isOos}
                                      className={`relative px-3 py-1.5 border-2 rounded text-sm font-medium transition-colors ${
                                        isOos
                                          ? "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed line-through"
                                          : isSelected
                                            ? "border-brand-primary bg-[rgb(244_242_245)] text-brand-primary"
                                            : "border-gray-200 text-gray-600 hover:border-gray-300"
                                      }`}
                                    >
                                      {option.value}
                                      {isRecommended && !isOos && (
                                        <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-brand-primary rounded-full flex items-center justify-center">
                                          <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                              {/* Size Calculator Toggle */}
                              <button
                                type="button"
                                onClick={() => setShowSizeCalc((v) => !v)}
                                className="mt-2 text-xs text-brand-primary font-medium flex items-center gap-1 hover:underline"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {lang === "ar" ? "احسب مقاسك" : "Find my size"}
                              </button>

                              {showSizeCalc && (
                                <div
                                  className="fixed inset-0 z-[1001] flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm"
                                  onClick={() => setShowSizeCalc(false)}
                                >
                                  <div
                                    className="bg-white w-full md:max-w-sm rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden mb-0 md:mb-0"
                                    style={{
                                      paddingBottom:
                                        "env(safe-area-inset-bottom, 0px)",
                                    }}
                                    dir={dir}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {/* Header */}
                                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                                      <div>
                                        <h3 className="font-bold text-gray-900 text-base">
                                          {lang === "ar"
                                            ? "احسب مقاسك"
                                            : "Find Your Size"}
                                        </h3>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                          {lang === "ar"
                                            ? "أدخل قياساتك للحصول على المقاس المناسب"
                                            : "Enter your measurements to get the right fit"}
                                        </p>
                                      </div>
                                      <button
                                        onClick={() => setShowSizeCalc(false)}
                                        className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                                      >
                                        <X className="w-4 h-4 text-gray-600" />
                                      </button>
                                    </div>

                                    <div className="px-5 py-5 space-y-5">
                                      {/* Fit preference */}
                                      <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">
                                          {lang === "ar"
                                            ? "الـ Fit المفضّل"
                                            : "Preferred Fit"}
                                        </label>
                                        <div className="grid grid-cols-3 gap-2">
                                          {(
                                            [
                                              "regular",
                                              "relaxed",
                                              "slim",
                                            ] as const
                                          ).map((f) => (
                                            <button
                                              key={f}
                                              type="button"
                                              onClick={() => setCalcFit(f)}
                                              className={`py-2.5 rounded-xl text-xs font-semibold border-2 transition-all ${
                                                calcFit === f
                                                  ? "border-brand-primary bg-[rgb(244_242_245)] text-brand-primary"
                                                  : "border-gray-100 text-gray-500 hover:border-gray-200"
                                              }`}
                                            >
                                              {f === "regular"
                                                ? lang === "ar"
                                                  ? "عادي"
                                                  : "Regular"
                                                : f === "relaxed"
                                                  ? lang === "ar"
                                                    ? "واسع"
                                                    : "Relaxed"
                                                  : lang === "ar"
                                                    ? "ضيق"
                                                    : "Slim"}
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      {/* Height & Weight */}
                                      <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">
                                          {lang === "ar"
                                            ? "الطول والوزن"
                                            : "Height & Weight"}
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                          <div>
                                            <label className="text-[11px] text-gray-400 mb-1.5 block">
                                              {lang === "ar"
                                                ? "الطول"
                                                : "Height"}
                                            </label>
                                            <div className="relative">
                                              <input
                                                type="number"
                                                value={calcHeight}
                                                onChange={(e) =>
                                                  setCalcHeight(e.target.value)
                                                }
                                                placeholder="175cm"
                                                className="w-full px-3 py-2.5 text-sm font-normal border border-gray-200 rounded-xl outline-none focus:border-brand-primary pr-10 placeholder:text-sm placeholder:font-normal placeholder:text-gray-300"
                                              />
                                              {/* <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                                                cm
                                              </span> */}
                                            </div>
                                          </div>
                                          <div>
                                            <label className="text-[11px] text-gray-400 mb-1.5 block">
                                              {lang === "ar"
                                                ? "الوزن"
                                                : "Weight"}
                                            </label>
                                            <div className="relative">
                                              <input
                                                type="number"
                                                value={calcWeight}
                                                onChange={(e) =>
                                                  setCalcWeight(e.target.value)
                                                }
                                                placeholder="70Kg"
                                                className="w-full px-3 py-2.5 text-sm font-normal border border-gray-200 rounded-xl outline-none focus:border-brand-primary pr-10 placeholder:text-sm placeholder:font-normal placeholder:text-gray-300"
                                              />
                                              {/* <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                                                kg
                                              </span> */}
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Result */}
                                      {recommendedSize ? (
                                        <div className="bg-[rgb(244_242_245)] rounded-2xl p-4">
                                          <div className="flex items-center justify-between mb-3">
                                            <div>
                                              <p className="text-xs text-gray-500">
                                                {lang === "ar"
                                                  ? "المقاس المقترح"
                                                  : "Recommended size"}
                                              </p>
                                              <p className="text-3xl font-bold text-brand-primary mt-0.5">
                                                {recommendedSize}
                                              </p>
                                            </div>
                                            {/* Social proof */}
                                            <div className="text-right">
                                              <div className="flex justify-end gap-0.5 mb-1">
                                                {[...Array(5)].map((_, i) => (
                                                  <span
                                                    key={i}
                                                    className="text-yellow-400 text-xs"
                                                  >
                                                    ★
                                                  </span>
                                                ))}
                                              </div>
                                              <p className="text-[10px] text-gray-400">
                                                {lang === "ar"
                                                  ? "76% وافق مقاسهم"
                                                  : "76% say it fits"}
                                              </p>
                                            </div>
                                          </div>

                                          {/* Check if size is available */}
                                          {(() => {
                                            const target = group.options.find(
                                              (o) =>
                                                o.value === recommendedSize &&
                                                (!group.allowStock ||
                                                  (o.stock ?? 0) > 0),
                                            );
                                            return target ? (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleVariantOptionChange(
                                                    group.id,
                                                    target,
                                                  );
                                                  setShowSizeCalc(false);
                                                }}
                                                className="w-full py-3 bg-brand-primary text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
                                              >
                                                {lang === "ar"
                                                  ? `تطبيق المقاس ${recommendedSize}`
                                                  : `Apply size ${recommendedSize}`}
                                              </button>
                                            ) : (
                                              <div className="text-center py-2">
                                                <p className="text-xs text-red-500 font-medium">
                                                  {lang === "ar"
                                                    ? `المقاس ${recommendedSize} غير متوفر حالياً`
                                                    : `Size ${recommendedSize} is currently out of stock`}
                                                </p>
                                              </div>
                                            );
                                          })()}
                                        </div>
                                      ) : (
                                        <div className="bg-gray-50 rounded-2xl p-4 text-center">
                                          <p className="text-xs text-gray-400">
                                            {lang === "ar"
                                              ? "أدخل الطول والوزن لتظهر النتيجة"
                                              : "Enter height and weight to see your size"}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {selectedOptionIsOos && (
                                <p className="mt-2 text-xs font-medium text-red-500 flex items-center gap-1.5 animate-in fade-in duration-200">
                                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                  {t.outOfStock}
                                </p>
                              )}
                            </>
                          ) : group.type === "select" ? (
                            <>
                              <div className="flex flex-wrap gap-2">
                                {group.options.map((option) => {
                                  const isOos =
                                    group.allowStock &&
                                    (option.stock ?? 0) === 0;
                                  const isSelected =
                                    selectedVariants[group.id]?.id ===
                                    option.id;
                                  return (
                                    <button
                                      key={option.id}
                                      onClick={() =>
                                        !isOos &&
                                        handleVariantOptionChange(
                                          group.id,
                                          option,
                                        )
                                      }
                                      disabled={isOos}
                                      className={`px-2 py-1 border-2 rounded text-sm font-medium transition-colors ${
                                        isOos
                                          ? "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed line-through"
                                          : isSelected
                                            ? "border-brand-primary bg-[rgb(244_242_245)] text-brand-primary"
                                            : "border-gray-200 text-gray-600 hover:border-gray-300"
                                      }`}
                                    >
                                      {option.value}
                                      {group.allowPrice && option.price && (
                                        <span className="text-xs mx-1.5 opacity-70">
                                          - ({option.price.toFixed(2)})
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                              {selectedOptionIsOos && (
                                <p className="mt-2 text-xs font-medium text-red-500 flex items-center gap-1.5 animate-in fade-in duration-200">
                                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                  {t.outOfStock}
                                </p>
                              )}
                            </>
                          ) : (
                            <input
                              type="text"
                              placeholder={`${t.selectOption}: ${group.title}`}
                              defaultValue={
                                selectedVariants[group.id]?.value || ""
                              }
                              onChange={(e) => {
                                handleVariantOptionChange(group.id, {
                                  id: `custom-${group.id}`,
                                  value: e.target.value,
                                });
                              }}
                              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all"
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quantity & Price Summary (DESKTOP ONLY Quantity) */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 py-4 border-t border-gray-100">
              {/* Desktop Quantity (Hidden on mobile) */}
              <div className="hidden md:flex flex-col gap-2">
                <div className="flex items-center justify-between sm:justify-start gap-4">
                  <span className="text-black font-medium">{t.quantity}</span>
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden h-8 w-28 bg-white">
                    <button
                      onClick={increment}
                      disabled={!canPreorder && quantity >= activeStock}
                      className="w-8 h-full flex items-center justify-center hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <div className="flex-1 text-sm h-full flex items-center justify-center font-bold text-gray-900 border-x border-gray-200">
                      {quantity}
                    </div>
                    <button
                      onClick={decrement}
                      disabled={quantity <= (existingCartQty > 0 ? 0 : 1)}
                      className="w-8 h-full flex items-center justify-center hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {/* Max qty notice */}
                {maxQtyMessage && (
                  <p className="text-xs text-amber-600 font-medium mt-1.5 animate-in slide-in-from-top-1 fade-in duration-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    {maxQtyMessage}
                  </p>
                )}
              </div>

              {/* Price Total */}
              <div className="flex items-start gap-2 justify-between sm:justify-start">
                <span className="text-black/80 font-medium sm:mt-1">
                  {t.total}:
                </span>
                <div className="text-brand-primary font-medium text-lg sm:mt-0.5">
                  {totalPrice}
                </div>
              </div>
            </div>

            {/* Share Buttons */}
            <div className="my-6">
              <ShareIcons
                productTitle={product.title}
                productUrl={
                  typeof window !== "undefined" ? window.location.href : ""
                }
                lang={lang}
              />
            </div>
            {/* GIFT SECTION - MOBILE */}
            {product.gift && (
              <div className="md:hidden mt-6 pt-6 border-t border-gray-100">
                <span className="text-sm font-semibold text-gray-800 shrink-0">
                  {lang === "ar" ? "أهدِ هذا المنتج" : "Send as a Gift"}
                </span>
                <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                  {lang === "ar"
                    ? "يمكن الآن إرسال الهدايا لمن تحب عن طريق متجرنا بكل سهولة"
                    : "You can now send gifts to your loved ones through our store with ease"}
                </p>
                <button
                  onClick={handleSendAsGift}
                  className="w-full py-2 px-4 bg-white border-2 border-black/30 text-black/60 rounded-sm text-sm font-medium hover:bg-purple-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Gift strokeWidth={0.75} />{" "}
                  {lang === "ar" ? "أرسل كهدية" : "Send as Gift"}
                </button>
              </div>
            )}
            {/* Action Buttons (DESKTOP ONLY) */}
            <div className="hidden md:block">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={handleAddToCart}
                  disabled={isActionDisabled}
                  className={`flex items-center justify-center gap-2 py-2 rounded-sm font-medium transition-colors disabled:cursor-not-allowed ${
                    activeStock < 1 && !canPreorder
                      ? "bg-gray-100 text-gray-400 border border-gray-300"
                      : canPreorder
                        ? "bg-[#b35000] text-white hover:bg-brand-primary"
                        : "bg-brand-primary text-white hover:bg-[rgb(244_242_245)] hover:text-brand-primary hover:border hover:border-brand-primary"
                  }`}
                >
                  <ShoppingBag className="w-5 h-5" />
                  {activeStock < 1 && !canPreorder
                    ? t.outOfStock
                    : canPreorder
                      ? t.preorder
                      : t.addToCart}
                </button>
                <button
                  onClick={handleBuyNow}
                  disabled={isActionDisabled}
                  className="flex items-center justify-center gap-2 bg-white border-2 border-brand-primary text-brand-primary py-2 rounded-sm font-medium hover:bg-[rgb(244_242_245)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CreditCard className="w-5 h-5" />
                  {t.buyNow}
                </button>
              </div>
              {/* GIFT SECTION - DESKTOP */}
              {product.gift && (
                <div className="hidden md:block mt-6 pt-6 border-t border-gray-100">
                  <span className="text-sm font-medium text-gray-900 mb-3 uppercase tracking-wide">
                    {lang === "ar" ? "أهدِ هذا المنتج" : "Send as a Gift"}
                  </span>
                  <p className="text-xs text-gray-600 font-regular mb-4 leading-relaxed">
                    {lang === "ar"
                      ? "يمكن الآن إرسال الهدايا لمن تحب عن طريق متجرنا بكل سهولة"
                      : "You can now send gifts to your loved ones through our store with ease"}
                  </p>
                  <button
                    onClick={handleSendAsGift}
                    className="w-full py-2 px-4 bg-white border-2 border-black/30 text-black/60 rounded-sm text-sm font-bold hover:bg-purple-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <Gift strokeWidth={0.75} />
                    {lang === "ar" ? "أرسل كهدية" : "Send as Gift"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: TABS */}
        <div className="mt-2 border-t-2 border-gray-100 pt-6">
          <div className="flex flex-col md:flex-row gap-10 lg:gap-20">
            <div className="w-full md:w-64 flex flex-row md:flex-col gap-2 shrink-0">
              <button
                onClick={() => setActiveTab("details")}
                className={`text-center md:text-start text-sm py-2 px-4 rounded-lg font-regular transition-colors flex items-center gap-1  ${
                  activeTab === "details"
                    ? "text-brand-primary bg-[rgb(244_242_245)]"
                    : "text-gray-500"
                }`}
              >
                <BookText strokeWidth={0.75} />
                {t.details}
              </button>
              <button
                onClick={() => setActiveTab("reviews")}
                className={`text-center md:text-start text-sm py-2 px-4 rounded-lg font-regular transition-colors flex items-center gap-1 ${
                  activeTab === "reviews"
                    ? "text-brand-primary bg-[rgb(244_242_245)]"
                    : "text-gray-500"
                }`}
              >
                <Star strokeWidth={0.75} />
                {t.reviews}
              </button>
            </div>
            <div className="flex-1">
              {activeTab === "details" ? (
                <div className="prose prose-lg max-w-none text-black/90 font-medium">
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {product.description || t.noDescription}
                  </p>
                </div>
              ) : (
                <div>
                  {product.review ? (
                    <div className="space-y-4">
                      {/* Featured Review Card */}
                      <div className="bg-[#fafafa] border border-purple-100 rounded p-6 md:p-8">
                        {/* Header with name and badge */}
                        <div className="flex justify-between items-center">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-4">
                              {/* Avatar */}
                              <img
                                src={
                                  product.review.gender === "Male"
                                    ? "/avatars/avatar-mahally-male.jpg"
                                    : "/avatars/avatar-mahally-female.jpg"
                                }
                                alt={product.review.name}
                                className="w-10 h-10 md:w-12 md:h-12 rounded-full flex-shrink-0 object-cover"
                              />

                              {/* Name and verified badge */}
                              <div className="flex flex-col">
                                <h3 className="font-bold text-gray-900 text-base md:text-lg">
                                  {product.review.name}
                                </h3>
                                <div className="flex items-center gap-1 mt-1">
                                  <CheckCircle className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                                  <span className="text-xs text-emerald-600 font-medium">
                                    {lang === "ar"
                                      ? "مشترٍ موثق"
                                      : "Verified Buyer"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Star rating */}
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <span
                                key={i}
                                className={`text-base ${
                                  i < (product.review?.start ?? 0)
                                    ? "text-yellow-400"
                                    : "text-gray-200"
                                }`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                        {/* Review comment */}
                        <p className="text-gray-700 text-sm md:text-base leading-relaxed mb-3">
                          {product.review.comment}
                        </p>

                        {/* Date */}
                        <span className="text-[13px] text-black/80 font-regular">
                          {lang === "ar"
                            ? `تقييم من ${new Date().toLocaleDateString("en-US")}`
                            : `Reviewed on ${new Date().toLocaleDateString("en-US")}`}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center">
                      <div className="flex items-center justify-center mx-auto mb-2">
                        <Star className="w-6 h-6 text-gray-500" />
                      </div>
                      <p className="text-gray-500 text-sm font-medium">
                        {lang === "ar"
                          ? "لا توجد تقييمات بعد!"
                          : "No reviews yet!"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {children}
      </div>

      {/* MOBILE FIXED BOTTOM BAR */}
      <div
        dir={dir}
        className="md:hidden fixed bottom-0 left-0 right-0 z-[999] bg-white border-t border-gray-200 px-4 py-3"
      >
        <div className="flex flex-col gap-3">
          {/* Mobile Quantity Selector */}
          <div className="flex items-center w-full border border-gray-200 rounded-sm overflow-hidden h-10 bg-white">
            <button
              onClick={increment}
              disabled={!canPreorder && quantity >= activeStock}
              className="w-16 h-full flex items-center justify-center hover:bg-gray-50 text-gray-900 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
            <div className="flex-1 text-base h-full flex items-center justify-center font-medium text-gray-900 border-x border-gray-200">
              {quantity}
            </div>
            <button
              onClick={decrement}
              disabled={quantity <= (existingCartQty > 0 ? 0 : 1)}
              className="w-16 h-full flex items-center justify-center hover:bg-gray-50 text-gray-900 disabled:opacity-50 transition-colors"
            >
              <Minus className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile max qty notice */}
          {maxQtyMessage && (
            <p className="text-xs text-amber-600 font-medium -mt-1 animate-in slide-in-from-top-1 fade-in duration-200 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              {maxQtyMessage}
            </p>
          )}

          {/* Mobile Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={isActionDisabled}
            className={`w-full h-10 flex items-center justify-center gap-2 rounded-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              canPreorder
                ? "bg-[#b35000] text-white"
                : "bg-brand-primary text-white hover:bg-gray-900"
            }`}
          >
            {canPreorder ? t.preorder : t.addToCart}
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FAVORITE TOAST */}
      <FavoriteToast
        favToast={favToast}
        setFavToast={setFavToast}
        favAction={favAction}
        favProgress={favProgress}
        lang={lang}
        t={{ addedToFav: t.addedToFav, removedFromFav: t.removedFromFav }}
      />

      {/* ADD TO CART TOAST */}
      {added && (
        <div
          dir={dir}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[1000] w-[calc(100vw-2rem)] md:w-[400px] bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-100 transition-all animate-in slide-in-from-top-4 fade-in duration-300"
        >
          <div
            className="h-1.5 bg-emerald-500 ease-linear"
            style={{
              width: `${progress}%`,
              transitionDuration: added ? "4950ms" : "0ms",
              transitionProperty: "width",
            }}
          />
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
            {lang === "ar" ? (
              <>
                <div className="flex items-center gap-2">
                  <CheckCircle className="text-emerald-500" size={18} />
                  <span className="text-sm font-bold text-gray-900">
                    {t.addedToCart}
                  </span>
                </div>
                <button
                  onClick={() => setAdded(false)}
                  className="text-gray-500 hover:text-gray-800 transition-colors"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setAdded(false)}
                  className="text-gray-500 hover:text-gray-800 transition-colors"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-900">
                    {t.addedToCart}
                  </span>
                  <CheckCircle className="text-emerald-500" size={18} />
                </div>
              </>
            )}
          </div>
          <div className="p-4 flex items-center gap-4">
            {lang === "ar" ? (
              <>
                <div className="relative w-16 h-16 rounded-md overflow-hidden bg-[rgb(244_242_245)] border border-gray-100 flex-shrink-0">
                  <Image
                    src={images[0]}
                    alt={product.title}
                    fill
                    className="object-contain p-1 mix-blend-multiply"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <h3 className="text-sm font-bold text-gray-900 line-clamp-2 text-right">
                    {product.title}
                  </h3>
                  <p className="text-sm font-bold text-brand-primary mt-1.5 text-right flex items-center justify-end gap-2">
                    {quantity > 1 && (
                      <span className="text-xs text-gray-500">
                        ({quantity}x)
                      </span>
                    )}
                    {formattedPrice}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="flex-1 flex flex-col justify-center">
                  <h3 className="text-sm font-bold text-gray-900 line-clamp-2 text-left">
                    {product.title}
                  </h3>
                  <p className="text-sm font-bold text-brand-primary mt-1.5 text-left flex items-center justify-start gap-2">
                    {formattedPrice}
                    {quantity > 1 && (
                      <span className="text-xs text-gray-500">
                        ({quantity}x)
                      </span>
                    )}
                  </p>
                </div>
                <div className="relative w-16 h-16 rounded-md overflow-hidden bg-[rgb(244_242_245)] border border-gray-100 flex-shrink-0">
                  <Image
                    src={images[0]}
                    alt={product.title}
                    fill
                    className="object-contain p-1 mix-blend-multiply"
                  />
                </div>
              </>
            )}
          </div>
          <div className="px-4 pb-4 flex gap-3">
            <button
              onClick={() => {
                setAdded(false);
                router.push("/cart");
              }}
              className="w-full py-2.5 text-[rgb(var(--color-brand-primary))] border-2 border-[rgb(var(--color-brand-primary))] rounded-sm text-xs font-medium bg-white flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-sm"
            >
              <ArrowRight size={18} />
              {t.cart}
            </button>
          </div>
        </div>
      )}

      {/* STOCK LIMIT WARNING TOAST */}
      {stockWarning && (
        <div
          dir={dir}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[1000] w-[calc(100vw-2rem)] md:w-[320px] bg-white rounded-lg shadow-2xl overflow-hidden border border-red-100 transition-all animate-in slide-in-from-top-4 fade-in duration-300"
        >
          <div
            className="h-1 ease-linear bg-red-500"
            style={{
              width: `${stockWarningProgress}%`,
              transitionDuration: stockWarning ? "3950ms" : "0ms",
              transitionProperty: "width",
            }}
          />
          <div className="flex items-center justify-between px-4 py-3">
            {lang === "ar" ? (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-red-600">
                    {t.maxStockReached}
                  </span>
                </div>
                <button
                  onClick={() => setStockWarning(false)}
                  className="text-gray-400 hover:text-gray-700 transition-colors"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setStockWarning(false)}
                  className="text-gray-400 hover:text-gray-700 transition-colors"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-red-600">
                    {t.maxStockReached}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
