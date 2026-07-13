import React from 'react';

export default function FestivalsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-full bg-[#050510]">{children}</div>;
}
