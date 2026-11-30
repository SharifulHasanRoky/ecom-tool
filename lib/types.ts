export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number; // selling price
  cost: number; // cost price
  stock: number;
  imageUrl?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number; // unit selling price at time of order
  cost: number; // unit cost at time of order (for profit calc)
  qty: number;
}

export interface Order {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string; // ISO string
}

export interface StockAdjustment {
  id: string;
  productId: string;
  productName: string;
  delta: number; // + added, - removed
  reason: string;
  date: string; // ISO string
}

export type Currency = 'BDT' | 'USD';

export interface Settings {
  storeName: string;
  currency: Currency;
  lowStockThreshold: number;
}

export interface StoreData {
  products: Product[];
  orders: Order[];
  adjustments: StockAdjustment[];
  settings: Settings;
  initialized: boolean; // true once seeded or user data exists (prevents reseeding after "clear all")
}

export interface CustomerSummary {
  phone: string;
  name: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
}
