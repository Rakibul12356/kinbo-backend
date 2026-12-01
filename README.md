# Kinbo E-Commerce Backend API

A modular RESTful E-Commerce Backend built with **Node.js**, **Express.js**, **Prisma ORM**, and **PostgreSQL (Supabase)** using a clean **Service + Controller** architecture.

---

## Live Deployment

| | URL |
| :--- | :--- |
| **Backend (Vercel)** | `https://kinbo-backend-zeta.vercel.app` |
| **API Base** | `https://kinbo-backend-zeta.vercel.app/api/v1` |
| **Health Check** | `https://kinbo-backend-zeta.vercel.app/health` |
| **Frontend** | `https://kinbofrontend.vercel.app` |

> Previous Render URL (`https://kinbo-backend.onrender.com`) may still exist; **current production backend is Vercel**.

---

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js v5
- **ORM & Database:** Prisma ORM v6 + PostgreSQL (Supabase)
- **Authentication:** JWT (`jsonwebtoken`) + Password Hashing (`bcryptjs`)
- **Payments:** COD + Stripe Checkout Session (SSLCommerz planned)
- **Media:** Cloudinary (product images, avatars, resumes)
- **Hosting:** Vercel (backend) + Vercel (frontend)

---

## What Is Implemented

- Auth, profile, admin/customer roles
- Categories, products, inventory, reviews
- Cart, wishlist, stock alerts, addresses
- Checkout summary + first-order free delivery
- Orders (9-stage lifecycle) + returns
- **COD** and **Stripe** online payment (order created first; Stripe must be paid before admin can confirm)
- Cloudinary uploads (no Render local-disk dependency for new uploads)
- Support tickets, careers, notifications (in-app), admin analytics
- CORS enabled for `https://kinbofrontend.vercel.app` and local frontend ports

---

## Project Architecture

```text
kinbo-backend/
├── docs/                          # All project documentation
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── src/
│   ├── config/                    # prisma, stripe, cloudinary, seedAdmin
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

## Documentation

| Doc | Description |
| :--- | :--- |
| [docs/FRONTEND_API_DOCUMENTATION.md](docs/FRONTEND_API_DOCUMENTATION.md) | Full API reference for frontend |
| [docs/STRIPE_PAYMENT_DOCUMENTATION.md](docs/STRIPE_PAYMENT_DOCUMENTATION.md) | COD + Stripe Checkout flow |
| [docs/UPLOAD_DOCUMENTATION.md](docs/UPLOAD_DOCUMENTATION.md) | Cloudinary / image upload guide |
| [docs/RETURN_DOCUMENTATION.md](docs/RETURN_DOCUMENTATION.md) | Customer return + admin returns APIs |
| [docs/Kinbo_Backend_Step_by_Step_Roadmap.md](docs/Kinbo_Backend_Step_by_Step_Roadmap.md) | Original build roadmap |
| [docs/Project_Progress_Tracker.md](docs/Project_Progress_Tracker.md) | Progress tracker |
| [docs/Ecommerce_Project_Requirements_Corrected.md](docs/Ecommerce_Project_Requirements_Corrected.md) | Business requirements |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure `.env`:**
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL="your_supabase_transaction_pooler_url"
   DIRECT_URL="your_supabase_session_pooler_url"
   JWT_SECRET="your_jwt_secret_key"
   JWT_EXPIRES_IN="7d"

   # Stripe (test)
   STRIPE_PUBLISHABLE_KEY="pk_test_..."
   STRIPE_SECRET_KEY="sk_test_..."
   STRIPE_WEBHOOK_SECRET=""
   CLIENT_URL="https://kinbofrontend.vercel.app"
   STRIPE_SUCCESS_URL="https://kinbofrontend.vercel.app/payment/success?orderId={ORDER_ID}&session_id={CHECKOUT_SESSION_ID}"
   STRIPE_CANCEL_URL="https://kinbofrontend.vercel.app/payment/cancel?orderId={ORDER_ID}"

   # Cloudinary
   CLOUDINARY_CLOUD_NAME="your_cloud_name"
   CLOUDINARY_API_KEY="your_api_key"
   CLOUDINARY_API_SECRET="your_api_secret"
   ```

3. **Generate Prisma Client & migrate:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Seed (optional):**
   ```bash
   npm run prisma:seed
   ```

5. **Run:**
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

## Payments (Applied)

| Method | Behavior |
| :--- | :--- |
| `COD` | Order `UNPAID` → admin fulfills → `DELIVERED` can mark `PAID` |
| `STRIPE` | Order created first as `UNPAID` → Stripe Checkout → pay → `PAID` → then admin can confirm. Unpaid Stripe orders cannot be advanced (only cancelled). |

Useful endpoints:

- `POST /api/v1/orders` with `paymentMethod: "COD" | "STRIPE"`
- `POST /api/v1/orders/:id/pay/stripe` — retry checkout
- `POST /api/v1/orders/:id/stripe/confirm` — confirm after success redirect (`{ sessionId }`)
- Webhook route exists (`/api/v1/payments/stripe/webhook`) but confirm API can be used without webhook in dev

Details: [docs/STRIPE_PAYMENT_DOCUMENTATION.md](docs/STRIPE_PAYMENT_DOCUMENTATION.md)

---

## Uploads (Applied)

New uploads go to **Cloudinary** and DB stores full HTTPS URLs (`https://res.cloudinary.com/...`).

Old local paths (`/uploads/...`) may break after host redeploy — re-upload those products/avatars.

Details: [docs/UPLOAD_DOCUMENTATION.md](docs/UPLOAD_DOCUMENTATION.md)

---

## API Endpoints Overview

> **Authorization:** `Authorization: Bearer <jwt_token>`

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
| `GET` | `/api/v1/categories` | Public | List categories with subcategories |
| `GET` | `/api/v1/categories/:id` | Public | Get category by ID or slug |
| `POST` | `/api/v1/categories` | Admin | Create category |
| `PUT` | `/api/v1/categories/:id` | Admin | Update category |
| `DELETE` | `/api/v1/categories/:id` | Admin | Delete category |
| `POST` | `/api/v1/categories/subcategories` | Admin | Create subcategory |
| `PUT` | `/api/v1/categories/subcategories/:id` | Admin | Update subcategory |
| `DELETE` | `/api/v1/categories/subcategories/:id` | Admin | Delete subcategory |

### 4. Products & Inventory
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Public | List products |
| `GET` | `/api/v1/products/:idOrSlug` | Public | Product details |
| `GET` | `/api/v1/admin/products` | Admin | Admin product list |
| `POST` | `/api/v1/admin/products` | Admin | Create product (+ Cloudinary images) |
| `PUT` | `/api/v1/admin/products/:id` | Admin | Update product |
| `PATCH` | `/api/v1/admin/products/:id/out-of-stock` | Admin | Toggle out-of-stock |
| `DELETE` | `/api/v1/admin/products/:id` | Admin | Delete / soft-delete product |

### 5. Addresses, Cart, Wishlist & Stock Alerts
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST/PUT/PATCH/DELETE` | `/api/v1/addresses...` | Customer | Address CRUD |
| `GET/POST/PUT/DELETE` | `/api/v1/cart...` | Customer | Cart management |
| `GET/POST/DELETE` | `/api/v1/wishlist...` | Customer | Wishlist |
| `GET/POST/DELETE` | `/api/v1/notified-products...` | Customer | Stock alerts |

### 6. Checkout
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/checkout/delivery-rates` | Public | Inside Dhaka ৳70 / Outside ৳120 |
| `POST` | `/api/v1/checkout/calculate-summary` | Customer | Server-side totals (flat + nested `pricing`) |

### 7. Orders, Payments & Returns
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/orders` | Customer | Place order (`paymentMethod`: `COD` \| `STRIPE`) |
| `GET` | `/api/v1/orders/my-orders` | Customer | My orders |
| `GET` | `/api/v1/orders/:id` | Customer | Order details |
| `POST` | `/api/v1/orders/:id/cancel` | Customer | Cancel order |
| `POST` | `/api/v1/orders/:id/return` | Customer | Request return (≤ 3 days after delivery) |
| `POST` | `/api/v1/orders/:id/pay/stripe` | Customer | Retry Stripe Checkout |
| `POST` | `/api/v1/orders/:id/stripe/confirm` | Customer | Confirm Stripe payment after redirect |
| `POST` | `/api/v1/payments/stripe/webhook` | Stripe | Optional webhook |
| `GET` | `/api/v1/admin/orders` | Admin | All orders (`paymentMethod` / `paymentStatus` filters) |
| `PATCH` | `/api/v1/admin/orders/:id/status` | Admin | Advance status (blocked if Stripe unpaid) |
| `PATCH` | `/api/v1/admin/orders/:id/payment-status` | Admin | Manual PAID/UNPAID |
| `GET` | `/api/v1/admin/returns` | Admin | List return requests |
| `PATCH` | `/api/v1/admin/returns/:id` | Admin | Approve / reject return |

### 8. Reviews
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reviews` | Customer | Submit review |
| `GET` | `/api/v1/products/:productId/reviews` | Public | Published reviews |
| `GET` | `/api/v1/admin/reviews` | Admin | Moderate reviews |
| `PATCH` | `/api/v1/admin/reviews/:id/publish` | Admin | Publish review |
| `DELETE` | `/api/v1/admin/reviews/:id` | Admin | Delete review |

### 9. Customers, Support, Careers, Notifications, Analytics
See full details in [docs/FRONTEND_API_DOCUMENTATION.md](docs/FRONTEND_API_DOCUMENTATION.md).

---

## Frontend Integration Notes

1. Set API base to: `https://kinbo-backend-zeta.vercel.app/api/v1`
2. Checkout: send `paymentMethod: "COD"` or `"STRIPE"`
3. Stripe: redirect to `payment.checkoutUrl`; on success call `POST /orders/:id/stripe/confirm`
4. Images: new uploads are full Cloudinary HTTPS URLs — use as-is
5. Summary amounts available at `data.finalOrderAmount` and `data.pricing.finalOrderAmount`

---

## Vercel Deployment Notes

- Set the same env vars from `.env` in **Vercel Project → Settings → Environment Variables**
- Vercel is serverless: no Render-style sleep, but **cold start + DB latency** can make some requests feel slow
- Always-on hosts (Render paid / Railway) are often faster for this Express + Prisma API style

---

## License

ISC
