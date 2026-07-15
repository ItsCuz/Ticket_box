import { axiosInstance } from '../axios';

export interface PresignedUrlResponse {
  presignedUrl: string;
  publicUrl: string;
}

export function toFrontendAssetUrl(url: string): string {
  if (typeof window === 'undefined') return url;

  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'localhost' && parsed.port === '3000') {
      return `${window.location.origin}${parsed.pathname}`;
    }
  } catch {
    return url;
  }

  return url;
}

/**
 * Uploads a file directly to AWS S3 using a backend-generated presigned URL.
 * Returns the final public CloudFront URL.
 */
export const uploadFile = async (
  file: File,
  folder: 'events' | 'profiles' | 'layouts' | 'documents' | 'misc' = 'misc',
): Promise<string> => {
  try {
    // 1. Get presigned URL from backend
    const presignRes = await axiosInstance.get<PresignedUrlResponse>(
      '/upload/presign',
      {
        params: {
          fileName: file.name,
          fileType: file.type,
          folder,
        },
      },
    );

    const { presignedUrl, publicUrl } = presignRes.data;

    // 2. Upload file directly to S3 via fetch (bypassing our axios interceptors/auth)
    const uploadRes = await fetch(presignedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });

    if (!uploadRes.ok) {
      throw new Error('Failed to upload file to S3');
    }

    // 3. Return the public CloudFront URL to save to DB
    return publicUrl;
  } catch (error) {
    console.warn('S3 upload failed, falling back to local upload.', error);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const localRes = await axiosInstance.post<PresignedUrlResponse>(
      '/upload/local',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    // Persist the backend URL. Rewriting it to the frontend origin here would
    // make backend workers fetch localhost:3001 from inside their container.
    return localRes.data.publicUrl;
  }
};

/**
 * Deletes a file from AWS S3 via backend API.
 */
export const deleteFile = async (fileUrl: string): Promise<void> => {
  await axiosInstance.delete('/upload', {
    data: { fileUrl },
  });
};
