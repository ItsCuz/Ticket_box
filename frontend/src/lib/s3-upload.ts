import { axiosInstance } from './axios';
import axios from 'axios';

/**
 * Uploads a file directly to AWS S3 using a presigned URL from the backend.
 *
 * @param file The File object to upload
 * @param folder The target folder in S3 ('events' | 'profiles' | 'layouts' | 'documents' | 'misc')
 * @param onProgress Optional callback for upload progress
 * @returns The final public S3 URL of the uploaded file
 */
export async function uploadFileToS3(
  file: File,
  folder: 'events' | 'profiles' | 'layouts' | 'documents' | 'misc' = 'misc',
  onProgress?: (progress: number) => void,
): Promise<string> {
  try {
    // Step 1: Request presigned URL from backend
    const { data } = await axiosInstance.get('/upload/presign', {
      params: {
        fileName: file.name,
        fileType: file.type,
        folder,
      },
    });

    const { presignedUrl, publicUrl } = data;

    // Step 2: Upload file directly to S3 using the presigned URL
    await axios.put(presignedUrl, file, {
      headers: {
        'Content-Type': file.type,
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total,
          );
          onProgress(percentCompleted);
        }
      },
    });

    // Return the final public URL
    return publicUrl;
  } catch (error) {
    console.error('S3 Upload Error:', error);
    throw new Error('Failed to upload file to S3');
  }
}
