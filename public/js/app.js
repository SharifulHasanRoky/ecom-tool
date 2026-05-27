// ============ E-COMMERCE MANAGEMENT SYSTEM ============
// Single Page Application - No dependencies required

const API_BASE = '/api';
let currentPage = 'dashboard';
let authToken = localStorage.getItem('ecom_token');
let currentUser = null;
let toastTimeout = null;

// ============ API HELPER ============
async function api(endpoint, method = 'GET', data = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (authToken) options.headers['Authorization'] = `Bearer ${authToken}`;
  if (data) options.body = JSON.stringify(data);

  const res = await fetch(`${API_BASE}${endpoint}`, options);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}


// ============ TOAST NOTIFICATIONS ============
function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  if (toastTimeout) clearTimeout(toastTimeout);

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  toastTimeout = setTimeout(() => toast.remove(), 3000);
}

// ============ NAVIGATION ============
function navigate(page) {
  currentPage = page;
  render();
}

// ============ AUTH ============
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const data = await api('/auth/login', 'POST', { email, password });
    authToken = data.token;
    currentUser = data.user;
    localStorage.setItem('ecom_token', authToken);
    showToast('Welcome back!');
    render();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('ecom_token');
  render();
}


// ============ RENDER LOGIN ============
function renderLogin() {
  return `
    <div class="login-page">
      <div class="login-card">
        <h1>🛒 EcomPro</h1>
        <p class="subtitle">E-Commerce Management System</p>
        <div class="demo-info">
          <strong>Demo Credentials:</strong><br>
          Email: admin@ecom.com<br>
          Password: admin123
        </div>
        <form onsubmit="handleLogin(event)">
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" id="login-email" class="form-control" 
              value="admin@ecom.com" required placeholder="Enter your email">
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="login-password" class="form-control" 
              value="admin123" required placeholder="Enter your password">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:12px;">
            Sign In
          </button>
        </form>
      </div>
    </div>
  `;
}


// ============ RENDER SIDEBAR ============
function renderSidebar() {
  const navItems = [
    { id: 'dashboard', icon: '📊', label: 'Dashboard' },
    { id: 'products', icon: '📦', label: 'Products' },
    { id: 'orders', icon: '🛍️', label: 'Orders' },
    { id: 'customers', icon: '👥', label: 'Customers' },
    { id: 'categories', icon: '🏷️', label: 'Categories' },
    { id: 'inventory', icon: '📋', label: 'Inventory' },
  ];

  return `
    <aside class="sidebar">
      <div class="sidebar-header">
        <h2>🛒 EcomPro</h2>
      </div>
      <nav class="sidebar-nav">
        ${navItems.map(item => `
          <div class="nav-item ${currentPage === item.id ? 'active' : ''}" 
            onclick="navigate('${item.id}')">
            <span class="nav-icon">${item.icon}</span>
            ${item.label}
          </div>
        `).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="nav-item" onclick="logout()">
          <span class="nav-icon">🚪</span>
          Logout
        </div>
      </div>
    </aside>
  `;
}

// ============ RENDER TOPBAR ============
function renderTopbar(title) {
  const initials = currentUser ? currentUser.name.split(' ').map(n => n[0]).join('') : 'A';
  return `
    <header class="topbar">
      <h1>${title}</h1>
      <div class="topbar-right">
        <div class="user-badge">
          <div class="user-avatar">${initials}</div>
          <span>${currentUser ? currentUser.name : 'Admin'}</span>
        </div>
      </div>
    </header>
  `;
}


// ============ DASHBOARD PAGE ============
async function renderDashboard() {
  let data;
  try {
    data = await api('/dashboard');
  } catch (e) {
    return '<div class="page-content"><p>Failed to load dashboard data.</p></div>';
  }

  const maxRevenue = Math.max(...data.revenueByDay.map(d => d.revenue), 1);

  return `
    ${renderTopbar('Dashboard')}
    <div class="page-content">
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon revenue">💰</div>
          <div class="stat-info">
            <h3>$${data.totalRevenue.toLocaleString()}</h3>
            <p>Total Revenue</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orders">🛍️</div>
          <div class="stat-info">
            <h3>${data.totalOrders}</h3>
            <p>Total Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon products">📦</div>
          <div class="stat-info">
            <h3>${data.totalProducts}</h3>
            <p>Products</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon customers">👥</div>
          <div class="stat-info">
            <h3>${data.totalCustomers}</h3>
            <p>Customers</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon low-stock">⚠️</div>
          <div class="stat-info">
            <h3>${data.lowStock}</h3>
            <p>Low Stock Items</p>
          </div>
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <div class="card-header">
            <h3>📈 Revenue (Last 7 Days)</h3>
          </div>
          <div class="chart-container">
            ${data.revenueByDay.map(d => `
              <div class="chart-bar" style="height:${Math.max((d.revenue / maxRevenue) * 100, 5)}%">
                <span class="chart-value">$${d.revenue.toFixed(0)}</span>
                <span class="chart-label">${new Date(d.date).toLocaleDateString('en', {weekday:'short'})}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>📊 Order Status</h3>
          </div>
          ${Object.entries(data.ordersByStatus).map(([status, count]) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
              <span class="badge badge-${getStatusBadge(status)}">${status}</span>
              <span class="font-bold">${count}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3>🏆 Top Products</h3>
          </div>
          <table>
            <thead><tr><th>Product</th><th>Sales</th><th>Revenue</th></tr></thead>
            <tbody>
              ${data.topProducts.map(p => `
                <tr>
                  <td>${p.name}</td>
                  <td>${p.sales}</td>
                  <td class="font-bold">$${p.revenue.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>🕐 Recent Orders</h3>
          </div>
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Status</th></tr></thead>
            <tbody>
              ${data.recentOrders.map(o => `
                <tr>
                  <td class="font-bold">${o.orderNumber}</td>
                  <td>${o.customerName}</td>
                  <td><span class="badge badge-${getStatusBadge(o.status)}">${o.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function getStatusBadge(status) {
  const map = {
    pending: 'warning', processing: 'info', shipped: 'primary',
    delivered: 'success', cancelled: 'danger', active: 'success',
    inactive: 'secondary', out_of_stock: 'danger', low_stock: 'warning',
    in_stock: 'success', vip: 'primary'
  };
  return map[status] || 'secondary';
}


// ============ PRODUCTS PAGE ============
let productsData = [];
let categoriesData = [];

async function loadProducts() {
  productsData = await api('/products');
  categoriesData = await api('/categories');
}

async function renderProducts() {
  await loadProducts();

  return `
    ${renderTopbar('Products')}
    <div class="page-content">
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-input">
            <input type="text" placeholder="Search products..." 
              oninput="filterProducts(this.value)" id="product-search">
          </div>
          <select class="filter-select" onchange="filterProductsByCategory(this.value)">
            <option value="">All Categories</option>
            ${categoriesData.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" onclick="openProductModal()">
          ➕ Add Product
        </button>
      </div>
      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="products-table-body">
              ${renderProductRows(productsData)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderProductRows(products) {
  if (products.length === 0) {
    return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No products found</td></tr>';
  }
  return products.map(p => {
    const category = categoriesData.find(c => c.id === p.categoryId);
    return `
      <tr>
        <td>
          <div class="font-bold">${p.name}</div>
          <div class="text-muted" style="font-size:12px">${(p.description || '').substring(0, 40)}...</div>
        </td>
        <td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px">${p.sku}</code></td>
        <td>${category ? category.name : '-'}</td>
        <td class="font-bold">$${p.price.toFixed(2)}</td>
        <td>
          <span class="${p.stock < 20 ? 'badge badge-danger' : p.stock < 50 ? 'badge badge-warning' : ''}">${p.stock}</span>
        </td>
        <td><span class="badge badge-${getStatusBadge(p.status)}">${p.status}</span></td>
        <td>
          <div class="flex gap-2">
            <button class="btn-icon edit" onclick="openProductModal('${p.id}')">✏️</button>
            <button class="btn-icon danger" onclick="deleteProduct('${p.id}')">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}


function filterProducts(search) {
  const filtered = productsData.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );
  document.getElementById('products-table-body').innerHTML = renderProductRows(filtered);
}

function filterProductsByCategory(categoryId) {
  const filtered = categoryId 
    ? productsData.filter(p => p.categoryId === categoryId)
    : productsData;
  document.getElementById('products-table-body').innerHTML = renderProductRows(filtered);
}

function openProductModal(id = null) {
  const product = id ? productsData.find(p => p.id === id) : null;
  const title = product ? 'Edit Product' : 'Add New Product';

  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-header">
          <h2>${title}</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form id="product-form" onsubmit="saveProduct(event, '${id || ''}')">
            <div class="form-group">
              <label>Product Name *</label>
              <input type="text" class="form-control" name="name" value="${product?.name || ''}" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>SKU *</label>
                <input type="text" class="form-control" name="sku" value="${product?.sku || ''}" required>
              </div>
              <div class="form-group">
                <label>Category</label>
                <select class="form-control" name="categoryId">
                  <option value="">Select Category</option>
                  ${categoriesData.map(c => `<option value="${c.id}" ${product?.categoryId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Price *</label>
                <input type="number" step="0.01" class="form-control" name="price" value="${product?.price || ''}" required>
              </div>
              <div class="form-group">
                <label>Cost</label>
                <input type="number" step="0.01" class="form-control" name="cost" value="${product?.cost || ''}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Stock *</label>
                <input type="number" class="form-control" name="stock" value="${product?.stock || 0}" required>
              </div>
              <div class="form-group">
                <label>Status</label>
                <select class="form-control" name="status">
                  <option value="active" ${product?.status === 'active' ? 'selected' : ''}>Active</option>
                  <option value="inactive" ${product?.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" name="description">${product?.description || ''}</textarea>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="document.getElementById('product-form').requestSubmit()">
            ${product ? 'Update' : 'Create'} Product
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}


async function saveProduct(e, id) {
  e.preventDefault();
  const form = new FormData(e.target);
  const data = {
    name: form.get('name'),
    sku: form.get('sku'),
    categoryId: form.get('categoryId'),
    price: parseFloat(form.get('price')),
    cost: parseFloat(form.get('cost')) || 0,
    stock: parseInt(form.get('stock')),
    status: form.get('status'),
    description: form.get('description')
  };

  try {
    if (id) {
      await api(`/products/${id}`, 'PUT', data);
      showToast('Product updated successfully!');
    } else {
      await api('/products', 'POST', data);
      showToast('Product created successfully!');
    }
    closeModal();
    navigate('products');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteProduct(id) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  try {
    await api(`/products/${id}`, 'DELETE');
    showToast('Product deleted');
    navigate('products');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeModal() {
  const overlay = document.querySelector('.modal-overlay');
  if (overlay) overlay.remove();
}


// ============ ORDERS PAGE ============
let ordersData = [];

async function loadOrders() {
  ordersData = await api('/orders');
}

async function renderOrders() {
  await loadOrders();

  return `
    ${renderTopbar('Orders')}
    <div class="page-content">
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-input">
            <input type="text" placeholder="Search orders..." 
              oninput="filterOrders(this.value)">
          </div>
          <select class="filter-select" onchange="filterOrdersByStatus(this.value)">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <button class="btn btn-primary" onclick="openOrderModal()">
          ➕ New Order
        </button>
      </div>
      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="orders-table-body">
              ${renderOrderRows(ordersData)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderOrderRows(orders) {
  if (orders.length === 0) {
    return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No orders found</td></tr>';
  }
  return orders.map(o => `
    <tr>
      <td class="font-bold">${o.orderNumber}</td>
      <td>${o.customerName}</td>
      <td>${o.items.length} item${o.items.length > 1 ? 's' : ''}</td>
      <td class="font-bold">$${o.total.toFixed(2)}</td>
      <td><span class="badge badge-${getStatusBadge(o.status)}">${o.status}</span></td>
      <td>${new Date(o.orderDate || o.createdAt).toLocaleDateString()}</td>
      <td>
        <div class="flex gap-2">
          <button class="btn-icon edit" onclick="viewOrder('${o.id}')">👁️</button>
          <button class="btn-icon" onclick="openStatusModal('${o.id}', '${o.status}')">📝</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterOrders(search) {
  const filtered = ordersData.filter(o =>
    o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
    o.customerName.toLowerCase().includes(search.toLowerCase())
  );
  document.getElementById('orders-table-body').innerHTML = renderOrderRows(filtered);
}

function filterOrdersByStatus(status) {
  const filtered = status ? ordersData.filter(o => o.status === status) : ordersData;
  document.getElementById('orders-table-body').innerHTML = renderOrderRows(filtered);
}


function viewOrder(id) {
  const order = ordersData.find(o => o.id === id);
  if (!order) return;

  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:640px">
        <div class="modal-header">
          <h2>Order ${order.orderNumber}</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="order-detail-grid">
            <div>
              <div class="detail-group">
                <label>Customer</label>
                <p>${order.customerName}</p>
              </div>
              <div class="detail-group">
                <label>Email</label>
                <p>${order.customerEmail || '-'}</p>
              </div>
              <div class="detail-group">
                <label>Shipping Address</label>
                <p>${order.shippingAddress || '-'}</p>
              </div>
            </div>
            <div>
              <div class="detail-group">
                <label>Status</label>
                <p><span class="badge badge-${getStatusBadge(order.status)}">${order.status}</span></p>
              </div>
              <div class="detail-group">
                <label>Payment Method</label>
                <p>${(order.paymentMethod || '').replace('_', ' ')}</p>
              </div>
              <div class="detail-group">
                <label>Order Date</label>
                <p>${new Date(order.orderDate || order.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
          <h3 class="section-title">Order Items</h3>
          <table>
            <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr></thead>
            <tbody>
              ${order.items.map(item => `
                <tr>
                  <td>${item.name}</td>
                  <td>$${item.price.toFixed(2)}</td>
                  <td>${item.quantity}</td>
                  <td class="font-bold">$${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" class="text-right font-bold">Total:</td>
                <td class="font-bold" style="font-size:16px">$${order.total.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

function openStatusModal(id, currentStatus) {
  const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:400px">
        <div class="modal-header">
          <h2>Update Order Status</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>New Status</label>
            <select class="form-control" id="new-status">
              ${statuses.map(s => `<option value="${s}" ${s === currentStatus ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="updateOrderStatus('${id}')">Update</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

async function updateOrderStatus(id) {
  const status = document.getElementById('new-status').value;
  try {
    await api(`/orders/${id}/status`, 'PUT', { status });
    showToast('Order status updated!');
    closeModal();
    navigate('orders');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


function openOrderModal() {
  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:600px">
        <div class="modal-header">
          <h2>Create New Order</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form id="order-form" onsubmit="createOrder(event)">
            <div class="form-row">
              <div class="form-group">
                <label>Customer Name *</label>
                <input type="text" class="form-control" name="customerName" required>
              </div>
              <div class="form-group">
                <label>Customer Email *</label>
                <input type="email" class="form-control" name="customerEmail" required>
              </div>
            </div>
            <div class="form-group">
              <label>Shipping Address *</label>
              <input type="text" class="form-control" name="shippingAddress" required>
            </div>
            <div class="form-group">
              <label>Payment Method</label>
              <select class="form-control" name="paymentMethod">
                <option value="credit_card">Credit Card</option>
                <option value="paypal">PayPal</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <h3 class="section-title mt-4">Order Items</h3>
            <div id="order-items">
              <div class="form-row mb-4">
                <div class="form-group" style="flex:2">
                  <select class="form-control" name="product_0">
                    ${productsData.map(p => `<option value="${p.id}" data-price="${p.price}">${p.name} - $${p.price.toFixed(2)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group" style="flex:1">
                  <input type="number" class="form-control" name="qty_0" min="1" value="1" placeholder="Qty">
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="addOrderItem()">+ Add Item</button>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="document.getElementById('order-form').requestSubmit()">Create Order</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

let orderItemCount = 1;
function addOrderItem() {
  const container = document.getElementById('order-items');
  const html = `
    <div class="form-row mb-4">
      <div class="form-group" style="flex:2">
        <select class="form-control" name="product_${orderItemCount}">
          ${productsData.map(p => `<option value="${p.id}" data-price="${p.price}">${p.name} - $${p.price.toFixed(2)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group" style="flex:1">
        <input type="number" class="form-control" name="qty_${orderItemCount}" min="1" value="1" placeholder="Qty">
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
  orderItemCount++;
}

async function createOrder(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const items = [];
  let total = 0;

  for (let i = 0; i < orderItemCount; i++) {
    const productId = form.get(`product_${i}`);
    const qty = parseInt(form.get(`qty_${i}`)) || 0;
    if (productId && qty > 0) {
      const product = productsData.find(p => p.id === productId);
      if (product) {
        items.push({ productId: product.id, name: product.name, price: product.price, quantity: qty });
        total += product.price * qty;
      }
    }
  }

  const data = {
    customerName: form.get('customerName'),
    customerEmail: form.get('customerEmail'),
    shippingAddress: form.get('shippingAddress'),
    paymentMethod: form.get('paymentMethod'),
    items,
    total: Math.round(total * 100) / 100,
    status: 'pending',
    orderDate: new Date().toISOString()
  };

  try {
    await api('/orders', 'POST', data);
    showToast('Order created successfully!');
    orderItemCount = 1;
    closeModal();
    navigate('orders');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


// ============ CUSTOMERS PAGE ============
let customersData = [];

async function loadCustomers() {
  customersData = await api('/customers');
}

async function renderCustomers() {
  await loadCustomers();

  return `
    ${renderTopbar('Customers')}
    <div class="page-content">
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-input">
            <input type="text" placeholder="Search customers..." 
              oninput="filterCustomers(this.value)">
          </div>
        </div>
        <button class="btn btn-primary" onclick="openCustomerModal()">
          ➕ Add Customer
        </button>
      </div>
      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="customers-table-body">
              ${renderCustomerRows(customersData)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderCustomerRows(customers) {
  if (customers.length === 0) {
    return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No customers found</td></tr>';
  }
  return customers.map(c => `
    <tr>
      <td>
        <div class="flex items-center gap-2">
          <div class="user-avatar" style="width:32px;height:32px;font-size:12px">${c.name.split(' ').map(n=>n[0]).join('')}</div>
          <span class="font-bold">${c.name}</span>
        </div>
      </td>
      <td>${c.email}</td>
      <td>${c.phone || '-'}</td>
      <td>${c.totalOrders || 0}</td>
      <td class="font-bold">$${(c.totalSpent || 0).toFixed(2)}</td>
      <td><span class="badge badge-${getStatusBadge(c.status)}">${c.status}</span></td>
      <td>
        <div class="flex gap-2">
          <button class="btn-icon edit" onclick="openCustomerModal('${c.id}')">✏️</button>
          <button class="btn-icon danger" onclick="deleteCustomer('${c.id}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterCustomers(search) {
  const filtered = customersData.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );
  document.getElementById('customers-table-body').innerHTML = renderCustomerRows(filtered);
}


function openCustomerModal(id = null) {
  const customer = id ? customersData.find(c => c.id === id) : null;
  const title = customer ? 'Edit Customer' : 'Add New Customer';

  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-header">
          <h2>${title}</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form id="customer-form" onsubmit="saveCustomer(event, '${id || ''}')">
            <div class="form-group">
              <label>Full Name *</label>
              <input type="text" class="form-control" name="name" value="${customer?.name || ''}" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Email *</label>
                <input type="email" class="form-control" name="email" value="${customer?.email || ''}" required>
              </div>
              <div class="form-group">
                <label>Phone</label>
                <input type="text" class="form-control" name="phone" value="${customer?.phone || ''}">
              </div>
            </div>
            <div class="form-group">
              <label>Address</label>
              <input type="text" class="form-control" name="address" value="${customer?.address || ''}">
            </div>
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" name="status">
                <option value="active" ${customer?.status === 'active' ? 'selected' : ''}>Active</option>
                <option value="vip" ${customer?.status === 'vip' ? 'selected' : ''}>VIP</option>
                <option value="inactive" ${customer?.status === 'inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="document.getElementById('customer-form').requestSubmit()">
            ${customer ? 'Update' : 'Create'} Customer
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

async function saveCustomer(e, id) {
  e.preventDefault();
  const form = new FormData(e.target);
  const data = {
    name: form.get('name'),
    email: form.get('email'),
    phone: form.get('phone'),
    address: form.get('address'),
    status: form.get('status'),
    totalOrders: 0,
    totalSpent: 0
  };

  try {
    if (id) {
      await api(`/customers/${id}`, 'PUT', data);
      showToast('Customer updated!');
    } else {
      await api('/customers', 'POST', data);
      showToast('Customer created!');
    }
    closeModal();
    navigate('customers');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteCustomer(id) {
  if (!confirm('Are you sure you want to delete this customer?')) return;
  try {
    await api(`/customers/${id}`, 'DELETE');
    showToast('Customer deleted');
    navigate('customers');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


// ============ CATEGORIES PAGE ============
async function renderCategories() {
  categoriesData = await api('/categories');

  return `
    ${renderTopbar('Categories')}
    <div class="page-content">
      <div class="toolbar">
        <div class="toolbar-left">
          <h3 style="color:var(--text-secondary)">${categoriesData.length} categories</h3>
        </div>
        <button class="btn btn-primary" onclick="openCategoryModal()">
          ➕ Add Category
        </button>
      </div>
      <div class="card">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Products</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${categoriesData.length === 0 ? '<tr><td colspan="6" class="text-center text-muted" style="padding:40px">No categories</td></tr>' : ''}
              ${categoriesData.map(c => {
                const productCount = productsData.filter(p => p.categoryId === c.id).length;
                return `
                  <tr>
                    <td class="font-bold">${c.name}</td>
                    <td class="text-muted">${c.description || '-'}</td>
                    <td><span class="badge badge-${getStatusBadge(c.status)}">${c.status}</span></td>
                    <td>${productCount}</td>
                    <td>${new Date(c.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div class="flex gap-2">
                        <button class="btn-icon edit" onclick="openCategoryModal('${c.id}')">✏️</button>
                        <button class="btn-icon danger" onclick="deleteCategory('${c.id}')">🗑️</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function openCategoryModal(id = null) {
  const category = id ? categoriesData.find(c => c.id === id) : null;
  const title = category ? 'Edit Category' : 'Add New Category';

  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:440px">
        <div class="modal-header">
          <h2>${title}</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form id="category-form" onsubmit="saveCategory(event, '${id || ''}')">
            <div class="form-group">
              <label>Category Name *</label>
              <input type="text" class="form-control" name="name" value="${category?.name || ''}" required>
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" name="description" style="min-height:80px">${category?.description || ''}</textarea>
            </div>
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" name="status">
                <option value="active" ${category?.status === 'active' ? 'selected' : ''}>Active</option>
                <option value="inactive" ${category?.status === 'inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="document.getElementById('category-form').requestSubmit()">
            ${category ? 'Update' : 'Create'} Category
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

async function saveCategory(e, id) {
  e.preventDefault();
  const form = new FormData(e.target);
  const data = {
    name: form.get('name'),
    description: form.get('description'),
    status: form.get('status')
  };

  try {
    if (id) {
      await api(`/categories/${id}`, 'PUT', data);
      showToast('Category updated!');
    } else {
      await api('/categories', 'POST', data);
      showToast('Category created!');
    }
    closeModal();
    navigate('categories');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category?')) return;
  try {
    await api(`/categories/${id}`, 'DELETE');
    showToast('Category deleted');
    navigate('categories');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


// ============ INVENTORY PAGE ============
async function renderInventory() {
  let inventory;
  try {
    inventory = await api('/inventory');
  } catch (e) {
    return `${renderTopbar('Inventory')}<div class="page-content"><p>Failed to load inventory.</p></div>`;
  }

  const totalValue = inventory.reduce((sum, i) => sum + i.value, 0);
  const inStock = inventory.filter(i => i.status === 'in_stock').length;
  const lowStock = inventory.filter(i => i.status === 'low_stock').length;
  const outOfStock = inventory.filter(i => i.status === 'out_of_stock').length;

  return `
    ${renderTopbar('Inventory')}
    <div class="page-content">
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon revenue">💰</div>
          <div class="stat-info">
            <h3>$${totalValue.toLocaleString()}</h3>
            <p>Total Inventory Value</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orders">✅</div>
          <div class="stat-info">
            <h3>${inStock}</h3>
            <p>In Stock</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon products">⚠️</div>
          <div class="stat-info">
            <h3>${lowStock}</h3>
            <p>Low Stock</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon low-stock">❌</div>
          <div class="stat-info">
            <h3>${outOfStock}</h3>
            <p>Out of Stock</p>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>📋 Inventory List</h3>
        </div>
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Stock</th>
                <th>Level</th>
                <th>Unit Cost</th>
                <th>Stock Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${inventory.map(item => {
                const maxStock = 500;
                const pct = Math.min((item.stock / maxStock) * 100, 100);
                const level = item.stock >= 50 ? 'high' : item.stock >= 20 ? 'medium' : 'low';
                return `
                  <tr>
                    <td class="font-bold">${item.name}</td>
                    <td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px">${item.sku}</code></td>
                    <td>${item.stock}</td>
                    <td>
                      <div class="stock-bar">
                        <div class="stock-bar-fill ${level}" style="width:${pct}%"></div>
                      </div>
                    </td>
                    <td>$${item.cost.toFixed(2)}</td>
                    <td class="font-bold">$${item.value.toFixed(2)}</td>
                    <td><span class="badge badge-${getStatusBadge(item.status)}">${item.status.replace('_', ' ')}</span></td>
                    <td>
                      <button class="btn btn-sm btn-secondary" onclick="openStockModal('${item.id}', ${item.stock})">Update</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function openStockModal(id, currentStock) {
  const modal = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:380px">
        <div class="modal-header">
          <h2>Update Stock</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Current Stock: <strong>${currentStock}</strong></label>
            <input type="number" class="form-control" id="new-stock" value="${currentStock}" min="0">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="updateStock('${id}')">Update Stock</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modal);
}

async function updateStock(id) {
  const stock = parseInt(document.getElementById('new-stock').value);
  try {
    await api(`/inventory/${id}`, 'PUT', { stock });
    showToast('Stock updated!');
    closeModal();
    navigate('inventory');
  } catch (err) {
    showToast(err.message, 'error');
  }
}


// ============ MAIN RENDER ============
async function render() {
  const app = document.getElementById('app');

  if (!authToken) {
    app.innerHTML = renderLogin();
    return;
  }

  // Verify token
  if (!currentUser) {
    try {
      currentUser = await api('/auth/me');
    } catch (e) {
      authToken = null;
      localStorage.removeItem('ecom_token');
      app.innerHTML = renderLogin();
      return;
    }
  }

  let pageContent = '';
  try {
    switch (currentPage) {
      case 'dashboard': pageContent = await renderDashboard(); break;
      case 'products': pageContent = await renderProducts(); break;
      case 'orders': pageContent = await renderOrders(); break;
      case 'customers': pageContent = await renderCustomers(); break;
      case 'categories': pageContent = await renderCategories(); break;
      case 'inventory': pageContent = await renderInventory(); break;
      default: pageContent = await renderDashboard();
    }
  } catch (err) {
    pageContent = `${renderTopbar('Error')}<div class="page-content"><div class="card"><p>Error loading page: ${err.message}</p></div></div>`;
  }

  app.innerHTML = `
    <div class="layout">
      ${renderSidebar()}
      <main class="main-content">
        ${pageContent}
      </main>
    </div>
  `;
}

// ============ INIT ============
document.addEventListener('DOMContentLoaded', render);
