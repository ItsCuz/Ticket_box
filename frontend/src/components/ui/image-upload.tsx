'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadFileToS3 } from '@/lib/s3-upload';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  onUploadSuccess: (url: string) => void;
  folder?: 'events' | 'profiles' | 'misc';
  className?: string;
  defaultImage?: string;
}

export function ImageUpload({
  onUploadSuccess,
  folder = 'misc',
  className,
  defaultImage,
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    defaultImage || null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file hình ảnh (JPEG, PNG, WebP...)');
      return;
    }

    // Validate file size (e.g., max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Kích thước ảnh tối đa là 5MB');
      return;
    }

    setError(null);
    setIsUploading(true);
    setProgress(0);

    // Create local preview
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      const s3Url = await uploadFileToS3(file, folder, (percent) => {
        setProgress(percent);
      });

      onUploadSuccess(s3Url);
      setIsUploading(false);
    } catch (err) {
      setError('Tải ảnh thất bại. Vui lòng thử lại.');
      setIsUploading(false);
      setPreviewUrl(defaultImage || null); // revert preview on error
    }
  };

  const handleClear = () => {
    setPreviewUrl(null);
    setError(null);
    setProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    // Depending on logic, you might want to call onUploadSuccess('') to clear the parent state
  };

  return (
    <div className={cn('w-full', className)}>
      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
        disabled={isUploading}
      />

      {!previewUrl ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-[#2A254D] bg-[#1C1836]/30 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-[#1C1836]/60 transition-colors group h-48"
        >
          <div className="h-12 w-12 rounded-full bg-[#2A254D]/50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <UploadCloud className="h-6 w-6 text-primary" />
          </div>
          <p className="text-sm font-medium text-white mb-1">
            Click để tải ảnh lên
          </p>
          <p className="text-xs text-[#A1A1AA]">
            SVG, PNG, JPG or GIF (max. 5MB)
          </p>
        </div>
      ) : (
        <div className="relative rounded-xl overflow-hidden border border-[#2A254D] bg-black/50 group h-48 w-full flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Preview"
            className={cn(
              'max-h-full max-w-full object-contain',
              isUploading && 'opacity-50 grayscale',
            )}
          />

          {isUploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
              <div className="w-16 h-16 relative flex items-center justify-center">
                <svg
                  className="animate-spin h-10 w-10 text-primary"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span className="absolute text-xs font-bold text-white">
                  {progress}%
                </span>
              </div>
            </div>
          )}

          {!isUploading && (
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
              <Button
                size="sm"
                variant="outline"
                className="border-white/20 bg-black/40"
                onClick={() => fileInputRef.current?.click()}
              >
                Đổi ảnh
              </Button>
              <Button
                size="icon"
                variant="destructive"
                className="h-9 w-9"
                onClick={handleClear}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-2 flex items-center gap-2 text-destructive text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
