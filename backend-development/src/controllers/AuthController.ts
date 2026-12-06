import { Request, Response } from 'express';
import { appConfig } from '../config/app.config.js';
import { IUpdateCredentialsDto } from '../interfaces/auth.interface.js';
import { AuthService } from '../services/AuthService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

export class AuthController {
  private readonly authService: AuthService;

  constructor(authService: AuthService) {
    this.authService = authService;
  }

  public login = async (req: Request, res: Response): Promise<void> => {
    const { email, password, totpCode } = req.body as {
      email: string;
      password: string;
      totpCode?: string;
    };
    const result = await this.authService.login({
      email,
      password,
      totpCode,
      sessionMeta: {
        ip: req.ip ?? req.socket.remoteAddress ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    });

    res.cookie(
      appConfig.cookies.refreshTokenName,
      result.refreshToken,
      appConfig.cookies.options,
    );
    res.cookie(
      appConfig.cookies.csrfTokenName,
      result.csrfToken,
      appConfig.cookies.csrfCookieOptions,
    );

    ApiResponse.success(
      res,
      {
        accessToken: result.accessToken,
        csrfToken: result.csrfToken,
        admin: result.admin,
      },
      'Logged in successfully',
    );
  };

  public refresh = async (req: Request, res: Response): Promise<void> => {
    const cookieToken = req.cookies?.[appConfig.cookies.refreshTokenName] as
      string | undefined;
    const bodyToken = (req.body as { refreshToken?: string } | undefined)
      ?.refreshToken;
    const refreshToken = cookieToken ?? bodyToken;

    if (!refreshToken) {
      throw AppError.unauthorized('Refresh token not provided');
    }

    const result = await this.authService.refreshTokens(refreshToken);

    res.cookie(
      appConfig.cookies.refreshTokenName,
      result.refreshToken,
      appConfig.cookies.options,
    );
    res.cookie(
      appConfig.cookies.csrfTokenName,
      result.csrfToken,
      appConfig.cookies.csrfCookieOptions,
    );

    ApiResponse.success(
      res,
      {
        accessToken: result.accessToken,
        csrfToken: result.csrfToken,
        admin: result.admin,
      },
      'Access token refreshed successfully',
    );
  };

  public logout = async (req: Request, res: Response): Promise<void> => {
    const cookieToken = req.cookies?.[appConfig.cookies.refreshTokenName] as
      string | undefined;
    const bodyToken = (req.body as { refreshToken?: string } | undefined)
      ?.refreshToken;
    const refreshToken = cookieToken ?? bodyToken;

    await this.authService.logout(refreshToken);

    res.clearCookie(appConfig.cookies.refreshTokenName, {
      path: appConfig.cookies.options.path,
    });
    res.clearCookie(appConfig.cookies.csrfTokenName, {
      path: appConfig.cookies.csrfCookieOptions.path,
    });

    ApiResponse.success(res, null, 'Logged out successfully');
  };

  public getProfile = async (req: Request, res: Response): Promise<void> => {
    if (!req.admin) {
      throw AppError.unauthorized('Authentication required');
    }
    const profile = await this.authService.getProfile(req.admin.id);
    ApiResponse.success(res, profile, 'Admin profile retrieved');
  };

  public updateCredentials = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    if (!req.admin) {
      throw AppError.unauthorized('Authentication required');
    }
    const dto = req.body as IUpdateCredentialsDto;
    const profile = await this.authService.updateCredentials(req.admin.id, dto);
    ApiResponse.success(res, profile, 'Admin credentials updated successfully');
  };
}
