import { Role } from '@prisma/client';

/** Shape stored inside the signed JWT. `sub` is the standard subject claim = user id. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

/** What the JWT strategy attaches to `req.user` after a token is verified. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
}

/** A user safe to return to clients — never includes the password hash. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}
