// E-Commerce Admin Panel SPA
(function() {
  'use strict';

  // ===== STATE =====
  const state = {
    token: localStorage.getItem('ecom_token') || null,
    user: null,
    currentPage: 'dashboard',
    products: [],
    categories: [],
    orders: [],
    customers: [],
    inventory: [],
    dashboard: null
  };

  // ===== API HELPER =====
  async function api(method, url, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    if (res.status === 401) { logout(); throw new Error('Unauthorized'); }
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.message || 'Request failed'); }
    return res.json();
  }

  // ===== TOAST =====
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
  }

  // ===== AUTH =====
  async function login(email, password) {
    try {
      const data = await api('POST', '/api/auth/login', { email, password });
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('ecom_token', data.token);
      render();
    } catch (e) { showToast(e.message || 'Login failed', 'error'); }
  }

  function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('ecom_token');
    render();
  }


  async function checkAuth() {
    if (!state.token) return false;
    try {
      state.user = await api('GET', '/api/auth/me');
      return true;
    } catch (e) { logout(); return false; }
  }

  // ===== NAVIGATION =====
  function navigate(page) {
    state.currentPage = page;
    render();
  }

  // ===== MODAL HELPERS =====
  function openModal(html) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = html;
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeModal();
    });
    document.body.appendChild(overlay);
    const closeBtn = overlay.querySelector('.modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }

  function closeModal() {
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) overlay.remove();
  }

  // ===== RENDER LOGIN =====
  function renderLogin() {
    return `
      <div class="login-page">
        <div class="login-card">
          <h2 class="text-center">Admin Login</h2>
          <div class="demo-info">Demo: admin@ecom.com / admin123</div>
          <form id="login-form">
            <div class="form-group">
              <label>Email</label>
              <input type="email" class="form-control" id="login-email" value="admin@ecom.com" required>
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" class="form-control" id="login-password" value="admin123" required>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%">Login</button>
          </form>
        </div>
        <div id="toast-container"></div>
      </div>`;
  }


  // ===== RENDER LAYOUT =====
  function renderLayout(content) {
    const navItems = [
      { page: 'dashboard', icon: '📊', label: 'Dashboard' },
      { page: 'products', icon: '📦', label: 'Products' },
      { page: 'orders', icon: '🛒', label: 'Orders' },
      { page: 'customers', icon: '👥', label: 'Customers' },
      { page: 'categories', icon: '🏷️', label: 'Categories' },
      { page: 'inventory', icon: '📋', label: 'Inventory' }
    ];
    const nav = navItems.map(n => `
      <a class="nav-item ${state.currentPage === n.page ? 'active' : ''}" data-page="${n.page}">
        <span class="nav-icon">${n.icon}</span> ${n.label}
      </a>`).join('');

    return `
      <div class="layout">
        <aside class="sidebar" id="sidebar">
          <div class="sidebar-header"><h2>🛍️ EcomAdmin</h2></div>
          <nav class="sidebar-nav">${nav}</nav>
          <div class="sidebar-footer">
            <button class="btn btn-secondary" id="logout-btn" style="width:100%">Logout</button>
          </div>
        </aside>
        <div class="main-content">
          <header class="topbar">
            <button class="btn btn-icon" id="menu-toggle">☰</button>
            <div class="user-badge">
              <span class="user-avatar">${state.user ? state.user.name?.charAt(0) || 'A' : 'A'}</span>
              <span>${state.user ? state.user.name || state.user.email : ''}</span>
            </div>
          </header>
          <div class="page-content">${content}</div>
        </div>
      </div>
      <div id="toast-container"></div>`;
  }


  // ===== DASHBOARD =====
  async function loadDashboard() {
    try { state.dashboard = await api('GET', '/api/dashboard'); } catch (e) { showToast('Failed to load dashboard', 'error'); }
  }

  function renderDashboard() {
    const d = state.dashboard;
    if (!d) return '<p class="text-center text-muted">Loading dashboard...</p>';
    const stats = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon revenue">💰</div><div class="stat-info"><h3>$${Number(d.totalRevenue||0).toLocaleString()}</h3><p>Total Revenue</p></div></div>
        <div class="stat-card"><div class="stat-icon orders">📦</div><div class="stat-info"><h3>${d.totalOrders||0}</h3><p>Total Orders</p></div></div>
        <div class="stat-card"><div class="stat-icon products">🏷️</div><div class="stat-info"><h3>${d.totalProducts||0}</h3><p>Total Products</p></div></div>
        <div class="stat-card"><div class="stat-icon customers">👥</div><div class="stat-info"><h3>${d.totalCustomers||0}</h3><p>Total Customers</p></div></div>
        <div class="stat-card"><div class="stat-icon low-stock">⚠️</div><div class="stat-info"><h3>${d.lowStock||0}</h3><p>Low Stock</p></div></div>
      </div>`;

    const chart = d.revenueByDay && d.revenueByDay.length ? `
      <div class="card">
        <div class="card-header"><h3>Revenue (Last 7 Days)</h3></div>
        <div class="chart-container">
          ${d.revenueByDay.map(r => {
            const max = Math.max(...d.revenueByDay.map(x => x.revenue || x.total || 0));
            const val = r.revenue || r.total || 0;
            const pct = max > 0 ? (val / max * 100) : 0;
            return `<div class="chart-bar" style="height:${pct}%" title="$${val}"><div class="chart-value">$${val}</div><div class="chart-label">${r.date || r.day || ''}</div></div>`;
          }).join('')}
        </div>
      </div>` : '';

    const statusBreakdown = d.ordersByStatus ? `
      <div class="card">
        <div class="card-header"><h3>Orders by Status</h3></div>
        <table><thead><tr><th>Status</th><th>Count</th></tr></thead><tbody>
          ${Object.entries(d.ordersByStatus).map(([s, c]) => `<tr><td><span class="badge badge-info">${s}</span></td><td>${c}</td></tr>`).join('')}
        </tbody></table>
      </div>` : '';


    const topProducts = d.topProducts && d.topProducts.length ? `
      <div class="card">
        <div class="card-header"><h3>Top Products</h3></div>
        <table><thead><tr><th>Product</th><th>Sales</th><th>Revenue</th></tr></thead><tbody>
          ${d.topProducts.map(p => `<tr><td>${p.name||''}</td><td>${p.sales||p.quantity||0}</td><td>$${Number(p.revenue||0).toLocaleString()}</td></tr>`).join('')}
        </tbody></table>
      </div>` : '';

    const recentOrders = d.recentOrders && d.recentOrders.length ? `
      <div class="card">
        <div class="card-header"><h3>Recent Orders</h3></div>
        <table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>
          ${d.recentOrders.map(o => `<tr>
            <td>#${o.id || o._id || ''}</td>
            <td>${o.customer?.name || o.customerName || ''}</td>
            <td>$${Number(o.total||0).toFixed(2)}</td>
            <td><span class="badge badge-${statusBadge(o.status)}">${o.status||''}</span></td>
            <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ''}</td>
          </tr>`).join('')}
        </tbody></table>
      </div>` : '';

    return `<h2>Dashboard</h2>${stats}<div class="grid-2">${chart}${statusBreakdown}</div><div class="grid-2">${topProducts}${recentOrders}</div>`;
  }

  function statusBadge(status) {
    const map = { pending: 'warning', processing: 'info', shipped: 'primary', delivered: 'success', cancelled: 'danger', active: 'success', inactive: 'secondary' };
    return map[status] || 'secondary';
  }


  // ===== PRODUCTS =====
  async function loadProducts(search = '', category = '', status = '') {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category) params.set('category', category);
      if (status) params.set('status', status);
      state.products = await api('GET', '/api/products?' + params.toString());
    } catch (e) { showToast('Failed to load products', 'error'); }
  }

  async function loadCategories() {
    try { state.categories = await api('GET', '/api/categories'); } catch (e) {}
  }

  function renderProducts() {
    const catOptions = state.categories.map(c => `<option value="${c._id || c.id}">${c.name}</option>`).join('');
    const rows = (state.products || []).map(p => `
      <tr>
        <td>${p.name||''}</td>
        <td>${p.sku||''}</td>
        <td>${p.category?.name || p.categoryName || ''}</td>
        <td>$${Number(p.price||0).toFixed(2)}</td>
        <td>${p.stock ?? ''}</td>
        <td><span class="badge badge-${statusBadge(p.status)}">${p.status||''}</span></td>
        <td>
          <button class="btn btn-sm btn-primary btn-icon edit-product" data-id="${p._id||p.id}">✏️</button>
          <button class="btn btn-sm btn-danger btn-icon delete-product" data-id="${p._id||p.id}">🗑️</button>
        </td>
      </tr>`).join('');

    return `
      <h2>Products</h2>
      <div class="toolbar">
        <div class="toolbar-left">
          <input type="text" class="search-input" id="product-search" placeholder="Search products...">
          <select class="filter-select" id="product-cat-filter"><option value="">All Categories</option>${catOptions}</select>
          <select class="filter-select" id="product-status-filter"><option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        <button class="btn btn-primary" id="add-product-btn">+ Add Product</button>
      </div>
      <div class="card">
        <table>
          <thead><tr><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7" class="text-center text-muted">No products found</td></tr>'}</tbody>
        </table>
      </div>`;
  }


  function openProductModal(product) {
    const isEdit = !!product;
    const catOptions = state.categories.map(c => `<option value="${c._id||c.id}" ${(product?.category === (c._id||c.id) || product?.category?._id === (c._id||c.id)) ? 'selected' : ''}>${c.name}</option>`).join('');
    const html = `
      <div class="modal">
        <div class="modal-header">
          <h3>${isEdit ? 'Edit' : 'Add'} Product</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <form id="product-form">
            <div class="form-row">
              <div class="form-group"><label>Name</label><input class="form-control" name="name" value="${product?.name||''}" required></div>
              <div class="form-group"><label>SKU</label><input class="form-control" name="sku" value="${product?.sku||''}"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Category</label><select class="form-control" name="category"><option value="">Select</option>${catOptions}</select></div>
              <div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${product?.status==='active'?'selected':''}>Active</option><option value="inactive" ${product?.status==='inactive'?'selected':''}>Inactive</option></select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Price</label><input type="number" step="0.01" class="form-control" name="price" value="${product?.price||''}"></div>
              <div class="form-group"><label>Cost</label><input type="number" step="0.01" class="form-control" name="cost" value="${product?.cost||''}"></div>
              <div class="form-group"><label>Stock</label><input type="number" class="form-control" name="stock" value="${product?.stock||''}"></div>
            </div>
            <div class="form-group"><label>Image URL</label><input class="form-control" name="image" value="${product?.image||''}"></div>
            <div class="form-group"><label>Description</label><textarea class="form-control" name="description" rows="3">${product?.description||''}</textarea></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-product-btn">${isEdit ? 'Update' : 'Create'}</button>
        </div>
      </div>`;
    openModal(html);

    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
    document.getElementById('save-product-btn').addEventListener('click', async () => {
      const form = document.getElementById('product-form');
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      data.price = parseFloat(data.price) || 0;
      data.cost = parseFloat(data.cost) || 0;
      data.stock = parseInt(data.stock) || 0;
      try {
        if (isEdit) { await api('PUT', '/api/products/' + (product._id||product.id), data); showToast('Product updated'); }
        else { await api('POST', '/api/products', data); showToast('Product created'); }
        closeModal();
        await loadProducts();
        render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    try { await api('DELETE', '/api/products/' + id); showToast('Product deleted'); await loadProducts(); render(); }
    catch (e) { showToast(e.message, 'error'); }
  }


  // ===== ORDERS =====
  async function loadOrders(search = '', status = '') {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      state.orders = await api('GET', '/api/orders?' + params.toString());
    } catch (e) { showToast('Failed to load orders', 'error'); }
  }

  function renderOrders() {
    const rows = (state.orders || []).map(o => `
      <tr>
        <td>#${o._id || o.id || ''}</td>
        <td>${o.customer?.name || o.customerName || ''}</td>
        <td>${o.items?.length || 0} items</td>
        <td>$${Number(o.total||0).toFixed(2)}</td>
        <td><span class="badge badge-${statusBadge(o.status)}">${o.status||''}</span></td>
        <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ''}</td>
        <td>
          <button class="btn btn-sm btn-primary btn-icon view-order" data-id="${o._id||o.id}">👁️</button>
          <button class="btn btn-sm btn-success btn-icon update-order-status" data-id="${o._id||o.id}" data-status="${o.status||''}">🔄</button>
        </td>
      </tr>`).join('');

    return `
      <h2>Orders</h2>
      <div class="toolbar">
        <div class="toolbar-left">
          <input type="text" class="search-input" id="order-search" placeholder="Search orders...">
          <select class="filter-select" id="order-status-filter">
            <option value="">All Status</option>
            <option value="pending">Pending</option><option value="processing">Processing</option>
            <option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
          </select>
        </div>
        <button class="btn btn-primary" id="add-order-btn">+ New Order</button>
      </div>
      <div class="card">
        <table>
          <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7" class="text-center text-muted">No orders found</td></tr>'}</tbody>
        </table>
      </div>`;
  }


  function openOrderDetailModal(order) {
    const items = (order.items || []).map(i => `<tr><td>${i.name || i.product?.name || ''}</td><td>${i.quantity||0}</td><td>$${Number(i.price||0).toFixed(2)}</td><td>$${(Number(i.price||0)*Number(i.quantity||0)).toFixed(2)}</td></tr>`).join('');
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>Order #${order._id||order.id}</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <div class="order-detail-grid">
            <div class="detail-group"><h4>Customer</h4><p>${order.customer?.name||order.customerName||''}</p><p>${order.customer?.email||order.customerEmail||''}</p></div>
            <div class="detail-group"><h4>Status</h4><p><span class="badge badge-${statusBadge(order.status)}">${order.status||''}</span></p></div>
            <div class="detail-group"><h4>Date</h4><p>${order.createdAt ? new Date(order.createdAt).toLocaleString() : ''}</p></div>
            <div class="detail-group"><h4>Total</h4><p class="font-bold">$${Number(order.total||0).toFixed(2)}</p></div>
          </div>
          <h4 class="section-title">Items</h4>
          <table><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead><tbody>${items}</tbody></table>
          ${order.shippingAddress ? `<h4 class="section-title">Shipping Address</h4><p>${order.shippingAddress}</p>` : ''}
        </div>
        <div class="modal-footer"><button class="btn btn-secondary modal-cancel">Close</button></div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
  }

  function openOrderStatusModal(order) {
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>Update Order Status</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <div class="form-group"><label>Current Status: <span class="badge badge-${statusBadge(order.status)}">${order.status}</span></label></div>
          <div class="form-group"><label>New Status</label>
            <select class="form-control" id="new-order-status">
              <option value="pending" ${order.status==='pending'?'selected':''}>Pending</option>
              <option value="processing" ${order.status==='processing'?'selected':''}>Processing</option>
              <option value="shipped" ${order.status==='shipped'?'selected':''}>Shipped</option>
              <option value="delivered" ${order.status==='delivered'?'selected':''}>Delivered</option>
              <option value="cancelled" ${order.status==='cancelled'?'selected':''}>Cancelled</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-order-status-btn">Update</button>
        </div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
    document.getElementById('save-order-status-btn').addEventListener('click', async () => {
      const newStatus = document.getElementById('new-order-status').value;
      try {
        await api('PUT', '/api/orders/' + (order._id||order.id), { status: newStatus });
        showToast('Order status updated');
        closeModal(); await loadOrders(); render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }


  function openNewOrderModal() {
    const customerOptions = (state.customers||[]).map(c => `<option value="${c._id||c.id}">${c.name} (${c.email})</option>`).join('');
    const productOptions = (state.products||[]).map(p => `<option value="${p._id||p.id}" data-price="${p.price||0}">${p.name} - $${Number(p.price||0).toFixed(2)}</option>`).join('');
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>New Order</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <form id="order-form">
            <div class="form-group"><label>Customer</label><select class="form-control" name="customer" required><option value="">Select Customer</option>${customerOptions}</select></div>
            <h4 class="section-title">Order Items</h4>
            <div id="order-items-list">
              <div class="form-row order-item-row">
                <div class="form-group"><label>Product</label><select class="form-control order-item-product" name="product_0"><option value="">Select</option>${productOptions}</select></div>
                <div class="form-group"><label>Qty</label><input type="number" class="form-control order-item-qty" name="qty_0" value="1" min="1"></div>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="add-order-item">+ Add Item</button>
            <div class="form-group"><label>Shipping Address</label><textarea class="form-control" name="shippingAddress" rows="2"></textarea></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-order-btn">Create Order</button>
        </div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);

    let itemCount = 1;
    document.getElementById('add-order-item').addEventListener('click', () => {
      const list = document.getElementById('order-items-list');
      const row = document.createElement('div');
      row.className = 'form-row order-item-row';
      row.innerHTML = `
        <div class="form-group"><label>Product</label><select class="form-control order-item-product" name="product_${itemCount}"><option value="">Select</option>${productOptions}</select></div>
        <div class="form-group"><label>Qty</label><input type="number" class="form-control order-item-qty" name="qty_${itemCount}" value="1" min="1"></div>`;
      list.appendChild(row);
      itemCount++;
    });

    document.getElementById('save-order-btn').addEventListener('click', async () => {
      const form = document.getElementById('order-form');
      const customer = form.querySelector('[name="customer"]').value;
      const shippingAddress = form.querySelector('[name="shippingAddress"]').value;
      const productSelects = form.querySelectorAll('.order-item-product');
      const qtyInputs = form.querySelectorAll('.order-item-qty');
      const items = [];
      productSelects.forEach((sel, i) => {
        if (sel.value) {
          const prod = state.products.find(p => (p._id||p.id) === sel.value);
          items.push({ product: sel.value, name: prod?.name||'', price: prod?.price||0, quantity: parseInt(qtyInputs[i]?.value)||1 });
        }
      });
      if (!customer || items.length === 0) { showToast('Select customer and at least one item', 'error'); return; }
      const total = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
      try {
        await api('POST', '/api/orders', { customer, items, shippingAddress, total, status: 'pending' });
        showToast('Order created'); closeModal(); await loadOrders(); render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }


  // ===== CUSTOMERS =====
  async function loadCustomers(search = '') {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      state.customers = await api('GET', '/api/customers?' + params.toString());
    } catch (e) { showToast('Failed to load customers', 'error'); }
  }

  function renderCustomers() {
    const rows = (state.customers || []).map(c => `
      <tr>
        <td>${c.name||''}</td>
        <td>${c.email||''}</td>
        <td>${c.phone||''}</td>
        <td><span class="badge badge-${statusBadge(c.status)}">${c.status||'active'}</span></td>
        <td>
          <button class="btn btn-sm btn-primary btn-icon edit-customer" data-id="${c._id||c.id}">✏️</button>
          <button class="btn btn-sm btn-danger btn-icon delete-customer" data-id="${c._id||c.id}">🗑️</button>
        </td>
      </tr>`).join('');

    return `
      <h2>Customers</h2>
      <div class="toolbar">
        <div class="toolbar-left">
          <input type="text" class="search-input" id="customer-search" placeholder="Search customers...">
        </div>
        <button class="btn btn-primary" id="add-customer-btn">+ Add Customer</button>
      </div>
      <div class="card">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="5" class="text-center text-muted">No customers found</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function openCustomerModal(customer) {
    const isEdit = !!customer;
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>${isEdit ? 'Edit' : 'Add'} Customer</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <form id="customer-form">
            <div class="form-row">
              <div class="form-group"><label>Name</label><input class="form-control" name="name" value="${customer?.name||''}" required></div>
              <div class="form-group"><label>Email</label><input type="email" class="form-control" name="email" value="${customer?.email||''}" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Phone</label><input class="form-control" name="phone" value="${customer?.phone||''}"></div>
              <div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${customer?.status==='active'?'selected':''}>Active</option><option value="inactive" ${customer?.status==='inactive'?'selected':''}>Inactive</option></select></div>
            </div>
            <div class="form-group"><label>Address</label><textarea class="form-control" name="address" rows="2">${customer?.address||''}</textarea></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-customer-btn">${isEdit ? 'Update' : 'Create'}</button>
        </div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
    document.getElementById('save-customer-btn').addEventListener('click', async () => {
      const form = document.getElementById('customer-form');
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      try {
        if (isEdit) { await api('PUT', '/api/customers/' + (customer._id||customer.id), data); showToast('Customer updated'); }
        else { await api('POST', '/api/customers', data); showToast('Customer created'); }
        closeModal(); await loadCustomers(); render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }

  async function deleteCustomer(id) {
    if (!confirm('Delete this customer?')) return;
    try { await api('DELETE', '/api/customers/' + id); showToast('Customer deleted'); await loadCustomers(); render(); }
    catch (e) { showToast(e.message, 'error'); }
  }


  // ===== CATEGORIES =====
  function renderCategories() {
    const rows = (state.categories || []).map(c => `
      <tr>
        <td>${c.name||''}</td>
        <td>${c.description||''}</td>
        <td><span class="badge badge-${statusBadge(c.status)}">${c.status||'active'}</span></td>
        <td>
          <button class="btn btn-sm btn-primary btn-icon edit-category" data-id="${c._id||c.id}">✏️</button>
          <button class="btn btn-sm btn-danger btn-icon delete-category" data-id="${c._id||c.id}">🗑️</button>
        </td>
      </tr>`).join('');

    return `
      <h2>Categories</h2>
      <div class="toolbar">
        <div class="toolbar-left"></div>
        <button class="btn btn-primary" id="add-category-btn">+ Add Category</button>
      </div>
      <div class="card">
        <table>
          <thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="4" class="text-center text-muted">No categories found</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function openCategoryModal(category) {
    const isEdit = !!category;
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>${isEdit ? 'Edit' : 'Add'} Category</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <form id="category-form">
            <div class="form-group"><label>Name</label><input class="form-control" name="name" value="${category?.name||''}" required></div>
            <div class="form-group"><label>Description</label><textarea class="form-control" name="description" rows="3">${category?.description||''}</textarea></div>
            <div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${category?.status==='active'?'selected':''}>Active</option><option value="inactive" ${category?.status==='inactive'?'selected':''}>Inactive</option></select></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-category-btn">${isEdit ? 'Update' : 'Create'}</button>
        </div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
    document.getElementById('save-category-btn').addEventListener('click', async () => {
      const form = document.getElementById('category-form');
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      try {
        if (isEdit) { await api('PUT', '/api/categories/' + (category._id||category.id), data); showToast('Category updated'); }
        else { await api('POST', '/api/categories', data); showToast('Category created'); }
        closeModal(); await loadCategories(); render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;
    try { await api('DELETE', '/api/categories/' + id); showToast('Category deleted'); await loadCategories(); render(); }
    catch (e) { showToast(e.message, 'error'); }
  }


  // ===== INVENTORY =====
  async function loadInventory() {
    try { state.inventory = await api('GET', '/api/inventory'); } catch (e) { showToast('Failed to load inventory', 'error'); }
  }

  function renderInventory() {
    const inv = state.inventory || [];
    const totalValue = inv.reduce((s, i) => s + (Number(i.price||0) * Number(i.stock||0)), 0);
    const inStock = inv.filter(i => (i.stock||0) > 10).length;
    const lowStock = inv.filter(i => (i.stock||0) > 0 && (i.stock||0) <= 10).length;
    const outOfStock = inv.filter(i => (i.stock||0) === 0).length;

    const rows = inv.map(item => {
      const stock = item.stock || 0;
      const maxStock = item.maxStock || 100;
      const pct = Math.min((stock / maxStock) * 100, 100);
      const level = stock === 0 ? 'low' : stock <= 10 ? 'medium' : 'high';
      return `
        <tr>
          <td>${item.name||item.product?.name||''}</td>
          <td>${item.sku||''}</td>
          <td>${stock}</td>
          <td><div class="stock-bar"><div class="stock-bar-fill ${level}" style="width:${pct}%"></div></div></td>
          <td><span class="badge badge-${stock===0?'danger':stock<=10?'warning':'success'}">${stock===0?'Out of Stock':stock<=10?'Low':'In Stock'}</span></td>
          <td><button class="btn btn-sm btn-primary btn-icon update-stock" data-id="${item._id||item.id}" data-name="${item.name||''}" data-stock="${stock}">📝</button></td>
        </tr>`;
    }).join('');

    return `
      <h2>Inventory</h2>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon revenue">💰</div><div class="stat-info"><h3>$${totalValue.toLocaleString()}</h3><p>Total Value</p></div></div>
        <div class="stat-card"><div class="stat-icon products">✅</div><div class="stat-info"><h3>${inStock}</h3><p>In Stock</p></div></div>
        <div class="stat-card"><div class="stat-icon low-stock">⚠️</div><div class="stat-info"><h3>${lowStock}</h3><p>Low Stock</p></div></div>
        <div class="stat-card"><div class="stat-icon orders">❌</div><div class="stat-info"><h3>${outOfStock}</h3><p>Out of Stock</p></div></div>
      </div>
      <div class="card">
        <table>
          <thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Level</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="6" class="text-center text-muted">No inventory data</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function openStockModal(item) {
    const html = `
      <div class="modal">
        <div class="modal-header"><h3>Update Stock: ${item.name||''}</h3><button class="modal-close">&times;</button></div>
        <div class="modal-body">
          <form id="stock-form">
            <div class="form-group"><label>Current Stock: <strong>${item.stock||0}</strong></label></div>
            <div class="form-group"><label>New Stock Quantity</label><input type="number" class="form-control" name="stock" value="${item.stock||0}" min="0" required></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="save-stock-btn">Update Stock</button>
        </div>
      </div>`;
    openModal(html);
    document.querySelector('.modal-cancel')?.addEventListener('click', closeModal);
    document.getElementById('save-stock-btn').addEventListener('click', async () => {
      const newStock = parseInt(document.querySelector('#stock-form [name="stock"]').value) || 0;
      try {
        await api('PUT', '/api/products/' + (item._id||item.id), { stock: newStock });
        showToast('Stock updated'); closeModal(); await loadInventory(); render();
      } catch (e) { showToast(e.message, 'error'); }
    });
  }


  // ===== MAIN RENDER =====
  async function render() {
    const app = document.getElementById('app');
    if (!state.token) {
      app.innerHTML = renderLogin();
      document.getElementById('login-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        login(email, password);
      });
      return;
    }

    let content = '';
    switch (state.currentPage) {
      case 'dashboard': content = renderDashboard(); break;
      case 'products': content = renderProducts(); break;
      case 'orders': content = renderOrders(); break;
      case 'customers': content = renderCustomers(); break;
      case 'categories': content = renderCategories(); break;
      case 'inventory': content = renderInventory(); break;
      default: content = renderDashboard();
    }

    app.innerHTML = renderLayout(content);
    bindEvents();
  }

  function bindEvents() {
    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => navigate(item.dataset.page));
    });

    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', logout);

    // Mobile menu toggle
    document.getElementById('menu-toggle')?.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.toggle('active');
    });

    // Product events
    document.getElementById('add-product-btn')?.addEventListener('click', () => openProductModal(null));
    document.querySelectorAll('.edit-product').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = state.products.find(x => (x._id||x.id) === btn.dataset.id);
        if (p) openProductModal(p);
      });
    });
    document.querySelectorAll('.delete-product').forEach(btn => {
      btn.addEventListener('click', () => deleteProduct(btn.dataset.id));
    });
    document.getElementById('product-search')?.addEventListener('input', debounce(async (e) => {
      await loadProducts(e.target.value, document.getElementById('product-cat-filter')?.value, document.getElementById('product-status-filter')?.value);
      render();
    }, 300));
    document.getElementById('product-cat-filter')?.addEventListener('change', async (e) => {
      await loadProducts(document.getElementById('product-search')?.value, e.target.value, document.getElementById('product-status-filter')?.value);
      render();
    });
    document.getElementById('product-status-filter')?.addEventListener('change', async (e) => {
      await loadProducts(document.getElementById('product-search')?.value, document.getElementById('product-cat-filter')?.value, e.target.value);
      render();
    });


    // Order events
    document.getElementById('add-order-btn')?.addEventListener('click', () => openNewOrderModal());
    document.querySelectorAll('.view-order').forEach(btn => {
      btn.addEventListener('click', () => {
        const o = state.orders.find(x => (x._id||x.id) === btn.dataset.id);
        if (o) openOrderDetailModal(o);
      });
    });
    document.querySelectorAll('.update-order-status').forEach(btn => {
      btn.addEventListener('click', () => {
        const o = state.orders.find(x => (x._id||x.id) === btn.dataset.id);
        if (o) openOrderStatusModal(o);
      });
    });
    document.getElementById('order-search')?.addEventListener('input', debounce(async (e) => {
      await loadOrders(e.target.value, document.getElementById('order-status-filter')?.value);
      render();
    }, 300));
    document.getElementById('order-status-filter')?.addEventListener('change', async (e) => {
      await loadOrders(document.getElementById('order-search')?.value, e.target.value);
      render();
    });

    // Customer events
    document.getElementById('add-customer-btn')?.addEventListener('click', () => openCustomerModal(null));
    document.querySelectorAll('.edit-customer').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = state.customers.find(x => (x._id||x.id) === btn.dataset.id);
        if (c) openCustomerModal(c);
      });
    });
    document.querySelectorAll('.delete-customer').forEach(btn => {
      btn.addEventListener('click', () => deleteCustomer(btn.dataset.id));
    });
    document.getElementById('customer-search')?.addEventListener('input', debounce(async (e) => {
      await loadCustomers(e.target.value);
      render();
    }, 300));

    // Category events
    document.getElementById('add-category-btn')?.addEventListener('click', () => openCategoryModal(null));
    document.querySelectorAll('.edit-category').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = state.categories.find(x => (x._id||x.id) === btn.dataset.id);
        if (c) openCategoryModal(c);
      });
    });
    document.querySelectorAll('.delete-category').forEach(btn => {
      btn.addEventListener('click', () => deleteCategory(btn.dataset.id));
    });

    // Inventory events
    document.querySelectorAll('.update-stock').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = state.inventory.find(x => (x._id||x.id) === btn.dataset.id);
        if (item) openStockModal(item);
      });
    });
  }


  // ===== DEBOUNCE UTILITY =====
  function debounce(fn, delay) {
    let timer;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // ===== INITIALIZATION =====
  async function init() {
    const app = document.getElementById('app');
    if (!app) { console.error('No #app element found'); return; }

    // Ensure toast container exists
    if (!document.getElementById('toast-container')) {
      const tc = document.createElement('div');
      tc.id = 'toast-container';
      document.body.appendChild(tc);
    }

    if (state.token) {
      const valid = await checkAuth();
      if (valid) {
        // Load initial data based on current page
        await loadInitialData();
      }
    }
    render();
  }

  async function loadInitialData() {
    await Promise.all([
      loadCategories(),
      loadDashboard(),
      loadProducts(),
      loadOrders(),
      loadCustomers(),
      loadInventory()
    ]);
  }

  // Re-load data when navigating
  const originalNavigate = navigate;
  function navigateWithLoad(page) {
    state.currentPage = page;
    loadPageData(page).then(() => render());
  }

  async function loadPageData(page) {
    switch (page) {
      case 'dashboard': await loadDashboard(); break;
      case 'products': await loadCategories(); await loadProducts(); break;
      case 'orders': await loadOrders(); break;
      case 'customers': await loadCustomers(); break;
      case 'categories': await loadCategories(); break;
      case 'inventory': await loadInventory(); break;
    }
  }

  // Override navigate to load data
  function navigate(page) {
    state.currentPage = page;
    loadPageData(page).then(() => render());
  }

  // Start the app
  init();

})();
