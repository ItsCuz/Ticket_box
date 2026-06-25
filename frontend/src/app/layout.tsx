import type { Metadata } from 'next';
import { GoogleAuthProvider } from '@/components/auth/GoogleAuthProvider';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'TicketBox',
  description: 'Nền tảng quản lý và phân phối vé sự kiện TicketBox',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <GoogleAuthProvider>
          <AuthProvider>{children}</AuthProvider>
        </GoogleAuthProvider>
        <Toaster theme="dark" richColors position="bottom-right" />
      </body>
    </html>
  );
}
