import { FileText } from 'lucide-react';
import { OrganizerSectionPlaceholder } from '@/components/features/organizer/section-placeholder';

export default function OrganizerArtistDocumentsPage() {
  return (
    <OrganizerSectionPlaceholder
      title="Tài liệu nghệ sĩ"
      description="Khu vực tải PDF và theo dõi trạng thái xử lý Artist Bio sẽ được nối với module upload hiện có."
      icon={FileText}
    />
  );
}
