export type ProductStatus = "active" | "inactive";
export type PaymentMethod = "razorpay" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed";
export type OrderStatus =
  | "new"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  color_theme: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  images: string[];
  regular_price: number;
  offer_price: number | null;
  min_order_qty: number;
  bulk_threshold: number;
  bulk_order_price: number | null;
  stock: number;
  status: ProductStatus;
  is_featured: boolean;
  is_most_ordered: boolean;
  is_upcoming: boolean;
  is_customisable: boolean;
  includes: string[];
  created_at?: string;
  updated_at?: string;
}

export interface Review {
  id: string;
  customer_name: string;
  location: string;
  rating: number;
  comment: string;
  image_url: string | null;
  is_approved: boolean;
  created_at?: string;
}

export interface SpinnerPrize {
  id: string;
  label: string;
  type: "none" | "free_set" | "percent";
  value: number;
  weight: number;
  color: string;
}

export interface SpinnerConfig {
  id: number;
  is_enabled: boolean;
  min_sets: number;
  one_spin_per_phone: boolean;
  prizes: SpinnerPrize[];
}

export interface AppliedSpinReward {
  couponCode: string;
  phone: string;
  prize: SpinnerPrize;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  subTagline: string;
  whatsappNumber: string;
  phoneDisplay: string;
  instagramUrl: string;
  address: string;
  deliveryHighlight: string;
  completedOrders: string;
  announcement: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  customisationNote?: string;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  house_no: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  delivery_instructions: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  subtotal: number;
  bulk_discount: number;
  spinner_discount: number;
  spinner_coupon_code: string | null;
  spinner_prize_label: string | null;
  final_amount: number;
  total_sets: number;
  created_at: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  customisation_note: string;
}
