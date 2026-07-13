import React from 'react';

export default function SportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-full bg-[#080808]">{children}</div>;
}
