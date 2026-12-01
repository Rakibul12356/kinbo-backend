# Kinbo Backend — Return Request Documentation

> **Base URL (Vercel):** `https://kinbo-backend-zeta.vercel.app`  
> **API Base:** `https://kinbo-backend-zeta.vercel.app/api/v1`

Customer return request পাঠালে Admin কীভাবে list দেখে এবং approve/reject করে — এই doc-এ সেই full flow আছে।

---

## 1. Overview / Flow

```text
Customer (DELIVERED order, ≤ 3 days)
        │
        ▼
POST /orders/:id/return   →  status = PENDING
        │
        ▼
Admin GET /admin/returns  →  list দেখে
        │
        ▼
Admin PATCH /admin/returns/:id
   ├── APPROVED  → Order status = RETURNED
   └── REJECTED  → Order status অপরিবর্তিত থাকে
```

### Rules

| Rule | Detail |
|------|--------|
| Who can request | Logged-in **USER** (customer), own order only |
| Order status required | `DELIVERED` (+ `deliveredAt` set) |
| Time window | **3 days** after delivery |
| One request per order | Already return থাকলে আবার request করা যায় না |
| Reason | Required (non-empty string) |
| Stock after approve | **Auto restock হয় না** — Admin চাইলে manually stock update করবে |
| Free delivery | First order return হলে free delivery benefit আবার পাওয়া যায় না |

### Return statuses

| Status | Meaning |
|--------|---------|
| `PENDING` | Customer request করেছে, Admin review বাকি |
| `APPROVED` | Admin approve করেছে → order `RETURNED` |
| `REJECTED` | Admin reject করেছে |

---

## 2. Customer — Request Return

### Endpoint

| Method | URL | Access |
|--------|-----|--------|
| `POST` | `/api/v1/orders/:id/return` | Protected (`USER`) |

`:id` = Order UUID

### Headers

```http
Authorization: Bearer <customer_token>
Content-Type: application/json
```

### Request body

```json
{
  "reason": "Size is too large and fabric color mismatch"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `reason` | string | Yes | Empty হলে `400` |

### Success response — `201 Created`

```json
{
  "success": true,
  "message": "Return request submitted and pending Admin approval",
  "data": {
    "id": "return-uuid-1",
    "orderId": "order-uuid-1",
    "userId": "user-uuid-1",
    "reason": "Size is too large and fabric color mismatch",
    "status": "PENDING",
    "adminNote": null,
    "refundAmount": null,
    "createdAt": "2026-11-28T09:00:00.000Z",
    "updatedAt": "2026-11-28T09:00:00.000Z"
  }
}
```

### Common errors

| Status | Message |
|--------|---------|
| `400` | `Return reason is required` |
| `400` | `Only delivered orders can be requested for return` |
| `400` | `A return request already exists for this order` |
| `400` | `Return window expired. Return requests must be made within 3 days after delivery.` |
| `404` | `Order not found` |

### Frontend example

```js
await fetch(`${API_BASE}/orders/${orderId}/return`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    reason: 'Wrong size delivered',
  }),
});
```

---

## 3. Admin — List Return Requests (GET)

**হ্যাঁ, GET API আছে।** Admin panel-এ returns page এই endpoint দিয়েই load করবে।

### Endpoint

| Method | URL | Access |
|--------|-----|--------|
| `GET` | `/api/v1/admin/returns` | Admin only |

### Headers

```http
Authorization: Bearer <admin_token>
```

### Query parameters

| Param | Type | Default | Notes |
|-------|------|---------|-------|
| `status` | string | all | `PENDING` \| `APPROVED` \| `REJECTED` |
| `page` | number | `1` | Pagination |
| `limit` | number | `15` | Per page |

### Example URLs

```text
GET /api/v1/admin/returns
GET /api/v1/admin/returns?status=PENDING
GET /api/v1/admin/returns?status=PENDING&page=1&limit=20
GET /api/v1/admin/returns?status=APPROVED&page=2
```

### Success response — `200 OK`

```json
{
  "success": true,
  "meta": {
    "total": 12,
    "page": 1,
    "limit": 15,
    "totalPages": 1
  },
  "data": [
    {
      "id": "return-uuid-1",
      "orderId": "order-uuid-1",
      "userId": "user-uuid-1",
      "reason": "Size is too large",
      "status": "PENDING",
      "adminNote": null,
      "refundAmount": null,
      "createdAt": "2026-11-28T09:00:00.000Z",
      "updatedAt": "2026-11-28T09:00:00.000Z",
      "user": {
        "id": "user-uuid-1",
        "name": "Rakibul Hasan",
        "email": "customer@example.com",
        "phone": "+8801XXXXXXXXX"
      },
      "order": {
        "id": "order-uuid-1",
        "orderNumber": "ORD-20261128-ABCD",
        "finalOrderAmount": "3500.00",
        "status": "DELIVERED",
        "deliveredAt": "2026-11-26T12:00:00.000Z",
        "items": [
          {
            "id": "item-uuid-1",
            "productId": "prod-uuid-1",
            "productName": "Classic Denim Jacket",
            "quantity": 1,
            "unitPrice": "2800.00"
          }
        ]
      }
    }
  ]
}
```

### Admin UI mapping (suggested)

| UI column | Field |
|-----------|-------|
| Return ID | `data[].id` |
| Order # | `data[].order.orderNumber` |
| Customer | `data[].user.name` / `email` / `phone` |
| Reason | `data[].reason` |
| Status | `data[].status` |
| Order total | `data[].order.finalOrderAmount` |
| Delivered at | `data[].order.deliveredAt` |
| Requested at | `data[].createdAt` |
| Items | `data[].order.items` |

Pending tab:

```js
GET /admin/returns?status=PENDING
```

---

## 4. Admin — Approve / Reject Return

### Endpoint

| Method | URL | Access |
|--------|-----|--------|
| `PATCH` | `/api/v1/admin/returns/:id` | Admin only |

`:id` = **ReturnRequest** UUID (order id না)

### Headers

```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

### Request body

```json
{
  "status": "APPROVED",
  "adminNote": "Pickup scheduled. Full refund approved.",
  "refundAmount": 3500
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `status` | string | Yes | Only `APPROVED` or `REJECTED` |
| `adminNote` | string | No | Admin comment |
| `refundAmount` | number | No | Refund amount to record |

Reject example:

```json
{
  "status": "REJECTED",
  "adminNote": "Return window evidence mismatch / product used"
}
```

### Success response — `200 OK`

```json
{
  "success": true,
  "message": "Return request approved",
  "data": {
    "id": "return-uuid-1",
    "status": "APPROVED",
    "adminNote": "Pickup scheduled. Full refund approved.",
    "refundAmount": "3500.00",
    "updatedAt": "2026-11-28T10:00:00.000Z"
  }
}
```

### Side effects

| Action | What happens |
|--------|----------------|
| `APPROVED` | Return → `APPROVED`; Order → `RETURNED`; status history entry add হয় |
| `REJECTED` | Return → `REJECTED`; Order status same থাকে |
| Already processed | `400` — `Return request has already been APPROVED/REJECTED` |
| Stock | Auto change হয় না |

### Common errors

| Status | Message |
|--------|---------|
| `400` | `Return status must be either APPROVED or REJECTED` |
| `400` | `Return request has already been APPROVED` / `REJECTED` |
| `404` | `Return request not found` |

### Frontend example

```js
await fetch(`${API_BASE}/admin/returns/${returnId}`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${adminToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    status: 'APPROVED',
    adminNote: 'Refund processed via COD adjustment',
    refundAmount: 3500,
  }),
});
```

---

## 5. Related places Admin also sees returns

### Analytics overview

```http
GET /api/v1/admin/analytics/overview
Authorization: Bearer <admin_token>
```

Response-এ থাকে (among other KPIs):

- return order counts (total / last 7 days)
- recent return requests list

Dashboard “Recent Returns” widget-এর জন্য useful।

### Customer detail (admin)

Customer profile/detail endpoints-এ order history-তে `returnRequest` include থাকতে পারে — individual customer-এর return history দেখতে।

---

## 6. Postman checklist

### Customer request
1. Customer login → token নাও  
2. Ensure order status = `DELIVERED` এবং `deliveredAt` ≤ 3 days  
3. `POST {{base}}/api/v1/orders/{{orderId}}/return`  
4. Body: `{ "reason": "Damaged item" }`  
5. Expect `201` + `status: PENDING`

### Admin list
1. Admin login → token নাও  
2. `GET {{base}}/api/v1/admin/returns?status=PENDING`  
3. Expect list with `user` + `order` + `items`

### Admin approve
1. Copy return `id` from list  
2. `PATCH {{base}}/api/v1/admin/returns/{{returnId}}`  
3. Body: `{ "status": "APPROVED", "refundAmount": 1000, "adminNote": "OK" }`  
4. Check order became `RETURNED`

---

## 7. Quick API map

| Actor | Method | Endpoint | Purpose |
|-------|--------|----------|---------|
| Customer | `POST` | `/orders/:id/return` | Submit return request |
| Admin | `GET` | `/admin/returns` | List all return requests |
| Admin | `GET` | `/admin/returns?status=PENDING` | Pending only |
| Admin | `PATCH` | `/admin/returns/:id` | Approve / Reject |
| Admin | `GET` | `/admin/analytics/overview` | KPI + recent returns |

---

## Related code

- `src/routes/order.routes.js` — routes
- `src/controllers/order.controller.js` — handlers
- `src/services/order.service.js` — `requestOrderReturn`, `getAdminReturnRequests`, `processReturnRequest`
- `prisma/schema.prisma` — `ReturnRequest`, `ReturnStatus`
