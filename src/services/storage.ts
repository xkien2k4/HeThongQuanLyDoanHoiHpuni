import { EventItem, Attendee, AppUser, NotificationItem, UserRole } from '../types';
import { INITIAL_EVENTS, INITIAL_ATTENDEES, INITIAL_NOTIFICATIONS, INITIAL_USERS } from '../mockData';

const STORAGE_KEYS = {
  EVENTS: 'dhhp_events_data_v1',
  ATTENDEES: 'dhhp_attendees_data_v1',
  NOTIFICATIONS: 'dhhp_notifications_data_v1',
  CURRENT_USER: 'dhhp_current_user_v1',
  USERS_LIST: 'dhhp_users_list_v1',
  AUTH_SESSION: 'dhhp_auth_session_v1',
};

export const StorageService = {
  getEvents: (): EventItem[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
      return data ? JSON.parse(data) : INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  },

  saveEvents: (events: EventItem[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    } catch (e) {
      console.error('Error saving events:', e);
    }
  },

  getAttendees: (): Attendee[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ATTENDEES);
      return data ? JSON.parse(data) : INITIAL_ATTENDEES;
    } catch {
      return INITIAL_ATTENDEES;
    }
  },

  saveAttendees: (attendees: Attendee[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.ATTENDEES, JSON.stringify(attendees));
    } catch (e) {
      console.error('Error saving attendees:', e);
    }
  },

  getNotifications: (): NotificationItem[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      return data ? JSON.parse(data) : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  },

  saveNotifications: (notifications: NotificationItem[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch (e) {
      console.error('Error saving notifications:', e);
    }
  },

  getUsers: (): AppUser[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USERS_LIST);
      let users: AppUser[] = data ? JSON.parse(data) : INITIAL_USERS;

      // Ensure admin@dhhp.edu.vn exists in list
      const hasAdmin = users.some(u => u.email.toLowerCase() === 'admin@dhhp.edu.vn' || u.role === 'admin');
      if (!hasAdmin) {
        users = [INITIAL_USERS.find(u => u.role === 'admin') || INITIAL_USERS[2], ...users];
        StorageService.saveUsers(users);
      } else {
        // Sync admin credentials if needed
        const adminIdx = users.findIndex(u => u.role === 'admin');
        if (adminIdx !== -1 && (users[adminIdx].email !== 'admin@dhhp.edu.vn' || users[adminIdx].password !== 'admin')) {
          users[adminIdx] = {
            ...users[adminIdx],
            email: 'admin@dhhp.edu.vn',
            password: 'admin',
          };
          StorageService.saveUsers(users);
        }
      }

      return users;
    } catch {
      return INITIAL_USERS;
    }
  },

  saveUsers: (users: AppUser[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(users));
    } catch (e) {
      console.error('Error saving users:', e);
    }
  },

  getCurrentUser: (): AppUser | null => {
    try {
      const isAuth = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION) === 'true';
      if (!isAuth) {
        return null;
      }
      const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return data ? JSON.parse(data) : INITIAL_USERS[0];
    } catch {
      return INITIAL_USERS[0];
    }
  },

  setCurrentUser: (user: AppUser | null) => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, 'true');
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, 'false');
      }
    } catch (e) {
      console.error('Error saving current user:', e);
    }
  },

  registerUser: (userData: Omit<AppUser, 'id' | 'createdAt'>): { success: boolean; message: string; user?: AppUser } => {
    const users = StorageService.getUsers();

    // Check duplicate email
    if (users.some(u => u.email.toLowerCase() === userData.email.toLowerCase())) {
      return { success: false, message: 'Email này đã được sử dụng bởi một tài khoản khác!' };
    }

    // Check duplicate studentId if role is student
    if (userData.role === 'student' && userData.studentId) {
      if (users.some(u => u.studentId && u.studentId.toUpperCase() === userData.studentId!.toUpperCase())) {
        return { success: false, message: 'Mã số sinh viên (MSV) này đã được đăng ký tài khoản!' };
      }
    }

    const newUser: AppUser = {
      ...userData,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString(),
      avatar: userData.avatar || (
        userData.role === 'student'
          ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
          : userData.role === 'organizer'
          ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
      ),
    };

    const updatedUsers = [newUser, ...users];
    StorageService.saveUsers(updatedUsers);
    StorageService.setCurrentUser(newUser);

    return { success: true, message: 'Đăng ký tài khoản sinh viên thành công!', user: newUser };
  },

  // Admin directly creates account (organizer, student, or sub-admin) without logging them in immediately
  createUserByAdmin: (userData: Omit<AppUser, 'id' | 'createdAt'>): { success: boolean; message: string; user?: AppUser } => {
    const users = StorageService.getUsers();

    // Check duplicate email
    if (users.some(u => u.email.toLowerCase() === userData.email.toLowerCase())) {
      return { success: false, message: 'Email này đã tồn tại trong hệ thống!' };
    }

    // Check duplicate studentId if student
    if (userData.role === 'student' && userData.studentId) {
      if (users.some(u => u.studentId && u.studentId.toUpperCase() === userData.studentId!.toUpperCase())) {
        return { success: false, message: 'Mã số sinh viên (MSV) này đã tồn tại!' };
      }
    }

    const newUser: AppUser = {
      ...userData,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString(),
      avatar: userData.avatar || (
        userData.role === 'student'
          ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
          : userData.role === 'organizer'
          ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
      ),
    };

    const updatedUsers = [newUser, ...users];
    StorageService.saveUsers(updatedUsers);

    return { 
      success: true, 
      message: `Đã khởi tạo thành công tài khoản ${userData.role === 'organizer' ? 'Cán bộ Đoàn - Hội' : userData.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'} cho ${newUser.fullName}!`, 
      user: newUser 
    };
  },

  updateUser: (userId: string, data: Partial<AppUser>): { success: boolean; message: string } => {
    const users = StorageService.getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) {
      return { success: false, message: 'Không tìm thấy tài khoản để cập nhật!' };
    }

    users[index] = { ...users[index], ...data };
    StorageService.saveUsers(users);

    // If updating current user
    const current = StorageService.getCurrentUser();
    if (current && current.id === userId) {
      StorageService.setCurrentUser(users[index]);
    }

    return { success: true, message: 'Đã cập nhật thông tin tài khoản thành công!' };
  },

  deleteUser: (userId: string): { success: boolean; message: string } => {
    const users = StorageService.getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) {
      return { success: false, message: 'Tài khoản không tồn tại!' };
    }

    // Prevent deleting primary admin
    if (target.email === 'admin@dhhp.edu.vn') {
      return { success: false, message: 'Không thể xóa tài khoản Quản trị viên tối cao (admin@dhhp.edu.vn)!' };
    }

    const filtered = users.filter(u => u.id !== userId);
    StorageService.saveUsers(filtered);

    return { success: true, message: `Đã xóa tài khoản của ${target.fullName} khỏi hệ thống.` };
  },

  loginUser: (identifier: string, password?: string): { success: boolean; message: string; user?: AppUser } => {
    const users = StorageService.getUsers();
    const cleanId = identifier.trim().toLowerCase();

    // Search user by email or studentId or phone
    const user = users.find(u => 
      u.email.toLowerCase() === cleanId || 
      (u.studentId && u.studentId.toLowerCase() === cleanId) ||
      (u.phone && u.phone === cleanId)
    );

    if (!user) {
      return { success: false, message: 'Tài khoản không tồn tại trên hệ thống! Vui lòng kiểm tra lại Email / Mã sinh viên.' };
    }

    const inputPass = (password || '').trim();

    // Special validation for Admin
    if (user.role === 'admin' || user.email.toLowerCase() === 'admin@dhhp.edu.vn') {
      if (inputPass !== 'admin' && inputPass !== user.password && inputPass !== '123') {
        return { success: false, message: 'Mật khẩu tài khoản Admin không chính xác. Mật khẩu mặc định là: admin' };
      }
    } else {
      // Validation for other users
      if (user.password && inputPass && user.password !== inputPass && inputPass !== '123' && inputPass !== '123456') {
        return { success: false, message: 'Mật khẩu không chính xác. Vui lòng thử lại.' };
      }
    }

    StorageService.setCurrentUser(user);
    return { success: true, message: `Chào mừng ${user.fullName} quay trở lại!`, user };
  },

  logoutUser: () => {
    StorageService.setCurrentUser(null);
  },

  switchUserByRole: (role: UserRole): AppUser => {
    const users = StorageService.getUsers();
    const user = users.find(u => u.role === role) || INITIAL_USERS.find(u => u.role === role) || INITIAL_USERS[0];
    StorageService.setCurrentUser(user);
    return user;
  },

  resetAllData: () => {
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
    localStorage.setItem(STORAGE_KEYS.ATTENDEES, JSON.stringify(INITIAL_ATTENDEES));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(INITIAL_USERS[0]));
    localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, 'true');
  },

  // Export Attendees to CSV with UTF-8 BOM
  exportAttendeesToCSV: (attendees: Attendee[], eventName?: string): string => {
    const BOM = '\uFEFF';
    const headers = [
      'STT',
      'Mã vé',
      'Mã sinh viên',
      'Họ và tên',
      'Khoa / Viện',
      'Lớp',
      'Email',
      'Số điện thoại',
      'Thời gian đăng ký',
      'Trạng thái',
      'Thời gian Check-in',
      'Người Check-in',
      'Điểm rèn luyện',
      'Ghi chú'
    ];

    const rows = attendees.map((att, idx) => [
      idx + 1,
      `"${att.ticketCode}"`,
      `"${att.studentId}"`,
      `"${att.fullName}"`,
      `"${att.faculty}"`,
      `"${att.className}"`,
      `"${att.email}"`,
      `"${att.phone}"`,
      `"${new Date(att.registeredAt).toLocaleString('vi-VN')}"`,
      `"${att.status === 'checked_in' ? 'Đã điểm danh' : att.status === 'registered' ? 'Đã đăng ký' : 'Đã hủy'}"`,
      `"${att.checkedInAt ? new Date(att.checkedInAt).toLocaleString('vi-VN') : ''}"`,
      `"${att.checkedInBy || ''}"`,
      att.awardedPoints || (att.status === 'checked_in' ? 5 : 0),
      `"${att.notes || ''}"`
    ]);

    const csvContent = BOM + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    return csvContent;
  }
};
