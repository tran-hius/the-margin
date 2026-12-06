import { Request, Response } from 'express';
import { SecurityService } from '../services/SecurityService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

export class SecurityController {
  private readonly securityService: SecurityService;

  constructor(securityService: SecurityService = new SecurityService()) {
    this.securityService = securityService;
  }

  private getAdmin(req: Request): { id: number; email: string } {
    if (!req.admin) {
      throw AppError.unauthorized('Authentication required');
    }
    return { id: req.admin.id, email: req.admin.email };
  }

  public get2faStatus = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const status = await this.securityService.get2faStatus(admin.id);
    ApiResponse.success(res, status, '2FA status retrieved');
  };

  public setup2fa = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const setup = await this.securityService.begin2faSetup(
      admin.id,
      admin.email,
    );
    ApiResponse.success(res, setup, '2FA setup initialized');
  };

  public enable2fa = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const { code } = req.body as { code: string };
    await this.securityService.enable2fa(admin.id, code);
    ApiResponse.success(res, { enabled: true }, 'Two-factor authentication enabled');
  };

  public disable2fa = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const { code } = req.body as { code: string };
    await this.securityService.disable2fa(admin.id, code);
    ApiResponse.success(
      res,
      { enabled: false },
      'Two-factor authentication disabled',
    );
  };

  public listSessions = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const sessions = await this.securityService.listSessions(admin.id);
    ApiResponse.success(res, sessions, 'Active sessions retrieved');
  };

  public revokeSession = async (req: Request, res: Response): Promise<void> => {
    const admin = this.getAdmin(req);
    const familyId = String(req.params.familyId);
    await this.securityService.revokeSession(admin.id, familyId);
    ApiResponse.success(res, null, 'Session revoked');
  };

  public revokeAllSessions = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const admin = this.getAdmin(req);
    const count = await this.securityService.revokeAllSessions(admin.id);
    ApiResponse.success(res, { revoked: count }, 'All active sessions revoked');
  };
}
