I want to implement Phase 2.

Focus ONLY on the Product Detail Editor.

Do NOT modify any other pages.

Do NOT redesign the overall application.

The Product Detail Editor will become the single source of truth for every product in the system.

It must support both manual editing and AI-generated catalog data.

====================================================

OBJECTIVE

Redesign the Product Detail Editor into an enterprise Product Information Management (PIM) interface similar to Akeneo, Pimcore, Shopify Plus, or Salsify.

The page should comfortably manage products containing 50+ specifications, multiple images, AI metadata, verification history, and evidence sources.

====================================================

LAYOUT

Create a full-page Product Detail Editor.

Top Header

Back Button

Product Name

Brand

Category

Verification Badge

Confidence Badge

Last AI Research Date

Save

Cancel

Run AI Again

Approve

Reject

====================================================

LEFT SIDEBAR

Vertical navigation tabs.

General

Images

Specifications

Features

Descriptions

AI Verification

Sources

History

Raw AI Data

====================================================

GENERAL TAB

Display

Product Name

Brand

Category

SKU

Price

Sale Price

Stock

Visibility

Created Date

Updated Date

Status

All fields editable where appropriate.

====================================================

IMAGES TAB

Professional image manager.

Display

Primary Image

Gallery

Image Classification

Image Source

Verification Status

Image Resolution

Image Type

Support

Upload

Replace

Delete

Reorder

Set Primary

Future support for image angle detection.

Expected image classifications include

Primary

Front

Rear

Top

Bottom

Side

Packaging

Lifestyle

RGB On

RGB Off

Accessories

Manual

Unknown

====================================================

SPECIFICATIONS TAB

This page must be completely dynamic.

Never hardcode specification fields.

Render specification groups dynamically.

Possible groups include

Performance

Connectivity

Power

Physical

Dimensions

Compatibility

Warranty

Package Contents

Other

Every specification should support

Field Name

Value

Unit

Evidence Status

Manual Override

Edit

Delete

Add Specification

Highlight AI-generated values differently from manually edited values.

====================================================

FEATURES TAB

Display ordered feature list.

Each feature should show

Feature Text

AI Generated

Manual

Evidence Available

Confidence

Allow

Drag Reorder

Add

Edit

Delete

Approve

Reject

====================================================

DESCRIPTIONS TAB

Display

Short Description

Long Description

Character Count

AI Generated Badge

Last Modified

Last Reviewed

Allow

Edit

Regenerate

Approve

Reject

====================================================

AI VERIFICATION TAB

This is the most important page.

Display

Verification Status

Confidence Score

Evidence Coverage

Model Match

Manufacturer Confirmed

Support Confirmed

High Tier Sources

Review Required

Repair Attempts

Research Date

Prompt Version

AI Engine Version

QA Summary

Issues Found

Critical Issues

Major Issues

Minor Issues

Show severity badges.

Buttons

Run AI Again

Approve

Reject

Mark Reviewed

====================================================

SOURCES TAB

Display every evidence source.

Columns

Source Type

Domain

Reliability Tier

Confidence

Verification Status

Evidence Count

Supporting Quote

Page URL

Last Crawl

Open Source

Filter

Manufacturer

Support

Manual

Retailer

Review

Community

====================================================

HISTORY TAB

Timeline view.

Display

Created

Edited

Manual Changes

AI Research Runs

Verification Events

Approvals

Rejections

Repair Attempts

Show timestamps and user.

====================================================

RAW AI DATA TAB

Developer-focused page.

Display read-only structured JSON.

Sections

EvidenceGraph

Category Intelligence

QA Output

Latest ProductResearchResult

Previous ProductResearchResult

Prompt Version

AI Engine Version

Raw Research Metadata

Allow

Copy JSON

Expand

Collapse

Search

Syntax Highlighting

This page is for debugging the AI pipeline.

====================================================

RIGHT SIDEBAR

Sticky summary panel.

Display

Primary Image

Verification Status

Confidence

Issues Count

Specifications Count

Features Count

Images Count

Evidence Sources

High Tier Sources

Research Date

Quick Actions

Run AI

Approve

Reject

Export JSON

====================================================

DESIGN

Enterprise SaaS.

Professional.

Dense information.

Minimal whitespace.

Optimized for productivity.

Dark mode.

Responsive.

Designed for managing catalogs containing over 10,000 products.

====================================================

IMPORTANT

Do NOT implement backend logic.

Do NOT connect Supabase.

Do NOT connect CrewAI.

Create the complete frontend structure only.

Use placeholder data where necessary.

After implementation, provide:

1. New component hierarchy.
2. Props expected by each component.
3. Suggested mapping to Supabase tables.
4. Suggested mapping to CrewAI ProductResearchResult JSON.
5. Fields that should remain editable.
6. Fields that should remain read-only.