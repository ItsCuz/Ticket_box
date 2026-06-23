import React from 'react';
import { Search, Bell, Settings, User } from 'lucide-react';

export function AdminTopbar() {
  return (
    <header className="h-16 bg-[#0B0F19] border-b border-gray-800 flex items-center justify-between px-6 sticky top-0 z-10">
      {/* Search */}
      <div className="flex items-center flex-1">
        <div className="relative w-full max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-800 rounded-md leading-5 bg-[#121212] text-gray-300 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors"
            placeholder="Search resources, logs, or transactions..."
          />
        </div>
      </div>

      {/* Right Icons */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1 border-r border-gray-800 pr-4 mr-2">
          <div className="text-right">
            <div className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
              System Uptime
            </div>
            <div className="text-sm text-gray-300 font-mono">
              99.994% | 45d 12h 34m
            </div>
          </div>
        </div>

        <button className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-gray-800 transition-colors relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] ring-2 ring-[#0B0F19]" />
        </button>

        <button className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-gray-800 transition-colors">
          <Settings className="h-5 w-5" />
        </button>

        <button className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-gray-800 transition-colors">
          <User className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
