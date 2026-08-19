import React, { useState } from 'react';
import { 
  Calendar, 
  QrCode, 
  Users, 
  BarChart3, 
  Ticket, 
  Bell, 
  PlusCircle, 
  Sparkles,
  Award,
  ChevronDown,
  LogOut,
  LogIn,
  UserPlus,
  Compass,
  ShieldCheck,
  CheckCircle2,
  Clock,
  UserCheck
} from 'lucide-react';
import { AppUser, UserRole } from '../types';
import { APP_CONFIG } from '../mockData';

interface NavbarProps {
  currentUser: AppUser | null;
  onSwitchRole: (role: UserRole) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  unreadCount: number;
  pendingApprovalCount?: number;
  onOpenNotifications: () => void;
  onCreateEvent: () => void;
  onResetData?: () => void;
  studentEarnedPoints: number;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onSwitchRole,
  activeTab,
  setActiveTab,
  unreadCount,
  pendingApprovalCount = 0,
  onOpenNotifications,
  onCreateEvent,
  studentEarnedPoints,
  onOpenAuth,
  onLogout,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const getRoleBadge = (role?: UserRole) => {
    switch (role) {
      case 'student':
        return { label: 'Sinh viên', color: 'bg-sky-50 text-sky-700 border-sky-200' };
      case 'organizer':
        return { label: 'Ban Tổ Chức (BTC)', color: 'bg-cyan-50 text-cyan-800 border-cyan-200' };
      case 'admin':
        return { label: 'Quản trị viên Đoàn', color: 'bg-blue-50 text-blue-800 border-blue-200' };
      default:
        return { label: 'Khách', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const roleInfo = getRoleBadge(currentUser?.role);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-sky-100 shadow-xs">
      {/* Top micro banner - Soft light ocean blue */}
      <div className="bg-linear-to-r from-sky-600 via-sky-500 to-blue-600 text-white text-xs py-1.5 px-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <span className="flex items-center font-medium">
              <span className="w-2 h-2 rounded-full bg-cyan-200 inline-block mr-1.5 animate-pulse"></span>
              ĐOÀN TNCS HỒ CHÍ MINH - HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC HẢI PHÒNG
            </span>
            <span className="hidden md:inline text-sky-200">|</span>
            <span className="hidden md:inline text-sky-100">Cổng Quản lý & Điểm danh Sự kiện Đoàn - Hội 2026</span>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            {currentUser && currentUser.role === 'student' && (
              <div className="flex items-center bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/30 text-white">
                <Award className="w-3.5 h-3.5 text-amber-300 mr-1" />
                <span>Điểm rèn luyện: <strong className="text-amber-200 font-bold">+{studentEarnedPoints} ĐRL</strong></span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('events')}>
            {APP_CONFIG.logoUrl ? (
              <img 
                src={APP_CONFIG.logoUrl} 
                alt="Logo ĐHHP" 
                className="w-10 h-10 rounded-xl object-contain shadow-xs border border-sky-200 bg-white p-1"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm border border-sky-400/30">
                <Compass className="w-5 h-5 text-white" />
              </div>
            )}
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-900 text-base leading-tight tracking-tight">
                  {APP_CONFIG.appName}
                </span>
                <span className="text-[10px] uppercase font-semibold bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">
                  ĐHHP
                </span>
              </div>
              <p className="text-[11px] text-sky-600 leading-tight">
                Quản lý & Điểm danh Sự kiện
              </p>
            </div>
          </div>

          {/* Navigation Links based on role */}
          <nav className="hidden lg:flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('events')}
              className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeTab === 'events'
                  ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
              }`}
            >
              <Calendar className="w-4 h-4 mr-1.5 text-sky-600" />
              Danh sách Sự kiện
            </button>

            {currentUser?.role === 'student' && (
              <button
                onClick={() => setActiveTab('my_tickets')}
                className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  activeTab === 'my_tickets'
                    ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                    : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
                }`}
              >
                <Ticket className="w-4 h-4 mr-1.5 text-sky-600" />
                Vé của tôi
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <>
                <button
                  onClick={() => setActiveTab('approval')}
                  className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer relative ${
                    activeTab === 'approval'
                      ? 'bg-amber-500 text-white font-bold shadow-xs'
                      : 'text-amber-800 bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200/70'
                  }`}
                >
                  <ShieldCheck className={`w-4 h-4 mr-1.5 ${activeTab === 'approval' ? 'text-white' : 'text-amber-600'}`} />
                  Duyệt sự kiện
                  {pendingApprovalCount > 0 && (
                    <span className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      activeTab === 'approval' ? 'bg-white text-amber-700' : 'bg-amber-500 text-white animate-pulse'
                    }`}>
                      {pendingApprovalCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('users')}
                  className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                    activeTab === 'users'
                      ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
                  }`}
                >
                  <UserCheck className="w-4 h-4 mr-1.5 text-sky-600" />
                  Quản lý Tài khoản
                </button>
              </>
            )}

            {(currentUser?.role === 'organizer' || currentUser?.role === 'admin') && (
              <>
                <button
                  onClick={() => setActiveTab('checkin')}
                  className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                    activeTab === 'checkin'
                      ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
                  }`}
                >
                  <QrCode className="w-4 h-4 mr-1.5 text-sky-600" />
                  Quét QR Điểm danh
                </button>

                <button
                  onClick={() => setActiveTab('attendees')}
                  className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                    activeTab === 'attendees'
                      ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
                  }`}
                >
                  <Users className="w-4 h-4 mr-1.5 text-sky-600" />
                  Danh sách Người tham dự
                </button>
              </>
            )}

            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50'
              }`}
            >
              <BarChart3 className="w-4 h-4 mr-1.5 text-sky-600" />
              Thống kê & Báo cáo
            </button>
          </nav>

          {/* Right Action buttons & Auth Menu */}
          <div className="flex items-center space-x-3">
            {/* Create event button for BTC & Admin */}
            {currentUser && (currentUser.role === 'organizer' || currentUser.role === 'admin') && (
              <button
                onClick={onCreateEvent}
                className="hidden sm:inline-flex items-center px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                Tạo sự kiện mới
              </button>
            )}

            {/* Notification Bell */}
            <button
              onClick={onOpenNotifications}
              className="relative p-2 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-xl transition cursor-pointer"
              title="Thông báo & Email mô phỏng"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-sky-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* If Logged In: User Dropdown Menu */}
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 p-1.5 pl-2 rounded-xl border border-sky-100 hover:border-sky-200 bg-sky-50/40 hover:bg-sky-50 transition cursor-pointer text-left shadow-2xs"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.fullName}
                    className="w-7 h-7 rounded-full object-cover border border-sky-200"
                  />
                  <div className="hidden sm:block pr-1">
                    <div className="text-xs font-semibold text-slate-800 leading-tight">
                      {currentUser.fullName}
                    </div>
                    <div className="text-[10px] text-slate-500 leading-tight flex items-center">
                      <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-medium border ${roleInfo.color} mr-1`}>
                        {roleInfo.label}
                      </span>
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {userMenuOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-sky-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    {/* User Header */}
                    <div className="px-4 py-3 bg-sky-50/60 border-b border-sky-100">
                      <div className="flex items-center space-x-3">
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.fullName}
                          className="w-10 h-10 rounded-full object-cover border border-sky-200"
                        />
                        <div className="flex-1 overflow-hidden">
                          <p className="text-xs font-bold text-slate-900 truncate">{currentUser.fullName}</p>
                          <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                          {currentUser.studentId && (
                            <p className="text-[10px] text-sky-700 font-mono mt-0.5 font-semibold">
                              MSV: {currentUser.studentId} • {currentUser.className}
                            </p>
                          )}
                          {currentUser.organizerUnit && (
                            <p className="text-[10px] text-sky-700 font-semibold mt-0.5 truncate">
                              {currentUser.organizerUnit}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Account Info Details */}
                    <div className="px-4 py-2.5 bg-white border-b border-sky-50 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="text-[11px] text-slate-400">Vai trò:</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${roleInfo.color}`}>
                          {roleInfo.label}
                        </span>
                      </div>
                      {currentUser.faculty && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span className="text-[11px] text-slate-400">Khoa / Viện:</span>
                          <span className="text-[11px] font-medium text-slate-700 truncate max-w-[170px]">
                            {currentUser.faculty}
                          </span>
                        </div>
                      )}
                      {currentUser.role === 'student' && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span className="text-[11px] text-slate-400">Điểm rèn luyện:</span>
                          <span className="text-[11px] font-bold text-amber-600">
                            +{studentEarnedPoints} ĐRL
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Quick navigation shortcuts */}
                    <div className="p-1.5 space-y-0.5 border-b border-sky-50">
                      {currentUser.role === 'student' && (
                        <button
                          onClick={() => setActiveTab('my_tickets')}
                          className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                        >
                          <Ticket className="w-3.5 h-3.5 mr-2 text-sky-600" />
                          Vé & Hoạt động đã đăng ký
                        </button>
                      )}

                      {currentUser.role === 'admin' && (
                        <>
                          <button
                            onClick={() => setActiveTab('approval')}
                            className="w-full px-3 py-2 text-xs text-amber-800 hover:bg-amber-50 rounded-xl transition flex items-center justify-between cursor-pointer"
                          >
                            <div className="flex items-center">
                              <ShieldCheck className="w-3.5 h-3.5 mr-2 text-amber-600" />
                              Kiểm duyệt sự kiện
                            </div>
                            {pendingApprovalCount > 0 && (
                              <span className="px-1.5 py-0.2 bg-amber-500 text-white text-[9px] font-bold rounded-full">
                                {pendingApprovalCount}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={() => setActiveTab('users')}
                            className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5 mr-2 text-sky-600" />
                            Quản lý Tài khoản
                          </button>
                        </>
                      )}

                      {(currentUser.role === 'organizer' || currentUser.role === 'admin') && (
                        <>
                          <button
                            onClick={() => setActiveTab('checkin')}
                            className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5 mr-2 text-sky-600" />
                            Quét Camera Điểm danh
                          </button>
                          <button
                            onClick={() => setActiveTab('attendees')}
                            className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5 mr-2 text-sky-600" />
                            Danh sách sinh viên
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setActiveTab('dashboard')}
                        className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5 mr-2 text-sky-600" />
                        Báo cáo & Thống kê
                      </button>
                    </div>

                    {/* Account Actions */}
                    <div className="pt-1 px-1.5 space-y-0.5">
                      <button
                        onClick={() => onOpenAuth('login')}
                        className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5 mr-2 text-sky-600" />
                        Đăng nhập tài khoản khác
                      </button>

                      <button
                        onClick={() => onOpenAuth('register')}
                        className="w-full px-3 py-2 text-xs text-slate-700 hover:bg-sky-50 rounded-xl transition flex items-center cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 mr-2 text-sky-600" />
                        Đăng ký tài khoản mới
                      </button>

                      <button
                        onClick={onLogout}
                        className="w-full px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-xl transition flex items-center font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 mr-2 text-rose-600" />
                        Đăng xuất tài khoản
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* If Guest / Logged Out: Login & Register Buttons */
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50 border border-sky-200 rounded-xl transition cursor-pointer flex items-center"
                >
                  <LogIn className="w-3.5 h-3.5 mr-1.5" />
                  Đăng nhập
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition cursor-pointer flex items-center"
                >
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                  Đăng ký
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile nav bar */}
      <div className="lg:hidden flex overflow-x-auto border-t border-sky-100 px-4 py-2 gap-2 bg-sky-50/40">
        <button
          onClick={() => setActiveTab('events')}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium ${
            activeTab === 'events' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 bg-white border border-sky-100'
          }`}
        >
          Sự kiện
        </button>

        {currentUser?.role === 'admin' && (
          <>
            <button
              onClick={() => setActiveTab('approval')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center ${
                activeTab === 'approval' 
                  ? 'bg-amber-500 text-white shadow-xs' 
                  : 'text-amber-800 bg-amber-50 border border-amber-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Duyệt sự kiện
              {pendingApprovalCount > 0 && (
                <span className="ml-1 px-1 py-0.2 bg-amber-600 text-white text-[9px] font-extrabold rounded-full">
                  {pendingApprovalCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center ${
                activeTab === 'users' 
                  ? 'bg-sky-600 text-white shadow-xs' 
                  : 'text-sky-800 bg-white border border-sky-200'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 mr-1" />
              Quản lý Tài khoản
            </button>
          </>
        )}

        {currentUser?.role === 'student' && (
          <button
            onClick={() => setActiveTab('my_tickets')}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium ${
              activeTab === 'my_tickets' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 bg-white border border-sky-100'
            }`}
          >
            Vé của tôi
          </button>
        )}

        {(currentUser?.role === 'organizer' || currentUser?.role === 'admin') && (
          <>
            <button
              onClick={() => setActiveTab('checkin')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center ${
                activeTab === 'checkin' ? 'bg-sky-600 text-white shadow-xs' : 'text-sky-700 bg-white border border-sky-200'
              }`}
            >
              <QrCode className="w-3.5 h-3.5 mr-1" />
              Quét QR
            </button>
            <button
              onClick={() => setActiveTab('attendees')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium ${
                activeTab === 'attendees' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 bg-white border border-sky-100'
              }`}
            >
              Danh sách SV
            </button>
          </>
        )}

        <button
          onClick={() => setActiveTab('dashboard')}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium ${
            activeTab === 'dashboard' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 bg-white border border-sky-100'
          }`}
        >
          Thống kê
        </button>
      </div>
    </header>
  );
};

