'use client';

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SVGValidator } from './SVGValidator';
import { AnalyticsTab } from './AnalyticsTab';
import { Info, Ticket, Map, BarChart3, Users } from 'lucide-react';
import { AdminEventDetail } from '@/lib/api/admin/events';
import { StaffAssignmentsPanel } from './StaffAssignmentsPanel';

interface EventManagementTabsProps {
  event?: AdminEventDetail | null;
}

export function EventManagementTabs({ event }: EventManagementTabsProps) {
  const formattedDate = event?.starts_at
    ? new Date(event.starts_at).toLocaleString('vi-VN', {
        dateStyle: 'full',
        timeStyle: 'short',
      })
    : 'Chưa cập nhật';

  const ticketTypes = event?.ticket_types || [];

  return (
    <Tabs defaultValue="general" className="w-full mt-6">
      <TabsList className="bg-[#121212] border border-gray-800 p-1 w-full justify-start h-auto rounded-lg">
        <TabsTrigger
          value="general"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Info size={16} />
            Tổng quan & Nội dung
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="tickets"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Ticket size={16} />
            Hạng vé & Giá ({ticketTypes.length})
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="svg"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Map size={16} />
            Sơ đồ SVG
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="analytics"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <BarChart3 size={16} />
            Thống kê (Analytics)
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="staff"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Users size={16} />
            Nhân viên ({event?.assigned_staff_count ?? 0}/
            {event?.required_staff_count ?? 0})
          </div>
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        <TabsContent
          value="general"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-6 flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-1/3">
              <div className="aspect-[3/4] bg-gray-800 rounded-lg border border-gray-700 overflow-hidden relative group">
                {event?.cover_image_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={event.cover_image_url}
                    alt={event?.title || 'Cover image'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-900/50 to-[#0B0F19] flex items-center justify-center">
                    <span className="text-gray-500 font-medium">
                      No Poster Uploaded
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex-1 space-y-6 text-gray-300">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Event Title
                </h3>
                <p className="text-xl font-medium text-white">
                  {event?.title || 'Chưa cập nhật tên sự kiện'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Organizer
                  </h3>
                  <p className="text-gray-200">
                    {event?.organizer?.full_name || 'Ban tổ chức ẩn'}
                  </p>
                  {event?.organizer?.email && (
                    <p className="text-xs text-gray-400 mt-1">
                      {event.organizer.email}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Category
                  </h3>
                  <p>{event?.category || 'Chưa phân loại'}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Date & Time
                  </h3>
                  <p>{formattedDate}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Venue
                  </h3>
                  <p>{event?.venue_name || 'Chưa cập nhật địa điểm'}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-800">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Description
                </h3>
                <div className="prose prose-invert max-w-none text-sm text-gray-400 whitespace-pre-line">
                  {event?.description ||
                    'Chưa có thông tin mô tả cho sự kiện này.'}
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent
          value="tickets"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
                  <th className="p-4 font-medium">Ticket Type</th>
                  <th className="p-4 font-medium text-right">Capacity</th>
                  <th className="p-4 font-medium text-right">Sold</th>
                  <th className="p-4 font-medium text-right">Price (VND)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50 text-sm">
                {ticketTypes.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-gray-800/30">
                    <td className="p-4 font-medium text-purple-400">
                      {ticket.name}
                    </td>
                    <td className="p-4 text-right">
                      {ticket.total_quantity?.toLocaleString('vi-VN')}
                    </td>
                    <td className="p-4 text-right text-white font-medium">
                      {ticket.sold_quantity?.toLocaleString('vi-VN')}
                    </td>
                    <td className="p-4 text-right">
                      {Number(ticket.price).toLocaleString('vi-VN')} đ
                    </td>
                  </tr>
                ))}
                {ticketTypes.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500">
                      Sự kiện này chưa có hạng vé nào được cấu hình.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent
          value="svg"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <SVGValidator />
        </TabsContent>

        <TabsContent
          value="analytics"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <AnalyticsTab />
        </TabsContent>

        <TabsContent
          value="staff"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <StaffAssignmentsPanel event={event} />
        </TabsContent>
      </div>
    </Tabs>
  );
}
