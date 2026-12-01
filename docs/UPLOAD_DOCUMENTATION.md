# Kinbo Backend — Upload & Image Documentation

> **Base URL (Vercel):** `https://kinbo-backend-zeta.vercel.app`  
> **API Base:** `https://kinbo-backend-zeta.vercel.app/api/v1`

This backend supports a **hybrid image system**:

1. **File upload** (`multipart/form-data`) → uploaded to **Cloudinary** → DB stores full HTTPS URL (`https://res.cloudinary.com/...`)
2. **External link / URL** (`JSON` or form text field) → stored as-is in the database

If a file is uploaded, **upload wins**. If no file is sent, the API uses the URL/link field (when provided).

> Old local paths like `/uploads/products/...` may still exist in DB from before Cloudinary. Those break on Render after redeploy. Re-upload those images (or set new HTTPS links).

---

## 1. How to display images in the frontend

DB / API often returns a **relative** path:

```text
/uploads/avatars/avatar-1730000000-123.png
/uploads/products/product-1730000000-456.jpg
```

Or an **absolute** external URL:

```text
https://images.unsplash.com/photo-xxxx
```

### Frontend helper (recommended)

```js
const API_ORIGIN = 'https://kinbo-backend.onrender.com';

export function resolveMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? url : `/${url}`}`;
}

// Example:
// resolveMediaUrl('/uploads/products/a.jpg')
 // → https://kinbo-backend.onrender.com/uploads/products/a.jpg
```

```jsx
<img src={resolveMediaUrl(product.images[0]?.url)} alt={product.name} />
<img src={resolveMediaUrl(user.avatar)} alt={user.name} />
```

---

## 2. Common upload rules

| Rule | Value |
|------|--------|
| Max file size | **5 MB** per file |
| Image types | `jpeg`, `jpg`, `png`, `webp`, `gif` |
| Storage folders | `uploads/avatars`, `uploads/products`, `uploads/resumes` |
| Auth | Send `Authorization: Bearer <token>` on protected routes |
| Content-Type | Use `multipart/form-data` for file upload (**do not** manually set boundary; browser/`FormData` handles it) |

### Common error responses

```json
{
  "success": false,
  "message": "Image size exceeds maximum limit of 5MB"
}
```

```json
{
  "success": false,
  "message": "Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed."
}
```

```json
{
  "success": false,
  "message": "Maximum 5 product images are allowed at once"
}
```

---

## 3. Profile / Avatar upload

### Endpoints

| Method | URL | Access |
|--------|-----|--------|
| `PUT` / `PATCH` | `/api/v1/auth/profile` | Logged-in user |
| `PUT` / `PATCH` | `/api/v1/users/profile` | Logged-in **USER** (customer) |

### Option A — Upload file (recommended)

- **Content-Type:** `multipart/form-data`
- **File field name** (any one):
  - `avatar`
  - `image`
  - `profileImage`

**Form fields**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `avatar` / `image` / `profileImage` | File | No | Max 1 image, 5MB |
| `name` | Text | No | |
| `phone` | Text | No | |
| `gender` | Text | No | `MALE` \| `FEMALE` \| `OTHER` |
| `dateOfBirth` or `dob` | Text | No | `YYYY-MM-DD` |
| `email` | Text | No | Must be unique |

**Saved path example**

```text
/uploads/avatars/avatar-1732780800-918273645.png
```

Old uploaded avatars under `/uploads/avatars/` are deleted when a new file is uploaded.

#### Frontend example (`FormData`)

```js
const formData = new FormData();
formData.append('avatar', fileInput.files[0]); // File object
formData.append('name', 'Rakibul Hasan');
formData.append('phone', '+8801XXXXXXXXX');
formData.append('gender', 'MALE');
formData.append('dateOfBirth', '1998-05-20');

const res = await fetch(`${API_BASE}/auth/profile`, {
  method: 'PUT',
  headers: {
    Authorization: `Bearer ${token}`,
    // Do NOT set Content-Type manually when using FormData
  },
  body: formData,
});
```

#### Axios example

```js
await axios.put(`${API_BASE}/auth/profile`, formData, {
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'multipart/form-data',
  },
});
```

### Option B — External avatar URL (no file)

Send JSON (or form text) with `avatar` as a URL string:

```http
PUT /api/v1/auth/profile
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "name": "Rakibul Hasan",
  "avatar": "https://cdn.example.com/my-photo.jpg"
}
```

To clear avatar:

```json
{
  "avatar": ""
}
```

### Priority

1. If a file is present → upload path is saved  
2. Else if `avatar` field is present → URL/string is saved  
3. Else → avatar is unchanged

### Success response (example)

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "...",
    "name": "Rakibul Hasan",
    "avatar": "/uploads/avatars/avatar-1795540991.png",
    "role": "USER"
  }
}
```

---

## 4. Product images

### Endpoints

| Method | URL | Access |
|--------|-----|--------|
| `POST` | `/api/v1/admin/products` | Admin |
| `PUT` | `/api/v1/admin/products/:id` | Admin |

### Option A — Upload files

- **Content-Type:** `multipart/form-data`
- **Field name:** `images` (same field name for multiple files)
- **Max files:** **5**
- **Max size:** **5MB each**

**Saved path example**

```text
/uploads/products/product-1732780800-112233.jpg
```

On create, the first uploaded file becomes `isPrimary: true`.  
On update, newly uploaded files are **appended**; primary is set only if the product had no images yet.

#### Create product with uploads

```js
const formData = new FormData();
formData.append('name', 'Classic Denim Jacket');
formData.append('description', 'Heavyweight vintage wash denim jacket');
formData.append('price', '2800');
formData.append('discountPercent', '10');
formData.append('stock', '15');
formData.append('categoryId', categoryId);
formData.append('subcategoryId', subcategoryId); // optional
formData.append('brand', 'Kinbo Vintage');
formData.append('isFeatured', 'true');

// Multiple images — same field name "images"
for (const file of fileInput.files) {
  formData.append('images', file);
}

await fetch(`${API_BASE}/admin/products`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${adminToken}` },
  body: formData,
});
```

### Option B — External image URLs (no files)

Use JSON body with `imageUrls`:

```http
POST /api/v1/admin/products
Authorization: Bearer <adminToken>
Content-Type: application/json
```

```json
{
  "name": "Classic Denim Jacket",
  "description": "Heavyweight vintage wash denim jacket",
  "price": 2800,
  "discountPercent": 10,
  "stock": 15,
  "categoryId": "cat-uuid",
  "subcategoryId": "subcat-uuid",
  "brand": "Kinbo Vintage",
  "isFeatured": true,
  "imageUrls": [
    "https://cdn.example.com/denim-1.jpg",
    "https://cdn.example.com/denim-2.jpg"
  ]
}
```

`imageUrls` can also be a single string.

### Priority (create)

1. If `images` files exist → use uploaded files  
2. Else if `imageUrls` exists → use external URLs  
3. Else → product is created without images

### Update notes

- `PUT /admin/products/:id` with `images` files → **adds** new images (does not replace old ones automatically)
- Product delete also tries to remove local files under `/uploads/products/`

### Product image object in responses

```json
{
  "images": [
    {
      "id": "img-uuid",
      "url": "/uploads/products/product-xxx.jpg",
      "isPrimary": true
    }
  ]
}
```

Some list endpoints also expose:

```json
{
  "primaryImage": "/uploads/products/product-xxx.jpg"
}
```

---

## 5. Resume upload (job apply)

| Method | URL | Access |
|--------|-----|--------|
| `POST` | `/api/v1/jobs/:id/apply` | Public |

- **Content-Type:** `multipart/form-data`
- **File field:** `resume`
- **Allowed types:** PDF, DOC, DOCX
- **Max size:** 5MB
- **Saved path:** `/uploads/resumes/resume-....pdf`

You can also send a resume URL text field instead of a file (when no file is uploaded).

---

## 6. Static file serving

Uploaded files are publicly served from:

```text
GET https://kinbo-backend.onrender.com/uploads/avatars/<filename>
GET https://kinbo-backend.onrender.com/uploads/products/<filename>
GET https://kinbo-backend.onrender.com/uploads/resumes/<filename>
```

Configured in `src/server.js` via:

```js
app.use('/uploads', express.static(...));
```

---

## 7. Postman / testing checklist

### Avatar
1. Login → copy token  
2. `PUT {{base}}/api/v1/auth/profile`  
3. Body → form-data  
4. Key `avatar` type **File** → choose image  
5. Add optional text fields (`name`, `phone`, …)  
6. Header: `Authorization: Bearer <token>`

### Product
1. Login as admin  
2. `POST {{base}}/api/v1/admin/products`  
3. Body → form-data  
4. Add product text fields  
5. Key `images` type **File** (repeat key for multiple files)  
6. Header: `Authorization: Bearer <adminToken>`

---

## 8. Production note (Render free / ephemeral disk)

On Render, local disk under `uploads/` can be **wiped on redeploy/restart**.

That means:

- Uploaded avatar/product files may disappear after redeploy
- External `imageUrls` / avatar URL links remain safe

**Recommendations for production stability:**

1. Prefer external URLs / CDN (Cloudinary, S3, etc.), **or**
2. Later migrate uploads to cloud storage and keep saving public HTTPS URLs in DB

Until then, upload still works for demos / short-lived files; link mode is safer for permanent images.

---

## 9. Quick decision guide for frontend

| Goal | Use |
|------|-----|
| User picks photo from device | `FormData` + file field (`avatar` / `images`) |
| Admin pastes image CDN links | JSON + `imageUrls` / `avatar` URL |
| Show image in UI | `resolveMediaUrl(pathOrUrl)` |
| Persist images across Render redeploys | Prefer **link/CDN**, not local upload |

---

## Related files in codebase

- `src/middlewares/upload.middleware.js` — Multer rules
- `src/services/auth.service.js` — Avatar save / replace / URL
- `src/services/product.service.js` — Product image upload / `imageUrls`
- `src/server.js` — `/uploads` static serving
- `FRONTEND_API_DOCUMENTATION.md` — Full API reference
