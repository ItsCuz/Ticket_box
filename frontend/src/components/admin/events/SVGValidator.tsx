'use client';

import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Search, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

type ErrorLog = {
  id: string;
  element: string;
  message: string;
  severity: 'error' | 'warning';
};

// Mock data for the validator
const mockErrors: ErrorLog[] = [
  {
    id: 'e1',
    element: 'Seat A-12',
    message: 'Missing unique ID attribute.',
    severity: 'error',
  },
  {
    id: 'e2',
    element: 'VIP Zone',
    message: 'Path structure is not closed properly.',
    severity: 'warning',
  },
  {
    id: 'e3',
    element: 'Seat B-05',
    message: 'Fill color #FF0000 not matching allowed palette.',
    severity: 'error',
  },
];

export function SVGValidator() {
  const [isScanning, setIsScanning] = useState(true);
  const [logs, setLogs] = useState<ErrorLog[]>([]);

  // Simulate scanning process
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsScanning(false);
      setLogs(mockErrors);
    }, 2000); // 2 seconds scan time
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex h-[600px] gap-4">
      {/* Left: SVG Canvas */}
      <div className="flex-[7] bg-[#0B0F19] border border-gray-800 rounded-xl flex flex-col relative overflow-hidden">
        {/* Toolbar */}
        <div className="h-12 border-b border-gray-800 flex items-center justify-between px-4 bg-[#121212]/50">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <Zap size={16} className="text-purple-500" />
            <span className="font-semibold">Interactive Canvas</span>
          </div>
          <div className="flex items-center gap-3">
            <button className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded bg-gray-800">
              Zoom In
            </button>
            <button className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded bg-gray-800">
              Zoom Out
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 relative flex items-center justify-center p-8">
          {/* Simulated SVG Graph */}
          <div className="w-full max-w-2xl aspect-video border border-dashed border-gray-700 rounded-lg relative flex items-center justify-center">
            {/* Background grid */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'radial-gradient(#374151 1px, transparent 1px)',
                backgroundSize: '20px 20px',
                opacity: 0.2,
              }}
            ></div>

            <div className="relative z-10 w-3/4 h-3/4 flex flex-col items-center gap-8">
              {/* Stage */}
              <div className="w-64 h-16 bg-purple-900/30 border border-purple-500/50 rounded-t-[50px] flex items-center justify-center">
                <span className="text-purple-400 font-medium tracking-widest uppercase text-sm">
                  Stage
                </span>
              </div>

              {/* Seats Matrix */}
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((seat) => {
                      // Simulate the errors
                      const isErrorA12 = row === 1 && seat === 4;
                      const isErrorB05 = row === 2 && seat === 5;

                      return (
                        <div
                          key={`${row}-${seat}`}
                          className={cn(
                            'w-6 h-6 rounded-t-md transition-all',
                            isErrorA12 || isErrorB05
                              ? 'bg-red-500/20 border border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)] animate-pulse'
                              : 'bg-gray-800 border border-gray-700 hover:border-purple-500',
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Scanning Overlay */}
            {isScanning && (
              <div className="absolute inset-0 bg-[#0B0F19]/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
                <div className="w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mb-4"></div>
                <p className="text-purple-400 font-medium animate-pulse">
                  Analyzing SVG paths...
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Error Logs */}
      <div className="flex-[3] bg-[#0B0F19] border border-gray-800 rounded-xl flex flex-col">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <h3 className="font-semibold text-gray-200">Validation Logs</h3>
          <span
            className={cn(
              'text-xs px-2 py-0.5 rounded-full font-medium',
              isScanning
                ? 'bg-gray-800 text-gray-400'
                : logs.length > 0
                  ? 'bg-red-500/20 text-red-500'
                  : 'bg-emerald-500/20 text-emerald-500',
            )}
          >
            {isScanning
              ? 'Scanning'
              : logs.length > 0
                ? `${logs.length} Issues`
                : 'Pass'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {isScanning ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-2">
              <Search size={24} className="animate-bounce" />
              <p className="text-sm">Running checks...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-emerald-500 space-y-2">
              <CheckCircle2
                size={32}
                className="drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]"
              />
              <p className="font-medium text-sm">SVG Map is valid!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className={cn(
                    'p-3 rounded-lg border flex gap-3 items-start',
                    log.severity === 'error'
                      ? 'bg-red-950/20 border-red-900/50'
                      : 'bg-yellow-950/20 border-yellow-900/50',
                  )}
                >
                  <AlertTriangle
                    size={16}
                    className={cn(
                      'mt-0.5 flex-shrink-0',
                      log.severity === 'error'
                        ? 'text-red-500'
                        : 'text-yellow-500',
                    )}
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-200 mb-0.5">
                      {log.element}
                    </p>
                    <p className="text-xs text-gray-400">{log.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
