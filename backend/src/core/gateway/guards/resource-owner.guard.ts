import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../database/prisma.service';
import { Request } from 'express';
import { UserContext } from '../../common/types/user-context.type';

export const RESOURCE_OWNER_KEY = 'resource_owner';

export interface ResourceOwnerOptions {
  resource: 'concert' | 'order' | 'ticket';
  paramName: string;
}

export const ResourceOwner = (options: ResourceOwnerOptions) =>
  SetMetadata(RESOURCE_OWNER_KEY, options);

@Injectable()
export class ResourceOwnerGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.get<ResourceOwnerOptions>(
      RESOURCE_OWNER_KEY,
      context.getHandler(),
    );

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as UserContext;

    if (!user) {
      throw new ForbiddenException('User context not found');
    }

    // Admin can bypass ownership check
    if (user.roles?.includes('ADMIN')) {
      return true;
    }

    const resourceId = request.params[options.paramName] as string;
    if (!resourceId) {
      throw new ForbiddenException('Resource ID not found in route parameters');
    }

    let isOwner = false;

    switch (options.resource) {
      case 'concert':
        const concert = await this.prisma.concert.findUnique({
          where: { id: resourceId },
          select: { organizer_id: true },
        });
        isOwner = concert?.organizer_id === user.sub;
        break;

      case 'order':
        const order = await this.prisma.order.findUnique({
          where: { id: resourceId },
          select: { user_id: true },
        });
        isOwner = order?.user_id === user.sub;
        break;

      case 'ticket':
        const ticket = await this.prisma.ticket.findUnique({
          where: { id: resourceId },
          select: { user_id: true },
        });
        isOwner = ticket?.user_id === user.sub;
        break;

      default:
        throw new ForbiddenException(
          'Unsupported resource type for ownership check',
        );
    }

    if (!isOwner) {
      throw new ForbiddenException({
        code: 'RESOURCE_OWNERSHIP_DENIED',
        message: 'You do not have permission to modify this resource.',
      });
    }

    return true;
  }
}
