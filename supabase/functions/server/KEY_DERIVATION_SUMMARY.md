# Key Derivation Quick Reference

## What the Startup Diagnostics Will Reveal

After redeploying with the updated `index.tsx`, the logs will show one of these scenarios:

### Scenario 1: Standard Keys Present ✅
```
=== EDGE FUNCTION STARTUP DIAGNOSTICS ===
Raw Environment:
{ hasUrl: true, hasAnon: true, hasService: true, hasPublishable: false, hasSecret: false }

Resolved Environment:
URL: https://xyz.supabase.co...
Anon Key: eyJhbGciOiJIUzI1NiIsI...
Service Key: eyJhbGciOiJIUzI1NiIsI...
===========================================
```
**Action: None needed - services will initialize normally**

---

### Scenario 2: Alternative Keys Present ⚠️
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

SUPABASE_PUBLISHABLE_KEYS format: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SECRET_KEYS format: {"service_role":"eyJhbGciOiJIUzI1NiIsInR5...
===========================================
```
**Action: Keys successfully derived - services will initialize normally**

---

### Scenario 3: Keys Missing ❌
```
=== EDGE FUNCTION STARTUP DIAGNOSTICS ===
Raw Environment:
{ hasUrl: true, hasAnon: false, hasService: false, hasPublishable: false, hasSecret: false }

Resolved Environment:
URL: https://xyz.supabase.co...
Anon Key: ❌ MISSING
Service Key: ❌ MISSING
===========================================

TypeError: Cannot read properties of undefined (reading 'substring')
    at <constructor>
```
**Action: Keys not auto-injected - manual configuration needed**

---

## Parsing Logic Flowchart

```
Input: SUPABASE_PUBLISHABLE_KEYS or SUPABASE_SECRET_KEYS
  │
  ├─► Try: JSON.parse()
  │     │
  │     ├─► Is Array? → Return array[0]
  │     │
  │     └─► Is Object? → Return object[keyName] or first value
  │
  ├─► Contains comma? → Split by ',' → Return first element
  │
  └─► Direct string → Return trimmed value
```

---

## Key Format Examples

### Format A: JSON Array (most common for multiple keys)
```bash
SUPABASE_PUBLISHABLE_KEYS='["eyJhbGci...primary", "eyJhbGci...backup"]'
# parseKey() returns: "eyJhbGci...primary"
```

### Format B: JSON Object (named keys)
```bash
SUPABASE_SECRET_KEYS='{"service_role": "eyJhbGci...", "admin": "eyJhbGci..."}'
# parseKey(value, 'service_role') returns: "eyJhbGci..."
```

### Format C: Comma-Separated String
```bash
SUPABASE_PUBLISHABLE_KEYS='eyJhbGci...key1,eyJhbGci...key2,eyJhbGci...key3'
# parseKey() returns: "eyJhbGci...key1"
```

### Format D: Direct String (standard)
```bash
SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
# parseKey() returns: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Code That Runs During Startup

```typescript
// 1. Check if direct keys exist
let anonKey = Deno.env.get("SUPABASE_ANON_KEY");

// 2. If missing, try to derive from alternative source
if (!anonKey) {
  const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  
  if (publishableKeys) {
    anonKey = parseKey(publishableKeys);
    
    if (anonKey) {
      // 3. Set the derived key so service constructors can find it
      Deno.env.set("SUPABASE_ANON_KEY", anonKey);
    }
  }
}

// 4. Services initialize using the now-available key
const authService = new AuthService(); // Uses Deno.env.get("SUPABASE_ANON_KEY")
```

---

## How createClient() Receives Keys

### Current Implementation (in service constructors):
```typescript
constructor() {
  this.supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!  // This will now find derived key
  );
}
```

### After Startup Resolution:
```typescript
// Before services initialize, index.tsx runs:
Deno.env.set("SUPABASE_ANON_KEY", derivedKey);

// So when constructor executes:
Deno.env.get('SUPABASE_ANON_KEY')  // ✅ Returns derived value
```

---

## Alternative: Direct Utility Usage (Optional Enhancement)

Instead of setting env vars at startup, services can use utilities directly:

```typescript
import { getAnonKey, getServiceRoleKey } from "./env.util.ts";

constructor() {
  this.supabase = createClient(
    getSupabaseUrl(),
    getAnonKey()  // Automatically handles derivation
  );
}
```

**Benefits:**
- Explicit key resolution
- Better error messages
- No global env var mutation
- Type-safe resolution

**Current approach (setting env vars at startup) is simpler and requires no service changes.**

---

## Testing the Derivation

### Manual Test in Deno REPL:
```typescript
// Test parsing different formats
import { parseKey } from "./env.util.ts";

parseKey('["key1", "key2"]')
// Returns: "key1"

parseKey('{"anon": "abc", "service": "xyz"}', 'service')
// Returns: "xyz"

parseKey('key1,key2,key3')
// Returns: "key1"

parseKey('direct-key-value')
// Returns: "direct-key-value"
```

### Test in Edge Function:
```bash
# After deployment
curl https://<project>.supabase.co/functions/v1/make-server-0103b0b9/health/environment
```

---

## What You'll Learn from Deployment

The deployment logs will definitively answer:

1. ✅ Are `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` auto-injected?
2. ✅ If not, are alternative vars (`SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS`) available?
3. ✅ What format are the alternative vars in?
4. ✅ Did the parsing successfully extract usable keys?
5. ✅ Do the services initialize without errors?

**Next step: Redeploy and check the logs for the diagnostic output.**
