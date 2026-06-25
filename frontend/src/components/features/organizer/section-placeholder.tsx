import Link from 'next/link';
import { ArrowLeft, type LucideIcon } from 'lucide-react';

interface OrganizerSectionPlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function OrganizerSectionPlaceholder({
  title,
  description,
  icon: Icon,
}: OrganizerSectionPlaceholderProps) {
  return (
    <div className="mx-auto max-w-7xl">
      <p className="text-sm text-[#8E89A8]">Organizer Console</p>
      <h1 className="mt-1 text-2xl font-semibold">{title}</h1>

      <div className="mt-8 flex min-h-72 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
        <Icon className="size-9 text-primary" />
        <p className="mt-4 max-w-md text-sm leading-6 text-[#AAA5C0]">
          {description}
        </p>
        <Link
          href="/organizer/dashboard"
          className="mt-5 inline-flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="size-4" />
          Quay lại tổng quan
        </Link>
      </div>
    </div>
  );
}
