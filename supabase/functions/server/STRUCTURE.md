# Supabase Edge Function Structure

## Flattened Architecture

Due to Supabase Edge Functions bundler limitations, all files must be in a **flat structure** (same directory as index.tsx).

### Bundler Limitations

Supabase Edge Functions bundler **does NOT support**:
1. ❌ Subdirectory imports (e.g., `./modules/auth/auth.service.ts`)
2. ❌ Barrel exports/index.ts re-exports
3. ❌ Separate route modules

### Current Structure

```
supabase/functions/server/
├── index.tsx                  # Main entry point with all HTTP routes
├── deno.json                  # Deno configuration
│
├── auth.service.ts            # Authentication service
├── users.service.ts           # User management service  
├── categories.service.ts      # Category service
├── brands.service.ts          # Brand service
├── products.service.ts        # Products service
├── audit.service.ts           # Audit logging service
│
├── auth.middleware.ts         # Auth middleware
│
├── validation.dto.ts          # Common validation utilities
├── auth.dto.ts                # Auth DTOs and schemas
├── user.dto.ts                # User DTOs and schemas
├── category.dto.ts            # Category DTOs and schemas
├── brand.dto.ts               # Brand DTOs and schemas
├── product.dto.ts             # Product DTOs and schemas
├── audit.dto.ts               # Audit DTOs and schemas
│
├── kv_store.tsx               # Legacy KV store
├── ai-agent.tsx               # Legacy AI agent
│
└── [archived directories]     # Original organized structure (not deployed)
    ├── modules/               # Service classes (reference only)
    ├── middleware/            # Middleware (reference only)
    ├── dto/                   # DTOs (reference only)
    └── routes/                # Routes (reference only)
```

### Import Convention

All imports use **flat relative paths**:

```typescript
// ✅ Correct
import { AuthService } from "./auth.service.ts";
import { requireAuth } from "./auth.middleware.ts";
import { validateDTO } from "./validation.dto.ts";
import type { SignUpDTO } from "./auth.dto.ts";

// ❌ Wrong (will fail deployment)
import { AuthService } from "./modules/auth/auth.service.ts";
import { validateDTO } from "../dto/validation.ts";
```

### Archived Structure

The original organized structure remains in subdirectories for:
- **Documentation** - Understanding the architecture
- **Reference** - Complete implementations
- **Development** - Future improvements if bundler improves

These directories are **NOT** imported by the deployed function:
- `/modules/` - Original service organization
- `/middleware/` - Original middleware
- `/dto/` - Original DTOs
- `/routes/` - Original route definitions

### Deployment Notes

1. **All working code is in the root** - Files at the root level are deployed
2. **Subdirectories are ignored** - Only kept for documentation
3. **HTTP routes are inlined** - All endpoints defined in index.tsx
4. **Extensions matter** - Always use `.ts` or `.tsx` explicitly

### File Naming Convention

- `*.service.ts` - Service classes with business logic
- `*.dto.ts` - Data Transfer Objects and validation schemas
- `*.middleware.ts` - Middleware functions
- `index.tsx` - Main HTTP server with routes

### Why This Structure?

Supabase Edge Functions use Deno Deploy's bundler, which has strict requirements:
- Single entry point (index.tsx)
- All dependencies must be directly importable
- No complex module resolution
- Optimized for serverless cold starts

This flat structure ensures:
- ✅ Fast cold starts
- ✅ Reliable builds
- ✅ No bundler errors
- ✅ Predictable deployments

### Future Improvements

If Supabase Edge Functions bundler adds support for:
- Module resolution from subdirectories
- Barrel exports (index.ts)
- Import maps for local modules

Then we can restore the organized structure from the archived directories.
