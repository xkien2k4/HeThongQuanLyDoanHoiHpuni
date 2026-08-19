import { EventCategory, EventStatus } from '../types';

export const formatDateVi = (dateStr: string): string => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

export const formatTimeVi = (dateStr: string): string => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

export const getCategoryLabel = (category: EventCategory): { label: string; bg: string; text: string; border: string } => {
  switch (category) {
    case 'volunteering':
      return { label: 'Tình nguyện & Xã hội', bg: 'bg-emerald-50 text-emerald-700', text: 'text-emerald-700', border: 'border-emerald-200' };
    case 'academic':
      return { label: 'Học thuật & Công nghệ', bg: 'bg-blue-50 text-blue-700', text: 'text-blue-700', border: 'border-blue-200' };
    case 'sports_arts':
      return { label: 'Văn nghệ - Thể thao', bg: 'bg-amber-50 text-amber-700', text: 'text-amber-700', border: 'border-amber-200' };
    case 'skills':
      return { label: 'Kỹ năng & Hướng nghiệp', bg: 'bg-purple-50 text-purple-700', text: 'text-purple-700', border: 'border-purple-200' };
    case 'ceremony':
      return { label: 'Đại hội & Tọa đàm', bg: 'bg-rose-50 text-rose-700', text: 'text-rose-700', border: 'border-rose-200' };
    default:
      return { label: 'Sự kiện Đoàn - Hội', bg: 'bg-slate-50 text-slate-700', text: 'text-slate-700', border: 'border-slate-200' };
  }
};

export const getStatusBadge = (status: EventStatus, registeredCount: number, quota: number) => {
  if (status === 'banned') {
    return { label: 'Bị cấm tổ chức', color: 'bg-rose-100 text-rose-800 border-rose-300 font-bold' };
  }
  if (status === 'pending') {
    return { label: 'Chờ duyệt', color: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold' };
  }
  if (status === 'cancelled') {
    return { label: 'Đã hủy', color: 'bg-red-100 text-red-800 border-red-300' };
  }
  if (status === 'ended' || status === 'completed') {
    return { label: 'Đã kết thúc', color: 'bg-slate-100 text-slate-600 border-slate-300' };
  }
  if (status === 'approved') {
    if (registeredCount >= quota) {
      return { label: 'Đã hết chỗ', color: 'bg-rose-100 text-rose-800 border-rose-200' };
    }
    return { label: 'Được phép tổ chức', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  }
  if (registeredCount >= quota && status === 'open') {
    return { label: 'Đã hết chỗ', color: 'bg-rose-100 text-rose-800 border-rose-200' };
  }
  switch (status) {
    case 'open':
      return { label: 'Được phép tổ chức', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    case 'full':
      return { label: 'Đã đủ số lượng', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'closed':
      return { label: 'Đã đóng đăng ký', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'ongoing':
      return { label: 'Đang diễn ra', color: 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse' };
    default:
      return { label: 'Được phép tổ chức', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  }
};

export const generateTicketCode = (eventCode: string, studentId: string): string => {
  const cleanId = studentId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `DHHP-${eventCode.slice(-4).toUpperCase()}-${cleanId}-${randomSuffix}`;
};

// Web Audio API Sound Effects for physical check-in scanner feedback
export const playScannerSound = (type: 'success' | 'warning' | 'error') => {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      // Pleasant double beep (880Hz -> 1320Hz)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'warning') {
      // Low dual warble for already checked in
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(330, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    } else {
      // Error buzzer (sawtooth 180Hz)
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    console.warn('Audio sound error:', e);
  }
};
