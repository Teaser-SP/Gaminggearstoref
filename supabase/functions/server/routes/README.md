# Routes Directory

## Important Note

The route files in this directory are **for documentation and reference only**.

Due to Supabase Edge Functions bundler limitations with module imports, all routes have been **inlined directly into `/supabase/functions/server/index.tsx`**.

## Why Routes Are Inlined

Supabase Edge Functions bundler does not support importing separate route modules with the pattern:
```typescript
import { authRouter } from "./routes/auth.routes.ts";
```

Attempting to deploy with separate route files results in:
```
Module not found "file://.../routes/auth.routes.ts"
```

## Current Structure

All API endpoints are defined directly in `index.tsx`:
- Authentication API (`/auth/*`)
- Users API (`/users/*`)
- Categories API (`/categories/*`)
- Brands API (`/brands/*`)
- Products API v2 (`/v2/products/*`)
- Audit API (`/audit/*`)

## Route Files Purpose

The `.ts` files in this directory serve as:
1. **Documentation** - Complete endpoint definitions with all CRUD operations
2. **Reference** - Pattern examples for future endpoint additions
3. **Backup** - Full implementation details if modular routes become supported

## Adding New Endpoints

To add new endpoints:
1. Add the endpoint directly to `index.tsx`
2. Optionally update the corresponding route file in this directory for documentation
3. Follow existing patterns (service initialization, error handling, auth middleware)

## Future Improvements

If Supabase Edge Functions bundler adds support for modular imports in the future:
- Routes can be split back into separate files
- Use the files in this directory as the starting point
- Update `index.tsx` to import route modules instead of inlining

## Files in This Directory

- `auth.routes.ts` - Authentication endpoints (signup, signin, signout, etc.)
- `users.routes.ts` - User management endpoints
- `categories.routes.ts` - Category management endpoints  
- `brands.routes.ts` - Brand management endpoints
- `products.routes.ts` - Product management endpoints
- `audit.routes.ts` - Audit log endpoints

**Remember:** These files are NOT imported by the deployed function. They exist for documentation only.
