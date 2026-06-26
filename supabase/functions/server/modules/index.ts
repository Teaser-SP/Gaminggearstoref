/**
 * Services Index
 * Centralized export of all service modules
 */

export { AuthService } from './auth/auth.service.ts';
export { RBACService } from './rbac/rbac.service.ts';
export { UsersService } from './users/users.service.ts';
export { CategoriesService } from './categories/categories.service.ts';
export { BrandsService } from './brands/brands.service.ts';
export { ProductsService } from './products/products.service.ts';
export { AuditService } from './audit/audit.service.ts';

// Re-export types
export type { UserRole, RBACPermissions } from './rbac/rbac.service.ts';
