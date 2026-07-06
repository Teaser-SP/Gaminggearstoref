# Product Repository v1.0

Status: Active

Version: 1.0

Owner: Repository Layer

Depends On:

- products
- brands
- categories
- product_prices
- product_images
- product_specs
- product_features
- product_box_contents
- product_warranties
- product_compatibility
- product_highlights

---

# Purpose

The Product Repository is the only component responsible for reading and writing product information.

It hides the normalized database structure from the frontend.

Frontend components must never know which tables exist.

---

# Responsibilities

The repository shall:

- Read products from normalized tables
- Assemble a complete Product object
- Split writes into the appropriate child tables
- Validate inputs
- Handle database errors
- Log failures
- Return frontend-friendly DTOs

The repository shall NOT:

- Perform UI formatting
- Perform business decisions
- Call CrewAI
- Write directly to AI tables

---

# Public API

The repository exposes:

getProducts()

getProduct(id)

createProduct(product)

updateProduct(id, product)

deleteProduct(id)

cloneProduct(id)

duplicateProduct(id)

publishProduct(id)

archiveProduct(id)

Future:

searchProducts()

compareProducts()

recommendProducts()

---

# Product DTO

The repository returns a fully assembled Product object.

Product

id

name

slug

brand

category

description

status

visibility

price

salePrice

currency

stock

available

rating

images[]

specifications{}

features[]

boxContents[]

warranties[]

compatibility[]

highlights[]

createdAt

updatedAt

---

# Read Strategy

getProducts()

1.

Read products

↓

2.

Read prices

↓

3.

Read images

↓

4.

Read specifications

↓

5.

Read features

↓

6.

Read box contents

↓

7.

Read warranties

↓

8.

Read compatibility

↓

9.

Read highlights

↓

10.

Assemble Product DTO

↓

Return Product[]

---

# Single Product Strategy

getProduct(id)

Same strategy as getProducts()

Only filtered by Product ID.

Never reads legacy columns.

---

# Create Strategy

createProduct()

Step 1

Insert products

↓

Step 2

Insert price

↓

Step 3

Insert images

↓

Step 4

Insert specs

↓

Step 5

Insert features

↓

Step 6

Insert box contents

↓

Step 7

Insert warranties

↓

Step 8

Insert compatibility

↓

Step 9

Insert highlights

↓

Return Product DTO

If any step fails

Rollback

Return error

---

# Update Strategy

Update only the tables affected.

Example

Changing price

↓

Update product_prices

Changing specifications

↓

Replace affected rows in product_specs

Changing images

↓

Update product_images

Never update unrelated tables.

---

# Delete Strategy

Delete product

↓

ON DELETE CASCADE

Automatically removes child records.

Repository performs only one delete.

---

# Mapping Rules

brand_id

↓

brands.name

category_id

↓

categories.name

product_prices

↓

price fields

product_images

↓

images[]

product_specs

↓

specifications{}

product_features

↓

features[]

product_box_contents

↓

boxContents[]

product_warranties

↓

warranties[]

product_compatibility

↓

compatibility[]

product_highlights

↓

highlights[]

---

# Error Handling

Every repository method returns

Success

or

RepositoryError

RepositoryError

message

code

table

operation

details

No raw Supabase errors should leak into UI components.

---

# Logging

Every failed database operation is logged.

Log

Repository

Operation

Table

Product ID

Timestamp

Error

---

# Transactions

Multi-table writes should be atomic.

Preferred implementation:

Supabase Edge Function

Fallback:

Sequential writes with rollback.

---

# Performance

Current implementation

Multiple parallel queries

Future

Database View

or

RPC

without changing the public repository API.

---

# Caching

Future

Repository-level cache.

Frontend never manages caching directly.

---

# Security

Repository is the only database access layer.

UI Components

↓

Repository

↓

Supabase

No component should perform fetch() directly against database tables.

---

# CrewAI Integration

CrewAI never calls Product Repository directly.

Workflow

CrewAI

↓

AI Tables

↓

Admin Approval

↓

Repository Publish

↓

PIM

---

# Testing

Every public method must have tests for:

Success

Validation failure

Missing product

Foreign key violation

Database failure

Rollback

---

# Future Extensions

Repository may later expose:

findRelatedProducts()

findAccessories()

findBundles()

findGamingSetups()

findReplacementParts()

recommendUpgrades()

without changing existing APIs.

---

# Version History

Version 1.0

Initial repository contract based on the frozen PIM schema.