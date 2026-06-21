import React from 'react';

export default function CustomerHomePage() {
  return (
    <div className="flex flex-col min-h-[200vh] items-center pt-24 px-4">
      <div className="max-w-3xl text-center space-y-6">
        <h1 className="text-5xl font-extrabold text-white tracking-tight">
          Săn vé sự kiện <span className="text-primary">cực đỉnh</span> cùng
          TicketBox
        </h1>
        <p className="text-lg text-[#A1A1AA]">
          Trang web này được thiết kế với chiều cao 200vh để bạn có thể cuộn
          chuột (scroll) xuống dưới. Hãy cuộn để xem hiệu ứng Glassmorphism của
          thanh Header ở trên hoạt động như thế nào!
        </p>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl bg-[#0C0A20]/80 border border-[#2A254D] shadow-xl"
            >
              <div className="h-40 w-full bg-[#1C1836] rounded-xl mb-4 animate-pulse"></div>
              <h3 className="text-xl font-bold text-white mb-2">
                Sự kiện mẫu {i + 1}
              </h3>
              <p className="text-[#A1A1AA] text-sm">
                Mô tả ngắn gọn về sự kiện này. Cuộn qua banner này để xem nó
                nhòe đi dưới thanh Menu Bar phía trên.
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
