import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Printer, 
  Mail, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  QrCode, 
  Award, 
  MoreVertical, 
  Trash2, 
  Send,
  Sparkles,
  FileSpreadsheet,
  Check
} from 'lucide-react';
import { EventItem, Attendee, AppUser } from '../types';
import { FACULTIES_LIST } from '../mockData';
import { StorageService } from '../services/storage';

interface AttendeeManagementProps {
  events: EventItem[];
  attendees: Attendee[];
  currentUser: AppUser;
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onToggleCheckIn: (attendeeId: string) => void;
  onDeleteAttendee: (attendeeId: string) => void;
  onOpenTicketModal: (attendee: Attendee, event: EventItem) => void;
  onBroadcastAnnouncement: (eventId: string, title: string, message: string) => void;
}

export const AttendeeManagement: React.FC<AttendeeManagementProps> = ({
  events,
  attendees,
  currentUser,
  selectedEventId,
  onSelectEvent,
  onToggleCheckIn,
  onDeleteAttendee,
  onOpenTicketModal,
  onBroadcastAnnouncement,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'checked_in' | 'registered' | 'cancelled'>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  const activeEvent = events.find(e => e.id === selectedEventId) || events[0];

  // Filter attendees
  const filteredAttendees = useMemo(() => {
    return attendees.filter(att => {
      // Event match
      if (selectedEventId !== 'all' && att.eventId !== activeEvent?.id) return false;

      // Status match
      if (statusFilter !== 'all' && att.status !== statusFilter) return false;

      // Faculty match
      if (facultyFilter !== 'all' && att.faculty !== facultyFilter) return false;

      // Search match
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matches = 
          att.fullName.toLowerCase().includes(query) ||
          att.studentId.toLowerCase().includes(query) ||
          att.ticketCode.toLowerCase().includes(query) ||
          att.className.toLowerCase().includes(query) ||
          att.email.toLowerCase().includes(query) ||
          att.phone.includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [attendees, selectedEventId, activeEvent, statusFilter, facultyFilter, searchTerm]);

  // Statistics for current selected scope
  const totalInScope = attendees.filter(a => selectedEventId === 'all' || a.eventId === activeEvent?.id).length;
  const checkedInInScope = attendees.filter(a => (selectedEventId === 'all' || a.eventId === activeEvent?.id) && a.status === 'checked_in').length;
  const attendanceRate = totalInScope > 0 ? Math.round((checkedInInScope / totalInScope) * 100) : 0;

  const handleExportCSV = () => {
    const csvData = StorageService.exportAttendeesToCSV(filteredAttendees, activeEvent?.title);
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const filename = `Danh_Sach_Tham_Du_${activeEvent?.id || 'All'}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintRoster = () => {
    window.print();
  };

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;

    onBroadcastAnnouncement(activeEvent?.id, broadcastTitle, broadcastMessage);
    setBroadcastSuccess(true);
    setTimeout(() => {
      setBroadcastSuccess(false);
      setBroadcastModalOpen(false);
      setBroadcastTitle('');
      setBroadcastMessage('');
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header & Event selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Users className="w-4 h-4 text-blue-600" />
            <span>QUẢN LÝ DANH SÁCH NGƯỜI THAM DỰ & ĐIỂM DANH</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 leading-tight">
            Danh sách Sinh viên Đăng ký
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xem thông tin, điểm danh thủ công, tra cứu mã vé QR và xuất báo cáo Excel/CSV
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setBroadcastModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl border border-indigo-200 transition cursor-pointer flex items-center shadow-xs"
          >
            <Send className="w-3.5 h-3.5 mr-1.5" />
            Gửi thông báo / Email toàn bộ SV
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center shadow-xs"
            title="Xuất danh sách Excel (CSV UTF-8 chuẩn font tiếng Việt)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
            Xuất Excel / CSV
          </button>

          <button
            onClick={handlePrintRoster}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer flex items-center"
            title="In danh sách ký tên"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            In bảng ký tên
          </button>
        </div>
      </div>

      {/* Scope Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
          <span className="text-slate-500 block">Sự kiện đang chọn:</span>
          <span className="font-bold text-slate-900 truncate block mt-0.5">{activeEvent?.title}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
          <span className="text-slate-500 block">Tổng số đăng ký:</span>
          <span className="font-bold text-blue-700 text-base">{totalInScope} sinh viên</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
          <span className="text-slate-500 block">Đã có mặt điểm danh:</span>
          <span className="font-bold text-emerald-700 text-base">{checkedInInScope} sinh viên</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
          <span className="text-slate-500 block">Tỷ lệ tham dự:</span>
          <span className="font-bold text-indigo-700 text-base">{attendanceRate}%</span>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Event selector */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lọc theo Sự kiện:</label>
            <select
              value={selectedEventId}
              onChange={(e) => onSelectEvent(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.registeredCount} ĐK)
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Trạng thái điểm danh:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">Tất cả trạng thái ({totalInScope})</option>
              <option value="checked_in">Đã điểm danh (Check-in)</option>
              <option value="registered">Chưa điểm danh (Mới ĐK)</option>
              <option value="cancelled">Đã hủy đăng ký</option>
            </select>
          </div>

          {/* Faculty Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Khoa / Viện:</label>
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">Tất cả khoa viện</option>
              {FACULTIES_LIST.map((fac) => (
                <option key={fac} value={fac}>{fac}</option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tìm kiếm sinh viên:</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tên, MSV, Lớp, Mã vé..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Attendees Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">STT</th>
                <th className="py-3.5 px-4">Sinh viên & MSV</th>
                <th className="py-3.5 px-4">Chi đoàn / Lớp</th>
                <th className="py-3.5 px-4">Khoa đào tạo</th>
                <th className="py-3.5 px-4">Mã Vé QR</th>
                <th className="py-3.5 px-4">Thời gian ĐK</th>
                <th className="py-3.5 px-4 text-center">Trạng thái Check-in</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAttendees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    Không tìm thấy sinh viên nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredAttendees.map((att, idx) => {
                  const eventObj = events.find(e => e.id === att.eventId) || activeEvent;
                  const isCheckedIn = att.status === 'checked_in';

                  return (
                    <tr key={att.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3 px-4 text-slate-500 font-medium">{idx + 1}</td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{att.fullName}</div>
                        <div className="text-[11px] text-blue-700 font-mono">MSV: {att.studentId}</div>
                        <div className="text-[10px] text-slate-400">{att.email} | {att.phone}</div>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-800">
                        {att.className}
                      </td>

                      <td className="py-3 px-4 text-slate-600 max-w-[150px] truncate" title={att.faculty}>
                        {att.faculty}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          onClick={() => onOpenTicketModal(att, eventObj)}
                          className="font-mono text-[11px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded-md border border-indigo-200 transition cursor-pointer flex items-center"
                          title="Xem chi tiết mã QR vé"
                        >
                          <QrCode className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                          {att.ticketCode.slice(-12)}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-[11px] text-slate-500">
                        {new Date(att.registeredAt).toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {isCheckedIn ? (
                          <div>
                            <span className="inline-flex items-center text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              Đã điểm danh
                            </span>
                            <div className="text-[9px] text-slate-500 mt-0.5">
                              {att.checkedInAt && new Date(att.checkedInAt).toLocaleTimeString('vi-VN')}
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center text-[10px] font-medium text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                            <Clock className="w-3 h-3 mr-1 text-amber-600" />
                            Chưa có mặt
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          {/* Direct Manual Check-In Button */}
                          <button
                            onClick={() => onToggleCheckIn(att.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center ${
                              isCheckedIn
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                            title={isCheckedIn ? 'Hủy trạng thái điểm danh' : 'Xác nhận điểm danh'}
                          >
                            {isCheckedIn ? 'Hủy check-in' : 'Điểm danh ngay'}
                          </button>

                          {/* Delete/Cancel registration */}
                          <button
                            onClick={() => {
                              if (window.confirm(`Bạn có chắc muốn xóa sinh viên ${att.fullName} khỏi danh sách?`)) {
                                onDeleteAttendee(att.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Xóa khỏi danh sách"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
          <span>Hiển thị <strong>{filteredAttendees.length}</strong> / <strong>{attendees.length}</strong> tổng số lượt đăng ký</span>
          <span className="text-[11px] text-slate-500 font-mono">Trường Đại học Hải Phòng (HPUni)</span>
        </div>
      </div>

      {/* Broadcast Email & Announcement Modal */}
      {broadcastModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-blue-200 uppercase tracking-wider block">
                  TRUYỀN THÔNG SỰ KIỆN
                </span>
                <h3 className="font-bold text-base mt-0.5">
                  Gửi Thông Báo / Email đến Toàn bộ SV
                </h3>
              </div>
              <button
                onClick={() => setBroadcastModalOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendBroadcast} className="p-6 space-y-4">
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900">
                Gửi thông báo đến <strong>{eventAttendeesCount(attendees, activeEvent?.id)}</strong> sinh viên đã đăng ký sự kiện <strong>"{activeEvent?.title}"</strong> qua Hộp thư thông báo và Email mô phỏng.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiêu đề thông báo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="VD: [Nhắc nhở] Dặn dò trang phục và thời gian tham gia sự kiện"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nội dung chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Nhập nội dung dặn dò, địa điểm, link tài liệu hoặc yêu cầu sinh viên mang theo thẻ sinh viên..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {broadcastSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center">
                  <Check className="w-4 h-4 mr-2 text-emerald-600" />
                  Đã phát thông báo thành công đến tất cả sinh viên!
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setBroadcastModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition cursor-pointer flex items-center"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  Gửi ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

function eventAttendeesCount(attendees: Attendee[], eventId?: string) {
  if (!eventId) return 0;
  return attendees.filter(a => a.eventId === eventId).length;
}
