import React from 'react';
import { ProfileSidebar } from '@/components/profile/ProfileSidebar';

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container mx-auto px-4 py-8 md:py-12 mt-4 min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col md:flex-row gap-8">
        <ProfileSidebar />
        <div className="flex-1 w-full max-w-full overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}
