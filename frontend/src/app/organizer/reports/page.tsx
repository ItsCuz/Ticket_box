import { ChartNoAxesCombined } from 'lucide-react';
import { OrganizerSectionPlaceholder } from '@/components/features/organizer/section-placeholder';

export default function OrganizerReportsPage() {
  return (
    <OrganizerSectionPlaceholder
      title="Báo cáo"
      description="Doanh thu, tốc độ bán vé và tỷ lệ check-in sẽ được triển khai sau khi luồng Concert và Order hoàn chỉnh."
      icon={ChartNoAxesCombined}
    />
  );
}
