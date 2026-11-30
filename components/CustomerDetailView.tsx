'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { fmtDate, fmtMoney } from '@/lib/utils';
import { EmptyState, StatCard, StatusBadge } from './ui';

export default function CustomerDetailView({ phone }: { phone: string }) {
  const { data, settings } = useStore();
  const decoded = decodeURIComponent(phone);

  const orders = useMemo(
    () =>
      data.orders
        .filter((o) => o.phone.trim() === decoded)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.orders, decoded]
  );

  if (orders.length === 0) {
    return (
      <div>
        <div className="page-head">
          <h1>Customer not found</h1>
        </div>
        <Link href="/customers" className="btn btn-ghost">
          ← Back to Customers
        </Link>
      </div>
    );
  }

  const name = orders[0].customerName;
  const totalSpent = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);

  return (
    <div>
      <div className="page-head row-between">
        <div>
          <h1>{name}</h1>
          <p className="page-sub mono">{decoded}</p>
        </div>
        <Link href="/customers" className="btn btn-ghost">
          ← Customers
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Orders" value={String(orders.length)} />
        <StatCard
          label="Total Spent"
          value={fmtMoney(totalSpent, settings.currency)}
          sub="Excluding cancelled orders"
        />
        <StatCard label="Last Order" value={fmtDate(orders[0].createdAt)} />
      </div>

      <div className="card no-pad">
        {orders.length === 0 ? (
          <EmptyState message="No orders for this customer." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/orders/${o.id}`}>{o.orderNo}</Link>
                  </td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td>
                    {o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                  </td>
                  <td>{fmtMoney(o.total, settings.currency)}</td>
                  <td>
                    <StatusBadge status={o.status} />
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
