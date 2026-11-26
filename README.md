# Kinbo E-Commerce Backend API

A modular, production-ready RESTful E-Commerce Backend built with **Node.js**, **Express.js**, **Prisma ORM**, and **PostgreSQL (Supabase)** using a clean **Service + Controller** architecture.

---

## Live Deployment

- **Base URL:** `https://kinbo-backend.onrender.com`
- **API Base URL:** `https://kinbo-backend.onrender.com/api/v1`
- **Health Check:** `https://kinbo-backend.onrender.com/health`

---

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js v5
- **ORM & Database:** Prisma ORM v6 + PostgreSQL (Supabase)
- **Authentication:** JWT (`jsonwebtoken`) + Password Hashing (`bcryptjs`)
- **File Uploads:** Multer (Avatars & Multiple Product Images)
- **Hosting:** Render

---

## Project Architecture

```text
kinbo-backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── src/
│   ├── config/
│   │   ├── prisma.js
│   │   └── seedAdmin.js
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
├── .env
├── .gitignore
├── package.json
└── README.md
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (`.env`):**
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL="your_supabase_transaction_pooler_url"
   DIRECT_URL="your_supabase_session_pooler_url"
   JWT_SECRET="your_jwt_secret_key"
   JWT_EXPIRES_IN="7d"
   ```

3. **Generate Prisma Client & Run Migrations:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Seed Database (Optional - populates all tables):**
   ```bash
   npm run prisma:seed
   ```

5. **Run Development Server:**
   ```bash
   npm run dev
   ```

---

## Default Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `Kinboadmin@gmail.com` | `Kinboadmin@gmail.com` |
| **Customer 1 (Seed)** | `rakib.user@gmail.com` | `user123456` |
| **Customer 2 (Seed)** | `tania.user@gmail.com` | `user123456` |

---

## API Endpoints Overview

> **Authorization Header Format for Protected Routes:**  
> `Authorization: Bearer <your_jwt_token>`

### 1. Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server health status |
| `GET` | `/` | Public | Root welcome message |

### 2. Authentication & Profile
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer |
| `POST` | `/api/v1/auth/login` | Public | Login (Customer or Admin) |
| `GET` | `/api/v1/auth/me` | Protected | Get logged-in user info |
| `GET` | `/api/v1/users/profile` | Protected | Get full user profile |
| `PUT` | `/api/v1/users/profile` | Customer | Update profile & upload avatar (`form-data`) |
| `PUT` | `/api/v1/users/change-password` | Protected | Change password |

### 3. Categories & Subcategories
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Public | List all categories with subcategories |
| `GET` | `/api/v1/categories/:id` | Public | Get single category by ID or slug |
| `POST` | `/api/v1/categories` | Admin | Create category |
| `PUT` | `/api/v1/categories/:id` | Admin | Update category |
| `DELETE` | `/api/v1/categories/:id` | Admin | Delete category |
| `POST` | `/api/v1/categories/subcategories` | Admin | Create subcategory |
| `PUT` | `/api/v1/categories/subcategories/:id` | Admin | Update subcategory |
| `DELETE` | `/api/v1/categories/subcategories/:id` | Admin | Delete subcategory |

### 4. Products & Inventory
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Public | List products (search, filter, sort, paginate) |
| `GET` | `/api/v1/products/:idOrSlug` | Public | Product details with images & published reviews |
| `GET` | `/api/v1/admin/products` | Admin | Admin product list with stock status |
| `POST` | `/api/v1/admin/products` | Admin | Create product (auto-calculates `finalPrice` from `discountPercent`) |
| `PUT` | `/api/v1/admin/products/:id` | Admin | Update product & recalculate `finalPrice` |
| `PATCH` | `/api/v1/admin/products/:id/out-of-stock` | Admin | Toggle manual out-of-stock status |
| `DELETE` | `/api/v1/admin/products/:id` | Admin | Delete product & clean up images |

### 5. Customer Addresses, Cart, Wishlist & Stock Alerts
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/addresses` | Customer | List saved delivery addresses |
| `POST` | `/api/v1/addresses` | Customer | Add delivery address |
| `PUT` | `/api/v1/addresses/:id` | Customer | Update address |
| `PATCH` | `/api/v1/addresses/:id/default` | Customer | Set default address |
| `DELETE` | `/api/v1/addresses/:id` | Customer | Delete address |
| `GET` | `/api/v1/cart` | Customer | View active cart |
| `POST` | `/api/v1/cart/items` | Customer | Add item to cart |
| `PUT` | `/api/v1/cart/items/:itemId` | Customer | Update cart item quantity |
| `DELETE` | `/api/v1/cart/items/:itemId` | Customer | Remove item from cart |
| `DELETE` | `/api/v1/cart` | Customer | Clear entire cart |
| `GET` | `/api/v1/wishlist` | Customer | View wishlist |
| `POST` | `/api/v1/wishlist/:productId` | Customer | Add product to wishlist |
| `DELETE` | `/api/v1/wishlist/:productId` | Customer | Remove from wishlist |
| `GET` | `/api/v1/notified-products` | Customer | View stock alert subscriptions |
| `POST` | `/api/v1/notified-products/:productId` | Customer | Subscribe to out-of-stock alert |
| `DELETE` | `/api/v1/notified-products/:productId` | Customer | Unsubscribe from stock alert |

### 6. Checkout & Delivery Charge Engine
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/checkout/delivery-rates` | Public | Fixed rates (Inside Dhaka ৳70, Outside Dhaka ৳120) |
| `POST` | `/api/v1/checkout/calculate-summary` | Customer | Server-side subtotal, first-order free delivery & final total |

### 7. Orders & Returns (100% COD, 9 Stages)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/orders` | Customer | Place COD order |
| `GET` | `/api/v1/orders/my-orders` | Customer | List customer order history |
| `GET` | `/api/v1/orders/:id` | Customer | Order details & status timeline |
| `POST` | `/api/v1/orders/:id/cancel` | Customer | Cancel order (restores stock & preserves 1st-order free delivery if at/before Packing) |
| `POST` | `/api/v1/orders/:id/return` | Customer | Request return within 3 days after delivery |
| `GET` | `/api/v1/admin/orders` | Admin | List & search all orders |
| `GET` | `/api/v1/admin/orders/:id` | Admin | Full order details |
| `PATCH` | `/api/v1/admin/orders/:id/status` | Admin | Update status (`PENDING` -> `CONFIRMED` [deducts stock] -> `DELIVERED` [auto-PAID]) |
| `PATCH` | `/api/v1/admin/orders/:id/payment-status` | Admin | Manually toggle `PAID` / `UNPAID` |
| `GET` | `/api/v1/admin/returns` | Admin | List return requests |
| `PATCH` | `/api/v1/admin/returns/:id` | Admin | Approve or reject return request |

### 8. Reviews & Moderation
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reviews` | Customer | Submit review for a delivered order product |
| `GET` | `/api/v1/products/:productId/reviews` | Public | View published reviews & average rating |
| `GET` | `/api/v1/admin/reviews` | Admin | List all reviews (Pending & Published) |
| `PATCH` | `/api/v1/admin/reviews/:id/publish` | Admin | Publish a pending review |
| `DELETE` | `/api/v1/admin/reviews/:id` | Admin | Delete review |

### 9. Customer Management (Admin)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/customers` | Admin | Customer list with total orders, lifetime spend, city & search |
| `GET` | `/api/v1/admin/customers/:id` | Admin | Full customer dossier (orders, free delivery usage, addresses, tickets) |

### 10. Support Tickets & Complaints
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/support` | Public | Submit support request or complaint (Guest & Customer) |
| `GET` | `/api/v1/admin/support` | Admin | List tickets with filters (`ALL`, `OPEN`, `IN_PROGRESS`, `RESOLVED`, `COMPLAINTS`) |
| `GET` | `/api/v1/admin/support/:id` | Admin | Ticket details |
| `PATCH` | `/api/v1/admin/support/:id/status` | Admin | Update ticket status & remarks |
| `POST` | `/api/v1/admin/support/:id/refund` | Admin | Issue partial/full refund on linked order |

### 11. Careers & Job Applications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/jobs` | Public | List all open job postings |
| `GET` | `/api/v1/jobs/:id` | Public | View open job details |
| `POST` | `/api/v1/jobs/:id/apply` | Public | Submit application with resume upload (`form-data`) or `resumeUrl` |
| `GET` | `/api/v1/admin/jobs` | Admin | List all jobs (`OPEN` & `CLOSED`) with applicant counts |
| `POST` | `/api/v1/admin/jobs` | Admin | Create job posting |
| `PUT` | `/api/v1/admin/jobs/:id` | Admin | Update job posting |
| `DELETE` | `/api/v1/admin/jobs/:id` | Admin | Delete job posting |
| `GET` | `/api/v1/admin/jobs/:id/applicants` | Admin | View applicants for a specific job |
| `GET` | `/api/v1/admin/applicants` | Admin | View all applicants (filterable by `jobId`) |
| `GET` | `/api/v1/admin/applicants/:id` | Admin | View individual applicant details |

### 12. Notifications & Settings
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | Protected | View notifications & unread count |
| `PATCH` | `/api/v1/notifications/read-all` | Protected | Mark all notifications as read |
| `PATCH` | `/api/v1/notifications/:id/read` | Protected | Mark a notification as read |
| `DELETE` | `/api/v1/notifications/:id` | Protected | Delete a notification |
| `GET` | `/api/v1/admin/settings/notifications` | Admin | Get Admin notification preferences |
| `PUT` | `/api/v1/admin/settings/notifications` | Admin | Toggle Admin notification preferences |

### 13. Admin Analytics & Business Reports
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/analytics/overview` | Admin | KPI cards (Sales, Revenue, New Customers, Returns) & recent orders/returns |
| `GET` | `/api/v1/admin/analytics/charts?filter=7d` | Admin | Time-series charts (`7d`, `1m`, `3m`, `6m`, `12m`) |
| `GET` | `/api/v1/admin/analytics/reports` | Admin | Revenue, AOV, 9-stage status counts, Top Products, Top Cities & Support summary |

---

## Render Deployment Configuration

- **Build Command:** `npm install && npx prisma generate`
- **Start Command:** `npm start`
- **Environment Variables:** `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`
