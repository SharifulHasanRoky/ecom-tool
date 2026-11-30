'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';
import { fmtDateTime, fmtMoney } from '@/lib/utils';
import { StatusBadge } from './ui';

export default function OrderDetailView({ id }: { id: string }) {
  const { data, settings, setOrderStatus, deleteOrder } = useStore();
  const router = useRouter();
  const cur = settings.currency;
  const order = data.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div>
        <div className="page-head">
          <h1>Order not found</h1>
        </div>
        <p className="muted">This order may have been deleted.</p>
        <Link href="/orders" className="btn btn-ghost">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head row-between no-print">
        <div>
          <h1>{order.orderNo}</h1>
          <p className="page-sub">{fmtDateTime(order.createdAt)}</p>
        </div>
        <div className="btn-row">
          <Link href="/orders" className="btn btn-ghost">
            ← Orders
          </Link>
          <button className="btn btn-primary" onClick={() => window.print()}>
            🖨 Print Invoice
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              if (
                confirm(
                  'Delete this order? Stock will be restored (unless it was cancelled).'
                )
              ) {
                deleteOrder(order.id);
                router.push('/orders');
              }
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="card no-print">
        <div className="detail-grid">
          <div>
            <h3>Customer</h3>
            <p>
              <strong>{order.customerName}</strong>
              <br />
              {order.phone}
              <br />
              {order.address || '—'}
            </p>
          </div>
          <div>
            <h3>Status</h3>
            <StatusBadge status={order.status} />
            <div style={{ marginTop: 10 }}>
              <select
                className="input input-small"
                value={order.status}
                onChange={(e) =>
                  setOrderStatus(order.id, e.target.value as OrderStatus)
                }
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <p className="muted small">
              Cancelling an order restores its stock automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Printable invoice */}
      <div className="card invoice">
        <div className="invoice-head">
          <div>
            <div className="invoice-store">{settings.storeName}</div>
            <div className="muted">Invoice</div>
          </div>
          <div className="invoice-meta">
            <div>
              <strong>{order.orderNo}</strong>
            </div>
            <div>{fmtDateTime(order.createdAt)}</div>
            <div>Status: {order.status}</div>
          </div>
        </div>

        <div className="invoice-customer">
          <strong>Billed to:</strong> {order.customerName} · {order.phone}
          {order.address ? <div>{order.address}</div> : null}
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Item</th>
              <th>SKU</th>
              <th>Unit Price</th>
              <th>Qty</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i, idx) => (
              <tr key={idx}>
                <td>{i.name}</td>
                <td className="mono">{i.sku}</td>
                <td>{fmtMoney(i.price, cur)}</td>
                <td>{i.qty}</td>
                <td>{fmtMoney(i.price * i.qty, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="order-totals">
          <div>
            <span>Subtotal</span>
            <strong>{fmtMoney(order.subtotal, cur)}</strong>
          </div>
          <div>
            <span>Delivery Charge</span>
            <strong>{fmtMoney(order.deliveryCharge, cur)}</strong>
          </div>
          <div>
            <span>Discount</span>
            <strong>− {fmtMoney(order.discount, cur)}</strong>
          </div>
          <div className="grand-total">
            <span>Total</span>
            <strong>{fmtMoney(order.total, cur)}</strong>
          </div>
        </div>

        <p className="invoice-thanks">Thank you for shopping with {settings.storeName}!</p>
      </div>
    </div>
  );
}
