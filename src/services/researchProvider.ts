/**
 * researchProvider — single integration point for AI-powered product research.
 *
 * ─── Architecture ────────────────────────────────────────────────────────────
 *
 * The ResearchProvider interface defines the contract that every research
 * backend must satisfy. The rest of the application (aiWorkerService,
 * tests, CLI scripts) programs against this interface, never against a
 * concrete implementation.
 *
 * Currently active: MockResearchProvider
 *   Returns deterministic, plausible research output so the full pipeline
 *   (job lifecycle, DB writes, UI updates, confidence scoring) can be
 *   exercised without any external service.
 *
 * Planned: CrewAIResearchProvider
 *   Will implement the same interface by invoking a CrewAI agent that
 *   performs web search, page fetch, and structured extraction.
 *   To activate: replace the last line of this file — nothing else changes.
 *
 * ─── Extension guide ─────────────────────────────────────────────────────────
 *
 * 1. Create a class implementing ResearchProvider.
 * 2. Replace the export at the bottom with your class instance.
 * 3. Done. No other file needs to change.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Domain types ─────────────────────────────────────────────────────────────

/**
 * Input to every research call.
 * Carries enough context for any provider to locate the product without
 * additional DB queries.
 */
export interface ProductResearchInput {
  /** Supabase UUID — used to read the current product row and write results. */
  productId:  string;
  /** Human-readable product name used as the primary search query. */
  name:       string;
  /** Brand name narrows the search and biases toward manufacturer pages. */
  brand:      string | null;
  /** Category name enables category-specific spec validation. */
  category:   string | null;
}

/**
 * Structured output every provider must return.
 *
 * Field semantics are intentionally narrow so the handler can apply the
 * result to the database without interpreting it. Providers must not return
 * partial objects — use null / empty arrays for absent data.
 */
export interface ProductResearchResult {
  /** Canonical URL of the official product page that was consulted. */
  sourceUrl:    string | null;
  /** Hostname extracted from sourceUrl (e.g. "razer.com"). */
  sourceDomain: string | null;

  /** Cleaned product description sourced from the official page. */
  description:  string | null;

  /**
   * Absolute image URLs from the manufacturer CDN, ordered by relevance.
   * First element becomes the primary product image.
   * Providers should deduplicate and validate URLs before returning.
   */
  images:   string[];

  /**
   * Key–value technical specifications extracted from the product page.
   * Keys are human-readable spec names (e.g. "Sensor", "DPI Range").
   * Values are the raw string values as found on the page.
   * Providers must NOT include marketing copy as spec values.
   */
  specs:    Record<string, string>;

  /**
   * 4–8 plain-text product highlights / feature bullets.
   * No markdown, no URLs, no bullet symbols.
   */
  features: string[];

  /**
   * Per-dimension confidence scores (0–100) reflecting how reliable each
   * piece of extracted data is. The handler aggregates these into the
   * JobResult.confidence that drives verification_status.
   */
  confidence: {
    image:       number;
    spec:        number;
    description: number;
    source:      number;
    feature:     number;
  };

  /**
   * Non-fatal anomalies the provider wants the handler to surface.
   * Examples: "Source page was a third-party retailer, not manufacturer",
   *           "2 spec values contained markdown links and were stripped".
   */
  warnings: string[];

  /**
   * Whether the provider recommends holding this result for human review
   * before it is applied to the live catalog.
   */
  reviewRequired: boolean;
}

// ─── Provider interface ───────────────────────────────────────────────────────

/**
 * Every research backend implements this interface.
 * The handler in aiWorkerService calls only these two methods.
 */
export interface ResearchProvider {
  /**
   * Human-readable provider name included in job audit logs.
   * Examples: "mock", "crewai-v1", "openai-browse".
   */
  readonly name: string;

  /**
   * Research a single product and return structured data.
   * Must resolve (never reject) — surface errors via warnings and low confidence.
   */
  researchProduct(input: ProductResearchInput): Promise<ProductResearchResult>;
}

// ─── MockResearchProvider ─────────────────────────────────────────────────────

/**
 * Placeholder provider.
 *
 * Returns deterministic, plausible output for any product without making
 * any network calls. The response shape is identical to what the real
 * CrewAI provider will return so the entire pipeline can be validated now.
 *
 * Behaviour:
 *   - Simulates ~300 ms of "research" latency.
 *   - Confidence scores are fixed at realistic mid-tier values.
 *   - Source URL and domain are synthetic but structurally valid.
 *   - Specs and features are generic but correctly typed.
 *
 * Replace this with CrewAIResearchProvider when ready. No other file changes.
 */
class MockResearchProvider implements ResearchProvider {
  readonly name = 'mock';

  async researchProduct(input: ProductResearchInput): Promise<ProductResearchResult> {
    // Simulate network / agent latency so the progress bar advances realistically.
    await new Promise<void>(r => setTimeout(r, 300));

    const brandSlug  = (input.brand    ?? 'brand').toLowerCase().replace(/\s+/g, '');
    const productSlug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-');
    const syntheticUrl = `https://www.${brandSlug}.com/products/${productSlug}`;

    return {
      sourceUrl:    syntheticUrl,
      sourceDomain: `${brandSlug}.com`,

      description:
        `The ${input.name} is a ${input.category ?? 'gaming'} product from ` +
        `${input.brand ?? 'the manufacturer'} designed for competitive performance. ` +
        `This is a placeholder description generated by the mock research provider. ` +
        `It will be replaced by real manufacturer copy when the AI provider is connected.`,

      images: [
        `https://cdn.${brandSlug}.com/products/${productSlug}/hero.jpg`,
        `https://cdn.${brandSlug}.com/products/${productSlug}/angle.jpg`,
        `https://cdn.${brandSlug}.com/products/${productSlug}/detail.jpg`,
      ],

      specs: {
        'Connection':   'Wired / Wireless',
        'Connectivity': 'USB-A, USB-C',
        'Dimensions':   '— (mock)',
        'Weight':       '— (mock)',
        'Warranty':     '2 years',
      },

      features: [
        `High-performance ${input.category ?? 'gaming'} hardware`,
        `Compatible with Windows, macOS, and major consoles`,
        `Ergonomic design for extended use`,
        `Durable construction with quality materials`,
        `Manufacturer warranty included`,
      ],

      confidence: {
        image:       55,   // synthetic CDN URLs won't resolve — intentionally low
        spec:        40,   // generic specs — intentionally low to trigger review
        description: 45,   // placeholder text — intentionally low
        source:      70,   // URL is plausible but unverified
        feature:     50,
      },

      warnings: [
        'Mock provider active — all data is synthetic and should not be applied to production.',
        'Replace MockResearchProvider with a real implementation before going live.',
      ],

      reviewRequired: true,   // always flag mock output for human review
    };
  }
}

// ─── Active provider ──────────────────────────────────────────────────────────
//
// This is the only line that changes when a real provider is ready:
//
//   import { CrewAIResearchProvider } from './providers/crewaiResearchProvider';
//   export const researchProvider: ResearchProvider = new CrewAIResearchProvider();
//
// ─────────────────────────────────────────────────────────────────────────────

export const researchProvider: ResearchProvider = new MockResearchProvider();
