'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Wallet,
  Activity,
  KeyRound,
  Save,
  AlertOctagon,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// --- Mock Data ---
type Gateway = {
  id: string;
  name: string;
  type: 'wallet' | 'card';
  status: 'active' | 'inactive';
  mode: 'sandbox' | 'production';
  clientId: string;
  webhookStatus: 'healthy' | 'failing' | 'unknown';
  color: string;
};

const initialGateways: Gateway[] = [
  {
    id: 'momo',
    name: 'MoMo E-Wallet',
    type: 'wallet',
    status: 'active',
    mode: 'production',
    clientId: 'MOMO_PARTNER_2026',
    webhookStatus: 'healthy',
    color: '#A50064', // MoMo Pink
  },
  {
    id: 'vnpay',
    name: 'VNPay',
    type: 'wallet',
    status: 'active',
    mode: 'production',
    clientId: 'VNP_TICKETBOX',
    webhookStatus: 'healthy',
    color: '#005BAA', // VNPay Blue
  },
  {
    id: 'stripe',
    name: 'Stripe (Credit Cards)',
    type: 'card',
    status: 'inactive',
    mode: 'sandbox',
    clientId: 'pk_test_51Nx...',
    webhookStatus: 'unknown',
    color: '#635BFF', // Stripe Blurple
  },
];

export default function GatewaysPage() {
  const [gateways, setGateways] = useState(initialGateways);

  const toggleStatus = (id: string) => {
    setGateways((prev) =>
      prev.map((gw) => {
        if (gw.id === id) {
          const newStatus = gw.status === 'active' ? 'inactive' : 'active';
          if (newStatus === 'active')
            toast.success(`Đã BẬT thanh toán qua ${gw.name}`);
          else toast.error(`Đã TẮT thanh toán qua ${gw.name}`);
          return { ...gw, status: newStatus };
        }
        return gw;
      }),
    );
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-10">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Payment Gateways
        </h1>
        <p className="text-gray-400 mt-1">
          Quản lý các cổng thanh toán và cấu hình kết nối API bảo mật.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {gateways.map((gw) => (
          <GatewayCard
            key={gw.id}
            gateway={gw}
            onToggle={() => toggleStatus(gw.id)}
          />
        ))}
      </div>
    </div>
  );
}

// Sub-component for individual gateway card
function GatewayCard({
  gateway,
  onToggle,
}: {
  gateway: Gateway;
  onToggle: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [mode, setMode] = useState(gateway.mode);
  const [isEditingKey, setIsEditingKey] = useState(false);
  const [newKey, setNewKey] = useState('');

  const handleSaveKey = () => {
    if (newKey.length < 10) {
      toast.error('Secret Key không hợp lệ.');
      return;
    }
    toast.success(`Đã cập nhật Secret Key cho ${gateway.name}`);
    setIsEditingKey(false);
    setNewKey('');
  };

  return (
    <div
      className={cn(
        'bg-[#0B0F19] border rounded-xl overflow-hidden shadow-lg transition-all duration-300',
        gateway.status === 'active'
          ? 'border-gray-700'
          : 'border-gray-800 opacity-75',
      )}
    >
      {/* Header / Summary */}
      <div className="p-5 flex items-center justify-between bg-[#121212]/50">
        <div className="flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center shadow-inner"
            style={{
              backgroundColor: `${gateway.color}20`,
              border: `1px solid ${gateway.color}40`,
            }}
          >
            {gateway.type === 'wallet' ? (
              <Wallet color={gateway.color} />
            ) : (
              <CreditCard color={gateway.color} />
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-200">{gateway.name}</h3>
            <div className="flex items-center gap-3 mt-1 text-xs font-medium">
              <span
                className={cn(
                  'px-2 py-0.5 rounded-sm border',
                  gateway.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-gray-800 text-gray-500 border-gray-700',
                )}
              >
                {gateway.status.toUpperCase()}
              </span>
              <span className="flex items-center gap-1 text-gray-400">
                <Activity
                  size={12}
                  className={
                    gateway.webhookStatus === 'healthy'
                      ? 'text-emerald-500'
                      : 'text-gray-500'
                  }
                />
                Webhook: {gateway.webhookStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Master Toggle */}
        <button
          onClick={onToggle}
          className={cn(
            'w-12 h-6 rounded-full relative transition-colors duration-300 focus:outline-none',
            gateway.status === 'active' ? 'bg-emerald-500' : 'bg-gray-700',
          )}
        >
          <div
            className={cn(
              'w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform duration-300 shadow-sm',
              gateway.status === 'active'
                ? 'translate-x-6.5'
                : 'translate-x-0.5',
            )}
          />
        </button>
      </div>

      {/* Expand/Collapse Button */}
      <div
        className="px-5 py-3 border-t border-gray-800/50 bg-[#121212] flex items-center justify-between cursor-pointer hover:bg-gray-800/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className="text-sm font-medium text-gray-400">
          API Configuration
        </span>
        <span className="text-xs text-gray-500">
          {isExpanded ? 'Thu gọn' : 'Mở rộng'}
        </span>
      </div>

      {/* Expanded Body */}
      {isExpanded && (
        <div className="p-5 border-t border-gray-800 bg-[#0B0F19] space-y-5 animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-300">
                Environment
              </label>
              <p className="text-xs text-gray-500 mt-0.5">
                Chọn môi trường thanh toán
              </p>
            </div>
            <div className="flex bg-[#121212] rounded-lg p-1 border border-gray-800">
              <button
                onClick={() => setMode('sandbox')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  mode === 'sandbox'
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-500 hover:text-gray-300',
                )}
              >
                Sandbox
              </button>
              <button
                onClick={() => setMode('production')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  mode === 'production'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-500 hover:text-gray-300',
                )}
              >
                Production
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Client ID / Partner Code
            </label>
            <input
              readOnly
              value={gateway.clientId}
              className="w-full bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-gray-400 font-mono text-sm focus:outline-none cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Secret Key / API Key
            </label>

            {!isEditingKey ? (
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-[#121212] border border-gray-800 rounded-lg px-4 py-2.5 text-gray-500 font-mono text-sm flex items-center justify-between">
                  <span>
                    sk_{mode === 'production' ? 'live' : 'test'}
                    _••••••••••••••••
                  </span>
                  <KeyRound size={14} className="text-gray-600" />
                </div>
                <button
                  onClick={() => setIsEditingKey(true)}
                  className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg text-sm font-medium transition-colors border border-gray-700"
                >
                  Replace Key
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-4 bg-red-500/5 border border-red-500/20 rounded-lg animate-in fade-in zoom-in-95">
                <p className="text-xs text-red-400 font-medium flex items-center gap-1.5">
                  <AlertOctagon size={14} />
                  Nhập Secret Key mới. Hành động này sẽ vô hiệu hóa Key cũ ngay
                  lập tức.
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="password"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="Dán mã Secret Key mới vào đây..."
                    className="flex-1 bg-[#121212] border border-red-500/30 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-red-500"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsEditingKey(false)}
                      className="px-3 py-2.5 bg-[#121212] text-gray-400 hover:text-white rounded-lg text-sm transition-colors border border-gray-800"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleSaveKey}
                      className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5"
                    >
                      <Save size={16} /> Save
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
