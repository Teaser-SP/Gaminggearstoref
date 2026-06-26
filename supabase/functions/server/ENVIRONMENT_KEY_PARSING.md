# Environment Key Parsing Guide

## Problem Statement

Supabase Edge Functions may provide authentication keys in different environment variable formats:

**Standard Format:**
```
SUPABASE_URL=https://xyz.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Alternative Format:**
```
SUPABASE_URL=https://xyz.supabase.co
SUPABASE_PUBLISHABLE_KEYS=["eyJhbGci...", "eyJhbGci..."]
SUPABASE_SECRET_KEYS={"service_role": "eyJhbGci..."}
```

---

## Supported Formats

The `parseKey()` utility handles these formats:

### Format 1: Direct String
```
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Format 2: JSON Array
```
SUPABASE_PUBLISHABLE_KEYS=["eyJhbGci...", "eyJhbGci..."]
                           ^^^^^^^^^^ - Returns first element
```

### Format 3: Comma-Separated String
```
SUPABASE_PUBLISHABLE_KEYS=key1,key2,key3
                           ^^^^ - Returns first key
```

### Format 4: JSON Object
```
SUPABASE_SECRET_KEYS={"anon": "eyJhbGci...", "service_role": "eyJhbGci..."}
                                              ^^^^^^^^^^^^^^^ - Returns named key
```

---

## Usage in Service Constructors

### Before (Fragile):

```typescript
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

export class AuthService {
  private supabase;

  constructor() {
    this.supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,      // ❌ Crashes if missing
      Deno.env.get('SUPABASE_ANON_KEY')!  // ❌ No fallback
    );
  }
}
```

### After (Resilient):

```typescript
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import { getSupabaseUrl, getAnonKey } from "./env.util.ts";

export class AuthService {
  private supabase;

  constructor() {
    this.supabase = createClient(
      getSupabaseUrl(),    // ✅ Clear error message if missing
      getAnonKey()         // ✅ Falls back to SUPABASE_PUBLISHABLE_KEYS
    );
  }
}
```

---

## Utility Functions

### `getSupabaseUrl()`
Returns `SUPABASE_URL` or throws descriptive error.

### `getAnonKey()`
Tries in order:
1. `SUPABASE_ANON_KEY` (direct)
2. `SUPABASE_PUBLISHABLE_KEYS` (parsed)
3. Throws error with detailed message

### `getServiceRoleKey()`
Tries in order:
1. `SUPABASE_SERVICE_ROLE_KEY` (direct)
2. `SUPABASE_SECRET_KEYS` (parsed)
3. Throws error with detailed message

### `parseKey(envValue, keyName?)`
Low-level parser for manual extraction:

```typescript
// Parse from JSON array
const keys = parseKey('["key1", "key2"]');
// Returns: "key1"

// Parse from JSON object with named key
const key = parseKey('{"anon": "abc", "service": "xyz"}', 'service');
// Returns: "xyz"

// Parse comma-separated
const key = parseKey('key1,key2,key3');
// Returns: "key1"
```

### `diagnoseEnvironment()`
Returns comprehensive diagnostic object:

```typescript
import { diagnoseEnvironment } from "./env.util.ts";

const diag = diagnoseEnvironment();
console.log(diag);
// {
//   direct: { hasUrl: true, hasAnonKey: false, hasServiceRoleKey: false },
//   alternative: { hasPublishableKeys: true, hasSecretKeys: true },
//   resolved: {
//     url: "https://xyz.supabase.co",
//     anonKey: "eyJhbGci...",
//     serviceRoleKey: "eyJhbGci..."
//   },
//   raw: {
//     publishableKeys: '["eyJhbGci..."]',
//     secretKeys: '{"service_role": "eyJhbGci..."}'
//   }
// }
```

---

## Migration Guide

### Step 1: Update Service Imports

```typescript
// Add this import at the top of each service file
import { getSupabaseUrl, getAnonKey, getServiceRoleKey } from "./env.util.ts";
```

### Step 2: Update Constructor

**For services using ANON key (AuthService):**
```typescript
constructor() {
  this.supabase = createClient(
    getSupabaseUrl(),
    getAnonKey()
  );
}
```

**For services using SERVICE_ROLE key (UsersService, CategoriesService, etc.):**
```typescript
constructor() {
  this.serviceClient = createClient(
    getSupabaseUrl(),
    getServiceRoleKey()
  );
}
```

**For services using BOTH keys (HealthService):**
```typescript
constructor() {
  this.serviceClient = createClient(
    getSupabaseUrl(),
    getServiceRoleKey()
  );
  this.anonClient = createClient(
    getSupabaseUrl(),
    getAnonKey()
  );
}
```

---

## Startup Diagnostics

The updated `index.tsx` now includes automatic key resolution at startup:

```typescript
// Before service initialization, the system:
1. Checks for direct env vars (SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
2. Falls back to parsing SUPABASE_PUBLISHABLE_KEYS and SUPABASE_SECRET_KEYS
3. Sets derived keys as environment variables
4. Logs the resolution process
5. Continues with service initialization
```

**Console Output Example:**
```
=== EDGE FUNCTION STARTUP DIAGNOSTICS ===
Raw Environment:
{ hasUrl: true, hasAnon: false, hasService: false, hasPublishable: true, hasSecret: true }
⚠️  SUPABASE_ANON_KEY missing, deriving from SUPABASE_PUBLISHABLE_KEYS...
✅ Derived SUPABASE_ANON_KEY: eyJhbGciOiJIUzI1NiIsI...
⚠️  SUPABASE_SERVICE_ROLE_KEY missing, deriving from SUPABASE_SECRET_KEYS...
✅ Derived SUPABASE_SERVICE_ROLE_KEY: eyJhbGciOiJIUzI1NiIsI...

Resolved Environment:
URL: https://xyz.supabase.co...
Anon Key: eyJhbGciOiJIUzI1NiIsI...
Service Key: eyJhbGciOiJIUzI1NiIsI...
===========================================
```

---

## Debugging Failed Parsing

If key derivation fails, the logs will show:

```
⚠️  SUPABASE_ANON_KEY missing, deriving from SUPABASE_PUBLISHABLE_KEYS...
❌ Failed to parse SUPABASE_PUBLISHABLE_KEYS

SUPABASE_PUBLISHABLE_KEYS format: {invalid json format...
```

**Common Issues:**

1. **Malformed JSON** - Keys must be valid JSON if not a direct string
2. **Empty array** - `[]` will fail to extract first element
3. **Wrong key names** - Object must use recognized property names
4. **Whitespace** - Extra spaces in comma-separated values

---

## Testing Key Resolution

Use the diagnostic endpoint:

```bash
curl https://<project-id>.supabase.co/functions/v1/make-server-0103b0b9/health/environment
```

**Response shows:**
- Which env vars are present
- Whether keys were successfully resolved
- Masked previews of actual values

---

## Next Steps After Deployment

1. Deploy the Edge Function with updated diagnostics
2. Check deployment logs for key resolution messages
3. If keys are missing:
   - Verify Supabase automatically provides them
   - Check alternative variable names/formats
   - Manually configure if necessary through project settings
4. Test `/health/environment` endpoint to confirm final state
