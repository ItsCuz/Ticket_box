import type { Metadata } from 'next';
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
        {children}
      </body>
    </html>
  );
}
