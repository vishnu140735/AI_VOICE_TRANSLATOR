import React from 'react';
import { CONNECTION_STATUS } from '../services/websocketManager';

export default function StatusIndicator({ status }) {
  const isConnected = status === CONNECTION_STATUS.CONNECTED;
  const isReconnecting = status === CONNECTION_STATUS.RECONNECTING || status === CONNECTION_STATUS.CONNECTING;

  const statusConfig = isConnected
    ? { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', dot: 'bg-emerald-400', text: 'text-emerald-300' }
    : isReconnecting
    ? { bg: 'bg-amber-500/20', border: 'border-amber-500/30', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' }
    : { bg: 'bg-slate-500/20', border: 'border-slate-500/30', dot: 'bg-slate-400', text: 'text-slate-300' };

  return (
    <div className={`inline-flex items-center gap-2 rounded-full border ${statusConfig.border} ${statusConfig.bg} px-3 py-2 text-xs font-semibold ${statusConfig.text} backdrop-blur-sm`}>
      <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
      <span>{isConnected ? '✓ Connected' : isReconnecting ? '⟳ Reconnecting' : '✕ Disconnected'}</span>
    </div>
  );
}
