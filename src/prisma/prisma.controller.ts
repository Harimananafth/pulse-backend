import { Controller } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Controller('database')
export class PrismaController {
  constructor(private readonly prismaService: PrismaService) {}
}
