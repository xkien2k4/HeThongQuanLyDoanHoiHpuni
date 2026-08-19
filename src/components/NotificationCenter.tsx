import React, { useState } from 'react';
import { 
  X, 
  Bell, 
  Mail, 
  Ticket, 
  CheckCircle2, 
  Clock, 
  Check, 
  Sparkles, 
  Megaphone,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { NotificationItem, EventItem, Attendee } from '../types';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  events: EventItem[];
  attendees: Attendee[];
  onMarkAllAsRead: () => void;
  onOpenTicketByCode: (ticketCode: string) => void;
  onClearAll: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  events,
  attendees,
  onMarkAllAsRead,
  onOpenTicketByCode,
  onClearAll,
}) => {
  const [viewMode, setViewMode] = useState<'all' | 'emails'>('all');

  if (!isOpen) return null;

  const displayList = viewMode === 'emails' 
    ? notifications.filter(n => n.emailSimulatedSent || n.type === 'ticket' || n.type === 'checkin')
    : notifications;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Top bar */}
        <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            <Bell className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-base">Thông báo & Email Mô phỏng</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subheader & Tabs */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center space-x-1 bg-slate-200/80 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setViewMode('all')}
              className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                viewMode === 'all' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({notifications.length})
            </button>
            <button
              onClick={() => setViewMode('emails')}
              className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer flex items-center ${
                viewMode === 'emails' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5 mr-1" />
              Hộp thư Email ({notifications.filter(n => n.emailSimulatedSent || n.type === 'ticket').length})
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onMarkAllAsRead}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 transition cursor-pointer"
              title="Đánh dấu tất cả đã đọc"
            >
              Đã đọc
            </button>
            <button
              onClick={onClearAll}
              className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition cursor-pointer p-1"
              title="Xóa tất cả thông báo"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {displayList.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <Mail className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs">Không có thông báo hoặc email nào.</p>
            </div>
          ) : (
            displayList.map((n) => {
              const isTicket = n.type === 'ticket';
              const isCheckin = n.type === 'checkin';
              const isAnnouncement = n.type === 'announcement';

              return (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                    n.isRead
                      ? 'bg-white border-slate-200 text-slate-700'
                      : 'bg-blue-50/60 border-blue-200 text-blue-950 shadow-xs'
                  }`}
                >
                  <div className="flex items-start space-x-3 mb-2">
                    <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                      isTicket ? 'bg-blue-600 text-white' :
                      isCheckin ? 'bg-emerald-600 text-white' :
                      'bg-indigo-600 text-white'
                    }`}>
                      {isTicket && <Ticket className="w-4 h-4" />}
                      {isCheckin && <CheckCircle2 className="w-4 h-4" />}
                      {isAnnouncement && <Megaphone className="w-4 h-4" />}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                          {isTicket ? '📧 Vé Điện Tử Email' : isCheckin ? '✨ Điểm danh & ĐRL' : '📢 Thông báo Đoàn - Hội'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(n.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold mt-1 text-slate-900 leading-snug">
                        {n.title}
                      </h4>

                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {n.message}
                      </p>

                      {n.ticketCode && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded">
                            {n.ticketCode}
                          </span>

                          <button
                            onClick={() => onOpenTicketByCode(n.ticketCode!)}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition cursor-pointer flex items-center"
                          >
                            Mở vé QR
                            <ExternalLink className="w-3 h-3 ml-1" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-center text-[11px] text-slate-400 shrink-0">
          Mô phỏng kênh thông báo sinh viên Trường Đại học Hải Phòng (HPUni)
        </div>
      </div>
    </div>
  );
};
