'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { Button } from '@/components/ui/button';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = () => {
    // Clear Zustand store
    clearAuth();
    // Remove the dummy cookie for testing
    document.cookie =
      'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    // Redirect to login
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-[#050314]">
      <h1 className="text-4xl font-bold text-white mb-4">Admin Dashboard</h1>
      <p className="text-[#A1A1AA] mb-8">
        Welcome back, {user?.email || 'Admin'}!
        <br />
        You have successfully bypassed the middleware.
      </p>

      <Button variant="outline" onClick={handleLogout}>
        Logout
      </Button>
    </div>
  );
}
