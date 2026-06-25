import { OrganizerShell } from '@/components/layout/organizer/organizer-shell';

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <OrganizerShell>{children}</OrganizerShell>;
}
