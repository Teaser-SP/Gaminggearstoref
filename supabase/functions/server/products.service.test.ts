/**
 * Products Module — Unit Tests
 * Tests DTO validation, slug generation, status workflow rules, and business logic.
 * Uses Deno's BDD framework (no real database connections).
 */

import { assertEquals, assertThrows, assertNotEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { describe, it } from "https://deno.land/std@0.208.0/testing/bdd.ts";
import {
  validateDTO,
  CreateProductDTOSchema,
  UpdateProductDTOSchema,
  ListProductsDTOSchema,
  CreateProductSpecDTOSchema,
  SetProductSpecsDTOSchema,
  CreateProductImageDTOSchema,
  AddProductTagsDTOSchema,
  UpdateStockDTOSchema,
  BulkUpdateStockDTOSchema,
  StatusTransitionDTOSchema,
  SoftDeleteDTOSchema,
  ProductStatus,
  VALID_STATUS_TRANSITIONS,
} from "./product.dto.ts";
import type { ProductStatusType } from "./product.dto.ts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function assertValidationError(fn: () => void, expectedField?: string): void {
  assertThrows(fn, Error, expectedField ? expectedField : "Validation failed");
}

// ─── CreateProductDTO ─────────────────────────────────────────────────────────

describe("CreateProductDTOSchema", () => {
  it("accepts minimal valid product", () => {
    const result = validateDTO(CreateProductDTOSchema, { name: "Gaming Mouse", price: 49.99 });
    assertEquals(result.name, "Gaming Mouse");
    assertEquals(result.price, 49.99);
    assertEquals(result.stockQuantity, 0);
    assertEquals(result.lowStockThreshold, 10);
    assertEquals(result.trackInventory, true);
    assertEquals(result.allowBackorder, false);
    assertEquals(result.isFeatured, false);
    assertEquals(result.displayOrder, 0);
    assertEquals(result.features, []);
  });

  it("rejects missing name", () => {
    assertValidationError(() => validateDTO(CreateProductDTOSchema, { price: 49.99 }));
  });

  it("rejects empty name", () => {
    assertValidationError(() => validateDTO(CreateProductDTOSchema, { name: "", price: 10 }));
  });

  it("rejects name longer than 200 chars", () => {
    assertValidationError(() =>
      validateDTO(CreateProductDTOSchema, { name: "A".repeat(201), price: 10 })
    );
  });

  it("rejects missing price", () => {
    assertValidationError(() => validateDTO(CreateProductDTOSchema, { name: "Mouse" }));
  });

  it("rejects negative price", () => {
    assertValidationError(() => validateDTO(CreateProductDTOSchema, { name: "Mouse", price: -1 }));
  });

  it("rejects zero price", () => {
    assertValidationError(() => validateDTO(CreateProductDTOSchema, { name: "Mouse", price: 0 }));
  });

  it("rejects negative stock", () => {
    assertValidationError(() =>
      validateDTO(CreateProductDTOSchema, { name: "Mouse", price: 10, stockQuantity: -5 })
    );
  });

  it("rejects invalid slug format", () => {
    assertValidationError(() =>
      validateDTO(CreateProductDTOSchema, { name: "Mouse", price: 10, slug: "Invalid Slug!" })
    );
  });

  it("accepts valid slug", () => {
    const result = validateDTO(CreateProductDTOSchema, { name: "Mouse", price: 10, slug: "my-mouse-v2" });
    assertEquals(result.slug, "my-mouse-v2");
  });

  it("rejects invalid categoryId (not UUID)", () => {
    assertValidationError(() =>
      validateDTO(CreateProductDTOSchema, { name: "Mouse", price: 10, categoryId: "not-a-uuid" })
    );
  });

  it("accepts valid UUIDs for categoryId and brandId", () => {
    const result = validateDTO(CreateProductDTOSchema, {
      name: "Mouse",
      price: 10,
      categoryId: "123e4567-e89b-12d3-a456-426614174000",
      brandId: "123e4567-e89b-12d3-a456-426614174001",
    });
    assertEquals(result.categoryId, "123e4567-e89b-12d3-a456-426614174000");
  });

  it("accepts full product data", () => {
    const result = validateDTO(CreateProductDTOSchema, {
      name: "Razer DeathAdder V3",
      price: 79.99,
      compareAtPrice: 99.99,
      costPrice: 35.00,
      sku: "RZR-DA-V3",
      stockQuantity: 150,
      lowStockThreshold: 20,
      trackInventory: true,
      allowBackorder: false,
      shortDescription: "Pro gaming mouse",
      warranty: "2 years",
      isFeatured: true,
      features: ["RGB lighting", "8000 DPI", "USB-C"],
      metaTitle: "Razer DeathAdder V3 — Pro Gaming Mouse",
      metaDescription: "Best gaming mouse for professionals",
    });
    assertEquals(result.sku, "RZR-DA-V3");
    assertEquals(result.compareAtPrice, 99.99);
    assertEquals(result.features.length, 3);
  });
});

// ─── UpdateProductDTO ─────────────────────────────────────────────────────────

describe("UpdateProductDTOSchema", () => {
  it("accepts empty object (all fields optional)", () => {
    const result = validateDTO(UpdateProductDTOSchema, {});
    assertEquals(Object.keys(result).length, 0);
  });

  it("accepts partial update", () => {
    const result = validateDTO(UpdateProductDTOSchema, { price: 59.99, isFeatured: true });
    assertEquals(result.price, 59.99);
    assertEquals(result.isFeatured, true);
  });

  it("rejects invalid price in update", () => {
    assertValidationError(() => validateDTO(UpdateProductDTOSchema, { price: -10 }));
  });
});

// ─── ListProductsDTO ──────────────────────────────────────────────────────────

describe("ListProductsDTOSchema", () => {
  it("provides defaults", () => {
    const result = validateDTO(ListProductsDTOSchema, {});
    assertEquals(result.page, 1);
    assertEquals(result.limit, 20);
    assertEquals(result.sortBy, "created_at");
    assertEquals(result.sortOrder, "desc");
    assertEquals(result.includeDeleted, false);
  });

  it("clamps limit to 100", () => {
    assertValidationError(() => validateDTO(ListProductsDTOSchema, { limit: 101 }));
  });

  it("rejects invalid sortBy value", () => {
    assertValidationError(() => validateDTO(ListProductsDTOSchema, { sortBy: "invalid_field" }));
  });

  it("accepts valid status filter", () => {
    const result = validateDTO(ListProductsDTOSchema, { status: "published" });
    assertEquals(result.status, "published");
  });

  it("rejects invalid status", () => {
    assertValidationError(() => validateDTO(ListProductsDTOSchema, { status: "unknown" }));
  });
});

// ─── Slug Generation ─────────────────────────────────────────────────────────

describe("slug generation", () => {
  it("converts to lowercase", () => {
    assertEquals(generateSlug("Gaming Mouse"), "gaming-mouse");
  });

  it("replaces spaces with hyphens", () => {
    assertEquals(generateSlug("  Multi Word  "), "multi-word");
  });

  it("removes special characters", () => {
    assertEquals(generateSlug("Mouse & Pad!"), "mouse-pad");
  });

  it("collapses consecutive non-alphanumerics", () => {
    assertEquals(generateSlug("USB 3.0 / Type-C"), "usb-3-0-type-c");
  });

  it("strips leading and trailing hyphens", () => {
    assertEquals(generateSlug("---Mouse---"), "mouse");
  });

  it("handles unicode by replacing with hyphen", () => {
    const slug = generateSlug("Gaming Mäuse");
    assertEquals(slug.includes("--"), false);
  });
});

// ─── ProductSpecDTO ───────────────────────────────────────────────────────────

describe("CreateProductSpecDTOSchema", () => {
  it("accepts valid spec", () => {
    const result = validateDTO(CreateProductSpecDTOSchema, {
      specKey: "DPI",
      specValue: "400 - 8000",
      specGroup: "Technical",
    });
    assertEquals(result.specKey, "DPI");
    assertEquals(result.specGroup, "Technical");
    assertEquals(result.displayOrder, 0);
  });

  it("rejects empty specKey", () => {
    assertValidationError(() => validateDTO(CreateProductSpecDTOSchema, { specKey: "", specValue: "val" }));
  });

  it("rejects empty specValue", () => {
    assertValidationError(() => validateDTO(CreateProductSpecDTOSchema, { specKey: "key", specValue: "" }));
  });

  it("rejects specKey > 100 chars", () => {
    assertValidationError(() =>
      validateDTO(CreateProductSpecDTOSchema, { specKey: "K".repeat(101), specValue: "val" })
    );
  });

  it("rejects specValue > 500 chars", () => {
    assertValidationError(() =>
      validateDTO(CreateProductSpecDTOSchema, { specKey: "key", specValue: "V".repeat(501) })
    );
  });
});

describe("SetProductSpecsDTOSchema", () => {
  it("accepts empty specs array", () => {
    const result = validateDTO(SetProductSpecsDTOSchema, { specs: [] });
    assertEquals(result.specs.length, 0);
  });

  it("rejects specs exceeding 100 items", () => {
    const specs = Array.from({ length: 101 }, (_, i) => ({
      specKey: `Key${i}`,
      specValue: `Value${i}`,
    }));
    assertValidationError(() => validateDTO(SetProductSpecsDTOSchema, { specs }));
  });
});

// ─── ProductImageDTO ──────────────────────────────────────────────────────────

describe("CreateProductImageDTOSchema", () => {
  it("accepts valid image", () => {
    const result = validateDTO(CreateProductImageDTOSchema, {
      url: "https://cdn.example.com/mouse.jpg",
    });
    assertEquals(result.isPrimary, false);
    assertEquals(result.displayOrder, 0);
  });

  it("rejects invalid URL", () => {
    assertValidationError(() =>
      validateDTO(CreateProductImageDTOSchema, { url: "not-a-url" })
    );
  });

  it("accepts image with metadata", () => {
    const result = validateDTO(CreateProductImageDTOSchema, {
      url: "https://cdn.example.com/mouse.jpg",
      altText: "Razer DeathAdder V3 side view",
      isPrimary: true,
      displayOrder: 0,
      width: 1200,
      height: 800,
      fileSize: 245760,
    });
    assertEquals(result.isPrimary, true);
    assertEquals(result.width, 1200);
  });
});

// ─── ProductTagDTO ────────────────────────────────────────────────────────────

describe("AddProductTagsDTOSchema", () => {
  it("accepts valid tags", () => {
    const result = validateDTO(AddProductTagsDTOSchema, { tags: ["gaming", "rgb", "mouse"] });
    assertEquals(result.tags.length, 3);
  });

  it("rejects empty tags array", () => {
    assertValidationError(() => validateDTO(AddProductTagsDTOSchema, { tags: [] }));
  });

  it("rejects tags exceeding 20 items", () => {
    const tags = Array.from({ length: 21 }, (_, i) => `tag${i}`);
    assertValidationError(() => validateDTO(AddProductTagsDTOSchema, { tags }));
  });

  it("rejects tag longer than 50 chars", () => {
    assertValidationError(() =>
      validateDTO(AddProductTagsDTOSchema, { tags: ["t".repeat(51)] })
    );
  });

  it("converts tags to lowercase", () => {
    const result = validateDTO(AddProductTagsDTOSchema, { tags: ["GAMING", "RGB"] });
    assertEquals(result.tags[0], "gaming");
    assertEquals(result.tags[1], "rgb");
  });
});

// ─── Stock DTOs ───────────────────────────────────────────────────────────────

describe("UpdateStockDTOSchema", () => {
  it("accepts set operation", () => {
    const result = validateDTO(UpdateStockDTOSchema, { stockQuantity: 100, operation: "set" });
    assertEquals(result.stockQuantity, 100);
    assertEquals(result.operation, "set");
  });

  it("defaults to set operation", () => {
    const result = validateDTO(UpdateStockDTOSchema, { stockQuantity: 50 });
    assertEquals(result.operation, "set");
  });

  it("accepts increase and decrease", () => {
    const inc = validateDTO(UpdateStockDTOSchema, { stockQuantity: 5, operation: "increase" });
    const dec = validateDTO(UpdateStockDTOSchema, { stockQuantity: 5, operation: "decrease" });
    assertEquals(inc.operation, "increase");
    assertEquals(dec.operation, "decrease");
  });

  it("rejects negative quantity", () => {
    assertValidationError(() => validateDTO(UpdateStockDTOSchema, { stockQuantity: -1 }));
  });

  it("rejects invalid operation", () => {
    assertValidationError(() =>
      validateDTO(UpdateStockDTOSchema, { stockQuantity: 10, operation: "multiply" })
    );
  });
});

describe("BulkUpdateStockDTOSchema", () => {
  it("rejects empty updates array", () => {
    assertValidationError(() => validateDTO(BulkUpdateStockDTOSchema, { updates: [] }));
  });

  it("rejects more than 100 items", () => {
    const updates = Array.from({ length: 101 }, (_, i) => ({
      productId: `123e4567-e89b-12d3-a456-42661417400${i % 10}`,
      stockQuantity: 10,
    }));
    assertValidationError(() => validateDTO(BulkUpdateStockDTOSchema, { updates }));
  });
});

// ─── Status Workflow ──────────────────────────────────────────────────────────

describe("VALID_STATUS_TRANSITIONS", () => {
  it("draft can only go to pending", () => {
    assertEquals(VALID_STATUS_TRANSITIONS.draft, ["pending"]);
  });

  it("pending can go to approved or draft", () => {
    assertEquals(VALID_STATUS_TRANSITIONS.pending.includes("approved"), true);
    assertEquals(VALID_STATUS_TRANSITIONS.pending.includes("draft"), true);
    assertEquals(VALID_STATUS_TRANSITIONS.pending.includes("published"), false);
  });

  it("approved can go to published or draft", () => {
    assertEquals(VALID_STATUS_TRANSITIONS.approved.includes("published"), true);
    assertEquals(VALID_STATUS_TRANSITIONS.approved.includes("draft"), true);
  });

  it("published can only go to archived", () => {
    assertEquals(VALID_STATUS_TRANSITIONS.published, ["archived"]);
  });

  it("archived can only go to draft", () => {
    assertEquals(VALID_STATUS_TRANSITIONS.archived, ["draft"]);
  });

  it("validates all status values exist in map", () => {
    for (const status of Object.values(ProductStatus)) {
      assertEquals(
        status in VALID_STATUS_TRANSITIONS,
        true,
        `Status '${status}' missing from VALID_STATUS_TRANSITIONS`
      );
    }
  });

  it("enforces full workflow path draft→pending→approved→published→archived", () => {
    const path: ProductStatusType[] = ["draft", "pending", "approved", "published", "archived"];
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      assertEquals(
        VALID_STATUS_TRANSITIONS[from].includes(to),
        true,
        `Expected ${from} → ${to} to be valid`
      );
    }
  });
});

describe("StatusTransitionDTOSchema", () => {
  it("accepts empty dto", () => {
    const result = validateDTO(StatusTransitionDTOSchema, {});
    assertEquals(result.reason, undefined);
    assertEquals(result.moderatorNotes, undefined);
  });

  it("accepts reason and notes", () => {
    const result = validateDTO(StatusTransitionDTOSchema, {
      reason: "Content verified",
      moderatorNotes: "Images approved. Pricing correct.",
    });
    assertEquals(result.reason, "Content verified");
  });

  it("rejects reason > 500 chars", () => {
    assertValidationError(() =>
      validateDTO(StatusTransitionDTOSchema, { reason: "R".repeat(501) })
    );
  });

  it("rejects moderatorNotes > 1000 chars", () => {
    assertValidationError(() =>
      validateDTO(StatusTransitionDTOSchema, { moderatorNotes: "N".repeat(1001) })
    );
  });
});

// ─── SoftDelete ───────────────────────────────────────────────────────────────

describe("SoftDeleteDTOSchema", () => {
  it("accepts empty dto", () => {
    const result = validateDTO(SoftDeleteDTOSchema, {});
    assertEquals(result.reason, undefined);
  });

  it("accepts reason", () => {
    const result = validateDTO(SoftDeleteDTOSchema, { reason: "Discontinued product" });
    assertEquals(result.reason, "Discontinued product");
  });

  it("rejects reason > 500 chars", () => {
    assertValidationError(() => validateDTO(SoftDeleteDTOSchema, { reason: "R".repeat(501) }));
  });
});

// ─── ProductStatus Enum ───────────────────────────────────────────────────────

describe("ProductStatus enum", () => {
  it("has the expected values", () => {
    assertEquals(ProductStatus.DRAFT, "draft");
    assertEquals(ProductStatus.PENDING, "pending");
    assertEquals(ProductStatus.APPROVED, "approved");
    assertEquals(ProductStatus.PUBLISHED, "published");
    assertEquals(ProductStatus.ARCHIVED, "archived");
  });

  it("has exactly 5 statuses", () => {
    assertEquals(Object.values(ProductStatus).length, 5);
  });

  it("all values are unique", () => {
    const values = Object.values(ProductStatus);
    const unique = new Set(values);
    assertEquals(unique.size, values.length);
  });
});
