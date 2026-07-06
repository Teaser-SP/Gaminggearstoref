# Gaming Gear Platform
# Database Master Schema v1.0

Status: Active

Version: 1.0

Last Updated: July 2026

---

# Purpose

This document is the master reference for the Gaming Gear database.

It documents:

- Every database module
- Table ownership
- Relationships
- Responsibilities
- Frontend usage
- Admin usage
- AI usage
- Freeze status
- Future expansion

This document is the authoritative source for all future development.

---

# Database Philosophy

The platform is divided into independent business domains.

Each domain owns its own tables.

Domains communicate through foreign keys rather than duplicated data.

---

# Module Overview

Gaming Gear Platform

├── Catalog

├── Product Information Management (PIM)

├── AI Research & Approval

├── Commerce

├── User Accounts

├── Inventory

├── Analytics (Future)

├── Reviews (Future)

├── Recommendations (Future)

├── Bundles (Future)

├── Customization (Future)

---

# Catalog Module

Purpose

Defines the identity of every product.

Tables

products

brands

categories

Status

Frozen

Owner

Catalog System

Referenced By

Every other module.

---

# Product Information Management (PIM)

Purpose

Stores all approved customer-facing product information.

Tables

product_prices

product_images

product_specs

product_features

product_box_contents

product_warranties

product_compatibility

product_highlights

Status

Frozen

Owner

PIM

Frontend

✓ Product Page

✓ Shop

✓ Search

✓ Product Cards

✓ Comparison

Admin

✓ Product Editor

✓ PIM Dashboard

CrewAI

Never writes directly.

Only Admin-approved data reaches the PIM.

---

# AI Research Module

Purpose

Collects and verifies information from the Internet.

Tables

ai_jobs

ai_research_runs

ai_field_verifications

ai_repair_proposals

product_repair_log

Status

Stable

Owner

CrewAI

Frontend

None

Admin

AI Operations Dashboard

Workflow

Internet

↓

CrewAI

↓

AI Tables

↓

Admin Review

↓

Publish

↓

PIM

---

# Commerce Module

Purpose

Handles customer purchases.

Tables

orders

order_items

Status

Stable

Owner

Commerce

Frontend

Checkout

Order History

Tracking

Admin

Order Management

Inventory

---

# User Module

Purpose

Stores customer accounts.

Tables

profiles

addresses

wishlists (future)

Status

Stable

Owner

Authentication

---

# Inventory Module

Purpose

Tracks sellable inventory.

Current

products.stock

Future

inventory_locations

warehouse_stock

supplier_stock

Status

Expandable

---

# Product Relationship

products

│

├── brands

├── categories

│

├── product_prices

├── product_images

├── product_specs

├── product_features

├── product_box_contents

├── product_warranties

├── product_compatibility

└── product_highlights

---

# AI Workflow

Internet

↓

CrewAI

↓

Research

↓

Verification

↓

Repair Proposal

↓

Admin Approval

↓

Publish

↓

PIM

↓

Customer Website

---

# Admin Responsibilities

Catalog

Create products

Brands

Categories

PIM

Prices

Images

Specifications

Features

Compatibility

Warranty

Highlights

Box Contents

AI

Approve

Reject

Repair

Publish

Commerce

Orders

Inventory

Customers

---

# Customer Experience

Customer never sees:

AI confidence

Evidence

Research

Approval history

Repair history

Source URLs

Crew versions

Customer only sees:

Price

Images

Specifications

Features

Compatibility

Warranty

Highlights

Reviews (future)

Recommendations (future)

---

# Freeze Policy

Frozen Modules

Catalog

PIM

Stable Modules

AI

Commerce

Expandable Modules

Analytics

Reviews

Recommendations

Bundles

Customization

Support

Returns

Affiliate

Price History

Inventory

---

# Future Modules

Reviews

Customer Ratings

Review Images

Review Votes

Questions & Answers

Product Comparison

Recommendation Engine

Bundles

Gaming Setups

Customization

Affiliate Products

Returns

Support Tickets

Wishlist

Recently Viewed

Price History

Notification System

---

# Development Order

Phase 1

Repository Layer

Phase 2

Admin PIM

Phase 3

CrewAI Integration

Phase 4

Storefront

Phase 5

Recommendation Engine

Phase 6

Bundles

Phase 7

Customization

Phase 8

Reviews

Phase 9

Analytics

---

# Repository Policy

The repository layer is the only component allowed to communicate with Supabase.

Frontend components must never access database tables directly.

Every read/write operation must pass through the repository.

---

# CrewAI Policy

CrewAI never writes directly into the PIM.

CrewAI writes only to AI tables.

Publishing to the PIM requires explicit admin approval.

---

# Version History

Version 1.0

Initial enterprise database architecture.

Catalog frozen.

PIM frozen.

Ready for implementation.
