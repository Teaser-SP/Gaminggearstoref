# Product Repository Specification v1.0

## Purpose

This document defines the single data access layer (api.ts) for the Gaming Gear Platform.

The repository is responsible for:

- Reading normalized Product Information Management (PIM) data.
- Writing normalized PIM data.
- Returning a frontend-compatible Product object.
- Hiding all database complexity from React components.

React components must never know which database tables store product information.

---

## Architecture

```
React Components
        │
        ▼
Product Repository (api.ts)
        │
        ▼
Supabase
        │
        ▼
products
brands
categories
product_prices
product_images
product_specs
product_features
```

---

## Repository Responsibilities

The repository is the only layer that communicates directly with Supabase for product data.

It must:

- Join normalized tables.
- Build Product objects.
- Split Product objects into normalized tables during create/update.
- Handle transactions where required.
- Return consistent data to every frontend component.

---

## Product Object

The UI continues to use the existing Product interface.

| UI Field | Database Source |
|---|---|
| id | products.id |
| name | products.name |
| description | products.description |
| brand | brands.name |
| brandId | products.brand_id |
| category | categories.name |
| categoryId | products.category_id |
| price | product_prices.selling_price |
| salePrice | product_prices.sale_price |
| costPrice | product_prices.cost_price |
| currency | product_prices.currency_code |
| stock | products.stock |
| available | products.is_active |
| imageUrl | product_images.image_url where is_primary = true |
| specifications | product_specs (assembled into object) |
| features | product_features (assembled into array) |
| createdAt | products.created_at |
| updatedAt | products.updated_at |

---

## Repository Functions

### getAllProducts()

**Reads**
- products
- brands
- categories
- product_prices
- product_images
- product_specs
- product_features

**Returns:** `Product[]`

**Responsibilities**
- Join normalized tables.
- Build Product objects.
- Select primary image.
- Build specification object.
- Build features array.

---

### getProduct(id)

**Reads:** Same tables as getAllProducts()

**Returns:** `Product`

---

### createProduct(product)

Creates a product using a single logical operation.

**Writes**
- products
- product_prices
- product_images
- product_specs
- product_features

If any write fails, the operation must not leave partial product data.

---

### updateProduct(id, updates)

**Updates**
- products
- product_prices
- product_images
- product_specs
- product_features

Only modified fields should be updated.

---

### deleteProduct(id)

**Deletes:** products

Child tables are removed through database cascade rules.

---

## Normalized Table Responsibilities

### products

Stores product identity only.

Contains:
- name
- description
- brand_id
- category_id
- stock
- availability
- status
- timestamps

Does not own pricing, specifications, features, or images.

### product_prices

Stores:
- selling price
- sale price
- cost price
- MSRP
- supplier price
- currency
- tax
- profit

### product_images

Stores:
- image URL
- primary image
- image type
- visibility
- verification state

### product_specs

Stores:
- specification key
- specification value
- unit
- group
- display order
- visibility
- verification

### product_features

Stores:
- feature text
- feature category
- priority
- visibility
- verification

---

## Data Flow

### Read

```
Supabase
↓
Normalized Tables
↓
Repository
↓
Product Object
↓
React
```

### Write

```
React Form
↓
Product Object
↓
Repository
↓
Normalized Tables
```

---

## Rules

- React components must never perform joins.
- React components must never access Supabase directly for product data.
- All joins happen inside the repository.
- The Product interface remains stable.
- Database normalization must be invisible to the UI.
- CrewAI must use the same repository methods where applicable.
- No duplicate business logic outside the repository.

---

## Future Compatibility

This repository must support future modules without changing the Product interface.

Future modules include:
- Reviews
- Recommendations
- Bundles
- Compatibility
- Customization
- AI Shopping Assistant
- Inventory
- Suppliers

These modules will be integrated through repository extensions rather than direct frontend database access.

---

## Definition of Done

The repository implementation is complete when:

- All existing React pages function without UI redesign.
- All product reads use normalized tables.
- All product writes use normalized tables.
- Legacy columns (price, image_url, brand, category) are no longer read by the repository.
- CrewAI can write directly to normalized PIM tables.
