'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';

export function SearchFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Categories
  const categories = [
    'Âm nhạc',
    'Thể thao',
    'Sân khấu',
    'Hội thảo',
    'Khóa học',
    'Triển lãm',
  ];

  // States
  const [location, setLocation] = useState<string>(
    searchParams.get('location') || 'all',
  );
  const [date, setDate] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined,
  });
  const [priceRange, setPriceRange] = useState<number[]>([0, 5000000]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.getAll('category'),
  );
  const [saleStatus, setSaleStatus] = useState<string[]>(
    searchParams.getAll('status'),
  );

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const toggleStatus = (status: string) => {
    setSaleStatus((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status],
    );
  };

  const applyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    if (location !== 'all') params.set('location', location);
    else params.delete('location');

    params.delete('category');
    selectedCategories.forEach((cat) => params.append('category', cat));

    params.delete('status');
    saleStatus.forEach((status) => params.append('status', status));

    params.set('minPrice', priceRange[0].toString());
    params.set('maxPrice', priceRange[1].toString());

    if (date?.from) params.set('dateFrom', format(date.from, 'yyyy-MM-dd'));
    else params.delete('dateFrom');

    if (date?.to) params.set('dateTo', format(date.to, 'yyyy-MM-dd'));
    else params.delete('dateTo');

    router.push(`/search?${params.toString()}`);
  };

  const resetFilters = () => {
    setLocation('all');
    setDate({ from: undefined, to: undefined });
    setPriceRange([0, 5000000]);
    setSelectedCategories([]);
    setSaleStatus([]);
    router.push('/search');
  };

  return (
    <div className="space-y-6 rounded-xl bg-[#0C0A20]/80 p-6 shadow-xl ring-1 ring-[#2A254D] sticky top-24">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Bộ lọc tìm kiếm</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="text-[#A1A1AA] hover:text-white"
        >
          Xóa lọc
        </Button>
      </div>

      <Separator className="bg-[#2A254D]" />

      {/* Địa điểm */}
      <div className="space-y-3">
        <Label className="text-white">Địa điểm</Label>
        <Select
          value={location}
          onValueChange={(value) => value && setLocation(value)}
        >
          <SelectTrigger className="bg-[#1A1633] border-[#2A254D] text-white">
            <SelectValue placeholder="Chọn khu vực" />
          </SelectTrigger>
          <SelectContent className="bg-[#1A1633] border-[#2A254D] text-white">
            <SelectItem value="all">Tất cả địa điểm</SelectItem>
            <SelectItem value="hcm">Hồ Chí Minh</SelectItem>
            <SelectItem value="hn">Hà Nội</SelectItem>
            <SelectItem value="dn">Đà Nẵng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Thời gian diễn ra */}
      <div className="space-y-3">
        <Label className="text-white">Thời gian diễn ra</Label>
        <Popover>
          <PopoverTrigger
            id="date"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'w-full justify-start text-left font-normal bg-[#1A1633] border-[#2A254D] text-white hover:bg-[#2A254D] hover:text-white',
              !date && 'text-muted-foreground',
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, 'dd/MM/yyyy', { locale: vi })} -{' '}
                  {format(date.to, 'dd/MM/yyyy', { locale: vi })}
                </>
              ) : (
                format(date.from, 'dd/MM/yyyy', { locale: vi })
              )
            ) : (
              <span className="text-[#A1A1AA]">Chọn khoảng thời gian</span>
            )}
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0 bg-[#1A1633] border-[#2A254D]"
            align="start"
          >
            <Calendar
              mode="range"
              defaultMonth={date?.from}
              selected={date}
              onSelect={setDate}
              numberOfMonths={2}
              locale={vi}
              className="text-white"
            />
          </PopoverContent>
        </Popover>
      </div>

      <Separator className="bg-[#2A254D]" />

      {/* Thể loại */}
      <div className="space-y-3">
        <Label className="text-white">Thể loại sự kiện</Label>
        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category} className="flex items-center space-x-2">
              <Checkbox
                id={`cat-${category}`}
                checked={selectedCategories.includes(category)}
                onCheckedChange={() => toggleCategory(category)}
                className="border-[#2A254D] data-[state=checked]:bg-primary"
              />
              <label
                htmlFor={`cat-${category}`}
                className="text-sm font-medium leading-none text-[#A1A1AA] peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {category}
              </label>
            </div>
          ))}
        </div>
      </div>

      <Separator className="bg-[#2A254D]" />

      {/* Giá vé */}
      <div className="space-y-4">
        <Label className="text-white">Khoảng giá vé (VNĐ)</Label>
        <Slider
          defaultValue={[0, 5000000]}
          max={10000000}
          step={50000}
          value={priceRange}
          onValueChange={(value) =>
            setPriceRange(Array.isArray(value) ? [...value] : [value, value])
          }
          className="py-4 cursor-pointer"
        />
        <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
          <span>{priceRange[0].toLocaleString()}đ</span>
          <span>{priceRange[1].toLocaleString()}đ+</span>
        </div>
      </div>

      <Separator className="bg-[#2A254D]" />

      {/* Trạng thái */}
      <div className="space-y-3">
        <Label className="text-white">Trạng thái mở bán</Label>
        <div className="space-y-2">
          {['Sắp mở bán', 'Đang mở bán'].map((status) => (
            <div key={status} className="flex items-center space-x-2">
              <Checkbox
                id={`status-${status}`}
                checked={saleStatus.includes(status)}
                onCheckedChange={() => toggleStatus(status)}
                className="border-[#2A254D] data-[state=checked]:bg-primary"
              />
              <label
                htmlFor={`status-${status}`}
                className="text-sm font-medium leading-none text-[#A1A1AA] peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {status}
              </label>
            </div>
          ))}
        </div>
      </div>

      <Button onClick={applyFilters} className="w-full mt-4">
        Áp dụng bộ lọc
      </Button>
    </div>
  );
}
