import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus, Prisma, ProcessingStatus } from '@prisma/client';
import { PDFParse } from 'pdf-parse';
import { PrismaService } from '../../../core/database/prisma.service';
import { ArtistDocumentQueryDto } from './dto/artist-document-query.dto';
import { CreateArtistDocumentDto } from './dto/create-artist-document.dto';
import { UpdateArtistBioDto } from './dto/update-artist-bio.dto';

interface GeminiGenerateResponse {
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

@Injectable()
export class ArtistDocumentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    organizerId: string,
    uploadedBy: string,
    dto: CreateArtistDocumentDto,
  ) {
    await this.assertOwnedConcert(organizerId, dto.concert_id);
    this.assertPdfUrl(dto.file_url);

    return this.prisma.artistDocument.create({
      data: {
        concert_id: dto.concert_id,
        uploaded_by: uploadedBy,
        file_url: dto.file_url.trim(),
        raw_text: dto.file_name.trim(),
        status: ProcessingStatus.UPLOADED,
      },
      select: this.documentSelect,
    });
  }

  async findAll(organizerId: string, query: ArtistDocumentQueryDto) {
    if (query.concert_id) {
      await this.assertOwnedConcert(organizerId, query.concert_id);
    }

    const where: Prisma.ArtistDocumentWhereInput = {
      concert: {
        organizer_id: organizerId,
        ...(query.concert_id ? { id: query.concert_id } : {}),
      },
      ...(query.status ? { status: query.status } : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.artistDocument.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        select: {
          ...this.documentSelect,
          concert: {
            select: {
              id: true,
              title: true,
              artist_name: true,
              artist_bio: true,
            },
          },
        },
      }),
      this.prisma.artistDocument.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.ceil(total / query.limit),
      },
    };
  }

  async generateBio(organizerId: string, documentId: string) {
    const document = await this.findOwnedDocument(organizerId, documentId);
    let cleanedText: string | null = null;

    await this.prisma.artistDocument.update({
      where: { id: documentId },
      data: {
        status: ProcessingStatus.PROCESSING,
        error_message: null,
      },
    });

    try {
      const pdfBuffer = await this.downloadPdf(document.file_url);
      const extractedText = await this.extractTextFromPdf(pdfBuffer);
      cleanedText = this.cleanExtractedText(extractedText);
      const bio = await this.generateBioWithGemini({
        cleanedText,
        artistName: document.concert.artist_name,
        concertTitle: document.concert.title,
      });

      const [updatedDocument, updatedConcert] = await this.prisma.$transaction([
        this.prisma.artistDocument.update({
          where: { id: documentId },
          data: {
            status: ProcessingStatus.COMPLETED,
            raw_text: cleanedText,
            error_message: null,
          },
          select: this.documentSelect,
        }),
        this.prisma.concert.update({
          where: { id: document.concert_id },
          data: { artist_bio: bio },
          select: {
            id: true,
            artist_bio: true,
          },
        }),
      ]);

      return {
        document: updatedDocument,
        concert: updatedConcert,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể sinh Artist Bio từ Gemini.';

      await this.prisma.artistDocument.update({
        where: { id: documentId },
        data: {
          status: ProcessingStatus.FAILED,
          ...(cleanedText ? { raw_text: cleanedText } : {}),
          error_message: message,
        },
      });

      throw new InternalServerErrorException({
        code: 'ARTIST_BIO_GENERATION_FAILED',
        message,
      });
    }
  }

  async updateConcertBio(
    organizerId: string,
    concertId: string,
    dto: UpdateArtistBioDto,
  ) {
    await this.assertOwnedConcert(organizerId, concertId);

    return this.prisma.concert.update({
      where: { id: concertId },
      data: { artist_bio: dto.artist_bio.trim() },
      select: {
        id: true,
        artist_bio: true,
        updated_at: true,
      },
    });
  }

  private async findOwnedDocument(organizerId: string, documentId: string) {
    const document = await this.prisma.artistDocument.findFirst({
      where: {
        id: documentId,
        concert: { organizer_id: organizerId },
      },
      select: {
        id: true,
        concert_id: true,
        file_url: true,
        status: true,
        concert: {
          select: {
            id: true,
            title: true,
            artist_name: true,
            status: true,
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'ARTIST_DOCUMENT_NOT_FOUND',
        message:
          'Không tìm thấy tài liệu nghệ sĩ hoặc bạn không có quyền truy cập.',
      });
    }

    if (
      document.concert.status === ConcertStatus.CANCELLED ||
      document.concert.status === ConcertStatus.FINISHED
    ) {
      throw new BadRequestException({
        code: 'CONCERT_NOT_EDITABLE',
        message: 'Concert đã hủy hoặc kết thúc không thể cập nhật Artist Bio.',
      });
    }

    return document;
  }

  private async assertOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: { id: true },
    });

    if (!concert) {
      throw new ForbiddenException({
        code: 'CONCERT_NOT_OWNED',
        message: 'Bạn không có quyền thao tác với concert này.',
      });
    }
  }

  private assertPdfUrl(fileUrl: string) {
    if (!fileUrl.toLowerCase().split('?')[0].endsWith('.pdf')) {
      throw new BadRequestException({
        code: 'INVALID_ARTIST_DOCUMENT',
        message: 'Tài liệu nghệ sĩ phải là file PDF.',
      });
    }
  }

  private async downloadPdf(fileUrl: string) {
    const downloadUrl = this.resolvePdfDownloadUrl(fileUrl);
    let response: Response;

    try {
      response = await fetch(downloadUrl);
    } catch {
      throw new Error(
        'Không thể tải PDF đã upload. Vui lòng kiểm tra file còn tồn tại rồi thử lại.',
      );
    }

    if (!response.ok) {
      throw new Error('Không thể tải PDF từ file_url đã lưu.');
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (
      !contentType.includes('pdf') &&
      !fileUrl.toLowerCase().includes('.pdf')
    ) {
      throw new Error('File tải về không phải PDF hợp lệ.');
    }

    const arrayBuffer = await response.arrayBuffer();
    const maxSize = 10 * 1024 * 1024;
    if (arrayBuffer.byteLength > maxSize) {
      throw new Error(
        'PDF vượt quá 10MB. Vui lòng dùng file ngắn hơn để sinh bio.',
      );
    }

    return Buffer.from(arrayBuffer);
  }

  private resolvePdfDownloadUrl(fileUrl: string) {
    try {
      const parsedUrl = new URL(fileUrl);
      const isLocalUpload =
        ['localhost', '127.0.0.1'].includes(parsedUrl.hostname) &&
        parsedUrl.pathname.startsWith('/uploads/');

      if (isLocalUpload) {
        parsedUrl.protocol = 'http:';
        parsedUrl.hostname = '127.0.0.1';
        parsedUrl.port = process.env.PORT || '3000';
      }

      return parsedUrl.toString();
    } catch {
      return fileUrl;
    }
  }

  private async generateBioWithGemini(input: {
    cleanedText: string;
    artistName: string;
    concertTitle: string;
  }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Chưa cấu hình GEMINI_API_KEY trong backend .env.');
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const maxOutputTokens = Number(
      process.env.GEMINI_MAX_OUTPUT_TOKENS || 2048,
    );
    const maxInputChars = Number(process.env.GEMINI_MAX_INPUT_CHARS || 24000);
    const sourceText = input.cleanedText.slice(0, maxInputChars);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const prompt = [
      'Bạn là chuyên gia truyền thông âm nhạc.',
      `Concert: ${input.concertTitle}.`,
      `Nghệ sĩ: ${input.artistName}.`,
      'Dựa trên phần raw text đã được trích xuất và làm sạch từ PDF hồ sơ nghệ sĩ, hãy viết phần giới thiệu nghệ sĩ để hiển thị trên trang bán vé.',
      'Yêu cầu:',
      '- Viết bằng tiếng Việt tự nhiên, hấp dẫn.',
      '- Dưới 200 từ.',
      '- Không bịa thông tin nếu PDF không nêu.',
      '- Tập trung vào phong cách âm nhạc, thành tựu, điểm nổi bật và lý do khán giả nên quan tâm.',
      '- Trả về Markdown ngắn gọn, không kèm lời giải thích ngoài nội dung bio.',
      '',
      'RAW TEXT ĐÃ LÀM SẠCH:',
      sourceText,
    ].join('\n');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens,
        },
      }),
    });

    const data = (await response.json()) as GeminiGenerateResponse;

    if (!response.ok) {
      throw new Error(data.error?.message ?? 'Gemini API trả về lỗi.');
    }

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim() ?? '';

    if (!text) {
      throw new Error('Gemini không trả về nội dung Artist Bio.');
    }

    if (data.candidates?.[0]?.finishReason === 'MAX_TOKENS') {
      throw new Error(
        `Gemini đã bị ngắt vì chạm giới hạn token (${maxOutputTokens}). Hãy tăng GEMINI_MAX_OUTPUT_TOKENS trong backend .env.`,
      );
    }

    return text;
  }

  private async extractTextFromPdf(pdfBuffer: Buffer) {
    const parser = new PDFParse({ data: new Uint8Array(pdfBuffer) });

    try {
      const result = await parser.getText();
      const text = result.text?.trim() ?? '';

      if (!text) {
        throw new Error(
          'PDF không có text có thể trích xuất. Vui lòng dùng PDF dạng text, không phải ảnh scan.',
        );
      }

      return text;
    } finally {
      await parser.destroy();
    }
  }

  private cleanExtractedText(rawText: string) {
    const cleaned = rawText
      .normalize('NFKC')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[^\S\r\n]{2,}/g, ' ')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n')
      .trim();

    if (cleaned.length < 120) {
      throw new Error(
        'PDF trích xuất được quá ít nội dung để sinh Artist Bio đáng tin cậy.',
      );
    }

    return cleaned;
  }

  private readonly documentSelect = {
    id: true,
    concert_id: true,
    uploaded_by: true,
    file_url: true,
    raw_text: true,
    status: true,
    error_message: true,
    created_at: true,
    updated_at: true,
  } satisfies Prisma.ArtistDocumentSelect;
}
