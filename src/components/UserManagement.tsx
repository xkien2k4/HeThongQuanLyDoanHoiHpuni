import React, { useState, useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  ShieldCheck, 
  GraduationCap, 
  KeyRound, 
  Trash2, 
  Edit3, 
  Building, 
  Mail, 
  Phone, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Lock, 
  UserCheck, 
  Plus,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { AppUser, UserRole } from '../types';
import { FACULTIES_LIST } from '../mockData';
import { StorageService } from '../services/storage';

interface UserManagementProps {
  currentUser: AppUser;
  onToast: (msg: string) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({
  currentUser,
  onToast,
}) => {
  const [users, setUsers] = useState<AppUser[]>(() => StorageService.getUsers());
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'organizer' | 'student' | 'admin'>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AppUser | null>(null);

  // Create Form State
  const [formRole, setFormRole] = useState<UserRole>('organizer');
  const [formFullName, setFormFullName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('123456');
  const [formPhone, setFormPhone] = useState('');
  const [formFaculty, setFormFaculty] = useState(FACULTIES_LIST[0]);
  const [formOrganizerUnit, setFormOrganizerUnit] = useState('Liên chi đoàn Khoa Công nghệ Thông tin');
  const [formStudentId, setFormStudentId] = useState('');
  const [formClassName, setFormClassName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Refresh user list from storage
  const reloadUsers = () => {
    setUsers(StorageService.getUsers());
  };

  // Stats
  const stats = useMemo(() => {
    return {
      total: users.length,
      organizers: users.filter(u => u.role === 'organizer').length,
      students: users.filter(u => u.role === 'student').length,
      admins: users.filter(u => u.role === 'admin').length,
    };
  }, [users]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      // Role filter
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;

      // Faculty filter
      if (facultyFilter !== 'all' && u.faculty !== facultyFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = 
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.studentId && u.studentId.toLowerCase().includes(q)) ||
          (u.organizerUnit && u.organizerUnit.toLowerCase().includes(q)) ||
          (u.faculty && u.faculty.toLowerCase().includes(q)) ||
          (u.className && u.className.toLowerCase().includes(q)) ||
          (u.phone && u.phone.includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [users, roleFilter, facultyFilter, searchQuery]);

  // Open Create Modal
  const handleOpenCreateModal = (defaultRole: UserRole = 'organizer') => {
    setFormRole(defaultRole);
    setFormFullName('');
    setFormEmail('');
    setFormPassword('123456');
    setFormPhone('');
    setFormFaculty(FACULTIES_LIST[0]);
    setFormOrganizerUnit(defaultRole === 'organizer' ? 'Liên chi đoàn Khoa Công nghệ Thông tin' : '');
    setFormStudentId('');
    setFormClassName('');
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  // Handle Create Submit
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formFullName.trim() || !formEmail.trim() || !formPassword.trim()) {
      setFormError('Vui lòng điền đầy đủ Họ tên, Email và Mật khẩu!');
      return;
    }

    if (formRole === 'organizer' && !formOrganizerUnit.trim()) {
      setFormError('Vui lòng nhập Đơn vị Đoàn - Hội trực thuộc!');
      return;
    }

    if (formRole === 'student' && (!formStudentId.trim() || !formClassName.trim())) {
      setFormError('Vui lòng nhập Mã sinh viên (MSV) và Chi đoàn / Lớp!');
      return;
    }

    const result = StorageService.createUserByAdmin({
      role: formRole,
      fullName: formFullName.trim(),
      email: formEmail.trim().toLowerCase(),
      password: formPassword.trim(),
      phone: formPhone.trim(),
      faculty: formFaculty,
      organizerUnit: formRole === 'organizer' || formRole === 'admin' ? formOrganizerUnit.trim() : undefined,
      studentId: formRole === 'student' ? formStudentId.trim().toUpperCase() : undefined,
      className: formRole === 'student' ? formClassName.trim().toUpperCase() : undefined,
    });

    if (result.success) {
      onToast(result.message);
      setIsCreateModalOpen(false);
      reloadUsers();
    } else {
      setFormError(result.message);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (user: AppUser) => {
    setEditingUser(user);
    setFormRole(user.role);
    setFormFullName(user.fullName);
    setFormEmail(user.email);
    setFormPassword(user.password || '123456');
    setFormPhone(user.phone || '');
    setFormFaculty(user.faculty || FACULTIES_LIST[0]);
    setFormOrganizerUnit(user.organizerUnit || '');
    setFormStudentId(user.studentId || '');
    setFormClassName(user.className || '');
    setFormError(null);
    setIsEditModalOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFormError(null);

    if (!formFullName.trim() || !formEmail.trim()) {
      setFormError('Vui lòng không để trống Họ tên và Email!');
      return;
    }

    const result = StorageService.updateUser(editingUser.id, {
      role: formRole,
      fullName: formFullName.trim(),
      email: formEmail.trim().toLowerCase(),
      password: formPassword.trim(),
      phone: formPhone.trim(),
      faculty: formFaculty,
      organizerUnit: formRole === 'organizer' || formRole === 'admin' ? formOrganizerUnit.trim() : undefined,
      studentId: formRole === 'student' ? formStudentId.trim().toUpperCase() : undefined,
      className: formRole === 'student' ? formClassName.trim().toUpperCase() : undefined,
    });

    if (result.success) {
      onToast(result.message);
      setIsEditModalOpen(false);
      setEditingUser(null);
      reloadUsers();
    } else {
      setFormError(result.message);
    }
  };

  // Handle Delete Confirm
  const handleDeleteConfirm = () => {
    if (!userToDelete) return;
    const result = StorageService.deleteUser(userToDelete.id);
    if (result.success) {
      onToast(result.message);
      setUserToDelete(null);
      reloadUsers();
    } else {
      onToast(result.message);
    }
  };

  // Quick Password Reset
  const handleQuickResetPassword = (user: AppUser) => {
    const defaultPass = user.role === 'admin' ? 'admin' : '123456';
    const result = StorageService.updateUser(user.id, { password: defaultPass });
    if (result.success) {
      onToast(`Đã đặt lại mật khẩu cho tài khoản ${user.fullName} về mặc định: "${defaultPass}"`);
      reloadUsers();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner Header */}
      <div className="bg-linear-to-r from-sky-600 via-sky-700 to-blue-800 rounded-3xl p-6 sm:p-7 text-white shadow-md border border-sky-500/30 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            <span>TRUNG TÂM PHÂN QUYỀN & QUẢN TRỊ NGƯỜI DÙNG</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Quản lý Tài khoản Cán bộ Đoàn - Hội & Sinh viên
          </h1>
          <p className="text-xs sm:text-sm text-sky-100 max-w-2xl leading-relaxed">
            Chỉ Ban Quản trị Đoàn Trường mới có quyền cấp và quản lý tài khoản Cán bộ Đoàn - Hội (Ban Tổ Chức). Sinh viên tự do đăng ký trên cổng thông tin.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleOpenCreateModal('organizer')}
            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer flex items-center space-x-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm Cán bộ Đoàn - Hội mới</span>
          </button>

          <button
            onClick={() => handleOpenCreateModal('student')}
            className="px-3.5 py-2.5 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-xl backdrop-blur transition cursor-pointer flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Sinh viên / Admin</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Tổng số tài khoản</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.total}</div>
          <div className="text-[11px] text-slate-400 mt-1">Đang hoạt động trong hệ thống</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Cán bộ Đoàn - Hội (BTC)</span>
            <ShieldCheck className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-sky-700">{stats.organizers}</div>
          <div className="text-[11px] text-sky-600/80 mt-1">Do Ban Quản trị Đoàn cấp</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Sinh viên đã đăng ký</span>
            <GraduationCap className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{stats.students}</div>
          <div className="text-[11px] text-emerald-600/80 mt-1">Tài khoản sinh viên HPUni</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Quản trị viên (Admin)</span>
            <KeyRound className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700">{stats.admins}</div>
          <div className="text-[11px] text-amber-600/80 mt-1">Toàn quyền hệ thống</div>
        </div>
      </div>

      {/* Filters & Search Control Bar */}
      <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Role Segment Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl w-full md:w-auto overflow-x-auto">
          <button
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
              roleFilter === 'all' ? 'bg-white text-sky-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({users.length})
          </button>
          <button
            onClick={() => setRoleFilter('organizer')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap flex items-center ${
              roleFilter === 'organizer' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3 h-3 mr-1" />
            Cán bộ Đoàn - Hội ({stats.organizers})
          </button>
          <button
            onClick={() => setRoleFilter('student')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap flex items-center ${
              roleFilter === 'student' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3 h-3 mr-1" />
            Sinh viên ({stats.students})
          </button>
          <button
            onClick={() => setRoleFilter('admin')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap flex items-center ${
              roleFilter === 'admin' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-3 h-3 mr-1" />
            Admin ({stats.admins})
          </button>
        </div>

        {/* Search & Faculty Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, email, MSV, đơn vị..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-slate-50/50"
            />
          </div>

          <select
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white text-slate-700"
          >
            <option value="all">Tất cả Khoa / Viện</option>
            {FACULTIES_LIST.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-sky-100 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 font-bold">Người dùng</th>
                <th className="py-3 px-4 font-bold">Vai trò & Phân quyền</th>
                <th className="py-3 px-4 font-bold">Đơn vị / Chi đoàn</th>
                <th className="py-3 px-4 font-bold">Khoa / Viện</th>
                <th className="py-3 px-4 font-bold">Liên hệ</th>
                <th className="py-3 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-semibold">Không tìm thấy tài khoản người dùng nào!</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Thử thay đổi từ khóa hoặc bộ lọc vai trò.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-sky-50/30 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2.5">
                        <img
                          src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={user.fullName}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-1">
                            <span>{user.fullName}</span>
                            {user.email === 'admin@dhhp.edu.vn' && (
                              <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[9px] font-bold rounded-md border border-amber-300">
                                Mặc định
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono flex items-center space-x-2">
                            <span>{user.email}</span>
                            {user.studentId && (
                              <span className="text-sky-700 font-bold font-sans">
                                (MSV: {user.studentId})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {user.role === 'admin' ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <KeyRound className="w-3 h-3 mr-1 text-amber-600" />
                          Quản trị viên Đoàn trường
                        </span>
                      ) : user.role === 'organizer' ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                          <ShieldCheck className="w-3 h-3 mr-1 text-sky-600" />
                          Cán bộ Đoàn - Hội (BTC)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <GraduationCap className="w-3 h-3 mr-1 text-emerald-600" />
                          Sinh viên ĐHHP
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {user.organizerUnit ? (
                        <div className="font-semibold text-slate-800 text-xs">
                          {user.organizerUnit}
                        </div>
                      ) : user.className ? (
                        <div className="text-slate-700">
                          Lớp: <span className="font-semibold text-slate-900">{user.className}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Chưa xác định</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-slate-600 truncate block max-w-[180px]">
                        {user.faculty || 'Đoàn trường ĐHHP'}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        {user.phone && (
                          <div className="flex items-center text-slate-500">
                            <Phone className="w-3 h-3 mr-1 text-slate-400" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400">
                          MK: <span className="font-mono">{user.password || '******'}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleQuickResetPassword(user)}
                          title="Đặt lại mật khẩu"
                          className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(user)}
                          title="Chỉnh sửa thông tin"
                          className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {user.email !== 'admin@dhhp.edu.vn' && (
                          <button
                            onClick={() => setUserToDelete(user)}
                            title="Xóa tài khoản"
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE USER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Khởi tạo Tài khoản người dùng mới
                  </h3>
                  <p className="text-[11px] text-slate-500">Phân quyền Cán bộ Đoàn - Hội hoặc Sinh viên</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              {/* Role selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chọn loại tài khoản / Vai trò <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormRole('organizer');
                      if (!formOrganizerUnit) setFormOrganizerUnit('Liên chi đoàn Khoa Công nghệ Thông tin');
                    }}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex flex-col items-center justify-center text-center ${
                      formRole === 'organizer'
                        ? 'bg-sky-50 border-sky-600 text-sky-800 shadow-2xs font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 mb-1 text-sky-600" />
                    <span>Cán bộ BTC Đoàn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormRole('student')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex flex-col items-center justify-center text-center ${
                      formRole === 'student'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-2xs font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 mb-1 text-emerald-600" />
                    <span>Sinh viên</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormRole('admin');
                      setFormOrganizerUnit('Ban Chấp hành Đoàn Trường ĐHHP');
                    }}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex flex-col items-center justify-center text-center ${
                      formRole === 'admin'
                        ? 'bg-amber-50 border-amber-600 text-amber-800 shadow-2xs font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <KeyRound className="w-4 h-4 mb-1 text-amber-600" />
                    <span>Quản trị viên</span>
                  </button>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên cán bộ / người dùng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  placeholder="VD: Đ/c Vũ Hải Nam"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* Email & Password */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email tài khoản <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="namvh.doan@dhhp.edu.vn"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mật khẩu ban đầu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Mặc định: 123456"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              {/* Organizer specific: Unit */}
              {(formRole === 'organizer' || formRole === 'admin') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đơn vị Đoàn - Hội trực thuộc <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formOrganizerUnit}
                    onChange={(e) => setFormOrganizerUnit(e.target.value)}
                    placeholder="VD: Liên chi đoàn Khoa Ngoại ngữ"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              {/* Student specific: Student ID & Class */}
              {formRole === 'student' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Mã số sinh viên (MSV) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formStudentId}
                      onChange={(e) => setFormStudentId(e.target.value)}
                      placeholder="VD: 23010999"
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
                      value={formClassName}
                      onChange={(e) => setFormClassName(e.target.value)}
                      placeholder="VD: ĐH NN K24"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
              )}

              {/* Faculty & Phone */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Khoa / Viện
                  </label>
                  <select
                    value={formFaculty}
                    onChange={(e) => setFormFaculty(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                  >
                    {FACULTIES_LIST.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="0912345678"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  <span>Xác nhận tạo tài khoản</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {isEditModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Chỉnh sửa thông tin tài khoản
                  </h3>
                  <p className="text-[11px] text-slate-500">{editingUser.email}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingUser(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              {/* Role selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vai trò / Phân quyền
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormRole('organizer')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-center ${
                      formRole === 'organizer'
                        ? 'bg-sky-50 border-sky-600 text-sky-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-sky-600" />
                    <span>Cán bộ BTC</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormRole('student')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-center ${
                      formRole === 'student'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    <span>Sinh viên</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormRole('admin')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-center ${
                      formRole === 'admin'
                        ? 'bg-amber-50 border-amber-600 text-amber-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5 mr-1 text-amber-600" />
                    <span>Quản trị viên</span>
                  </button>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* Email & Password */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mật khẩu
                  </label>
                  <input
                    type="text"
                    required
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              {/* Organizer specific */}
              {(formRole === 'organizer' || formRole === 'admin') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đơn vị Đoàn - Hội trực thuộc
                  </label>
                  <input
                    type="text"
                    value={formOrganizerUnit}
                    onChange={(e) => setFormOrganizerUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              {/* Student specific */}
              {formRole === 'student' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Mã số sinh viên (MSV)
                    </label>
                    <input
                      type="text"
                      value={formStudentId}
                      onChange={(e) => setFormStudentId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Chi đoàn / Lớp
                    </label>
                    <input
                      type="text"
                      value={formClassName}
                      onChange={(e) => setFormClassName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
              )}

              {/* Faculty & Phone */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Khoa / Viện
                  </label>
                  <select
                    value={formFaculty}
                    onChange={(e) => setFormFaculty(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                  >
                    {FACULTIES_LIST.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-rose-100 animate-in fade-in zoom-in-95 duration-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Xác nhận xóa tài khoản?
            </h3>
            <p className="text-xs text-slate-600 mt-1 mb-4 leading-relaxed">
              Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản của <strong>{userToDelete.fullName}</strong> ({userToDelete.email}) khỏi hệ thống?
            </p>
            <div className="flex items-center justify-center space-x-2">
              <button
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
              >
                Xác nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
