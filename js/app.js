// ============ EcomPro - Pure Frontend E-Commerce Management ============
// Works with GitHub Pages - All data stored in localStorage

// ============ DATABASE (localStorage) ============
class DB {
  constructor(name) { this.key = 'ecom_' + name; }
  getAll() { return JSON.parse(localStorage.getItem(this.key) || '[]'); }
  save(data) { localStorage.setItem(this.key, JSON.stringify(data)); }
  findById(id) { return this.getAll().find(i => i.id === id); }
  create(item) { item.id = crypto.randomUUID(); item.createdAt = new Date().toISOString(); const all = this.getAll(); all.push(item); this.save(all); return item; }
  update(id, updates) { const all = this.getAll(); const i = all.findIndex(x => x.id === id); if(i===-1) return null; all[i] = {...all[i], ...updates}; this.save(all); return all[i]; }
  delete(id) { const all = this.getAll(); this.save(all.filter(x => x.id !== id)); }
  count() { return this.getAll().length; }
}

const db = { products: new DB('products'), categories: new DB('categories'), orders: new DB('orders'), customers: new DB('customers'), users: new DB('users') };

// Seed data on first visit
function seedData() {
  if (localStorage.getItem('ecom_seeded')) return;


  // Categories
  const cats = [];
  ['Electronics','Clothing','Books','Home & Garden','Sports','Toys'].forEach(name => {
    cats.push(db.categories.create({ name, description: name + ' category', status: 'active' }));
  });

  // Products
  const prods = [
    { name:'Wireless Headphones', price:79.99, cost:45, stock:150, sku:'WH-001', categoryId:cats[0].id, status:'active', description:'Premium wireless headphones with noise cancellation' },
    { name:'Smart Watch', price:199.99, cost:120, stock:85, sku:'SW-001', categoryId:cats[0].id, status:'active', description:'Feature-rich smartwatch with health tracking' },
    { name:'Cotton T-Shirt', price:24.99, cost:8, stock:500, sku:'CT-001', categoryId:cats[1].id, status:'active', description:'Comfortable cotton t-shirt' },
    { name:'Running Shoes', price:89.99, cost:45, stock:200, sku:'RS-001', categoryId:cats[4].id, status:'active', description:'Lightweight running shoes' },
    { name:'JavaScript Guide', price:39.99, cost:15, stock:300, sku:'BK-001', categoryId:cats[2].id, status:'active', description:'Complete guide to modern JavaScript' },
    { name:'Garden Tool Set', price:54.99, cost:25, stock:75, sku:'GT-001', categoryId:cats[3].id, status:'active', description:'5-piece stainless steel garden tools' },
    { name:'Bluetooth Speaker', price:49.99, cost:22, stock:250, sku:'BS-001', categoryId:cats[0].id, status:'active', description:'Portable speaker with deep bass' },
    { name:'Yoga Mat', price:29.99, cost:10, stock:180, sku:'YM-001', categoryId:cats[4].id, status:'active', description:'Non-slip yoga mat' },
  ];
  prods.forEach(p => db.products.create(p));

  // Customers
  const custs = [
    { name:'John Smith', email:'john@example.com', phone:'555-0101', address:'123 Main St, NYC', totalOrders:5, totalSpent:450.95, status:'active' },
    { name:'Sarah Johnson', email:'sarah@example.com', phone:'555-0102', address:'456 Oak Ave, LA', totalOrders:3, totalSpent:289.97, status:'active' },
    { name:'Mike Wilson', email:'mike@example.com', phone:'555-0103', address:'789 Pine Rd, Chicago', totalOrders:8, totalSpent:1200.50, status:'active' },
    { name:'Emily Davis', email:'emily@example.com', phone:'555-0104', address:'321 Elm St, Houston', totalOrders:2, totalSpent:159.98, status:'active' },
    { name:'David Brown', email:'david@example.com', phone:'555-0105', address:'654 Maple Dr, Phoenix', totalOrders:12, totalSpent:2100.00, status:'vip' },
  ];
  custs.forEach(c => db.customers.create(c));

  // Orders
  const products = db.products.getAll();
  const customers = db.customers.getAll();
  const statuses = ['pending','processing','shipped','delivered','cancelled'];
  for (let i = 0; i < 15; i++) {
    const cust = customers[Math.floor(Math.random()*customers.length)];
    const items = [];
    let total = 0;
    const numItems = Math.floor(Math.random()*3)+1;
    for (let j=0; j<numItems; j++) {
      const prod = products[Math.floor(Math.random()*products.length)];
      const qty = Math.floor(Math.random()*3)+1;
      items.push({ productId:prod.id, name:prod.name, price:prod.price, quantity:qty });
      total += prod.price * qty;
    }
    const daysAgo = Math.floor(Math.random()*30);
    db.orders.create({
      orderNumber: `ORD-${String(1000+i).padStart(5,'0')}`,
      customerId: cust.id, customerName: cust.name, customerEmail: cust.email,
      items, total: Math.round(total*100)/100,
      status: statuses[Math.floor(Math.random()*statuses.length)],
      paymentMethod: ['credit_card','paypal','bank_transfer'][Math.floor(Math.random()*3)],
      shippingAddress: cust.address,
      orderDate: new Date(Date.now() - daysAgo*86400000).toISOString()
    });
  }

  // Admin user
  db.users.create({ name:'Admin', email:'admin@ecom.com', password:'admin123', role:'admin' });
  localStorage.setItem('ecom_seeded', 'true');
}

// ============ STATE ============
let currentPage = 'dashboard';
let isLoggedIn = localStorage.getItem('ecom_logged_in') === 'true';
let currentUser = isLoggedIn ? { name: 'Admin', email: 'admin@ecom.com' } : null;
let toastTimeout = null;

// ============ TOAST ============
function showToast(msg, type='success') {
  const old = document.querySelector('.toast'); if(old) old.remove();
  if(toastTimeout) clearTimeout(toastTimeout);
  const t = document.createElement('div'); t.className = `toast toast-${type}`; t.textContent = msg;
  document.body.appendChild(t);
  toastTimeout = setTimeout(() => t.remove(), 3000);
}


// ============ AUTH & NAV ============
function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const users = db.users.getAll();
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) { showToast('Invalid credentials!', 'error'); return; }
  isLoggedIn = true; currentUser = user;
  localStorage.setItem('ecom_logged_in', 'true');
  showToast('Welcome back!'); render();
}
function logout() { isLoggedIn = false; currentUser = null; localStorage.removeItem('ecom_logged_in'); render(); }
function navigate(page) { currentPage = page; render(); }
function closeModal() { const o = document.querySelector('.modal-overlay'); if(o) o.remove(); }

function getStatusBadge(status) {
  const map = { pending:'warning', processing:'info', shipped:'primary', delivered:'success', cancelled:'danger', active:'success', inactive:'secondary', out_of_stock:'danger', low_stock:'warning', in_stock:'success', vip:'primary' };
  return map[status] || 'secondary';
}

// ============ RENDER HELPERS ============
function renderLogin() {
  return `<div class="login-page"><div class="login-card">
    <h1>🛒 EcomPro</h1><p class="subtitle">E-Commerce Management System</p>
    <div class="demo-info"><strong>Demo:</strong> admin@ecom.com / admin123</div>
    <form onsubmit="handleLogin(event)">
      <div class="form-group"><label>Email</label><input type="email" id="login-email" class="form-control" value="admin@ecom.com" required></div>
      <div class="form-group"><label>Password</label><input type="password" id="login-password" class="form-control" value="admin123" required></div>
      <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:12px">Sign In</button>
    </form></div></div>`;
}

function renderSidebar() {
  const items = [{id:'dashboard',icon:'📊',label:'Dashboard'},{id:'products',icon:'📦',label:'Products'},{id:'orders',icon:'🛍️',label:'Orders'},{id:'customers',icon:'👥',label:'Customers'},{id:'categories',icon:'🏷️',label:'Categories'},{id:'inventory',icon:'📋',label:'Inventory'}];
  return `<aside class="sidebar"><div class="sidebar-header"><h2>🛒 EcomPro</h2></div>
    <nav class="sidebar-nav">${items.map(i=>`<div class="nav-item ${currentPage===i.id?'active':''}" onclick="navigate('${i.id}')"><span class="nav-icon">${i.icon}</span>${i.label}</div>`).join('')}</nav>
    <div class="sidebar-footer"><div class="nav-item" onclick="logout()"><span class="nav-icon">🚪</span>Logout</div></div></aside>`;
}

function renderTopbar(title) {
  const initials = currentUser ? currentUser.name.split(' ').map(n=>n[0]).join('') : 'A';
  return `<header class="topbar"><h1>${title}</h1><div class="user-badge"><div class="user-avatar">${initials}</div><span>${currentUser?.name||'Admin'}</span></div></header>`;
}


// ============ DASHBOARD ============
function renderDashboard() {
  const orders = db.orders.getAll(); const products = db.products.getAll(); const customers = db.customers.getAll();
  const totalRevenue = orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+o.total,0);
  const lowStock = products.filter(p=>p.stock<20).length;
  const maxRev = Math.max(...[1,...orders.map(o=>o.total)]);

  // Revenue last 7 days
  const revByDay = [];
  for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*86400000);const ds=d.toISOString().split('T')[0];
    const r=orders.filter(o=>o.orderDate&&o.orderDate.startsWith(ds)&&o.status!=='cancelled').reduce((s,o)=>s+o.total,0);
    revByDay.push({date:ds,revenue:Math.round(r*100)/100});}
  const maxRevDay = Math.max(...revByDay.map(d=>d.revenue),1);

  // Order status counts
  const statusCounts = {};
  orders.forEach(o=>{statusCounts[o.status]=(statusCounts[o.status]||0)+1;});

  // Top products
  const prodSales = {};
  orders.forEach(o=>o.items.forEach(item=>{
    if(!prodSales[item.name]) prodSales[item.name]={name:item.name,sales:0,revenue:0};
    prodSales[item.name].sales+=item.quantity; prodSales[item.name].revenue+=item.price*item.quantity;
  }));
  const topProds = Object.values(prodSales).sort((a,b)=>b.revenue-a.revenue).slice(0,5);
  const recentOrders = orders.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);

  return `${renderTopbar('Dashboard')}<div class="page-content">
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-icon revenue">💰</div><div class="stat-info"><h3>$${totalRevenue.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</h3><p>Total Revenue</p></div></div>
      <div class="stat-card"><div class="stat-icon orders">🛍️</div><div class="stat-info"><h3>${orders.length}</h3><p>Total Orders</p></div></div>
      <div class="stat-card"><div class="stat-icon products">📦</div><div class="stat-info"><h3>${products.length}</h3><p>Products</p></div></div>
      <div class="stat-card"><div class="stat-icon customers">👥</div><div class="stat-info"><h3>${customers.length}</h3><p>Customers</p></div></div>
      <div class="stat-card"><div class="stat-icon low-stock">⚠️</div><div class="stat-info"><h3>${lowStock}</h3><p>Low Stock</p></div></div>
    </div>
    <div class="grid-3"><div class="card"><div class="card-header"><h3>📈 Revenue (7 Days)</h3></div>
      <div class="chart-container">${revByDay.map(d=>`<div class="chart-bar" style="height:${Math.max((d.revenue/maxRevDay)*100,5)}%"><span class="chart-value">$${d.revenue.toFixed(0)}</span><span class="chart-label">${new Date(d.date).toLocaleDateString('en',{weekday:'short'})}</span></div>`).join('')}</div></div>
      <div class="card"><div class="card-header"><h3>📊 Order Status</h3></div>${Object.entries(statusCounts).map(([s,c])=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)"><span class="badge badge-${getStatusBadge(s)}">${s}</span><span class="font-bold">${c}</span></div>`).join('')}</div></div>
    <div class="grid-2"><div class="card"><div class="card-header"><h3>🏆 Top Products</h3></div><table><thead><tr><th>Product</th><th>Sales</th><th>Revenue</th></tr></thead><tbody>${topProds.map(p=>`<tr><td>${p.name}</td><td>${p.sales}</td><td class="font-bold">$${p.revenue.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><div class="card-header"><h3>🕐 Recent Orders</h3></div><table><thead><tr><th>Order</th><th>Customer</th><th>Status</th></tr></thead><tbody>${recentOrders.map(o=>`<tr><td class="font-bold">${o.orderNumber}</td><td>${o.customerName}</td><td><span class="badge badge-${getStatusBadge(o.status)}">${o.status}</span></td></tr>`).join('')}</tbody></table></div></div>
  </div>`;
}


// ============ PRODUCTS ============
function renderProducts() {
  const products = db.products.getAll(); const categories = db.categories.getAll();
  window._products = products; window._categories = categories;
  return `${renderTopbar('Products')}<div class="page-content">
    <div class="toolbar"><div class="toolbar-left"><div class="search-input"><input type="text" placeholder="Search products..." oninput="filterProducts(this.value)"></div>
      <select class="filter-select" onchange="filterProductsCat(this.value)"><option value="">All Categories</option>${categories.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
      <button class="btn btn-primary" onclick="openProductModal()">+ Add Product</button></div>
    <div class="card"><div class="table-container"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody id="prod-tbody">${prodRows(products,categories)}</tbody></table></div></div></div>`;
}
function prodRows(prods,cats) {
  if(!prods.length) return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No products</td></tr>';
  return prods.map(p=>{const c=cats.find(x=>x.id===p.categoryId);return `<tr><td><div class="font-bold">${p.name}</div><div class="text-muted" style="font-size:12px">${(p.description||'').substring(0,35)}</div></td><td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px">${p.sku}</code></td><td>${c?c.name:'-'}</td><td class="font-bold">$${p.price.toFixed(2)}</td><td><span class="${p.stock<20?'badge badge-danger':''}">${p.stock}</span></td><td><span class="badge badge-${getStatusBadge(p.status)}">${p.status}</span></td><td><div class="flex gap-2"><button class="btn-icon edit" onclick="openProductModal('${p.id}')">✏️</button><button class="btn-icon danger" onclick="delProduct('${p.id}')">🗑️</button></div></td></tr>`;}).join('');
}
function filterProducts(s) { const f=window._products.filter(p=>p.name.toLowerCase().includes(s.toLowerCase())||p.sku.toLowerCase().includes(s.toLowerCase())); document.getElementById('prod-tbody').innerHTML=prodRows(f,window._categories); }
function filterProductsCat(id) { const f=id?window._products.filter(p=>p.categoryId===id):window._products; document.getElementById('prod-tbody').innerHTML=prodRows(f,window._categories); }
function openProductModal(id=null) {
  const p=id?db.products.findById(id):null; const cats=db.categories.getAll();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modal-header"><h2>${p?'Edit':'Add'} Product</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><form id="pf" onsubmit="saveProduct(event,'${id||''}')">
    <div class="form-group"><label>Name *</label><input class="form-control" name="name" value="${p?.name||''}" required></div>
    <div class="form-row"><div class="form-group"><label>SKU *</label><input class="form-control" name="sku" value="${p?.sku||''}" required></div><div class="form-group"><label>Category</label><select class="form-control" name="categoryId"><option value="">Select</option>${cats.map(c=>`<option value="${c.id}" ${p?.categoryId===c.id?'selected':''}>${c.name}</option>`).join('')}</select></div></div>
    <div class="form-row"><div class="form-group"><label>Price *</label><input type="number" step="0.01" class="form-control" name="price" value="${p?.price||''}" required></div><div class="form-group"><label>Cost</label><input type="number" step="0.01" class="form-control" name="cost" value="${p?.cost||''}"></div></div>
    <div class="form-row"><div class="form-group"><label>Stock *</label><input type="number" class="form-control" name="stock" value="${p?.stock||0}" required></div><div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${p?.status==='active'?'selected':''}>Active</option><option value="inactive" ${p?.status==='inactive'?'selected':''}>Inactive</option></select></div></div>
    <div class="form-group"><label>Description</label><textarea class="form-control" name="description">${p?.description||''}</textarea></div>
  </form></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="document.getElementById('pf').requestSubmit()">${p?'Update':'Create'}</button></div></div></div>`);
}
function saveProduct(e,id) { e.preventDefault(); const f=new FormData(e.target);
  const d={name:f.get('name'),sku:f.get('sku'),categoryId:f.get('categoryId'),price:parseFloat(f.get('price')),cost:parseFloat(f.get('cost'))||0,stock:parseInt(f.get('stock')),status:f.get('status'),description:f.get('description')};
  if(id){db.products.update(id,d);showToast('Product updated!');}else{db.products.create(d);showToast('Product created!');}closeModal();navigate('products');
}
function delProduct(id){if(!confirm('Delete this product?'))return;db.products.delete(id);showToast('Deleted');navigate('products');}


// ============ ORDERS ============
function renderOrders() {
  const orders = db.orders.getAll().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  window._orders = orders;
  return `${renderTopbar('Orders')}<div class="page-content">
    <div class="toolbar"><div class="toolbar-left"><div class="search-input"><input type="text" placeholder="Search orders..." oninput="filterOrders(this.value)"></div>
      <select class="filter-select" onchange="filterOrdersSt(this.value)"><option value="">All Status</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div>
      <button class="btn btn-primary" onclick="openNewOrder()">+ New Order</button></div>
    <div class="card"><table><thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
      <tbody id="ord-tbody">${ordRows(orders)}</tbody></table></div></div>`;
}
function ordRows(orders) {
  if(!orders.length) return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No orders</td></tr>';
  return orders.map(o=>`<tr><td class="font-bold">${o.orderNumber}</td><td>${o.customerName}</td><td>${o.items.length} item${o.items.length>1?'s':''}</td><td class="font-bold">$${o.total.toFixed(2)}</td><td><span class="badge badge-${getStatusBadge(o.status)}">${o.status}</span></td><td>${new Date(o.orderDate||o.createdAt).toLocaleDateString()}</td><td><div class="flex gap-2"><button class="btn-icon edit" onclick="viewOrder('${o.id}')">👁️</button><button class="btn-icon" onclick="changeStatus('${o.id}','${o.status}')">📝</button></div></td></tr>`).join('');
}
function filterOrders(s){const f=window._orders.filter(o=>o.orderNumber.toLowerCase().includes(s.toLowerCase())||o.customerName.toLowerCase().includes(s.toLowerCase()));document.getElementById('ord-tbody').innerHTML=ordRows(f);}
function filterOrdersSt(st){const f=st?window._orders.filter(o=>o.status===st):window._orders;document.getElementById('ord-tbody').innerHTML=ordRows(f);}

function viewOrder(id) {
  const o=db.orders.findById(id); if(!o)return;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:640px"><div class="modal-header"><h2>Order ${o.orderNumber}</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body">
    <div class="order-detail-grid"><div><div class="detail-group"><label>Customer</label><p>${o.customerName}</p></div><div class="detail-group"><label>Email</label><p>${o.customerEmail||'-'}</p></div><div class="detail-group"><label>Address</label><p>${o.shippingAddress||'-'}</p></div></div>
    <div><div class="detail-group"><label>Status</label><p><span class="badge badge-${getStatusBadge(o.status)}">${o.status}</span></p></div><div class="detail-group"><label>Payment</label><p>${(o.paymentMethod||'').replace('_',' ')}</p></div><div class="detail-group"><label>Date</label><p>${new Date(o.orderDate||o.createdAt).toLocaleDateString()}</p></div></div></div>
    <h3 class="section-title">Items</h3><table><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr></thead><tbody>${o.items.map(i=>`<tr><td>${i.name}</td><td>$${i.price.toFixed(2)}</td><td>${i.quantity}</td><td class="font-bold">$${(i.price*i.quantity).toFixed(2)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3" class="text-right font-bold">Total:</td><td class="font-bold" style="font-size:16px">$${o.total.toFixed(2)}</td></tr></tfoot></table>
  </div></div></div>`);
}

function changeStatus(id, cur) {
  const sts=['pending','processing','shipped','delivered','cancelled'];
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:400px"><div class="modal-header"><h2>Update Status</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><div class="form-group"><label>Status</label><select class="form-control" id="ns">${sts.map(s=>`<option value="${s}" ${s===cur?'selected':''}>${s}</option>`).join('')}</select></div></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="doChangeStatus('${id}')">Update</button></div></div></div>`);
}
function doChangeStatus(id){db.orders.update(id,{status:document.getElementById('ns').value});showToast('Status updated!');closeModal();navigate('orders');}

function openNewOrder(){
  const prods=db.products.getAll(); window._orderProds=prods;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:600px"><div class="modal-header"><h2>New Order</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><form id="of" onsubmit="createOrder(event)">
    <div class="form-row"><div class="form-group"><label>Customer *</label><input class="form-control" name="customerName" required></div><div class="form-group"><label>Email *</label><input type="email" class="form-control" name="customerEmail" required></div></div>
    <div class="form-group"><label>Address *</label><input class="form-control" name="shippingAddress" required></div>
    <div class="form-group"><label>Payment</label><select class="form-control" name="paymentMethod"><option value="credit_card">Credit Card</option><option value="paypal">PayPal</option><option value="bank_transfer">Bank Transfer</option></select></div>
    <h3 class="section-title mt-4">Items</h3><div id="oi"><div class="form-row mb-4"><div class="form-group" style="flex:2"><select class="form-control" name="product_0">${prods.map(p=>`<option value="${p.id}">${p.name} - $${p.price.toFixed(2)}</option>`).join('')}</select></div><div class="form-group" style="flex:1"><input type="number" class="form-control" name="qty_0" min="1" value="1"></div></div></div>
    <button type="button" class="btn btn-secondary btn-sm" onclick="addOI()">+ Add Item</button>
  </form></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="document.getElementById('of').requestSubmit()">Create</button></div></div></div>`);
  window._oic=1;
}
function addOI(){const c=document.getElementById('oi');c.insertAdjacentHTML('beforeend',`<div class="form-row mb-4"><div class="form-group" style="flex:2"><select class="form-control" name="product_${window._oic}">${window._orderProds.map(p=>`<option value="${p.id}">${p.name} - $${p.price.toFixed(2)}</option>`).join('')}</select></div><div class="form-group" style="flex:1"><input type="number" class="form-control" name="qty_${window._oic}" min="1" value="1"></div></div>`);window._oic++;}
function createOrder(e){e.preventDefault();const f=new FormData(e.target);const items=[];let total=0;
  for(let i=0;i<window._oic;i++){const pid=f.get(`product_${i}`);const qty=parseInt(f.get(`qty_${i}`))||0;if(pid&&qty>0){const p=window._orderProds.find(x=>x.id===pid);if(p){items.push({productId:p.id,name:p.name,price:p.price,quantity:qty});total+=p.price*qty;}}}
  db.orders.create({orderNumber:`ORD-${String(db.orders.count()+1001).padStart(5,'0')}`,customerName:f.get('customerName'),customerEmail:f.get('customerEmail'),shippingAddress:f.get('shippingAddress'),paymentMethod:f.get('paymentMethod'),items,total:Math.round(total*100)/100,status:'pending',orderDate:new Date().toISOString()});
  showToast('Order created!');closeModal();navigate('orders');
}


// ============ CUSTOMERS ============
function renderCustomers() {
  const customers = db.customers.getAll(); window._customers = customers;
  return `${renderTopbar('Customers')}<div class="page-content">
    <div class="toolbar"><div class="toolbar-left"><div class="search-input"><input type="text" placeholder="Search customers..." oninput="filterCust(this.value)"></div></div>
      <button class="btn btn-primary" onclick="openCustModal()">+ Add Customer</button></div>
    <div class="card"><table><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody id="cust-tbody">${custRows(customers)}</tbody></table></div></div>`;
}
function custRows(custs) {
  if(!custs.length) return '<tr><td colspan="7" class="text-center text-muted" style="padding:40px">No customers</td></tr>';
  return custs.map(c=>`<tr><td><div class="flex items-center gap-2"><div class="user-avatar" style="width:32px;height:32px;font-size:12px">${c.name.split(' ').map(n=>n[0]).join('')}</div><span class="font-bold">${c.name}</span></div></td><td>${c.email}</td><td>${c.phone||'-'}</td><td>${c.totalOrders||0}</td><td class="font-bold">$${(c.totalSpent||0).toFixed(2)}</td><td><span class="badge badge-${getStatusBadge(c.status)}">${c.status}</span></td><td><div class="flex gap-2"><button class="btn-icon edit" onclick="openCustModal('${c.id}')">✏️</button><button class="btn-icon danger" onclick="delCust('${c.id}')">🗑️</button></div></td></tr>`).join('');
}
function filterCust(s){const f=window._customers.filter(c=>c.name.toLowerCase().includes(s.toLowerCase())||c.email.toLowerCase().includes(s.toLowerCase()));document.getElementById('cust-tbody').innerHTML=custRows(f);}
function openCustModal(id=null){
  const c=id?db.customers.findById(id):null;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modal-header"><h2>${c?'Edit':'Add'} Customer</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><form id="cf" onsubmit="saveCust(event,'${id||''}')">
    <div class="form-group"><label>Name *</label><input class="form-control" name="name" value="${c?.name||''}" required></div>
    <div class="form-row"><div class="form-group"><label>Email *</label><input type="email" class="form-control" name="email" value="${c?.email||''}" required></div><div class="form-group"><label>Phone</label><input class="form-control" name="phone" value="${c?.phone||''}"></div></div>
    <div class="form-group"><label>Address</label><input class="form-control" name="address" value="${c?.address||''}"></div>
    <div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${c?.status==='active'?'selected':''}>Active</option><option value="vip" ${c?.status==='vip'?'selected':''}>VIP</option><option value="inactive" ${c?.status==='inactive'?'selected':''}>Inactive</option></select></div>
  </form></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="document.getElementById('cf').requestSubmit()">${c?'Update':'Create'}</button></div></div></div>`);
}
function saveCust(e,id){e.preventDefault();const f=new FormData(e.target);const d={name:f.get('name'),email:f.get('email'),phone:f.get('phone'),address:f.get('address'),status:f.get('status'),totalOrders:0,totalSpent:0};
  if(id){db.customers.update(id,d);showToast('Updated!');}else{db.customers.create(d);showToast('Created!');}closeModal();navigate('customers');}
function delCust(id){if(!confirm('Delete?'))return;db.customers.delete(id);showToast('Deleted');navigate('customers');}

// ============ CATEGORIES ============
function renderCategories() {
  const cats = db.categories.getAll(); const prods = db.products.getAll();
  return `${renderTopbar('Categories')}<div class="page-content">
    <div class="toolbar"><div class="toolbar-left"><h3 class="text-muted">${cats.length} categories</h3></div><button class="btn btn-primary" onclick="openCatModal()">+ Add Category</button></div>
    <div class="card"><table><thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Products</th><th>Actions</th></tr></thead><tbody>
      ${cats.map(c=>`<tr><td class="font-bold">${c.name}</td><td class="text-muted">${c.description||'-'}</td><td><span class="badge badge-${getStatusBadge(c.status)}">${c.status}</span></td><td>${prods.filter(p=>p.categoryId===c.id).length}</td><td><div class="flex gap-2"><button class="btn-icon edit" onclick="openCatModal('${c.id}')">✏️</button><button class="btn-icon danger" onclick="delCat('${c.id}')">🗑️</button></div></td></tr>`).join('')}
    </tbody></table></div></div>`;
}
function openCatModal(id=null){
  const c=id?db.categories.findById(id):null;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:440px"><div class="modal-header"><h2>${c?'Edit':'Add'} Category</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><form id="catf" onsubmit="saveCat(event,'${id||''}')">
    <div class="form-group"><label>Name *</label><input class="form-control" name="name" value="${c?.name||''}" required></div>
    <div class="form-group"><label>Description</label><textarea class="form-control" name="description">${c?.description||''}</textarea></div>
    <div class="form-group"><label>Status</label><select class="form-control" name="status"><option value="active" ${c?.status==='active'?'selected':''}>Active</option><option value="inactive" ${c?.status==='inactive'?'selected':''}>Inactive</option></select></div>
  </form></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="document.getElementById('catf').requestSubmit()">${c?'Update':'Create'}</button></div></div></div>`);
}
function saveCat(e,id){e.preventDefault();const f=new FormData(e.target);const d={name:f.get('name'),description:f.get('description'),status:f.get('status')};
  if(id){db.categories.update(id,d);showToast('Updated!');}else{db.categories.create(d);showToast('Created!');}closeModal();navigate('categories');}
function delCat(id){if(!confirm('Delete?'))return;db.categories.delete(id);showToast('Deleted');navigate('categories');}


// ============ INVENTORY ============
function renderInventory() {
  const prods = db.products.getAll();
  const inventory = prods.map(p=>({...p, value:p.stock*p.cost, stockStatus:p.stock===0?'out_of_stock':p.stock<20?'low_stock':'in_stock'}));
  const totalVal = inventory.reduce((s,i)=>s+i.value,0);
  const inStock = inventory.filter(i=>i.stockStatus==='in_stock').length;
  const low = inventory.filter(i=>i.stockStatus==='low_stock').length;
  const out = inventory.filter(i=>i.stockStatus==='out_of_stock').length;

  return `${renderTopbar('Inventory')}<div class="page-content">
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-icon revenue">💰</div><div class="stat-info"><h3>$${totalVal.toLocaleString()}</h3><p>Inventory Value</p></div></div>
      <div class="stat-card"><div class="stat-icon orders">✅</div><div class="stat-info"><h3>${inStock}</h3><p>In Stock</p></div></div>
      <div class="stat-card"><div class="stat-icon products">⚠️</div><div class="stat-info"><h3>${low}</h3><p>Low Stock</p></div></div>
      <div class="stat-card"><div class="stat-icon low-stock">❌</div><div class="stat-info"><h3>${out}</h3><p>Out of Stock</p></div></div>
    </div>
    <div class="card"><div class="card-header"><h3>📋 Inventory</h3></div><table><thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Level</th><th>Cost</th><th>Value</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${inventory.map(i=>{const pct=Math.min((i.stock/500)*100,100);const lvl=i.stock>=50?'high':i.stock>=20?'medium':'low';return `<tr><td class="font-bold">${i.name}</td><td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px">${i.sku}</code></td><td>${i.stock}</td><td><div class="stock-bar"><div class="stock-bar-fill ${lvl}" style="width:${pct}%"></div></div></td><td>$${i.cost.toFixed(2)}</td><td class="font-bold">$${i.value.toFixed(2)}</td><td><span class="badge badge-${getStatusBadge(i.stockStatus)}">${i.stockStatus.replace('_',' ')}</span></td><td><button class="btn btn-sm btn-secondary" onclick="updateStockModal('${i.id}',${i.stock})">Update</button></td></tr>`;}).join('')}
    </tbody></table></div></div>`;
}
function updateStockModal(id,cur){
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:380px"><div class="modal-header"><h2>Update Stock</h2><button class="modal-close" onclick="closeModal()">✕</button></div><div class="modal-body"><div class="form-group"><label>Current: <strong>${cur}</strong></label><input type="number" class="form-control" id="ns2" value="${cur}" min="0"></div></div><div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="doUpdateStock('${id}')">Update</button></div></div></div>`);
}
function doUpdateStock(id){db.products.update(id,{stock:parseInt(document.getElementById('ns2').value)});showToast('Stock updated!');closeModal();navigate('inventory');}

// ============ MAIN RENDER ============
function render() {
  const app = document.getElementById('app');
  if (!isLoggedIn) { app.innerHTML = renderLogin(); return; }
  let page = '';
  switch(currentPage) {
    case 'dashboard': page = renderDashboard(); break;
    case 'products': page = renderProducts(); break;
    case 'orders': page = renderOrders(); break;
    case 'customers': page = renderCustomers(); break;
    case 'categories': page = renderCategories(); break;
    case 'inventory': page = renderInventory(); break;
    default: page = renderDashboard();
  }
  app.innerHTML = `<div class="layout">${renderSidebar()}<main class="main-content">${page}</main></div>`;
}

// ============ INIT ============
seedData();
render();
