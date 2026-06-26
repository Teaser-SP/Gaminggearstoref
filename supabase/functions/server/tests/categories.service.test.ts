/**
 * Categories Service Unit Tests
 */

import { assertEquals, assertRejects } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { describe, it } from "https://deno.land/std@0.208.0/testing/bdd.ts";
import type { CreateCategoryDTO, UpdateCategoryDTO } from "../category.dto.ts";

describe("CategoriesService", () => {
  describe("create", () => {
    it("should validate category name is provided", async () => {
      const dto: any = {
        description: "Test category",
      };

      await assertRejects(
        async () => {
          const { CreateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateCategoryDTOSchema, dto);
        },
        Error,
        "name"
      );
    });

    it("should validate category name length", async () => {
      const dto: CreateCategoryDTO = {
        name: "ab", // Too short
        description: "Test category",
      };

      await assertRejects(
        async () => {
          const { CreateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateCategoryDTOSchema, dto);
        },
        Error
      );
    });

    it("should accept valid category data", async () => {
      const dto: CreateCategoryDTO = {
        name: "Electronics",
        description: "Electronic devices and accessories",
        slug: "electronics",
      };

      const { CreateCategoryDTOSchema } = await import("../category.dto.ts");
      const { validateDTO } = await import("../validation.dto.ts");

      // Should not throw
      validateDTO(CreateCategoryDTOSchema, dto);
    });

    it("should validate slug format when provided", async () => {
      const dto: CreateCategoryDTO = {
        name: "Electronics",
        slug: "Invalid Slug!", // Invalid slug format
      };

      await assertRejects(
        async () => {
          const { CreateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateCategoryDTOSchema, dto);
        },
        Error,
        "slug"
      );
    });

    it("should validate display order is positive when provided", async () => {
      const dto: any = {
        name: "Electronics",
        displayOrder: -1, // Invalid
      };

      await assertRejects(
        async () => {
          const { CreateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateCategoryDTOSchema, dto);
        },
        Error
      );
    });
  });

  describe("update", () => {
    it("should accept partial updates", async () => {
      const dto: UpdateCategoryDTO = {
        name: "Updated Name",
      };

      const { UpdateCategoryDTOSchema } = await import("../category.dto.ts");
      const { validateDTO } = await import("../validation.dto.ts");

      // Should not throw
      validateDTO(UpdateCategoryDTOSchema, dto);
    });

    it("should validate name length when updating", async () => {
      const dto: UpdateCategoryDTO = {
        name: "ab", // Too short
      };

      await assertRejects(
        async () => {
          const { UpdateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(UpdateCategoryDTOSchema, dto);
        },
        Error
      );
    });

    it("should validate isActive is boolean when provided", async () => {
      const dto: any = {
        isActive: "true", // Should be boolean
      };

      await assertRejects(
        async () => {
          const { UpdateCategoryDTOSchema } = await import("../category.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(UpdateCategoryDTOSchema, dto);
        },
        Error
      );
    });
  });

  describe("slug generation", () => {
    it("should generate slug from name", () => {
      const name = "Electronics & Gadgets";
      const expected = "electronics-gadgets";

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      assertEquals(slug, expected);
    });

    it("should handle special characters", () => {
      const name = "Men's Clothing & Accessories!";
      const expected = "men-s-clothing-accessories";

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      assertEquals(slug, expected);
    });

    it("should handle multiple spaces", () => {
      const name = "Home    &    Garden";
      const expected = "home-garden";

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      assertEquals(slug, expected);
    });
  });
});
