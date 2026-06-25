'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import {
  updateProfile,
  changePassword,
  getLoginHistory,
  AuditLogItem,
} from '@/lib/api/auth';
import { uploadFile, deleteFile } from '@/lib/api/upload';
import { toast } from 'sonner';
import {
  User,
  Shield,
  Activity,
  Camera,
  KeyRound,
  Save,
  Monitor,
  Smartphone,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export default function AdminProfilePage() {
  const { user, setAuth, accessToken } = useAuthStore();
  const [activeTab, setActiveTab] = useState<
    'profile' | 'security' | 'sessions'
  >('profile');

  // Profile Form
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const previousUnsavedAvatarRef = React.useRef<string | null>(null);

  // Sync state when `user` changes (e.g. after refresh or token reload)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      // If there's an existing unsaved avatar, delete it to prevent orphaned files
      if (previousUnsavedAvatarRef.current) {
        deleteFile(previousUnsavedAvatarRef.current).catch((err) => {
          console.error('Failed to delete previous unsaved avatar', err);
        });
      }

      const url = await uploadFile(file, 'profiles');
      setAvatarUrl(url);
      previousUnsavedAvatarRef.current = url; // Mark as unsaved
      toast.success('Ảnh đã được tải lên S3! Vui lòng nhấn Lưu thay đổi.');
    } catch (error) {
      console.error(error);
      toast.error('Tải ảnh thất bại. Vui lòng thử lại.');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Security Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Sessions
  const [sessions, setSessions] = useState<AuditLogItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const fetchSessions = async () => {
    try {
      setLoadingSessions(true);
      const data = await getLoginHistory();
      setSessions(data);
    } catch {
      toast.error('Failed to load login sessions.');
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'sessions') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchSessions();
    }
  }, [activeTab]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingProfile(true);
      const data = await updateProfile({
        full_name: fullName,
        avatar_url: avatarUrl,
      });
      // Update global store
      setAuth(accessToken!, data.data);
      previousUnsavedAvatarRef.current = null; // Successfully saved
      toast.success('Cập nhật thông tin cá nhân thành công!');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật.',
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    try {
      setIsSavingPassword(true);
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      toast.success('Mật khẩu đã được thay đổi thành công!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err?.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu.',
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  const parseDevice = (userAgent: string | null) => {
    if (!userAgent)
      return { type: 'Unknown', icon: <Monitor className="w-4 h-4" /> };
    if (
      userAgent.toLowerCase().includes('mobile') ||
      userAgent.toLowerCase().includes('android') ||
      userAgent.toLowerCase().includes('iphone')
    ) {
      return {
        type: 'Mobile Device',
        icon: <Smartphone className="w-4 h-4" />,
      };
    }
    return { type: 'Desktop Browser', icon: <Monitor className="w-4 h-4" /> };
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      {/* Header Profile Summary */}
      <div className="relative bg-[#0B0F19]/50 backdrop-blur-xl border border-gray-800 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.3)]">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/20 via-[#121212] to-emerald-900/20 opacity-50"></div>
        <div className="relative p-8 flex flex-col md:flex-row items-center gap-8">
          <div className="relative group">
            <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-purple-500 to-emerald-500 p-1 shadow-2xl">
              <div className="w-full h-full rounded-full bg-[#121212] overflow-hidden flex items-center justify-center">
                {avatarUrl || user?.avatar_url ? (
                  <Image
                    src={avatarUrl || user?.avatar_url || ''}
                    alt="Avatar"
                    width={112}
                    height={112}
                    className="object-cover"
                  />
                ) : (
                  <User size={48} className="text-gray-500" />
                )}
              </div>
            </div>
            <div
              className="absolute bottom-0 right-0 w-8 h-8 bg-[#121212] border border-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:bg-gray-800 cursor-pointer transition-colors shadow-lg group-hover:scale-110"
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploadingAvatar ? (
                <Loader2 size={14} className="animate-spin text-purple-500" />
              ) : (
                <Camera size={14} />
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleAvatarUpload}
            />
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              {user?.full_name || 'Admin'}
            </h1>
            <p className="text-gray-400 mt-1">{user?.email}</p>
            <div className="mt-3 flex items-center justify-center md:justify-start gap-3">
              <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold uppercase tracking-wider rounded-md">
                {user?.role}
              </span>
              <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold tracking-wider rounded-md flex items-center gap-1">
                <CheckCircle2 size={12} /> Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-1 space-y-2">
          <TabButton
            active={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            icon={<User size={18} />}
            label="Personal Info"
          />
          <TabButton
            active={activeTab === 'security'}
            onClick={() => setActiveTab('security')}
            icon={<Shield size={18} />}
            label="Security"
          />
          <TabButton
            active={activeTab === 'sessions'}
            onClick={() => setActiveTab('sessions')}
            icon={<Activity size={18} />}
            label="Login Sessions"
          />
        </div>

        <div className="md:col-span-3">
          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="bg-[#0B0F19]/60 backdrop-blur-md border border-gray-800 rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <User className="text-purple-500" />
                  Thông tin cá nhân
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Cập nhật thông tin hiển thị và liên hệ của bạn.
                </p>
              </div>

              <form onSubmit={handleProfileSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">
                      Họ và tên
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">
                      Email liên hệ
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">
                    URL Ảnh đại diện (Avatar)
                  </label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  <p className="text-xs text-gray-500">
                    Hỗ trợ định dạng hình ảnh HTTP/HTTPS chuẩn.
                  </p>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-500 hover:to-emerald-500 text-white rounded-lg font-medium transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] disabled:opacity-50"
                  >
                    {isSavingProfile ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Save size={18} />
                    )}
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <div className="bg-[#0B0F19]/60 backdrop-blur-md border border-gray-800 rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Shield className="text-red-500" />
                  Bảo mật tài khoản
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Thay đổi mật khẩu để bảo vệ tài khoản quản trị của bạn.
                </p>
              </div>

              <form
                onSubmit={handlePasswordSave}
                className="space-y-5 max-w-md"
              >
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                    <KeyRound size={14} className="text-gray-500" />
                    Mật khẩu hiện tại
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-red-500 transition-colors"
                  />
                  <p className="text-xs text-gray-500">
                    Để trống nếu bạn đăng nhập bằng Google (Chưa tạo mật khẩu).
                  </p>
                </div>

                <div className="h-px bg-gray-800/50 my-4" />

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">
                    Mật khẩu mới
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-red-500 transition-colors"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-red-500 transition-colors"
                    required
                  />
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingPassword}
                    className="flex items-center gap-2 px-6 py-2.5 bg-red-600/90 hover:bg-red-500 text-white rounded-lg font-medium transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] disabled:opacity-50"
                  >
                    {isSavingPassword ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Shield size={18} />
                    )}
                    Cập nhật mật khẩu
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SESSIONS TAB */}
          {activeTab === 'sessions' && (
            <div className="bg-[#0B0F19]/60 backdrop-blur-md border border-gray-800 rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Activity className="text-emerald-500" />
                  Lịch sử truy cập
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  10 lần đăng nhập gần nhất của tài khoản này.
                </p>
              </div>

              {loadingSessions ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-12 text-center text-gray-500 border border-dashed border-gray-800 rounded-xl">
                  Chưa có lịch sử đăng nhập nào.
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => {
                    const device = parseDevice(session.user_agent);
                    const isSuccess = session.status === 'SUCCESS';

                    return (
                      <div
                        key={session.id}
                        className="p-4 bg-[#121212] border border-gray-800/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-gray-700 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                              isSuccess
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-red-500/10 text-red-500',
                            )}
                          >
                            {device.icon}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-200 font-medium">
                                {session.ip_address}
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] uppercase font-bold px-2 py-0.5 rounded border',
                                  isSuccess
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                    : 'bg-red-500/10 border-red-500/20 text-red-400',
                                )}
                              >
                                {isSuccess ? 'Thành công' : 'Thất bại'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1 max-w-sm">
                              {session.user_agent || 'Unknown Browser/Device'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm text-gray-400 font-mono">
                            {new Date(session.created_at).toLocaleDateString(
                              'vi-VN',
                            )}
                          </p>
                          <p className="text-xs text-gray-500 font-mono mt-0.5">
                            {new Date(session.created_at).toLocaleTimeString(
                              'vi-VN',
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm text-left',
        active
          ? 'bg-gray-800/50 text-white shadow-sm border border-gray-700/50'
          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/30 border border-transparent',
      )}
    >
      <span className={cn(active ? 'text-purple-400' : 'text-gray-500')}>
        {icon}
      </span>
      {label}
    </button>
  );
}
