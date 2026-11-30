'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Settings,
  StockAdjustment,
  StoreData,
} from './types';
import { demoData, emptyData } from './seed';
import { uid } from './utils';

const STORAGE_KEY = 'ems-store-v1';

export interface NewOrderInput {
  customerName: string;
  phone: string;
  address: string;
  items: { productId: string; qty: number }[];
  deliveryCharge: number;
  discount: number;
}

interface StoreContextValue {
  ready: boolean;
  data: StoreData;
  settings: Settings;
  // products
  addProduct: (p: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, p: Partial<Omit<Product, 'id'>>) => void;
  deleteProduct: (id: string) => void;
  importProducts: (rows: Omit<Product, 'id'>[]) => number;
  // inventory
  adjustStock: (productId: string, delta: number, reason: string) => void;
  // orders
  createOrder: (input: NewOrderInput) => Order;
  setOrderStatus: (orderId: string, status: OrderStatus) => void;
  deleteOrder: (orderId: string) => void;
  // settings / data
  updateSettings: (s: Partial<Settings>) => void;
  exportBackup: () => string;
  importBackup: (json: string) => boolean;
  clearAllData: () => void;
  loadDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function applyStockDelta(
  products: Product[],
  items: { productId: string; qty: number }[],
  sign: 1 | -1
): Product[] {
  const deltas = new Map<string, number>();
  for (const it of items) {
    deltas.set(it.productId, (deltas.get(it.productId) ?? 0) + it.qty * sign);
  }
  return products.map((p) =>
    deltas.has(p.id) ? { ...p, stock: p.stock + (deltas.get(p.id) ?? 0) } : p
  );
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoreData | null>(null);
  const [ready, setReady] = useState(false);

  // Load once on mount: existing data, or seed demo data on first ever run.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoreData;
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          setData(parsed);
        } else {
          setData(demoData());
        }
      } else {
        setData(demoData());
      }
    } catch {
      setData(demoData());
    }
    setReady(true);
  }, []);

  // Persist on every change (skip the initial null state).
  useEffect(() => {
    if (data) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // storage full or unavailable — app keeps working in memory
      }
    }
  }, [data]);

  const addProduct = useCallback((p: Omit<Product, 'id'>) => {
    setData((prev) =>
      prev ? { ...prev, products: [...prev.products, { ...p, id: uid() }] } : prev
    );
  }, []);

  const updateProduct = useCallback(
    (id: string, patch: Partial<Omit<Product, 'id'>>) => {
      setData((prev) =>
        prev
          ? {
              ...prev,
              products: prev.products.map((p) =>
                p.id === id ? { ...p, ...patch } : p
              ),
            }
          : prev
      );
    },
    []
  );

  const deleteProduct = useCallback((id: string) => {
    setData((prev) =>
      prev
        ? { ...prev, products: prev.products.filter((p) => p.id !== id) }
        : prev
    );
  }, []);

  const importProducts = useCallback((rows: Omit<Product, 'id'>[]): number => {
    let count = 0;
    setData((prev) => {
      if (!prev) return prev;
      const bySku = new Map(prev.products.map((p) => [p.sku.toLowerCase(), p]));
      const products = [...prev.products];
      for (const row of rows) {
        const existing = row.sku ? bySku.get(row.sku.toLowerCase()) : undefined;
        if (existing) {
          const idx = products.findIndex((p) => p.id === existing.id);
          products[idx] = { ...existing, ...row };
        } else {
          products.push({ ...row, id: uid() });
        }
        count++;
      }
      return { ...prev, products };
    });
    return count;
  }, []);

  const adjustStock = useCallback(
    (productId: string, delta: number, reason: string) => {
      setData((prev) => {
        if (!prev) return prev;
        const product = prev.products.find((p) => p.id === productId);
        if (!product || delta === 0) return prev;
        const adj: StockAdjustment = {
          id: uid(),
          productId,
          productName: product.name,
          delta,
          reason: reason || 'Manual adjustment',
          date: new Date().toISOString(),
        };
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p
          ),
          adjustments: [adj, ...prev.adjustments],
        };
      });
    },
    []
  );

  const createOrder = useCallback((input: NewOrderInput): Order => {
    const now = new Date();
    let created!: Order;
    setData((prev) => {
      if (!prev) return prev;
      const items: OrderItem[] = input.items
        .map((line) => {
          const p = prev.products.find((x) => x.id === line.productId);
          if (!p) return null;
          return {
            productId: p.id,
            name: p.name,
            sku: p.sku,
            price: p.price,
            cost: p.cost,
            qty: line.qty,
          } as OrderItem;
        })
        .filter((x): x is OrderItem => x !== null);
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const maxNo = prev.orders.reduce((m, o) => {
        const n = parseInt(o.orderNo.replace(/\D/g, ''), 10);
        return Number.isNaN(n) ? m : Math.max(m, n);
      }, 1000);
      created = {
        id: uid(),
        orderNo: 'ORD-' + (maxNo + 1),
        customerName: input.customerName,
        phone: input.phone,
        address: input.address,
        items,
        subtotal,
        deliveryCharge: input.deliveryCharge,
        discount: input.discount,
        total: subtotal + input.deliveryCharge - input.discount,
        status: 'Pending',
        createdAt: now.toISOString(),
      };
      return {
        ...prev,
        products: applyStockDelta(prev.products, input.items, -1),
        orders: [created, ...prev.orders],
      };
    });
    return created;
  }, []);

  const setOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setData((prev) => {
        if (!prev) return prev;
        const order = prev.orders.find((o) => o.id === orderId);
        if (!order || order.status === status) return prev;
        let products = prev.products;
        if (status === 'Cancelled') {
          // restore stock
          products = applyStockDelta(products, order.items, 1);
        } else if (order.status === 'Cancelled') {
          // un-cancelling: deduct again
          products = applyStockDelta(products, order.items, -1);
        }
        return {
          ...prev,
          products,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, status } : o
          ),
        };
      });
    },
    []
  );

  const deleteOrder = useCallback((orderId: string) => {
    setData((prev) => {
      if (!prev) return prev;
      const order = prev.orders.find((o) => o.id === orderId);
      if (!order) return prev;
      const products =
        order.status !== 'Cancelled'
          ? applyStockDelta(prev.products, order.items, 1)
          : prev.products;
      return {
        ...prev,
        products,
        orders: prev.orders.filter((o) => o.id !== orderId),
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((prev) =>
      prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev
    );
  }, []);

  const exportBackup = useCallback((): string => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importBackup = useCallback((json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as StoreData;
      if (
        !parsed ||
        !Array.isArray(parsed.products) ||
        !Array.isArray(parsed.orders) ||
        !parsed.settings
      ) {
        return false;
      }
      setData({
        products: parsed.products,
        orders: parsed.orders,
        adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
        settings: {
          storeName: parsed.settings.storeName || 'My Store',
          currency: parsed.settings.currency === 'USD' ? 'USD' : 'BDT',
          lowStockThreshold: Number(parsed.settings.lowStockThreshold) || 10,
        },
        initialized: true,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const clearAllData = useCallback(() => setData(emptyData()), []);
  const loadDemoData = useCallback(() => setData(demoData()), []);

  const value = useMemo<StoreContextValue | null>(() => {
    if (!data) return null;
    return {
      ready,
      data,
      settings: data.settings,
      addProduct,
      updateProduct,
      deleteProduct,
      importProducts,
      adjustStock,
      createOrder,
      setOrderStatus,
      deleteOrder,
      updateSettings,
      exportBackup,
      importBackup,
      clearAllData,
      loadDemoData,
    };
  }, [
    data,
    ready,
    addProduct,
    updateProduct,
    deleteProduct,
    importProducts,
    adjustStock,
    createOrder,
    setOrderStatus,
    deleteOrder,
    updateSettings,
    exportBackup,
    importBackup,
    clearAllData,
    loadDemoData,
  ]);

  if (!value) {
    return (
      <div className="app-loading">
        <p>Loading store…</p>
      </div>
    );
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
