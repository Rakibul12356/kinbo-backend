# Ecommerce Project

# Admin Dashboard – Complete Feature & Requirement Documentation

**Document Type:** Admin Dashboard Feature Specification  
**Purpose:** Frontend Review, Business Logic Analysis, and Backend Development Planning

# 1. Admin Dashboard Overview

The Admin Dashboard will allow administrators to manage and monitor the entire ecommerce platform, including products, categories, orders, customers, delivery charges, reviews, reports, support tickets, careers, notifications, and system settings.

# 2. Overview Page

The Overview page will provide a summary of the ecommerce platform's performance.

## 2.1 Total Sales

- Display total sales through a KPI card.
- Display a sales growth chart.
- Chart filters:
  - Last 7 Days
  - Last 1 Month
  - Last 3 Months
  - Last 6 Months
  - Last 12 Months

## 2.2 Total Revenue

- Display total revenue for the last 7 days through a KPI card.
- Display a revenue growth chart.
- Chart filters:
  - Last 7 Days
  - Last 1 Month
  - Last 3 Months
  - Last 6 Months
  - Last 12 Months

## 2.3 New Customers

- Display the number of new customers for the last 7 days.
- Display a new customer growth chart.
- Chart filters:
  - Last 7 Days
  - Last 1 Month
  - Last 3 Months
  - Last 6 Months
  - Last 12 Months

## 2.4 Return Orders

- Display the number of return orders for the last 7 days.
- Display a return orders chart.
- Chart filters:
  - Last 7 Days
  - Last 1 Month
  - Last 3 Months
  - Last 6 Months
  - Last 12 Months

## 2.5 Recent Orders

- Display recently placed orders.
- Show relevant order information.

## 2.6 Recent Return Orders

- Display recently returned orders and orders with return requests.
- Show relevant return information.

### Overview Business Rules

- Sales will be counted after successful delivery.
- Revenue will be calculated from delivered orders, excluding refunded amounts.
- Returned orders and refunded amounts must be reflected in sales and revenue calculations.
- Delivery charges and discounts must be considered in financial calculations.
- First-order free delivery must be reflected in the relevant order records.

# 3. Product Management Page

Admins can manage all products from this page.

## 3.1 View All Products

- Display all products.
- View product information.
- Identify out-of-stock products.

## 3.2 Add New Product

Admins can create a new product using the following fields:

| **Field** | **Requirement** |
| --- | --- |
| Product Name | Required |
| Price | Required |
| Discount Percentage (%) | Optional (Default 0%; Final Price auto-calculated) |
| Description | Required |
| Stock | Required; minimum 1 |
| Category | Required |
| Subcategory | Optional |
| Brand | Optional |

### Discount Calculation Rule

- Admins enter the regular `Price` and optional `Discount Percentage` (0% to 100%).
- The backend automatically calculates the final discounted price: `Final Price = Price - (Price * Discount % / 100)`.

## 3.3 Edit Product

Admins can update:

- Product Name
- Price
- Discount Percentage (%)
- Description
- Stock (can be 0)
- Category
- Subcategory
- Brand

## 3.4 Delete Product

- Admins can delete individual products.

## 3.5 Out-of-Stock Management

- Admins can manually mark a product as out of stock.
- Out-of-stock products cannot be ordered.

## 3.6 Individual Product Details

- Admins can view the complete details of an individual product.

### Product Stock Business Rules

- New products must have a minimum stock of 1.
- Existing products can have a stock quantity of 0.
- Stock automatically decreases when an order is confirmed.
- Customers cannot order more units than are available in stock.
- For example, if the available stock is 7, customers cannot order 8 units.
- Concurrent orders must not cause the stock quantity to become negative.

# 4. Category Management Page

Admins can manage categories and subcategories.

## 4.1 Category Management

- Add a category.
- Edit a category.
- Delete a category.

## 4.2 Subcategory Management

- Add a subcategory.
- Edit a subcategory.
- Delete a subcategory.
- Each subcategory must be associated with a specific category using its Category ID.

# 5. Order Management Page

## 5.1 View All Orders

Admins can view all customer orders.

### Search Options

- Order ID
- Customer Name
- Customer Email
- Customer Phone Number

## 5.2 Order Information

Each order must contain the following information:

### Order Details

- Order ID
- Order Date
- Order Status

### Customer Information

- Customer Name
- Email Address
- Mobile Number
- Delivery Address
- City / Delivery Area

### Product Information

- Product Name
- Quantity
- Product Price (and applied Discount)

### Delivery Information

- Delivery Location:
  - Inside Dhaka
  - Outside Dhaka
- Delivery Charge
- Free Delivery Status

### Payment Information

- Payment Method (Cash on Delivery / COD only – No online payment)
- Payment Status
- Total Product Price
- Discount Amount
- Delivery Charge
- Final Order Amount

## 5.3 Order Status

Admins can update the order status using the following stages:

1. Pending (the order has been placed by the customer)
2. Processing
3. Confirmed
4. Packing
5. Packed
6. Delivering
7. Delivered
8. Cancelled
9. Returned

## 5.4 Payment Status

- Paid
- Unpaid

### COD Payment Business Logic

- The platform operates exclusively on Cash on Delivery (COD). There is no online payment gateway (cards, mobile banking, etc.).
- COD orders will initially have an Unpaid status upon placement.
- After successful delivery and confirmation that payment has been collected, the payment status will automatically change to Paid.

## 5.5 Order Details

Admins can view the complete details of an individual order, including:

- Customer information
- Product information
- Quantity and pricing
- Delivery information
- Delivery charge
- Discount details
- Payment information
- Order status and status history

# 6. Delivery Charge Management

## 6.1 Delivery Charge Rules

The ecommerce platform will have two delivery locations with fixed delivery charges.

| **Delivery Location** | **Delivery Charge** |
| --- | ---: |
| Inside Dhaka | ৳70 |
| Outside Dhaka | ৳120 |

## 6.2 Checkout Delivery Selection

During checkout, customers must select their delivery location.

Available options:

- Inside Dhaka – ৳70
- Outside Dhaka – ৳120

The system will calculate the delivery charge based on the customer's selection.

## 6.3 First-Order Free Delivery

Every newly registered customer will receive free delivery on their first eligible order.

Business Rules:

- The first eligible order will receive free delivery.
- The delivery charge for that order will be ৳0.
- The free delivery benefit applies regardless of whether the customer selects Inside Dhaka or Outside Dhaka.
- Subsequent orders will follow the standard delivery charges.
- Admins can identify whether an order used the First-Order Free Delivery benefit.
- If the customer cancels the first order at or before the Packing stage, the free delivery benefit remains available for a future order.
- If the customer cancels the order after the Packing stage, the free delivery benefit will no longer be available.
- If the first order is returned, the customer will not receive the free delivery benefit again.

## 6.4 Delivery Calculation Examples

**Example 1: First Order – Inside Dhaka**

- Product Price: ৳1,000
- Delivery Location: Inside Dhaka
- Regular Delivery Charge: ৳70
- First-Order Delivery Discount: ৳70
- Final Delivery Charge: ৳0

**Example 2: First Order – Outside Dhaka**

- Product Price: ৳1,000
- Delivery Location: Outside Dhaka
- Regular Delivery Charge: ৳120
- First-Order Delivery Discount: ৳120
- Final Delivery Charge: ৳0

**Example 3: Second Order – Inside Dhaka**

- Product Price: ৳1,000
- Delivery Charge: ৳70
- Final Delivery Charge: ৳70

**Example 4: Second Order – Outside Dhaka**

- Product Price: ৳1,000
- Delivery Charge: ৳120
- Final Delivery Charge: ৳120

## 6.5 Delivery Charge Business Rules

- Delivery charges must be calculated on the backend.
- The frontend selection is only used to choose the delivery location.
- Customers must not be able to manipulate delivery charges by modifying frontend requests.
- The selected delivery location and actual delivery charge must be saved with the order.
- Historical order delivery charges must not change if delivery settings are updated later.
- First-order eligibility must be validated on the backend.
- Only one first-order free delivery benefit can be used per customer, subject to the cancellation and return rules above.

# 7. Review Management Page

Admins can manage customer product reviews.

Features:

- View all customer reviews.
- Publish reviews.
- Delete reviews.

Business Rules:

- New reviews will have Pending status by default.
- Admins must publish a review before it becomes publicly visible.
- Published reviews will appear on the relevant product details page.
- Deleted reviews will no longer be available.

# 8. Customer Management Page

## 8.1 View All Customers

Admins can view all registered customers.

Customer information:

- Customer Name
- Contact Information
- City
- Total Orders
- Total Spent
- Last Order Date

## 8.2 Search Customers

Search by:

- Customer Name
- Contact Information
- City

## 8.3 Customer Details

Admins should be able to view:

- Customer order history
- First-order free delivery usage
- Previous delivery locations
- Total number of orders
- Total spending

# 9. Reports Page

The Reports page will provide business analytics.

## 9.1 KPI Cards

- Revenue
- Sales
- Average Order Value
- Returns / Cancellations
- Open Tickets

## 9.2 Revenue Chart

- Display revenue growth over time.

## 9.3 Orders by Status

Display order counts for:

- Pending
- Processing
- Confirmed
- Packing
- Packed
- Delivering
- Delivered
- Cancelled
- Returned

## 9.4 Top Products

- Display the best-performing products based on sales.

## 9.5 Top Sales Cities

- Display the cities with the highest sales performance.

## 9.6 Support & Complaints

- Display all support requests and complaints.
- Admins can view submissions.
- Admins can update ticket statuses.

Filters:

- All
- Open
- In Progress
- Resolved
- Complaints

# 10. Support & Complaints Management

## 10.1 Customer Submission Form

| **Field** | **Requirement** |
| --- | --- |
| Your Name | Required |
| Email Address | Required |
| Phone | Optional |
| Order ID | Optional |
| Subject | Required |
| Details / Message | Required |

## 10.2 Admin Management

- View all support requests.
- View all complaints.
- View individual ticket details.
- Update ticket statuses.
- Filter submissions by status and type.

# 11. Careers Management Page

## 11.1 Add New Job

Fields:

- Job Title
- Department
- Location
- Type:
  - Full-time
  - Part-time
  - Intern
  - Contract
- Status:
  - Open
  - Closed
- Description
- Requirements

## 11.2 Edit Job

- Admins can edit existing job information.

## 11.3 View Jobs

- Admins can view all job postings.

## 11.4 Applicant Management

- View all applicants.
- Filter applicants by Job ID.
- View individual applicant details.

# 12. Notification Management Page

Admins will receive notifications for:

- New Order
- Cancelled Order
- New Support Request
- New Complaint
- New Customer Review

Available Actions:

- Mark as Read
- Delete Notification
- View Notification Details

# 13. Settings Page

## 13.1 Change Password

- Admins can change their account passwords.
- Password changes must include security validation.

## 13.2 Notification Settings

Admins can enable or disable notifications for:

- New Order
- Cancelled Order
- Support & Complaints
- Customer Reviews

Business Rules:

- Enabled events will generate notifications for the relevant Admin.
- Disabled events will not generate or deliver notifications to that Admin.

# 14. Financial & Business Logic Summary

## 14.1 Sales

- Count sales after successful delivery.

## 14.2 Revenue

- Calculate revenue from delivered orders.
- Exclude returned or refunded amounts.

## 14.3 Discount Calculation

- Apply product `discountPercent` directly to the product `price` (`finalPrice = price - (price * discountPercent / 100)`).
- Order totals also account for any applicable coupons, delivery charges, and refunds.

## 14.4 Stock

- Reduce stock after order confirmation.
- Validate available stock before confirming an order.
- Prevent negative stock.
- If an order is cancelled, the cancelled product quantity must be returned to stock.
- For returned products, stock will be updated manually by an Admin if the return is approved; it will not be restocked automatically.

## 14.6 COD

- Mark payment as Paid after delivery and confirmation that payment has been collected.

## 14.7 Delivery Charge

- Inside Dhaka: ৳70.
- Outside Dhaka: ৳120.
- First eligible order: Free delivery, subject to the rules in Section 6.3.
- Subsequent eligible orders: Standard delivery charge.

# 15. Pending Clarifications

The following points still need to be confirmed before final backend implementation:

1. **How will partial returns affect revenue?** This has not yet been defined.
2. **How will notification preferences work for Admins and customers?** The note indicates that the settings are not limited to each Admin and may also apply to customers, but the exact behavior needs confirmation.
3. **How will the system determine whether an address is Inside Dhaka or Outside Dhaka?** At this stage, customers will select the delivery location during checkout. A better or more automated method may be implemented later.

# 16. Development Planning Stages

After completing the frontend review:

1. Complete the User Dashboard review.
2. Complete the Guest User review.
3. Finalize all business logic.
4. Design the database schema and ER diagram.
5. Plan the backend architecture.
6. Prepare API endpoint documentation.
7. Design authentication and authorization.
8. Define validation and error handling.
9. Implement the backend.
10. Integrate the frontend and backend.
11. Perform testing.
12. Deploy the application.

**Document Status:** Admin Dashboard – Initial Requirement Review Completed. User Dashboard and Guest User requirements have also been documented and are included below.

**Important:** All pending clarifications must be finalized before backend implementation. The requirements above describe the reviewed frontend features and the currently identified business rules.

# 17. User Dashboard (Registered Users)

## 17.1 Account Page

From this page, users can view and update their profile information, including:

- Full Name
- Email Address
- Phone Number
- Gender
- Profile Image

## 17.2 Notified Products Page

- If a product is out of stock, customers can receive a notification when it is back in stock.
- Customers can view their Notified Products list.
- Each product will display its status: Restocked or Still Out of Stock.
- Customers can remove products from the Notified Products list.

## 17.3 Wishlist Page

- Customers can add products to their wishlist.
- Customers can view their wishlist products.
- Customers can remove products from their wishlist.

## 17.4 Delivery Address Page

- Customers can add multiple delivery addresses.
- Customers can edit and delete saved addresses.
- Only one address can be set as the default address at a time.

## 17.5 My Orders Page

- Customers can view all their orders, including order status, order ID, price, product name, quantity, and date and time.
- Customers can view the details of each individual order.
- Customers can track their orders.
- After an order is delivered, customers can submit one star-based review for the order/product.

### Customer Order Status Timeline

1. Order Placed (shown as Pending in the Admin Dashboard)
2. Processing
3. Confirmed
4. Packing
5. Packed
6. Delivering
7. Delivered
8. Cancelled
9. Returned

### Customer Cancellation and Free Delivery Rules

- If a customer cancels their first order at or before the Packing stage, the first-time free delivery benefit remains available for a future order or reorder.
- If the customer cancels after the Packing stage, the free delivery benefit will no longer apply.

### Return Policy

- Customers can request a return within 3 days after delivery.
- A return request requires Admin confirmation.

## 17.6 Cart and Checkout

- Customers can add products to their cart and proceed to the checkout page.
- Products added to the cart will remain there until the customer confirms the order or removes them.
- Customers can remove products from the cart.
- Customers can update product quantities in the cart.

# 18. Guest User (Not Logged In)

Guest users can:

- View all products.
- Access the Support page.

# 19. Confirmed Business Rules & Clarifications

The following points have already been answered:

1. **Can Admins purchase products as normal customers?** No.
2. **Can Guest Users track orders?** No.
3. **Can customers request product returns from their accounts?** Yes.
4. **What happens to stock after cancellation?** The cancelled product quantity is returned to stock.
5. **How will stock be handled after a return?** If the Admin approves the return for restocking, the Admin will update the stock manually. Restocking will not happen automatically.
6. **Can Admins issue partial refunds?** Yes, through Support & Complaints.
7. **Will products support multiple images, SKU, size, and color variants?** Products can have multiple images. Color and other product variants are not required at this stage.
8. **Will coupon discounts be available?** Yes.
9. **Will Support include two-way conversations?** No.
10. **Can Admins export reports in CSV/PDF format?** No, not at this stage.
11. **Can customers edit or delete their reviews?** No.
12. **Will all Admin lists support pagination, sorting, and filtering?** Yes.
13. **Will notification settings apply to each Admin individually?** The original note says, “No, also customer.” The exact notification preference behavior for Admins and customers still needs clarification; see Section 15.
14. **How will product discounts be calculated?** Discounts are strictly percentage-based (`discountPercent`). The backend calculates `finalPrice = price - (price * discountPercent / 100)`.
15. **If a customer's first order is returned, can the customer receive free delivery again?** No.
16. **Will online payment gateways (bKash, Nagad, Cards, etc.) be supported?** No. All orders are 100% Cash on Delivery (COD). No online payment integration is required.

---

**End of Document**
