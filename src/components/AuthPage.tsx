import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  Lock, 
  Mail, 
  User, 
  GraduationCap, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  KeyRound, 
  X,
  Compass,
  ArrowLeft,
  CalendarCheck2
} from 'lucide-react';
import { AppUser, UserRole } from '../types';
import { FACULTIES_LIST, APP_CONFIG } from '../mockData';
import { StorageService } from '../services/storage';

interface AuthPageProps {
  onAuthSuccess: (user: AppUser) => void;
  initialMode?: 'login' | 'register';
  onExploreAsGuest?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onAuthSuccess,
  initialMode = 'login',
  onExploreAsGuest,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Login Form States
  const [loginIdentifier, setLoginIdentifier] = useState('admin@dhhp.edu.vn');
  const [loginPassword, setLoginPassword] = useState('admin');
  const [rememberMe, setRememberMe] = useState(true);

  // Register Form States (Student Only)
  const [regFullName, setRegFullName] = useState('');
  const [regStudentId, setRegStudentId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regFaculty, setRegFaculty] = useState(FACULTIES_LIST[0]);
  const [regClassName, setRegClassName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Handle Login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!loginIdentifier.trim()) {
      setErrorMessage('Vui lòng nhập Email hoặc Mã số sinh viên!');
      return;
    }

    const result = StorageService.loginUser(loginIdentifier, loginPassword);
    if (result.success && result.user) {
      setSuccessMessage(result.message);
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
        });
      } catch (err) {
        console.log(err);
      }
      setTimeout(() => {
        onAuthSuccess(result.user!);
      }, 300);
    } else {
      setErrorMessage(result.message);
    }
  };

  // Handle Register (Student Only)
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!regFullName.trim() || !regEmail.trim() || !regPassword.trim() || !regStudentId.trim() || !regClassName.trim()) {
      setErrorMessage('Vui lòng điền đầy đủ các thông tin sinh viên bắt buộc (*)');
      return;
    }

    if (regPassword.length < 3) {
      setErrorMessage('Mật khẩu phải có tối thiểu 3 ký tự!');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp. Vui lòng nhập lại!');
      return;
    }

    const result = StorageService.registerUser({
      role: 'student',
      fullName: regFullName.trim(),
      studentId: regStudentId.trim().toUpperCase(),
      email: regEmail.trim().toLowerCase(),
      phone: regPhone.trim(),
      faculty: regFaculty,
      className: regClassName.trim().toUpperCase(),
      password: regPassword,
    });

    if (result.success && result.user) {
      setSuccessMessage('Đăng ký tài khoản sinh viên thành công! Đang chuyển hướng...');
      try {
        confetti({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (err) {
        console.log(err);
      }
      setTimeout(() => {
        onAuthSuccess(result.user!);
      }, 500);
    } else {
      setErrorMessage(result.message);
    }
  };

  // Handle Forgot Password simulated
  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotSent(true);
    setTimeout(() => {
      setForgotSent(false);
      setIsForgotPasswordOpen(false);
      setForgotEmail('');
      setSuccessMessage('Mã xác thực khôi phục mật khẩu đã được gửi đến email sinh viên!');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-sky-50 via-white to-sky-50/60 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Background Ambience Graphics - Light oceanic */}
      <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-sky-200/40 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-blue-200/30 blur-3xl pointer-events-none"></div>

      <div className="relative z-10 max-w-lg mx-auto w-full">
        {/* Main Auth Container Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-sky-100 p-6 sm:p-8">
          {/* Logo & University Brand Header */}
          <div className="text-center mb-6">
            {/* Official University Logo Emblem */}
            <div className="inline-flex items-center justify-center mb-3">
              <div className="relative">
                {APP_CONFIG.logoUrl ? (
                  <img
                    src={APP_CONFIG.logoUrl}
                    alt="Logo ĐHHP"
                    className="w-16 h-16 rounded-2xl object-contain bg-white shadow-lg shadow-sky-500/20 border-2 border-white ring-4 ring-sky-100 p-1.5"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-linear-to-tr from-sky-600 via-sky-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/20 border-2 border-white ring-4 ring-sky-100">
                    <Compass className="w-9 h-9 text-white animate-spin-slow" />
                  </div>
                )}
                <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-950 animate-pulse" />
                </div>
              </div>
            </div>

            {/* University & App Name */}
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-1.5 bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                <CalendarCheck2 className="w-3 h-3 text-sky-600" />
                <span>{APP_CONFIG.organizationName}</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {APP_CONFIG.appName}
              </h1>
              <p className="text-xs font-semibold text-sky-700 uppercase tracking-wide">
                {APP_CONFIG.universityName}
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto pt-0.5">
                Cổng thông tin sự kiện, phát hành vé QR và tự động ghi nhận Điểm rèn luyện
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex bg-sky-50/70 p-1 rounded-2xl border border-sky-100 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center ${
                mode === 'login'
                  ? 'bg-white text-sky-700 shadow-xs border border-sky-100'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
              Đăng nhập
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center ${
                mode === 'register'
                  ? 'bg-white text-sky-700 shadow-xs border border-sky-100'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
              Đăng ký tài khoản mới
            </button>
          </div>

          {/* Error and Success Alerts */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center animate-in fade-in">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 mr-2 shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* TAB 1: LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email hoặc Mã số sinh viên (MSV) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="VD: admin@dhhp.edu.vn hoặc 22010150@sv.dhhp.edu.vn"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-slate-50/50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mật khẩu đăng nhập <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsForgotPasswordOpen(true)}
                    className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 transition cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Nhập mật khẩu tài khoản"
                    className="w-full pl-10 pr-10 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-slate-50/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <span>Đăng nhập hệ thống</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Quick demo fills box */}
              <div className="mt-4 pt-4 border-t border-sky-100 bg-sky-50/50 rounded-2xl p-3">
                <div className="text-[11px] font-bold text-sky-900 mb-2 flex items-center justify-between">
                  <span>Tài khoản Demo trải nghiệm nhanh:</span>
                  <span className="text-[10px] text-sky-600 font-normal">Nhấn để điền</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-left">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginIdentifier('admin@dhhp.edu.vn');
                      setLoginPassword('admin');
                    }}
                    className="p-2 bg-white hover:bg-sky-100/70 border border-sky-200 rounded-xl transition text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-bold text-amber-700">Admin Đoàn trường</div>
                    <div className="text-[9px] text-slate-600 truncate">admin@dhhp.edu.vn</div>
                    <div className="text-[9px] text-slate-400">MK: <strong>admin</strong></div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLoginIdentifier('minhthu.doan@dhhp.edu.vn');
                      setLoginPassword('123');
                    }}
                    className="p-2 bg-white hover:bg-sky-100/70 border border-sky-200 rounded-xl transition text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-bold text-sky-700">Cán bộ BTC Khoa</div>
                    <div className="text-[9px] text-slate-600 truncate">minhthu.doan@...</div>
                    <div className="text-[9px] text-slate-400">MK: <strong>123</strong></div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLoginIdentifier('22010150@sv.dhhp.edu.vn');
                      setLoginPassword('123');
                    }}
                    className="p-2 bg-white hover:bg-sky-100/70 border border-sky-200 rounded-xl transition text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-bold text-emerald-700">Sinh viên ĐHHP</div>
                    <div className="text-[9px] text-slate-600 truncate">22010150@sv...</div>
                    <div className="text-[9px] text-slate-400">MK: <strong>123</strong></div>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: REGISTER FORM (STUDENT ONLY) */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {/* Notice for Organizer Accounts */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 leading-relaxed">
                <div className="font-bold flex items-center space-x-1 text-amber-800 mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Dành riêng cho Sinh viên ĐHHP</span>
                </div>
                <p className="text-[10px] text-amber-800/90">
                  Tài khoản <strong>Cán bộ Đoàn - Hội (Ban Tổ Chức)</strong> do Ban Quản trị Đoàn Trường (Admin) cấp và phân quyền trực tiếp, không mở đăng ký tự do tại đây.
                </p>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên Sinh viên <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="VD: Trần Hoàng Long"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Student ID & Class */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mã số sinh viên (MSV) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regStudentId}
                    onChange={(e) => setRegStudentId(e.target.value)}
                    placeholder="VD: 23010450"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Chi đoàn / Lớp <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regClassName}
                    onChange={(e) => setRegClassName(e.target.value)}
                    placeholder="VD: ĐH CNTT K24B"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Faculty */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khoa / Viện đào tạo <span className="text-rose-500">*</span>
                </label>
                <select
                  value={regFaculty}
                  onChange={(e) => setRegFaculty(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                >
                  {FACULTIES_LIST.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email sinh viên <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="sv@dhhp.edu.vn"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0987654321"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Password & Confirm */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mật khẩu <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 3 ký tự"
                      className="w-full px-3 py-2 pr-8 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Xác nhận lại <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="w-full px-3 py-2 pr-8 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-3 py-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Hoàn tất Đăng ký tài khoản Sinh viên</span>
              </button>
            </form>
          )}

          {/* Footer Back Link & Security info */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            {onExploreAsGuest ? (
              <button
                type="button"
                onClick={onExploreAsGuest}
                className="inline-flex items-center text-sky-600 hover:text-sky-800 font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                <span>Quay lại trang chủ sự kiện</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">Hệ thống Đại học Hải Phòng</span>
            )}
            <span className="text-[11px] text-slate-400">Bảo mật thông tin Đoàn viên</span>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {isForgotPasswordOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <KeyRound className="w-5 h-5 text-sky-600" />
                <h3 className="font-bold text-base text-slate-900">Khôi phục Mật khẩu</h3>
              </div>
              <button
                onClick={() => setIsForgotPasswordOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Nhập Email hoặc Mã số sinh viên đã đăng ký. Hệ thống sẽ gửi mã xác thực khôi phục mật khẩu tức thì.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email sinh viên hoặc MSV
                </label>
                <input
                  type="text"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="VD: 22010150@sv.dhhp.edu.vn"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {forgotSent && (
                <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 flex items-center">
                  <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
                  Đang gửi mã xác thực tới hộp thư của bạn...
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl"
                >
                  Gửi mã xác thực
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
