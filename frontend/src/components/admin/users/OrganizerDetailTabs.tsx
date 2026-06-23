/* eslint-disable @next/next/no-img-element */
'use client';

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, FileCheck, CalendarDays, Receipt } from 'lucide-react';

export function OrganizerDetailTabs() {
  return (
    <Tabs defaultValue="kyc" className="w-full mt-6">
      <TabsList className="bg-[#121212] border border-gray-800 p-1 w-full justify-start h-auto rounded-lg">
        <TabsTrigger
          value="company"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Building2 size={16} />
            Company Profile
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="kyc"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <FileCheck size={16} />
            KYC Documents
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="events"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <CalendarDays size={16} />
            Event Catalog
          </div>
        </TabsTrigger>
        <TabsTrigger
          value="payouts"
          className="data-[state=active]:bg-[#0B0F19] data-[state=active]:text-purple-400 text-gray-400 py-2.5 px-6"
        >
          <div className="flex items-center gap-2">
            <Receipt size={16} />
            Financial Payouts
          </div>
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        {/* Company Profile Tab */}
        <TabsContent
          value="company"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-6">
              Business Information
            </h3>
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Legal Company Name
                  </label>
                  <p className="text-gray-200 mt-1 font-medium">
                    Công ty TNHH Giải trí và Sự kiện Taylor Nation VN
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Tax Identification Number (MST)
                  </label>
                  <p className="text-gray-200 mt-1 font-mono">0109988776</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Registered Address
                  </label>
                  <p className="text-gray-200 mt-1">
                    Tầng 15, Tòa nhà Bitexco, Số 2 Hải Triều, Quận 1, TP. Hồ Chí
                    Minh
                  </p>
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Legal Representative
                  </label>
                  <p className="text-gray-200 mt-1">Ông Nguyễn Taylor</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Contact Email
                  </label>
                  <p className="text-blue-400 mt-1">partners@taylornation.vn</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Contact Phone
                  </label>
                  <p className="text-gray-200 mt-1">0909-123-456</p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* KYC Documents Tab */}
        <TabsContent
          value="kyc"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
              <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#121212]/50">
                <h3 className="font-medium text-white">
                  Business License (Giấy phép ĐKKD)
                </h3>
                <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded">
                  PDF Document
                </span>
              </div>
              <div className="flex-1 p-6 bg-gray-900/50 flex items-center justify-center min-h-[400px]">
                {/* Simulated PDF Viewer */}
                <div className="w-[80%] h-[90%] bg-white rounded shadow-2xl p-6 relative overflow-hidden flex flex-col">
                  <div className="text-center border-b-2 border-black pb-4 mb-4">
                    <h4 className="text-black font-bold text-lg uppercase font-serif">
                      Cộng Hòa Xã Hội Chủ Nghĩa Việt Nam
                    </h4>
                    <p className="text-black font-bold italic font-serif">
                      Độc lập - Tự do - Hạnh phúc
                    </p>
                  </div>
                  <h3 className="text-black text-center font-bold text-xl uppercase mb-6 font-serif">
                    Giấy Chứng Nhận
                    <br />
                    Đăng Ký Doanh Nghiệp
                  </h3>
                  <div className="space-y-3 flex-1 text-black font-serif text-sm">
                    <p>
                      <span className="font-bold">Mã số doanh nghiệp:</span>{' '}
                      0109988776
                    </p>
                    <p>
                      <span className="font-bold">Tên công ty:</span> CÔNG TY
                      TNHH GIẢI TRÍ VÀ SỰ KIỆN TAYLOR NATION VN
                    </p>
                    <p>
                      <span className="font-bold">Địa chỉ trụ sở chính:</span>{' '}
                      Tầng 15, Tòa nhà Bitexco, Số 2 Hải Triều, Phường Bến Nghé,
                      Quận 1, TP Hồ Chí Minh
                    </p>
                    <p>
                      <span className="font-bold">Vốn điều lệ:</span>{' '}
                      10,000,000,000 Đồng
                    </p>
                    <p>
                      <span className="font-bold">
                        Người đại diện theo pháp luật:
                      </span>{' '}
                      NGUYỄN TAYLOR
                    </p>
                  </div>
                  <div className="text-right text-black font-serif text-sm mt-auto">
                    <p>Hà Nội, ngày 15 tháng 06 năm 2026</p>
                    <p className="font-bold mt-1">
                      TRƯỞNG PHÒNG ĐĂNG KÝ KINH DOANH
                    </p>
                    <div className="w-24 h-24 border-4 border-red-500 rounded-full inline-flex items-center justify-center mt-2 opacity-80 rotate-12">
                      <span className="text-red-500 font-bold uppercase text-xs text-center">
                        Đã Đóng Dấu
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
              <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#121212]/50">
                <h3 className="font-medium text-white">
                  ID Card (Căn cước Công dân)
                </h3>
                <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded">
                  Image (Front & Back)
                </span>
              </div>
              <div className="flex-1 p-6 bg-gray-900/50 flex flex-col gap-6 min-h-[400px]">
                {/* Simulated ID Card Front */}
                <div className="w-full max-w-sm mx-auto aspect-[1.6] bg-[#eef2f5] rounded-xl shadow-lg relative overflow-hidden p-4 flex gap-4 border border-gray-300">
                  <div className="absolute top-2 left-0 right-0 text-center">
                    <p className="text-[10px] text-red-600 font-bold uppercase font-serif">
                      Cộng Hòa Xã Hội Chủ Nghĩa Việt Nam
                    </p>
                  </div>
                  <div className="mt-6 w-[80px] h-[100px] bg-gray-300 rounded overflow-hidden">
                    <img
                      src="https://i.pravatar.cc/150?u=a042581f4e29026024c"
                      alt="ID Photo"
                      className="w-full h-full object-cover grayscale"
                    />
                  </div>
                  <div className="mt-6 flex-1 text-black font-sans">
                    <p className="text-[10px] text-gray-500">Số / No:</p>
                    <p className="text-sm font-bold">001088012345</p>

                    <p className="text-[10px] text-gray-500 mt-1">
                      Họ và tên / Full name:
                    </p>
                    <p className="text-xs font-bold uppercase">Nguyễn Taylor</p>

                    <p className="text-[10px] text-gray-500 mt-1">
                      Ngày sinh / Date of birth:
                    </p>
                    <p className="text-xs font-medium">13/12/1989</p>

                    <p className="text-[10px] text-gray-500 mt-1">
                      Giới tính / Sex:{' '}
                      <span className="font-medium text-xs">Nam</span>
                    </p>
                  </div>
                  {/* Fake Chip */}
                  <div className="absolute top-8 left-4 w-10 h-8 bg-yellow-400/80 rounded flex items-center justify-center">
                    <div className="w-6 h-5 border border-yellow-600/50 rounded-sm"></div>
                  </div>
                </div>

                {/* Simulated ID Card Back */}
                <div className="w-full max-w-sm mx-auto aspect-[1.6] bg-[#eef2f5] rounded-xl shadow-lg relative overflow-hidden border border-gray-300 flex flex-col justify-between">
                  <div className="w-full h-10 bg-gray-800 mt-4"></div>
                  <div className="p-4 text-black text-[10px]">
                    <p className="font-bold mb-1">
                      Đặc điểm nhận dạng / Personal identification:
                    </p>
                    <p>Nốt ruồi cách 2cm dưới mép trái</p>
                    <div className="flex justify-between items-end mt-4">
                      <div className="w-16 h-16 border-2 border-dashed border-gray-400 flex items-center justify-center">
                        <span className="text-gray-400">Vân tay</span>
                      </div>
                      <div className="text-center">
                        <p>Ngày 15 tháng 12 năm 2023</p>
                        <p className="font-bold text-red-600 uppercase mt-1">
                          CỤC TRƯỞNG CỤC CS QLHC VỀ TTXH
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Event Catalog Tab */}
        <TabsContent
          value="events"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
                  <th className="p-4 font-medium">Event Name</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium text-right">Tickets Sold</th>
                  <th className="p-4 font-medium text-right">Revenue (VND)</th>
                  <th className="p-4 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50 text-sm">
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-gray-200">
                    The Eras Tour - Vietnam
                  </td>
                  <td className="p-4 text-gray-400">Dec 15, 2026</td>
                  <td className="p-4 text-right">19,000</td>
                  <td className="p-4 text-right font-medium text-purple-400">
                    47,400,000,000
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      ON_SALE
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-medium text-gray-200">
                    Taylor Swift - Reputation Stadium Tour
                  </td>
                  <td className="p-4 text-gray-400">Nov 20, 2025</td>
                  <td className="p-4 text-right">25,000</td>
                  <td className="p-4 text-right font-medium text-purple-400">
                    55,200,000,000
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/20">
                      COMPLETED
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* Payouts Tab */}
        <TabsContent
          value="payouts"
          className="m-0 focus-visible:outline-none focus-visible:ring-0"
        >
          <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
                  <th className="p-4 font-medium">Payout ID</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Related Event</th>
                  <th className="p-4 font-medium text-right">Amount (VND)</th>
                  <th className="p-4 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50 text-sm">
                <tr className="hover:bg-gray-800/30">
                  <td className="p-4 font-mono text-gray-400">PAY-900123</td>
                  <td className="p-4 text-gray-400">Nov 25, 2025</td>
                  <td className="p-4 text-gray-300">Reputation Stadium Tour</td>
                  <td className="p-4 text-right font-medium text-white">
                    52,440,000,000
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      PAID
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsContent>
      </div>
    </Tabs>
  );
}
