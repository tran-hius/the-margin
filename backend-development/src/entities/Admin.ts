import {
  IAdminProps,
  IAdminPublicProfile,
} from '../interfaces/auth.interface.js';

export class Admin {
  public readonly id: number;
  public readonly email: string;
  public readonly passwordHash: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: IAdminProps) {
    this.id = props.id;
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public toPublicProfile(): IAdminPublicProfile {
    return {
      id: this.id,
      email: this.email,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
