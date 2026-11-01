export type Role = 'ADMIN';

export interface AccessTokenPayload {
  sub: number;
  email: string;
  role: Role;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: number;
  email: string;
  role: Role;
  jti: string;
  familyId: string;
  type: 'refresh';
}

export interface AuthenticatedAdmin {
  id: number;
  email: string;
  role: Role;
}
