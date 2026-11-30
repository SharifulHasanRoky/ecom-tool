'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';
import { fmtDate, fmtMoney } from '@/lib/utils';
import { EmptyState, StatusBadge } from './ui';

interface LineDraft {
  productId: string;
  qty: number;
}

export default function OrdersView() {
  const { data, settings, createOrder, setOrderStatus } = useStore();
  const router = useRouter();
  const cur = settings.currency;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [showForm, setShowForm] = useState(false);

  // create-order form state
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [picker, setPicker] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('60');
  const [discount, setDiscount] = useState('0');
  const [error, setError] = useState('');

  const filtered = useMemo(
    () =>
      [...data.orders]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .filter((o) => {
          const matchesStatus =
            statusFilter === 'All' || o.status === statusFilter;
          const q = search.toLowerCase();
          const matchesSearch =
            o.orderNo.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.phone.includes(q);
          return matchesStatus && matchesSearch;
        }),
    [data.orders, search, statusFilter]
  );

  const lineDetails = lines.map((l) => {
    const p = data.products.find((x) => x.id === l.productId);
    return { ...l, product: p, amount: p ? p.price * l.qty : 0 };
  });
  const subtotal = lineDetails.reduce((s, l) => s + l.amount, 0);
  const total =
    subtotal + (parseFloat(deliveryCharge) || 0) - (parseFloat(discount) || 0);

  const addLine = () => {
    if (!picker) return;
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === picker);
      if (existing) {
        return prev.map((l) =>
          l.productId === picker ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...prev, { productId: picker, qty: 1 }];
    });
    setPicker('');
  };

  const submitOrder = () => {
    setError('');
    if (!customerName.trim() || !phone.trim()) {
      setError('Customer name and phone are required.');
      return;
    }
    if (lines.length === 0) {
      setError('Add at least one product to the order.');
      return;
    }
    for (const l of lineDetails) {
      if (l.product && l.qty > l.product.stock) {
        setError(
          `Not enough stock for "${l.product.name}" (available: ${l.product.stock}).`
        );
        return;
      }
    }
    const order = createOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      items: lines,
      deliveryCharge: parseFloat(deliveryCharge) || 0,
      discount: parseFloat(discount) || 0,
    });
    router.push(`/orders/${order.id}`);
  };

  return (
    <div>
      <div className="page-head row-between">
        <div>
          <h1>Orders</h1>
          <p className="page-sub">{data.orders.length} orders total</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm((s) => !s)}
        >
          {showForm ? 'Close Form' : '+ New Order'}
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="card-title">Create Order</h2>
          {error && <div className="notice notice-error">{error}</div>}
          <div className="form-grid">
            <label>
              Customer Name *
              <input
                className="input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>
            <label>
              Phone *
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </label>
            <label className="span-2">
              Address
              <input
                className="input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>
          </div>

          <div className="add-line">
            <select
              className="input grow"
              value={picker}
              onChange={(e) => setPicker(e.target.value)}
            >
              <option value="">Select a product…</option>
              {data.products.map((p) => (
                <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                  {p.name} — {fmtMoney(p.price, cur)} (stock: {p.stock})
                </option>
              ))}
            </select>
            <button className="btn" onClick={addLine}>
              Add Item
            </button>
          </div>

          {lineDetails.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Unit Price</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lineDetails.map((l) => (
                  <tr key={l.productId}>
                    <td>{l.product?.name ?? '(deleted product)'}</td>
                    <td>{fmtMoney(l.product?.price ?? 0, cur)}</td>
                    <td>
                      <input
                        className="input qty-input"
                        type="number"
                        min="1"
                        value={l.qty}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x) =>
                              x.productId === l.productId
                                ? {
                                    ...x,
                                    qty: Math.max(
                                      1,
                                      parseInt(e.target.value, 10) || 1
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                      />
                    </td>
                    <td>{fmtMoney(l.amount, cur)}</td>
                    <td>
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() =>
                          setLines((prev) =>
                            prev.filter((x) => x.productId !== l.productId)
                          )
                        }
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="form-grid totals-grid">
            <label>
              Delivery Charge
              <input
                className="input"
                type="number"
                min="0"
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(e.target.value)}
              />
            </label>
            <label>
              Discount
              <input
                className="input"
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </label>
          </div>
          <div className="order-totals">
            <div>
              <span>Subtotal</span>
              <strong>{fmtMoney(subtotal, cur)}</strong>
            </div>
            <div>
              <span>Total</span>
              <strong>{fmtMoney(total, cur)}</strong>
            </div>
          </div>
          <div className="btn-row end">
            <button className="btn btn-primary" onClick={submitOrder}>
              Save Order (stock will be deducted)
            </button>
          </div>
        </div>
      )}

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search order no, customer, phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
        >
          <option value="All">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="card no-pad">
        {filtered.length === 0 ? (
          <EmptyState message="No orders match your filters." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Change Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/orders/${o.id}`}>{o.orderNo}</Link>
                  </td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td>
                    {o.customerName}
                    <div className="muted small">{o.phone}</div>
                  </td>
                  <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                  <td>{fmtMoney(o.total, cur)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td>
                    <select
                      className="input input-small"
                      value={o.status}
                      onChange={(e) =>
                        setOrderStatus(o.id, e.target.value as OrderStatus)
                      }
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
