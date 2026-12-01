# Kinbo Backend — Stripe + COD Payment Guide

> Learn-by-flow documentation. COD stays as before. Stripe uses Checkout Session.

**Base URL (Vercel):** `https://kinbo-backend-zeta.vercel.app/api/v1`  
**Previous (Render):** `https://kinbo-backend.onrender.com/api/v1`

---

## Decisions used in this project

| Decision | Choice | Why |
|----------|--------|-----|
| Checkout UI | Stripe Checkout Session | Stripe hosts the card page; less frontend code |
| Order timing | Create order first, then pay | Admin can see the order immediately; matches COD model |
| Online methods now | Stripe card only | Learning-friendly; bKash/Nagad can come later |
| Confirmation rule | Stripe order cannot advance until `PAID` | Customer must pay to confirm online orders |

---

## End-to-end process (what each step is for)

### COD (unchanged)

```text
1. Customer selects paymentMethod = "COD"
2. POST /orders  -> creates Order (PENDING, UNPAID)
3. Admin sees it in GET /admin/orders
4. Admin advances status as usual
5. When DELIVERED + cash collected -> paymentStatus = PAID
```

### Stripe (new)

```text
1. Customer selects paymentMethod = "STRIPE"
2. POST /orders
   - Step A: create Order in DB (PENDING + UNPAID + paymentMethod STRIPE)
     Why: order number exists; admin can already see it in all-orders list
   - Step B: create Stripe Checkout Session
     Why: Stripe needs a payment session linked to this order amount
   - Response includes payment.checkoutUrl
3. Frontend redirects user to payment.checkoutUrl (Stripe hosted page)
4. Customer pays with test/live card
5. Mark as paid (two ways):
   - Preferred: Stripe Webhook POST /payments/stripe/webhook
     Why: Stripe tells your server the truth even if browser closes
   - Also available: POST /orders/:id/stripe/confirm { sessionId }
     Why: after redirect, frontend can sync status while learning / before webhook setup
6. Order becomes paymentStatus = PAID (status still PENDING)
7. Admin can now confirm/advance the order
8. If still UNPAID, admin CANNOT move status forward (only cancel allowed)
```

---

## API reference

### 1) Create order (COD or Stripe)

`POST /orders`  
Auth: Customer Bearer token

```json
{
  "addressId": "address-uuid",
  "paymentMethod": "STRIPE"
}
```

`paymentMethod` values:
- `COD` (default if omitted)
- `STRIPE`

#### COD response

```json
{
  "success": true,
  "message": "Order placed successfully (Cash on Delivery)",
  "data": { "id": "...", "paymentMethod": "COD", "paymentStatus": "UNPAID", "status": "PENDING" },
  "payment": {
    "method": "COD",
    "requiresPayment": false,
    "checkoutUrl": null,
    "sessionId": null
  }
}
```

#### Stripe response

```json
{
  "success": true,
  "message": "Order created. Complete Stripe payment to confirm the order.",
  "data": {
    "id": "order-uuid",
    "orderNumber": "ORD-...",
    "paymentMethod": "STRIPE",
    "paymentStatus": "UNPAID",
    "status": "PENDING",
    "stripeCheckoutSessionId": "cs_test_..."
  },
  "payment": {
    "method": "STRIPE",
    "requiresPayment": true,
    "checkoutUrl": "https://checkout.stripe.com/c/pay/cs_test_...",
    "sessionId": "cs_test_..."
  }
}
```

Frontend must redirect:

```js
if (res.payment?.requiresPayment && res.payment.checkoutUrl) {
  window.location.href = res.payment.checkoutUrl;
}
```

---

### 2) Retry Stripe payment (unpaid order)

`POST /orders/:id/pay/stripe`  
Auth: Customer

Use when user canceled Stripe page and wants to pay again.

Response shape same as Stripe create-order `payment` object.

---

### 3) Confirm after success redirect

`POST /orders/:id/stripe/confirm`  
Auth: Customer

```json
{
  "sessionId": "cs_test_..."
}
```

Call this on your success page using `session_id` from the URL.

Why this exists:
- Lets you finish learning/testing without webhook first
- Still verifies payment with Stripe API (not trust from frontend alone)

---

### 4) Stripe webhook (production source of truth)

`POST /payments/stripe/webhook`  
No auth header. Verified by `Stripe-Signature` + `STRIPE_WEBHOOK_SECRET`.

Event handled: `checkout.session.completed` (when `payment_status = paid`)

Local test with Stripe CLI:

```bash
stripe listen --forward-to localhost:5000/api/v1/payments/stripe/webhook
```

Then put the printed `whsec_...` into `.env` as `STRIPE_WEBHOOK_SECRET`.

Production webhook URL:

```text
https://kinbo-backend.onrender.com/api/v1/payments/stripe/webhook
```

---

### 5) Admin order list (sees ALL orders)

`GET /admin/orders`  
Auth: Admin

Optional filters:

```text
?paymentMethod=STRIPE
?paymentStatus=UNPAID
?paymentMethod=COD&paymentStatus=PAID
```

Admin still sees unpaid Stripe orders. Those stay `PENDING` until paid.

---

### 6) Admin status update rule

`PATCH /admin/orders/:id/status`

If order is `paymentMethod=STRIPE` and `paymentStatus=UNPAID`:
- Allowed: cancel only (`CANCELLED`)
- Blocked: confirm / packing / delivering / delivered etc.

Error:

```json
{
  "success": false,
  "message": "This Stripe order is unpaid. Customer must complete payment before the order can be confirmed or advanced."
}
```

After `PAID`, admin flow is normal.

---

## Env vars

```env
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
CLIENT_URL=https://kinbofrontend.vercel.app
STRIPE_SUCCESS_URL=https://kinbofrontend.vercel.app/payment/success?orderId={ORDER_ID}&session_id={CHECKOUT_SESSION_ID}
STRIPE_CANCEL_URL=https://kinbofrontend.vercel.app/payment/cancel?orderId={ORDER_ID}
```

Notes:
- `{ORDER_ID}` is replaced by backend
- `{CHECKOUT_SESSION_ID}` is replaced by Stripe
- Publishable key is for frontend only
- Secret key and webhook secret stay on backend / Render env

---

## Frontend pages to add

1. Checkout: choose `COD` or `STRIPE`
2. `/payment/success` — read `orderId` + `session_id`, call confirm API, show success
3. `/payment/cancel` — show “payment canceled”, button to retry `POST /orders/:id/pay/stripe`

Test card: `4242 4242 4242 4242` (any future expiry, any CVC)

---

## Files involved (for learning)

| File | Role |
|------|------|
| `prisma/schema.prisma` | `PaymentMethod.STRIPE`, stripe ids, `paidAt` |
| `src/config/stripe.js` | Stripe SDK init with secret key |
| `src/services/payment.service.js` | Checkout Session, confirm, webhook mark-paid |
| `src/services/order.service.js` | Create COD/Stripe order + unpaid guard for admin |
| `src/controllers/payment.controller.js` | HTTP handlers for pay/confirm/webhook |
| `src/controllers/order.controller.js` | Returns `data` + `payment` on create |
| `src/server.js` | Raw-body webhook route before `express.json()` |

---

## Quick mental model

```text
COD    = trust delivery cash later
STRIPE = trust Stripe payment first, then fulfill
Admin  = always sees every order
Unpaid Stripe = visible, but not confirmable yet
```
