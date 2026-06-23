'use client';

import React, { useState } from 'react';
import { FinancialAuditTab } from '@/components/admin/audit/FinancialAuditTab';
import { SecurityAuditTab } from '@/components/admin/audit/SecurityAuditTab';
import { ShieldAlert, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AuditPage() {
  const [activeTab, setActiveTab] = useState<'financial' | 'security'>(
    'financial',
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            System Audit Logs
          </h1>
          <p className="text-gray-400 mt-1">
            Monitor financial transactions and critical security events across
            the system.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#121212] border border-gray-800 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('financial')}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-all duration-200',
            activeTab === 'financial'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50',
          )}
        >
          <CreditCard size={18} />
          Financial Audit
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-all duration-200',
            activeTab === 'security'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50',
          )}
        >
          <ShieldAlert size={18} />
          Security & Identity
        </button>
      </div>

      <div className="mt-6">
        {activeTab === 'financial' ? (
          <FinancialAuditTab />
        ) : (
          <SecurityAuditTab />
        )}
      </div>
    </div>
  );
}
