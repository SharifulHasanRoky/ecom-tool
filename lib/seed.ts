import type { Order, OrderItem, Product, StoreData } from './types';

function daysAgo(days: number, hour = 11): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor(Math.random() * 50) + 5, 0, 0);
  return d.toISOString();
}

export function emptyData(): StoreData {
  return {
    products: [],
    orders: [],
    adjustments: [],
    settings: { storeName: 'My Store', currency: 'BDT', lowStockThreshold: 10 },
    initialized: true,
  };
}

export function demoData(): StoreData {
  const products: Product[] = [
    { id: 'p1', name: 'Wireless Bluetooth Earbuds', sku: 'ELC-001', category: 'Electronics', price: 1450, cost: 950, stock: 42 },
    { id: 'p2', name: 'Cotton T-Shirt (Black)', sku: 'CLO-001', category: 'Clothing', price: 550, cost: 320, stock: 120 },
    { id: 'p3', name: 'Stainless Steel Water Bottle 1L', sku: 'HOM-001', category: 'Home & Living', price: 780, cost: 450, stock: 65 },
    { id: 'p4', name: 'Organic Honey 500g', sku: 'GRO-001', category: 'Grocery', price: 620, cost: 400, stock: 30 },
    { id: 'p5', name: 'Leather Wallet', sku: 'FAS-001', category: 'Fashion', price: 890, cost: 520, stock: 25 },
    { id: 'p6', name: 'LED Desk Lamp', sku: 'HOM-002', category: 'Home & Living', price: 1150, cost: 700, stock: 18 },
    { id: 'p7', name: 'Gentle Face Wash 100ml', sku: 'BEA-001', category: 'Beauty', price: 340, cost: 180, stock: 7 },
    { id: 'p8', name: 'Notebook Set (3 pcs)', sku: 'STA-001', category: 'Stationery', price: 260, cost: 140, stock: 200 },
  ];

  const byId = (id: string) => products.find((p) => p.id === id)!;
  const item = (id: string, qty: number): OrderItem => {
    const p = byId(id);
    return { productId: p.id, name: p.name, sku: p.sku, price: p.price, cost: p.cost, qty };
  };

  let seq = 1000;
  const mk = (
    days: number,
    customerName: string,
    phone: string,
    address: string,
    items: OrderItem[],
    deliveryCharge: number,
    discount: number,
    status: Order['status']
  ): Order => {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    seq += 1;
    return {
      id: 'seed-' + seq,
      orderNo: 'ORD-' + seq,
      customerName,
      phone,
      address,
      items,
      subtotal,
      deliveryCharge,
      discount,
      total: subtotal + deliveryCharge - discount,
      status,
      createdAt: daysAgo(days),
    };
  };

  const orders: Order[] = [
    mk(0, 'Rahim Uddin', '01711223344', 'House 12, Road 5, Dhanmondi, Dhaka', [item('p1', 1), item('p7', 2)], 60, 0, 'Pending'),
    mk(1, 'Fatema Begum', '01822334455', 'Block C, Bashundhara R/A, Dhaka', [item('p4', 2)], 60, 0, 'Confirmed'),
    mk(3, 'Tanvir Hasan', '01933445566', 'Mirpur 10, Dhaka', [item('p2', 3), item('p8', 1)], 60, 100, 'Shipped'),
    mk(5, 'Nusrat Jahan', '01644556677', 'Uttara Sector 7, Dhaka', [item('p3', 1), item('p6', 1)], 80, 0, 'Delivered'),
    mk(8, 'Arif Chowdhury', '01555667788', 'Agrabad, Chattogram', [item('p5', 1)], 120, 0, 'Delivered'),
    mk(11, 'Sharmin Akter', '01766778899', 'Zindabazar, Sylhet', [item('p7', 3), item('p4', 1)], 120, 50, 'Delivered'),
    mk(14, 'Imran Hossain', '01877889900', 'Banani DOHS, Dhaka', [item('p1', 2)], 60, 0, 'Delivered'),
    mk(18, 'Ruma Parvin', '01988990011', 'Rajshahi Sadar, Rajshahi', [item('p2', 2), item('p5', 1)], 120, 0, 'Shipped'),
    mk(22, 'Kamal Mia', '01699001122', 'Khulna Sadar, Khulna', [item('p8', 5)], 120, 0, 'Cancelled'),
    mk(26, 'Sadia Afrin', '01500112233', 'Gulshan 1, Dhaka', [item('p6', 1), item('p3', 2)], 60, 0, 'Delivered'),
  ];

  return {
    products,
    orders,
    adjustments: [],
    settings: { storeName: 'My Store', currency: 'BDT', lowStockThreshold: 10 },
    initialized: true,
  };
}
