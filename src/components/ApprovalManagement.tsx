import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Ban, 
  Calendar, 
  MapPin, 
  Users, 
  Award, 
  ShieldCheck, 
  Search, 
  Filter, 
  Clock, 
  FileText, 
  History, 
  Check, 
  ChevronRight, 
  Sparkles,
  Eye,
  Building,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { EventItem, AppUser, EventStatus } from '../types';
import { formatDateVi, getCategoryLabel, getStatusBadge } from '../utils/formatters';

interface ApprovalManagementProps {
  events: EventItem[];
  currentUser: AppUser;
  onApproveEvent: (event: EventItem, note?: string) => void;
  onRequestBanEvent: (event: EventItem) => void;
  onViewEventDetail: (event: EventItem) => void;
  onEditEvent?: (event: EventItem) => void;
}

export const ApprovalManagement: React.FC<ApprovalManagementProps> = ({
  events,
  currentUser,
  onApproveEvent,
  onRequestBanEvent,
  onViewEventDetail,
  onEditEvent,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'banned'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState<string>('all');
  const [selectedEventToApprove, setSelectedEventToApprove] = useState<EventItem | null>(null);
  const [approvalNote, setApprovalNote] = useState<string>('Kế hoạch tổ chức hợp lệ, đúng tôn chỉ hoạt động Đoàn - Hội và đảm bảo tiến độ.');

  // Extract distinct organizers / faculties
  const organizers = useMemo(() => {
    const list = Array.from(new Set(events.map(e => e.organizer)));
    return list;
  }, [events]);

  // Status counts
  const stats = useMemo(() => {
    const pending = events.filter(e => e.status === 'pending').length;
    const approved = events.filter(e => e.status === 'approved' || e.status === 'open').length;
    const banned = events.filter(e => e.status === 'banned').length;
    const total = events.length;
    return { pending, approved, banned, total };
  }, [events]);

  // Filtered list
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      // Status filter
      if (statusFilter === 'pending' && e.status !== 'pending') return false;
      if (statusFilter === 'approved' && e.status !== 'approved' && e.status !== 'open') return false;
      if (statusFilter === 'banned' && e.status !== 'banned') return false;

      // Faculty filter
      if (selectedFaculty !== 'all' && e.organizer !== selectedFaculty) return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = 
          e.title.toLowerCase().includes(q) ||
          e.organizer.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          (e.banReason && e.banReason.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [events, statusFilter, selectedFaculty, searchQuery]);

  const handleOpenApproveConfirm = (e: EventItem) => {
    setSelectedEventToApprove(e);
    setApprovalNote('Kế hoạch tổ chức hợp lệ, đáp ứng đủ điều kiện và được thông qua bởi Ban Thường vụ Đoàn trường.');
  };

  const handleConfirmApproval = () => {
    if (!selectedEventToApprove) return;
    onApproveEvent(selectedEventToApprove, approvalNote);
    setSelectedEventToApprove(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-sky-100/50 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 bg-sky-50 text-sky-700 px-3.5 py-1 rounded-full text-xs font-bold border border-sky-200 mb-2">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>CỔNG THẨM ĐỊNH & PHÊ DUYỆT SỰ KIỆN TOÀN TRƯỜNG</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Quản lý & Phê duyệt Kế hoạch Sự kiện
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Thẩm định đề xuất hoạt động từ các Liên Chi đoàn, Chi đoàn và Câu lạc bộ trực thuộc. Phê duyệt để mở đăng ký hoặc ban hành Lệnh cấm nếu phát hiện vi phạm/trùng lịch.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-3">
            <div 
              onClick={() => setStatusFilter('pending')}
              className={`px-4 py-3 rounded-2xl border cursor-pointer transition text-center shadow-2xs ${
                statusFilter === 'pending' ? 'bg-amber-500 text-white border-amber-600 shadow-md' : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/70'
              }`}
            >
              <div className="text-2xl font-black">{stats.pending}</div>
              <div className="text-[11px] font-bold uppercase tracking-wider">Chờ phê duyệt</div>
            </div>

            <div 
              onClick={() => setStatusFilter('approved')}
              className={`px-4 py-3 rounded-2xl border cursor-pointer transition text-center shadow-2xs ${
                statusFilter === 'approved' ? 'bg-emerald-600 text-white border-emerald-700 shadow-md' : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
              }`}
            >
              <div className="text-2xl font-black">{stats.approved}</div>
              <div className="text-[11px] font-bold uppercase tracking-wider">Đã duyệt</div>
            </div>

            <div 
              onClick={() => setStatusFilter('banned')}
              className={`px-4 py-3 rounded-2xl border cursor-pointer transition text-center shadow-2xs ${
                statusFilter === 'banned' ? 'bg-rose-600 text-white border-rose-700 shadow-md' : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100/70'
              }`}
            >
              <div className="text-2xl font-black">{stats.banned}</div>
              <div className="text-[11px] font-bold uppercase tracking-wider">Bị cấm / Từ chối</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center space-x-1.5 overflow-x-auto text-xs">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
              statusFilter === 'all'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-slate-600 hover:bg-sky-100 hover:text-sky-800'
            }`}
          >
            Tất cả ({stats.total})
          </button>

          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 flex items-center ${
              statusFilter === 'pending'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5 mr-1" />
            Cần duyệt ({stats.pending})
          </button>

          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 flex items-center ${
              statusFilter === 'approved'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
            Đã cho phép ({stats.approved})
          </button>

          <button
            onClick={() => setStatusFilter('banned')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 flex items-center ${
              statusFilter === 'banned'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            <Ban className="w-3.5 h-3.5 mr-1" />
            Lệnh cấm ({stats.banned})
          </button>
        </div>

        {/* Search & Faculty Select */}
        <div className="flex items-center space-x-2 text-xs flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-sky-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên sự kiện, đơn vị, địa điểm..."
              className="w-full pl-9 pr-3 py-1.5 border border-sky-200 rounded-xl bg-sky-50/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          <select
            value={selectedFaculty}
            onChange={(e) => setSelectedFaculty(e.target.value)}
            className="px-3 py-1.5 border border-sky-200 rounded-xl bg-sky-50/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700 font-medium shrink-0"
          >
            <option value="all">Tất cả đơn vị</option>
            {organizers.map(org => (
              <option key={org} value={org}>{org}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Events List for Approval */}
      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-sky-100 p-12 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400 mb-2" />
            <h3 className="font-bold text-slate-800 text-base">
              {statusFilter === 'pending' ? 'Không có sự kiện nào đang chờ phê duyệt!' : 'Không tìm thấy sự kiện nào phù hợp'}
            </h3>
            <p className="text-xs text-slate-500">
              {statusFilter === 'pending' 
                ? 'Tất cả các đề xuất tổ chức hoạt động đã được xem xét và xử lý hoàn tất.'
                : 'Thử điều chỉnh từ khóa tìm kiếm hoặc bỏ chọn các bộ lọc trạng thái.'}
            </p>
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const categoryInfo = getCategoryLabel(evt.category);
            const statusInfo = getStatusBadge(evt.status, evt.registeredCount, evt.quota);
            const isPending = evt.status === 'pending';
            const isBanned = evt.status === 'banned';
            const isApproved = evt.status === 'approved' || evt.status === 'open';

            return (
              <div 
                key={evt.id}
                className={`bg-white rounded-2xl border p-5 transition-all shadow-xs hover:shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
                  isPending 
                    ? 'border-amber-300 ring-2 ring-amber-100/60 bg-linear-to-r from-white via-amber-50/20 to-white' 
                    : isBanned 
                    ? 'border-rose-300 ring-1 ring-rose-100 bg-rose-50/10' 
                    : 'border-sky-100'
                }`}
              >
                {/* Left info */}
                <div className="flex items-start space-x-4 flex-1">
                  <img
                    src={evt.bannerUrl}
                    alt={evt.title}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-sky-100 shrink-0 shadow-2xs"
                  />

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${categoryInfo.bg} ${categoryInfo.border}`}>
                        {categoryInfo.label}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 border border-sky-200">
                        +{evt.trainingPoints} Điểm rèn luyện
                      </span>
                    </div>

                    <h3 
                      onClick={() => onViewEventDetail(evt)}
                      className="text-base font-bold text-slate-900 hover:text-sky-600 transition cursor-pointer leading-snug"
                    >
                      {evt.title}
                    </h3>

                    <div className="text-xs text-sky-800 font-medium flex items-center">
                      <Building className="w-3.5 h-3.5 mr-1 text-sky-600 shrink-0" />
                      <span>Đơn vị tổ chức: <strong>{evt.organizer}</strong></span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                      <div className="flex items-center">
                        <Calendar className="w-3.5 h-3.5 text-sky-500 mr-1.5 shrink-0" />
                        <span>{formatDateVi(evt.startDate)}</span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="w-3.5 h-3.5 text-sky-500 mr-1.5 shrink-0" />
                        <span className="truncate">{evt.location}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="w-3.5 h-3.5 text-sky-500 mr-1.5 shrink-0" />
                        <span>Dự kiến quy mô: <strong>{evt.quota} sinh viên</strong> (Đã có {evt.registeredCount} đăng ký)</span>
                      </div>
                      <div className="flex items-center text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-sky-500 mr-1.5 shrink-0" />
                        <span>Hạn đăng ký: {formatDateVi(evt.registrationDeadline)}</span>
                      </div>
                    </div>

                    {/* Ban reason snippet if banned */}
                    {isBanned && evt.banReason && (
                      <div className="mt-2 p-2 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 font-medium">
                        <strong>Lý do cấm tổ chức:</strong> {evt.banReason}
                      </div>
                    )}

                    {/* Approved info */}
                    {isApproved && evt.approvedBy && (
                      <div className="text-[11px] text-emerald-700 font-medium flex items-center pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                        <span>Đã phê duyệt bởi: <strong>{evt.approvedBy}</strong> {evt.approvedAt ? `(${formatDateVi(evt.approvedAt)})` : ''}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Actions for Admin */}
                <div className="flex flex-wrap lg:flex-col items-stretch justify-end gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-5 min-w-[200px]">
                  {/* Primary Approval button for pending */}
                  {isPending && (
                    <>
                      <button
                        onClick={() => handleOpenApproveConfirm(evt)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center shadow-xs hover:shadow"
                      >
                        <Check className="w-4 h-4 mr-1.5" />
                        Phê duyệt sự kiện
                      </button>

                      <button
                        onClick={() => onRequestBanEvent(evt)}
                        className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center"
                      >
                        <Ban className="w-4 h-4 mr-1.5 text-rose-600" />
                        Từ chối / Cấm tổ chức
                      </button>
                    </>
                  )}

                  {/* If already approved, allow Ban if needed */}
                  {isApproved && (
                    <button
                      onClick={() => onRequestBanEvent(evt)}
                      className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center"
                    >
                      <Ban className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                      Ban hành Lệnh cấm
                    </button>
                  )}

                  {/* If banned, allow re-approval */}
                  {isBanned && (
                    <button
                      onClick={() => handleOpenApproveConfirm(evt)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                      Gỡ cấm & Phê duyệt lại
                    </button>
                  )}

                  {/* View Details */}
                  <button
                    onClick={() => onViewEventDetail(evt)}
                    className="px-3.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                    Xem hồ sơ chi tiết
                  </button>

                  {onEditEvent && (
                    <button
                      onClick={() => onEditEvent(evt)}
                      className="px-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium transition cursor-pointer flex items-center justify-center"
                    >
                      Chỉnh sửa thông tin
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Approval Confirm Dialog Modal */}
      {selectedEventToApprove && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-sky-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-linear-to-r from-emerald-600 to-teal-600 p-5 text-white">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-sm">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Xác nhận Phê duyệt Sự kiện</h3>
                  <p className="text-xs text-emerald-100">Cấp phép tổ chức hoạt động & Mở cổng đăng ký</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="p-3.5 bg-sky-50/60 rounded-2xl border border-sky-100 space-y-1.5">
                <div className="font-bold text-slate-900 text-sm">{selectedEventToApprove.title}</div>
                <div className="text-slate-600">Đơn vị: <strong>{selectedEventToApprove.organizer}</strong></div>
                <div className="text-slate-600">Thời gian: {formatDateVi(selectedEventToApprove.startDate)}</div>
                <div className="text-slate-600">Địa điểm: {selectedEventToApprove.location}</div>
                <div className="text-slate-600">Cộng điểm rèn luyện: <strong className="text-sky-700">+{selectedEventToApprove.trainingPoints} ĐRL</strong></div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Ý kiến thẩm định / Ghi chú phê duyệt:
                </label>
                <textarea
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 border border-sky-200 rounded-xl bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Nhập ghi chú hoặc căn cứ phê duyệt..."
                />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1">
                <div className="font-bold flex items-center">
                  <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Hiệu lực sau khi phê duyệt:
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Sự kiện sẽ chuyển trạng thái sang <strong>"Được phép tổ chức"</strong>, sinh viên trên toàn hệ thống có thể đăng ký vé QR ngay lập tức và Ban Tổ chức có thể quét điểm danh.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setSelectedEventToApprove(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={handleConfirmApproval}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition cursor-pointer flex items-center shadow-xs"
                >
                  <Check className="w-4 h-4 mr-1.5" />
                  Xác nhận Phê duyệt ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
