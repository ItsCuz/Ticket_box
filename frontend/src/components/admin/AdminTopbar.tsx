'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  Settings,
  User,
  ChevronRight,
  LogOut,
  Ticket,
  Users,
  Box,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';
import {
  globalSearch,
  getHeaderNotifications,
  SearchResult,
  HeaderNotification,
} from '@/lib/api/admin/header';
import { logout } from '@/lib/api/auth';

export function AdminTopbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();

  const [isCmdKOpen, setIsCmdKOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Dynamic Breadcrumbs
  const pathSegments = pathname.split('/').filter(Boolean);

  // Command Palette listener
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCmdKOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // ignore
    } finally {
      clearAuth();
      router.push('/admin/login');
    }
  };

  return (
    <>
      <header className="h-16 bg-[#0B0F19]/70 backdrop-blur-xl border-b border-gray-800/60 flex items-center justify-between px-6 sticky top-0 z-40 transition-all duration-300 shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
        {/* Left: Breadcrumbs */}
        <div className="flex items-center flex-1">
          <nav className="flex" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-2">
              {pathSegments.map((segment, index) => {
                const isLast = index === pathSegments.length - 1;
                const formattedSegment =
                  segment.charAt(0).toUpperCase() +
                  segment.slice(1).replace('-', ' ');
                return (
                  <li key={segment} className="flex items-center">
                    {index > 0 && (
                      <ChevronRight className="h-4 w-4 text-gray-600 mx-1" />
                    )}
                    <span
                      className={cn(
                        'text-sm font-medium transition-colors',
                        isLast
                          ? 'text-gray-100'
                          : 'text-gray-500 hover:text-gray-300',
                      )}
                    >
                      {formattedSegment}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          {/* Cmd+K Search Button */}
          <button
            onClick={() => setIsCmdKOpen(true)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#121212]/80 border border-gray-800 hover:border-gray-700 text-gray-400 hover:text-gray-200 transition-colors shadow-inner"
          >
            <Search className="h-4 w-4" />
            <span className="text-sm">Search...</span>
            <kbd className="ml-4 hidden sm:inline-flex h-5 items-center gap-1 rounded border border-gray-800 bg-gray-900 px-1.5 font-mono text-[10px] font-medium text-gray-400">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>

          {/* System Uptime */}
          <div className="hidden lg:flex items-center gap-1 border-x border-gray-800/60 px-4 mx-1">
            <div className="text-right">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">
                System Uptime
              </div>
              <div className="text-sm text-emerald-400/90 font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
                99.99%
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-gray-800/50 transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] ring-2 ring-[#0B0F19]" />
            </button>
            {isNotifOpen && (
              <NotificationDropdown onClose={() => setIsNotifOpen(false)} />
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative ml-2">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 focus:outline-none"
            >
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-500 to-emerald-500 p-[2px] shadow-lg">
                <div className="h-full w-full rounded-full bg-[#121212] flex items-center justify-center overflow-hidden">
                  {user?.avatar_url ? (
                    <Image
                      src={user.avatar_url}
                      alt="Avatar"
                      width={32}
                      height={32}
                      className="object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </div>
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#121212]/90 backdrop-blur-xl border border-gray-800 shadow-2xl overflow-hidden py-1 z-50">
                <div className="px-4 py-3 border-b border-gray-800/50">
                  <p className="text-sm font-medium text-white">
                    {user?.full_name || 'Admin User'}
                  </p>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    {user?.email || 'admin@ticketbox.vn'}
                  </p>
                  <span className="inline-block mt-2 px-2 py-0.5 bg-purple-500/10 text-purple-400 text-[10px] font-bold uppercase rounded border border-purple-500/20">
                    {user?.role || 'SUPER_ADMIN'}
                  </span>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => {
                      router.push('/admin/profile');
                      setIsProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 flex items-center gap-2 transition-colors"
                  >
                    <User className="h-4 w-4" /> My Profile
                  </button>
                  <button
                    onClick={() => {
                      router.push('/admin/settings/general');
                      setIsProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 flex items-center gap-2 transition-colors"
                  >
                    <Settings className="h-4 w-4" /> System Config
                  </button>
                </div>
                <div className="py-1 border-t border-gray-800/50">
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Command Palette Overlay */}
      {isCmdKOpen && (
        <CommandPalette
          onClose={() => setIsCmdKOpen(false)}
          onNavigate={(url) => {
            router.push(url);
            setIsCmdKOpen(false);
          }}
        />
      )}
    </>
  );
}

// --- Sub Components ---

function CommandPalette({
  onClose,
  onNavigate,
}: {
  onClose: () => void;
  onNavigate: (url: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const fetchResults = async () => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }
      try {
        setLoading(true);
        const res = await globalSearch(query);
        setResults(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(fetchResults, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] sm:pt-[20vh] px-4">
      <div
        className="fixed inset-0 bg-[#0B0F19]/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl transform overflow-hidden rounded-xl bg-[#121212] border border-gray-800 shadow-2xl transition-all">
        <div className="flex items-center border-b border-gray-800 px-4 py-3">
          <Search className="h-5 w-5 text-gray-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent border-0 px-3 py-1 text-white placeholder-gray-500 focus:outline-none focus:ring-0 sm:text-lg"
            placeholder="Search events, users, or orders..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="hidden sm:inline-flex rounded border border-gray-800 bg-gray-900 px-1.5 font-mono text-[10px] font-medium text-gray-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-500">
              Searching...
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-1">
              {results.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.url)}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left rounded-lg hover:bg-gray-800/50 transition-colors group"
                >
                  <div
                    className={cn(
                      'flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center',
                      item.type === 'EVENT'
                        ? 'bg-purple-500/10 text-purple-500'
                        : item.type === 'USER'
                          ? 'bg-blue-500/10 text-blue-500'
                          : 'bg-emerald-500/10 text-emerald-500',
                    )}
                  >
                    {item.type === 'EVENT' && <Ticket className="h-4 w-4" />}
                    {item.type === 'USER' && <Users className="h-4 w-4" />}
                    {item.type === 'ORDER' && <Box className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : query.length >= 2 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No results found for &quot;{query}&quot;.
            </div>
          ) : (
            <div className="p-4 text-xs text-gray-600 text-center">
              Type at least 2 characters to search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NotificationDropdown({ onClose }: { onClose: () => void }) {
  const [notifs, setNotifs] = useState<HeaderNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const data = await getHeaderNotifications();
        setNotifs(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifs();
  }, []);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-xl bg-[#121212]/95 backdrop-blur-xl border border-gray-800 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] overflow-hidden z-50">
        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Notifications</h3>
          <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">
            {notifs.filter((n) => !n.is_read).length} New
          </span>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-xs text-gray-500">
              Loading...
            </div>
          ) : notifs.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              You&apos;re all caught up!
            </div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {notifs.map((n) => (
                <div
                  key={n.id}
                  className="p-4 hover:bg-gray-800/30 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'mt-0.5 shrink-0 w-2 h-2 rounded-full',
                        !n.is_read
                          ? 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]'
                          : 'bg-transparent',
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          'text-sm mb-0.5',
                          !n.is_read
                            ? 'font-semibold text-gray-100'
                            : 'text-gray-400',
                        )}
                      >
                        {n.subject || 'System Notification'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {n.type.replace('_', ' ').toLowerCase()}
                      </p>
                      <p className="text-[10px] text-gray-600 mt-1 font-mono">
                        {new Date(n.created_at).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-2 border-t border-gray-800 bg-[#0B0F19]/50 text-center">
          <button className="text-xs text-purple-400 hover:text-purple-300 font-medium transition-colors">
            Mark all as read
          </button>
        </div>
      </div>
    </>
  );
}
