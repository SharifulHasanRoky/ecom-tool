'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import type { CustomerSummary } from '@/lib/types';
import { fmtDate, fmtMoney } from '@/lib/utils';
import { EmptyState } from './ui';

export function buildCustomers(
  orders: ReturnType<typeof useStore>['data']['orders']
): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();
  for (const o of orders) {
    const key = o.phone.trim();
    if (!key) continue;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        phone: key,
        name: o.customerName,
        orderCount: 1,
        totalSpent: o.status !== 'Cancelled' ? o.total : 0,
        lastOrderDate: o.createdAt,
      });
    } else {
      existing.orderCount += 1;
      if (o.status !== 'Cancelled') existing.totalSpent += o.total;
      if (o.createdAt > existing.lastOrderDate) {
        existing.lastOrderDate = o.createdAt;
        existing.name = o.customerName;
      }
    }
  }
  return [...map.values()].sort((a, b) => b.totalSpent - a.totalSpent);
}

export default function CustomersView() {
  const { data, settings } = useStore();
  const [search, setSearch] = useState('');

  const customers = useMemo(() => buildCustomers(data.orders), [data.orders]);
  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  return (
    <div>
      <div className="page-head">
        <h1>Customers</h1>
        <p className="page-sub">
          {customers.length} customers — built automatically from orders
          (grouped by phone number)
        </p>
      </div>

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card no-pad">
        {filtered.length === 0 ? (
          <EmptyState message="No customers found. Customers appear here after orders are created." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Last Order</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.phone}>
                  <td>{c.name}</td>
                  <td className="mono">{c.phone}</td>
                  <td>{c.orderCount}</td>
                  <td>{fmtMoney(c.totalSpent, settings.currency)}</td>
                  <td>{fmtDate(c.lastOrderDate)}</td>
                  <td>
                    <Link
                      className="btn btn-small"
                      href={`/customers/${encodeURIComponent(c.phone)}`}
                    >
                      View History
                    </Link>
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
