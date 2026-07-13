import {
  Controller,
  Get,
  Query,
  UseGuards,
  BadRequestException,
  Delete,
  Body,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../../core/gateway/guards/jwt-auth.guard';

interface UploadedLocalFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Get('presign')
  @UseGuards(JwtAuthGuard) // Protect this endpoint so only logged-in users can upload
  async getPresignedUrl(
    @Query('fileName') fileName: string,
    @Query('fileType') fileType: string,
    @Query('folder') folder: string,
  ) {
    if (!fileName || !fileType) {
      throw new BadRequestException(
        'fileName and fileType are required query parameters',
      );
    }

    // Validate folder to prevent arbitrary path uploads
    const allowedFolders = [
      'events',
      'profiles',
      'layouts',
      'documents',
      'misc',
    ];
    const targetFolder = allowedFolders.includes(folder) ? folder : 'misc';

    return this.uploadService.generatePresignedUrl(
      fileName,
      fileType,
      targetFolder,
    );
  }

  @Post('local')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadLocal(
    @UploadedFile() file: UploadedLocalFile | undefined,
    @Body('folder') folder: string,
  ) {
    if (!file) {
      throw new BadRequestException('file is required');
    }

    const allowedTypes = [
      'image/svg+xml',
      'application/pdf',
      'text/csv',
      'image/png',
      'image/jpeg',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported file type');
    }

    return this.uploadService.saveLocalFile(file, folder);
  }

  @Delete()
  @UseGuards(JwtAuthGuard)
  async deleteFile(@Body('fileUrl') fileUrl: string) {
    if (!fileUrl) {
      throw new BadRequestException('fileUrl is required');
    }
    await this.uploadService.deleteFile(fileUrl);
    return { success: true, message: 'File deleted successfully' };
  }
}
