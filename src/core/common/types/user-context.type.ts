import { Permission } from '../constants/permissions.constants';

export interface UserContext {
  sub: string;           // user UUID
  email: string;
  roles: string[];
  permissions: Permission[];
  iat?: number;
  exp?: number;
}
