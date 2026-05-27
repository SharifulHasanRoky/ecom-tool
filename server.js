const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// ===== DATABASE =====
let database = null;
function getDB() {
  if (!database) {
    if (fs.existsSync(DATA_FILE)) {
      database = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } else {
      database = { users: [], products: [], categories: [], orders: [], customers: [] };
      seedDB();
    }
  }
  return database;
}
function saveDB() { fs.writeFileSync(DATA_FILE, JSON.stringify(database, null, 2)); }

function seedDB() {
  const db = getDB();
  // Admin
  db.users.push({ id: uid(), name: 'Admin', email: 'admin@ecom.com', password: 'admin123', role: 'admin', createdAt: now() });
  // Categories
  const catNames = ['Electronics','Clothing','Books','Home & Garden','Sports','Toys'];
  catNames.forEach(name => db.categories.push({ id: uid(), name, description: name + ' products', status: 'active', createdAt: now() }));
  // Products
  const cats = db.categories;
  const products = [
    { name:'Wireless Headphones', price:79.99, cost:45, stock:150, sku:'WH-001', categoryId:cats[0].id, status:'active', description:'Premium noise-cancelling headphones', image:'' },
    { name:'Smart Watch Pro', price:199.99, cost:120, stock:85, sku:'SW-001', categoryId:cats[0].id, status:'active', description:'Health tracking smartwatch', image:'' },
    { name:'Cotton T-Shirt', price:24.99, cost:8, stock:500, sku:'CT-001', categoryId:cats[1].id, status:'active', description:'Comfortable cotton t-shirt', image:'' },
    { name:'Running Shoes', price:89.99, cost:45, stock:200, sku:'RS-001', categoryId:cats[4].id, status:'active', description:'Lightweight running shoes', image:'' },
    { name:'JavaScript Mastery', price:39.99, cost:15, stock:300, sku:'BK-001', categoryId:cats[2].id, status:'active', description:'Complete JS guide', image:'' },
    { name:'Garden Tool Set', price:54.99, cost:25, stock:75, sku:'GT-001', categoryId:cats[3].id, status:'active', description:'5-piece garden tools', image:'' },
    { name:'Bluetooth Speaker', price:49.99, cost:22, stock:250, sku:'BS-001', categoryId:cats[0].id, status:'active', description:'Portable bass speaker', image:'' },
    { name:'Yoga Mat Premium', price:29.99, cost:10, stock:180, sku:'YM-001', categoryId:cats[4].id, status:'active', description:'Non-slip yoga mat', image:'' },
  ];
  products.forEach(p => db.products.push({ id: uid(), ...p, createdAt: now() }));
  // Customers
  const customers = [
    { name:'John Smith', email:'john@example.com', phone:'555-0101', address:'123 Main St, NYC', totalOrders:5, totalSpent:450.95, status:'active' },
    { name:'Sarah Johnson', email:'sarah@example.com', phone:'555-0102', address:'456 Oak Ave, LA', totalOrders:3, totalSpent:289.97, status:'active' },
    { name:'Mike Wilson', email:'mike@example.com', phone:'555-0103', address:'789 Pine Rd, Chicago', totalOrders:8, totalSpent:1200.50, status:'vip' },
    { name:'Emily Davis', email:'emily@example.com', phone:'555-0104', address:'321 Elm St, Houston', totalOrders:2, totalSpent:159.98, status:'active' },
    { name:'David Brown', email:'david@example.com', phone:'555-0105', address:'654 Maple Dr, Phoenix', totalOrders:12, totalSpent:2100.00, status:'vip' },
  ];
  customers.forEach(c => db.customers.push({ id: uid(), ...c, createdAt: now() }));
  // Orders
  const statuses = ['pending','processing','shipped','delivered','cancelled'];
  const payments = ['credit_card','paypal','bank_transfer'];
  for (let i = 0; i < 20; i++) {
    const cust = db.customers[Math.floor(Math.random() * db.customers.length)];
    const items = [];
    let total = 0;
    for (let j = 0; j < Math.floor(Math.random()*3)+1; j++) {
      const prod = db.products[Math.floor(Math.random() * db.products.length)];
      const qty = Math.floor(Math.random()*3)+1;
      items.push({ productId: prod.id, name: prod.name, price: prod.price, quantity: qty });
      total += prod.price * qty;
    }
    db.orders.push({
      id: uid(), orderNumber: `ORD-${String(1000+i).padStart(5,'0')}`,
      customerId: cust.id, customerName: cust.name, customerEmail: cust.email,
      items, total: Math.round(total*100)/100,
      status: statuses[Math.floor(Math.random()*5)],
      paymentMethod: payments[Math.floor(Math.random()*3)],
      shippingAddress: cust.address,
      notes: '', orderDate: new Date(Date.now() - Math.floor(Math.random()*30)*86400000).toISOString(),
      createdAt: now()
    });
  }
  saveDB();
}

function uid() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }

// ===== AUTH =====
const JWT_SECRET = 'ecom-secret-2024';
function createToken(user) {
  const h = Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const p = Buffer.from(JSON.stringify({id:user.id,email:user.email,role:user.role,exp:Date.now()+86400000})).toString('base64url');
  const s = crypto.createHmac('sha256',JWT_SECRET).update(`${h}.${p}`).digest('base64url');
  return `${h}.${p}.${s}`;
}
function verifyToken(token) {
  try {
    const [h,p,s] = token.split('.');
    const exp = crypto.createHmac('sha256',JWT_SECRET).update(`${h}.${p}`).digest('base64url');
    if (s !== exp) return null;
    const payload = JSON.parse(Buffer.from(p,'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch(e) { return null; }
}
function authenticate(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

// ===== HELPERS =====
const MIME = {'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
function parseBody(req) { return new Promise(r => { let b=''; req.on('data',c=>b+=c); req.on('end',()=>{ try{r(JSON.parse(b||'{}'))}catch(e){r({})} }); }); }
function json(res, data, status=200) { res.writeHead(status,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}); res.end(JSON.stringify(data)); }
function err(res, msg, status=400) { json(res, {error:msg}, status); }

// ===== SERVER =====
const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query = parsed.query;
  const db = getDB();

  // ===== API ROUTES =====
  if (pathname.startsWith('/api/')) {
    const body = await parseBody(req);

    // Auth
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const user = db.users.find(u => u.email === body.email && u.password === body.password);
      if (!user) return err(res, 'Invalid email or password', 401);
      return json(res, { token: createToken(user), user: { id:user.id, name:user.name, email:user.email, role:user.role } });
    }
    if (pathname === '/api/auth/me') {
      const u = authenticate(req);
      if (!u) return err(res,'Unauthorized',401);
      const user = db.users.find(x=>x.id===u.id);
      return json(res, { id:user.id, name:user.name, email:user.email, role:user.role });
    }

    // Dashboard
    if (pathname === '/api/dashboard') {
      const orders = db.orders;
      const totalRevenue = orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+o.total,0);
      const statusCounts = {}; orders.forEach(o=>{statusCounts[o.status]=(statusCounts[o.status]||0)+1;});
      const prodSales = {}; orders.forEach(o=>o.items.forEach(i=>{if(!prodSales[i.name])prodSales[i.name]={name:i.name,sales:0,revenue:0};prodSales[i.name].sales+=i.quantity;prodSales[i.name].revenue+=i.price*i.quantity;}));
      const revByDay = [];
      for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*86400000).toISOString().split('T')[0];const r=orders.filter(o=>o.orderDate&&o.orderDate.startsWith(d)&&o.status!=='cancelled').reduce((s,o)=>s+o.total,0);revByDay.push({date:d,revenue:Math.round(r*100)/100});}
      return json(res, {
        totalRevenue: Math.round(totalRevenue*100)/100, totalOrders: orders.length,
        totalProducts: db.products.length, totalCustomers: db.customers.length,
        lowStock: db.products.filter(p=>p.stock<20).length,
        ordersByStatus: statusCounts,
        topProducts: Object.values(prodSales).sort((a,b)=>b.revenue-a.revenue).slice(0,5),
        revenueByDay: revByDay,
        recentOrders: orders.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5)
      });
    }

    // Products CRUD
    if (pathname === '/api/products' && req.method === 'GET') {
      let prods = [...db.products];
      if (query.search) { const s=query.search.toLowerCase(); prods=prods.filter(p=>p.name.toLowerCase().includes(s)||p.sku.toLowerCase().includes(s)); }
      if (query.category) prods=prods.filter(p=>p.categoryId===query.category);
      if (query.status) prods=prods.filter(p=>p.status===query.status);
      return json(res, prods);
    }
    if (pathname === '/api/products' && req.method === 'POST') {
      const prod = { id:uid(), ...body, createdAt:now() };
      db.products.push(prod); saveDB();
      return json(res, prod, 201);
    }
    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'PUT') {
      const id = pathname.split('/')[3];
      const idx = db.products.findIndex(p=>p.id===id);
      if (idx===-1) return err(res,'Not found',404);
      db.products[idx] = { ...db.products[idx], ...body, updatedAt:now() };
      saveDB(); return json(res, db.products[idx]);
    }
    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'DELETE') {
      const id = pathname.split('/')[3];
      db.products = db.products.filter(p=>p.id!==id); saveDB();
      return json(res, {message:'Deleted'});
    }
    if (pathname.match(/^\/api\/products\/[^/]+$/) && req.method === 'GET') {
      const id = pathname.split('/')[3];
      const p = db.products.find(x=>x.id===id);
      if(!p) return err(res,'Not found',404);
      return json(res, p);
    }

    // Categories
    if (pathname === '/api/categories' && req.method === 'GET') return json(res, db.categories);
    if (pathname === '/api/categories' && req.method === 'POST') { const c={id:uid(),...body,createdAt:now()}; db.categories.push(c); saveDB(); return json(res,c,201); }
    if (pathname.match(/^\/api\/categories\/[^/]+$/) && req.method === 'PUT') { const id=pathname.split('/')[3]; const i=db.categories.findIndex(c=>c.id===id); if(i===-1)return err(res,'Not found',404); db.categories[i]={...db.categories[i],...body}; saveDB(); return json(res,db.categories[i]); }
    if (pathname.match(/^\/api\/categories\/[^/]+$/) && req.method === 'DELETE') { const id=pathname.split('/')[3]; db.categories=db.categories.filter(c=>c.id!==id); saveDB(); return json(res,{message:'Deleted'}); }

    // Orders
    if (pathname === '/api/orders' && req.method === 'GET') {
      let ords = [...db.orders].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
      if (query.status) ords=ords.filter(o=>o.status===query.status);
      if (query.search) { const s=query.search.toLowerCase(); ords=ords.filter(o=>o.orderNumber.toLowerCase().includes(s)||o.customerName.toLowerCase().includes(s)); }
      return json(res, ords);
    }
    if (pathname === '/api/orders' && req.method === 'POST') {
      body.id = uid(); body.orderNumber = `ORD-${String(db.orders.length+1001).padStart(5,'0')}`; body.createdAt = now(); body.orderDate = body.orderDate || now();
      db.orders.push(body); saveDB(); return json(res, body, 201);
    }
    if (pathname.match(/^\/api\/orders\/[^/]+$/) && req.method === 'GET') { const id=pathname.split('/')[3]; const o=db.orders.find(x=>x.id===id); if(!o)return err(res,'Not found',404); return json(res,o); }
    if (pathname.match(/^\/api\/orders\/[^/]+$/) && req.method === 'PUT') { const id=pathname.split('/')[3]; const i=db.orders.findIndex(o=>o.id===id); if(i===-1)return err(res,'Not found',404); db.orders[i]={...db.orders[i],...body}; saveDB(); return json(res,db.orders[i]); }

    // Customers
    if (pathname === '/api/customers' && req.method === 'GET') {
      let custs = [...db.customers];
      if (query.search) { const s=query.search.toLowerCase(); custs=custs.filter(c=>c.name.toLowerCase().includes(s)||c.email.toLowerCase().includes(s)); }
      return json(res, custs);
    }
    if (pathname === '/api/customers' && req.method === 'POST') { const c={id:uid(),...body,totalOrders:0,totalSpent:0,createdAt:now()}; db.customers.push(c); saveDB(); return json(res,c,201); }
    if (pathname.match(/^\/api\/customers\/[^/]+$/) && req.method === 'PUT') { const id=pathname.split('/')[3]; const i=db.customers.findIndex(c=>c.id===id); if(i===-1)return err(res,'Not found',404); db.customers[i]={...db.customers[i],...body}; saveDB(); return json(res,db.customers[i]); }
    if (pathname.match(/^\/api\/customers\/[^/]+$/) && req.method === 'DELETE') { const id=pathname.split('/')[3]; db.customers=db.customers.filter(c=>c.id!==id); saveDB(); return json(res,{message:'Deleted'}); }

    // Inventory
    if (pathname === '/api/inventory') {
      return json(res, db.products.map(p=>({id:p.id,name:p.name,sku:p.sku,stock:p.stock,price:p.price,cost:p.cost||0,value:(p.stock||0)*(p.cost||0),status:p.stock===0?'out_of_stock':p.stock<20?'low_stock':'in_stock'})));
    }

    return err(res, 'Not found', 404);
  }

  // ===== STATIC FILES =====
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(PUBLIC_DIR, filePath);
  if (!fs.existsSync(filePath)) filePath = path.join(PUBLIC_DIR, 'index.html');
  try {
    const content = fs.readFileSync(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, {'Content-Type': MIME[ext]||'application/octet-stream'});
    res.end(content);
  } catch(e) { res.writeHead(404); res.end('Not Found'); }
});

server.listen(PORT, () => {
  console.log(`EcomPro running at http://localhost:${PORT}`);
  console.log(`Login: admin@ecom.com / admin123`);
});
