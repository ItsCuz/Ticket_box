import React from 'react';

export default function TheatersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-full bg-[#0A0505]">{children}</div>;
}
