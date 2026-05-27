const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, '..', 'data');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// ============ DATABASE (JSON file-based) ============
class Database {
  constructor(name) {
    this.file = path.join(DATA_DIR, `${name}.json`);
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.file)) {
        return JSON.parse(fs.readFileSync(this.file, 'utf8'));
      }
    } catch (e) {}
    return [];
  }

  save() {
    fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2));
  }

  findAll(filter = null) {
    if (!filter) return this.data;
    return this.data.filter(item => {
      return Object.keys(filter).every(key => item[key] === filter[key]);
    });
  }

  findById(id) {
    return this.data.find(item => item.id === id);
  }

  create(item) {
    item.id = crypto.randomUUID();
    item.createdAt = new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    this.data.push(item);
    this.save();
    return item;
  }

  update(id, updates) {
    const index = this.data.findIndex(item => item.id === id);
    if (index === -1) return null;
    this.data[index] = { ...this.data[index], ...updates, updatedAt: new Date().toISOString() };
    this.save();
    return this.data[index];
  }

  delete(id) {
    const index = this.data.findIndex(item => item.id === id);
    if (index === -1) return false;
    this.data.splice(index, 1);
    this.save();
    return true;
  }

  count() {
    return this.data.length;
  }
}

// Initialize databases
const db = {
  users: new Database('users'),
  products: new Database('products'),
  categories: new Database('categories'),
  orders: new Database('orders'),
  customers: new Database('customers'),
};

// Seed default admin if none exists
if (db.users.count() === 0) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync('admin123', salt, 1000, 64, 'sha512').toString('hex');
  db.users.create({
    name: 'Admin',
    email: 'admin@ecom.com',
    password: hash,
    salt: salt,
    role: 'admin'
  });
}

// Seed categories if empty
if (db.categories.count() === 0) {
  ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Toys'].forEach(name => {
    db.categories.create({ name, description: `${name} category`, status: 'active' });
  });
}

// Seed some products if empty
if (db.products.count() === 0) {
  const cats = db.categories.findAll();
  const sampleProducts = [
    { name: 'Wireless Headphones', price: 79.99, cost: 45, stock: 150, sku: 'WH-001', categoryId: cats[0]?.id, status: 'active', description: 'Premium wireless headphones with noise cancellation' },
    { name: 'Smart Watch', price: 199.99, cost: 120, stock: 85, sku: 'SW-001', categoryId: cats[0]?.id, status: 'active', description: 'Feature-rich smartwatch with health tracking' },
    { name: 'Cotton T-Shirt', price: 24.99, cost: 8, stock: 500, sku: 'CT-001', categoryId: cats[1]?.id, status: 'active', description: 'Comfortable cotton t-shirt in various colors' },
    { name: 'Running Shoes', price: 89.99, cost: 45, stock: 200, sku: 'RS-001', categoryId: cats[4]?.id, status: 'active', description: 'Lightweight running shoes for all terrains' },
    { name: 'JavaScript Guide', price: 39.99, cost: 15, stock: 300, sku: 'BK-001', categoryId: cats[2]?.id, status: 'active', description: 'Complete guide to modern JavaScript' },
    { name: 'Garden Tool Set', price: 54.99, cost: 25, stock: 75, sku: 'GT-001', categoryId: cats[3]?.id, status: 'active', description: '5-piece stainless steel garden tool set' },
    { name: 'Bluetooth Speaker', price: 49.99, cost: 22, stock: 250, sku: 'BS-001', categoryId: cats[0]?.id, status: 'active', description: 'Portable Bluetooth speaker with deep bass' },
    { name: 'Yoga Mat', price: 29.99, cost: 10, stock: 180, sku: 'YM-001', categoryId: cats[4]?.id, status: 'active', description: 'Non-slip yoga mat with carrying strap' },
  ];
  sampleProducts.forEach(p => db.products.create(p));
}

// Seed customers if empty
if (db.customers.count() === 0) {
  const sampleCustomers = [
    { name: 'John Smith', email: 'john@example.com', phone: '555-0101', address: '123 Main St, NYC', totalOrders: 5, totalSpent: 450.95, status: 'active' },
    { name: 'Sarah Johnson', email: 'sarah@example.com', phone: '555-0102', address: '456 Oak Ave, LA', totalOrders: 3, totalSpent: 289.97, status: 'active' },
    { name: 'Mike Wilson', email: 'mike@example.com', phone: '555-0103', address: '789 Pine Rd, Chicago', totalOrders: 8, totalSpent: 1200.50, status: 'active' },
    { name: 'Emily Davis', email: 'emily@example.com', phone: '555-0104', address: '321 Elm St, Houston', totalOrders: 2, totalSpent: 159.98, status: 'active' },
    { name: 'David Brown', email: 'david@example.com', phone: '555-0105', address: '654 Maple Dr, Phoenix', totalOrders: 12, totalSpent: 2100.00, status: 'vip' },
  ];
  sampleCustomers.forEach(c => db.customers.create(c));
}

// Seed orders if empty
if (db.orders.count() === 0) {
  const customers = db.customers.findAll();
  const products = db.products.findAll();
  const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  
  for (let i = 0; i < 15; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const numItems = Math.floor(Math.random() * 3) + 1;
    const items = [];
    let total = 0;
    
    for (let j = 0; j < numItems; j++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const qty = Math.floor(Math.random() * 3) + 1;
      items.push({ productId: product.id, name: product.name, price: product.price, quantity: qty });
      total += product.price * qty;
    }

    const daysAgo = Math.floor(Math.random() * 30);
    const orderDate = new Date(Date.now() - daysAgo * 86400000).toISOString();

    db.orders.create({
      orderNumber: `ORD-${String(1000 + i).padStart(5, '0')}`,
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      items,
      total: Math.round(total * 100) / 100,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      paymentMethod: ['credit_card', 'paypal', 'bank_transfer'][Math.floor(Math.random() * 3)],
      shippingAddress: customer.address,
      orderDate
    });
  }
}

// ============ AUTH HELPERS ============
const JWT_SECRET = 'ecom-secret-key-2024';

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

function createToken(user) {
  const payload = { id: user.id, email: user.email, role: user.role };
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 86400000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  try {
    const [header, body, signature] = token.split('.');
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expected) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

// ============ HTTP SERVER ============
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

function sendJSON(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

function sendError(res, message, status = 400) {
  sendJSON(res, { error: message }, status);
}

function authenticate(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // ============ API ROUTES ============
  if (pathname.startsWith('/api/')) {
    const body = await parseBody(req);

    // --- AUTH ---
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const { email, password } = body;
      const user = db.users.findAll().find(u => u.email === email);
      if (!user) return sendError(res, 'Invalid credentials', 401);
      const hash = hashPassword(password, user.salt);
      if (hash !== user.password) return sendError(res, 'Invalid credentials', 401);
      const token = createToken(user);
      return sendJSON(res, { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const payload = authenticate(req);
      if (!payload) return sendError(res, 'Unauthorized', 401);
      const user = db.users.findById(payload.id);
      if (!user) return sendError(res, 'User not found', 404);
      return sendJSON(res, { id: user.id, name: user.name, email: user.email, role: user.role });
    }

    // --- DASHBOARD ---
    if (pathname === '/api/dashboard' && req.method === 'GET') {
      const orders = db.orders.findAll();
      const products = db.products.findAll();
      const customers = db.customers.findAll();

      const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
      const totalOrders = orders.length;
      const totalProducts = products.length;
      const totalCustomers = customers.length;
      const lowStock = products.filter(p => p.stock < 20).length;

      // Revenue by day (last 7 days)
      const revenueByDay = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date(Date.now() - i * 86400000);
        const dayStr = date.toISOString().split('T')[0];
        const dayRevenue = orders
          .filter(o => o.orderDate && o.orderDate.startsWith(dayStr) && o.status !== 'cancelled')
          .reduce((sum, o) => sum + o.total, 0);
        revenueByDay.push({ date: dayStr, revenue: Math.round(dayRevenue * 100) / 100 });
      }

      // Orders by status
      const ordersByStatus = {};
      orders.forEach(o => {
        ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
      });

      // Top products
      const productSales = {};
      orders.forEach(o => {
        o.items.forEach(item => {
          if (!productSales[item.name]) productSales[item.name] = { name: item.name, sales: 0, revenue: 0 };
          productSales[item.name].sales += item.quantity;
          productSales[item.name].revenue += item.price * item.quantity;
        });
      });
      const topProducts = Object.values(productSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

      // Recent orders
      const recentOrders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

      return sendJSON(res, {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders,
        totalProducts,
        totalCustomers,
        lowStock,
        revenueByDay,
        ordersByStatus,
        topProducts,
        recentOrders
      });
    }

    // --- PRODUCTS ---
    if (pathname === '/api/products' && req.method === 'GET') {
      let products = db.products.findAll();
      if (query.category) products = products.filter(p => p.categoryId === query.category);
      if (query.status) products = products.filter(p => p.status === query.status);
      if (query.search) {
        const s = query.search.toLowerCase();
        products = products.filter(p => p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s));
      }
      return sendJSON(res, products);
    }

    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'GET') {
      const id = pathname.split('/')[3];
      const product = db.products.findById(id);
      if (!product) return sendError(res, 'Product not found', 404);
      return sendJSON(res, product);
    }

    if (pathname === '/api/products' && req.method === 'POST') {
      const product = db.products.create(body);
      return sendJSON(res, product, 201);
    }

    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const product = db.products.update(id, body);
      if (!product) return sendError(res, 'Product not found', 404);
      return sendJSON(res, product);
    }

    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'DELETE') {
      const id = pathname.split('/')[3];
      const success = db.products.delete(id);
      if (!success) return sendError(res, 'Product not found', 404);
      return sendJSON(res, { message: 'Product deleted' });
    }

    // --- CATEGORIES ---
    if (pathname === '/api/categories' && req.method === 'GET') {
      return sendJSON(res, db.categories.findAll());
    }

    if (pathname === '/api/categories' && req.method === 'POST') {
      const category = db.categories.create(body);
      return sendJSON(res, category, 201);
    }

    if (pathname.match(/^\/api\/categories\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const category = db.categories.update(id, body);
      if (!category) return sendError(res, 'Category not found', 404);
      return sendJSON(res, category);
    }

    if (pathname.match(/^\/api\/categories\/[^/]+$/) && req.method === 'DELETE') {
      const id = pathname.split('/')[3];
      const success = db.categories.delete(id);
      if (!success) return sendError(res, 'Category not found', 404);
      return sendJSON(res, { message: 'Category deleted' });
    }

    // --- ORDERS ---
    if (pathname === '/api/orders' && req.method === 'GET') {
      let orders = db.orders.findAll();
      if (query.status) orders = orders.filter(o => o.status === query.status);
      if (query.search) {
        const s = query.search.toLowerCase();
        orders = orders.filter(o => o.orderNumber.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s));
      }
      return sendJSON(res, orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    }

    if (pathname.match(/^\/api\/orders\/[^/]+$/) && req.method === 'GET') {
      const id = pathname.split('/')[3];
      const order = db.orders.findById(id);
      if (!order) return sendError(res, 'Order not found', 404);
      return sendJSON(res, order);
    }

    if (pathname === '/api/orders' && req.method === 'POST') {
      body.orderNumber = `ORD-${String(db.orders.count() + 1001).padStart(5, '0')}`;
      const order = db.orders.create(body);
      return sendJSON(res, order, 201);
    }

    if (pathname.match(/^\/api\/orders\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const order = db.orders.update(id, body);
      if (!order) return sendError(res, 'Order not found', 404);
      return sendJSON(res, order);
    }

    if (pathname.match(/^\/api\/orders\/[^/]+\/status$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const order = db.orders.update(id, { status: body.status });
      if (!order) return sendError(res, 'Order not found', 404);
      return sendJSON(res, order);
    }

    // --- CUSTOMERS ---
    if (pathname === '/api/customers' && req.method === 'GET') {
      let customers = db.customers.findAll();
      if (query.search) {
        const s = query.search.toLowerCase();
        customers = customers.filter(c => c.name.toLowerCase().includes(s) || c.email.toLowerCase().includes(s));
      }
      return sendJSON(res, customers);
    }

    if (pathname.match(/^\/api\/customers\/[^/]+$/) && req.method === 'GET') {
      const id = pathname.split('/')[3];
      const customer = db.customers.findById(id);
      if (!customer) return sendError(res, 'Customer not found', 404);
      return sendJSON(res, customer);
    }

    if (pathname === '/api/customers' && req.method === 'POST') {
      const customer = db.customers.create(body);
      return sendJSON(res, customer, 201);
    }

    if (pathname.match(/^\/api\/customers\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const customer = db.customers.update(id, body);
      if (!customer) return sendError(res, 'Customer not found', 404);
      return sendJSON(res, customer);
    }

    if (pathname.match(/^\/api\/customers\/[^/]+$/) && req.method === 'DELETE') {
      const id = pathname.split('/')[3];
      const success = db.customers.delete(id);
      if (!success) return sendError(res, 'Customer not found', 404);
      return sendJSON(res, { message: 'Customer deleted' });
    }

    // --- INVENTORY ---
    if (pathname === '/api/inventory' && req.method === 'GET') {
      const products = db.products.findAll();
      const inventory = products.map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        stock: p.stock,
        price: p.price,
        cost: p.cost,
        value: p.stock * p.cost,
        status: p.stock === 0 ? 'out_of_stock' : p.stock < 20 ? 'low_stock' : 'in_stock'
      }));
      return sendJSON(res, inventory);
    }

    if (pathname.match(/^\/api\/inventory\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const product = db.products.update(id, { stock: body.stock });
      if (!product) return sendError(res, 'Product not found', 404);
      return sendJSON(res, product);
    }

    return sendError(res, 'Not found', 404);
  }

  // ============ STATIC FILES ============
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(PUBLIC_DIR, filePath);

  // SPA fallback
  if (!fs.existsSync(filePath)) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  try {
    const content = fs.readFileSync(filePath);
    const ext = path.extname(filePath);
    const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mimeType });
    res.end(content);
  } catch (e) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🚀 E-Commerce Management System running on http://localhost:${PORT}`);
  console.log(`📧 Login: admin@ecom.com / admin123`);
});
