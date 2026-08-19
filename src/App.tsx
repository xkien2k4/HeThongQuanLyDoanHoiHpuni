/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Calendar, 
  Sparkles, 
  Award, 
  Users, 
  QrCode, 
  PlusCircle, 
  CheckCircle2, 
  BarChart3, 
  Flame,
  Layers,
  ChevronRight,
  ShieldCheck,
  LogIn,
  UserPlus,
  Ban,
  AlertTriangle
} from 'lucide-react';
import { EventItem, Attendee, AppUser, UserRole, NotificationItem, EventCategory, EventStatus, EventStatusHistoryItem } from './types';
import { StorageService } from './services/storage';
import { INITIAL_USERS, FACULTIES_LIST, APP_CONFIG } from './mockData';
import { Navbar } from './components/Navbar';
import { EventCard } from './components/EventCard';
import { EventDetailModal } from './components/EventDetailModal';
import { RegistrationModal } from './components/RegistrationModal';
import { TicketModal } from './components/TicketModal';
import { CheckInScanner } from './components/CheckInScanner';
import { AttendeeManagement } from './components/AttendeeManagement';
import { DashboardAnalytics } from './components/DashboardAnalytics';
import { EventFormModal } from './components/EventFormModal';
import { MyTicketsView } from './components/MyTicketsView';
import { NotificationCenter } from './components/NotificationCenter';
import { AuthPage } from './components/AuthPage';
import { BanEventModal } from './components/BanEventModal';
import { ApprovalManagement } from './components/ApprovalManagement';
import { UserManagement } from './components/UserManagement';

export default function App() {
  // 1. Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => StorageService.getCurrentUser());
  const [authView, setAuthView] = useState<'login' | 'register' | null>(null);

  // 2. Persistent State
  const [events, setEvents] = useState<EventItem[]>(() => StorageService.getEvents());
  const [attendees, setAttendees] = useState<Attendee[]>(() => StorageService.getAttendees());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => StorageService.getNotifications());

  // 3. UI Navigation & Filtering State
  const [activeTab, setActiveTab] = useState<string>('events'); // 'events' | 'my_tickets' | 'checkin' | 'attendees' | 'dashboard'
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedEventIdForManagement, setSelectedEventIdForManagement] = useState<string>(() => events[0]?.id || '');

  // 4. Modal States
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<EventItem | null>(null);
  const [selectedEventForRegister, setSelectedEventForRegister] = useState<EventItem | null>(null);
  const [ticketModalData, setTicketModalData] = useState<{ attendee: Attendee; event: EventItem } | null>(null);
  const [isEventFormOpen, setIsEventFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [banModalTargetEvent, setBanModalTargetEvent] = useState<EventItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync to Storage on changes
  useEffect(() => {
    StorageService.saveEvents(events);
  }, [events]);

  useEffect(() => {
    StorageService.saveAttendees(attendees);
  }, [attendees]);

  useEffect(() => {
    StorageService.saveNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    StorageService.setCurrentUser(currentUser);
  }, [currentUser]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Switch User / Role
  const handleSwitchRole = (role: UserRole) => {
    const newUser = StorageService.switchUserByRole(role);
    setCurrentUser(newUser);
    setAuthView(null);
    if (role === 'student') {
      setActiveTab('events');
    } else {
      setActiveTab('events');
    }
    showToast(`Đã chuyển sang vai trò: ${role === 'student' ? 'Sinh viên' : role === 'organizer' ? 'Ban Tổ Chức (BTC)' : 'Quản trị viên Đoàn trường'}`);
  };

  // Auth Handlers
  const handleAuthSuccess = (user: AppUser) => {
    setCurrentUser(user);
    setAuthView(null);
    showToast(`Xin chào ${user.fullName}! Đăng nhập thành công.`);
  };

  const handleLogout = () => {
    StorageService.logoutUser();
    setCurrentUser(null);
    setAuthView('login');
    showToast('Đã đăng xuất tài khoản an toàn.');
  };

  // Student Earned Points
  const studentEarnedPoints = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return 0;
    return attendees
      .filter(a => (a.studentId === currentUser.studentId || a.email === currentUser.email) && a.status === 'checked_in')
      .reduce((sum, a) => sum + (a.awardedPoints || 5), 0);
  }, [attendees, currentUser]);

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;
  const pendingApprovalCount = useMemo(() => {
    return events.filter(e => e.status === 'pending').length;
  }, [events]);

  // Filtered Events for catalog
  const filteredEvents = useMemo(() => {
    return events.filter(evt => {
      // Category
      if (selectedCategory !== 'all' && evt.category !== selectedCategory) return false;

      // Status Filter
      if (selectedStatusFilter !== 'all') {
        if (selectedStatusFilter === 'open' && (evt.status !== 'open' || evt.registeredCount >= evt.quota)) return false;
        if (selectedStatusFilter === 'approved' && evt.status !== 'approved' && evt.status !== 'open') return false;
        if (selectedStatusFilter === 'pending' && evt.status !== 'pending') return false;
        if (selectedStatusFilter === 'banned' && evt.status !== 'banned') return false;
        if (selectedStatusFilter === 'full' && (evt.registeredCount < evt.quota && evt.status !== 'full')) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = 
          evt.title.toLowerCase().includes(q) ||
          evt.organizer.toLowerCase().includes(q) ||
          evt.location.toLowerCase().includes(q) ||
          (evt.banReason && evt.banReason.toLowerCase().includes(q)) ||
          (evt.tags && evt.tags.some(t => t.toLowerCase().includes(q)));
        if (!matches) return false;
      }

      return true;
    });
  }, [events, selectedCategory, selectedStatusFilter, searchQuery]);

  // Prompt registration or check auth
  const handlePromptRegisterEvent = (event: EventItem) => {
    if (event.status === 'banned') {
      showToast(`Sự kiện này đang có Lệnh cấm tổ chức (${event.banReason || 'Ban Quản trị'}), không thể đăng ký!`);
      return;
    }

    if (event.status === 'pending') {
      showToast('Sự kiện đang chờ Ban Quản trị phê duyệt kế hoạch, chưa thể đăng ký!');
      return;
    }

    if (!currentUser) {
      showToast('Vui lòng đăng nhập tài khoản sinh viên ĐHHP để đăng ký sự kiện!');
      setAuthView('login');
      return;
    }
    setSelectedEventForRegister(event);
  };

  // Handle Register Success
  const handleSuccessRegister = (newAttendee: Attendee, event: EventItem) => {
    // 1. Add Attendee
    setAttendees(prev => [newAttendee, ...prev]);

    // 2. Increment Event registered count
    setEvents(prev => prev.map(e => {
      if (e.id === event.id) {
        const nextCount = e.registeredCount + 1;
        return {
          ...e,
          registeredCount: nextCount,
          status: nextCount >= e.quota ? 'full' : e.status,
        };
      }
      return e;
    }));

    // 3. Create simulated Email Notification
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: currentUser?.id,
      title: `Đăng ký thành công: ${event.title}`,
      message: `Mã vé điện tử của bạn là ${newAttendee.ticketCode}. Vui lòng xuất trình mã QR tại bàn tiếp đón của ${event.organizer} để điểm danh và nhận +${event.trainingPoints} ĐRL.`,
      type: 'ticket',
      eventId: event.id,
      ticketCode: newAttendee.ticketCode,
      createdAt: new Date().toISOString(),
      isRead: false,
      emailSimulatedSent: true,
    };

    setNotifications(prev => [newNotif, ...prev]);

    // Close registration modal & open ticket modal
    setSelectedEventForRegister(null);
    setTicketModalData({ attendee: newAttendee, event });
    showToast(`Đăng ký thành công! Đã phát sinh vé QR và gửi bản sao qua email.`);
  };

  // Admin Action: Approve Event
  const handleApproveEvent = (event: EventItem, customNote?: string) => {
    const operatorName = currentUser?.fullName 
      ? `${currentUser.fullName} (${currentUser.role === 'admin' ? 'Quản trị viên Đoàn Trường' : currentUser.role})`
      : 'Ban Thường vụ Đoàn Trường ĐHHP';

    const historyItem: EventStatusHistoryItem = {
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'Phê duyệt cho phép tổ chức sự kiện',
      fromStatus: event.status,
      toStatus: 'approved',
      operator: operatorName,
      note: customNote || 'Kế hoạch tổ chức đã được thẩm định và thông qua bởi Ban Quản trị Đoàn Trường.',
    };

    const updatedEvent: EventItem = {
      ...event,
      status: 'approved',
      approvedBy: operatorName,
      approvedAt: new Date().toISOString(),
      banReason: undefined,
      bannedBy: undefined,
      bannedAt: undefined,
      statusHistory: [...(event.statusHistory || []), historyItem],
    };

    setEvents(prev => prev.map(e => e.id === event.id ? updatedEvent : e));
    if (selectedEventForDetail?.id === event.id) {
      setSelectedEventForDetail(updatedEvent);
    }

    // Add Notification
    const notif: NotificationItem = {
      id: `notif-appr-${Date.now()}`,
      title: `Sự kiện đã được duyệt: ${event.title}`,
      message: `Quản trị viên đã phê duyệt kế hoạch tổ chức cho sự kiện "${event.title}". Sự kiện hiện đã có thể mở đăng ký cho sinh viên.`,
      type: 'announcement',
      eventId: event.id,
      createdAt: new Date().toISOString(),
      isRead: false,
      emailSimulatedSent: true,
    };
    setNotifications(prev => [notif, ...prev]);

    showToast(`Đã phê duyệt cho phép tổ chức sự kiện "${event.title}" thành công!`);
  };

  // Admin Action: Confirm Ban Event
  const handleConfirmBanEvent = (eventId: string, reason: string, bannedBy: string, bannedAt: string) => {
    const targetEvent = events.find(e => e.id === eventId);
    if (!targetEvent) return;

    const historyItem: EventStatusHistoryItem = {
      id: `hist-${Date.now()}`,
      timestamp: bannedAt,
      action: 'Ban hành Lệnh cấm tổ chức hoạt động',
      fromStatus: targetEvent.status,
      toStatus: 'banned',
      operator: bannedBy,
      note: reason,
    };

    const updatedEvent: EventItem = {
      ...targetEvent,
      status: 'banned',
      banReason: reason,
      bannedBy,
      bannedAt,
      statusHistory: [...(targetEvent.statusHistory || []), historyItem],
    };

    setEvents(prev => prev.map(e => e.id === eventId ? updatedEvent : e));
    if (selectedEventForDetail?.id === eventId) {
      setSelectedEventForDetail(updatedEvent);
    }

    // Add high-priority announcement notification
    const notif: NotificationItem = {
      id: `notif-ban-${Date.now()}`,
      title: `[LỆNH CẤM TỔ CHỨC] ${targetEvent.title}`,
      message: `Đơn vị "${bannedBy}" đã ban hành Lệnh cấm tổ chức đối với sự kiện "${targetEvent.title}". Lý do: ${reason}. Sinh viên hiện không thể đăng ký mới. Dữ liệu đã đăng ký trước đó được bảo lưu.`,
      type: 'announcement',
      eventId,
      createdAt: new Date().toISOString(),
      isRead: false,
      emailSimulatedSent: true,
    };
    setNotifications(prev => [notif, ...prev]);

    showToast(`Đã ban hành Lệnh cấm tổ chức cho sự kiện "${targetEvent.title}".`);
  };

  // Admin Action: Cancel Event
  const handleCancelEvent = (event: EventItem) => {
    const reason = window.prompt('Nhập lý do hủy sự kiện:', 'Ban Tổ Chức xin hoãn/hủy do điều kiện thời tiết hoặc kế hoạch đột xuất');
    if (reason === null) return;

    const operatorName = currentUser?.fullName 
      ? `${currentUser.fullName} (${currentUser.role})`
      : 'Ban Tổ Chức';

    const historyItem: EventStatusHistoryItem = {
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'Hủy bỏ sự kiện',
      fromStatus: event.status,
      toStatus: 'cancelled',
      operator: operatorName,
      note: reason,
    };

    const updatedEvent: EventItem = {
      ...event,
      status: 'cancelled',
      statusHistory: [...(event.statusHistory || []), historyItem],
    };

    setEvents(prev => prev.map(e => e.id === event.id ? updatedEvent : e));
    if (selectedEventForDetail?.id === event.id) {
      setSelectedEventForDetail(updatedEvent);
    }
    showToast(`Đã chuyển trạng thái sự kiện sang Đã hủy.`);
  };

  // Perform Check-in from Scanner
  const handlePerformCheckIn = (attendeeId: string, eventId: string, operatorName: string) => {
    const target = attendees.find(a => a.id === attendeeId);
    if (!target) return { success: false, message: 'Không tìm thấy thông tin sinh viên!' };

    if (target.status === 'checked_in') {
      return { success: false, message: 'Sinh viên đã check-in trước đó!', attendee: target, alreadyCheckedIn: true };
    }

    const eventObj = events.find(e => e.id === eventId);
    const awarded = eventObj ? eventObj.trainingPoints : 5;

    // Update attendee
    const updatedAttendee: Attendee = {
      ...target,
      status: 'checked_in',
      checkedInAt: new Date().toISOString(),
      checkedInBy: operatorName,
      awardedPoints: awarded,
    };

    setAttendees(prev => prev.map(a => a.id === attendeeId ? updatedAttendee : a));

    // Update event checkedInCount
    setEvents(prev => prev.map(e => {
      if (e.id === eventId) {
        return { ...e, checkedInCount: e.checkedInCount + 1 };
      }
      return e;
    }));

    // Create Notification
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: target.studentId,
      title: `Điểm danh thành công: ${eventObj?.title || 'Sự kiện Đoàn'}`,
      message: `Bạn đã điểm danh thành công lúc ${new Date().toLocaleTimeString('vi-VN')}. Hệ thống đã ghi nhận +${awarded} Điểm rèn luyện vào hồ sơ sinh viên.`,
      type: 'checkin',
      eventId,
      ticketCode: target.ticketCode,
      createdAt: new Date().toISOString(),
      isRead: false,
      emailSimulatedSent: true,
    };

    setNotifications(prev => [notif, ...prev]);

    return { success: true, message: 'Điểm danh thành công!', attendee: updatedAttendee };
  };

  // Toggle manual check-in from table
  const handleToggleCheckInFromTable = (attendeeId: string) => {
    const target = attendees.find(a => a.id === attendeeId);
    if (!target) return;

    if (target.status === 'checked_in') {
      // Revert to registered
      setAttendees(prev => prev.map(a => a.id === attendeeId ? { ...a, status: 'registered', checkedInAt: undefined } : a));
      setEvents(prev => prev.map(e => e.id === target.eventId ? { ...e, checkedInCount: Math.max(0, e.checkedInCount - 1) } : e));
      showToast(`Đã hủy trạng thái điểm danh của ${target.fullName}`);
    } else {
      // Check-in
      handlePerformCheckIn(attendeeId, target.eventId, `${currentUser?.fullName || 'Cán bộ'} (Thủ công)`);
      showToast(`Đã điểm danh thành công cho ${target.fullName}`);
    }
  };

  // Delete attendee
  const handleDeleteAttendee = (attendeeId: string) => {
    const target = attendees.find(a => a.id === attendeeId);
    if (!target) return;

    setAttendees(prev => prev.filter(a => a.id !== attendeeId));
    setEvents(prev => prev.map(e => {
      if (e.id === target.eventId) {
        return {
          ...e,
          registeredCount: Math.max(0, e.registeredCount - 1),
          checkedInCount: target.status === 'checked_in' ? Math.max(0, e.checkedInCount - 1) : e.checkedInCount,
        };
      }
      return e;
    }));
    showToast(`Đã xóa sinh viên khỏi danh sách đăng ký`);
  };

  // Save Event (Create or Edit)
  const handleSaveEvent = (eventData: Partial<EventItem>) => {
    if (eventData.id) {
      // Edit
      setEvents(prev => prev.map(e => e.id === eventData.id ? { ...e, ...eventData } as EventItem : e));
      showToast('Đã cập nhật thông tin sự kiện thành công!');
    } else {
      // Create
      const newEvt: EventItem = {
        id: `dhhp-evt-${Date.now().toString().slice(-4)}`,
        title: eventData.title || 'Sự kiện mới',
        category: eventData.category || 'academic',
        bannerUrl: eventData.bannerUrl || 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200&auto=format&fit=crop&q=80',
        description: eventData.description || '',
        content: eventData.content || '',
        organizer: eventData.organizer || currentUser?.organizerUnit || 'Đoàn Trường ĐHHP',
        organizerContact: eventData.organizerContact || 'doantruong@dhhp.edu.vn',
        location: eventData.location || 'Hội trường A1 ĐHHP',
        startDate: eventData.startDate || new Date().toISOString(),
        endDate: eventData.endDate || new Date().toISOString(),
        registrationDeadline: eventData.registrationDeadline || new Date().toISOString(),
        quota: eventData.quota || 200,
        registeredCount: 0,
        checkedInCount: 0,
        trainingPoints: eventData.trainingPoints || 5,
        status: eventData.status || (currentUser?.role === 'admin' ? 'approved' : 'pending'),
        isFeatured: eventData.isFeatured || false,
        targetAudience: eventData.targetAudience || 'Sinh viên toàn trường',
        schedule: eventData.schedule || [],
        statusHistory: eventData.statusHistory || [],
        banReason: eventData.banReason,
        bannedBy: eventData.bannedBy,
        bannedAt: eventData.bannedAt,
        approvedBy: eventData.approvedBy,
        approvedAt: eventData.approvedAt,
      };
      setEvents(prev => [newEvt, ...prev]);
      showToast('Đã tạo sự kiện mới và lưu thông tin thành công!');
    }
  };

  // Broadcast announcement
  const handleBroadcastAnnouncement = (eventId: string, title: string, message: string) => {
    const newNotif: NotificationItem = {
      id: `notif-broadcast-${Date.now()}`,
      title,
      message,
      type: 'announcement',
      eventId,
      createdAt: new Date().toISOString(),
      isRead: false,
      emailSimulatedSent: true,
    };
    setNotifications(prev => [newNotif, ...prev]);
    showToast('Đã gửi thông báo & Email mô phỏng tới tất cả sinh viên!');
  };

  // Open ticket by code from notifications
  const handleOpenTicketByCode = (ticketCode: string) => {
    const attendee = attendees.find(a => a.ticketCode === ticketCode);
    if (!attendee) {
      showToast('Không tìm thấy thông tin vé!');
      return;
    }
    const event = events.find(e => e.id === attendee.eventId) || events[0];
    setIsNotificationOpen(false);
    setTicketModalData({ attendee, event });
  };

  // If Auth view is triggered (login or register mode active)
  if (authView) {
    return (
      <div className="min-h-screen bg-sky-50/50">
        <AuthPage
          initialMode={authView}
          onAuthSuccess={handleAuthSuccess}
          onExploreAsGuest={() => setAuthView(null)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sky-50/30 font-sans text-slate-800 flex flex-col selection:bg-sky-600 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 border border-slate-700 animate-in slide-in-from-bottom-3 duration-200">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Navigation Header */}
      <Navbar
        currentUser={currentUser}
        onSwitchRole={handleSwitchRole}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadCount={unreadNotificationsCount}
        pendingApprovalCount={pendingApprovalCount}
        onOpenNotifications={() => setIsNotificationOpen(true)}
        onCreateEvent={() => {
          setEditingEvent(null);
          setIsEventFormOpen(true);
        }}
        studentEarnedPoints={studentEarnedPoints}
        onOpenAuth={(mode) => setAuthView(mode || 'login')}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {/* VIEW 1: EVENTS CATALOG */}
        {activeTab === 'events' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Hero Banner Section - Soft Ocean Blue */}
            <div className="bg-linear-to-r from-sky-500 via-sky-600 to-blue-600 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-md border border-sky-400/30">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
              <div className="absolute bottom-0 left-1/3 -mb-20 w-96 h-96 rounded-full bg-sky-300/20 blur-3xl pointer-events-none"></div>

              <div className="relative z-10 max-w-3xl space-y-4">
                <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur px-3.5 py-1.5 rounded-full border border-white/30 text-xs font-semibold text-white">
                  <Flame className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                  <span>CỔNG THÔNG TIN HOẠT ĐỘNG ĐOÀN - HỘI TRƯỜNG ĐẠI HỌC HẢI PHÒNG</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white drop-shadow-xs">
                  Khám phá & Đăng ký Sự kiện <br />
                  <span className="text-amber-200">
                    Tích lũy Điểm Rèn Luyện 2026
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-sky-100 leading-relaxed max-w-2xl">
                  Hệ thống quản lý sự kiện, phát sinh vé QR tham dự điện tử và điểm danh tự động dành riêng cho Đoàn viên, Hội viên và Sinh viên Trường Đại học Hải Phòng (HPUni).
                </p>

                {/* Quick Search in Hero */}
                <div className="pt-2">
                  <div className="bg-white p-1.5 rounded-2xl shadow-lg flex items-center border border-sky-100 max-w-xl">
                    <Search className="w-5 h-5 text-sky-500 ml-3 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm kiếm sự kiện, diễn giả, địa điểm, từ khóa..."
                      className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none py-2"
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="p-1.5 text-slate-400 hover:text-slate-600 mr-2 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Filter and Category Pills */}
            <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                {/* Category Pills */}
                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'all'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Tất cả thể loại ({events.length})
                  </button>

                  <button
                    onClick={() => setSelectedCategory('academic')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'academic'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Học thuật & AI
                  </button>

                  <button
                    onClick={() => setSelectedCategory('volunteering')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'volunteering'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Tình nguyện & Hiến máu
                  </button>

                  <button
                    onClick={() => setSelectedCategory('sports_arts')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'sports_arts'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Văn nghệ - Thể thao
                  </button>

                  <button
                    onClick={() => setSelectedCategory('skills')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'skills'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Kỹ năng & Hướng nghiệp
                  </button>

                  <button
                    onClick={() => setSelectedCategory('ceremony')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === 'ceremony'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-sky-50/60 text-slate-600 hover:bg-sky-100/70 hover:text-sky-800'
                    }`}
                  >
                    Đại hội & Tọa đàm
                  </button>
                </div>

                {/* Status Filter */}
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-500 font-medium">Trạng thái:</span>
                  <select
                    value={selectedStatusFilter}
                    onChange={(e) => setSelectedStatusFilter(e.target.value)}
                    className="px-2.5 py-1 border border-sky-200 rounded-lg text-xs bg-sky-50/50 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium text-slate-700"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="open">Đang mở đăng ký</option>
                    <option value="approved">Được phép tổ chức</option>
                    <option value="pending">Chờ phê duyệt</option>
                    <option value="banned">Bị cấm tổ chức</option>
                    <option value="full">Đã hết chỗ</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Events Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center">
                  <Layers className="w-4 h-4 text-sky-600 mr-2" />
                  Danh sách Hoạt động ({filteredEvents.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Hiển thị sự kiện Trường Đại học Hải Phòng
                </span>
              </div>

              {filteredEvents.length === 0 ? (
                <div className="bg-white rounded-2xl border border-sky-100 p-12 text-center text-slate-400 space-y-2">
                  <Calendar className="w-12 h-12 mx-auto text-sky-300 mb-2" />
                  <h3 className="font-bold text-slate-700 text-sm">Không tìm thấy sự kiện nào</h3>
                  <p className="text-xs text-slate-500">Thử thay đổi từ khóa tìm kiếm hoặc bỏ chọn các bộ lọc phân loại.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map((evt) => {
                    const isRegistered = currentUser ? attendees.some(
                      a => a.eventId === evt.id && (a.studentId === currentUser.studentId || a.email === currentUser.email)
                    ) : false;

                    return (
                      <EventCard
                        key={evt.id}
                        event={evt}
                        userRole={currentUser?.role || 'student'}
                        isRegistered={isRegistered}
                        onViewDetail={(e) => setSelectedEventForDetail(e)}
                        onRegister={(e) => handlePromptRegisterEvent(e)}
                        onCheckIn={(e) => {
                          setSelectedEventIdForManagement(e.id);
                          setActiveTab('checkin');
                        }}
                        onViewAttendees={(e) => {
                          setSelectedEventIdForManagement(e.id);
                          setActiveTab('attendees');
                        }}
                        onApproveEvent={handleApproveEvent}
                        onRequestBanEvent={(e) => setBanModalTargetEvent(e)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW: APPROVAL MANAGEMENT (ADMIN & ORGANIZER REVIEW) */}
        {activeTab === 'approval' && currentUser && (
          <ApprovalManagement
            events={events}
            currentUser={currentUser}
            onApproveEvent={handleApproveEvent}
            onRequestBanEvent={(e) => setBanModalTargetEvent(e)}
            onViewEventDetail={(e) => setSelectedEventForDetail(e)}
            onEditEvent={(e) => {
              setEditingEvent(e);
              setIsEventFormOpen(true);
            }}
          />
        )}

        {/* VIEW: USER MANAGEMENT (ADMIN ONLY - ADD/EDIT/DELETE ACCOUNTS FOR BTC / LCD KHOA / STUDENTS) */}
        {activeTab === 'users' && currentUser && (
          <UserManagement
            currentUser={currentUser}
            onToast={showToast}
          />
        )}

        {/* VIEW 2: STUDENT MY TICKETS */}
        {activeTab === 'my_tickets' && currentUser && (
          <MyTicketsView
            currentUser={currentUser}
            events={events}
            attendees={attendees}
            onOpenTicketModal={(att, evt) => setTicketModalData({ attendee: att, event: evt })}
            onExploreEvents={() => setActiveTab('events')}
          />
        )}

        {/* VIEW 3: BTC CHECK-IN SCANNER PORTAL */}
        {activeTab === 'checkin' && (
          <CheckInScanner
            events={events}
            attendees={attendees}
            currentUser={currentUser || INITIAL_USERS[1]}
            selectedEventId={selectedEventIdForManagement}
            onSelectEvent={setSelectedEventIdForManagement}
            onPerformCheckIn={handlePerformCheckIn}
          />
        )}

        {/* VIEW 4: ATTENDEE MANAGEMENT TABLE */}
        {activeTab === 'attendees' && (
          <AttendeeManagement
            events={events}
            attendees={attendees}
            currentUser={currentUser || INITIAL_USERS[1]}
            selectedEventId={selectedEventIdForManagement}
            onSelectEvent={setSelectedEventIdForManagement}
            onToggleCheckIn={handleToggleCheckInFromTable}
            onDeleteAttendee={handleDeleteAttendee}
            onOpenTicketModal={(att, evt) => setTicketModalData({ attendee: att, event: evt })}
            onBroadcastAnnouncement={handleBroadcastAnnouncement}
          />
        )}

        {/* VIEW 5: DASHBOARD ANALYTICS */}
        {activeTab === 'dashboard' && (
          <DashboardAnalytics
            events={events}
            attendees={attendees}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-sky-100 mt-12 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            {APP_CONFIG.logoUrl && (
              <img 
                src={APP_CONFIG.logoUrl} 
                alt="Logo ĐHHP" 
                className="w-9 h-9 rounded-lg object-contain bg-white border border-sky-100 p-0.5" 
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <span className="font-bold text-slate-800">
                TRƯỜNG ĐẠI HỌC HẢI PHÒNG • ĐOÀN THANH NIÊN - HỘI SINH VIÊN
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Cơ sở 1: 171 Phan Đăng Lưu, Kiến An, Hải Phòng | Website: dhhp.edu.vn
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-[11px] text-slate-500">
            <span>Hệ thống Quản lý & Điểm danh Sự kiện v1.0</span>
            <span>•</span>
            <span className="text-sky-600 font-medium">Đoàn Trường ĐHHP</span>
          </div>
        </div>
      </footer>

      {/* MODAL 1: EVENT DETAIL MODAL */}
      {selectedEventForDetail && (
        <EventDetailModal
          isOpen={!!selectedEventForDetail}
          onClose={() => setSelectedEventForDetail(null)}
          event={selectedEventForDetail}
          currentUser={currentUser || INITIAL_USERS[0]}
          userRole={currentUser?.role || 'student'}
          isRegistered={currentUser ? attendees.some(
            a => a.eventId === selectedEventForDetail.id && (a.studentId === currentUser.studentId || a.email === currentUser.email)
          ) : false}
          attendeeRecord={currentUser ? attendees.find(
            a => a.eventId === selectedEventForDetail.id && (a.studentId === currentUser.studentId || a.email === currentUser.email)
          ) : undefined}
          onRegister={(e) => handlePromptRegisterEvent(e)}
          onOpenTicket={(att, evt) => setTicketModalData({ attendee: att, event: evt })}
          onCheckInPortal={(e) => {
            setSelectedEventIdForManagement(e.id);
            setActiveTab('checkin');
          }}
          onViewAttendees={(e) => {
            setSelectedEventIdForManagement(e.id);
            setActiveTab('attendees');
          }}
          onApproveEvent={handleApproveEvent}
          onRequestBanEvent={(e) => setBanModalTargetEvent(e)}
          onCancelEvent={handleCancelEvent}
          onEditEvent={(e) => {
            setEditingEvent(e);
            setIsEventFormOpen(true);
          }}
        />
      )}

      {/* MODAL 2: BAN EVENT MODAL (ADMIN ONLY) */}
      {banModalTargetEvent && currentUser && (
        <BanEventModal
          isOpen={!!banModalTargetEvent}
          onClose={() => setBanModalTargetEvent(null)}
          event={banModalTargetEvent}
          currentUser={currentUser}
          onConfirmBan={handleConfirmBanEvent}
        />
      )}

      {/* MODAL 3: REGISTRATION MODAL */}
      {selectedEventForRegister && currentUser && (
        <RegistrationModal
          isOpen={!!selectedEventForRegister}
          onClose={() => setSelectedEventForRegister(null)}
          event={selectedEventForRegister}
          currentUser={currentUser}
          existingAttendee={attendees.find(
            a => a.eventId === selectedEventForRegister.id && (a.studentId === currentUser.studentId || a.email === currentUser.email)
          )}
          onSuccessRegister={handleSuccessRegister}
        />
      )}

      {/* MODAL 4: QR TICKET PASS MODAL */}
      {ticketModalData && (
        <TicketModal
          isOpen={!!ticketModalData}
          onClose={() => setTicketModalData(null)}
          event={ticketModalData.event}
          attendee={ticketModalData.attendee}
          onSimulateEmailResend={(att, evt) => {
            showToast(`Đã gửi bản sao vé QR tới email ${att.email}`);
          }}
        />
      )}

      {/* MODAL 5: EVENT FORM (CREATE / EDIT) */}
      {isEventFormOpen && (
        <EventFormModal
          isOpen={isEventFormOpen}
          onClose={() => {
            setIsEventFormOpen(false);
            setEditingEvent(null);
          }}
          onSaveEvent={handleSaveEvent}
          currentUser={currentUser || INITIAL_USERS[2]}
          initialEvent={editingEvent}
          organizerDefault={currentUser?.organizerUnit || 'Ban Chấp hành Đoàn Trường ĐHHP'}
        />
      )}

      {/* MODAL 6: NOTIFICATION & SIMULATED EMAIL DRAWER */}
      <NotificationCenter
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        notifications={notifications}
        events={events}
        attendees={attendees}
        onMarkAllAsRead={() => {
          setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
          showToast('Đã đánh dấu tất cả thông báo là đã đọc');
        }}
        onOpenTicketByCode={handleOpenTicketByCode}
        onClearAll={() => {
          setNotifications([]);
          showToast('Đã xóa tất cả thông báo');
        }}
      />
    </div>
  );
}

