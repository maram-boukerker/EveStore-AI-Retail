# EveStore - Actor Use Cases

Use cases organized by actor role.

---

## Admin

### Login
- Access login page at `/login`
- Enter credentials to authenticate
- Redirected to `/admin` dashboard

### View Dashboard
- View summary statistics on `/admin`
  - Total Revenue
  - Total Orders
  - Total Products
  - Total Users

### Manage User Accounts
- Navigate to user management
- View list of all users
- Activate account (enable login)
- Deactivate account (disable login)

### Manage Basic System Settings
- Update store name, contact info
- Configure shipping zones
- Set delivery fees

### View Audit Logs
- View activity logs
- Filter by date, user, action type

### Enable / Disable Chatbot
- Toggle Eva chatbot visibility
- Configure chatbot behavior

### View Reports
- View Total Revenue
- View Total Orders
- View Total Products
- View Total Users

---

## Catalog Manager

### Add Product
- Navigate to products section
- Fill product form (name, description, price, category)
- Upload product images
- Set stock quantity
- Define variants (sizes, colors)
- Save product

### Edit Product
- Search/select product to edit
- Update any field
- Save changes

### Delete Product
- Select product to delete
- Confirm deletion
- Product removed from catalog

### Add Category
- Navigate to categories
- Enter category name (EN/AR/FR)
- Upload category image
- Set parent category (optional)
- Save category

### Edit Category
- Select category to edit
- Update fields
- Save changes

### Upload Product Image
- Use drag-drop upload zone
- Images resized to 800x800
- Multiple images per product

### Add Price
- Set regular price
- Set compare-at price (sale price)
- Currency: DZD (DA)

### Manage Product Stock
- View current stock per product
- Update stock quantity
- Track low stock items

### Add Product Variants
- Define available sizes
- Define available colors
- Set stock per variant combination

### Link 3D Model to Product
- Upload 3D model file
- Link model to product
- Set AR level (none/basic/advanced)

### Bulk Import / Export Reports
- Import products from CSV/Excel
- Export product list to CSV
- Export inventory report

---

## AR / 3D Developer

### Upload 3D Model
- Navigate to 3D models section
- Upload .glb/.gltf files
- Set model metadata

### Link AR Model to Product
- Select product
- Attach 3D model
- Configure AR level

---

## Finance Manager

### View Payment Records
- Navigate to payments section
- View all transactions
- Filter by date, status, method

### Validate Payments
- Review pending payments
- Verify payment status
- Mark as validated/failed

### Generate Financial Reports
- Generate revenue reports
- View revenue summary
- Export reports

---

## Delivery Manager

### View Orders to Deliver
- Navigate to delivery dashboard
- View assigned orders
- See customer delivery info

### View Customer Delivery Info
- See customer address
- See phone number
- See delivery notes

### Set Status to Pending
- Mark order as pending preparation
- Update status in system

### Set Status to Shipped
- Mark order as shipped
- Update tracking info

### Set Status to Delivered
- Mark order as delivered
- Confirm delivery

### Update Order Delivery Status
- Change order status through workflow
- pending → confirmed → shipped → delivered

### Confirm Delivered Orders
- Review delivered orders
- Confirm completion
- Upload proof of delivery

### Manage Shipping Fee / Delivery Zone
- Set shipping fees per zone
- Define delivery areas
- Configure shipping rules

### Bulk Import / Export Reports
- Import orders from CSV
- Export delivery reports
- Generate bulk reports

---

## Chatbot Assistant

### Help Users Navigate Website
- Understand user intent
- Navigate to requested page
- Provide relevant links

### Answer Basic Product Questions
- Product availability
- Price information
- Size guide
- Shipping info
- Return policy

---

## Related Documentation

- [Use Cases](./use-cases.md) - Customer-facing use cases
- [Actors](./actors.md) - User roles
- [User Flows](./user-flows.md) - Visual journeys
