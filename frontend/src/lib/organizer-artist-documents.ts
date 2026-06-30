import { axiosInstance } from '@/lib/axios';

export type ProcessingStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED';

export interface ArtistDocument {
  id: string;
  concert_id: string;
  uploaded_by: string;
  file_url: string;
  raw_text: string | null;
  status: ProcessingStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  concert?: {
    id: string;
    title: string;
    artist_name: string;
    artist_bio: string | null;
  };
}

export interface ArtistDocumentListResponse {
  items: ArtistDocument[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface ArtistDocumentQuery {
  page?: number;
  limit?: number;
  concert_id?: string;
  status?: ProcessingStatus | '';
}

export async function createArtistDocument(payload: {
  concert_id: string;
  file_url: string;
  file_name: string;
}) {
  const response = await axiosInstance.post<{
    success: true;
    data: ArtistDocument;
  }>('/organizer/artist-documents', payload);
  return response.data.data;
}

export async function getArtistDocuments(query: ArtistDocumentQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: ArtistDocumentListResponse;
  }>('/organizer/artist-documents', { params: query });
  return response.data.data;
}

export async function generateArtistBio(documentId: string) {
  const response = await axiosInstance.post<{
    success: true;
    data: {
      document: ArtistDocument;
      concert: {
        id: string;
        artist_bio: string;
      };
    };
  }>(`/organizer/artist-documents/${documentId}/generate-bio`);
  return response.data.data;
}

export async function updateArtistBio(concertId: string, artistBio: string) {
  const response = await axiosInstance.patch<{
    success: true;
    data: {
      id: string;
      artist_bio: string;
      updated_at: string;
    };
  }>(`/organizer/artist-documents/concerts/${concertId}/bio`, {
    artist_bio: artistBio,
  });
  return response.data.data;
}

export function getDocumentFileName(fileUrl: string) {
  try {
    const url = new URL(fileUrl);
    const name = url.pathname.split('/').pop();
    return name ? decodeURIComponent(name) : 'artist-document.pdf';
  } catch {
    return 'artist-document.pdf';
  }
}
