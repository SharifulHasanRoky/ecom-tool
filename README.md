# EcomPro - E-Commerce Management System

A full-featured e-commerce management system with a modern, responsive UI. Built with zero external dependencies using Node.js built-in modules.

## Features

### Core Modules
- **Dashboard** - Real-time analytics, revenue charts, order status breakdown, top products
- **Product Management** - Full CRUD, search, filter by category, stock tracking
- **Order Management** - Create/view/update orders, status workflow, order details
- **Customer Management** - Customer database, search, status tracking (Active/VIP)
- **Category Management** - Product categories with status control
- **Inventory Tracking** - Stock levels, value calculations, low-stock alerts

### Technical Features
- Authentication system with JWT tokens
- RESTful API backend
- JSON file-based database (no external DB required)
- Single Page Application (SPA) with client-side routing
- Responsive design (desktop & mobile)
- Toast notifications
- Modal dialogs for CRUD operations
- Real-time search and filtering

## Getting Started

### Prerequisites
- Node.js 18+ (no npm packages required!)

### Run the Application
```bash
node server/index.js
```

The app will start on `http://localhost:3000`

### Login Credentials
- **Email:** admin@ecom.com
- **Password:** admin123

## Project Structure
```
ecom-tool/
├── server/
│   └── index.js          # Backend server (API + static files)
├── public/
│   ├── index.html        # HTML entry point
│   ├── css/
│   │   └── styles.css    # Complete stylesheet
│   └── js/
│       └── app.js        # Frontend SPA application
├── data/                  # Auto-generated JSON database files
├── package.json
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | User login |
| GET | /api/auth/me | Get current user |
| GET | /api/dashboard | Dashboard analytics |
| GET/POST | /api/products | List/Create products |
| GET/PUT/DELETE | /api/products/:id | Get/Update/Delete product |
| GET/POST | /api/categories | List/Create categories |
| PUT/DELETE | /api/categories/:id | Update/Delete category |
| GET/POST | /api/orders | List/Create orders |
| GET/PUT | /api/orders/:id | Get/Update order |
| PUT | /api/orders/:id/status | Update order status |
| GET/POST | /api/customers | List/Create customers |
| GET/PUT/DELETE | /api/customers/:id | Get/Update/Delete customer |
| GET | /api/inventory | Inventory overview |
| PUT | /api/inventory/:id | Update stock level |
