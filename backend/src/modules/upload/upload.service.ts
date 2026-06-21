import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  private s3Client: S3Client;
  private bucketName: string;

  constructor() {
    this.bucketName = process.env.AWS_S3_BUCKET_NAME || '';
    
    // Initialize S3 Client
    this.s3Client = new S3Client({
      region: process.env.AWS_REGION || 'ap-southeast-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });
  }

  async generatePresignedUrl(
    fileName: string,
    fileType: string,
    folder: string = 'misc',
  ) {
    try {
      // Generate a unique file name to prevent overriding
      const extension = fileName.split('.').pop();
      const uniqueFileName = `${folder}/${uuidv4()}-${Date.now()}.${extension}`;

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: uniqueFileName,
        ContentType: fileType,
        // ACL: 'public-read', // Depends on bucket configuration
      });

      // URL expires in 5 minutes (300 seconds)
      const presignedUrl = await getSignedUrl(this.s3Client, command, { expiresIn: 300 });

      // Build the final public URL that will be stored in DB
      // Note: Assuming standard S3 URL. If using CloudFront, replace this with CloudFront domain
      const publicUrl = `https://${this.bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${uniqueFileName}`;

      return {
        presignedUrl,
        publicUrl,
      };
    } catch (error) {
      console.error('Error generating presigned URL', error);
      throw new InternalServerErrorException('Could not generate upload URL');
    }
  }
}
