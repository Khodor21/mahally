// types/api.ts - UPDATED VARIANT TYPES

export interface VariantOption {
  id: string;
  value: string; // e.g., "100ml", "Red", "John Doe", "2024"
  price?: number; // Optional: price override for this option
  stock?: number; // Optional: stock for this option
  meta?: {
    // ← جديد
    hex?: string;
    sizeLabel?: string;
  };
}

export interface VariantGroup {
  id: string;
  title: string; // e.g., "Volume", "Color", "Author", "Year"
  description?: string; // Optional help text for admins
  allowPrice: boolean; // Whether to show price input for options
  allowStock: boolean; // Whether to track stock per option
  options: VariantOption[];
  type: "select" | "text" | "size" | "color"; // ← أضف size و color
}

export interface ProductReview {
  name: string;
  gender: string;
  start: number;
  comment: string;
}

export interface Product {
  id: string;
  store_id: string;
  title: string;
  description: string;
  price: number;
  discount_price?: number | null;
  cost_price?: number | null;
  stock: number;
  images: string[];
  category_id?: string;
  variantGroups?: VariantGroup[];
  sales_count?: number;
  pin: boolean;
  preorder_enabled?: boolean;
  preorder_label?: string | null;
  created_at: string;
  gift: boolean;
  review?: ProductReview | null;
}

export interface ProductFormData {
  title: string;
  description: string;
  price: string;
  discount_price?: string;
  cost_price?: string;
  stock: string;
  images: string[];
  category_id: string;
  variantGroups?: VariantGroup[];
  pin?: boolean;
  preorder_enabled?: boolean;
  preorder_label?: string;
  gift?: boolean;
  review?: ProductReview | null;
}

// ============================================
// REST OF TYPES (copied from your api.ts)
// ============================================

export interface Testimonial {
  id: number;
  name: string;
  role?: string | null;
  content: string;
  rating: number;
  avatar?: string;
}

export interface TestimonialFormData {
  name: string;
  role?: string | null;
  content: string;
  rating: number;
  avatar?: string;
}

export interface TestimonialsList {
  testimonials: Testimonial[];
}

export interface FaqItem {
  id?: number;
  question: {
    ar: string;
    en: string;
  };
  answer: {
    ar: string;
    en: string;
  };
}

export interface FaqList {
  faqs: FaqItem[];
}

export interface OrderItem {
  id: string;
  qty: number;
  title?: string;
  price?: number;
  original_price?: number;
  variant_json?:
    | string
    | Record<string, { id: string; value: string; stock?: number }>
    | null;

  image?: string;
  total?: number;
  is_preorder?: boolean;
}

export interface Order {
  id: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  city?: string;
  address?: string;
  total: number;
  subtotal?: number;
  shipping?: number;
  status: "pending" | "processing" | "completed" | "cancelled";
  created_at: string;
  order_items: OrderItem[];
  payment_method?: string;
  notes?: string;
  discount_amount?: number;
  coupon_code?: string;
  has_preorder?: boolean;
}

export interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  governorate: string;
  created_at: string;
}

export interface Coupon {
  id: string;
  store_id: string;
  code: string;
  type: "percentage" | "fixed";
  discount: number;
  description?: string;
  min_purchase: number;
  max_uses: number;
  max_uses_per_customer: number;
  expiry_date: string;
  is_active: boolean;
  used_count: number;
  created_at: string;
  updated_at: string;
  last_used_at?: string;
}

export interface Category {
  has_children: boolean;
  id: string;
  parent_id: string | null;
  store_id?: string;
  title: string;
  logo_url?: string;
  product_count: number;
  created_at: string;
}

export interface StoreData {
  id: string;
  admin_name: string;
  admin_email: string;
  language: "ar" | "en";
  email?: string;
  store_name: string;
  slug: string;
  location: string | null;
  phone: string | null;
  store_type: string | null;
  created_at: string;
  delivery_cost?: number | null;
  is_active: boolean;

  primary_color?: string;
  promo_text?: string;
  logo_url?: string;
  description?: string;
  payment_methods?: string[];
  privacy_policy?: string;
  shipping_policy?: string;
  return_policy?: string;

  whatsapp_number?: string;
  instagram_url?: string;
  facebook_url?: string;
  tiktok_url?: string;
  twitter_url?: string;
  snapchat_url?: string;

  testimonials?: TestimonialsList;
  faq?: FaqList;
  order_success_message?: string;
  category_display_style?: "grid" | "list";
}

export interface Feature {
  id: number;
  store_id: string;
  title: string;
  description: string;
  icon_name: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateFeatureRequest {
  title: string;
  description: string;
  icon_name: string;
  display_order?: number;
  is_active?: boolean;
}

export interface UpdateFeatureRequest {
  title?: string;
  description?: string;
  icon_name?: string;
  display_order?: number;
  is_active?: boolean;
}

export interface FeatureResponse {
  success: boolean;
  data?: Feature | Feature[];
  error?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export type Lang = "ar" | "en";

export interface CouponFormData {
  code: string;
  type: "percentage" | "fixed";
  discount: number;
  description?: string;
  minPurchase: number;
  maxUses: number;
  maxUsesPerCustomer: number;
  expiryDate: string;
  isActive: boolean;
}

export interface CategoryFormData {
  title: string;
  logo_url?: string;
}

export interface HeroBannerFormData {
  image?: string;
  active?: boolean;
  order?: number;
  title?: string | null;
  subtitle?: string | null;
  mobile_image?: string | null;
}

export interface HeroBanner {
  id: string;
  store_id?: string;
  image: string;
  active: boolean;
  order: number;
  title?: string | null;
  subtitle?: string | null;
  mobile_image?: string | null;

  created_at?: string;
  updated_at?: string;
}

export type NavItem =
  | "home"
  | "orders"
  | "products"
  | "customers"
  | "analytics"
  | "settings"
  | "categories"
  | "ai"
  | "storefront"
  | "coupons"
  | "occasions"
  | "partnerships";

export type Language = "ar" | "en";
