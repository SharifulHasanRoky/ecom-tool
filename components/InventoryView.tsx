'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { fmtDateTime, fmtMoney } from '@/lib/utils';
import { EmptyState } from './ui';

export default function InventoryView() {
  const { data, settings, adjustStock } = useStore();
  const threshold = settings.lowStockThreshold;
  const [drafts, setDrafts] = useState<
    Record<string, { qty: string; reason: string }>
  >({});
  const [notice, setNotice] = useState('');

  const getDraft = (id: string) => drafts[id] ?? { qty: '', reason: '' };
  const setDraft = (id: string, patch: Partial<{ qty: string; reason: string }>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...getDraft(id), ...patch } }));

  const apply = (productId: string, sign: 1 | -1) => {
    const d = getDraft(productId);
    const qty = parseInt(d.qty, 10);
    if (!qty || qty <= 0) {
      setNotice('Enter a quantity greater than 0 first.');
      return;
    }
    adjustStock(productId, sign * qty, d.reason.trim());
    setDraft(productId, { qty: '', reason: '' });
    setNotice('Stock updated.');
  };

  const lowCount = data.products.filter((p) => p.stock <= threshold).length;

  return (
    <div>
      <div className="page-head">
        <h1>Inventory</h1>
        <p className="page-sub">
          Low-stock threshold: {threshold} units · {lowCount} product(s) at or
          below threshold
        </p>
      </div>

      {notice && <div className="notice">{notice}</div>}

      <div className="card no-pad">
        {data.products.length === 0 ? (
          <EmptyState message="No products yet. Add products first." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Adjust Stock</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => {
                const low = p.stock <= threshold;
                const d = getDraft(p.id);
                return (
                  <tr key={p.id} className={low ? 'row-low' : ''}>
                    <td>{p.name}</td>
                    <td className="mono">{p.sku}</td>
                    <td>{fmtMoney(p.price, settings.currency)}</td>
                    <td>
                      <strong>{p.stock}</strong>
                    </td>
                    <td>
                      {p.stock === 0 ? (
                        <span className="badge badge-cancelled">Out of stock</span>
                      ) : low ? (
                        <span className="badge badge-pending">Low stock</span>
                      ) : (
                        <span className="badge badge-delivered">In stock</span>
                      )}
                    </td>
                    <td>
                      <div className="adjust-cell">
                        <input
                          className="input qty-input"
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={d.qty}
                          onChange={(e) => setDraft(p.id, { qty: e.target.value })}
                        />
                        <input
                          className="input reason-input"
                          placeholder="Reason (e.g. restock, damage)"
                          value={d.reason}
                          onChange={(e) =>
                            setDraft(p.id, { reason: e.target.value })
                          }
                        />
                        <button className="btn btn-small" onClick={() => apply(p.id, 1)}>
                          + Add
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => apply(p.id, -1)}
                        >
                          − Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Adjustment Log</h2>
        {data.adjustments.length === 0 ? (
          <EmptyState message="No manual stock adjustments yet. (Order sales and cancellations adjust stock automatically and are not listed here.)" />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Change</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {data.adjustments.map((a) => (
                <tr key={a.id}>
                  <td>{fmtDateTime(a.date)}</td>
                  <td>{a.productName}</td>
                  <td className={a.delta > 0 ? 'delta-plus' : 'delta-minus'}>
                    {a.delta > 0 ? '+' : ''}
                    {a.delta}
                  </td>
                  <td>{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
