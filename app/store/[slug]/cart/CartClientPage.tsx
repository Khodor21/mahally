"use client";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";

import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  AlertCircle,
  ShoppingCart,
  Zap,
} from "lucide-react";
import { useShop } from "../../context";
import { useAuth } from "@/hooks/useAuth";
import {
  checkoutTranslations,
  type Language,
} from "@/lib/checkout-translations";
import { getStoreLanguage, type Store } from "@/lib/store-types";
import EmptyState from "../components/EmptyState";
import CartItemsList from "./components/CartItemsList";
import OrderSummary from "./components/OrderSummary";
import ShippingForm from "./components/ShippingForm";
import dynamic from "next/dynamic";

const EmojiComponent = dynamic(
  () => import("emoji-picker-react").then((mod) => mod.Emoji),
  { ssr: false },
);
const localTranslations = {
  ar: {
    home: "الرئيسية",
    title: "صفحة المنتجات",
    emptyTitle: "السلة فارغة",
    emptyDesc: "لم تضف أي منتج للسلة بعد",
    cartChanged: "تم تغيير السلة، يرجى تطبيق القسيمة مرة أخرى",
    couponSuccess: "تم تطبيق القسيمة بنجاح",
    couponInvalid: "القسيمة غير صالحة",
    couponValidationFailed: "فشل التحقق من القسيمة",
    continueShopping: "تصفح المتجر",
    orderConfirmed: "تم تأكيد طلبك!",
    backToHome: "العودة للصفحة الرئيسية",
    quickBuyList: "قائمة الشراء السريع",
    cartItems: "منتجات السلة",
    shippingInfo: "معلومات الشحن",
    fillDetailsBelow: "يرجى إدخال بيانات الشحن أدناه",
    oneItemReady: "📦 منتج واحد جاهز للشراء",
    products: "المنتجات",
    proceedToDelivery: "المتابعة للتوصيل",
    backToStore: "العودة للمتجر",
    backToShopping: "العودة للتسوق",
    completeOrder: "تأكيد وإتمام الطلب",
    backToCart: "تعديل السلة",
    storeNotFound: "المتجر غير موجود",
    checkoutFailed: "فشل إتمام الطلب",
    somethingWentWrong: "حدث خطأ ما",
    outOfStockPrefix: 'عذراً، المنتج "',
    outOfStockSuffix: '" غير متوفر بالكمية المطلوبة',
  },
  en: {
    home: "Home",
    title: "Title Page",
    emptyTitle: "Your cart is empty",
    emptyDesc: "You haven’t added anything yet",
    cartChanged: "Your cart changed. Please apply the coupon again.",
    couponSuccess: "Coupon applied successfully",
    couponInvalid: "Invalid coupon",
    couponValidationFailed: "Failed to validate coupon",
    continueShopping: "Browse Store",
    orderConfirmed: "Order Confirmed!",
    backToHome: "Back to Home Page",
    quickBuyList: "Quick Buy List",
    cartItems: "Cart Items",
    shippingInfo: "Shipping Information",
    fillDetailsBelow: "Please enter your shipping details below",
    oneItemReady: "📦 1 item ready to purchase",
    products: "Products",
    proceedToDelivery: "Proceed to Delivery",
    backToStore: "Back to Store",
    backToShopping: "Back To Shopping",
    completeOrder: "Complete Order",
    backToCart: "Back to Cart",
    storeNotFound: "Store not found",
    checkoutFailed: "Checkout failed",
    somethingWentWrong: "Something went wrong",
    outOfStockPrefix: 'Sorry, "',
    outOfStockSuffix: '" is out of stock.',
  },
} as const;

type Props = {
  store: Store | null;
};

export default function CartClientPage({ store }: Props) {
  const router = useRouter();
  const language = getStoreLanguage(store) as Language;
  const baseTranslations =
    checkoutTranslations[language] || checkoutTranslations.en;
  const local = localTranslations[language === "ar" ? "ar" : "en"];
  const t = { ...baseTranslations, ...local };
  const isArabic = language === "ar";

  const { cartItems, cartTotal, updateCartQty, removeFromCart, clearCart } =
    useShop();
  const currencySymbol = store?.currency_symbol || "$";
  const storeDeliveryCost = parseFloat(store?.delivery_cost as string) || 0;
  const paymentMethods = store?.payment_methods
    ? typeof store.payment_methods === "string"
      ? (JSON.parse(store.payment_methods) as string[])
      : Array.isArray(store.payment_methods)
        ? store.payment_methods
        : []
    : [];

  const { customer, loading: authLoading } = useAuth(store?.id);
  const BreadcrumbIcon = isArabic ? ChevronLeft : ChevronRight;

  const [step, setStep] = useState<"cart" | "shipping">("cart");
  const [successModal, setSuccessModal] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Toast (errors only now)
  const [toastState, setToastState] = useState<{
    show: boolean;
    type: "success" | "error";
    message: string;
  }>({ show: false, type: "error", message: "" });
  const [toastProgress, setToastProgress] = useState(0);

  const [cityRates, setCityRates] = useState<
    { governorate: string; delivery_cost: number }[]
  >([]);

  const showCustomToast = (type: "success" | "error", message: string) => {
    setToastState({ show: true, type, message });
    setToastProgress(0);
    setTimeout(() => setToastProgress(100), 50);
  };

  useEffect(() => {
    if (!toastState.show) return;
    const id = setTimeout(() => {
      setToastState((prev) => ({ ...prev, show: false }));
      setToastProgress(0);
    }, 3000);
    return () => clearTimeout(id);
  }, [toastState.show]);

  const [isMounted, setIsMounted] = useState(false);
  const [isBuyNow, setIsBuyNow] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<any>(null);

  useEffect(() => {
    setIsMounted(true);
    const tempItem = sessionStorage.getItem("TEMP_BUY_NOW_ITEM");
    if (tempItem) {
      try {
        setBuyNowItem(JSON.parse(tempItem));
        setIsBuyNow(true);
      } catch {
        sessionStorage.removeItem("TEMP_BUY_NOW_ITEM");
      }
    }
  }, []);

  useEffect(() => {
    if (!store?.id) return;
    fetch(`/api/delivery-rates?storeId=${store.id}`)
      .then((r) => r.json())
      .then((data) => {
        const ratesArray = Array.isArray(data)
          ? data
          : Array.isArray(data?.rates)
            ? data.rates
            : Array.isArray(data?.data)
              ? data.data
              : [];
        setCityRates(
          ratesArray.map((r: any) => ({
            governorate: String(r.governorate).trim(),
            delivery_cost: Number(r.delivery_cost),
          })),
        );
      })
      .catch(console.error);
  }, [store?.id]);

  useEffect(() => {
    if (customer) {
      setCustomerName(`${customer.first_name} ${customer.last_name}`.trim());
      setCustomerPhone(customer.phone || "");
      setCity(customer.governorate || "");
    }
  }, [customer]);

  const activeItems = useMemo(
    () => (isBuyNow && buyNowItem ? [buyNowItem] : cartItems),
    [isBuyNow, buyNowItem, cartItems],
  );

  const activeSubtotal = useMemo(() => {
    if (isBuyNow && buyNowItem) {
      const base = Number(buyNowItem.product.price || 0);
      const disc = Number(buyNowItem.product.discount_price || 0);
      return (disc > 0 && disc < base ? disc : base) * buyNowItem.qty;
    }
    return cartTotal;
  }, [isBuyNow, buyNowItem, cartTotal]);

  const subtotal = activeSubtotal;
  const renderSuccessMessageWithWhatsApp = (
    message: string,
    isArabic: boolean,
  ) => {
    if (!message || typeof message !== "string") return null;

    const phoneRegex = /(\+?[0-9]{10,15})/g;
    const parts = message.split(phoneRegex);

    return parts.map((part, index) => {
      if (phoneRegex.test(part)) {
        const cleanPhone = part.replace(/[^\d]/g, "");
        return (
          <a
            key={index}
            href={`https://wa.me/${cleanPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-primary font-semibold underline hover:opacity-80 inline-flex items-center gap-1 mx-1"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };
  const cityRatesMap = Object.fromEntries(
    cityRates.map((r) => [r.governorate, r.delivery_cost]),
  );
  const hasCityRates = cityRates.some((r) => r.delivery_cost > 0);
  const shipping =
    subtotal > 0
      ? hasCityRates
        ? (cityRatesMap[city] ?? storeDeliveryCost)
        : storeDeliveryCost
      : 0;
  const minRate = hasCityRates
    ? Math.min(
        ...cityRates
          .filter((r) => r.delivery_cost > 0)
          .map((r) => r.delivery_cost),
      )
    : 0;
  const maxRate = hasCityRates
    ? Math.max(...cityRates.map((r) => r.delivery_cost))
    : 0;

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const total = Math.max(0, subtotal - discountAmount) + shipping;

  useEffect(() => {
    if (appliedCoupon) {
      setAppliedCoupon(null);
      setCouponMessage({ type: "error", text: t.cartChanged });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  const clearBuyNowSession = () => {
    sessionStorage.removeItem("TEMP_BUY_NOW_ITEM");
    setIsBuyNow(false);
    setBuyNowItem(null);
  };
  const handleUpdateActiveQty = (cartKey: string, qty: number) => {
    if (isBuyNow && buyNowItem) {
      const updated = { ...buyNowItem, qty };
      setBuyNowItem(updated);
      sessionStorage.setItem("TEMP_BUY_NOW_ITEM", JSON.stringify(updated));
    } else {
      updateCartQty(cartKey, qty);
    }
  };

  const handleRemoveActiveItem = (cartKey: string) => {
    if (isBuyNow) clearBuyNowSession();
    else removeFromCart(cartKey);
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim() || !store?.id) return;
    setCouponLoading(true);
    setCouponMessage(null);
    try {
      const res = await fetch(
        `/api/coupons?action=validate&storeId=${store.id}&code=${couponInput}&cartTotal=${subtotal}`,
      );
      const data = await res.json();
      if (data.success) {
        setAppliedCoupon({
          code: data.data.coupon.code,
          discountAmount: data.data.discount,
        });
        setCouponMessage({ type: "success", text: t.couponSuccess });
        setCouponInput("");
      } else {
        setCouponMessage({
          type: "error",
          text: data.message || t.couponInvalid,
        });
      }
    } catch {
      setCouponMessage({ type: "error", text: t.couponValidationFailed });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!store?.id) {
      const msg = t.storeNotFound;
      setError(msg);
      showCustomToast("error", msg);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: store.id,
          customerName,
          customerPhone,
          city,
          address,
          notes,
          shipping,
          paymentMethod: selectedPaymentMethod,
          couponCode: appliedCoupon?.code || "",
          items: activeItems.map((item) => ({
            productId: item.product.id,
            qty: item.qty,
            variantSelections: item.variantSelections || undefined,
            variantDescription: item.product.variantDescription || "",
            discountPrice: item.product.discount_price,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        let errorMsg = data.message || t.checkoutFailed;

        if (
          typeof data.message === "string" &&
          data.message.toLowerCase().includes("out of stock")
        ) {
          const item = activeItems.find((i) =>
            data.message.includes(String(i.product.id)),
          );
          if (item) {
            errorMsg = `${t.outOfStockPrefix}${item.product.title}${t.outOfStockSuffix}`;
          }
        }

        setError(errorMsg);
        showCustomToast("error", errorMsg);
        if (isBuyNow) clearBuyNowSession();
        return;
      }

      // ✅ SUCCESS
      if (isBuyNow) clearBuyNowSession();
      else clearCart();

      setSuccessModal(true);
    } catch {
      const msg = t.somethingWentWrong;
      setError(msg);
      showCustomToast("error", msg);
      if (isBuyNow) clearBuyNowSession();
    } finally {
      setLoading(false);
    }
  };

  if (!isMounted) return null;

  if (activeItems.length === 0 && !successModal) {
    return (
      <div className="min-h-screen bg-white px-2 py-6 sm:px-4 lg:px-8 mx-w-6xl mx-auto">
        <p className="font-medium text-gray-400 flex items-center flex-wrap gap-1">
          <Link href={`/`} className="hover:text-brand-black transition-colors">
            {t.home}
          </Link>
          <BreadcrumbIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-brand-black">{t.title}</span>
        </p>

        <EmptyState
          variant="cart"
          title={t.emptyTitle}
          description={t.emptyDesc}
          ctaLabel={t.continueShopping}
          onCta={() => router.push("/")}
          isArabic={isArabic}
        />
      </div>
    );
  }

  const canCheckout =
    !!customerName.trim() &&
    !!customerPhone.trim() &&
    !!city &&
    !!address.trim() &&
    !!selectedPaymentMethod &&
    activeItems.length > 0;

  const ProceedIcon = isArabic ? ArrowLeft : ArrowRight;
  const BackIcon = isArabic ? ArrowRight : ArrowLeft;

  return (
    <div
      className={`w-full bg-white py-8 px-4 sm:px-6 md:px-8 pb-40 ${isArabic ? "rtl" : "ltr"}`}
    >
      {/* Error Toast */}
      {toastState.show && (
        <div
          className={`fixed top-4 ${isArabic ? "right-4" : "left-4"} z-[100] w-[calc(100vw-2rem)] md:w-[320px] bg-white rounded-sm shadow-2xl overflow-hidden border border-gray-100 animate-in slide-in-from-top-4 fade-in duration-300`}
          dir={isArabic ? "rtl" : "ltr"}
        >
          <div
            className={`h-1 ease-linear ${toastState.type === "success" ? "bg-emerald-500" : "bg-red-500"}`}
            style={{
              width: `${toastProgress}%`,
              transitionDuration: toastState.show ? "2950ms" : "0ms",
              transitionProperty: "width",
            }}
          />
          <div className="flex items-center justify-between px-4 py-3">
            {isArabic ? (
              <>
                <div className="flex items-center gap-3">
                  <AlertCircle
                    className="flex-shrink-0 text-red-500"
                    size={18}
                  />
                  <span className="text-sm font-semibold text-gray-900">
                    {toastState.message}
                  </span>
                </div>
                <button
                  onClick={() => setToastState((p) => ({ ...p, show: false }))}
                  className="text-gray-400 hover:text-gray-700 p-1 rounded-md hover:bg-gray-100"
                >
                  <X size={16} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setToastState((p) => ({ ...p, show: false }))}
                  className="text-gray-400 hover:text-gray-700 p-1 rounded-md hover:bg-gray-100"
                >
                  <X size={16} />
                </button>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900">
                    {toastState.message}
                  </span>
                  <AlertCircle
                    className="flex-shrink-0 text-red-500"
                    size={18}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div
            className="bg-white rounded-xl p-8 max-w-sm w-full shadow-2xl text-center space-y-4"
            dir={isArabic ? "rtl" : "ltr"}
          >
            <div className="w-16 h-16 mb-2 rounded-full bg-emerald-50 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <span className="text-lg font-bold text-gray-900 flex items-center justify-center text-center gap-1">
              {t.orderConfirmed}
              <EmojiComponent unified="1f389" size={22} />
            </span>

            {store?.order_success_message && (
              <p className="text-sm text-gray-500 leading-relaxed">
                {renderSuccessMessageWithWhatsApp(
                  store.order_success_message,
                  isArabic,
                )}
              </p>
            )}

            <button
              onClick={() => {
                setSuccessModal(false);
                router.push("/");
              }}
              className="w-full py-2 rounded-sm bg-brand-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {t.backToHome}
            </button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto">
        {/* Buy Now / Cart switcher */}
        {step === "cart" && buyNowItem && cartItems.length > 0 && (
          <div className="mb-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setIsBuyNow(true)}
              className={`flex-1 py-3.5 rounded-sm font-semibold text-sm flex items-center justify-center gap-2 transition-colors border-2 ${
                isBuyNow
                  ? "bg-brand-primary/5 border-brand-primary/40 text-brand-primary"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Zap className="w-4 h-4" />
              {`${t.quickBuyList} (${buyNowItem?.qty || 1})`}
            </button>
            <button
              onClick={() => setIsBuyNow(false)}
              className={`flex-1 py-3.5 rounded-sm font-semibold text-sm flex items-center justify-center gap-2 transition-colors border-2 ${
                !isBuyNow
                  ? "bg-brand-primary/5 border-brand-primary/40 text-brand-primary"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {`${t.cartItems} (${cartItems.length})`}
            </button>
          </div>
        )}

        <div className="mb-8">
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            {step === "cart"
              ? isBuyNow
                ? t.quickBuyList
                : t.cartItems
              : t.shippingInfo}
          </h3>
          <p className="mt-1.5 text-sm text-gray-500 font-medium">
            {step === "cart"
              ? isBuyNow
                ? t.oneItemReady
                : `${t.products || (isArabic ? "المنتجات" : "Products")}: ${activeItems.length}`
              : t.fillDetailsBelow}
          </p>
        </div>

        {step === "cart" && (
          <div className="space-y-6 animate-fade-in">
            <CartItemsList
              items={activeItems}
              currencySymbol={currencySymbol}
              isArabic={isArabic}
              onUpdateQty={handleUpdateActiveQty}
              onRemoveItem={handleRemoveActiveItem}
            />
            <OrderSummary
              t={t}
              currencySymbol={currencySymbol}
              subtotal={subtotal}
              shipping={shipping}
              discountAmount={discountAmount}
              total={total}
              appliedCoupon={appliedCoupon}
              couponInput={couponInput}
              couponLoading={couponLoading}
              couponMessage={couponMessage}
              onCouponInputChange={setCouponInput}
              onApplyCoupon={handleApplyCoupon}
              onRemoveCoupon={() => {
                setAppliedCoupon(null);
                setCouponMessage(null);
              }}
              city={city}
              hasCityRates={hasCityRates}
              minRate={minRate}
              maxRate={maxRate}
              isArabic={isArabic}
            />
            <div className="fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-md border-t border-gray-200 p-4 z-[100] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
              <div className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setStep("shipping")}
                  className="w-full sm:flex-[2] py-3 px-4 rounded-sm bg-brand-primary text-white font-medium text-sm hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-sm order-1 sm:order-2"
                >
                  {t.proceedToDelivery}
                  <ProceedIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (isBuyNow) clearBuyNowSession();
                    router.back();
                  }}
                  className="w-full sm:flex-1 py-2 px-2 rounded-sm border border-gray-200 text-gray-700 bg-white font-medium text-xs hover:bg-gray-50 transition-all flex items-center justify-center gap-2 shadow-sm order-2 sm:order-1"
                >
                  <BackIcon className="w-3 h-3" />
                  {isBuyNow ? t.backToStore : t.backToShopping}
                </button>
              </div>
            </div>
          </div>
        )}

        {step === "shipping" && (
          <div className="space-y-6 animate-fade-in">
            <ShippingForm
              t={t}
              isArabic={isArabic}
              authLoading={authLoading}
              customerName={customerName}
              setCustomerName={setCustomerName}
              customerPhone={customerPhone}
              setCustomerPhone={setCustomerPhone}
              city={city}
              setCity={setCity}
              address={address}
              notes={notes}
              setNotes={setNotes}
              currencySymbol={currencySymbol}
              subtotal={subtotal}
              shipping={shipping}
              discountAmount={discountAmount}
              total={total}
              appliedCoupon={appliedCoupon}
              activeItems={activeItems}
              paymentMethods={paymentMethods}
              selectedPaymentMethod={selectedPaymentMethod}
              onPaymentMethodChange={setSelectedPaymentMethod}
              setAddress={setAddress}
              governorates={cityRates.map((r) => r.governorate)}
              hasCityRates={hasCityRates}
            />

            {error && (
              <div className="bg-red-50 text-red-600 text-sm font-semibold rounded-sm px-4 py-4 border border-red-100 flex items-center justify-center shadow-sm">
                <AlertCircle className="w-4 h-4 mr-2" />
                {error}
              </div>
            )}

            <div className="fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-md border-t border-gray-200 p-4 z-[100] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
              <div className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleCheckout}
                  disabled={!canCheckout || loading}
                  className="w-full sm:flex-[2] py-3 px-4 rounded-sm bg-brand-primary text-white font-medium text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm order-1 sm:order-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isArabic ? "جارٍ المعالجة..." : "Processing..."}
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      {t.completeOrder}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setStep("cart")}
                  className="w-full sm:flex-1 py-2 px-2 rounded-sm border border-brand-primary/20 text-brand-primary bg-brand-primary/5 font-medium text-xs hover:bg-brand-primary/10 transition-all flex items-center justify-center gap-2 order-2 sm:order-1"
                >
                  <BackIcon className="w-3 h-3" />
                  {t.backToCart}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
