# Product Information Management (PIM) Standard v1.0

## Purpose

This document defines the standard that every Product Information Management (PIM) table must follow.

It applies to:

- product_prices
- product_images
- product_specs
- product_features
- product_box_contents
- product_warranties
- product_compatibility
- product_highlights

This standard is frozen after implementation.

---

# PIM Philosophy

The PIM contains only customer-facing product information.

The PIM NEVER stores:

- AI evidence
- research history
- confidence calculations
- source URLs
- CrewAI metadata
- approval workflow
- repair history

Those belong to the AI subsystem.

The PIM stores only approved business data.

---

# Standard Primary Key

Every PIM child table must contain:

id UUID PRIMARY KEY DEFAULT gen_random_uuid()

---

# Standard Foreign Key

Every PIM child table must contain:

product_id UUID NOT NULL

REFERENCES products(id)

ON DELETE CASCADE

---

# Standard Timestamps

Every table contains:

created_at TIMESTAMPTZ DEFAULT now()

updated_at TIMESTAMPTZ DEFAULT now()

updated_at should automatically update whenever the row changes.

---

# Visibility

Customer visibility is controlled through:

is_visible BOOLEAN NOT NULL DEFAULT TRUE

Hidden rows remain in the database.

---

# Verification Status

Every customer-facing child table must contain:

verification_status

Allowed values:

- pending
- verified
- approved
- rejected
- superseded
- archived

Implemented using a CHECK constraint.

---

# AI Generated

Every child table must contain:

ai_generated BOOLEAN NOT NULL DEFAULT FALSE

Purpose:

Only indicates whether the value originally came from AI.

No additional AI metadata belongs inside PIM.

---

# Display Order

Every multi-row table should support:

display_order INTEGER DEFAULT 0

Exceptions:

Tables representing one-to-one relationships (such as product_prices) may omit this field unless multiple records are intentionally supported.

---

# Index Standard

Every table must include:

INDEX(product_id)

Additional indexes may be added for:

display_order

verification_status

business-specific lookups

---

# Naming Standard

All database objects use:

snake_case

Examples:

product_images

product_specs

feature_text

display_order

verification_status

---

# Business Data Only

PIM tables contain only approved product information.

AI metadata remains exclusively inside:

- ai_jobs
- ai_research_runs
- ai_field_verifications
- ai_repair_proposals
- product_repair_log

---

# Approval Workflow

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

Only approved data is copied into the PIM.

---

# Schema Freeze

After implementing this standard:

The PIM schema is considered Version 1.0.

Future work should focus on:

- UI
- Repository
- CrewAI
- Search
- Recommendations
- Reviews
- Inventory

Database redesign should be avoided unless required by a major platform feature.
