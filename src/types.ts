export type UserRole = 'student' | 'organizer' | 'admin';

export type EventCategory = 
  | 'volunteering' // Tình nguyện & Hoạt động xã hội
  | 'academic'     // Học thuật & Nghiên cứu khoa học
  | 'sports_arts'  // Văn hóa - Nghệ thuật & Thể thao
  | 'skills'       // Kỹ năng mềm & Hướng nghiệp
  | 'ceremony';    // Đại hội, Tọa đàm & Kỷ niệm

export type EventStatus = 
  | 'pending'       // Chờ duyệt
  | 'approved'      // Được phép tổ chức / Đã duyệt
  | 'banned'        // Bị cấm tổ chức
  | 'cancelled'     // Đã hủy
  | 'ended'         // Đã kết thúc
  | 'open'          // Đang mở đăng ký (Được phép tổ chức)
  | 'full'          // Đã đủ số lượng (hết chỗ)
  | 'closed'        // Đã đóng đăng ký
  | 'ongoing'       // Đang diễn ra
  | 'completed';    // Đã hoàn thành

export interface EventStatusHistoryItem {
  id: string;
  timestamp: string;
  action: string;
  fromStatus?: EventStatus | string;
  toStatus: EventStatus | string;
  operator: string;
  note?: string;
}

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  bannerUrl: string;
  description: string; // Nội dung mô tả chính sự kiện
  content: string; // Nội dung chi tiết & chương trình
  organizer: string; // Tên ban tổ chức (VD: Đoàn trường ĐHHP, LCĐ Khoa CNTT...)
  organizerContact: string; // Email / SĐT liên hệ
  location: string; // Địa điểm cụ thể (VD: Hội trường A1, Nhà Đa năng...)
  startDate: string; // ISO string hoặc date string
  endDate: string;
  registrationDeadline: string;
  quota: number; // Số lượng đăng ký tối đa
  registeredCount: number; // Số người đã đăng ký
  checkedInCount: number; // Số người đã check-in
  trainingPoints: number; // Điểm rèn luyện cộng
  status: EventStatus;
  banReason?: string; // Lý do cấm tổ chức (khi status === 'banned')
  bannedBy?: string; // Người / Cơ quan thực hiện cấm tổ chức
  bannedAt?: string; // Thời gian thực hiện cấm tổ chức
  approvedBy?: string; // Người phê duyệt tổ chức
  approvedAt?: string; // Thời gian phê duyệt
  statusHistory?: EventStatusHistoryItem[]; // Lịch sử thay đổi trạng thái / phê duyệt
  isFeatured?: boolean;
  tags?: string[];
  targetAudience?: string; // Đối tượng tham gia (Toàn trường, Đoàn viên...)
  speakers?: { name: string; title: string; avatar?: string }[];
  schedule?: { time: string; activity: string }[];
}

export interface Attendee {
  id: string;
  eventId: string;
  ticketCode: string; // VD: DHHP-EVT01-210401
  studentId: string; // Mã số sinh viên
  fullName: string;
  email: string;
  phone: string;
  faculty: string; // Khoa (CNTT, Ngoại ngữ, Kinh tế...)
  className: string; // Lớp (VD: CNTT-K23A)
  registeredAt: string;
  status: 'registered' | 'checked_in' | 'cancelled';
  checkedInAt?: string;
  checkedInBy?: string; // Người thực hiện check-in
  notes?: string;
  awardedPoints?: number;
}

export interface AppUser {
  id: string;
  role: UserRole;
  fullName: string;
  studentId?: string;
  email: string;
  password?: string;
  phone?: string;
  faculty?: string;
  className?: string;
  avatar?: string;
  organizerUnit?: string; // Đối với role organizer
  createdAt?: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'ticket' | 'reminder' | 'checkin' | 'announcement' | 'system';
  eventId?: string;
  ticketCode?: string;
  createdAt: string;
  isRead: boolean;
  emailSimulatedSent?: boolean;
}
