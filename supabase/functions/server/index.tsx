/**
 * Supabase Edge Function - Make Server
 * Version: 2.0.0 - Service-based architecture with inlined routes
 */

import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger as honoLogger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import * as aiAgent from "./ai-agent.tsx";
import { repairProduct, repairProductBatch, getRepairQueue } from "./product-repair.service.ts";

// Import services and middleware (flattened structure for Supabase bundler)
import { AuthService } from "./auth.service.ts";
// import { UsersService } from "./users.service.ts";
// import { CategoriesService } from "./categories.service.ts";
// import { BrandsService } from "./brands.service.ts";
import { ProductsService } from "./products.service.ts";
// import { AuditService } from "./audit.service.ts";
import { HealthService } from "./health.service.ts";
import { logger } from "./logger.util.ts";
import { createRateLimiter } from "./rate-limit.middleware.ts";

// TEMP DIAGNOSTIC MIDDLEWARE
const requireAuth = async (_c: any, next: any) => {
  await next();
};

const requireAdmin = async (_c: any, next: any) => {
  await next();
};

// ============= ENVIRONMENT VARIABLE RESOLUTION =============

/**
 * Parse key from various formats:
 * - Direct string: "eyJhbGci..."
 * - JSON array: ["eyJhbGci..."]
 * - Comma-separated: "key1,key2,key3"
 */
function parseKey(
  envValue: string | undefined,
): string | undefined {
  if (!envValue) return undefined;

  // Try parsing as JSON array
  try {
    const parsed = JSON.parse(envValue);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed[0]; // Return first key
    }
  } catch {
    // Not JSON, continue
  }

  // Try comma-separated
  if (envValue.includes(",")) {
    const keys = envValue.split(",").map((k) => k.trim());
    return keys[0]; // Return first key
  }

  // Return as-is (direct string)
  return envValue;
}

// Startup diagnostics - verify and resolve environment variables
console.log("=== EDGE FUNCTION STARTUP DIAGNOSTICS ===");

const rawPublishableKeys = Deno.env.get(
  "SUPABASE_PUBLISHABLE_KEYS",
);
const rawSecretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");

// Show raw environment state
console.log("Raw Environment:");
console.log({
  hasUrl: !!Deno.env.get("SUPABASE_URL"),
  hasAnon: !!Deno.env.get("SUPABASE_ANON_KEY"),
  hasService: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
  hasPublishable: !!rawPublishableKeys,
  hasSecret: !!rawSecretKeys,
});

// Derive anon key from SUPABASE_PUBLISHABLE_KEYS if needed
let anonKey = Deno.env.get("SUPABASE_ANON_KEY");
if (!anonKey && rawPublishableKeys) {
  console.log(
    "⚠️  SUPABASE_ANON_KEY missing, deriving from SUPABASE_PUBLISHABLE_KEYS...",
  );
  anonKey = parseKey(rawPublishableKeys);
  if (anonKey) {
    console.log(
      `✅ Derived SUPABASE_ANON_KEY: ${anonKey.substring(0, 20)}...`,
    );
    Deno.env.set("SUPABASE_ANON_KEY", anonKey);
  } else {
    console.log("❌ Failed to parse SUPABASE_PUBLISHABLE_KEYS");
  }
}

// Derive service role key from SUPABASE_SECRET_KEYS if needed
let serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!serviceRoleKey && rawSecretKeys) {
  console.log(
    "⚠️  SUPABASE_SERVICE_ROLE_KEY missing, deriving from SUPABASE_SECRET_KEYS...",
  );
  serviceRoleKey = parseKey(rawSecretKeys);
  if (serviceRoleKey) {
    console.log(
      `✅ Derived SUPABASE_SERVICE_ROLE_KEY: ${serviceRoleKey.substring(0, 20)}...`,
    );
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", serviceRoleKey);
  } else {
    console.log("❌ Failed to parse SUPABASE_SECRET_KEYS");
  }
}

// Final environment state
console.log("\nResolved Environment:");
console.log(
  "URL:",
  Deno.env.get("SUPABASE_URL")
    ? `${Deno.env.get("SUPABASE_URL")?.substring(0, 30)}...`
    : "❌ MISSING",
);
console.log(
  "Anon Key:",
  anonKey ? `${anonKey.substring(0, 20)}...` : "❌ MISSING",
);
console.log(
  "Service Key:",
  serviceRoleKey
    ? `${serviceRoleKey.substring(0, 20)}...`
    : "❌ MISSING",
);

// Debug: Show format of alternative vars if present
if (rawPublishableKeys && !Deno.env.get("SUPABASE_ANON_KEY")) {
  console.log(
    `\nSUPABASE_PUBLISHABLE_KEYS format: ${rawPublishableKeys.substring(0, 50)}...`,
  );
}
if (
  rawSecretKeys &&
  !Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
) {
  console.log(
    `SUPABASE_SECRET_KEYS format: ${rawSecretKeys.substring(0, 50)}...`,
  );
}

console.log("===========================================\n");

// Initialize services
let authService: AuthService | null = null;

try {
  authService = new AuthService();
  console.log("AuthService OK");
} catch (e) {
  console.error("AuthService failed:", e);
}
console.log("SAFE MODE ENABLED");

let productsService: ProductsService | null = null;

try {
  productsService = new ProductsService();
  console.log("ProductsService OK");
} catch (e) {
  console.error("ProductsService failed:", e);
}

// Initialize rate limiters (temporarily disabled for diagnostics)
const authRateLimit = async (_c: any, next: any) => await next();
const apiRateLimit = async (_c: any, next: any) => await next();
const readOnlyRateLimit = async (_c: any, next: any) => await next();
const writeRateLimit = async (_c: any, next: any) => await next();
const adminRateLimit = async (_c: any, next: any) => await next();

const app = new Hono();

// Enable Hono logger
app.use("*", honoLogger());

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// ============= HEALTH CHECK & VALIDATION ENDPOINTS =============

// Basic health check
app.get("/make-server-0103b0b9/health", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.basicHealth();
    logger.info("Health check requested", {
      status: result.status,
    });
    return c.json(result);
  } catch (error: any) {
    logger.error("Health check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Health check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Database connectivity check
app.get("/make-server-0103b0b9/health/database", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.checkDatabase();
    logger.info("Database health check", {
      status: result.status,
    });
    return c.json(result);
  } catch (error: any) {
    logger.error("Database health check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Database health check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Authentication validation
app.post(
  "/make-server-0103b0b9/health/auth-test",
  async (c) => {
    try {
      const body = await c.req.json().catch(() => ({}));
      const healthService = new HealthService();
      const result = await healthService.checkAuth(
        body.email,
        body.password,
      );
      logger.info("Auth health check", {
        status: result.status,
      });
      return c.json(result);
    } catch (error: any) {
      logger.error("Auth health check failed", {}, error);
      return c.json(
        {
          status: "error",
          message: "Auth health check failed",
          error: error.message,
        },
        500,
      );
    }
  },
);

// Security validation
app.get("/make-server-0103b0b9/health/security", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.checkSecurity();
    logger.info("Security health check", {
      status: result.status,
    });
    return c.json(result);
  } catch (error: any) {
    logger.error("Security health check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Security health check failed",
        error: error.message,
      },
      500,
    );
  }
});

// RLS validation
app.get("/make-server-0103b0b9/health/rls", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.checkRLS();
    logger.info("RLS health check", { status: result.status });
    return c.json(result);
  } catch (error: any) {
    logger.error("RLS health check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "RLS health check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Audit logs validation
app.get("/make-server-0103b0b9/health/audit", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.checkAuditLogs();
    logger.info("Audit logs health check", {
      status: result.status,
    });
    return c.json(result);
  } catch (error: any) {
    logger.error("Audit logs health check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Audit logs health check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Environment variables check
app.get("/make-server-0103b0b9/health/environment", (c) => {
  try {
    const healthService = new HealthService();
    const result = healthService.checkEnvironment();
    logger.info("Environment check", { status: result.status });
    return c.json(result);
  } catch (error: any) {
    logger.error("Environment check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Environment check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Import/module resolution check
app.get("/make-server-0103b0b9/health/imports", async (c) => {
  try {
    const healthService = new HealthService();
    const result = await healthService.checkImports();
    logger.info("Imports check", { status: result.status });
    return c.json(result);
  } catch (error: any) {
    logger.error("Imports check failed", {}, error);
    return c.json(
      {
        status: "error",
        message: "Imports check failed",
        error: error.message,
      },
      500,
    );
  }
});

// Full deployment validation
app.get("/make-server-0103b0b9/health/validate", async (c) => {
  try {
    logger.info("Full deployment validation started");
    const healthService = new HealthService();
    const result = await healthService.validateDeployment();
    logger.info("Full deployment validation completed", {
      overall: result.overall,
      summary: result.summary,
    });
    return c.json(result);
  } catch (error: any) {
    logger.error("Deployment validation failed", {}, error);
    return c.json(
      {
        overall: "error",
        summary: "Validation failed",
        error: error.message,
      },
      500,
    );
  }
});

// ============= AUTHENTICATION API =============
app.post(
  "/make-server-0103b0b9/auth/signup",
  authRateLimit,
  async (c) => {
    try {
      if (!authService) {
        return c.json(
          { success: false, error: "AuthService unavailable" },
          500,
        );
      }

      const body = await c.req.json();
      logger.info("Sign up attempt", { email: body.email });
      const result = await authService.signUp(body);
      logger.auth("User signed up", result.user.id, {
        email: body.email,
      });
      return c.json({ success: true, data: result });
    } catch (error: any) {
      logger.error(
        "Sign up failed",
        { email: body?.email },
        error,
      );
      return c.json(
        { success: false, error: error.message },
        400,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/auth/signin",
  authRateLimit,
  async (c) => {
    try {
      const body = await c.req.json();
      logger.info("Sign in attempt", { email: body.email });
      if (!authService) {
        return c.json(
          {
            success: false,
            error: "AuthService unavailable",
          },
          500,
        );
      }

      const result = await authService.signIn(body);
      logger.auth("User signed in", result.user.id, {
        email: body.email,
      });
      return c.json({ success: true, data: result });
    } catch (error: any) {
      logger.warn(
        "Sign in failed",
        { email: body?.email },
        error,
      );
      return c.json(
        { success: false, error: error.message },
        401,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/auth/signout",
  requireAuth,
  async (c) => {
    try {
      if (!authService) {
        return c.json(
          { success: false, error: "AuthService unavailable" },
          500,
        );
      }

      const token = c.req
        .header("Authorization")
        ?.split(" ")[1];
      if (!token)
        return c.json(
          { success: false, error: "No token provided" },
          400,
        );
      await authService.signOut(token);
      return c.json({
        success: true,
        message: "Signed out successfully",
      });
    } catch (error: any) {
      console.error("Sign out error:", error);
      return c.json(
        { success: false, error: error.message },
        400,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/auth/refresh",
  authRateLimit,
  async (c) => {
    try {
      if (!authService) {
        return c.json(
          { success: false, error: "AuthService unavailable" },
          500,
        );
      }

      const { refresh_token } = await c.req.json();
      if (!refresh_token)
        return c.json(
          { success: false, error: "Refresh token required" },
          400,
        );
      const result =
        await authService.refreshToken(refresh_token);
      return c.json({ success: true, data: result });
    } catch (error: any) {
      logger.error("Token refresh error", {}, error);
      return c.json(
        { success: false, error: error.message },
        401,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/auth/change-password",
  authRateLimit,
  requireAuth,
  async (c) => {
    try {
      if (!authService) {
        return c.json(
          { success: false, error: "AuthService unavailable" },
          500,
        );
      }

      const auth = c.get("auth");
      const body = await c.req.json();
      await authService.changePassword(auth.userId, body);
      return c.json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error: any) {
      console.error("Change password error:", error);
      return c.json(
        { success: false, error: error.message },
        400,
      );
    }
  },
);

// ============= USERS API =============
/* DIAGNOSTIC: Temporarily disabled - usersService not initialized
app.get("/make-server-0103b0b9/users/profile", readOnlyRateLimit, requireAuth, async (c) => {
  try {
    const auth = c.get('auth');
    const profile = await usersService.getProfile(auth.userId);
    return c.json({ success: true, data: profile });
  } catch (error: any) {
    logger.error('Get profile error', { userId: auth?.userId }, error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.put("/make-server-0103b0b9/users/profile", writeRateLimit, requireAuth, async (c) => {
  try {
    const auth = c.get('auth');
    const body = await c.req.json();
    const profile = await usersService.updateProfile(auth.userId, body);
    logger.info('Profile updated', { userId: auth.userId });
    return c.json({ success: true, data: profile });
  } catch (error: any) {
    logger.error('Update profile error', { userId: auth?.userId }, error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.get("/make-server-0103b0b9/users", adminRateLimit, requireAdmin, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const filters = {
      role: c.req.query('role'),
      isActive: c.req.query('isActive') !== undefined ? c.req.query('isActive') === 'true' : undefined,
      search: c.req.query('search'),
    };
    const result = await usersService.listUsers(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List users error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});
*/

// ============= CATEGORIES API =============
/* DIAGNOSTIC: Temporarily disabled - categoriesService not initialized
app.get("/make-server-0103b0b9/categories", readOnlyRateLimit, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const filters = {
      parentId: c.req.query('parentId') === 'null' ? null : c.req.query('parentId'),
      isActive: c.req.query('isActive') !== undefined ? c.req.query('isActive') === 'true' : undefined,
      search: c.req.query('search'),
    };
    const result = await categoriesService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    logger.error('List categories error', {}, error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.get("/make-server-0103b0b9/categories/tree", readOnlyRateLimit, async (c) => {
  try {
    const tree = await categoriesService.getTree();
    return c.json({ success: true, data: tree });
  } catch (error: any) {
    logger.error('Get category tree error', {}, error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.get("/make-server-0103b0b9/categories/:id", readOnlyRateLimit, async (c) => {
  try {
    const id = c.req.param('id');
    const category = await categoriesService.getById(id);
    return c.json({ success: true, data: category });
  } catch (error: any) {
    logger.error('Get category error', { categoryId: id }, error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

app.post("/make-server-0103b0b9/categories", adminRateLimit, requireAdmin, async (c) => {
  try {
    const body = await c.req.json();
    const category = await categoriesService.create(body);
    return c.json({ success: true, data: category }, 201);
  } catch (error: any) {
    console.error('Create category error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});
*/

// ============= BRANDS API =============
/* DIAGNOSTIC: Temporarily disabled - brandsService not initialized
app.get("/make-server-0103b0b9/brands", readOnlyRateLimit, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const filters = {
      isActive: c.req.query('isActive') !== undefined ? c.req.query('isActive') === 'true' : undefined,
      search: c.req.query('search'),
    };
    const result = await brandsService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    logger.error('List brands error', {}, error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.get("/make-server-0103b0b9/brands/:id", readOnlyRateLimit, async (c) => {
  try {
    const id = c.req.param('id');
    const brand = await brandsService.getById(id);
    return c.json({ success: true, data: brand });
  } catch (error: any) {
    logger.error('Get brand error', { brandId: id }, error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

app.post("/make-server-0103b0b9/brands", adminRateLimit, requireAdmin, async (c) => {
  try {
    const body = await c.req.json();
    const brand = await brandsService.create(body);
    return c.json({ success: true, data: brand }, 201);
  } catch (error: any) {
    console.error('Create brand error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});
*/

// ============= NEW PRODUCTS API (v2) =============
app.get("/make-server-0103b0b9/v2/products", async (c) => {
  try {
    console.log("V2 PRODUCTS CALLED");

    const page = Number(c.req.query("page") || 1);
    const limit = Number(c.req.query("limit") || 20);

    if (!productsService) {
      return c.json(
        {
          success: false,
          error: "ProductsService failed startup",
        },
        500,
      );
    }
    const filters = {
      search: c.req.query("search"),
      categoryId: c.req.query("categoryId"),
      brand: c.req.query("brand"),
      minPrice: c.req.query("minPrice")
        ? Number(c.req.query("minPrice"))
        : undefined,
      maxPrice: c.req.query("maxPrice")
        ? Number(c.req.query("maxPrice"))
        : undefined,
      sortBy: c.req.query("sortBy") as any,
      sortOrder: c.req.query("sortOrder") as any,
    };

    console.log("PRODUCT FILTERS", filters);

    const result = await productsService.list(
      page,
      limit,
      filters,
    );

    console.log("V2 RESULT", JSON.stringify({
      productCount: result?.products?.length,
      pagination: result?.pagination
    }));

    return c.json({
      success: true,
      count: result.pagination.total,
      data: result,
    });
  } catch (error: any) {
    console.error("PRODUCT ROUTE ERROR", error);

    return c.json(
      {
        success: false,
        error: error?.message || String(error),
      },
      500,
    );
  }
});

// ============= AUDIT API =============
/* DIAGNOSTIC: Temporarily disabled - auditService not initialized
app.get("/make-server-0103b0b9/audit", requireAdmin, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const filters = {
      tableName: c.req.query('tableName'),
      action: c.req.query('action') as 'INSERT' | 'UPDATE' | 'DELETE' | undefined,
      userId: c.req.query('userId'),
      recordId: c.req.query('recordId'),
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
    };
    const result = await auditService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List audit logs error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

app.get("/make-server-0103b0b9/audit/stats", requireAdmin, async (c) => {
  try {
    const filters = {
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
      tableName: c.req.query('tableName'),
    };
    const stats = await auditService.getStats(filters);
    return c.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get audit stats error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});
*/

// ============= PRODUCT MANAGEMENT ENDPOINTS =============

// Get all products
app.get("/make-server-0103b0b9/products", async (c) => {
  try {
    const products = await kv.getByPrefix("product:");
    console.log(
      `Retrieved ${products.length} products from database`,
    );
    return c.json({ products, success: true });
  } catch (error) {
    console.error("Error fetching products:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Get single product by ID
app.get("/make-server-0103b0b9/products/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const product = await kv.get(`product:${id}`);

    if (!product) {
      return c.json(
        { error: "Product not found", success: false },
        404,
      );
    }

    return c.json({ product, success: true });
  } catch (error) {
    console.error("Error fetching product:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Create new product
app.post("/make-server-0103b0b9/products", async (c) => {
  try {
    const body = await c.req.json();
    const product = {
      id: body.id || `product-${Date.now()}`,
      name: body.name,
      price: body.price,
      imageUrl: body.imageUrl,
      category: body.category,
      description: body.description,
      stock: body.stock || 0,
      available: body.available !== false,
      brand: body.brand,
      features: body.features,
      specifications: body.specifications,
      inTheBox: body.inTheBox,
      warranty: body.warranty,
      compatibility: body.compatibility,
      highlights: body.highlights,
      createdAt: new Date().toISOString(),
    };

    await kv.set(`product:${product.id}`, product);
    console.log(`Created product: ${product.id}`);

    return c.json({ product, success: true }, 201);
  } catch (error) {
    console.error("Error creating product:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Update existing product
app.put("/make-server-0103b0b9/products/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const body = await c.req.json();

    const existingProduct = await kv.get(`product:${id}`);
    if (!existingProduct) {
      return c.json(
        { error: "Product not found", success: false },
        404,
      );
    }

    const updatedProduct = {
      ...existingProduct,
      ...body,
      id, // Ensure ID doesn't change
      updatedAt: new Date().toISOString(),
    };

    await kv.set(`product:${id}`, updatedProduct);
    console.log(`Updated product: ${id}`);

    return c.json({ product: updatedProduct, success: true });
  } catch (error) {
    console.error("Error updating product:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Delete product
app.delete("/make-server-0103b0b9/products/:id", async (c) => {
  try {
    const id = c.req.param("id");

    const existingProduct = await kv.get(`product:${id}`);
    if (!existingProduct) {
      return c.json(
        { error: "Product not found", success: false },
        404,
      );
    }

    await kv.del(`product:${id}`);
    console.log(`Deleted product: ${id}`);

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting product:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Initialize database with default products (one-time setup)
app.post("/make-server-0103b0b9/products/init", async (c) => {
  try {
    const body = await c.req.json();
    const defaultProducts = body.products || [];

    if (defaultProducts.length === 0) {
      return c.json(
        {
          error: "No products provided for initialization",
          success: false,
        },
        400,
      );
    }

    // Store all products with product: prefix
    const keys = defaultProducts.map(
      (p: any) => `product:${p.id}`,
    );
    const values = defaultProducts;

    await kv.mset(keys, values);
    console.log(
      `Initialized database with ${defaultProducts.length} products`,
    );

    return c.json({
      message: `Initialized ${defaultProducts.length} products`,
      success: true,
    });
  } catch (error) {
    console.error("Error initializing products:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// ============= AI AGENT ENDPOINTS =============

// Trigger AI product discovery
app.post(
  "/make-server-0103b0b9/ai-agent/discover",
  async (c) => {
    try {
      console.log("🤖 AI Agent discovery triggered by admin");
      const result = await aiAgent.discoverNewProducts();

      return c.json({
        success: true,
        message: `AI Agent discovered ${result.discovered} new products from ${result.sources.length} sources`,
        ...result,
      });
    } catch (error) {
      console.error("Error in AI product discovery:", error);
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// Get all pending products
app.get(
  "/make-server-0103b0b9/ai-agent/pending-products",
  async (c) => {
    try {
      const pendingProducts =
        await aiAgent.getPendingProducts();
      console.log(
        `Retrieved ${pendingProducts.length} pending products`,
      );

      return c.json({
        pendingProducts,
        count: pendingProducts.length,
        success: true,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(
        "Error fetching pending products:",
        errorMessage,
        error,
      );
      return c.json(
        {
          error:
            errorMessage ||
            "Unknown error occurred while fetching pending products",
          success: false,
        },
        500,
      );
    }
  },
);

// Approve a pending product
app.post(
  "/make-server-0103b0b9/ai-agent/approve/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const body = await c.req.json();
      const adminNotes = body.adminNotes;

      await aiAgent.approveProduct(id, adminNotes);
      console.log(`Admin approved pending product: ${id}`);

      return c.json({
        success: true,
        message: "DEPLOY_TEST_12345",
      });
    } catch (error) {
      console.error("Error approving product:", error);
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// Reject a pending product
app.post(
  "/make-server-0103b0b9/ai-agent/reject/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const body = await c.req.json();
      const adminNotes = body.adminNotes;

      await aiAgent.rejectProduct(id, adminNotes);
      console.log(`Admin rejected pending product: ${id}`);

      return c.json({
        success: true,
        message: "Product rejected",
      });
    } catch (error) {
      console.error("Error rejecting product:", error);
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// Get all notifications
app.get(
  "/make-server-0103b0b9/ai-agent/notifications",
  async (c) => {
    try {
      const notifications = await aiAgent.getNotifications();

      return c.json({
        notifications,
        unreadCount: notifications.filter((n: any) => !n.read)
          .length,
        success: true,
      });
    } catch (error) {
      console.error("Error fetching notifications:", error);
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// Mark notification as read
app.post(
  "/make-server-0103b0b9/ai-agent/notifications/:id/read",
  async (c) => {
    try {
      const id = c.req.param("id");
      await aiAgent.markNotificationRead(id);

      return c.json({ success: true });
    } catch (error) {
      console.error(
        "Error marking notification as read:",
        error,
      );
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// ============= COUPON MANAGEMENT ENDPOINTS =============

// Get all active coupons
app.get("/make-server-0103b0b9/coupons", async (c) => {
  try {
    const coupons = await kv.getByPrefix("coupon:");
    console.log(
      `Retrieved ${coupons.length} coupons from database`,
    );
    return c.json({ coupons, success: true });
  } catch (error) {
    console.error("Error fetching coupons:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Create new coupon
app.post("/make-server-0103b0b9/coupons", async (c) => {
  try {
    const body = await c.req.json();
    const coupon = {
      id: body.id || `coupon-${Date.now()}`,
      code: body.code.toUpperCase(),
      discountType:
        body.discountType || body.type || "percentage",
      discountValue: body.discountValue || body.discount,
      description: body.description || "",
      minPurchase: body.minPurchase || 0,
      maxDiscount: body.maxDiscount,
      expiryDate: body.expiryDate,
      usageLimit: body.usageLimit,
      usageCount: body.usageCount || 0,
      active: body.active !== false,
      applicableCategories: body.applicableCategories,
      applicableBrands: body.applicableBrands,
      activeDays: body.activeDays,
      createdBy: body.createdBy || "Admin",
      createdAt: new Date().toISOString(),
    };

    await kv.set(`coupon:${coupon.id}`, coupon);
    console.log(`Created coupon: ${coupon.code}`);

    return c.json({ coupon, success: true }, 201);
  } catch (error) {
    console.error("Error creating coupon:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Update coupon
app.put("/make-server-0103b0b9/coupons/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const body = await c.req.json();

    const existingCoupon = await kv.get(`coupon:${id}`);
    if (!existingCoupon) {
      return c.json(
        { error: "Coupon not found", success: false },
        404,
      );
    }

    const updatedCoupon = {
      ...existingCoupon,
      ...body,
      id,
      updatedAt: new Date().toISOString(),
    };

    await kv.set(`coupon:${id}`, updatedCoupon);
    console.log(`Updated coupon: ${id}`);

    return c.json({ coupon: updatedCoupon, success: true });
  } catch (error) {
    console.error("Error updating coupon:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Delete coupon
app.delete("/make-server-0103b0b9/coupons/:id", async (c) => {
  try {
    const id = c.req.param("id");

    const existingCoupon = await kv.get(`coupon:${id}`);
    if (!existingCoupon) {
      return c.json(
        { error: "Coupon not found", success: false },
        404,
      );
    }

    await kv.del(`coupon:${id}`);
    console.log(`Deleted coupon: ${id}`);

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting coupon:", error);
    return c.json(
      { error: error.message, success: false },
      500,
    );
  }
});

// Validate and apply coupon
app.post(
  "/make-server-0103b0b9/coupons/validate",
  async (c) => {
    try {
      const body = await c.req.json();
      const { code, cartTotal, cartItems } = body;

      const coupons = await kv.getByPrefix("coupon:");
      const coupon = coupons.find(
        (c: any) =>
          c.code.toUpperCase() === code.toUpperCase() &&
          c.active,
      );

      if (!coupon) {
        return c.json(
          {
            valid: false,
            message: "Invalid or inactive coupon code",
          },
          400,
        );
      }

      // Check expiry
      if (
        coupon.expiryDate &&
        new Date(coupon.expiryDate) < new Date()
      ) {
        return c.json(
          { valid: false, message: "This coupon has expired" },
          400,
        );
      }

      // Check usage limit
      if (
        coupon.usageLimit &&
        coupon.usageCount >= coupon.usageLimit
      ) {
        return c.json(
          {
            valid: false,
            message: "This coupon has reached its usage limit",
          },
          400,
        );
      }

      // Check minimum purchase
      if (
        coupon.minPurchase &&
        cartTotal < coupon.minPurchase
      ) {
        return c.json(
          {
            valid: false,
            message: `Minimum purchase of $${coupon.minPurchase} required`,
          },
          400,
        );
      }

      // Check day restriction
      if (coupon.activeDays && coupon.activeDays.length > 0) {
        const days = [
          "Sunday",
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ];
        const today = days[new Date().getDay()];
        if (!coupon.activeDays.includes(today)) {
          return c.json(
            {
              valid: false,
              message: `This coupon is only valid on: ${coupon.activeDays.join(", ")}`,
            },
            400,
          );
        }
      }

      // Calculate discount
      let discountAmount = 0;
      if (coupon.discountType === "percentage") {
        discountAmount =
          (cartTotal * coupon.discountValue) / 100;
        if (coupon.maxDiscount) {
          discountAmount = Math.min(
            discountAmount,
            coupon.maxDiscount,
          );
        }
      } else {
        discountAmount = coupon.discountValue;
      }

      return c.json({
        valid: true,
        coupon: {
          code: coupon.code,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          discountAmount: discountAmount,
          description: coupon.description,
        },
        success: true,
      });
    } catch (error) {
      console.error("Error validating coupon:", error);
      return c.json(
        { error: error.message, success: false },
        500,
      );
    }
  },
);

// AI AGENT - COUPON MANAGEMENT ENDPOINTS
app.post(
  "/make-server-0103b0b9/ai-agent/discover-coupons",
  async (c) => {
    try {
      console.log("🎟️ Triggering AI coupon discovery...");
      const result = await aiAgent.discoverCoupons();
      return c.json({
        success: true,
        ...result,
        message: `AI discovered ${result.discovered} coupons, queued ${result.queued} (${result.duplicates} duplicates skipped)`,
      });
    } catch (error) {
      console.error("Error during AI coupon discovery:", error);
      return c.json(
        { success: false, error: "Failed to discover coupons" },
        500,
      );
    }
  },
);

app.get(
  "/make-server-0103b0b9/ai-agent/pending-coupons",
  async (c) => {
    try {
      const pendingCoupons = await aiAgent.getPendingCoupons();
      return c.json({
        pendingCoupons,
        count: pendingCoupons.length,
        success: true,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(
        "Error fetching pending coupons:",
        errorMessage,
        error,
      );
      return c.json(
        {
          success: false,
          error:
            errorMessage || "Failed to fetch pending coupons",
        },
        500,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/ai-agent/approve-coupon/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const body = await c.req.json();
      const { adminNotes } = body;

      await aiAgent.approveCoupon(id, adminNotes);
      return c.json({
        success: true,
        message: "Coupon approved and activated",
      });
    } catch (error) {
      console.error("Error approving coupon:", error);
      return c.json(
        { success: false, error: "Failed to approve coupon" },
        500,
      );
    }
  },
);

app.post(
  "/make-server-0103b0b9/ai-agent/reject-coupon/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const body = await c.req.json();
      const { adminNotes } = body;

      await aiAgent.rejectCoupon(id, adminNotes);
      return c.json({
        success: true,
        message: "Coupon rejected",
      });
    } catch (error) {
      console.error("Error rejecting coupon:", error);
      return c.json(
        { success: false, error: "Failed to reject coupon" },
        500,
      );
    }
  },
);

// ─── Product Repair Engine Routes ────────────────────────────────────────────

// POST /repair/product/:id  — repair a single product
app.post("/make-server-0103b0b9/repair/product/:id", async (c) => {
  try {
    const id = c.req.param("id");

    // Fetch the product row
    const { createClient } = await import("jsr:@supabase/supabase-js@2.49.8");
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: product, error } = await db
      .from("products")
      .select("id,name,brand,category,image_url,source_url,description")
      .eq("id", id)
      .single();

    if (error || !product) {
      return c.json({ success: false, error: "Product not found" }, 404);
    }

    // Mark as repairing
    await db.from("products").update({ repair_status: "repairing" }).eq("id", id);

    const outcome = await repairProduct(product);
    return c.json({ success: outcome.success, outcome });
  } catch (err) {
    console.error("[repair] single product error:", err);
    return c.json({ success: false, error: String(err) }, 500);
  }
});

// POST /repair/category  — repair all products in a category
app.post("/make-server-0103b0b9/repair/category", async (c) => {
  try {
    const body = await c.req.json();
    const { category, limit = 20 } = body as { category: string; limit?: number };

    if (!category) return c.json({ success: false, error: "category required" }, 400);

    const queue = await getRepairQueue(category, limit);

    // Mark all as repairing
    const { createClient } = await import("jsr:@supabase/supabase-js@2.49.8");
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await db
      .from("products")
      .update({ repair_status: "repairing" })
      .in("id", queue.map((p) => p.id));

    const outcomes = await repairProductBatch(queue);
    const repaired = outcomes.filter((o) => o.success).length;

    return c.json({ success: true, total: queue.length, repaired, outcomes });
  } catch (err) {
    console.error("[repair] category repair error:", err);
    return c.json({ success: false, error: String(err) }, 500);
  }
});

// POST /repair/all  — repair everything in the queue (paginated, returns immediately with job token)
app.post("/make-server-0103b0b9/repair/all", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { limit = 50, category } = body as { limit?: number; category?: string };

    const queue = await getRepairQueue(category, limit);

    if (queue.length === 0) {
      return c.json({ success: true, message: "No products in repair queue", total: 0 });
    }

    // Mark all as repairing
    const { createClient } = await import("jsr:@supabase/supabase-js@2.49.8");
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await db
      .from("products")
      .update({ repair_status: "repairing" })
      .in("id", queue.map((p) => p.id));

    const outcomes = await repairProductBatch(queue);
    const repaired = outcomes.filter((o) => o.success).length;
    const failed = outcomes.filter((o) => !o.success).length;

    return c.json({ success: true, total: queue.length, repaired, failed, outcomes });
  } catch (err) {
    console.error("[repair] bulk repair error:", err);
    return c.json({ success: false, error: String(err) }, 500);
  }
});

// GET /repair/queue  — list products pending repair
app.get("/make-server-0103b0b9/repair/queue", async (c) => {
  try {
    const category = c.req.query("category");
    const limit = parseInt(c.req.query("limit") ?? "50");
    const queue = await getRepairQueue(category, limit);
    return c.json({ success: true, count: queue.length, products: queue });
  } catch (err) {
    return c.json({ success: false, error: String(err) }, 500);
  }
});

console.log("ALL ROUTES REGISTERED");
console.log("REGISTER COMPLETE");
console.log("STARTING SERVER NOW");

Deno.serve(app.fetch);