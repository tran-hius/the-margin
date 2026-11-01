import { Admin } from '../../entities/Admin.js';

export interface IAdminRepository {
  findById(id: number): Promise<Admin | null>;
  findByEmail(email: string): Promise<Admin | null>;
  updateCredentials(
    id: number,
    data: { email: string; passwordHash: string },
  ): Promise<Admin | null>;
}
