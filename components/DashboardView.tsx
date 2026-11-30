'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { fmtDate, fmtMoney } from '@/lib/utils';
import { EmptyState, StatCard, StatusBadge } from './ui';

export default function DashboardView() {
  const { data, settings } = useStore();
  const cur = settings.currency;

  const stats = useMemo(() => {
    const valid = data.orders.filter((o) => o.status !== 'Cancelled');
    const revenue = valid.reduce((s, o) => s + o.total, 0);
    const cost = valid.reduce(
      (s, o) => s + o.items.reduce((a, i) => a + i.cost * i.qty, 0),
      0
    );
    const delivery = valid.reduce((s, o) => s + o.deliveryCharge, 0);
    // profit = revenue - product costs - delivery charges collected are income,
    // so profit = (subtotal - discount - product cost). Delivery charge treated as pass-through.
    const profit = revenue - cost - delivery;
    const aov = valid.length ? revenue / valid.length : 0;
    const lowStock = data.products.filter(
      (p) => p.stock <= settings.lowStockThreshold
    );
    return {
      revenue,
      profit,
      aov,
      orderCount: data.orders.length,
      validCount: valid.length,
      lowStock,
    };
  }, [data, settings.lowStockThreshold]);

  const chart = useMemo(() => {
    const days: { label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toDateString();
      const total = data.orders
        .filter(
          (o) =>
            o.status !== 'Cancelled' &&
            new Date(o.createdAt).toDateString() === key
        )
        .reduce((s, o) => s + o.total, 0);
      days.push({
        label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        total,
      });
    }
    return days;
  }, [data.orders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; qty: number }>();
    for (const o of data.orders) {
      if (o.status === 'Cancelled') continue;
      for (const i of o.items) {
        const cur2 = map.get(i.productId) ?? { name: i.name, revenue: 0, qty: 0 };
        cur2.revenue += i.price * i.qty;
        cur2.qty += i.qty;
        map.set(i.productId, cur2);
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [data.orders]);

  const recent = useMemo(
    () =>
      [...data.orders]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [data.orders]
  );

  const maxChart = Math.max(1, ...chart.map((d) => d.total));
  const W = 720;
  const H = 180;
  const barW = W / chart.length;

  return (
    <div>
      <div className="page-head">
        <h1>Dashboard</h1>
        <p className="page-sub">Overview of {settings.storeName}</p>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Total Revenue"
          value={fmtMoney(stats.revenue, cur)}
          sub={`${stats.validCount} completed/active orders`}
        />
        <StatCard label="Total Orders" value={String(stats.orderCount)} />
        <StatCard
          label="Average Order Value"
          value={fmtMoney(stats.aov, cur)}
        />
        <StatCard
          label="Estimated Profit"
          value={fmtMoney(stats.profit, cur)}
          sub="Revenue minus product costs"
        />
        <StatCard
          label="Low Stock Alerts"
          value={String(stats.lowStock.length)}
          sub={
            stats.lowStock.length
              ? stats.lowStock.map((p) => p.name).slice(0, 2).join(', ') +
                (stats.lowStock.length > 2 ? '…' : '')
              : 'All stocked up'
          }
          alert={stats.lowStock.length > 0}
        />
      </div>

      <div className="card">
        <h2 className="card-title">Sales — Last 30 Days</h2>
        {chart.every((d) => d.total === 0) ? (
          <EmptyState message="No sales in the last 30 days yet." />
        ) : (
          <div className="chart-wrap">
            <svg viewBox={`0 0 ${W} ${H + 24}`} className="chart" role="img">
              {chart.map((d, i) => {
                const h = Math.max(2, (d.total / maxChart) * H);
                return (
                  <g key={i}>
                    <rect
                      x={i * barW + 2}
                      y={H - h}
                      width={barW - 4}
                      height={h}
                      rx={2}
                      className="chart-bar"
                    >
                      <title>
                        {d.label}: {fmtMoney(d.total, cur)}
                      </title>
                    </rect>
                    {i % 5 === 0 && (
                      <text
                        x={i * barW + barW / 2}
                        y={H + 16}
                        textAnchor="middle"
                        className="chart-label"
                      >
                        {d.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <h2 className="card-title">Top 5 Products by Revenue</h2>
          {topProducts.length === 0 ? (
            <EmptyState message="No product sales yet." />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={i}>
                    <td>{p.name}</td>
                    <td>{p.qty}</td>
                    <td>{fmtMoney(p.revenue, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Recent Orders</h2>
          {recent.length === 0 ? (
            <EmptyState message="No orders yet." />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders/${o.id}`}>{o.orderNo}</Link>
                      <div className="muted small">{fmtDate(o.createdAt)}</div>
                    </td>
                    <td>{o.customerName}</td>
                    <td>{fmtMoney(o.total, cur)}</td>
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
    </div>
  );
}
