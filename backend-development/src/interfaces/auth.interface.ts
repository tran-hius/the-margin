export interface IAdminProps {
  id: number;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAdminPublicProfile {
  id: number;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILoginDto {
  email: string;
  password: string;
  totpCode?: string;
  sessionMeta?: {
    ip: string | null;
    userAgent: string | null;
  };
}

export interface IUpdateCredentialsDto {
  currentPassword: string;
  email?: string;
  newPassword?: string;
}

export interface IAuthTokensResult {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
  admin: IAdminPublicProfile;
}
