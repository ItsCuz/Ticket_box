'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Ticket,
  Users,
  BarChart3,
  Settings,
  ChevronDown,
  Menu,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SubMenuItem = {
  title: string;
  href: string;
};

type MenuItem = {
  title: string;
  icon: React.ElementType;
  href?: string;
  subItems?: SubMenuItem[];
};

const menuItems: MenuItem[] = [
  {
    title: 'Dashboard',
    icon: LayoutDashboard,
    href: '/admin/dashboard',
  },
  {
    title: 'Event Approval',
    icon: Ticket,
    subItems: [
      { title: 'Pending Review', href: '/admin/events/pending' },
      { title: 'All Events', href: '/admin/events' },
    ],
  },
  {
    title: 'User & Role',
    icon: Users,
    subItems: [
      { title: 'Audiences', href: '/admin/users/audiences' },
      { title: 'Organizers', href: '/admin/users/organizers' },
      { title: 'Banned Users', href: '/admin/users/banned' },
    ],
  },
  {
    title: 'System Audit',
    icon: ShieldAlert,
    href: '/admin/audit',
  },
  {
    title: 'Global Analytics',
    icon: BarChart3,
    href: '/admin/analytics',
  },
  {
    title: 'System Config',
    icon: Settings,
    subItems: [
      { title: 'General', href: '/admin/settings/general' },
      { title: 'Gateways', href: '/admin/settings/gateways' },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  const toggleMenu = (title: string) => {
    if (collapsed) {
      setCollapsed(false);
      setOpenMenus({ [title]: true });
      return;
    }
    setOpenMenus((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const isActive = (item: MenuItem) => {
    if (item.href && pathname.startsWith(item.href)) return true;
    if (item.subItems?.some((sub) => pathname.startsWith(sub.href)))
      return true;
    return false;
  };

  return (
    <aside
      className={cn(
        'bg-[#0B0F19] text-gray-400 border-r border-gray-800 transition-all duration-300 flex flex-col h-screen sticky top-0',
        collapsed ? 'w-[80px]' : 'w-[260px]',
      )}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <Ticket className="w-5 h-5 text-white transform -rotate-12" />
            </div>
            <div className="flex flex-col">
              <span className="text-white font-bold text-[15px] tracking-wide leading-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-emerald-400">
                TicketBox
              </span>
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest leading-tight">
                Admin
              </span>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'p-2 rounded-md hover:bg-gray-800 text-gray-300',
            collapsed && 'mx-auto',
          )}
        >
          <Menu size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-1 px-3">
        {menuItems.map((item) => {
          const active = isActive(item);
          const isOpen = openMenus[item.title] || active;

          return (
            <div key={item.title} className="mb-1">
              {item.subItems ? (
                <button
                  onClick={() => toggleMenu(item.title)}
                  className={cn(
                    'w-full flex items-center justify-between p-3 rounded-lg transition-colors group relative',
                    active
                      ? 'text-purple-400 bg-purple-900/10'
                      : 'hover:bg-gray-800 hover:text-white',
                  )}
                >
                  {active && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-purple-500 rounded-r-full shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
                  )}
                  <div className="flex items-center gap-3">
                    <item.icon
                      size={20}
                      className={cn(
                        active && 'drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]',
                      )}
                    />
                    {!collapsed && (
                      <span className="font-medium text-sm">{item.title}</span>
                    )}
                  </div>
                  {!collapsed && (
                    <ChevronDown
                      size={16}
                      className={cn(
                        'transition-transform duration-200',
                        isOpen && 'rotate-180',
                      )}
                    />
                  )}
                </button>
              ) : (
                <Link
                  href={item.href!}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg transition-colors group relative',
                    active
                      ? 'text-purple-400 bg-purple-900/10'
                      : 'hover:bg-gray-800 hover:text-white',
                    collapsed && 'justify-center',
                  )}
                >
                  {active && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-purple-500 rounded-r-full shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
                  )}
                  <item.icon
                    size={20}
                    className={cn(
                      active && 'drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]',
                    )}
                  />
                  {!collapsed && (
                    <span className="font-medium text-sm">{item.title}</span>
                  )}
                </Link>
              )}

              {/* Sub items */}
              {!collapsed && item.subItems && (
                <div
                  className={cn(
                    'overflow-hidden transition-all duration-300',
                    isOpen ? 'max-h-40 mt-1 opacity-100' : 'max-h-0 opacity-0',
                  )}
                >
                  <div className="pl-11 pr-3 py-1 space-y-1">
                    {item.subItems.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.title}
                          href={sub.href}
                          className={cn(
                            'block py-2 px-3 rounded-md text-sm transition-colors relative',
                            subActive
                              ? 'text-purple-400 font-medium'
                              : 'text-gray-500 hover:text-white hover:bg-gray-800',
                          )}
                        >
                          {subActive && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
                          )}
                          {sub.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          {!collapsed && (
            <span className="text-emerald-500 text-sm font-medium">
              System Optimal
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}
