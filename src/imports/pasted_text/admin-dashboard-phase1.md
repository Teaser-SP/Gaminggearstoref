I want to start Phase 1 of a complete Admin Dashboard redesign.

IMPORTANT

This is NOT a UI beautification task.

This is an architecture cleanup.

The goal is to simplify the admin, remove obsolete features, and prepare it for the AI-powered catalog workflow.

Do NOT implement everything at once.

First audit every existing admin page and then perform ONLY Phase 1.

====================================================

PROJECT

Gaming Gear Platform

React
Tailwind CSS
Supabase
AI Catalog Research Engine

====================================================

PRIMARY GOAL

Before adding new functionality:

• remove obsolete UI
• remove duplicated UI
• remove unused components
• remove confusing workflows
• simplify navigation
• prepare the application for AI-first catalog management

Less UI is better than more UI.

====================================================

PHASE 1 ONLY

Do NOT build new business features.

Do NOT redesign visual styling.

Focus only on structure.

====================================================

STEP 1

Audit every current admin page.

Mark each section as

KEEP

UPDATE

MERGE

REMOVE

Explain every decision.

====================================================

STEP 2

Remove obsolete components.

Examples include

• duplicated category health widgets

• duplicate verification pages

• outdated localStorage functionality

• unnecessary shortcut buttons

• legacy repair flows

• unused statistics

• unused filters

• placeholder cards

• hardcoded demo data

Anything that no longer supports the current AI workflow should be removed.

====================================================

STEP 3

Reorganize navigation.

Create grouped navigation.

Catalog

• Products
• Categories

AI Operations

• AI Operations
• Manual Repair
• AI Repair (future)

Commerce

• Orders
• Coupons

Users

• Users

System

• Database
• Logs
• Security
• Settings
• Calendar
• Emails

Analytics

• Analytics

Hide future modules until implemented.

Do not show empty pages.

====================================================

STEP 4

Dashboard Overview

Keep existing business KPIs.

Add AI KPIs.

Products Verified

Products Needing Review

Average Confidence

Pending Repairs

Keep the dashboard clean.

Do not overload it.

====================================================

STEP 5

Products Page

Replace the card layout with a professional data table.

Columns

Product

Brand

Category

Verification Status

Confidence

Issues

Last Updated

Actions

Support

Bulk Selection

Bulk Repair

Bulk Verify

Bulk Export

====================================================

STEP 6

Product Editor

Replace the existing flat edit modal.

Create a tabbed editor.

Tabs

General

Images

Specifications

Features

Descriptions

AI Verification

Sources

History

Raw AI Data

Do not implement every tab yet.

Only build the structure.

====================================================

STEP 7

AI Verification

This becomes the primary quality section.

Display

Verification Status

Confidence

Evidence Coverage

High Tier Sources

Model Match

Review Required

QA Issues

Last AI Run

Repair Attempts

Buttons

Run AI Again

Approve

Mark Reviewed

Reject

====================================================

STEP 8

Sources

Display

Domain

Source Type

Reliability Tier

Confidence

URL

Evidence Quote

Evidence Count

Last Crawl

Open Source

====================================================

STEP 9

Specifications

Prepare for dynamic specifications.

Never hardcode fields.

Render specification groups dynamically.

Performance

Connectivity

Physical

Power

Compatibility

Warranty

Dimensions

Other

Groups should automatically adapt to category definitions.

====================================================

STEP 10

Cleanup

Remove every

Unknown

N/A

Placeholder

Empty

Unused

Duplicate

Hardcoded

Legacy

component that no longer provides value.

The UI should never display meaningless fields.

If data is unavailable, simply hide that section.

====================================================

IMPORTANT

Do NOT touch Supabase yet.

Do NOT modify the AI workflow.

Do NOT change the database schema.

Do NOT add new backend functionality.

This phase is only about cleaning and restructuring the frontend.

After completing Phase 1, provide:

1. Everything removed.
2. Everything merged.
3. Everything renamed.
4. New component hierarchy.
5. New page hierarchy.
6. Components that should later connect to Supabase.
7. Components that should later connect to the AI Research Engine.

The result should be a clean, scalable enterprise admin interface focused on AI-assisted catalog management rather than a traditional e-commerce dashboard.