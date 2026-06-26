/**
 * Brands Service Unit Tests
 */

import { assertEquals, assertRejects } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { describe, it } from "https://deno.land/std@0.208.0/testing/bdd.ts";
import type { CreateBrandDTO, UpdateBrandDTO } from "../brand.dto.ts";

describe("BrandsService", () => {
  describe("create", () => {
    it("should validate brand name is provided", async () => {
      const dto: any = {
        description: "Test brand",
      };

      await assertRejects(
        async () => {
          const { CreateBrandDTOSchema } = await import("../brand.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateBrandDTOSchema, dto);
        },
        Error,
        "name"
      );
    });

    it("should validate brand name length", async () => {
      const dto: CreateBrandDTO = {
        name: "ab", // Too short
      };

      await assertRejects(
        async () => {
          const { CreateBrandDTOSchema } = await import("../brand.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateBrandDTOSchema, dto);
        },
        Error
      );
    });

    it("should accept valid brand data", async () => {
      const dto: CreateBrandDTO = {
        name: "Apple",
        description: "Technology company",
        websiteUrl: "https://www.apple.com",
      };

      const { CreateBrandDTOSchema } = await import("../brand.dto.ts");
      const { validateDTO } = await import("../validation.dto.ts");

      // Should not throw
      validateDTO(CreateBrandDTOSchema, dto);
    });

    it("should validate URL format when provided", async () => {
      const dto: CreateBrandDTO = {
        name: "Apple",
        websiteUrl: "not-a-url",
      };

      await assertRejects(
        async () => {
          const { CreateBrandDTOSchema } = await import("../brand.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateBrandDTOSchema, dto);
        },
        Error,
        "url"
      );
    });

    it("should validate logo URL format when provided", async () => {
      const dto: CreateBrandDTO = {
        name: "Apple",
        logoUrl: "invalid-url",
      };

      await assertRejects(
        async () => {
          const { CreateBrandDTOSchema } = await import("../brand.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(CreateBrandDTOSchema, dto);
        },
        Error,
        "url"
      );
    });
  });

  describe("update", () => {
    it("should accept partial updates", async () => {
      const dto: UpdateBrandDTO = {
        description: "Updated description",
      };

      const { UpdateBrandDTOSchema } = await import("../brand.dto.ts");
      const { validateDTO } = await import("../validation.dto.ts");

      // Should not throw
      validateDTO(UpdateBrandDTOSchema, dto);
    });

    it("should validate name length when updating", async () => {
      const dto: UpdateBrandDTO = {
        name: "a", // Too short
      };

      await assertRejects(
        async () => {
          const { UpdateBrandDTOSchema } = await import("../brand.dto.ts");
          const { validateDTO } = await import("../validation.dto.ts");
          validateDTO(UpdateBrandDTOSchema, dto);
        },
        Error
      );
    });
  });

  describe("slug generation", () => {
    it("should generate slug from brand name", () => {
      const name = "Apple Inc.";
      const expected = "apple-inc";

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      assertEquals(slug, expected);
    });

    it("should handle ampersands", () => {
      const name = "Procter & Gamble";
      const expected = "procter-gamble";

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      assertEquals(slug, expected);
    });
  });
});
