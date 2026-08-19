import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Calendar, 
  MapPin, 
  Users, 
  Award, 
  Image as ImageIcon, 
  ShieldCheck, 
  Clock, 
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ListOrdered
} from 'lucide-react';
import { EventItem, EventCategory, EventStatus, AppUser, EventStatusHistoryItem } from '../types';

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveEvent: (event: Partial<EventItem>) => void;
  currentUser: AppUser;
  initialEvent?: EventItem | null;
  organizerDefault?: string;
}

const PRESET_BANNERS = [
  { name: 'Công nghệ & AI', url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Tình nguyện & Hiến máu', url: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Văn nghệ & Hội diễn', url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Thể thao & Bóng đá', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Hội thảo & Kỹ năng', url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Đại hội & Tuyên dương', url: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1200&auto=format&fit=crop&q=80' },
];

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  onClose,
  onSaveEvent,
  currentUser,
  initialEvent,
  organizerDefault,
}) => {
  const isEditing = !!initialEvent;
  const isAdmin = currentUser.role === 'admin';

  const [title, setTitle] = useState(initialEvent?.title || '');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category || 'academic');
  const [bannerUrl, setBannerUrl] = useState(initialEvent?.bannerUrl || PRESET_BANNERS[0].url);
  const [organizer, setOrganizer] = useState(
    initialEvent?.organizer || organizerDefault || currentUser.organizerUnit || 'Ban Chấp hành Đoàn Trường ĐHHP'
  );
  const [organizerContact, setOrganizerContact] = useState(
    initialEvent?.organizerContact || `${currentUser.email} | ${currentUser.phone || '0225.3876.111'}`
  );
  const [location, setLocation] = useState(initialEvent?.location || 'Hội trường A1 - Cơ sở 1 Trường Đại học Hải Phòng');
  const [startDate, setStartDate] = useState(initialEvent?.startDate?.slice(0, 16) || '2026-09-01T08:00');
  const [endDate, setEndDate] = useState(initialEvent?.endDate?.slice(0, 16) || '2026-09-01T11:30');
  const [registrationDeadline, setRegistrationDeadline] = useState(initialEvent?.registrationDeadline?.slice(0, 16) || '2026-08-31T18:00');
  const [quota, setQuota] = useState(initialEvent?.quota || 200);
  const [trainingPoints, setTrainingPoints] = useState(initialEvent?.trainingPoints || 5);
  
  // For BTC default is 'pending' (Chờ duyệt), for Admin can be 'approved' / 'open'
  const [status, setStatus] = useState<EventStatus>(
    initialEvent?.status || (isAdmin ? 'approved' : 'pending')
  );

  const [description, setDescription] = useState(initialEvent?.description || '');
  const [content, setContent] = useState(initialEvent?.content || '');
  const [targetAudience, setTargetAudience] = useState(initialEvent?.targetAudience || 'Toàn thể sinh viên Trường Đại học Hải Phòng');
  const [isFeatured, setIsFeatured] = useState(initialEvent?.isFeatured || false);
  const [schedule, setSchedule] = useState<{ time: string; activity: string }[]>(
    initialEvent?.schedule || [
      { time: '07:30 - 08:00', activity: 'Đón tiếp sinh viên & Quét mã QR Check-in nhận tài liệu' },
      { time: '08:00 - 11:00', activity: 'Nội dung chính của chương trình' },
      { time: '11:00 - 11:30', activity: 'Tổng kết, giải đáp & Bế mạc' },
    ]
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddScheduleRow = () => {
    setSchedule([...schedule, { time: '11:30 - 12:00', activity: 'Hoạt động tiếp theo...' }]);
  };

  const handleRemoveScheduleRow = (idx: number) => {
    setSchedule(schedule.filter((_, i) => i !== idx));
  };

  const handleScheduleChange = (idx: number, field: 'time' | 'activity', value: string) => {
    const next = [...schedule];
    next[idx][field] = value;
    setSchedule(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // 1. Mandatory Title
    if (!title.trim()) {
      setErrorMessage('Vui lòng nhập tên sự kiện / hoạt động.');
      return;
    }

    // 2. MANDATORY REQUIREMENT 2: NỘI DUNG / MÔ TẢ SỰ KIỆN
    if (!description.trim()) {
      setErrorMessage('Vui lòng nhập nội dung/mô tả sự kiện (Trường bắt buộc).');
      return;
    }

    // Prepare status history
    let updatedHistory: EventStatusHistoryItem[] = initialEvent?.statusHistory ? [...initialEvent.statusHistory] : [];
    
    if (!isEditing) {
      updatedHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: isAdmin ? 'Admin tạo & phê duyệt sự kiện' : 'BTC tạo sự kiện mới',
          fromStatus: undefined,
          toStatus: status,
          operator: currentUser.fullName ? `${currentUser.fullName} (${currentUser.role})` : 'Ban Tổ Chức',
          note: isAdmin ? 'Đã được phê duyệt trực tiếp bởi Quản trị viên' : 'Gửi đề xuất kế hoạch tổ chức → Chờ duyệt',
        }
      ];
    } else if (initialEvent && initialEvent.status !== status) {
      updatedHistory.push({
        id: `hist-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: `Cập nhật trạng thái → ${status}`,
        fromStatus: initialEvent.status,
        toStatus: status,
        operator: currentUser.fullName ? `${currentUser.fullName} (${currentUser.role})` : 'Hệ thống',
        note: `Thay đổi trạng thái sự kiện sang ${status}`,
      });
    }

    onSaveEvent({
      id: initialEvent?.id,
      title: title.trim(),
      category,
      bannerUrl,
      organizer: organizer.trim(),
      organizerContact: organizerContact.trim(),
      location: location.trim(),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      registrationDeadline: new Date(registrationDeadline).toISOString(),
      quota: Number(quota),
      trainingPoints: Number(trainingPoints),
      status,
      description: description.trim(),
      content: content.trim() || description.trim(),
      targetAudience: targetAudience.trim(),
      isFeatured,
      schedule: schedule.filter(s => s.time.trim() || s.activity.trim()),
      statusHistory: updatedHistory,
      banReason: initialEvent?.banReason,
      bannedBy: initialEvent?.bannedBy,
      bannedAt: initialEvent?.bannedAt,
      approvedBy: status === 'approved' || status === 'open' ? (initialEvent?.approvedBy || currentUser.fullName) : initialEvent?.approvedBy,
      approvedAt: status === 'approved' || status === 'open' ? (initialEvent?.approvedAt || new Date().toISOString()) : initialEvent?.approvedAt,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-base sm:text-lg">
              {isEditing ? 'Chỉnh sửa Thông tin Sự kiện Đoàn - Hội' : 'Tạo Sự kiện Mới (Đoàn - Hội ĐHHP)'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center font-medium">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên sự kiện / Hoạt động <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Hội thảo Kỹ năng AI & Công nghệ Số cho Sinh viên ĐHHP"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Category & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phân loại hoạt động <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="academic">Học thuật & Nghiên cứu Khoa học</option>
                <option value="volunteering">Tình nguyện & Xã hội</option>
                <option value="sports_arts">Văn nghệ - Thể thao</option>
                <option value="skills">Kỹ năng mềm & Hướng nghiệp</option>
                <option value="ceremony">Đại hội, Tọa đàm & Kỷ niệm</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Trạng thái tổ chức <span className="text-rose-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
              >
                <option value="pending">Chờ duyệt (Đề xuất kế hoạch)</option>
                <option value="approved">Được phép tổ chức (Đã duyệt)</option>
                <option value="open">Đang mở đăng ký</option>
                <option value="banned">Bị cấm tổ chức</option>
                <option value="closed">Đã đóng đăng ký</option>
                <option value="completed">Đã kết thúc</option>
                <option value="cancelled">Đã hủy</option>
              </select>
              {!isAdmin && status === 'pending' && (
                <p className="text-[11px] text-amber-700 mt-1">
                  * Sự kiện do BTC tạo sẽ ở trạng thái <strong>Chờ duyệt</strong> cho tới khi Admin phê duyệt.
                </p>
              )}
            </div>
          </div>

          {/* 1. NỘI DUNG / MÔ TẢ SỰ KIỆN (MANDATORY REQUIREMENT 2) */}
          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-900">
                Nội dung / Mô tả sự kiện <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-blue-700 font-medium">Bắt buộc nhập</span>
            </div>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Nhập nội dung/mô tả sự kiện: Mục đích, lý do tổ chức, nội dung chính của hoạt động..."
              className="w-full px-3 py-2 text-xs border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Giải thích mục đích, nội dung chính của sự kiện để sinh viên nắm rõ thông tin trước khi đăng ký.
            </p>
          </div>

          {/* Detailed Content / Plan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kế hoạch chi tiết & Quyền lợi sinh viên
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Chi tiết chương trình, diễn giả, quyền lợi sinh viên (+Điểm rèn luyện, quà tặng)..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Schedule Builder (Lịch trình) */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center">
                <ListOrdered className="w-4 h-4 text-blue-600 mr-1.5" />
                Lịch trình chi tiết (Schedule)
              </label>
              <button
                type="button"
                onClick={handleAddScheduleRow}
                className="px-2.5 py-1 text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition cursor-pointer flex items-center"
              >
                <Plus className="w-3 h-3 mr-1" />
                Thêm khung giờ
              </button>
            </div>

            <div className="space-y-2">
              {schedule.map((item, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={item.time}
                    onChange={(e) => handleScheduleChange(idx, 'time', e.target.value)}
                    placeholder="08:00 - 09:30"
                    className="w-28 px-2 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                  />
                  <input
                    type="text"
                    value={item.activity}
                    onChange={(e) => handleScheduleChange(idx, 'activity', e.target.value)}
                    placeholder="Nội dung hoạt động..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  {schedule.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveScheduleRow(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Xóa dòng này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Banner Preset Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ảnh Poster / Banner minh họa
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {PRESET_BANNERS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setBannerUrl(preset.url)}
                  className={`px-2.5 py-1 text-[11px] rounded-lg border transition cursor-pointer ${
                    bannerUrl === preset.url
                      ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
            <input
              type="url"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-[11px]"
            />
          </div>

          {/* Organizer Unit and Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Đơn vị tổ chức (Ban Tổ Chức) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="VD: Liên chi đoàn Khoa CNTT - ĐHHP"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Thông tin liên hệ BTC
              </label>
              <input
                type="text"
                value={organizerContact}
                onChange={(e) => setOrganizerContact(e.target.value)}
                placeholder="Email | Số điện thoại"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Địa điểm tổ chức <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Hội trường A1 - Cơ sở 1 ĐHHP (171 Phan Đăng Lưu, Kiến An)"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Quota & Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số lượng tối đa (Quota vé) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  min="1"
                  required
                  value={quota}
                  onChange={(e) => setQuota(Number(e.target.value))}
                  placeholder="250"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Điểm rèn luyện cấp khi Check-in (+ĐRL) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Award className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  min="0"
                  max="20"
                  required
                  value={trainingPoints}
                  onChange={(e) => setTrainingPoints(Number(e.target.value))}
                  placeholder="5"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-amber-700"
                />
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Thời gian bắt đầu</label>
              <input
                type="datetime-local"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Thời gian kết thúc</label>
              <input
                type="datetime-local"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Hạn chót đăng ký</label>
              <input
                type="datetime-local"
                required
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Target Audience & Featured */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Đối tượng tham gia</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="VD: Sinh viên toàn trường / Đoàn viên"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center space-x-2 pt-4">
              <input
                type="checkbox"
                id="isFeatured"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <label htmlFor="isFeatured" className="text-xs font-medium text-slate-700 cursor-pointer">
                Đánh dấu là Sự kiện Nổi bật / Tiêu biểu
              </label>
            </div>
          </div>

          {/* Submit Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end space-x-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition cursor-pointer flex items-center"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {isEditing ? 'Lưu thay đổi' : 'Tạo sự kiện & Lưu thông tin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

