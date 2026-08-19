import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Mail, 
  Phone, 
  GraduationCap, 
  Calendar, 
  MapPin, 
  Award, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { EventItem, AppUser, Attendee } from '../types';
import { FACULTIES_LIST } from '../mockData';
import { formatDateVi, generateTicketCode } from '../utils/formatters';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem;
  currentUser: AppUser;
  onSuccessRegister: (attendee: Attendee, event: EventItem) => void;
  existingAttendee?: Attendee;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
  event,
  currentUser,
  onSuccessRegister,
  existingAttendee,
}) => {
  const [fullName, setFullName] = useState(currentUser.fullName || '');
  const [studentId, setStudentId] = useState(currentUser.studentId || '22010150');
  const [email, setEmail] = useState(currentUser.email || '');
  const [phone, setPhone] = useState(currentUser.phone || '0987654321');
  const [faculty, setFaculty] = useState(currentUser.faculty || FACULTIES_LIST[0]);
  const [className, setClassName] = useState(currentUser.className || 'ĐH CNTT K23A');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const isFull = event.registeredCount >= event.quota;
  const remainingSlots = Math.max(0, event.quota - event.registeredCount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!fullName.trim() || !studentId.trim() || !email.trim() || !phone.trim() || !className.trim()) {
      setError('Vui lòng điền đầy đủ các thông tin bắt buộc (*)');
      return;
    }

    if (event.status === 'banned') {
      setError(`Sự kiện này đang có Lệnh cấm tổ chức (${event.banReason || 'Theo quyết định của Ban Quản trị'}), không thể đăng ký!`);
      return;
    }

    if (event.status === 'pending') {
      setError('Sự kiện đang chờ Ban Quản trị phê duyệt kế hoạch tổ chức, chưa mở đăng ký!');
      return;
    }

    if (isFull) {
      setError('Rất tiếc, sự kiện này đã đủ số lượng (hết chỗ đăng ký)!');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const ticketCode = generateTicketCode(event.id, studentId);
      const newAttendee: Attendee = {
        id: `att-${Date.now()}`,
        eventId: event.id,
        ticketCode,
        studentId: studentId.trim().toUpperCase(),
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        faculty,
        className: className.trim().toUpperCase(),
        registeredAt: new Date().toISOString(),
        status: 'registered',
        notes: notes.trim(),
        awardedPoints: event.trainingPoints,
      };

      // Confetti celebration
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#2563eb', '#3b82f6', '#10b981', '#f59e0b'],
        });
      } catch (err) {
        console.log(err);
      }

      setIsSubmitting(false);
      onSuccessRegister(newAttendee, event);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-blue-200 uppercase tracking-wider block">
              ĐĂNG KÝ THAM GIA HOẠT ĐỘNG
            </span>
            <h3 className="font-bold text-base sm:text-lg leading-tight mt-1 line-clamp-1">
              {event.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quota & Event Quick Specs */}
        <div className="bg-blue-50/70 p-4 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-700">
            <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="font-medium">{formatDateVi(event.startDate)}</span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-500">Chỗ còn lại:</span>
            <span className={`font-bold px-2 py-0.5 rounded-full ${
              remainingSlots <= 10 
                ? 'bg-rose-100 text-rose-700 font-extrabold animate-pulse' 
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {remainingSlots} / {event.quota} vé
            </span>
          </div>

          <div className="flex items-center space-x-1.5 text-amber-800 font-semibold bg-amber-100/70 px-2.5 py-1 rounded-md">
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>+{event.trainingPoints} Điểm rèn luyện</span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {existingAttendee && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start">
              <ShieldAlert className="w-4 h-4 mr-2 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <strong>Lưu ý:</strong> Bạn đã có vé đăng ký cho sự kiện này với mã <strong>{existingAttendee.ticketCode}</strong>. Đăng ký lại sẽ tạo thêm một vé mới hoặc cập nhật thông tin.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên sinh viên <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Văn An"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Student ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã số sinh viên (MSV) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="VD: 22010150"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono"
                />
              </div>
            </div>

            {/* Faculty Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Khoa / Viện đào tạo <span className="text-rose-500">*</span>
              </label>
              <select
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {FACULTIES_LIST.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
            </div>

            {/* Class */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chi đoàn / Lớp sinh hoạt <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="VD: ĐH CNTT K23A"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email nhận vé điện tử <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="VD: sv.dhhp@gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số điện thoại liên hệ <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="VD: 0987654321"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ghi chú thêm cho Ban Tổ Chức (nếu có)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Em đăng ký tham gia đội hỗ trợ / Câu hỏi muốn gửi trước cho diễn giả..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Policy Agreement */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600">
            <span className="font-semibold text-slate-800">Cam kết tham gia:</span> Sinh viên có mặt đúng giờ, xuất trình mã QR vé tại bàn tiếp đón và tuân thủ nội quy trang phục của Đoàn trường.
          </div>

          {/* Submit Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isFull}
              className={`px-5 py-2.5 text-xs font-semibold rounded-lg shadow-sm transition flex items-center cursor-pointer ${
                isFull
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isSubmitting ? (
                <span>Đang xử lý & Sinh mã QR...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Xác nhận Đăng ký & Lấy vé QR
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
