import React, { useState } from 'react';
import { 
  X, 
  Ban, 
  AlertTriangle, 
  ShieldAlert, 
  User, 
  Calendar, 
  FileText,
  CheckCircle2
} from 'lucide-react';
import { EventItem, AppUser } from '../types';

interface BanEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  currentUser: AppUser;
  onConfirmBan: (eventId: string, reason: string, bannedBy: string, bannedAt: string) => void;
}

export const BanEventModal: React.FC<BanEventModalProps> = ({
  isOpen,
  onClose,
  event,
  currentUser,
  onConfirmBan,
}) => {
  const [reason, setReason] = useState('');
  const [bannedBy, setBannedBy] = useState(
    currentUser.fullName 
      ? `${currentUser.fullName} (${currentUser.organizerUnit || 'Ban Thường vụ Đoàn Trường ĐHHP'})`
      : 'Ban Thường vụ Đoàn Trường ĐHHP'
  );
  const [bannedAt, setBannedAt] = useState(new Date().toISOString().slice(0, 16));
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !event) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Vui lòng nhập lý do cấm tổ chức sự kiện (bắt buộc).');
      return;
    }

    if (!bannedBy.trim()) {
      setError('Vui lòng nhập người / đơn vị thực hiện.');
      return;
    }

    onConfirmBan(
      event.id,
      reason.trim(),
      bannedBy.trim(),
      new Date(bannedAt).toISOString()
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-rose-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-linear-to-r from-rose-900 via-red-800 to-rose-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-rose-700/80 rounded-xl">
              <Ban className="w-5 h-5 text-rose-200" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-rose-200 uppercase tracking-wider block">
                QUẢN TRỊ VIÊN ĐOÀN TRƯỜNG
              </span>
              <h3 className="font-bold text-base sm:text-lg leading-tight">
                Ban hành Lệnh Cấm Tổ Chức Sự Kiện
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Event Info */}
        <div className="bg-rose-50/70 p-4 border-b border-rose-100 flex items-start space-x-3 text-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-slate-500 font-medium">Sự kiện áp dụng:</div>
            <div className="font-bold text-slate-900 text-sm">{event.title}</div>
            <div className="text-slate-600 mt-0.5">Đơn vị tổ chức: {event.organizer}</div>
          </div>
        </div>

        {/* Warning Policy */}
        <div className="p-4 bg-amber-50/80 border-b border-amber-200 text-xs text-amber-900 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Lưu ý:</strong> Khi ban hành lệnh cấm, sinh viên sẽ không thể đăng ký mới. Dữ liệu các sinh viên đã đăng ký trước đó và mã vé QR vẫn được <strong>bảo lưu nguyên vẹn</strong> trên hệ thống.
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Ban Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Lý do cấm tổ chức <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="VD: Trùng lịch với chương trình cấp trường / Chưa được cấp phép địa điểm / Vi phạm quy chế công tác Đoàn..."
                className="w-full px-3 py-2 text-xs border border-rose-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <span className="text-[11px] text-slate-500 font-medium mr-1">Mẫu gợi ý:</span>
              {[
                'Trùng lịch với chương trình cấp trường.',
                'Chưa hoàn thiện hồ sơ xin phép tổ chức.',
                'Không đảm bảo điều kiện an toàn & cơ sở vật chất.',
              ].map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReason(sample)}
                  className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded cursor-pointer transition"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {/* Banned By Operator */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Người / Đơn vị thực hiện lệnh cấm <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={bannedBy}
                onChange={(e) => setBannedBy(e.target.value)}
                placeholder="VD: ThS. Lê Hoàng Hải (Ban Thường vụ Đoàn trường)"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          {/* Banned At Time */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Thời gian ban hành lệnh cấm <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="datetime-local"
                required
                value={bannedAt}
                onChange={(e) => setBannedAt(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition flex items-center cursor-pointer"
            >
              <Ban className="w-4 h-4 mr-1.5" />
              Xác nhận Cấm tổ chức
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
