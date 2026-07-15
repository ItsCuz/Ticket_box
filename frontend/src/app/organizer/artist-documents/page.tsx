'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Save,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toFrontendAssetUrl, uploadFile } from '@/lib/api/upload';
import {
  getApiErrorMessage,
  getOrganizerConcerts,
  type OrganizerConcert,
} from '@/lib/organizer-concerts';
import {
  createArtistDocument,
  generateArtistBio,
  getArtistDocuments,
  getDocumentFileName,
  updateArtistBio,
  type ArtistDocument,
  type ArtistDocumentListResponse,
  type ProcessingStatus,
} from '@/lib/organizer-artist-documents';
import { formatOrganizerDate } from '@/lib/organizer-insights';

const emptyDocuments: ArtistDocumentListResponse = {
  items: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  },
};

function getStatusStyle(status: ProcessingStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
    case 'PROCESSING':
      return 'border-amber-400/25 bg-amber-400/10 text-amber-300';
    case 'FAILED':
      return 'border-red-400/25 bg-red-400/10 text-red-300';
    default:
      return 'border-sky-400/25 bg-sky-400/10 text-sky-300';
  }
}

function StatusIcon({ status }: { status: ProcessingStatus }) {
  if (status === 'COMPLETED') return <CheckCircle2 className="size-4" />;
  if (status === 'FAILED') return <XCircle className="size-4" />;
  if (status === 'PROCESSING')
    return <LoaderCircle className="size-4 animate-spin" />;
  return <FileText className="size-4" />;
}

export default function OrganizerArtistDocumentsPage() {
  const [concerts, setConcerts] = useState<OrganizerConcert[]>([]);
  const [selectedConcertId, setSelectedConcertId] = useState('');
  const [documents, setDocuments] =
    useState<ArtistDocumentListResponse>(emptyDocuments);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [bioDraft, setBioDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [generatingId, setGeneratingId] = useState('');
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchDocuments = useCallback(
    () =>
      getArtistDocuments({
        page: 1,
        limit: 10,
        concert_id: selectedConcertId || undefined,
      }),
    [selectedConcertId],
  );

  const refreshDocuments = useCallback(async () => {
    const result = await fetchDocuments();
    setDocuments(result);
  }, [fetchDocuments]);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getOrganizerConcerts({
        page: 1,
        limit: 50,
        sort: 'starts_at',
        order: 'desc',
      }),
      fetchDocuments(),
    ])
      .then(([concertResult, documentResult]) => {
        if (!isMounted) return;
        setConcerts(concertResult.items);
        setDocuments(documentResult);
      })
      .catch((requestError) => {
        if (isMounted) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [fetchDocuments]);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedConcertId) {
      setError('Vui lòng chọn concert trước khi upload PDF.');
      return;
    }
    if (!selectedFile) {
      setError('Vui lòng chọn file PDF.');
      return;
    }

    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setError('Chỉ hỗ trợ upload file PDF.');
      return;
    }

    setError('');
    setSuccessMessage('');
    setIsUploading(true);

    try {
      const fileUrl = await uploadFile(selectedFile, 'documents');
      await createArtistDocument({
        concert_id: selectedConcertId,
        file_url: fileUrl,
        file_name: selectedFile.name,
      });
      setSelectedFile(null);
      setSuccessMessage('Đã upload PDF nghệ sĩ.');
      await refreshDocuments();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateBio = async (document: ArtistDocument) => {
    setGeneratingId(document.id);
    setError('');
    setSuccessMessage('');

    try {
      const result = await generateArtistBio(document.id);
      setBioDraft(result.concert.artist_bio);
      setSuccessMessage('Gemini đã sinh Artist Bio và cập nhật concert.');
      await refreshDocuments();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      await refreshDocuments();
    } finally {
      setGeneratingId('');
    }
  };

  const handleSaveBio = async () => {
    if (!selectedConcertId) {
      setError('Vui lòng chọn concert trước khi lưu Artist Bio.');
      return;
    }

    setIsSavingBio(true);
    setError('');
    setSuccessMessage('');

    try {
      await updateArtistBio(selectedConcertId, bioDraft);
      setSuccessMessage('Đã lưu Artist Bio thủ công.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSavingBio(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="text-sm text-[#8E89A8]">Organizer Console</p>
        <h1 className="mt-1 text-2xl font-semibold">AI Artist Bio</h1>
        <p className="mt-2 text-sm text-[#AAA5C0]">
          Upload PDF press kit, gọi Gemini để sinh bio nghệ sĩ và cho phép chỉnh
          lại trước khi publish.
        </p>
      </header>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {successMessage && (
        <p className="border-l-2 border-emerald-400 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
          {successMessage}
        </p>
      )}

      <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <div className="space-y-6">
          <form
            className="space-y-4 border border-white/10 bg-[#0D0B1D] p-5"
            onSubmit={handleUpload}
          >
            <div>
              <h2 className="font-semibold">Upload PDF nghệ sĩ</h2>
              <p className="mt-1 text-sm text-[#8E89A8]">
                PDF sẽ được upload lên S3. Backend tải file, trích xuất và làm
                sạch text trước khi gọi Gemini.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="artist-concert"
                className="text-sm text-[#AAA5C0]"
              >
                Concert
              </label>
              <select
                id="artist-concert"
                value={selectedConcertId}
                onChange={(event) => {
                  const concertId = event.target.value;
                  const concert =
                    concerts.find((item) => item.id === concertId) ?? null;
                  setSelectedConcertId(concertId);
                  setBioDraft(concert?.artist_bio ?? '');
                  setError('');
                  setSuccessMessage('');
                  setIsLoading(true);
                }}
                className="h-11 w-full border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
              >
                <option value="">Tất cả concert</option>
                {concerts.map((concert) => (
                  <option key={concert.id} value={concert.id}>
                    {concert.title}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center border border-dashed border-white/20 px-4 text-center hover:border-primary/60">
              <FileText className="size-8 text-primary" />
              <span className="mt-3 text-sm font-medium">
                {selectedFile ? selectedFile.name : 'Chọn file PDF'}
              </span>
              <span className="mt-1 text-xs text-[#8E89A8]">
                Khuyến nghị dưới 10MB để Gemini xử lý nhanh.
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(event) => {
                  setSelectedFile(event.target.files?.[0] ?? null);
                }}
              />
            </label>

            <Button
              type="submit"
              className="w-full"
              disabled={isUploading || !selectedConcertId || !selectedFile}
            >
              {isUploading ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <UploadCloud />
              )}
              Upload PDF
            </Button>
          </form>

          <div className="space-y-3 border border-white/10 bg-[#0D0B1D] p-5">
            <div>
              <h2 className="font-semibold">Artist Bio hiện tại</h2>
              <p className="mt-1 text-sm text-[#8E89A8]">
                Có thể chỉnh tay sau khi Gemini sinh nội dung.
              </p>
            </div>
            <textarea
              value={bioDraft}
              onChange={(event) => setBioDraft(event.target.value)}
              rows={9}
              className="w-full resize-none border border-[#2A254D] bg-[#0C0A20] px-4 py-3 text-sm text-white outline-none focus:border-primary"
              placeholder="Chọn concert để xem hoặc nhập Artist Bio..."
            />
            <Button
              type="button"
              variant="outline"
              disabled={isSavingBio || !selectedConcertId}
              onClick={() => void handleSaveBio()}
            >
              {isSavingBio ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Save />
              )}
              Lưu bio
            </Button>
          </div>
        </div>

        <section className="space-y-4">
          <div className="grid gap-px overflow-hidden rounded-md border border-white/10 bg-white/10 sm:grid-cols-3">
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">Tài liệu</p>
              <p className="mt-2 text-2xl font-semibold">
                {documents.pagination.total}
              </p>
            </div>
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">Concert đang lọc</p>
              <p className="mt-2 text-2xl font-semibold">
                {selectedConcertId ? '1' : concerts.length}
              </p>
            </div>
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">AI Provider</p>
              <p className="mt-2 text-2xl font-semibold">Gemini</p>
            </div>
          </div>

          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
              <LoaderCircle className="size-4 animate-spin" />
              Đang tải tài liệu nghệ sĩ...
            </div>
          ) : documents.items.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
              <Bot className="size-9 text-primary" />
              <p className="mt-4 font-medium">Chưa có PDF nghệ sĩ</p>
              <p className="mt-1 max-w-md text-sm text-[#8E89A8]">
                Upload press kit hoặc hồ sơ nghệ sĩ để Gemini sinh phần giới
                thiệu cho concert.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10">
              {documents.items.map((document) => (
                <article key={document.id} className="space-y-4 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium text-white">
                        {getDocumentFileName(document.file_url)}
                      </p>
                      <p className="mt-1 text-xs text-[#8E89A8]">
                        {document.concert?.title ?? 'Concert'} ·{' '}
                        {formatOrganizerDate(document.created_at)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${getStatusStyle(
                        document.status,
                      )}`}
                    >
                      <StatusIcon status={document.status} />
                      {document.status}
                    </span>
                  </div>

                  {document.error_message && (
                    <p className="border-l-2 border-red-400 bg-red-400/10 px-3 py-2 text-xs text-red-200">
                      {document.error_message}
                    </p>
                  )}

                  {document.raw_text && document.status !== 'UPLOADED' && (
                    <details className="border border-white/10 bg-black/20 p-3 text-xs text-[#AAA5C0]">
                      <summary className="cursor-pointer font-medium text-white">
                        Xem text đã trích xuất/làm sạch
                      </summary>
                      <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap break-words font-mono leading-5">
                        {document.raw_text.slice(0, 1200)}
                        {document.raw_text.length > 1200 ? '\n...' : ''}
                      </pre>
                    </details>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={toFrontendAssetUrl(document.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center justify-center border border-[#352F5F] px-4 text-sm text-white hover:bg-[#352F5F]/40"
                    >
                      Mở PDF
                    </a>
                    <Button
                      type="button"
                      disabled={Boolean(generatingId)}
                      onClick={() => void handleGenerateBio(document)}
                    >
                      {generatingId === document.id ? (
                        <LoaderCircle className="animate-spin" />
                      ) : (
                        <Bot />
                      )}
                      Generate bio
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
