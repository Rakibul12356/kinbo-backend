# Kinbo E-Commerce Backend – Step-by-Step Implementation Roadmap

This document breaks down the complete requirements from `Ecommerce_Project_Requirements_Corrected.md` into an orderly, sequential, backend development plan. Each step is modular, covering the required **Database Models**, **Business Logic**, and **API Endpoints**.

---

## Roadmap Summary

| Step | Module | Key Capabilities |
| :--- | :--- | :--- |
| **Step 1** | **Database Schema & Architecture Foundation** | Prisma Schema, Supabase connection, global error handler, response standardizer |
| **Step 2** | **Authentication, Authorization & User Profile** | JWT auth, Role guards (`ADMIN`, `USER`), Profile management, Security |
| **Step 3** | **Category & Subcategory Management** | Hierarchical categories, CRUD, Slug generation |
| **Step 4** | **Product & Inventory Management** | Product CRUD, Percentage discount auto-calculation, Multiple images, Stock rules, Search & Filter |
| **Step 5** | **Customer Address, Cart, Wishlist & Stock Alert** | Multi-address with default flag, Persistent cart, Wishlist, Restock notification waitlist |
| **Step 6** | **Delivery Charge Engine & First-Order Free Delivery** | Inside/Outside Dhaka rates, First-order free delivery tracking, Cancellation benefit preservation |
| **Step 7** | **Order Lifecycle Management (9 Stages & COD)** | Order creation, Stock deduction & restoration, 9-stage order status, COD auto-payment logic |
| **Step 8** | **Review & Rating System** | Verified-purchase reviews (1 per delivered product), Admin approval moderation, Public display |
| **Step 9** | **Customer Management (Admin View)** | Customer list, Lifetime spend, Total orders, Free delivery usage history, Search & Filters |
| **Step 10** | **Support Tickets & Complaints** | One-way customer ticket submission (with optional Order ID), Admin status workflows, Refund requests |
| **Step 11** | **Careers & Job Applications** | Job posting CRUD, Public job listing, Candidate application submission & resume viewing |
| **Step 12** | **Notification System & Preferences** | Order & restock alerts, Admin event triggers, Notification settings toggle |
| **Step 13** | **Admin Dashboard Overview & Business Analytics** | Sales/Revenue KPIs, Chart date filters (7d/1m/3m/6m/12m), Top products/cities, Status counts |

---

## Step 1: Database Schema & Architecture Foundation

### 1.1 Objective
Establish the project foundation, Prisma configuration with Supabase, environment setup, and global Express middleware pipeline.

### 1.2 Tasks
- [ ] Finalize Prisma connection (`DATABASE_URL` with PgBouncer + `DIRECT_URL`).
- [ ] Create standardized API response handler (`{ success, message, data, meta }`).
- [ ] Build central error-handling middleware (`ApiError`, Prisma error interceptor, 404 handler).
- [ ] Configure security middlewares (`helmet`, `cors`, `express.json()`, `morgan`).

---

## Step 2: Authentication, Authorization & User Profile

### 2.1 Objective
Manage customer and administrator accounts, secure authentication tokens, and profile data.

### 2.2 Database Models
- **`Role` (Enum):** `ADMIN`, `USER`
- **`Gender` (Enum):** `MALE`, `FEMALE`, `OTHER`
- **`User` Model:**
  - `id`, `name` (optional), `email` (unique, required), `password` (hashed), `phone` (optional), `gender`, `avatarUrl`, `role` (default `USER`), `firstOrderFreeDeliveryUsed` (boolean, default `false`), timestamps.

### 2.3 Business Logic & Rules
1. **Password Hashing:** Passwords must be hashed using `bcryptjs` with salt rounds >= 10.
2. **Role Restrictions:**
   - Admins **cannot** purchase products as normal customers.
   - Customers **cannot** access any Admin route.
3. **Admin Pre-seeding:** Auto-create the master admin account on initial launch (`Kinboadmin@gmail.com`).
4. **JWT Security:** Tokens signed with expiration and user id + role payload.
5. **Change Password:** Require verification of the current password before updating to a new password.

### 2.4 API Endpoints
- `POST /api/v1/auth/register` – Public: Register customer (Email, Password, Phone, Name).
- `POST /api/v1/auth/login` – Public: Login for both User and Admin.
- `GET /api/v1/auth/me` – Protected (`USER`, `ADMIN`): Get logged-in user profile.
- `PUT /api/v1/users/profile` – Protected (`USER`): Update profile (Name, Phone, Gender, Avatar).
- `PUT /api/v1/users/change-password` – Protected (`USER`, `ADMIN`): Change account password.

---

## Step 3: Category & Subcategory Management

### 3.1 Objective
Organize products into hierarchical categories and subcategories.

### 3.2 Database Models
- **`Category` Model:**
  - `id`, `name` (unique), `slug` (unique), `image`, `description`, timestamps.
- **`Subcategory` Model:**
  - `id`, `name`, `slug`, `categoryId` (foreign key to `Category`), timestamps.

### 3.3 Business Logic & Rules
1. Unique category and subcategory names and URL-friendly slugs.
2. Subcategories must strictly belong to a parent `categoryId`.
3. Deleting a Category must handle cascade deletion or restriction for assigned products.

### 3.4 API Endpoints
- `GET /api/v1/categories` – Public: View all categories with their subcategories.
- `GET /api/v1/categories/:id` – Public: View single category details.
- `POST /api/v1/categories` – Admin only: Create new category.
- `PUT /api/v1/categories/:id` – Admin only: Update category.
- `DELETE /api/v1/categories/:id` – Admin only: Delete category.
- `POST /api/v1/subcategories` – Admin only: Create subcategory under a category.
- `PUT /api/v1/subcategories/:id` – Admin only: Update subcategory.
- `DELETE /api/v1/subcategories/:id` – Admin only: Delete subcategory.

---

## Step 4: Product & Inventory Management

### 4.1 Objective
Allow Admins to manage inventory and product details, while customers and guests can browse, search, and filter.

### 4.2 Database Models
- **`Product` Model:**
  - `id`, `name`, `slug` (unique), `description`, `price` (Decimal), `discountPercent` (Float, default `0`), `finalPrice` (Decimal, auto-calculated), `stock` (Int, minimum 1 on create), `isOutOfStockManual` (Boolean, default `false`), `categoryId`, `subcategoryId` (optional), `brand` (optional), `isFeatured` (Boolean), timestamps.
- **`ProductImage` Model:**
  - `id`, `url`, `isPrimary` (Boolean), `productId`.

### 4.3 Business Logic & Rules
1. **Percentage Discount Auto-Calculation:**
   - Admin provides `price` and optional `discountPercent` (0 to 100).
   - Backend automatically calculates and stores `finalPrice = price - (price * discountPercent / 100)`.
2. **Stock Rules:**
   - Newly created products must have a minimum initial stock of 1.
   - Existing products can drop to 0 stock.
   - Products can be manually toggled as "Out of Stock" by Admin.
   - Out-of-stock products cannot be ordered.
3. **Multiple Images:** Products support multiple image uploads/URLs with one primary flag.
4. **Pagination & Filtering:** Support pagination, category filter, price range (using `finalPrice`), and search by name/description/brand.

### 4.4 API Endpoints
- `GET /api/v1/products` – Public: List active products (supports search, category, min/max price, sort, pagination).
- `GET /api/v1/products/:idOrSlug` – Public: Get product details with images, category, and approved reviews.
- `GET /api/v1/admin/products` – Admin only: List all products with stock and out-of-stock indicators.
- `POST /api/v1/admin/products` – Admin only: Create product (`price`, `discountPercent`, `stock` >= 1, `categoryId`, images).
- `PUT /api/v1/admin/products/:id` – Admin only: Update product details and recalculate `finalPrice`.
- `PATCH /api/v1/admin/products/:id/out-of-stock` – Admin only: Manually toggle out-of-stock status.
- `DELETE /api/v1/admin/products/:id` – Admin only: Delete product.

---

## Step 5: Customer Address, Cart, Wishlist & Stock Alert

### 5.1 Objective
Empower registered customers to manage multiple shipping addresses, personal wishlists, persistent shopping carts, and back-in-stock alerts.

### 5.2 Database Models
- **`Address` Model:**
  - `id`, `userId`, `customerName`, `phone`, `streetAddress`, `city`, `deliveryArea` (`INSIDE_DHAKA` or `OUTSIDE_DHAKA`), `isDefault` (Boolean), timestamps.
- **`Cart` & `CartItem` Models:**
  - `Cart`: `id`, `userId` (unique).
  - `CartItem`: `id`, `cartId`, `productId`, `quantity`, timestamps.
- **`Wishlist` Model:**
  - `id`, `userId`, `productId`, timestamps.
- **`StockAlert` Model (Notified Products):**
  - `id`, `userId`, `productId`, `status` (`OUT_OF_STOCK`, `RESTOCKED`), `notifiedAt`, timestamps.

### 5.3 Business Logic & Rules
1. **Default Address:** Exactly one address can be set as default per user. Setting a new default unsets the previous one.
2. **Cart Quantity vs Stock:** Customer cannot add or update cart quantity beyond available product stock.
3. **Back in Stock Alerts:** Customers can subscribe to out-of-stock products to get notified when restocked.

### 5.4 API Endpoints
- **Addresses:**
  - `GET /api/v1/addresses` – Customer: List saved addresses.
  - `POST /api/v1/addresses` – Customer: Add delivery address.
  - `PUT /api/v1/addresses/:id` – Customer: Edit address.
  - `PATCH /api/v1/addresses/:id/default` – Customer: Set as default address.
  - `DELETE /api/v1/addresses/:id` – Customer: Delete address.
- **Cart:**
  - `GET /api/v1/cart` – Customer: View active cart with live product prices and stock availability.
  - `POST /api/v1/cart/items` – Customer: Add item to cart.
  - `PUT /api/v1/cart/items/:itemId` – Customer: Update item quantity.
  - `DELETE /api/v1/cart/items/:itemId` – Customer: Remove item from cart.
  - `DELETE /api/v1/cart` – Customer: Clear cart.
- **Wishlist:**
  - `GET /api/v1/wishlist` – Customer: View wishlist.
  - `POST /api/v1/wishlist/:productId` – Customer: Add to wishlist.
  - `DELETE /api/v1/wishlist/:productId` – Customer: Remove from wishlist.
- **Notified Products:**
  - `GET /api/v1/notified-products` – Customer: View notified products list and restock status.
  - `POST /api/v1/notified-products/:productId` – Customer: Subscribe to out-of-stock alert.
  - `DELETE /api/v1/notified-products/:productId` – Customer: Remove from alert list.

---

## Step 6: Delivery Charge Engine & First-Order Free Delivery

### 6.1 Objective
Enforce robust, tamper-proof delivery charge calculations on the backend with first-order free delivery tracking.

### 6.2 Delivery Rates
- **Inside Dhaka:** ৳70
- **Outside Dhaka:** ৳120

### 6.3 Business Logic & Rules
1. **Server-Side Validation:** Delivery charge must be computed entirely on the backend based on selected location (`INSIDE_DHAKA` vs `OUTSIDE_DHAKA`). Frontend inputs for charge amount are completely ignored.
2. **First-Order Free Delivery Benefit:**
   - Every newly registered customer receives free delivery (৳0) on their very first eligible order.
   - The regular delivery fee (৳70 or ৳120) is fully discounted.
   - Historical orders retain their recorded delivery fee regardless of future rule updates.
3. **Cancellation & Benefit Preservation:**
   - If an eligible first order is cancelled **at or before the `Packing` stage** (i.e. `Pending`, `Processing`, `Confirmed`, `Packing`), the customer **retains** the free delivery benefit for their next order.
   - If cancelled **after the `Packing` stage** (i.e. `Packed`, `Delivering`), the benefit is permanently **lost**.
   - If the first order is **returned**, the free delivery benefit is **not** granted again.

### 6.4 API / Helper Endpoints
- `POST /api/v1/checkout/calculate-summary` – Protected (`USER`): Calculate order subtotal, delivery charge, first-order discount, and final total before placing the order.

---

## Step 7: Order Lifecycle Management (9 Stages & COD)

### 7.1 Objective
Handle the end-to-end order placement, pricing snapshots, stock reservations, order status progression, and return requests.

### 7.2 Database Models
- **`OrderStatus` (Enum):**  
  `PENDING`, `PROCESSING`, `CONFIRMED`, `PACKING`, `PACKED`, `DELIVERING`, `DELIVERED`, `CANCELLED`, `RETURNED`
- **`PaymentMethod` (Enum):** `COD` (Cash On Delivery)
- **`PaymentStatus` (Enum):** `UNPAID`, `PAID`
- **`DeliveryLocation` (Enum):** `INSIDE_DHAKA`, `OUTSIDE_DHAKA`
- **`Order` Model:**
  - `id`, `orderNumber`, `userId`, `totalProductPrice` (Decimal), `discountAmount` (Decimal), `regularDeliveryCharge` (Decimal), `deliveryDiscount` (Decimal), `finalDeliveryCharge` (Decimal), `isFirstOrderFreeDelivery` (Boolean), `finalOrderAmount` (Decimal), `status` (`OrderStatus`, default `PENDING`), `paymentMethod` (`PaymentMethod`), `paymentStatus` (`PaymentStatus`, default `UNPAID`), `shippingAddress` (JSON snapshot: customer name, phone, address, city, area), `cancelledAtStage` (`OrderStatus`, nullable), `deliveredAt`, timestamps.
- **`OrderItem` Model:**
  - `id`, `orderId`, `productId`, `productName`, `quantity`, `unitPrice` (Decimal), `discountPercent` (Float), `finalUnitPrice` (Decimal), `totalPrice` (Decimal).
- **`OrderStatusHistory` Model:**
  - `id`, `orderId`, `status`, `note`, `updatedBy` (Admin/User ID), `createdAt`.
- **`ReturnRequest` Model:**
  - `id`, `orderId`, `userId`, `reason`, `status` (`PENDING`, `APPROVED`, `REJECTED`), `adminNote`, `refundAmount` (Decimal, optional), `createdAt`, `updatedAt`.

### 7.3 Business Logic & Rules
1. **Stock Deduction:**
   - Stock is reserved/deducted when order reaches `CONFIRMED` status.
   - Prevents overselling and negative stock with database transactions.
2. **Cancellation Stock Restoration:**
   - If order is cancelled, deducted stock is automatically restored to the product inventory.
   - First-order free delivery preservation check is executed based on current stage.
3. **Return Order Rules:**
   - Customers can request a return **within 3 days after delivery**.
   - Return requires Admin confirmation.
   - **No automatic restocking upon return:** If the Admin approves a return for restocking, the Admin must update stock manually.
4. **Strictly 100% Cash on Delivery (COD) – No Online Payment Gateway:**
   - There are **no online payment gateways** (no cards, bKash, Nagad, Stripe, or SSLCommerz).
   - Every order is placed exclusively as `COD`.
   - The order starts with `paymentStatus = UNPAID`.
   - Automatically transitions to `PAID` once the order is marked as `DELIVERED` and cash collection is confirmed by Admin/Delivery agent.
5. **Guest Users:** Guest users cannot track orders or make purchases; they must log in.

### 7.4 API Endpoints
- **Customer Endpoints:**
  - `POST /api/v1/orders` – Customer: Place order from cart / checkout items.
  - `GET /api/v1/orders/my-orders` – Customer: View order history (status, items, total, date).
  - `GET /api/v1/orders/:id` – Customer: View order details and tracking timeline.
  - `POST /api/v1/orders/:id/cancel` – Customer: Cancel order (allowed before delivering).
  - `POST /api/v1/orders/:id/return` – Customer: Request return within 3 days of delivery.
- **Admin Endpoints:**
  - `GET /api/v1/admin/orders` – Admin only: View all orders with search (Order ID, Customer Name, Email, Phone), filter by status/date, pagination.
  - `GET /api/v1/admin/orders/:id` – Admin only: Complete order details including pricing breakdown and status history.
  - `PATCH /api/v1/admin/orders/:id/status` – Admin only: Advance order status through the 9 stages (`Processing` -> `Confirmed` -> ... -> `Delivered`).
  - `PATCH /api/v1/admin/orders/:id/payment-status` – Admin only: Update payment status.
  - `GET /api/v1/admin/returns` – Admin only: View and manage all customer return requests.
  - `PATCH /api/v1/admin/returns/:id` – Admin only: Approve or reject return request and set refund amount.

---

## Step 8: Review & Rating System

### 8.1 Objective
Allow customers who purchased and received a product to submit reviews, while Admins moderate them before public display.

### 8.2 Database Models
- **`ReviewStatus` (Enum):** `PENDING`, `PUBLISHED`
- **`Review` Model:**
  - `id`, `userId`, `productId`, `orderId`, `rating` (Int, 1 to 5), `comment` (String), `status` (`ReviewStatus`, default `PENDING`), timestamps.

### 8.3 Business Logic & Rules
1. **Verified Purchase Only:** A customer can submit a review only after the order containing the product is marked as `DELIVERED`.
2. **Limit:** Maximum 1 review per product per order.
3. **No Customer Edits:** Customers cannot edit or delete their submitted reviews.
4. **Admin Moderation:** New reviews are `PENDING` by default. They appear on the public product page only after an Admin approves/publishes them.
5. **Admin Deletion:** Admins can delete spam or inappropriate reviews.

### 8.4 API Endpoints
- `POST /api/v1/reviews` – Customer: Submit review for a delivered product.
- `GET /api/v1/products/:productId/reviews` – Public: View published reviews for a product.
- `GET /api/v1/admin/reviews` – Admin only: View all reviews (Pending & Published) with filters.
- `PATCH /api/v1/admin/reviews/:id/publish` – Admin only: Publish review.
- `DELETE /api/v1/admin/reviews/:id` – Admin only: Delete review.

---

## Step 9: Customer Management (Admin View)

### 9.1 Objective
Provide administrators with deep customer insights, order histories, and lifetime spending analytics.

### 9.2 Business Logic & Rules
1. Aggregate customer statistics dynamically:
   - Total number of placed orders.
   - Total lifetime spend (from delivered orders).
   - Date of last order.
   - Status of first-order free delivery benefit.
   - History of delivery addresses and cities.
2. Search customers by Name, Email, Phone, and City.

### 9.3 API Endpoints
- `GET /api/v1/admin/customers` – Admin only: List all registered customers with aggregated stats, search, and pagination.
- `GET /api/v1/admin/customers/:id` – Admin only: Detailed customer dossier (order history, free delivery usage, addresses, complaints).

---

## Step 10: Support Tickets, Complaints & Refund Requests

### 10.1 Objective
Handle customer and guest queries, complaints, and facilitate partial refund processing.

### 10.2 Database Models
- **`TicketType` (Enum):** `SUPPORT`, `COMPLAINT`
- **`TicketStatus` (Enum):** `OPEN`, `IN_PROGRESS`, `RESOLVED`
- **`SupportTicket` Model:**
  - `id`, `ticketNumber`, `userId` (optional, for logged-in users), `name` (required), `email` (required), `phone` (optional), `orderId` (optional), `subject` (required), `message` (required), `type` (`TicketType`), `status` (`TicketStatus`, default `OPEN`), `refundIssued` (Boolean, default `false`), `refundAmount` (Decimal, optional), `adminRemarks`, timestamps.

### 10.3 Business Logic & Rules
1. **Public & Guest Access:** Both guest users and registered customers can submit support requests or complaints.
2. **One-Way Form:** Support does not require a real-time two-way chat system at this stage.
3. **Partial Refund Processing:** Admins can record and issue partial or full refunds through Support & Complaints for disputed orders.

### 10.4 API Endpoints
- `POST /api/v1/support` – Public: Submit support request or complaint.
- `GET /api/v1/admin/support` – Admin only: List all tickets with filters (`All`, `Open`, `In Progress`, `Resolved`, `Complaints`).
- `GET /api/v1/admin/support/:id` – Admin only: View ticket details.
- `PATCH /api/v1/admin/support/:id/status` – Admin only: Update ticket status and add internal remarks.
- `POST /api/v1/admin/support/:id/refund` – Admin only: Issue partial/full refund on associated order.

---

## Step 11: Careers & Job Application Management

### 11.1 Objective
Enable administrators to post job vacancies and manage incoming job applicants.

### 11.2 Database Models
- **`JobType` (Enum):** `FULL_TIME`, `PART_TIME`, `INTERN`, `CONTRACT`
- **`JobStatus` (Enum):** `OPEN`, `CLOSED`
- **`Job` Model:**
  - `id`, `title`, `department`, `location`, `type` (`JobType`), `status` (`JobStatus`, default `OPEN`), `description`, `requirements`, timestamps.
- **`JobApplication` Model:**
  - `id`, `jobId`, `fullName`, `email`, `phone`, `resumeUrl`, `coverLetter`, timestamps.

### 11.3 Business Logic & Rules
1. Only `OPEN` jobs are publicly visible to applicants.
2. Candidates can submit their contact details, cover letter, and resume file URL.
3. Admins can filter applicant lists by specific `jobId`.

### 11.4 API Endpoints
- `GET /api/v1/jobs` – Public: List all open job postings.
- `GET /api/v1/jobs/:id` – Public: View specific job details.
- `POST /api/v1/jobs/:id/apply` – Public: Submit job application with resume.
- `GET /api/v1/admin/jobs` – Admin only: Manage all job postings (Open & Closed).
- `POST /api/v1/admin/jobs` – Admin only: Create job posting.
- `PUT /api/v1/admin/jobs/:id` – Admin only: Edit job posting.
- `GET /api/v1/admin/jobs/:id/applicants` – Admin only: View and filter applicants for a job.

---

## Step 12: Notification System & Settings

### 12.1 Objective
Provide event-driven system notifications to Admins and customers, with configurable notification preference toggles.

### 12.2 Database Models
- **`NotificationType` (Enum):**  
  `NEW_ORDER`, `CANCELLED_ORDER`, `NEW_SUPPORT_TICKET`, `NEW_COMPLAINT`, `NEW_REVIEW`, `ORDER_STATUS_UPDATE`, `PRODUCT_RESTOCKED`
- **`Notification` Model:**
  - `id`, `recipientId` (User/Admin ID), `title`, `message`, `type` (`NotificationType`), `entityId` (Order/Ticket/Product ID), `isRead` (Boolean, default `false`), timestamps.
- **`AdminNotificationSetting` Model:**
  - `id`, `adminId`, `notifyNewOrder` (Boolean, default `true`), `notifyCancelledOrder` (Boolean, default `true`), `notifySupportComplaint` (Boolean, default `true`), `notifyReview` (Boolean, default `true`).

### 12.3 Business Logic & Rules
1. **Trigger Events:**
   - Order placed -> notify Admins (if enabled).
   - Order cancelled -> notify Admins (if enabled).
   - Support/Complaint created -> notify Admins (if enabled).
   - New review submitted -> notify Admins (if enabled).
   - Order status advanced -> notify the customer.
   - Product restocked -> notify subscribed customers on the waitlist.
2. **Notification Preferences:** Disabled events will not create or deliver notifications to that Admin.

### 12.4 API Endpoints
- `GET /api/v1/notifications` – Protected: View notifications for logged-in user or admin.
- `PATCH /api/v1/notifications/:id/read` – Protected: Mark notification as read.
- `DELETE /api/v1/notifications/:id` – Protected: Delete notification.
- `GET /api/v1/admin/settings/notifications` – Admin only: Get notification preferences.
- `PUT /api/v1/admin/settings/notifications` – Admin only: Update notification preference toggles.

---

## Step 13: Admin Dashboard Overview & Business Analytics

### 13.1 Objective
Deliver real-time KPI metrics, revenue/sales charts with multi-range time filters, order status counts, and profit analysis.

### 13.2 Business Logic & Rules
1. **Sales Metric:** Counted strictly upon **successful delivery** (`status = DELIVERED`).
2. **Revenue Metric:** Calculated from delivered orders **minus** refunded and returned amounts.
3. **Time Range Filters:** Charts and KPIs must support standard aggregation intervals:
   - Last 7 Days
   - Last 1 Month
   - Last 3 Months
   - Last 6 Months
   - Last 12 Months
5. **Top Performers:**
   - Top products by delivered unit sales and revenue.
   - Top cities by delivered order volume.

### 13.3 API Endpoints
- `GET /api/v1/admin/analytics/overview` – Admin only:
  - KPI Cards: Total Sales, Total Revenue (last 7 days and total), New Customers, Return Orders count.
  - Recent orders and recent return requests list.
- `GET /api/v1/admin/analytics/charts` – Admin only:
  - Query param `filter`: `7d`, `1m`, `3m`, `6m`, `12m`.
  - Sales growth chart data & Revenue growth chart data.
- `GET /api/v1/admin/analytics/reports` – Admin only:
  - Orders by status breakdown (counts for each of the 9 stages).
  - Average Order Value (AOV), Returns / Cancellation rate.
  - Top performing products.
  - Top sales cities.
  - Open support tickets and complaints summary.

---

## Recommended Execution Flow

To build this backend cleanly without technical debt, follow this exact sequence:

```mermaid
flowchart TD
    Step1["Step 1: DB & Architecture Foundation"] --> Step2["Step 2: Auth & Role Security"]
    Step2 --> Step3["Step 3: Categories & Subcategories"]
    Step3 --> Step4["Step 4: Products & Inventory"]
    Step4 --> Step5["Step 5: Address, Cart & Wishlist"]
    Step5 --> Step6["Step 6: Delivery Charge Engine"]
    Step6 --> Step7["Step 7: Order Lifecycle (9 Stages & COD)"]
    Step7 --> Step8["Step 8: Reviews & Moderation"]
    Step7 --> Step9["Step 9: Customer Management"]
    Step7 --> Step10["Step 10: Support & Refunds"]
    Step1 --> Step11["Step 11: Careers & Jobs"]
    Step7 --> Step12["Step 12: Event Notifications"]
    Step7 --> Step13["Step 13: Analytics & Overview KPIs"]
```
