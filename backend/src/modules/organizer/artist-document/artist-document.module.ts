import { Module } from '@nestjs/common';
import { ArtistDocumentController } from './artist-document.controller';
import { ArtistDocumentService } from './artist-document.service';

@Module({
  controllers: [ArtistDocumentController],
  providers: [ArtistDocumentService],
})
export class ArtistDocumentModule {}
