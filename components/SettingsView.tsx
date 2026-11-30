'use client';

import { useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import type { Currency } from '@/lib/types';
import { downloadFile } from '@/lib/utils';

export default function SettingsView() {
  const {
    data,
    settings,
    updateSettings,
    exportBackup,
    importBackup,
    clearAllData,
    loadDemoData,
  } = useStore();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [threshold, setThreshold] = useState(String(settings.lowStockThreshold));
  const [notice, setNotice] = useState('');
  const restoreRef = useRef<HTMLInputElement>(null);

  const saveBasics = () => {
    updateSettings({
      storeName: storeName.trim() || 'My Store',
      lowStockThreshold: Math.max(0, parseInt(threshold, 10) || 0),
    });
    setNotice('Settings saved.');
  };

  const doBackup = () => {
    downloadFile(
      `store-backup-${new Date().toISOString().slice(0, 10)}.json`,
      exportBackup(),
      'application/json;charset=utf-8'
    );
    setNotice('Backup downloaded.');
  };

  const onRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    if (importBackup(text)) {
      setNotice('Backup restored successfully.');
    } else {
      setNotice('That file is not a valid backup.');
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Settings</h1>
        <p className="page-sub">Store preferences and data management</p>
      </div>

      {notice && <div className="notice">{notice}</div>}

      <div className="card">
        <h2 className="card-title">Store Basics</h2>
        <div className="form-grid">
          <label>
            Store Name (shown in header and on invoices)
            <input
              className="input"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
            />
          </label>
          <label>
            Currency
            <select
              className="input"
              value={settings.currency}
              onChange={(e) =>
                updateSettings({ currency: e.target.value as Currency })
              }
            >
              <option value="BDT">BDT (৳ Taka)</option>
              <option value="USD">USD ($ Dollar)</option>
            </select>
          </label>
          <label>
            Low-Stock Threshold (units)
            <input
              className="input"
              type="number"
              min="0"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </label>
        </div>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={saveBasics}>
            Save Settings
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Data Backup & Restore</h2>
        <p className="muted">
          All data lives in this browser only. Export a backup regularly — the
          JSON file contains {data.products.length} products,{' '}
          {data.orders.length} orders and {data.adjustments.length} stock
          adjustments.
        </p>
        <div className="btn-row">
          <button className="btn" onClick={doBackup}>
            ⬇ Export Backup (JSON)
          </button>
          <button className="btn btn-ghost" onClick={() => restoreRef.current?.click()}>
            ⬆ Restore from Backup
          </button>
          <input
            ref={restoreRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={onRestore}
          />
        </div>
      </div>

      <div className="card card-danger">
        <h2 className="card-title">Demo & Danger Zone</h2>
        <div className="btn-row">
          <button
            className="btn"
            onClick={() => {
              if (
                confirm(
                  'Load demo data? This replaces ALL current products, orders and adjustments.'
                )
              ) {
                loadDemoData();
                setStoreName('My Store');
                setNotice('Demo data loaded.');
              }
            }}
          >
            Load Demo Data
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              if (
                confirm(
                  'Clear ALL data? Products, orders, customers and logs will be permanently deleted from this browser.'
                )
              ) {
                clearAllData();
                setNotice('All data cleared.');
              }
            }}
          >
            Clear All Data
          </button>
        </div>
        <p className="muted small">
          Tip: export a backup before clearing — clearing cannot be undone.
        </p>
      </div>
    </div>
  );
}
