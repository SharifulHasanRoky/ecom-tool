'use client';

import { useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import type { Product } from '@/lib/types';
import { downloadFile, fmtMoney, parseCSV, toCSV } from '@/lib/utils';
import { EmptyState, Modal } from './ui';

type FormState = {
  name: string;
  sku: string;
  category: string;
  price: string;
  cost: string;
  stock: string;
  imageUrl: string;
};

const emptyForm: FormState = {
  name: '',
  sku: '',
  category: '',
  price: '',
  cost: '',
  stock: '',
  imageUrl: '',
};

export default function ProductsView() {
  const { data, settings, addProduct, updateProduct, deleteProduct, importProducts } =
    useStore();
  const cur = settings.currency;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [notice, setNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.products.map((p) => p.category))).sort()],
    [data.products]
  );

  const filtered = useMemo(
    () =>
      data.products.filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.sku.toLowerCase().includes(search.toLowerCase());
        const matchesCat = category === 'All' || p.category === category;
        return matchesSearch && matchesCat;
      }),
    [data.products, search, category]
  );

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      price: String(p.price),
      cost: String(p.cost),
      stock: String(p.stock),
      imageUrl: p.imageUrl ?? '',
    });
    setModalOpen(true);
  };

  const save = () => {
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category.trim() || 'General',
      price: parseFloat(form.price) || 0,
      cost: parseFloat(form.cost) || 0,
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      imageUrl: form.imageUrl.trim() || undefined,
    };
    if (!payload.name || !payload.sku) {
      setNotice('Name and SKU are required.');
      return;
    }
    if (editing) updateProduct(editing.id, payload);
    else addProduct(payload);
    setModalOpen(false);
    setNotice('');
  };

  const exportCSV = () => {
    const csv = toCSV(
      ['name', 'sku', 'category', 'price', 'cost', 'stock'],
      data.products.map((p) => [p.name, p.sku, p.category, p.price, p.cost, p.stock])
    );
    downloadFile('products.csv', csv, 'text/csv;charset=utf-8');
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const rows = parseCSV(text);
    if (rows.length < 2) {
      setNotice('CSV file looks empty.');
      return;
    }
    const header = rows[0].map((h) => h.trim().toLowerCase());
    const idx = (name: string) => header.indexOf(name);
    const ni = idx('name');
    const si = idx('sku');
    const parsed: Omit<Product, 'id'>[] = [];
    for (const r of rows.slice(1)) {
      const name = ni >= 0 ? (r[ni] ?? '').trim() : '';
      if (!name) continue;
      parsed.push({
        name,
        sku: si >= 0 ? (r[si] ?? '').trim() || 'SKU-' + name.slice(0, 6).toUpperCase() : 'SKU-' + Date.now(),
        category: (idx('category') >= 0 ? r[idx('category')] : '')?.trim() || 'General',
        price: parseFloat(idx('price') >= 0 ? r[idx('price')] : '') || 0,
        cost: parseFloat(idx('cost') >= 0 ? r[idx('cost')] : '') || 0,
        stock: parseInt(idx('stock') >= 0 ? r[idx('stock')] : '', 10) || 0,
      });
    }
    if (parsed.length === 0) {
      setNotice('No valid product rows found in the CSV.');
      return;
    }
    importProducts(parsed);
    setNotice(`Imported ${parsed.length} product(s). Existing SKUs were updated.`);
  };

  return (
    <div>
      <div className="page-head row-between">
        <div>
          <h1>Products</h1>
          <p className="page-sub">{data.products.length} products in catalogue</p>
        </div>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Import CSV
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={onImportFile}
          />
          <button className="btn btn-ghost" onClick={exportCSV}>
            Export CSV
          </button>
          <button className="btn btn-primary" onClick={openAdd}>
            + Add Product
          </button>
        </div>
      </div>

      {notice && <div className="notice">{notice}</div>}

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search by name or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="card no-pad">
        {filtered.length === 0 ? (
          <EmptyState message="No products match your filters." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Cost</th>
                <th>Margin</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="product-cell">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" className="thumb" />
                      ) : (
                        <span className="thumb thumb-placeholder">📦</span>
                      )}
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="mono">{p.sku}</td>
                  <td>{p.category}</td>
                  <td>{fmtMoney(p.price, cur)}</td>
                  <td>{fmtMoney(p.cost, cur)}</td>
                  <td>{fmtMoney(p.price - p.cost, cur)}</td>
                  <td>
                    <span
                      className={
                        p.stock <= settings.lowStockThreshold ? 'stock-low' : ''
                      }
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="row-actions">
                    <button className="btn btn-small" onClick={() => openEdit(p)}>
                      Edit
                    </button>
                    <button
                      className="btn btn-small btn-danger"
                      onClick={() => {
                        if (confirm(`Delete "${p.name}"?`)) deleteProduct(p.id);
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <Modal title={editing ? 'Edit Product' : 'Add Product'} onClose={() => setModalOpen(false)}>
          <div className="form-grid">
            <label>
              Name *
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              SKU *
              <input
                className="input"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </label>
            <label>
              Category
              <input
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Electronics"
              />
            </label>
            <label>
              Image URL (optional)
              <input
                className="input"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://…"
              />
            </label>
            <label>
              Selling Price
              <input
                className="input"
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </label>
            <label>
              Cost Price
              <input
                className="input"
                type="number"
                min="0"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </label>
            <label>
              Stock Quantity
              <input
                className="input"
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </label>
          </div>
          <div className="btn-row end">
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={save}>
              {editing ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
