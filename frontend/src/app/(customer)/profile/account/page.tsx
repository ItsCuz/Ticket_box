'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserCog, Save, Lock, Mail, Phone, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { axiosInstance } from '@/lib/axios';

export default function AccountPage() {
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);

  const [profileMessage, setProfileMessage] = useState({ text: '', type: '' });
  const [passwordMessage, setPasswordMessage] = useState({
    text: '',
    type: '',
  });

  // Profile Form State
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    email: '',
  });

  // Password Form State
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  // Load profile data
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosInstance.get('/auth/me');
        if (res.data?.success) {
          const profile = res.data.data;
          setFormData({
            full_name: profile.full_name || '',
            phone: profile.phone || '',
            email: profile.email || '',
          });
          setHasPassword(profile.has_password);
        }
      } catch (error) {
        console.error('Failed to load profile', error);
      } finally {
        setProfileLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage({ text: '', type: '' });

    try {
      const res = await axiosInstance.put('/auth/me', {
        full_name: formData.full_name,
        phone: formData.phone,
      });
      if (res.data?.success) {
        setProfileMessage({
          text: 'Cập nhật hồ sơ thành công!',
          type: 'success',
        });
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setProfileMessage({
        text: err.response?.data?.message || 'Có lỗi xảy ra khi cập nhật hồ sơ',
        type: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage({ text: '', type: '' });

    if (passwords.new_password !== passwords.confirm_password) {
      setPasswordMessage({ text: 'Mật khẩu mới không khớp!', type: 'error' });
      return;
    }

    if (passwords.new_password.length < 8) {
      setPasswordMessage({
        text: 'Mật khẩu mới phải có ít nhất 8 ký tự',
        type: 'error',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await axiosInstance.put('/auth/me/password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      if (res.data?.success) {
        setPasswordMessage({
          text: hasPassword
            ? 'Đổi mật khẩu thành công!'
            : 'Thiết lập mật khẩu thành công!',
          type: 'success',
        });
        setPasswords({
          current_password: '',
          new_password: '',
          confirm_password: '',
        });
        setHasPassword(true);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setPasswordMessage({
        text: err.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu',
        type: 'error',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-[#7C3AED] flex items-center gap-3">
          <UserCog className="h-8 w-8 text-[#7C3AED]" />
          Thông tin tài khoản
        </h1>
        <p className="text-[#A1A1AA] mt-2">
          Quản lý thông tin cá nhân và bảo mật tài khoản của bạn.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* HỒ SƠ CÁ NHÂN */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="bg-[#1C1836]/60 backdrop-blur-md rounded-2xl p-6 border border-[#2A254D]"
        >
          <div className="flex items-center gap-2 mb-6">
            <User className="h-5 w-5 text-[#7C3AED]" />
            <h2 className="text-xl font-bold text-white">Hồ sơ cá nhân</h2>
          </div>

          {profileLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-8 w-8 text-[#7C3AED] animate-spin" />
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-[#A1A1AA]">
                  Họ và tên
                </Label>
                <div className="relative">
                  <Input
                    id="full_name"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleProfileChange}
                    placeholder="Nhập họ và tên của bạn"
                    className="bg-[#15122E] border-[#2A254D] text-white focus-visible:ring-[#7C3AED] pl-10"
                    required
                  />
                  <User className="h-4 w-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-[#A1A1AA]">
                  Số điện thoại
                </Label>
                <div className="relative">
                  <Input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleProfileChange}
                    placeholder="Số điện thoại nhận vé/SMS"
                    className="bg-[#15122E] border-[#2A254D] text-white focus-visible:ring-[#7C3AED] pl-10"
                  />
                  <Phone className="h-4 w-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-[#A1A1AA]">
                  Email
                </Label>
                <div className="relative">
                  <Input
                    id="email"
                    name="email"
                    value={formData.email}
                    disabled
                    className="bg-[#15122E]/50 border-[#2A254D] text-[#A1A1AA] cursor-not-allowed pl-10"
                  />
                  <Mail className="h-4 w-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <p className="text-xs text-[#7C3AED]">
                  Email được dùng làm định danh và không thể thay đổi.
                </p>
              </div>

              {profileMessage.text && (
                <div
                  className={`p-3 rounded-lg text-sm ${profileMessage.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}
                >
                  {profileMessage.text}
                </div>
              )}

              <Button
                type="submit"
                disabled={savingProfile}
                className="w-full bg-gradient-to-r from-[#7C3AED] to-[#DB2777] hover:opacity-90 text-white border-0"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Lưu thay đổi
              </Button>
            </form>
          )}
        </motion.div>

        {/* BẢO MẬT */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="bg-[#1C1836]/60 backdrop-blur-md rounded-2xl p-6 border border-[#2A254D]"
        >
          <div className="flex items-center gap-2 mb-6">
            <Lock className="h-5 w-5 text-[#DB2777]" />
            <h2 className="text-xl font-bold text-white">
              {hasPassword ? 'Bảo mật' : 'Thiết lập mật khẩu'}
            </h2>
          </div>

          <form onSubmit={handleSavePassword} className="space-y-5">
            {hasPassword && (
              <div className="space-y-2">
                <Label htmlFor="current_password" className="text-[#A1A1AA]">
                  Mật khẩu hiện tại
                </Label>
                <Input
                  id="current_password"
                  name="current_password"
                  type="password"
                  value={passwords.current_password}
                  onChange={handlePasswordChange}
                  placeholder="••••••••"
                  className="bg-[#15122E] border-[#2A254D] text-white focus-visible:ring-[#DB2777]"
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="new_password" className="text-[#A1A1AA]">
                Mật khẩu mới
              </Label>
              <Input
                id="new_password"
                name="new_password"
                type="password"
                value={passwords.new_password}
                onChange={handlePasswordChange}
                placeholder="••••••••"
                className="bg-[#15122E] border-[#2A254D] text-white focus-visible:ring-[#DB2777]"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm_password" className="text-[#A1A1AA]">
                Xác nhận mật khẩu mới
              </Label>
              <Input
                id="confirm_password"
                name="confirm_password"
                type="password"
                value={passwords.confirm_password}
                onChange={handlePasswordChange}
                placeholder="••••••••"
                className="bg-[#15122E] border-[#2A254D] text-white focus-visible:ring-[#DB2777]"
                required
              />
            </div>

            {passwordMessage.text && (
              <div
                className={`p-3 rounded-lg text-sm ${passwordMessage.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}
              >
                {passwordMessage.text}
              </div>
            )}

            <Button
              type="submit"
              disabled={savingPassword}
              className="w-full bg-[#2A254D] hover:bg-[#3A3368] text-white border-0 mt-4"
            >
              {savingPassword ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {hasPassword ? 'Cập nhật mật khẩu' : 'Thiết lập mật khẩu'}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
