import React from 'react';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Award, 
  Clock, 
  CheckCircle2, 
  QrCode,
  ArrowRight,
  ShieldCheck,
  Check,
  Ban,
  RefreshCw
} from 'lucide-react';
import { EventItem, UserRole } from '../types';
import { formatDateVi, getCategoryLabel, getStatusBadge } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  userRole: UserRole;
  isRegistered?: boolean;
  onViewDetail: (event: EventItem) => void;
  onRegister: (event: EventItem) => void;
  onCheckIn?: (event: EventItem) => void;
  onViewAttendees?: (event: EventItem) => void;
  onApproveEvent?: (event: EventItem) => void;
  onRequestBanEvent?: (event: EventItem) => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  userRole,
  isRegistered = false,
  onViewDetail,
  onRegister,
  onCheckIn,
  onViewAttendees,
  onApproveEvent,
  onRequestBanEvent,
}) => {
  const categoryInfo = getCategoryLabel(event.category);
  const statusInfo = getStatusBadge(event.status, event.registeredCount, event.quota);
  const isFull = event.registeredCount >= event.quota;
  const fillPercentage = Math.min(100, Math.round((event.registeredCount / event.quota) * 100));
  const isBanned = event.status === 'banned';
  const isPending = event.status === 'pending';
  const isCancelled = event.status === 'cancelled';
  const isApprovedOrOpen = event.status === 'open' || event.status === 'approved';
  const canRegister = isApprovedOrOpen && !isFull && !isRegistered;

  return (
    <div className={`bg-white rounded-xl border overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col group ${
      isBanned ? 'border-rose-300 ring-1 ring-rose-100' : isPending ? 'border-amber-300' : 'border-slate-200'
    }`}>
      {/* Banner & Badges */}
      <div className="relative h-44 overflow-hidden bg-slate-100">
        <img
          src={event.bannerUrl}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent"></div>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border shadow-xs backdrop-blur-md ${categoryInfo.bg} ${categoryInfo.border}`}>
            {categoryInfo.label}
          </span>
          {event.isFeatured && (
            <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-amber-500 text-white shadow-xs">
              Tiêu biểu
            </span>
          )}
        </div>

        {/* Points & Status */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
          <span className="inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full bg-sky-600 text-white shadow-xs">
            <Award className="w-3.5 h-3.5 mr-1 text-amber-300" />
            +{event.trainingPoints} ĐRL
          </span>
        </div>

        {/* Registered status indicator if student already registered */}
        {isRegistered && (
          <div className="absolute bottom-3 left-3 flex items-center text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-600/90 text-white backdrop-blur shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-200" />
            Bạn đã có vé
          </div>
        )}

        <div className="absolute bottom-3 right-3">
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border backdrop-blur-md ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      {/* Content Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="text-[11px] font-medium text-sky-700 uppercase tracking-wide flex items-center mb-1">
          <ShieldCheck className="w-3.5 h-3.5 mr-1 text-sky-600 shrink-0" />
          <span className="truncate">{event.organizer}</span>
        </div>

        <h3 
          onClick={() => onViewDetail(event)}
          className="text-base font-bold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-2 cursor-pointer mb-1.5 leading-snug"
        >
          {event.title}
        </h3>

        {/* Banned notice snippet on card if banned */}
        {isBanned && (
          <div className="mb-2 p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-800 font-medium line-clamp-2">
            <strong>Lý do cấm:</strong> {event.banReason || 'Trùng lịch với chương trình cấp trường.'}
          </div>
        )}

        <p className="text-xs text-slate-600 line-clamp-2 mb-3">
          {event.description}
        </p>

        {/* Meta details */}
        <div className="space-y-1.5 text-xs text-slate-600 mb-4 bg-sky-50/40 p-2.5 rounded-lg border border-sky-100">
          <div className="flex items-center">
            <Calendar className="w-3.5 h-3.5 text-sky-500 mr-2 shrink-0" />
            <span className="font-medium text-slate-800">{formatDateVi(event.startDate)}</span>
          </div>

          <div className="flex items-start">
            <MapPin className="w-3.5 h-3.5 text-sky-500 mr-2 shrink-0 mt-0.5" />
            <span className="truncate text-slate-700">{event.location}</span>
          </div>
        </div>

        {/* Quota Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-500 flex items-center">
              <Users className="w-3.5 h-3.5 mr-1 text-slate-400" />
              Chỗ đăng ký:
            </span>
            <span className="font-semibold text-slate-800">
              {event.registeredCount}/{event.quota} ({fillPercentage}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                fillPercentage >= 100 
                  ? 'bg-rose-500' 
                  : fillPercentage > 80 
                  ? 'bg-amber-500' 
                  : 'bg-sky-600'
              }`}
              style={{ width: `${fillPercentage}%` }}
            ></div>
          </div>
        </div>

        {/* Card Actions Footer */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            onClick={() => onViewDetail(event)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition cursor-pointer"
          >
            Chi tiết
          </button>

          {userRole === 'student' ? (
            isRegistered ? (
              <button
                onClick={() => onViewDetail(event)}
                className="px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition cursor-pointer flex items-center"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Xem vé của tôi
              </button>
            ) : isBanned ? (
              <button
                disabled
                className="px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg cursor-not-allowed"
                title="Sự kiện này không được phép tổ chức nên hiện không thể đăng ký."
              >
                Không được phép tổ chức
              </button>
            ) : isPending ? (
              <button
                disabled
                className="px-3 py-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg cursor-not-allowed"
              >
                Đang chờ duyệt
              </button>
            ) : isFull ? (
              <button
                disabled
                className="px-3.5 py-2 text-xs font-semibold text-slate-400 bg-slate-100 rounded-lg cursor-not-allowed"
              >
                Đã hết chỗ
              </button>
            ) : !isApprovedOrOpen ? (
              <button
                disabled
                className="px-3.5 py-2 text-xs font-semibold text-slate-400 bg-slate-100 rounded-lg cursor-not-allowed"
              >
                Chưa mở đăng ký
              </button>
            ) : (
              <button
                onClick={() => onRegister(event)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-xs transition cursor-pointer flex items-center"
              >
                Đăng ký ngay
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            )
          ) : userRole === 'admin' ? (
            <div className="flex items-center gap-1.5">
              {isPending ? (
                <>
                  {onApproveEvent && (
                    <button
                      onClick={() => onApproveEvent(event)}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition cursor-pointer flex items-center shadow-xs"
                      title="Phê duyệt cho phép tổ chức sự kiện này"
                    >
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Duyệt ngay
                    </button>
                  )}
                  {onRequestBanEvent && (
                    <button
                      onClick={() => onRequestBanEvent(event)}
                      className="px-2.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                      title="Từ chối / Cấm tổ chức"
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              ) : isBanned ? (
                <>
                  {onApproveEvent && (
                    <button
                      onClick={() => onApproveEvent(event)}
                      className="px-2.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition cursor-pointer flex items-center shadow-xs"
                      title="Gỡ lệnh cấm & Phê duyệt lại"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      Gỡ cấm
                    </button>
                  )}
                </>
              ) : (
                <>
                  {onCheckIn && (
                    <button
                      onClick={() => onCheckIn(event)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition cursor-pointer flex items-center"
                      title="Quét QR điểm danh sự kiện này"
                    >
                      <QrCode className="w-3.5 h-3.5 mr-1 text-sky-600" />
                      Điểm danh
                    </button>
                  )}
                  {onViewAttendees && (
                    <button
                      onClick={() => onViewAttendees(event)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                      title="Xem danh sách người đăng ký"
                    >
                      Danh sách ({event.registeredCount})
                    </button>
                  )}
                  {onRequestBanEvent && (
                    <button
                      onClick={() => onRequestBanEvent(event)}
                      className="p-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-lg transition cursor-pointer"
                      title="Ban hành Lệnh cấm tổ chức"
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {isPending ? (
                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                  Chờ Đoàn duyệt
                </span>
              ) : isBanned ? (
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-1 rounded-md border border-rose-200">
                  Bị cấm
                </span>
              ) : (
                <>
                  {onCheckIn && (
                    <button
                      onClick={() => onCheckIn(event)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition cursor-pointer flex items-center"
                      title="Quét QR điểm danh sự kiện này"
                    >
                      <QrCode className="w-3.5 h-3.5 mr-1 text-sky-600" />
                      Điểm danh
                    </button>
                  )}

                  {onViewAttendees && (
                    <button
                      onClick={() => onViewAttendees(event)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                      title="Xem danh sách người đăng ký"
                    >
                      Danh sách ({event.registeredCount})
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
