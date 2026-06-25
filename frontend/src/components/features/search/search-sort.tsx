'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function SearchSort() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get('sort') || 'newest';

  const handleSortChange = (value: string | null) => {
    if (!value) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', value);
    router.push(`/search?${params.toString()}`);
  };

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm text-[#A1A1AA]">Sắp xếp theo:</span>
      <Select
        value={currentSort}
        onValueChange={(val) => handleSortChange(val || '')}
      >
        <SelectTrigger className="w-[180px] bg-[#1A1633] border-[#2A254D] text-white">
          <SelectValue placeholder="Sắp xếp" />
        </SelectTrigger>
        <SelectContent className="bg-[#1A1633] border-[#2A254D] text-white">
          <SelectItem value="newest">Mới nhất</SelectItem>
          <SelectItem value="upcoming">Sắp diễn ra</SelectItem>
          <SelectItem value="price-asc">Giá tăng dần</SelectItem>
          <SelectItem value="price-desc">Giá giảm dần</SelectItem>
          <SelectItem value="trending">Nổi bật nhất</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
