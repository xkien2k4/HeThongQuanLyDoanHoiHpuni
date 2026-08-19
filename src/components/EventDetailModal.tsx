import React, { useState } from 'react';
import { 
  X, 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Award, 
  ShieldCheck, 
  Share2, 
  CheckCircle2, 
  QrCode, 
  ArrowRight,
  Mail,
  UserCheck,
  ListOrdered,
  Ban,
  AlertTriangle,
  FileText,
  History,
  Check,
  Edit3,
  XCircle,
  ShieldAlert
} from 'lucide-react';
import { EventItem, UserRole, Attendee, AppUser } from '../types';
import { formatDateVi, getCategoryLabel, getStatusBadge } from '../utils/formatters';

interface EventDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  currentUser: AppUser;
  userRole: UserRole;
  isRegistered?: boolean;
  attendeeRecord?: Attendee;
  onRegister: (event: EventItem) => void;
  onOpenTicket: (attendee: Attendee, event: EventItem) => void;
  onCheckInPortal?: (event: EventItem) => void;
  onViewAttendees?: (event: EventItem) => void;
  onApproveEvent?: (event: EventItem) => void;
  onRequestBanEvent?: (event: EventItem) => void;
  onCancelEvent?: (event: EventItem) => void;
  onEditEvent?: (event: EventItem) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  currentUser,
  userRole,
  isRegistered = false,
  attendeeRecord,
  onRegister,
  onOpenTicket,
  onCheckInPortal,
  onViewAttendees,
  onApproveEvent,
  onRequestBanEvent,
  onCancelEvent,
  onEditEvent,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info');

  if (!isOpen || !event) return null;

  const categoryInfo = getCategoryLabel(event.category);
  const statusInfo = getStatusBadge(event.status, event.registeredCount, event.quota);
  const isFull = event.registeredCount >= event.quota;
  const remainingSlots = Math.max(0, event.quota - event.registeredCount);

  const isBanned = event.status === 'banned';
  const isPending = event.status === 'pending';
  const isCancelled = event.status === 'cancelled';
  const isApprovedOrOpen = event.status === 'approved' || event.status === 'open';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Banner with close & badge overlays */}
        <div className="relative h-60 sm:h-72 bg-slate-900 shrink-0">
          <img
            src={event.bannerUrl}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/95 via-slate-900/50 to-transparent"></div>

          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur transition cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border shadow-sm backdrop-blur-md ${categoryInfo.bg} ${categoryInfo.border}`}>
              {categoryInfo.label}
            </span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full border shadow-sm backdrop-blur-md ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="text-xs text-blue-300 font-semibold uppercase tracking-wider flex items-center mb-1">
              <ShieldCheck className="w-4 h-4 mr-1 text-blue-400" />
              {event.organizer}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold leading-tight drop-shadow-md">
              {event.title}
            </h2>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-100 px-6 pt-2 border-b border-slate-200 flex space-x-4 shrink-0 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('info')}
            className={`pb-2.5 px-2 border-b-2 transition cursor-pointer flex items-center ${
              activeTab === 'info'
                ? 'border-sky-600 text-sky-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Thông tin chi tiết
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-2.5 px-2 border-b-2 transition cursor-pointer flex items-center ${
              activeTab === 'history'
                ? 'border-sky-600 text-sky-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-4 h-4 mr-1.5" />
            Lịch sử duyệt & Trạng thái ({event.statusHistory?.length || 0})
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* BAN ALERT BOX (If Banned) */}
          {isBanned && (
            <div className="bg-rose-50 border-2 border-rose-400 rounded-xl p-4 text-xs text-rose-900 shadow-sm animate-in fade-in duration-200">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-rose-600 text-white rounded-lg shrink-0 mt-0.5">
                  <Ban className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="font-bold text-sm text-rose-800 uppercase tracking-wide flex items-center">
                    LỆNH CẤM TỔ CHỨC HOẠT ĐỘNG
                  </div>
                  <div className="text-slate-800">
                    <strong>Lý do cấm: </strong>
                    <span className="font-semibold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded">
                      {event.banReason || 'Trùng lịch với chương trình cấp trường.'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600 border-t border-rose-200">
                    <div>
                      <strong>Người / Cơ quan thực hiện:</strong> {event.bannedBy || 'Ban Thường vụ Đoàn Trường ĐHHP'}
                    </div>
                    <div>
                      <strong>Thời gian ban hành:</strong> {event.bannedAt ? formatDateVi(event.bannedAt) : 'Theo quyết định'}
                    </div>
                  </div>
                  <div className="text-rose-800 font-medium pt-1">
                    ⚠️ <em>Sự kiện này không được phép tổ chức nên hiện không thể đăng ký. Danh sách sinh viên đã đăng ký trước đó được lưu trữ phục vụ đối soát.</em>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PENDING APPROVAL ALERT BOX (If Pending) */}
          {isPending && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 text-xs text-amber-900 shadow-sm">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-amber-500 text-white rounded-lg shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="font-bold text-sm text-amber-800 uppercase tracking-wide">
                    SỰ KIỆN ĐANG CHỜ BAN QUẢN TRỊ PHÊ DUYỆT
                  </div>
                  <p className="text-slate-700">
                    Sự kiện đang chờ Ban Quản trị phê duyệt kế hoạch tổ chức. Sinh viên hiện chưa thể đăng ký tham gia.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* CANCELLED ALERT BOX (If Cancelled) */}
          {isCancelled && (
            <div className="bg-slate-100 border-2 border-slate-300 rounded-xl p-4 text-xs text-slate-700 shadow-sm">
              <div className="flex items-center space-x-3">
                <XCircle className="w-5 h-5 text-slate-500 shrink-0" />
                <div>
                  <span className="font-bold text-slate-800">Sự kiện đã bị hủy bỏ</span> bởi Ban Tổ Chức hoặc Nhà trường.
                </div>
              </div>
            </div>
          )}

          {/* ADMIN QUICK ACTION TOOLBAR */}
          {userRole === 'admin' && (
            <div className="bg-slate-900 text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold">Thao tác Quản trị viên:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Approve Button */}
                {onApproveEvent && event.status !== 'approved' && event.status !== 'open' && (
                  <button
                    onClick={() => onApproveEvent(event)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition cursor-pointer flex items-center shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Duyệt / Cho phép tổ chức
                  </button>
                )}

                {/* Ban Button */}
                {onRequestBanEvent && event.status !== 'banned' && (
                  <button
                    onClick={() => onRequestBanEvent(event)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition cursor-pointer flex items-center shadow-xs"
                  >
                    <Ban className="w-3.5 h-3.5 mr-1" />
                    Cấm tổ chức
                  </button>
                )}

                {/* Cancel Button */}
                {onCancelEvent && event.status !== 'cancelled' && (
                  <button
                    onClick={() => onCancelEvent(event)}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Hủy sự kiện
                  </button>
                )}

                {/* Edit Button */}
                {onEditEvent && (
                  <button
                    onClick={() => {
                      onClose();
                      onEditEvent(event);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer flex items-center"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    Sửa
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'info' ? (
            <>
              {/* Key Quick Highlight Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 flex items-center space-x-3">
                  <div className="p-2 bg-blue-600 text-white rounded-lg">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Thời gian tổ chức</div>
                    <div className="text-xs font-bold text-slate-800">{formatDateVi(event.startDate)}</div>
                  </div>
                </div>

                <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-100 flex items-center space-x-3">
                  <div className="p-2 bg-emerald-600 text-white rounded-lg">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Chỗ đăng ký (Quota)</div>
                    <div className="text-xs font-bold text-slate-800">
                      {event.registeredCount}/{event.quota} vé ({remainingSlots} còn trống)
                    </div>
                  </div>
                </div>

                <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-100 flex items-center space-x-3">
                  <div className="p-2 bg-amber-500 text-white rounded-lg">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Quyền lợi điểm rèn luyện</div>
                    <div className="text-xs font-bold text-amber-800">+{event.trainingPoints} Điểm rèn luyện</div>
                  </div>
                </div>
              </div>

              {/* Location & Contact Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-start">
                  <MapPin className="w-4 h-4 text-blue-600 mr-2 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-800">Địa điểm: </span>
                    <span className="text-slate-700">{event.location}</span>
                  </div>
                </div>

                <div className="flex items-center">
                  <Clock className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-800">Hạn chót đăng ký: </span>
                    <span className="text-slate-700">{formatDateVi(event.registrationDeadline)}</span>
                  </div>
                </div>

                <div className="flex items-center">
                  <Mail className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-800">Liên hệ Ban Tổ Chức: </span>
                    <span className="text-slate-700">{event.organizerContact}</span>
                  </div>
                </div>

                {event.targetAudience && (
                  <div className="flex items-center">
                    <UserCheck className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-800">Đối tượng tham gia: </span>
                      <span className="text-slate-700">{event.targetAudience}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 1. NỘI DUNG / MÔ TẢ SỰ KIỆN (MANDATORY REQUIREMENT 2) */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                  <span className="w-1.5 h-4 bg-blue-600 rounded-full mr-2"></span>
                  Nội dung / Mô tả sự kiện
                </h4>
                <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-slate-200">
                  {event.description || 'Chưa có thông tin mô tả chi tiết.'}
                </div>
              </div>

              {/* 2. KẾ HOẠCH & NỘI DUNG CHI TIẾT */}
              {event.content && event.content !== event.description && (
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                    <span className="w-1.5 h-4 bg-indigo-600 rounded-full mr-2"></span>
                    Kế hoạch & Nội dung chương trình chi tiết
                  </h4>
                  <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {event.content}
                  </div>
                </div>
              )}

              {/* 3. LỊCH TRÌNH CHI TIẾT (SCHEDULE) */}
              {event.schedule && event.schedule.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                    <ListOrdered className="w-4 h-4 text-blue-600 mr-2" />
                    Lịch trình chương trình
                  </h4>
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                    {event.schedule.map((item, idx) => (
                      <div key={idx} className="flex items-start text-xs space-x-3 pb-2.5 border-b border-slate-200/60 last:border-0 last:pb-0">
                        <span className="font-mono font-bold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded text-[11px] shrink-0">
                          {item.time}
                        </span>
                        <span className="text-slate-800 font-medium">{item.activity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Speakers / Guests */}
              {event.speakers && event.speakers.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">
                    Diễn giả & Khách mời danh dự
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {event.speakers.map((spk, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-full bg-blue-700 text-white font-bold flex items-center justify-center text-xs shrink-0">
                          {spk.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{spk.name}</div>
                          <div className="text-[11px] text-slate-500">{spk.title}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* STATUS HISTORY TAB */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center">
                  <History className="w-4 h-4 text-blue-600 mr-2" />
                  Nhật ký phê duyệt & Thay đổi trạng thái sự kiện
                </h4>
                <span className="text-xs text-slate-500 font-medium">
                  {event.statusHistory?.length || 0} bản ghi
                </span>
              </div>

              {event.statusHistory && event.statusHistory.length > 0 ? (
                <div className="relative pl-6 border-l-2 border-slate-200 space-y-6 my-2">
                  {event.statusHistory.map((item, idx) => (
                    <div key={item.id || idx} className="relative group">
                      {/* Timeline dot */}
                      <div className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 border-white shadow-xs ${
                        item.toStatus === 'banned'
                          ? 'bg-rose-600'
                          : item.toStatus === 'approved' || item.toStatus === 'open'
                          ? 'bg-emerald-600'
                          : item.toStatus === 'pending'
                          ? 'bg-amber-500'
                          : 'bg-blue-600'
                      }`}></div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-bold text-slate-900">{item.action}</span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {formatDateVi(item.timestamp)}
                          </span>
                        </div>

                        <div className="text-slate-600">
                          <span className="font-semibold text-slate-700">Người thực hiện:</span> {item.operator}
                        </div>

                        <div className="flex items-center space-x-2 pt-1">
                          <span className="text-[11px] text-slate-500">Chuyển trạng thái:</span>
                          <span className="font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded text-[11px]">
                            {item.toStatus}
                          </span>
                        </div>

                        {item.note && (
                          <div className="mt-1.5 p-2 bg-white rounded border border-slate-200 text-slate-700">
                            <strong>Ghi chú / Lý do:</strong> {item.note}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  Chưa có lịch sử thay đổi trạng thái nào được ghi nhận.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500 font-medium">Trạng thái:</span>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {userRole === 'student' ? (
              isRegistered && attendeeRecord ? (
                <button
                  onClick={() => {
                    onClose();
                    onOpenTicket(attendeeRecord, event);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                >
                  <QrCode className="w-4 h-4 mr-1.5" />
                  Mở vé QR của tôi
                </button>
              ) : isBanned ? (
                <button
                  disabled
                  className="px-4 py-2 bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold rounded-lg cursor-not-allowed flex items-center"
                  title="Sự kiện này không được phép tổ chức nên hiện không thể đăng ký."
                >
                  <Ban className="w-4 h-4 mr-1.5" />
                  Không được phép tổ chức
                </button>
              ) : isPending ? (
                <button
                  disabled
                  className="px-4 py-2 bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold rounded-lg cursor-not-allowed flex items-center"
                >
                  <AlertTriangle className="w-4 h-4 mr-1.5" />
                  Đang chờ duyệt
                </button>
              ) : isFull ? (
                <button
                  disabled
                  className="px-4 py-2 bg-slate-200 text-slate-500 text-xs font-semibold rounded-lg cursor-not-allowed"
                >
                  Đã hết chỗ đăng ký
                </button>
              ) : !isApprovedOrOpen ? (
                <button
                  disabled
                  className="px-4 py-2 bg-slate-200 text-slate-500 text-xs font-semibold rounded-lg cursor-not-allowed"
                >
                  Chưa mở đăng ký
                </button>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onRegister(event);
                  }}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                >
                  Đăng ký tham gia ngay
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </button>
              )
            ) : userRole === 'admin' ? (
              <div className="flex flex-wrap items-center gap-2">
                {isPending && onApproveEvent && (
                  <button
                    onClick={() => {
                      onApproveEvent(event);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                  >
                    <Check className="w-4 h-4 mr-1.5" />
                    Phê duyệt sự kiện
                  </button>
                )}

                {isBanned && onApproveEvent && (
                  <button
                    onClick={() => {
                      onApproveEvent(event);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Gỡ cấm & Phê duyệt lại
                  </button>
                )}

                {!isBanned && onRequestBanEvent && (
                  <button
                    onClick={() => {
                      onClose();
                      onRequestBanEvent(event);
                    }}
                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg transition cursor-pointer flex items-center"
                  >
                    <Ban className="w-4 h-4 mr-1.5 text-rose-600" />
                    {isPending ? 'Từ chối / Cấm' : 'Ban hành Lệnh cấm'}
                  </button>
                )}

                {isApprovedOrOpen && onCheckInPortal && (
                  <button
                    onClick={() => {
                      onClose();
                      onCheckInPortal(event);
                    }}
                    className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                  >
                    <QrCode className="w-4 h-4 mr-1.5" />
                    Quét QR Điểm danh
                  </button>
                )}

                {onViewAttendees && (
                  <button
                    onClick={() => {
                      onClose();
                      onViewAttendees(event);
                    }}
                    className="px-3.5 py-2 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center"
                  >
                    <Users className="w-4 h-4 mr-1.5" />
                    Danh sách SV ({event.registeredCount})
                  </button>
                )}

                {onEditEvent && (
                  <button
                    onClick={() => {
                      onClose();
                      onEditEvent(event);
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition cursor-pointer flex items-center"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    Chỉnh sửa
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {isPending ? (
                  <div className="px-3 py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold flex items-center">
                    <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600" />
                    Đang chờ Ban Thường vụ Đoàn trường phê duyệt
                  </div>
                ) : (
                  <>
                    {onCheckInPortal && (
                      <button
                        onClick={() => {
                          onClose();
                          onCheckInPortal(event);
                        }}
                        className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer flex items-center"
                      >
                        <QrCode className="w-4 h-4 mr-1.5" />
                        Mở Quét QR Điểm danh
                      </button>
                    )}

                    {onViewAttendees && (
                      <button
                        onClick={() => {
                          onClose();
                          onViewAttendees(event);
                        }}
                        className="px-3.5 py-2 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center"
                      >
                        <Users className="w-4 h-4 mr-1.5" />
                        Danh sách SV ({event.registeredCount})
                      </button>
                    )}
                  </>
                )}

                {onEditEvent && (
                  <button
                    onClick={() => {
                      onClose();
                      onEditEvent(event);
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition cursor-pointer flex items-center"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    Sửa thông tin
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
