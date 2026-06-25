'use client';

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SVGValidator } from './SVGValidator';
import { AnalyticsTab } from './AnalyticsTab';
import { Info, Ticket, Map, BarChart3 } from 'lucide-react';

export function EventManagementTabs() {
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
            Hạng vé & Giá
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
      </TabsList>

      <div className="mt-6">
        <TabsContent
          value="general"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-6 flex gap-8">
            <div className="w-1/3">
              <div className="aspect-[3/4] bg-gray-800 rounded-lg border border-gray-700 overflow-hidden relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/50 to-[#0B0F19] flex items-center justify-center">
                  <span className="text-gray-500 font-medium">
                    Event Poster (800x1200)
                  </span>
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-6 text-gray-300">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Event Title
                </h3>
                <p className="text-xl font-medium text-white">
                  The Eras Tour - Vietnam Leg
                </p>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Organizer
                  </h3>
                  <p>Taylor Nation LLC.</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Category
                  </h3>
                  <p>Music Concert</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Date & Time
                  </h3>
                  <p>Dec 15, 2026 - 19:00 PM</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Venue
                  </h3>
                  <p>My Dinh National Stadium, Hanoi</p>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-800">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Description
                </h3>
                <div className="prose prose-invert max-w-none prose-p:text-sm prose-p:text-gray-400">
                  <p>
                    Experience the music phenomenon of the decade. The Eras Tour
                    brings 17 years of music history to the stage in an
                    unforgettable 3-hour journey...
                  </p>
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
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-purple-400">VIP 1</td>
                  <td className="p-4 text-right">500</td>
                  <td className="p-4 text-right text-white font-medium">475</td>
                  <td className="p-4 text-right">8,500,000</td>
                </tr>
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-purple-400">VIP 2</td>
                  <td className="p-4 text-right">1,200</td>
                  <td className="p-4 text-right text-white font-medium">960</td>
                  <td className="p-4 text-right">6,500,000</td>
                </tr>
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-gray-300">CAT 1</td>
                  <td className="p-4 text-right">4,000</td>
                  <td className="p-4 text-right text-white font-medium">
                    4,000
                  </td>
                  <td className="p-4 text-right">4,500,000</td>
                </tr>
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-gray-300">
                    GA (Standing)
                  </td>
                  <td className="p-4 text-right">10,000</td>
                  <td className="p-4 text-right text-white font-medium">
                    6,500
                  </td>
                  <td className="p-4 text-right">2,500,000</td>
                </tr>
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
      </div>
    </Tabs>
  );
}
