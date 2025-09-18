import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExecutionContext } from '@nestjs/common';
import { AdminOrHrGuard } from './admin-or-hr.guard';

describe('AdminOrHrGuard', () => {
  let guard: AdminOrHrGuard;

  beforeEach(() => {
    guard = new AdminOrHrGuard();
  });

  const createMockExecutionContext = (user?: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as any;
  };

  describe('canActivate', () => {
    it('should allow ADMIN user', () => {
      const context = createMockExecutionContext({ role: 'ADMIN', email: 'admin@enout.local' });

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should allow HR user', () => {
      const context = createMockExecutionContext({ role: 'HR', email: 'hr@enout.local' });

      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should block ATTENDEE user', () => {
      const context = createMockExecutionContext({ role: 'ATTENDEE', email: 'user@example.com' });

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should block when user is not present', () => {
      const context = createMockExecutionContext(); // No user

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should block user without role', () => {
      const context = createMockExecutionContext({ email: 'user@example.com' }); // User without role

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should block user with invalid role', () => {
      const context = createMockExecutionContext({ role: 'INVALID_ROLE', email: 'user@example.com' });

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });

    it('should handle case-sensitive role comparison', () => {
      const context = createMockExecutionContext({ role: 'admin', email: 'admin@enout.local' }); // lowercase

      const result = guard.canActivate(context);

      expect(result).toBe(false); // Should be case-sensitive
    });

    it('should handle null user', () => {
      const context = createMockExecutionContext(null);

      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });
  });
});
