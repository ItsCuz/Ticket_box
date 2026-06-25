import { Injectable, InternalServerErrorException } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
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
      const presignedUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn: 300,
      });

      // Build the final public URL that will be stored in DB
      // Uses CloudFront domain if configured, otherwise fallbacks to S3 domain
      const cloudfrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN;
      const publicUrl = cloudfrontDomain
        ? `https://${cloudfrontDomain}/${uniqueFileName}`
        : `https://${this.bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${uniqueFileName}`;

      return {
        presignedUrl,
        publicUrl,
      };
    } catch (error) {
      console.error('Error generating presigned URL', error);
      throw new InternalServerErrorException('Could not generate upload URL');
    }
  }
  async deleteFile(fileUrl: string) {
    try {
      if (!fileUrl) return;

      // Extract the object key from the URL
      // E.g., https://d2xyz.cloudfront.net/profiles/xyz.jpg -> profiles/xyz.jpg
      // E.g., https://ticket-box-hcmus.s3.ap-southeast-1.amazonaws.com/profiles/xyz.jpg -> profiles/xyz.jpg
      const url = new URL(fileUrl);
      // url.pathname starts with '/' so we substring(1)
      const key = url.pathname.substring(1);

      if (!key) return;

      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
    } catch (error) {
      console.error('Error deleting file from S3:', error);
      // We don't throw an error here because failing to delete an old avatar shouldn't break the user update flow
    }
  }
}
