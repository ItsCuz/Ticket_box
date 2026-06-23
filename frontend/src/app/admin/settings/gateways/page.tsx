'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Wallet,
  Activity,
  KeyRound,
  Save,
  AlertOctagon,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  getSystemSettings,
  updateSystemSettings,
} from '@/lib/api/admin/settings';

// --- Types ---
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

// --- Fallback Data in case DB is empty ---
const initialGateways: Gateway[] = [
  {
    id: 'momo',
    name: 'MoMo E-Wallet',
    type: 'wallet',
    status: 'inactive',
    mode: 'sandbox',
    clientId: 'MOMO_PARTNER_2026',
    webhookStatus: 'healthy',
    color: '#A50064',
  },
  {
    id: 'vnpay',
    name: 'VNPay',
    type: 'wallet',
    status: 'inactive',
    mode: 'sandbox',
    clientId: 'VNP_TICKETBOX',
    webhookStatus: 'healthy',
    color: '#005BAA',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    type: 'card',
    status: 'inactive',
    mode: 'sandbox',
    clientId: 'pk_test_...',
    webhookStatus: 'unknown',
    color: '#635BFF',
  },
];

export default function GatewaysPage() {
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch initial config
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        const data = await getSystemSettings(['GATEWAYS_CONFIG']);
        if (data.GATEWAYS_CONFIG && Array.isArray(data.GATEWAYS_CONFIG)) {
          setGateways(data.GATEWAYS_CONFIG);
        } else {
          setGateways(initialGateways); // Use defaults if empty
        }
      } catch (error) {
        console.error('Failed to load gateways', error);
        toast.error('Lỗi khi tải cấu hình thanh toán');
        setGateways(initialGateways);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const saveGatewaysToServer = async (newGateways: Gateway[]) => {
    try {
      await updateSystemSettings([
        { key: 'GATEWAYS_CONFIG', value: newGateways },
      ]);
    } catch (error) {
      toast.error('Lỗi lưu cấu hình thanh toán. Vui lòng thử lại!');
      throw error;
    }
  };

  const toggleStatus = async (id: string) => {
    const prevGateways = [...gateways];
    let newStatus = '';
    let gatewayName = '';

    const newGateways = prevGateways.map((gw) => {
      if (gw.id === id) {
        newStatus = gw.status === 'active' ? 'inactive' : 'active';
        gatewayName = gw.name;
        return { ...gw, status: newStatus as 'active' | 'inactive' };
      }
      return gw;
    });

    // Optimistic UI update
    setGateways(newGateways);

    try {
      await saveGatewaysToServer(newGateways);
      if (newStatus === 'active') {
        toast.success(`Đã BẬT thanh toán qua ${gatewayName}`);
      } else {
        toast.error(`Đã TẮT thanh toán qua ${gatewayName}`);
      }
    } catch (error) {
      // Revert on fail
      setGateways(prevGateways);
    }
  };

  const updateGatewayConfig = async (id: string, updates: Partial<Gateway>) => {
    const prevGateways = [...gateways];
    let gatewayName = '';

    const newGateways = prevGateways.map((gw) => {
      if (gw.id === id) {
        gatewayName = gw.name;
        return { ...gw, ...updates };
      }
      return gw;
    });

    setGateways(newGateways);

    try {
      await saveGatewaysToServer(newGateways);
      toast.success(`Đã cập nhật cấu hình cho ${gatewayName}`);
    } catch (error) {
      setGateways(prevGateways);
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
            onUpdate={(updates) => updateGatewayConfig(gw.id, updates)}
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
  onUpdate,
}: {
  gateway: Gateway;
  onToggle: () => void;
  onUpdate: (updates: Partial<Gateway>) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [mode, setMode] = useState(gateway.mode);
  const [isEditingKey, setIsEditingKey] = useState(false);
  const [newKey, setNewKey] = useState(gateway.clientId);

  const handleSaveKey = () => {
    if (newKey.length < 5) {
      toast.error('Client ID / Secret Key không hợp lệ.');
      return;
    }
    onUpdate({ clientId: newKey });
    setIsEditingKey(false);
  };

  const handleModeToggle = (newMode: 'sandbox' | 'production') => {
    setMode(newMode);
    onUpdate({ mode: newMode });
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
            <h3 className="text-white font-medium flex items-center gap-2">
              {gateway.name}
              {gateway.mode === 'sandbox' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-500 uppercase">
                  Sandbox
                </span>
              )}
            </h3>
            <p className="text-sm text-gray-500 capitalize">{gateway.type}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Toggle Switch */}
          <button
            onClick={onToggle}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              gateway.status === 'active' ? 'bg-emerald-500' : 'bg-gray-700',
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                gateway.status === 'active' ? 'translate-x-5' : 'translate-x-0',
              )}
            />
          </button>
        </div>
      </div>

      {/* Expand/Collapse Trigger */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full py-2 bg-[#121212] text-xs text-gray-500 hover:text-gray-300 border-t border-b border-gray-800 transition-colors"
      >
        {isExpanded ? 'Hide Details' : 'Configure API & Webhooks'}
      </button>

      {/* Expanded Configuration Section */}
      <div
        className={cn(
          'overflow-hidden transition-all duration-300 bg-[#0B0F19]',
          isExpanded ? 'max-h-[500px] border-b border-gray-800' : 'max-h-0',
        )}
      >
        <div className="p-5 space-y-6">
          {/* Environment Mode */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-300">Environment</h4>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleModeToggle('sandbox')}
                className={cn(
                  'flex-1 py-2 text-sm font-medium rounded-lg border transition-all',
                  mode === 'sandbox'
                    ? 'bg-amber-500/10 border-amber-500/50 text-amber-500'
                    : 'bg-[#121212] border-gray-800 text-gray-500 hover:text-gray-400',
                )}
              >
                Sandbox (Test)
              </button>
              <button
                onClick={() => handleModeToggle('production')}
                className={cn(
                  'flex-1 py-2 text-sm font-medium rounded-lg border transition-all',
                  mode === 'production'
                    ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'
                    : 'bg-[#121212] border-gray-800 text-gray-500 hover:text-gray-400',
                )}
              >
                Production (Live)
              </button>
            </div>
          </div>

          {/* API Credentials */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-gray-300 flex items-center gap-2">
                <KeyRound size={16} className="text-gray-500" />
                API Credentials
              </h4>
              {!isEditingKey && (
                <button
                  onClick={() => setIsEditingKey(true)}
                  className="text-xs text-purple-400 hover:text-purple-300 transition-colors"
                >
                  Edit Keys
                </button>
              )}
            </div>
            {isEditingKey ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="Enter Client ID / Secret Key..."
                  className="flex-1 bg-[#121212] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
                />
                <button
                  onClick={handleSaveKey}
                  className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm transition-colors flex items-center gap-1"
                >
                  <Save size={16} /> Save
                </button>
              </div>
            ) : (
              <div className="bg-[#121212] border border-gray-800 rounded-lg p-3 font-mono text-xs text-gray-400 break-all">
                {gateway.clientId.substring(0, 10)}********************
              </div>
            )}
            <p className="text-[11px] text-gray-500">
              Ensure you are using the correct credentials for the selected
              environment.
            </p>
          </div>

          {/* Webhook Status */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Activity size={16} className="text-gray-500" />
              Webhook Status
            </h4>
            <div className="bg-[#121212] border border-gray-800 rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <span
                  className={cn(
                    'w-2 h-2 rounded-full',
                    gateway.webhookStatus === 'healthy'
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                      : gateway.webhookStatus === 'failing'
                        ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse'
                        : 'bg-gray-500',
                  )}
                />
                <span className="text-gray-300 capitalize">
                  {gateway.webhookStatus}
                </span>
              </div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                Last ping: 2 mins ago
              </span>
            </div>
            {gateway.webhookStatus === 'failing' && (
              <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 p-3 rounded-lg">
                <AlertOctagon
                  size={16}
                  className="text-red-500 shrink-0 mt-0.5"
                />
                <p className="text-xs text-red-400/90 leading-relaxed">
                  Webhooks from {gateway.name} are failing to process. Orders
                  might remain in Pending state. Check server logs.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
