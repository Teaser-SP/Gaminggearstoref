/**
 * Health Check Service
 * Validates deployment stability, connectivity, and security
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

interface HealthCheckResult {
  status: 'ok' | 'warning' | 'error';
  message: string;
  details?: any;
  timestamp: string;
}

interface EnvironmentCheck {
  name: string;
  present: boolean;
  masked?: string;
}

export class HealthService {
  private serviceClient;
  private anonClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    this.anonClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );
  }

  /**
   * Basic health check - confirms service is running
   */
  async basicHealth(): Promise<HealthCheckResult> {
    return {
      status: 'ok',
      message: 'Service is running',
      details: {
        service: 'make-server',
        version: '2.0.0',
        runtime: 'Deno',
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Database connectivity check
   */
  async checkDatabase(): Promise<HealthCheckResult> {
    try {
      // Test 1: Service role connection
      const { error: serviceError } = await this.serviceClient
        .from('user_profiles')
        .select('count')
        .limit(1);

      if (serviceError) {
        return {
          status: 'error',
          message: 'Database connection failed (service role)',
          details: { error: serviceError.message },
          timestamp: new Date().toISOString(),
        };
      }

      // Test 2: Anon role connection
      const { error: anonError } = await this.anonClient
        .from('categories')
        .select('count')
        .limit(1);

      if (anonError) {
        return {
          status: 'warning',
          message: 'Database connection failed (anon role)',
          details: { error: anonError.message },
          timestamp: new Date().toISOString(),
        };
      }

      // Test 3: Check critical tables exist
      const tables = ['user_profiles', 'categories', 'brands', 'products', 'audit_logs'];
      const tableChecks: Record<string, boolean> = {};

      for (const table of tables) {
        const { error } = await this.serviceClient
          .from(table)
          .select('count')
          .limit(1);
        tableChecks[table] = !error;
      }

      const allTablesExist = Object.values(tableChecks).every(exists => exists);

      return {
        status: allTablesExist ? 'ok' : 'warning',
        message: allTablesExist
          ? 'Database connectivity confirmed'
          : 'Some tables are missing or inaccessible',
        details: {
          serviceRole: 'connected',
          anonRole: 'connected',
          tables: tableChecks,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Database health check failed',
        details: { error: error instanceof Error ? error.message : String(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Authentication system check
   */
  async checkAuth(testEmail?: string, testPassword?: string): Promise<HealthCheckResult> {
    try {
      // Test 1: Create test user
      const testUserEmail = testEmail || `health-check-${Date.now()}@test.local`;
      const testUserPassword = testPassword || `Test${Date.now()}!Pass`;

      const { data: signupData, error: signupError } = await this.serviceClient.auth.admin.createUser({
        email: testUserEmail,
        password: testUserPassword,
        email_confirm: true,
        user_metadata: { name: 'Health Check Test User' },
      });

      if (signupError) {
        return {
          status: 'error',
          message: 'Auth signup test failed',
          details: { error: signupError.message },
          timestamp: new Date().toISOString(),
        };
      }

      const testUserId = signupData.user.id;

      // Test 2: Sign in
      const { data: signinData, error: signinError } = await this.anonClient.auth.signInWithPassword({
        email: testUserEmail,
        password: testUserPassword,
      });

      if (signinError) {
        // Cleanup
        await this.serviceClient.auth.admin.deleteUser(testUserId);
        return {
          status: 'error',
          message: 'Auth signin test failed',
          details: { error: signinError.message },
          timestamp: new Date().toISOString(),
        };
      }

      const accessToken = signinData.session?.access_token;

      // Test 3: Token validation
      const { data: userData, error: userError } = await this.anonClient.auth.getUser(accessToken);

      if (userError || !userData.user) {
        // Cleanup
        await this.serviceClient.auth.admin.deleteUser(testUserId);
        return {
          status: 'error',
          message: 'Auth token validation failed',
          details: { error: userError?.message || 'No user data' },
          timestamp: new Date().toISOString(),
        };
      }

      // Test 4: Sign out
      await this.anonClient.auth.signOut();

      // Cleanup: Delete test user
      await this.serviceClient.auth.admin.deleteUser(testUserId);

      return {
        status: 'ok',
        message: 'Authentication system operational',
        details: {
          signup: 'ok',
          signin: 'ok',
          tokenValidation: 'ok',
          signout: 'ok',
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Auth health check failed',
        details: { error: error instanceof Error ? error.message : String(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * RLS (Row Level Security) validation
   */
  async checkRLS(): Promise<HealthCheckResult> {
    try {
      const checks: Record<string, any> = {};

      // Test 1: Create test user
      const testEmail = `rls-test-${Date.now()}@test.local`;
      const testPassword = `RLS${Date.now()}!Pass`;

      const { data: userData, error: userError } = await this.serviceClient.auth.admin.createUser({
        email: testEmail,
        password: testPassword,
        email_confirm: true,
      });

      if (userError || !userData.user) {
        return {
          status: 'error',
          message: 'RLS test setup failed',
          details: { error: userError?.message || 'No user created' },
          timestamp: new Date().toISOString(),
        };
      }

      const testUserId = userData.user.id;

      // Test 2: Sign in as test user
      const { data: signinData, error: signinError } = await this.anonClient.auth.signInWithPassword({
        email: testEmail,
        password: testPassword,
      });

      if (signinError || !signinData.session) {
        await this.serviceClient.auth.admin.deleteUser(testUserId);
        return {
          status: 'error',
          message: 'RLS test signin failed',
          details: { error: signinError?.message },
          timestamp: new Date().toISOString(),
        };
      }

      const userClient = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!
      );
      await userClient.auth.setSession(signinData.session);

      // Test 3: Check user can read own profile
      const { data: ownProfile, error: ownProfileError } = await userClient
        .from('user_profiles')
        .select('*')
        .eq('id', testUserId)
        .single();

      checks.readOwnProfile = !ownProfileError && ownProfile !== null;

      // Test 4: Check user cannot read other profiles (RLS enforcement)
      const { data: otherProfiles, error: otherProfilesError } = await userClient
        .from('user_profiles')
        .select('*')
        .neq('id', testUserId)
        .limit(1);

      // Should either error or return empty (depending on RLS config)
      checks.rlsEnforcedOnProfiles = otherProfilesError !== null || otherProfiles?.length === 0;

      // Test 5: Check user can read public categories
      const { data: categories, error: categoriesError } = await userClient
        .from('categories')
        .select('*')
        .limit(1);

      checks.readPublicData = !categoriesError;

      // Test 6: Check user cannot insert without proper role
      const { error: insertError } = await userClient
        .from('categories')
        .insert({ name: 'Test Category', slug: 'test-category' });

      // Should fail due to RLS
      checks.writeProtection = insertError !== null;

      // Cleanup
      await this.serviceClient.auth.admin.deleteUser(testUserId);

      const allChecksPassed = Object.values(checks).every(check => check === true);

      return {
        status: allChecksPassed ? 'ok' : 'warning',
        message: allChecksPassed
          ? 'RLS policies correctly enforced'
          : 'Some RLS checks failed',
        details: checks,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'RLS health check failed',
        details: { error: error instanceof Error ? error.message : String(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Audit logging validation
   */
  async checkAuditLogs(): Promise<HealthCheckResult> {
    try {
      // Test 1: Check audit_logs table exists
      const { error: tableError } = await this.serviceClient
        .from('audit_logs')
        .select('count')
        .limit(1);

      if (tableError) {
        return {
          status: 'error',
          message: 'Audit logs table not accessible',
          details: { error: tableError.message },
          timestamp: new Date().toISOString(),
        };
      }

      // Test 2: Create a test record to trigger audit log
      const testCategoryName = `audit-test-${Date.now()}`;
      const { data: category, error: insertError } = await this.serviceClient
        .from('categories')
        .insert({
          name: testCategoryName,
          slug: `audit-test-${Date.now()}`,
          description: 'Audit log test',
          is_active: false,
        })
        .select()
        .single();

      if (insertError || !category) {
        return {
          status: 'warning',
          message: 'Cannot create test record for audit log',
          details: { error: insertError?.message },
          timestamp: new Date().toISOString(),
        };
      }

      // Test 3: Wait briefly for trigger to fire
      await new Promise(resolve => setTimeout(resolve, 500));

      // Test 4: Check if audit log was created
      const { data: auditLogs, error: auditError } = await this.serviceClient
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'categories')
        .eq('record_id', category.id)
        .eq('action', 'INSERT')
        .order('created_at', { ascending: false })
        .limit(1);

      const auditLogCreated = !auditError && auditLogs && auditLogs.length > 0;

      // Cleanup: Delete test category
      await this.serviceClient
        .from('categories')
        .delete()
        .eq('id', category.id);

      return {
        status: auditLogCreated ? 'ok' : 'warning',
        message: auditLogCreated
          ? 'Audit logging operational'
          : 'Audit logs may not be capturing events',
        details: {
          tableAccessible: true,
          triggerFiring: auditLogCreated,
          sampleLog: auditLogCreated ? auditLogs[0] : null,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Audit log health check failed',
        details: { error: error instanceof Error ? error.message : String(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Environment variables check
   */
  checkEnvironment(): HealthCheckResult {
    const requiredVars = [
      'SUPABASE_URL',
      'SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
    ];

    const checks: EnvironmentCheck[] = requiredVars.map(varName => {
      const value = Deno.env.get(varName);
      return {
        name: varName,
        present: !!value,
        masked: value ? `${value.substring(0, 8)}...${value.substring(value.length - 4)}` : undefined,
      };
    });

    const allPresent = checks.every(check => check.present);

    return {
      status: allPresent ? 'ok' : 'error',
      message: allPresent
        ? 'All required environment variables present'
        : 'Missing required environment variables',
      details: { variables: checks },
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Comprehensive security check
   */
  async checkSecurity(): Promise<HealthCheckResult> {
    const checks: Record<string, any> = {};

    // Check 1: Environment variables
    const envCheck = this.checkEnvironment();
    checks.environment = envCheck.status === 'ok';

    // Check 2: RLS enabled
    const rlsCheck = await this.checkRLS();
    checks.rls = rlsCheck.status === 'ok';

    // Check 3: Audit logs
    const auditCheck = await this.checkAuditLogs();
    checks.auditLogs = auditCheck.status === 'ok' || auditCheck.status === 'warning';

    // Check 4: Authentication
    const authCheck = await this.checkAuth();
    checks.authentication = authCheck.status === 'ok';

    // Check 5: Service role key not exposed (basic check)
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    checks.serviceKeySecured = serviceKey !== Deno.env.get('SUPABASE_ANON_KEY');

    const criticalChecksPassed = checks.environment && checks.authentication && checks.serviceKeySecured;
    const allChecksPassed = Object.values(checks).every(check => check === true);

    return {
      status: criticalChecksPassed ? (allChecksPassed ? 'ok' : 'warning') : 'error',
      message: criticalChecksPassed
        ? 'Security checks passed'
        : 'Critical security issues detected',
      details: checks,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Import/module resolution check
   */
  async checkImports(): Promise<HealthCheckResult> {
    try {
      const imports: Record<string, boolean> = {};

      // Test critical imports
      imports.hono = typeof Hono !== 'undefined';
      imports.supabase = typeof createClient !== 'undefined';

      // Check if services can be instantiated (already done in constructor)
      imports.services = !!this.serviceClient && !!this.anonClient;

      const allImportsWork = Object.values(imports).every(works => works === true);

      return {
        status: allImportsWork ? 'ok' : 'error',
        message: allImportsWork
          ? 'All imports resolved successfully'
          : 'Some imports failed',
        details: imports,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Import check failed',
        details: { error: error instanceof Error ? error.message : String(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Full deployment validation
   */
  async validateDeployment(): Promise<{
    overall: 'ok' | 'warning' | 'error';
    checks: Record<string, HealthCheckResult>;
    summary: string;
  }> {
    const checks: Record<string, HealthCheckResult> = {};

    // Run all checks
    checks.basic = await this.basicHealth();
    checks.environment = this.checkEnvironment();
    checks.imports = await this.checkImports();
    checks.database = await this.checkDatabase();
    checks.authentication = await this.checkAuth();
    checks.rls = await this.checkRLS();
    checks.auditLogs = await this.checkAuditLogs();
    checks.security = await this.checkSecurity();

    // Determine overall status
    const hasError = Object.values(checks).some(check => check.status === 'error');
    const hasWarning = Object.values(checks).some(check => check.status === 'warning');

    const overall = hasError ? 'error' : hasWarning ? 'warning' : 'ok';

    const passedCount = Object.values(checks).filter(check => check.status === 'ok').length;
    const totalCount = Object.values(checks).length;

    const summary = `${passedCount}/${totalCount} checks passed (${overall.toUpperCase()})`;

    return { overall, checks, summary };
  }
}
