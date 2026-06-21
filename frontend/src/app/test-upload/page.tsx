'use client';

import React, { useState } from 'react';
import { ImageUpload } from '@/components/ui/image-upload';

export default function TestUploadPage() {
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  return (
    <div className="container mx-auto max-w-2xl px-4 py-20">
      <h1 className="text-3xl font-bold mb-8 text-white">
        Thử nghiệm S3 Upload
      </h1>

      <div className="bg-[#0C0A20] border border-[#2A254D] rounded-xl p-8 mb-8 shadow-xl">
        <h2 className="text-xl font-semibold mb-4 text-white">
          Upload Ảnh Sự kiện
        </h2>
        <p className="text-[#A1A1AA] text-sm mb-6">
          Tính năng này gọi API Backend lấy Presigned URL, sau đó đẩy trực tiếp
          lên S3.
        </p>

        <ImageUpload
          folder="misc"
          onUploadSuccess={(url) => setUploadedUrl(url)}
        />
      </div>

      {uploadedUrl && (
        <div className="bg-[#1C1836] p-6 rounded-xl border border-green-500/30">
          <h3 className="text-green-400 font-semibold mb-2 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500/20 text-green-500">
              ✓
            </span>
            Upload Thành Công!
          </h3>
          <p className="text-sm text-gray-400 mb-2">Đường dẫn S3 của bạn:</p>
          <a
            href={uploadedUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline break-all text-sm font-mono"
          >
            {uploadedUrl}
          </a>
        </div>
      )}
    </div>
  );
}
