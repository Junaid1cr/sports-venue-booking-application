import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedUser } from '../types';

/**
 * Injects the authenticated user (from the verified JWT) into a handler.
 * This is the ONLY trusted source of the caller's id — never read the id
 * from the request body or params for "my data" operations.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    return ctx.switchToHttp().getRequest().user;
  },
);
