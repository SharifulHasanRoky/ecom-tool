'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';

const NAV = [
  { href: '/', label: 'Dashboard', icon: '▦' },
  { href: '/products', label: 'Products', icon: '▤' },
  { href: '/orders', label: 'Orders', icon: '🧾' },
  { href: '/inventory', label: 'Inventory', icon: '📦' },
  { href: '/customers', label: 'Customers', icon: '👥' },
  { href: '/settings', label: 'Settings', icon: '⚙' },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { settings, data } = useStore();
  const lowStock = data.products.filter(
    (p) => p.stock <= settings.lowStockThreshold
  ).length;

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">🛍</span>
          <span className="brand-name">{settings.storeName}</span>
        </div>
        <nav className="side-nav">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={'nav-link' + (isActive(item.href) ? ' active' : '')}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.href === '/inventory' && lowStock > 0 && (
                <span className="nav-badge">{lowStock}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="side-foot">E-Commerce Manager</div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <span className="topbar-store">🛍 {settings.storeName}</span>
          <nav className="top-nav">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  'top-nav-link' + (isActive(item.href) ? ' active' : '')
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
