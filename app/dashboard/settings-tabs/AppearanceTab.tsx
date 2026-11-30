"use client";
import React, { useState, useEffect } from "react";
import * as LucideIcons from "lucide-react";
import {
  ChevronDown,
  Plus,
  Trash2,
  Edit2,
  Lock,
  Palette,
  Settings,
  ImageIcon,
  Layout,
  MessageSquare,
  Loader2,
  MapPin,
  Save,
} from "lucide-react";
import FeatureForm from "./FeatureForm";
import Testimonials from "./Testimonials";
import { useDashboard } from "../DashboardContext";

interface AppearanceTabProps {
  lang: string;
  dir: string;
  formData: any;
  setFormData: (data: any) => void;
  isAddingBanner: boolean;
  setIsAddingBanner: (val: boolean) => void;
  newBanner: any;
  setNewBanner: (banner: any) => void;
  banners: any[];
  bannersLoading?: boolean;
  expandedBanner: string | null;
  setExpandedBanner: (id: string | null) => void;
  isUploadingBanner: boolean;
  setIsUploadingBanner: (val: boolean) => void;
  isUploadingMobileBanner?: boolean;
  setIsUploadingMobileBanner?: (val: boolean) => void;
  isAddingFeature: boolean;
  setIsAddingFeature: (val: boolean) => void;
  features: any[];
  expandedSection: number | null;
  setExpandedSection: (idx: number | null) => void;
  storeId: string;
  refetchFeatures: () => void;
  refetchBanners: () => void;
  handleImageUpload: (file: File) => Promise<string | null>;
  handleSaveBanner: () => Promise<void>;
  isSavingBanner: boolean;
  SaveButton: any;
  showToast: (message: string, type: "success" | "error") => void;
  setBannerConfirm: (state: any) => void;
  isMiniPlan?: boolean;
  heroVariant: string | undefined;
  onHeroVariantChange: (variant: string) => void;
  heroVariantLoading?: boolean;
}

const SECTIONS = [
  {
    id: "branding",
    title: {
      ar: "تخصيص المتجر",
      en: "Store Appearance",
    },
    subtitle: {
      ar: "الألوان، الشعار، واللغة",
      en: "Colors, logo, and language",
    },
    icon: Palette,
  },
  {
    id: "site_sections",
    title: {
      ar: "أقسام الموقع",
      en: "Site Sections",
    },
    subtitle: {
      ar: "إدارة الفئات والمنتجات",
      en: "Manage categories and featured products",
    },
    icon: Settings,
  },
  {
    id: "banners",
    title: {
      ar: "لافتات العرض",
      en: "Display Banners",
    },
    subtitle: {
      ar: "صور العرض الرئيسية",
      en: "Hero banner images",
    },
    icon: ImageIcon,
  },
  {
    id: "features",
    title: {
      ar: "ميزات المتجر",
      en: "Store Features",
    },
    subtitle: {
      ar: "أقسام المميزات مع الأيقونات",
      en: "Feature sections with icons",
    },
    icon: Layout,
  },
  {
    id: "testimonials",
    title: {
      ar: "شهادات العملاء",
      en: "Customer Testimonials",
    },
    subtitle: {
      ar: "آراء ومراجعات العملاء",
      en: "Customer reviews and feedback",
    },
    icon: MessageSquare,
  },
];

interface SectionProps {
  section: (typeof SECTIONS)[0];
  isOpen: boolean;
  onToggle: () => void;
  lang: string;
  dir: string;
  children: React.ReactNode;
}

function AccordionSection({
  section,
  isOpen,
  onToggle,
  lang,
  dir,
  children,
}: SectionProps) {
  const SectionIcon = section.icon;
  return (
    <div className="border border-[rgb(207_195_223)] rounded-lg overflow-hidden animate-fade-up hover:border-[rgb(207_195_223)]/80 transition-colors">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-[rgb(244_242_245)] transition-colors group"
      >
        <div className="flex items-center gap-3 flex-1">
          {SectionIcon && (
            <div className="w-9 h-9 rounded-md bg-[rgb(60_28_84)]/5 flex items-center justify-center flex-shrink-0 group-hover:bg-[rgb(60_28_84)]/10 transition-colors">
              <SectionIcon className="w-5 h-5 text-[rgb(60_28_84)]" />
            </div>
          )}
          <div className={dir === "rtl" ? "text-right" : "text-left"}>
            <h3 className="font-bold text-sm text-[rgb(60_28_84)]">
              {section.title[lang as "ar" | "en"]}
            </h3>
            <p className="text-xs text-[rgb(60_28_84)]/50 mt-0.5">
              {section.subtitle[lang as "ar" | "en"]}
            </p>
          </div>
        </div>
        {/* Chevron */}
        <ChevronDown
          className={`w-5 h-5 text-[rgb(60_28_84)]/60 transition-transform duration-300 flex-shrink-0 ${
            dir === "rtl"
              ? isOpen
                ? "rotate-180"
                : "rotate-0"
              : isOpen
                ? "rotate-180"
                : "rotate-0"
          }`}
        />
      </button>
      {/* Content */}
      {isOpen && (
        <div className="border-t border-[rgb(207_195_223)] bg-white px-5 py-4 animate-fade-down">
          {children}
        </div>
      )}
    </div>
  );
}

export default function AppearanceTab(props: AppearanceTabProps) {
  const {
    lang,
    dir,
    formData,
    setFormData,
    isAddingBanner,
    setIsAddingBanner,
    newBanner,
    setNewBanner,
    banners,
    bannersLoading = false,
    expandedBanner,
    setExpandedBanner,
    isUploadingBanner,
    setIsUploadingBanner,
    isAddingFeature,
    setIsAddingFeature,
    features,
    expandedSection,
    setExpandedSection,
    storeId,
    refetchFeatures,
    refetchBanners,
    handleImageUpload,
    handleSaveBanner,
    isSavingBanner,
    SaveButton,
    showToast,
    setBannerConfirm,
    isMiniPlan, // 👉 Extracted new prop
  } = props;

  const [expandedSections, setExpandedSections] = useState<string[]>([
    "branding",
  ]);
  const [deletingFeature, setDeletingFeature] = useState<
    string | number | null
  >(null);
  const [showCityRates, setShowCityRates] = useState(false);
  const [cityRates, setCityRates] = useState<
    { governorate: string; delivery_cost: number }[]
  >([]);
  const { setActiveNav } = useDashboard();
  const [isDeletingFeature, setIsDeletingFeature] = useState(false);
  const [editingFeature, setEditingFeature] = useState<any>(null);
  const [originalRates, setOriginalRates] = useState<typeof cityRates>([]);
  const [bannerEdits, setBannerEdits] = useState<
    Record<string, { title: string; subtitle: string }>
  >({});
  const [savingBannerId, setSavingBannerId] = useState<string | null>(null);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId],
    );
  };

  // State

  const [loadingRates, setLoadingRates] = useState(false);
  const [isSavingRates, setIsSavingRates] = useState(false);

  // Fetch لما يفتح الـ toggle
  useEffect(() => {
    if (!showCityRates || !storeId) return;
    setLoadingRates(true);
    fetch(`/api/delivery-rates?storeId=${storeId}`)
      .then((r) => r.json())
      .then((data) => {
        const rates =
          data.rates?.length > 0
            ? data.rates
            : [
                { governorate: "بيروت", delivery_cost: 0 },
                { governorate: "لبنان الشمالي", delivery_cost: 0 },
                { governorate: "جبل لبنان", delivery_cost: 0 },
                { governorate: "البقاع", delivery_cost: 0 },
                { governorate: "عكار", delivery_cost: 0 },
                { governorate: "بعلبك-الهرمل", delivery_cost: 0 },
                { governorate: "لبنان الجنوبي", delivery_cost: 0 },
                { governorate: "النبطية", delivery_cost: 0 },
                { governorate: "كسروان-جبيل", delivery_cost: 0 },
              ];

        setCityRates(rates);
        setOriginalRates(rates); // 👈 هون بس
      })
      .finally(() => setLoadingRates(false));
  }, [showCityRates, storeId]);
  const saveCityRates = async () => {
    setIsSavingRates(true);
    try {
      await fetch("/api/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId, rates: cityRates }),
      });
      showToast(
        lang === "ar" ? "تم حفظ الأسعار بنجاح!" : "Rates saved!",
        "success",
      );
    } catch {
      showToast(lang === "ar" ? "فشل الحفظ" : "Save failed", "error");
    } finally {
      setIsSavingRates(false);
    }
  };

  const handleColorChange = (color: string) => {
    setFormData({ ...formData, primary_color: color });
  };

  const handleLogoUpload = async (file: File) => {
    setIsUploadingBanner(true);
    const url = await handleImageUpload(file);
    if (url) {
      setFormData({ ...formData, logo_url: url });
    }
    setIsUploadingBanner(false);
  };

  const handleDeleteFeature = async (featureId: string | number) => {
    setIsDeletingFeature(true);
    try {
      const response = await fetch(`/api/features?id=${featureId}`, {
        method: "DELETE",
        headers: {
          "x-store-id": storeId,
        },
      });
      if (!response.ok) throw new Error("Failed to delete feature");
      setDeletingFeature(null);
      refetchFeatures();
      showToast(
        lang === "ar"
          ? "تم حذف الميزة بنجاح!"
          : "Feature deleted successfully!",
        "success",
      );
    } catch (error) {
      console.error(error);
      showToast(
        lang === "ar" ? "خطأ في حذف الميزة" : "Error deleting feature",
        "error",
      );
    } finally {
      setIsDeletingFeature(false);
    }
  };

  return (
    <div className="space-y-3 w-full" dir={dir}>
      {/* Branding Section (Always visible) */}
      <AccordionSection
        section={SECTIONS[0]}
        isOpen={expandedSections.includes("branding")}
        onToggle={() => toggleSection("branding")}
        lang={lang}
        dir={dir}
      >
        <div className="space-y-6">
          {/* Primary Color */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-3">
              {lang === "ar" ? "اللون الأساسي" : "Primary Color"}
            </label>
            <div className="flex items-center gap-3">
              <div className="flex gap-2">
                <input
                  type="color"
                  value={formData.primary_color || "#3C1C54"}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="w-12 h-12 rounded-lg border-2 border-[rgb(207_195_223)] cursor-pointer hover:border-[rgb(207_195_223)]/60"
                />
              </div>
              <div className="flex-1">
                <input
                  type="text"
                  value={formData.primary_color || "#3C1C54"}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="w-full bg-[rgb(244_242_245)] rounded-sm px-4 py-2 text-sm outline-none border border-transparent focus:border-[rgb(207_195_223)] font-mono"
                  placeholder="#3C1C54"
                />
              </div>
            </div>
            <p className="text-xs text-[rgb(60_28_84)]/40 mt-2">
              {lang === "ar"
                ? "يُستخدم في الأزرار والروابط والعناصر المهمة"
                : "Used in buttons, links, and important elements"}
            </p>
          </div>
          {/* Logo */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-3">
              {lang === "ar" ? "شعار المتجر" : "Store Logo"}
            </label>
            <div className="flex flex-col gap-3">
              {formData.logo_url && (
                <div className="w-full bg-[rgb(244_242_245)] rounded-lg p-4 flex items-center justify-center">
                  <img
                    src={formData.logo_url}
                    alt="Logo"
                    className="max-w-32 max-h-32 object-contain"
                  />
                </div>
              )}
              <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg cursor-pointer hover:bg-[rgb(244_242_245)] transition-colors">
                <Plus className="w-4 h-4 text-[rgb(60_28_84)]/60" />
                <span className="text-sm font-semibold text-[rgb(60_28_84)]">
                  {lang === "ar"
                    ? isUploadingBanner
                      ? "جاري الرفع..."
                      : "اختر شعاراً"
                    : isUploadingBanner
                      ? "Uploading..."
                      : "Choose logo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                  }}
                  disabled={isUploadingBanner}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          {/* Language Selection */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-3">
              {lang === "ar" ? "لغة المتجر" : "Store Language"}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {["ar", "en"].map((lng) => (
                <button
                  key={lng}
                  onClick={() => setFormData({ ...formData, language: lng })}
                  className={`px-4 py-2.5 rounded-sm text-sm font-semibold transition-all border ${
                    formData.language === lng
                      ? "bg-[rgb(60_28_84)] text-white border-[rgb(60_28_84)]"
                      : "bg-[rgb(244_242_245)] text-[rgb(60_28_84)] border-transparent hover:border-[rgb(207_195_223)]"
                  }`}
                >
                  {lng === "ar" ? "العربية" : "English"}
                </button>
              ))}
            </div>
          </div>
          {/* Promo Bar Text */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-3">
              {lang === "ar" ? "نص الشريط الإعلاني" : "Top Promo Bar Text"}
            </label>
            <input
              type="text"
              value={formData.promo_text || ""}
              onChange={(e) =>
                setFormData({ ...formData, promo_text: e.target.value })
              }
              placeholder={
                lang === "ar"
                  ? "مثال: توصيل مجاني للطلبات أكثر من 50 دولار"
                  : "Example: Free delivery for orders over 50$"
              }
              className="w-full bg-[rgb(244_242_245)] rounded-sm px-4 py-2.5 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
              dir={dir}
            />
            <p className="text-xs text-[rgb(60_28_84)]/40 mt-2">
              {lang === "ar"
                ? "يظهر في الأعلى في جميع صفحات المتجر"
                : "Displays at the top of your storefront"}
            </p>
          </div>

          {/* Order Success Message */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-1">
              {lang === "ar" ? "رسالة تأكيد الطلب" : "Order Success Message"}
            </label>

            <input
              type="text"
              value={formData.order_success_message || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  order_success_message: e.target.value,
                })
              }
              placeholder={
                lang === "ar"
                  ? "مثال: شكراً لطلبك! سنتواصل معك قريباً 🎉"
                  : "e.g. Thank you for your order! We'll be in touch soon 🎉"
              }
              className="w-full bg-[rgb(244_242_245)] rounded-sm px-4 py-2.5 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
              dir={dir}
            />
            <p className="text-xs text-[rgb(60_28_84)]/40 my-3">
              {lang === "ar"
                ? "تظهر للعميل في نافذة بعد إتمام الطلب — اختياري"
                : "Shown to the customer in a popup after a successful order — optional"}
            </p>
          </div>
          {/* Delivery Fees */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-[rgb(60_28_84)]/50">
                {lang === "ar" ? "رسوم التوصيل" : "Delivery Fees"}
              </label>
              <button
                onClick={() => setShowCityRates(!showCityRates)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  showCityRates
                    ? "bg-[rgb(60_28_84)] text-white"
                    : "bg-[rgb(244_242_245)] text-[rgb(60_28_84)] hover:bg-[rgb(207_195_223)]"
                }`}
              >
                <MapPin className="w-3 h-3" />
                {lang === "ar" ? "حسب المنطقة" : "By Region"}
              </button>
            </div>

            {!showCityRates && (
              <input
                type="number"
                value={formData.delivery_cost ?? 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    delivery_cost: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
                min="0"
                step="0.01"
                className="w-full bg-[rgb(244_242_245)] rounded-sm px-4 py-2.5 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
              />
            )}

            {showCityRates && (
              <div className="space-y-2 animate-fade-down">
                {loadingRates ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-[rgb(60_28_84)]/50" />
                  </div>
                ) : (
                  <>
                    {/* Rows */}
                    {cityRates.map((rate, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        {/* اسم المحافظة — قابل للتعديل */}
                        <input
                          type="text"
                          value={rate.governorate}
                          onChange={(e) =>
                            setCityRates((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, governorate: e.target.value }
                                  : r,
                              ),
                            )
                          }
                          className="flex-1 bg-[rgb(244_242_245)] rounded-sm px-3 py-2 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                          placeholder={
                            lang === "ar" ? "اسم المنطقة" : "Region name"
                          }
                        />
                        {/* التكلفة */}
                        <input
                          type="number"
                          value={rate.delivery_cost}
                          onChange={(e) =>
                            setCityRates((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      delivery_cost:
                                        parseFloat(e.target.value) || 0,
                                    }
                                  : r,
                              ),
                            )
                          }
                          min="0"
                          step="0.5"
                          className="w-24 bg-[rgb(244_242_245)] rounded-sm px-3 py-2 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                        />
                        <span className="text-xs text-[rgb(60_28_84)]/40">
                          $
                        </span>
                        {/* حذف */}
                        <button
                          onClick={() =>
                            setCityRates((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          className="p-1.5 rounded hover:bg-red-50 text-red-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {/* إضافة منطقة جديدة */}
                    <button
                      onClick={() =>
                        setCityRates((prev) => [
                          ...prev,
                          { governorate: "", delivery_cost: 0 },
                        ])
                      }
                      className="w-full flex items-center justify-center gap-2 py-2 border-2 border-dashed border-[rgb(207_195_223)] rounded-sm text-xs font-semibold text-[rgb(60_28_84)]/60 hover:text-[rgb(60_28_84)] hover:border-[rgb(60_28_84)]/30 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {lang === "ar" ? "إضافة منطقة" : "Add Region"}
                    </button>

                    {/* حفظ */}
                    <button
                      onClick={saveCityRates}
                      disabled={isSavingRates}
                      className="w-full flex items-center justify-center gap-2 mt-1 px-4 py-2.5 rounded-sm text-sm font-semibold bg-[rgb(60_28_84)] text-white hover:bg-[rgb(60_28_84)]/90 disabled:opacity-50 transition-all"
                    >
                      {isSavingRates ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {lang === "ar" ? "حفظ" : "Save"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {/* Save Button */}
          <div className="pt-2">
            <SaveButton />
          </div>
        </div>
      </AccordionSection>

      {/* Site Sections Quick Access (Hidden on Mini Plan) */}
      {!isMiniPlan && (
        <AccordionSection
          section={SECTIONS[1]}
          isOpen={expandedSections.includes("site_sections")}
          onToggle={() => toggleSection("site_sections")}
          lang={lang}
          dir={dir}
        >
          <div className="space-y-4">
            {/* Quick Access Button */}
            <button
              onClick={() => setActiveNav("sections")}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold bg-[rgb(60_28_84)] text-white rounded-sm hover:bg-[rgb(60_28_84)]/90 transition-all shadow-sm"
            >
              <Settings className="w-4 h-4" />
              {lang === "ar" ? "إدارة أقسام الموقع" : "Manage Site Sections"}
            </button>

            <p className="text-xs text-[rgb(60_28_84)]/50 text-center mt-3">
              {lang === "ar"
                ? "انتقل إلى علامة التبويب أقسام للتحكم في الفئات والمنتجات"
                : "Go to Sections tab in sidebar to manage categories"}
            </p>
          </div>
        </AccordionSection>
      )}

      {/* Banners Section (Always visible) */}
      <AccordionSection
        section={SECTIONS[2]}
        isOpen={expandedSections.includes("banners")}
        onToggle={() => toggleSection("banners")}
        lang={lang}
        dir={dir}
      >
        <div className="space-y-4">
          {/* Hero Style Selector */}
          <div>
            <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-3">
              {lang === "ar" ? "نوع الـ Hero" : "Hero Style"}
            </label>
            {props.heroVariantLoading ? (
              <div className="flex gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
                <div className="flex-1 h-9 bg-gray-200 rounded-md animate-pulse" />
                <div className="flex-1 h-9 bg-gray-200 rounded-md animate-pulse" />
              </div>
            ) : (
              <div className="flex bg-gray-50 p-1 rounded-lg border border-gray-200">
                {[
                  { v: "carousel", ar: "سلايدر", en: "Slider" },
                  { v: "overlay", ar: "بانر مع نص", en: "Banner with Text" },
                ].map(({ v, ar, en }) => (
                  <button
                    key={v}
                    onClick={() => props.onHeroVariantChange(v)}
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all ${
                      props.heroVariant === v
                        ? "bg-white text-[rgb(60_28_84)] shadow-sm border border-gray-200"
                        : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                  >
                    {lang === "ar" ? ar : en}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add Banner Button */}
          <button
            onClick={() => setIsAddingBanner(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg hover:bg-[rgb(244_242_245)] transition-colors group"
          >
            <Plus className="w-4 h-4 text-[rgb(60_28_84)] group-hover:scale-110 transition-transform" />
            <span className="text-sm font-semibold text-[rgb(60_28_84)]">
              {lang === "ar" ? "إضافة لافتة جديدة" : "Add New Banner"}
            </span>
          </button>

          {/* Add Banner Form */}
          {isAddingBanner && (
            <div className="bg-[rgb(244_242_245)] rounded-lg p-4 space-y-3 border border-[rgb(207_195_223)]">
              {/* Banner Upload */}
              <div>
                <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                  {lang === "ar" ? "الصورة" : "Image"}
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg cursor-pointer hover:bg-white transition-colors bg-white">
                  <Plus className="w-4 h-4 text-[rgb(60_28_84)]/60" />
                  <span className="text-sm font-semibold text-[rgb(60_28_84)]">
                    {lang === "ar"
                      ? isUploadingBanner
                        ? "جاري الرفع..."
                        : "اختر صورة"
                      : isUploadingBanner
                        ? "Uploading..."
                        : "Choose image"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setIsUploadingBanner(true);
                        handleImageUpload(file).then((url) => {
                          if (url) setNewBanner({ ...newBanner, image: url });
                          setIsUploadingBanner(false);
                        });
                      }
                    }}
                    disabled={isUploadingBanner}
                    className="hidden"
                  />
                </label>
              </div>
              {/* Preview */}
              {newBanner.image && (
                <div className="w-full bg-white rounded-lg p-2">
                  <img
                    src={newBanner.image}
                    alt="Preview"
                    className="w-full h-auto max-h-48 object-cover rounded"
                  />
                </div>
              )}
              {/* Mobile Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                  {lang === "ar"
                    ? "صورة الموبايل (اختياري)"
                    : "Mobile Image (optional)"}
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg cursor-pointer hover:bg-white transition-colors bg-white">
                  <Plus className="w-4 h-4 text-[rgb(60_28_84)]/60" />
                  <span className="text-sm font-semibold text-[rgb(60_28_84)]">
                    {lang === "ar"
                      ? props.isUploadingMobileBanner
                        ? "جاري الرفع..."
                        : newBanner.mobile_image
                          ? "تم الرفع ✓"
                          : "اختر صورة للموبايل"
                      : props.isUploadingMobileBanner
                        ? "Uploading..."
                        : newBanner.mobile_image
                          ? "Uploaded ✓"
                          : "Choose mobile image"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={props.isUploadingMobileBanner}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        props.setIsUploadingMobileBanner?.(true);
                        handleImageUpload(file).then((url) => {
                          if (url)
                            setNewBanner({ ...newBanner, mobile_image: url });
                          props.setIsUploadingMobileBanner?.(false);
                        });
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {newBanner.mobile_image && (
                  <div className="w-full bg-white rounded-lg p-2 mt-2">
                    <img
                      src={newBanner.mobile_image}
                      alt="Mobile Preview"
                      className="w-full h-auto max-h-32 object-cover rounded"
                    />
                  </div>
                )}
              </div>
              {props.heroVariant === "overlay" && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                      {lang === "ar" ? "العنوان" : "Title"}
                    </label>
                    <input
                      type="text"
                      value={newBanner.title || ""}
                      onChange={(e) =>
                        setNewBanner({ ...newBanner, title: e.target.value })
                      }
                      placeholder={
                        lang === "ar" ? "عنوان البانر" : "Banner title"
                      }
                      className="w-full bg-white rounded-sm px-4 py-2.5 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                      dir={dir}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                      {lang === "ar" ? "النص الفرعي" : "Subtitle"}
                    </label>
                    <input
                      type="text"
                      value={newBanner.subtitle || ""}
                      onChange={(e) =>
                        setNewBanner({ ...newBanner, subtitle: e.target.value })
                      }
                      placeholder={
                        lang === "ar" ? "نص إضافي اختياري" : "Optional subtitle"
                      }
                      className="w-full bg-white rounded-sm px-4 py-2.5 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                      dir={dir}
                    />
                  </div>
                </div>
              )}
              {/* Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    setIsAddingBanner(false);
                    setNewBanner({ image: "", active: true, order: 1 });
                  }}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-[rgb(60_28_84)] bg-white rounded-lg hover:opacity-80 transition-opacity"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  onClick={handleSaveBanner}
                  disabled={!newBanner.image || isSavingBanner}
                  className="flex-1 px-4 py-2 text-sm font-semibold bg-[rgb(60_28_84)] text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {lang === "ar" ? "حفظ" : "Save"}
                </button>
              </div>
            </div>
          )}

          {/* Banners List */}
          {bannersLoading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="border border-[rgb(207_195_223)] rounded-lg px-4 py-3 flex items-center justify-between animate-pulse"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-12 h-12 bg-[rgb(244_242_245)] rounded flex-shrink-0" />
                    <div className="space-y-2">
                      <div className="w-24 h-3.5 bg-[rgb(244_242_245)] rounded" />
                      <div className="w-14 h-3 bg-[rgb(244_242_245)] rounded" />
                    </div>
                  </div>
                  <div className="w-4 h-4 bg-[rgb(244_242_245)] rounded flex-shrink-0" />
                </div>
              ))}
            </div>
          ) : banners.length > 0 ? (
            <div className="space-y-2">
              {banners.map((banner: any, index: number) => (
                <div
                  key={banner.id}
                  className="border border-[rgb(207_195_223)] rounded-lg overflow-hidden hover:border-[rgb(207_195_223)]/60 transition-colors"
                >
                  <button
                    onClick={() =>
                      setExpandedBanner(
                        expandedBanner === banner.id ? null : banner.id,
                      )
                    }
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-[rgb(244_242_245)] transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <img
                        src={banner.image}
                        alt="Banner"
                        className="w-12 h-12 object-cover rounded flex-shrink-0"
                      />
                      <div
                        className={dir === "rtl" ? "text-right" : "text-left"}
                      >
                        <p className="text-sm font-semibold text-[rgb(60_28_84)]">
                          {lang === "ar" ? "لافتة #" : "Banner #"}
                          {index + 1}
                        </p>
                        <p className="text-xs text-[rgb(60_28_84)]/50">
                          {banner.active
                            ? lang === "ar"
                              ? "نشط"
                              : "Active"
                            : lang === "ar"
                              ? "معطل"
                              : "Disabled"}
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[rgb(60_28_84)]/60 transition-transform flex-shrink-0 ${
                        expandedBanner === banner.id ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expandedBanner === banner.id && (
                    <div className="border-t border-[rgb(207_195_223)] bg-[rgb(244_242_245)] px-4 py-3 space-y-3">
                      {/* Main Banner Image Edit/Upload */}
                      <div>
                        <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                          {lang === "ar" ? "الصورة الرئيسية" : "Main Image"}
                        </label>
                        {banner.image && (
                          <div className="w-full bg-white rounded-lg p-2 mb-2">
                            <img
                              src={banner.image}
                              alt="Main Banner"
                              className="w-full h-auto max-h-40 object-cover rounded"
                            />
                          </div>
                        )}
                        <label className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg cursor-pointer hover:bg-white transition-colors bg-white">
                          <Plus className="w-4 h-4 text-[rgb(60_28_84)]/60" />
                          <span className="text-xs font-semibold text-[rgb(60_28_84)]">
                            {lang === "ar"
                              ? isUploadingBanner
                                ? "جاري الرفع..."
                                : "تغيير الصورة الرئيسية"
                              : isUploadingBanner
                                ? "Uploading..."
                                : "Change main image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploadingBanner}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setIsUploadingBanner(true);
                                const url = await handleImageUpload(file);
                                if (url) {
                                  await fetch("/api/hero", {
                                    method: "PUT",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      id: banner.id,
                                      image: url,
                                    }),
                                  });
                                  refetchBanners();
                                  showToast(
                                    lang === "ar"
                                      ? "تم تحديث الصورة الرئيسية بنجاح!"
                                      : "Main image updated!",
                                    "success",
                                  );
                                }
                                setIsUploadingBanner(false);
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Mobile Image Edit/Upload */}
                      <div>
                        <label className="block text-xs font-semibold text-[rgb(60_28_84)]/50 mb-2">
                          {lang === "ar"
                            ? "صورة الموبايل (اختياري)"
                            : "Mobile Image (optional)"}
                        </label>
                        {banner.mobile_image && (
                          <div className="relative w-full bg-white rounded-lg p-2 mb-2">
                            <img
                              src={banner.mobile_image}
                              alt="Mobile Banner"
                              className="w-full h-auto max-h-32 object-cover rounded"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/hero", {
                                  method: "PUT",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    id: banner.id,
                                    mobile_image: null,
                                  }),
                                });
                                refetchBanners();
                                showToast(
                                  lang === "ar"
                                    ? "تم حذف صورة الموبايل"
                                    : "Mobile image removed",
                                  "success",
                                );
                              }}
                              className="mt-2 w-full py-1 text-xs font-semibold text-red-500 bg-red-50 rounded hover:bg-red-100 transition-colors"
                            >
                              {lang === "ar"
                                ? "إزالة صورة الموبايل"
                                : "Remove mobile image"}
                            </button>
                          </div>
                        )}
                        <label className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg cursor-pointer hover:bg-white transition-colors bg-white">
                          <Plus className="w-4 h-4 text-[rgb(60_28_84)]/60" />
                          <span className="text-xs font-semibold text-[rgb(60_28_84)]">
                            {lang === "ar"
                              ? props.isUploadingMobileBanner
                                ? "جاري الرفع..."
                                : banner.mobile_image
                                  ? "تغيير صورة الموبايل"
                                  : "رفع صورة للموبايل"
                              : props.isUploadingMobileBanner
                                ? "Uploading..."
                                : banner.mobile_image
                                  ? "Change mobile image"
                                  : "Upload mobile image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={props.isUploadingMobileBanner}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                props.setIsUploadingMobileBanner?.(true);
                                const url = await handleImageUpload(file);
                                if (url) {
                                  await fetch("/api/hero", {
                                    method: "PUT",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      id: banner.id,
                                      mobile_image: url,
                                    }),
                                  });
                                  refetchBanners();
                                  showToast(
                                    lang === "ar"
                                      ? "تم تحديث صورة الموبايل بنجاح!"
                                      : "Mobile image updated!",
                                    "success",
                                  );
                                }
                                props.setIsUploadingMobileBanner?.(false);
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {props.heroVariant === "overlay" && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={
                              bannerEdits[banner.id]?.title ??
                              banner.title ??
                              ""
                            }
                            onChange={(e) =>
                              setBannerEdits((prev) => ({
                                ...prev,
                                [banner.id]: {
                                  title: e.target.value,
                                  subtitle:
                                    prev[banner.id]?.subtitle ??
                                    banner.subtitle ??
                                    "",
                                },
                              }))
                            }
                            placeholder={
                              lang === "ar" ? "عنوان البانر" : "Banner title"
                            }
                            className="w-full bg-white rounded-sm px-3 py-2 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                            dir={dir}
                          />
                          <input
                            type="text"
                            value={
                              bannerEdits[banner.id]?.subtitle ??
                              banner.subtitle ??
                              ""
                            }
                            onChange={(e) =>
                              setBannerEdits((prev) => ({
                                ...prev,
                                [banner.id]: {
                                  title:
                                    prev[banner.id]?.title ??
                                    banner.title ??
                                    "",
                                  subtitle: e.target.value,
                                },
                              }))
                            }
                            placeholder={
                              lang === "ar"
                                ? "نص فرعي اختياري"
                                : "Optional subtitle"
                            }
                            className="w-full bg-white rounded-sm px-3 py-2 text-sm text-[rgb(60_28_84)] outline-none border border-transparent focus:border-[rgb(207_195_223)] transition-all"
                            dir={dir}
                          />
                          <button
                            type="button"
                            disabled={savingBannerId === banner.id}
                            onClick={async () => {
                              const currentTitle =
                                bannerEdits[banner.id]?.title ??
                                banner.title ??
                                "";
                              const currentSubtitle =
                                bannerEdits[banner.id]?.subtitle ??
                                banner.subtitle ??
                                "";
                              setSavingBannerId(banner.id);
                              try {
                                const res = await fetch("/api/hero", {
                                  method: "PUT",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    id: banner.id,
                                    title: currentTitle,
                                    subtitle: currentSubtitle,
                                  }),
                                });
                                if (!res.ok) throw new Error("Failed");
                                await refetchBanners();
                                showToast(
                                  lang === "ar"
                                    ? "تم حفظ تعديلات البانر بنجاح!"
                                    : "Banner changes saved!",
                                  "success",
                                );
                              } catch {
                                showToast(
                                  lang === "ar"
                                    ? "فشل حفظ التعديلات"
                                    : "Failed to save changes",
                                  "error",
                                );
                              } finally {
                                setSavingBannerId(null);
                              }
                            }}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[rgb(60_28_84)] rounded hover:opacity-90 transition-opacity disabled:opacity-50"
                          >
                            {savingBannerId === banner.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            {lang === "ar" ? "حفظ التعديلات" : "Save Changes"}
                          </button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            setBannerConfirm({
                              isOpen: true,
                              action: "toggle",
                              banner,
                              loading: false,
                            })
                          }
                          className="flex-1 px-3 py-2 text-xs font-semibold text-[rgb(60_28_84)] bg-white rounded hover:opacity-80 transition-opacity"
                        >
                          {banner.active
                            ? lang === "ar"
                              ? "تعطيل"
                              : "Disable"
                            : lang === "ar"
                              ? "تفعيل"
                              : "Enable"}
                        </button>
                        <button
                          onClick={() =>
                            setBannerConfirm({
                              isOpen: true,
                              action: "delete",
                              banner,
                              loading: false,
                            })
                          }
                          className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-red-500 rounded hover:bg-red-600 transition-colors"
                        >
                          {lang === "ar" ? "حذف" : "Delete"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-[rgb(60_28_84)]/50">
                {lang === "ar" ? "لا توجد لافتات حتى الآن" : "No banners yet"}
              </p>
            </div>
          )}
        </div>
      </AccordionSection>

      {/* Features Section (Hidden on Mini Plan) */}
      {!isMiniPlan && (
        <AccordionSection
          section={SECTIONS[3]}
          isOpen={expandedSections.includes("features")}
          onToggle={() => toggleSection("features")}
          lang={lang}
          dir={dir}
        >
          <div className="space-y-4">
            {/* Add Feature Button */}
            <button
              onClick={() => {
                setEditingFeature(null);
                setIsAddingFeature(true);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[rgb(207_195_223)] rounded-lg hover:bg-[rgb(244_242_245)] transition-colors group"
            >
              <Plus className="w-4 h-4 text-[rgb(60_28_84)] group-hover:scale-110 transition-transform" />
              <span className="text-sm font-semibold text-[rgb(60_28_84)]">
                {lang === "ar" ? "إضافة ميزة جديدة" : "Add New Feature"}
              </span>
            </button>

            {/* Add/Edit Feature Form */}
            {(isAddingFeature || editingFeature) && (
              <FeatureForm
                lang={lang}
                dir={dir}
                storeId={storeId}
                featureId={editingFeature?.id}
                initialData={editingFeature}
                onCancel={() => {
                  setIsAddingFeature(false);
                  setEditingFeature(null);
                }}
                onSuccess={() => {
                  setIsAddingFeature(false);
                  setEditingFeature(null);
                  refetchFeatures();
                  showToast(
                    lang === "ar"
                      ? "تم حفظ الميزة بنجاح!"
                      : "Feature saved successfully!",
                    "success",
                  );
                }}
              />
            )}

            {/* Features List */}
            {features.length > 0 ? (
              <div className="space-y-2">
                {features.map((feature: any, index: number) => {
                  // Safely extract the component dynamically based on the DB string
                  const DynamicIcon =
                    feature.icon_name && (LucideIcons as any)[feature.icon_name]
                      ? (LucideIcons as any)[feature.icon_name]
                      : null;

                  return (
                    <div
                      key={feature.id}
                      className="border border-[rgb(207_195_223)] rounded-lg overflow-hidden hover:border-[rgb(207_195_223)]/60 transition-colors"
                    >
                      <button
                        onClick={() =>
                          setExpandedSection(
                            expandedSection === index ? null : index,
                          )
                        }
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[rgb(244_242_245)] transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-9 h-9 rounded-md bg-[rgb(60_28_84)]/5 flex items-center justify-center flex-shrink-0">
                            {DynamicIcon ? (
                              <DynamicIcon className="w-5 h-5 text-[rgb(60_28_84)]" />
                            ) : (
                              <span className="text-xs font-semibold text-[rgb(60_28_84)]">
                                {feature.icon_name?.[0] || "✓"}
                              </span>
                            )}
                          </div>
                          <div
                            className={
                              dir === "rtl" ? "text-right" : "text-left"
                            }
                          >
                            <p className="text-sm font-semibold text-[rgb(60_28_84)]">
                              {feature.title}
                            </p>
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[rgb(60_28_84)]/60 transition-transform flex-shrink-0 ${
                            expandedSection === index ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {expandedSection === index && (
                        <div className="border-t border-[rgb(207_195_223)] bg-[rgb(244_242_245)] px-4 py-3 space-y-3">
                          <div className="bg-white rounded p-3 space-y-3 text-sm">
                            <div>
                              <p className="text-xs font-semibold text-[rgb(60_28_84)]/50">
                                {lang === "ar" ? "الأيقونة" : "Icon"}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                {DynamicIcon && (
                                  <DynamicIcon className="w-4 h-4 text-[rgb(60_28_84)]/70" />
                                )}
                                <p className="text-sm text-[rgb(60_28_84)] font-mono">
                                  {feature.icon_name}
                                </p>
                              </div>
                            </div>
                          </div>
                          {/* Action Buttons */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingFeature(feature);
                                setIsAddingFeature(false);
                                setExpandedSection(null);
                              }}
                              className="flex-1 px-3 py-2 text-xs font-semibold text-[rgb(60_28_84)] bg-white rounded hover:opacity-80 transition-opacity flex items-center justify-center gap-1"
                            >
                              <Edit2 className="w-3 h-3" />
                              {lang === "ar" ? "تعديل" : "Edit"}
                            </button>
                            <button
                              onClick={() => setDeletingFeature(feature.id)}
                              className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-red-500 rounded hover:bg-red-600 transition-colors flex items-center justify-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              {lang === "ar" ? "حذف" : "Delete"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-[rgb(60_28_84)]/50">
                  {lang === "ar" ? "لا توجد ميزات حتى الآن" : "No features yet"}
                </p>
              </div>
            )}
          </div>
        </AccordionSection>
      )}

      {/* Testimonials Section (Hidden on Mini Plan) */}
      {!isMiniPlan && (
        <AccordionSection
          section={SECTIONS[4]}
          isOpen={expandedSections.includes("testimonials")}
          onToggle={() => toggleSection("testimonials")}
          lang={lang}
          dir={dir}
        >
          <Testimonials dir={dir} />
        </AccordionSection>
      )}

      {/* Delete Feature Confirmation Modal */}
      {deletingFeature && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-lg">
            <h3 className="font-bold text-lg text-[rgb(60_28_84)] mb-2">
              {lang === "ar" ? "تأكيد الحذف" : "Confirm Delete"}
            </h3>
            <p className="text-sm text-[rgb(60_28_84)]/70 mb-6">
              {lang === "ar"
                ? "هل أنت متأكد من حذف هذه الميزة؟ لا يمكن التراجع عن هذا الإجراء."
                : "Are you sure you want to delete this feature? This action cannot be undone."}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeletingFeature(null)}
                disabled={isDeletingFeature}
                className="flex-1 px-4 py-2 text-sm font-semibold text-[rgb(60_28_84)] bg-[rgb(244_242_245)] rounded-lg hover:opacity-80 transition-opacity disabled:opacity-50"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                onClick={() => handleDeleteFeature(deletingFeature)}
                disabled={isDeletingFeature}
                className="flex-1 px-4 py-2 text-sm font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingFeature ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {lang === "ar" ? "جاري الحذف..." : "Deleting..."}
                  </>
                ) : lang === "ar" ? (
                  "حذف"
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
