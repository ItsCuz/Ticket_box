import { Users } from 'lucide-react';
import { OrganizerSectionPlaceholder } from '@/components/features/organizer/section-placeholder';

export default function OrganizerGuestsPage() {
  return (
    <OrganizerSectionPlaceholder
      title="Khách mời VIP"
      description="Chức năng upload CSV, xem tiến độ và tải báo cáo lỗi sẽ được bổ sung ở phase nghiệp vụ VIP Guest."
      icon={Users}
    />
  );
}
