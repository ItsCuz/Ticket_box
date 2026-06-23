'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

type RejectModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reasons: string[], note: string) => void;
};

const commonReasons = [
  { id: 'image', label: 'Hình ảnh chất lượng kém / sai kích thước' },
  { id: 'price', label: 'Thông tin giá vé không khớp với mô tả' },
  { id: 'svg', label: 'Sơ đồ SVG lỗi kỹ thuật / thiếu ID ghế' },
  { id: 'license', label: 'Thiếu giấy phép tổ chức / thông tin mập mờ' },
];

export function RejectModal({ isOpen, onClose, onConfirm }: RejectModalProps) {
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const handleCheckboxChange = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedReasons([...selectedReasons, id]);
    } else {
      setSelectedReasons(selectedReasons.filter((r) => r !== id));
    }
  };

  const handleConfirm = () => {
    onConfirm(selectedReasons, note);
    // Reset state after confirm
    setSelectedReasons([]);
    setNote('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-[#121212] text-gray-200 border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-red-500">
            Từ chối Sự kiện
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Chọn các lỗi phổ biến hoặc nhập lý do chi tiết để trả về cho
            Organizer chỉnh sửa.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6">
          {/* Quick Checkboxes */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-300">
              Lý do từ chối nhanh
            </h4>
            {commonReasons.map((reason) => (
              <div key={reason.id} className="flex items-center space-x-2">
                <Checkbox
                  id={reason.id}
                  checked={selectedReasons.includes(reason.id)}
                  onCheckedChange={(checked) =>
                    handleCheckboxChange(reason.id, checked as boolean)
                  }
                  className="border-gray-600 data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500"
                />
                <label
                  htmlFor={reason.id}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-gray-300 cursor-pointer"
                >
                  {reason.label}
                </label>
              </div>
            ))}
          </div>

          {/* Detailed Note */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-300">
              Ghi chú chi tiết
            </h4>
            <textarea
              className="w-full h-24 p-3 bg-[#0B0F19] border border-gray-800 rounded-md text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 transition-colors resize-none"
              placeholder="Nhập thông điệp gửi cho Organizer..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="sm:justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="hover:bg-gray-800 hover:text-white text-gray-400"
          >
            Hủy bỏ
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className="bg-red-600 hover:bg-red-700 text-white border-none shadow-[0_0_10px_rgba(220,38,38,0.5)] transition-all"
            disabled={selectedReasons.length === 0 && note.trim().length === 0}
          >
            Xác nhận Từ chối
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
