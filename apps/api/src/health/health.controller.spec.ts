import { describe, it, expect } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const healthController = new HealthController();

  it('should return health status ok', () => {
    const result = healthController.getHealth();
    
    expect(result).toEqual({ status: 'ok' });
  });
});
