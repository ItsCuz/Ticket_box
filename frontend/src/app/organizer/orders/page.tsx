import { Ticket } from 'lucide-react';
import { OrganizerSectionPlaceholder } from '@/components/features/organizer/section-placeholder';

export default function OrganizerOrdersPage() {
  return (
    <OrganizerSectionPlaceholder
      title="Đơn hàng"
      description="Trang này sẽ hiển thị các đơn hàng thuộc những concert do tài khoản Organizer quản lý."
      icon={Ticket}
    />
  );
}
