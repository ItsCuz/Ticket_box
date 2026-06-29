import { axiosInstance } from '../axios';

export interface PresignedUrlResponse {
  presignedUrl: string;
  publicUrl: string;
}

/**
 * Uploads a file directly to AWS S3 using a backend-generated presigned URL.
 * Returns the final public CloudFront URL.
 */
export const uploadFile = async (
  file: File,
  folder: 'events' | 'profiles' | 'layouts' | 'documents' | 'misc' = 'misc',
): Promise<string> => {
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
};

/**
 * Deletes a file from AWS S3 via backend API.
 */
export const deleteFile = async (fileUrl: string): Promise<void> => {
  await axiosInstance.delete('/upload', {
    data: { fileUrl },
  });
};
