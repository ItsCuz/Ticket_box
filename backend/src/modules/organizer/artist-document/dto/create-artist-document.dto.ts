import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';

export class CreateArtistDocumentDto {
  @ApiProperty({ description: 'Owned concert id' })
  @IsUUID()
  concert_id: string;

  @ApiProperty({ description: 'Public PDF URL stored on S3 or CloudFront' })
  @IsUrl({ require_tld: false })
  @MaxLength(1000)
  file_url: string;

  @ApiProperty({ description: 'Original uploaded file name' })
  @IsString()
  @MaxLength(255)
  file_name: string;
}
