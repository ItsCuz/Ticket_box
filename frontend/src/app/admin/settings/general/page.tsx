'use client';

import React, { useState, useEffect } from 'react';
import {
  Save,
  AlertOctagon,
  Power,
  Info,
  Building2,
  Percent,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getSystemSettings,
  updateSystemSettings,
} from '@/lib/api/admin/settings';

// --- Default Values ---
const initialIdentity = {
  websiteName: 'TicketBox VN',
  slogan: 'Nền tảng bán vé sự kiện số 1',
  email: 'support@ticketbox.vn',
  hotline: '1900 1008',
};

const initialFinance = {
  platformFee: 10,
  vatRate: 8,
};

const initialMaintenance = false;

export default function GeneralSettingsPage() {
  // --- States ---
  const [loading, setLoading] = useState(true);
  const [identity, setIdentity] = useState(initialIdentity);
  const [finance, setFinance] = useState(initialFinance);
  const [isMaintenance, setIsMaintenance] = useState(initialMaintenance);

  // Dirty states for enabling Save buttons
  const [isIdentityDirty, setIsIdentityDirty] = useState(false);
  const [isFinanceDirty, setIsFinanceDirty] = useState(false);

  // Dialog States
  const [isFinanceDialogOpen, setIsFinanceDialogOpen] = useState(false);
  const [isMaintenanceOnDialogOpen, setIsMaintenanceOnDialogOpen] =
    useState(false);
  const [isMaintenanceOffDialogOpen, setIsMaintenanceOffDialogOpen] =
    useState(false);

  // Prompt Input State
  const [confirmText, setConfirmText] = useState('');

  // Fetch initial settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const data = await getSystemSettings([
          'GENERAL_IDENTITY',
          'GENERAL_FINANCE',
          'GENERAL_MAINTENANCE',
        ]);
        if (data.GENERAL_IDENTITY) setIdentity(data.GENERAL_IDENTITY);
        if (data.GENERAL_FINANCE) setFinance(data.GENERAL_FINANCE);
        if (data.GENERAL_MAINTENANCE !== undefined)
          setIsMaintenance(data.GENERAL_MAINTENANCE);
      } catch (error) {
        console.error('Failed to load settings', error);
        toast.error('Lỗi khi tải cấu hình hệ thống');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  // --- Handlers ---
  const handleIdentityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIdentity({ ...identity, [e.target.name]: e.target.value });
    setIsIdentityDirty(true);
  };

  const handleFinanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFinance({ ...finance, [e.target.name]: Number(e.target.value) });
    setIsFinanceDirty(true);
  };

  const saveIdentity = async () => {
    try {
      await updateSystemSettings([
        { key: 'GENERAL_IDENTITY', value: identity },
      ]);
      toast.success('Đã cập nhật định danh hệ thống thành công!');
      setIsIdentityDirty(false);
    } catch (error) {
      toast.error('Cập nhật thất bại');
    }
  };

  const requestSaveFinance = () => {
    setIsFinanceDialogOpen(true);
  };

  const confirmSaveFinance = async () => {
    try {
      await updateSystemSettings([{ key: 'GENERAL_FINANCE', value: finance }]);
      toast.success('Chính sách tài chính đã được áp dụng!');
      setIsFinanceDirty(false);
      setIsFinanceDialogOpen(false);
    } catch (error) {
      toast.error('Cập nhật thất bại');
    }
  };

  const toggleMaintenance = () => {
    if (!isMaintenance) {
      setIsMaintenanceOnDialogOpen(true);
      setConfirmText('');
    } else {
      setIsMaintenanceOffDialogOpen(true);
    }
  };

  const confirmMaintenanceOn = async () => {
    if (confirmText === 'CONFIRM') {
      try {
        await updateSystemSettings([
          { key: 'GENERAL_MAINTENANCE', value: true },
        ]);
        setIsMaintenance(true);
        toast.error(
          'Hệ thống ĐÃ BẬT chế độ bảo trì. Khách hàng hiện không thể mua vé!',
        );
        setIsMaintenanceOnDialogOpen(false);
        setConfirmText('');
      } catch (error) {
        toast.error('Lỗi khi bật bảo trì');
      }
    } else {
      toast.error('Vui lòng nhập đúng chữ CONFIRM để xác nhận.');
    }
  };

  const confirmMaintenanceOff = async () => {
    try {
      await updateSystemSettings([
        { key: 'GENERAL_MAINTENANCE', value: false },
      ]);
      setIsMaintenance(false);
      toast.success('Hệ thống đã hoạt động bình thường trở lại!');
      setIsMaintenanceOffDialogOpen(false);
    } catch (error) {
      toast.error('Lỗi khi tắt bảo trì');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-10">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          General Settings
        </h1>
        <p className="text-gray-400 mt-1">
          Configure core platform identity, financial policies, and system
          status.
        </p>
      </div>

      {/* CARD 1: Platform Identity */}
      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-lg">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#121212]/50">
          <div className="flex items-center gap-2 text-white font-medium">
            <Building2 size={18} className="text-purple-500" />
            Platform Identity
          </div>
          <button
            onClick={saveIdentity}
            disabled={!isIdentityDirty}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-all',
              isIdentityDirty
                ? 'bg-purple-600 text-white hover:bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed',
            )}
          >
            <Save size={16} />
            Save Identity
          </button>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Website Name
            </label>
            <input
              type="text"
              name="websiteName"
              value={identity.websiteName}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Slogan</label>
            <input
              type="text"
              name="slogan"
              value={identity.slogan}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Support Email
            </label>
            <input
              type="email"
              name="email"
              value={identity.email}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Hotline</label>
            <input
              type="text"
              name="hotline"
              value={identity.hotline}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>
      </div>

      {/* CARD 2: Financial Policies */}
      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-lg">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#121212]/50">
          <div className="flex items-center gap-2 text-white font-medium">
            <Percent size={18} className="text-emerald-500" />
            Financial Policies
          </div>
          <button
            onClick={requestSaveFinance}
            disabled={!isFinanceDirty}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-all',
              isFinanceDirty
                ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed',
            )}
          >
            <Save size={16} />
            Apply Changes
          </button>
        </div>
        <div className="p-6">
          <div className="bg-[#121212] border border-emerald-500/20 rounded-lg p-4 mb-6 flex items-start gap-3">
            <Info size={20} className="text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-sm text-gray-300 leading-relaxed">
              Những thay đổi về tài chính (Phí nền tảng, VAT) sẽ{' '}
              <strong className="text-emerald-400">
                có hiệu lực ngay lập tức
              </strong>{' '}
              đối với các đơn hàng mới. Đơn hàng cũ đang Pending vẫn giữ mức phí
              lúc tạo đơn.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 relative">
              <label className="text-sm font-medium text-gray-300">
                Platform Fee (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="platformFee"
                  min="0"
                  max="100"
                  value={finance.platformFee}
                  onChange={handleFinanceChange}
                  className="w-full bg-[#121212] border border-gray-800 rounded-lg pl-4 pr-10 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                  %
                </span>
              </div>
            </div>
            <div className="space-y-2 relative">
              <label className="text-sm font-medium text-gray-300">
                VAT Rate (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="vatRate"
                  min="0"
                  max="100"
                  value={finance.vatRate}
                  onChange={handleFinanceChange}
                  className="w-full bg-[#121212] border border-gray-800 rounded-lg pl-4 pr-10 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                  %
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CARD 3: Danger Zone - System Maintenance */}
      <div className="bg-[#0B0F19] border border-red-500/30 rounded-xl overflow-hidden shadow-lg relative">
        <div className="absolute inset-0 bg-red-500/5 pointer-events-none" />
        <div className="p-6 relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-medium mb-1">
              <AlertOctagon size={18} className="text-red-500" />
              Maintenance Mode
            </div>
            <p className="text-sm text-gray-400">
              When activated, users cannot purchase new tickets. The system will
              display a maintenance banner. Admins can still access the
              dashboard.
            </p>
          </div>
          <button
            onClick={toggleMaintenance}
            className={cn(
              'shrink-0 flex items-center gap-2 px-6 py-2.5 rounded-md text-sm font-medium transition-all uppercase tracking-wider',
              isMaintenance
                ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)] hover:bg-red-600'
                : 'bg-[#121212] border border-red-500/50 text-red-500 hover:bg-red-500/10',
            )}
          >
            <Power size={18} />
            {isMaintenance ? 'System is Offline' : 'Turn Offline'}
          </button>
        </div>
      </div>

      {/* --- Dialogs --- */}

      {/* Finance Confirmation Dialog */}
      <Dialog open={isFinanceDialogOpen} onOpenChange={setIsFinanceDialogOpen}>
        <DialogContent className="bg-[#121212] border border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-500">
              <AlertTriangle size={20} />
              Xác nhận thay đổi tài chính
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-3">
              Bạn đang thay đổi Platform Fee thành{' '}
              <strong className="text-white">{finance.platformFee}%</strong> và
              VAT thành{' '}
              <strong className="text-white">{finance.vatRate}%</strong>. Những
              thay đổi này sẽ ảnh hưởng đến mọi đơn hàng được tạo mới từ thời
              điểm này trở đi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <button
              onClick={() => setIsFinanceDialogOpen(false)}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmSaveFinance}
              className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm font-medium hover:bg-emerald-500"
            >
              Xác nhận áp dụng
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Maintenance ON Dialog */}
      <Dialog
        open={isMaintenanceOnDialogOpen}
        onOpenChange={setIsMaintenanceOnDialogOpen}
      >
        <DialogContent className="bg-[#121212] border border-red-500/50 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-500">
              <AlertOctagon size={20} />
              CẢNH BÁO BẢO TRÌ
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-3">
              Bạn chuẩn bị đưa toàn bộ hệ thống vào trạng thái{' '}
              <strong className="text-white">BẢO TRÌ</strong>.
              <br />
              <br />
              Tất cả hoạt động mua bán trên ứng dụng sẽ bị tạm ngưng ngay lập
              tức. Khách hàng sẽ nhìn thấy thông báo bảo trì.
              <br />
              <br />
              Để tiếp tục, vui lòng gõ{' '}
              <strong className="text-red-400">CONFIRM</strong> vào ô bên dưới.
            </DialogDescription>
          </DialogHeader>
          <div className="my-2">
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Gõ CONFIRM"
              className="w-full bg-[#0B0F19] border border-red-500/30 rounded-lg px-4 py-2 text-white text-center font-mono tracking-widest focus:outline-none focus:border-red-500"
            />
          </div>
          <DialogFooter>
            <button
              onClick={() => setIsMaintenanceOnDialogOpen(false)}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmMaintenanceOn}
              disabled={confirmText !== 'CONFIRM'}
              className="px-4 py-2 bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium hover:bg-red-500 transition-colors"
            >
              Kích hoạt Bảo trì
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Maintenance OFF Dialog */}
      <Dialog
        open={isMaintenanceOffDialogOpen}
        onOpenChange={setIsMaintenanceOffDialogOpen}
      >
        <DialogContent className="bg-[#121212] border border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-500">
              <Power size={20} />
              Khôi phục hệ thống
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-3">
              Hệ thống sẽ hoạt động bình thường trở lại. Khách hàng có thể tiếp
              tục mua vé.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <button
              onClick={() => setIsMaintenanceOffDialogOpen(false)}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmMaintenanceOff}
              className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm font-medium hover:bg-emerald-500"
            >
              Đưa hệ thống Online
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
