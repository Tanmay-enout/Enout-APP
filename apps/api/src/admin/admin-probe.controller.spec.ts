import { Test, TestingModule } from '@nestjs/testing';
import { AdminProbeController } from './admin-probe.controller';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../auth/roles.decorator';

describe('AdminProbeController', () => {
  let controller: AdminProbeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminProbeController],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminProbeController>(AdminProbeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return { ok: true } for ping endpoint', () => {
    const result = controller.ping();
    expect(result).toEqual({ ok: true });
  });
});
