import React from 'react';
import { CustomerHeader } from '@/components/layout/customer/header';
import { CustomerFooter } from '@/components/layout/customer/footer';

export default function ConcertsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <CustomerHeader />
      <main className="flex-1">{children}</main>
      <CustomerFooter />
    </div>
  );
}
