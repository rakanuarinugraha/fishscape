export type UserRole = 'customer' | 'seller' | 'admin'
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type SellerRequestStatus = 'pending' | 'approved' | 'rejected'
export type PaymentStatus =
  | 'pending'
  | 'capture'
  | 'settlement'
  | 'deny'
  | 'cancel'
  | 'expire'
  | 'failure'
  | 'refund'

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  address: string | null
  role: UserRole
  created_at: string
}

export interface SellerRequest {
  id: string
  user_id: string
  store_name: string
  status: SellerRequestStatus
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
}

export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  stock: number
  image_url: string | null
  category_id: string | null
  is_active: boolean
  created_at: string
  categories?: Category | Category[] | null
}

export interface Order {
  id: string
  user_id: string
  status: OrderStatus
  total_amount: number
  shipping_address: string
  customer_name: string | null
  customer_email: string | null
  customer_phone: string | null
  midtrans_order_id: string | null
  midtrans_transaction_id: string | null
  payment_method: string | null
  payment_status: PaymentStatus
  payment_token: string | null
  payment_url: string | null
  paid_at: string | null
  inventory_deducted_at: string | null
  confirmation_email_sent_at: string | null
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  product_name: string
  product_image_url: string | null
  quantity: number
  price_at_purchase: number
  products?: Product
}

export interface CartItem {
  product: Product
  quantity: number
}
