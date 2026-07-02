import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class UpdateArtistBioDto {
  @ApiProperty({ description: 'Final artist bio shown on concert page' })
  @IsString()
  @MaxLength(3000)
  artist_bio: string;
}
