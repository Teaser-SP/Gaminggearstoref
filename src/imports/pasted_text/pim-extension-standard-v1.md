# PIM Extension Standard v1.0

## Purpose

This document defines the remaining Product Information Management (PIM) entities required to complete the Gaming Gear platform.

These entities store only approved customer-facing product information.

AI research, confidence, evidence, and approval workflow remain in the AI subsystem.

---

# Tables

This standard introduces:

- product_box_contents
- product_warranties
- product_compatibility
- product_highlights

These tables extend the PIM but follow the same standard as:

- product_prices
- product_images
- product_specs
- product_features

---

# Common Standard

Every table contains:

id UUID PRIMARY KEY

product_id UUID NOT NULL

REFERENCES products(id)

ON DELETE CASCADE

display_order INTEGER DEFAULT 0

is_visible BOOLEAN DEFAULT TRUE

ai_generated BOOLEAN DEFAULT FALSE

verification_status

created_at

updated_at

updated_at is maintained through set_updated_at() trigger.

---

# product_box_contents

Represents everything included inside the retail package.

Examples

- Mouse
- USB Cable
- Receiver
- User Manual
- Warranty Card

Columns

item_name

quantity

unit

notes

---

# product_warranties

Represents warranty information.

Columns

provider

warranty_type

duration_months

region

terms_url

notes

---

# product_compatibility

Represents supported operating systems, consoles, accessories, software or hardware compatibility.

Columns

compatibility_type

compatibility_value

notes

Examples

OS → Windows

Console → PlayStation 5

Accessory → Logitech PowerPlay

Software → iCUE

---

# product_highlights

Represents marketing highlights shown to customers.

Examples

Ultra-low latency

RGB Lighting

Hot-swappable Switches

70-hour Battery

Columns

highlight_text

icon_name

---

# Verification

These tables only contain approved information.

CrewAI never writes directly here.

Workflow

Internet

↓

CrewAI

↓

AI Tables

↓

Admin Review

↓

Approved

↓

PIM

↓

Customer Website

---

# Schema Freeze

After implementing these four tables the PIM is considered complete.

Future development should focus on:

- Repository
- Admin UI
- CrewAI
- Storefront
- Reviews
- Recommendations
- Bundles
- Customization

Database redesign should be avoided.
