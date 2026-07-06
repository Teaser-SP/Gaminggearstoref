-- ============================================================
-- Migration: 020_create_pricing_tables.sql
-- Module    : Commerce Pricing
-- Purpose   : Create normalized pricing tables
-- Author    : Gaming Gear Platform
-- ============================================================

BEGIN;

-- ============================================================
-- PRODUCT PRICES
-- Internal pricing used by the store
-- ============================================================

CREATE TABLE IF NOT EXISTS public.product_prices (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id)
        ON DELETE CASCADE,

    cost_price NUMERIC(12,2),

    selling_price NUMERIC(12,2) NOT NULL,

    sale_price NUMERIC(12,2),

    msrp NUMERIC(12,2),

    supplier_price NUMERIC(12,2),

    profit_amount NUMERIC(12,2),

    profit_margin NUMERIC(6,2),

    tax_rate NUMERIC(6,2),

    currency_code CHAR(3) NOT NULL DEFAULT 'USD',

    is_on_sale BOOLEAN NOT NULL DEFAULT FALSE,

    sale_start_at TIMESTAMPTZ,

    sale_end_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_product_prices_product
        UNIQUE(product_id)

);

-- ============================================================
-- MARKET PRICES
-- External competitor / marketplace pricing
-- ============================================================

CREATE TABLE IF NOT EXISTS public.market_prices (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id)
        ON DELETE CASCADE,

    marketplace_name TEXT NOT NULL,

    marketplace_url TEXT,

    country_code CHAR(2),

    currency_code CHAR(3) NOT NULL,

    listed_price NUMERIC(12,2),

    sale_price NUMERIC(12,2),

    shipping_cost NUMERIC(12,2),

    availability TEXT,

    scraped_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

-- ============================================================
-- EXCHANGE RATES
-- Currency conversion reference
-- ============================================================

CREATE TABLE IF NOT EXISTS public.exchange_rates (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    base_currency CHAR(3) NOT NULL,

    target_currency CHAR(3) NOT NULL,

    exchange_rate NUMERIC(18,8) NOT NULL,

    provider TEXT,

    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_exchange_pair
        UNIQUE(base_currency, target_currency)

);

COMMIT;
