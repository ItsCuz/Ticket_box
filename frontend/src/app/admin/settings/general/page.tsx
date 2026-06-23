'use client';

import React, { useState } from 'react';
import {
  Save,
  AlertOctagon,
  Power,
  Info,
  Building2,
  Percent,
  AlertTriangle,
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

// --- Mock Initial Data ---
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

  // --- Handlers ---
  const handleIdentityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIdentity({ ...identity, [e.target.name]: e.target.value });
    setIsIdentityDirty(true);
  };

  const handleFinanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFinance({ ...finance, [e.target.name]: Number(e.target.value) });
    setIsFinanceDirty(true);
  };

  const saveIdentity = () => {
    toast.success('Đã cập nhật định danh hệ thống thành công!');
    setIsIdentityDirty(false);
  };

  const requestSaveFinance = () => {
    setIsFinanceDialogOpen(true);
  };

  const confirmSaveFinance = () => {
    toast.success('Chính sách tài chính đã được áp dụng!');
    setIsFinanceDirty(false);
    setIsFinanceDialogOpen(false);
  };

  const toggleMaintenance = () => {
    if (!isMaintenance) {
      setIsMaintenanceOnDialogOpen(true);
      setConfirmText('');
    } else {
      setIsMaintenanceOffDialogOpen(true);
    }
  };

  const confirmMaintenanceOn = () => {
    if (confirmText === 'CONFIRM') {
      setIsMaintenance(true);
      toast.error(
        'Hệ thống ĐÃ BẬT chế độ bảo trì. Khách hàng hiện không thể mua vé!',
      );
      setIsMaintenanceOnDialogOpen(false);
      setConfirmText('');
    } else {
      toast.error('Vui lòng nhập đúng chữ CONFIRM để xác nhận.');
    }
  };

  const confirmMaintenanceOff = () => {
    setIsMaintenance(false);
    toast.success('Hệ thống đã hoạt động bình thường trở lại!');
    setIsMaintenanceOffDialogOpen(false);
  };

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
              name="websiteName"
              value={identity.websiteName}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Slogan</label>
            <input
              name="slogan"
              value={identity.slogan}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Support Email
            </label>
            <input
              name="email"
              value={identity.email}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Hotline</label>
            <input
              name="hotline"
              value={identity.hotline}
              onChange={handleIdentityChange}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* CARD 2: Financial Policy */}
      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-lg">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#121212]/50">
          <div className="flex items-center gap-2 text-white font-medium">
            <Percent size={18} className="text-emerald-500" />
            Financial Policy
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
            Save Policy
          </button>
        </div>
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex-1 space-y-2">
              <label className="text-sm font-medium text-gray-300">
                Default Platform Fee (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="platformFee"
                  min="0"
                  max="100"
                  value={finance.platformFee}
                  onChange={handleFinanceChange}
                  className="w-full bg-[#121212] border border-gray-800 rounded-lg pl-4 pr-10 py-2.5 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                  %
                </div>
              </div>
              <p className="text-xs text-gray-500 flex items-start gap-1 mt-1">
                <Info size={14} className="shrink-0" />
                Mức chiết khấu mặc định thu từ Organizer. Có thể ghi đè
                (override) trong hồ sơ từng Organizer.
              </p>
            </div>
            <div className="flex-1 space-y-2">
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
                  className="w-full bg-[#121212] border border-gray-800 rounded-lg pl-4 pr-10 py-2.5 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                  %
                </div>
              </div>
              <p className="text-xs text-gray-500 flex items-start gap-1 mt-1">
                <Info size={14} className="shrink-0" />
                Thuế giá trị gia tăng áp dụng khi xuất hóa đơn.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CARD 3: Danger Zone */}
      <div
        className={cn(
          'border rounded-xl overflow-hidden shadow-lg transition-colors duration-500',
          isMaintenance
            ? 'bg-red-500/5 border-red-500/50'
            : 'bg-[#0B0F19] border-red-500/20',
        )}
      >
        <div
          className={cn(
            'p-5 border-b flex items-center gap-2 text-white font-medium',
            isMaintenance
              ? 'border-red-500/30 bg-red-500/10 text-red-400'
              : 'border-gray-800 bg-[#121212]/50 text-red-500',
          )}
        >
          <AlertOctagon size={18} />
          Danger Zone
        </div>
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h3
              className={cn(
                'text-lg font-bold mb-1',
                isMaintenance ? 'text-red-400' : 'text-gray-200',
              )}
            >
              Maintenance Mode
            </h3>
            <p
              className={cn(
                'text-sm',
                isMaintenance ? 'text-red-400/80' : 'text-gray-400',
              )}
            >
              Kích hoạt chế độ bảo trì sẽ chặn tất cả Audiences khỏi việc mua vé
              và truy cập hệ thống. API sẽ trả về lỗi 503. Chỉ sử dụng khi thực
              sự cần thiết (VD: Nâng cấp server).
            </p>
          </div>

          <button
            onClick={toggleMaintenance}
            className={cn(
              'shrink-0 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-bold transition-all shadow-lg',
              isMaintenance
                ? 'bg-red-600 text-white hover:bg-red-500 shadow-[0_0_15px_rgba(220,38,38,0.5)]'
                : 'bg-[#121212] text-red-500 border border-red-500/30 hover:bg-red-500 hover:text-white',
            )}
          >
            <Power size={20} />
            {isMaintenance ? 'SYSTEM IS OFFLINE' : 'TURN OFFLINE'}
          </button>
        </div>
      </div>

      {/* --- DIALOGS --- */}

      {/* Finance Save Dialog */}
      <Dialog open={isFinanceDialogOpen} onOpenChange={setIsFinanceDialogOpen}>
        <DialogContent className="bg-[#121212] border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="text-yellow-500" size={20} />
              Cập nhật chính sách tài chính
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-2">
              Việc thay đổi phí mặc định hoặc tỷ lệ VAT có thể ảnh hưởng tới
              doanh thu tương lai của toàn bộ hệ thống. Bạn có chắc chắn muốn áp
              dụng thay đổi này?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <button
              onClick={() => setIsFinanceDialogOpen(false)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-md text-sm transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmSaveFinance}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-sm font-medium transition-colors"
            >
              Xác nhận lưu
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Maintenance ON Dialog */}
      <Dialog
        open={isMaintenanceOnDialogOpen}
        onOpenChange={setIsMaintenanceOnDialogOpen}
      >
        <DialogContent className="bg-[#121212] border-red-500/30">
          <DialogHeader>
            <DialogTitle className="text-red-500 flex items-center gap-2">
              <AlertOctagon size={20} />
              KÍCH HOẠT BẢO TRÌ HỆ THỐNG
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-2 space-y-3">
              <p>
                Bật chế độ bảo trì sẽ chặn tất cả người dùng mua vé và tạm dừng
                dịch vụ.
              </p>
              <p>
                Vui lòng gõ chữ{' '}
                <strong className="text-red-400 select-all">CONFIRM</strong> vào
                ô bên dưới để xác nhận.
              </p>
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Gõ CONFIRM..."
              className="w-full bg-[#0B0F19] border border-gray-800 rounded-md px-4 py-2 text-white focus:outline-none focus:border-red-500 transition-colors uppercase font-mono"
            />
          </div>
          <DialogFooter>
            <button
              onClick={() => setIsMaintenanceOnDialogOpen(false)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-md text-sm transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmMaintenanceOn}
              disabled={confirmText !== 'CONFIRM'}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              TẮT HỆ THỐNG
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Maintenance OFF Dialog */}
      <Dialog
        open={isMaintenanceOffDialogOpen}
        onOpenChange={setIsMaintenanceOffDialogOpen}
      >
        <DialogContent className="bg-[#121212] border-emerald-500/30">
          <DialogHeader>
            <DialogTitle className="text-emerald-500 flex items-center gap-2">
              <Power size={20} />
              Khôi phục hệ thống
            </DialogTitle>
            <DialogDescription className="text-gray-400 pt-2">
              Bạn muốn tắt chế độ bảo trì và mở lại hệ thống cho tất cả người
              dùng?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <button
              onClick={() => setIsMaintenanceOffDialogOpen(false)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-md text-sm transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              onClick={confirmMaintenanceOff}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-sm font-medium transition-colors"
            >
              Mở lại hệ thống
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
