# HƯỚNG DẪN CÀI ĐẶT & CHẠY HỆ THỐNG QUẢN LÝ SỰ KIỆN ĐOÀN - HỘI ĐHHP
## Công nghệ: PHP Thuần (Vanilla PHP 7.4 / 8.x) + Cơ sở dữ liệu MySQL (PDO)

---

### 1. Yêu cầu môi trường
- **Web Server:** Apache (có sẵn trong XAMPP, WampServer, Laragon, MAMP)
- **PHP:** Phiên bản 7.4, 8.0, 8.1, 8.2 hoặc 8.3 (Bật extension `pdo_mysql`, `mbstring`)
- **Database:** MySQL 5.7+ hoặc MariaDB 10.3+

---

### 2. Các bước cài đặt trên XAMPP (Windows / macOS / Linux)

#### Bước 1: Copy mã nguồn vào thư mục `htdocs`
1. Giải nén toàn bộ thư mục mã nguồn này vào thư mục `htdocs` của XAMPP.
2. Đổi tên thư mục thành `php_event_dhhp` (hoặc tên tùy chọn).
   - Đường dẫn chuẩn: `C:\xampp\htdocs\php_event_dhhp`

#### Bước 2: Khởi động Apache & MySQL
1. Mở **XAMPP Control Panel**.
2. Bấm **Start** ở cả 2 dịch vụ **Apache** và **MySQL**.

#### Bước 3: Import Cơ sở dữ liệu MySQL (`database.sql`)
1. Mở trình duyệt và truy cập vào phpMyAdmin: `http://localhost/phpmyadmin`
2. Bấm vào tab **Import** (hoặc tạo Database mới có tên `dhhp_events_db`).
3. Chọn file `database.sql` nằm trong thư mục gốc của dự án và bấm **Import / Go**.
4. CSDL sẽ tự động tạo đủ 5 bảng: `faculties`, `users`, `events`, `attendees`, `notifications` cùng toàn bộ dữ liệu mẫu ban đầu của ĐH Hải Phòng.

#### Bước 4: Kiểm tra cấu hình kết nối CSDL (nếu cần)
File cấu hình nằm tại: `config/database.php`
```php
define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'dhhp_events_db');
define('DB_USER', 'root');
define('DB_PASS', ''); // Mặc định XAMPP để trống pass
```

#### Bước 5: Truy cập Website
Mở trình duyệt và truy cập:
👉 **`http://localhost/php_event_dhhp`**

---

### 3. Danh sách Tài khoản Kiểm thử (Mật khẩu: `123456`)

| Vai trò | Tài khoản / MSV / Email | Mật khẩu | Chức năng chính |
|---|---|---|---|
| **1. Sinh viên** | `22010150` hoặc `an.nv22@sv.dhhp.edu.vn` | `123456` | Đăng ký sự kiện, mở ví vé QR tham dự, theo dõi +ĐRL tích lũy |
| **2. Ban Tổ Chức (BTC)** | `btc_cntt` hoặc `thubt.cntt@dhhp.edu.vn` | `123456` | Mở Camera quét mã QR điểm danh trực tiếp, quản lý DS tham dự, xuất Excel |
| **3. Quản trị viên Đoàn** | `admin_doan` hoặc `doantruong@dhhp.edu.vn` | `123456` | Toàn quyền tạo/sửa sự kiện, xem biểu đồ thống kê Chart.js, xuất báo cáo toàn trường |

---

### 4. Cấu trúc Thư mục Dự án PHP Thuần

```
php_event_dhhp/
├── database.sql                  # CSDL MySQL chuẩn InnoDB utf8mb4
├── README.md                     # Hướng dẫn chi tiết
├── config/
│   ├── database.php              # Kết nối PDO an toàn chống SQL Injection
│   └── functions.php             # Session, helper, phân quyền, format ĐRL
├── includes/
│   ├── header.php                # Giao diện Header & Navbar phân quyền
│   └── footer.php                # Giao diện Footer
├── auth/
│   ├── login.php                 # Đăng nhập (MSV/Email + Password bcrypt)
│   ├── register.php              # Đăng ký tài khoản sinh viên
│   └── logout.php                # Đăng xuất an toàn session_destroy()
├── api/
│   └── checkin-ajax.php          # API PHP xử lý AJAX quét QR realtime
├── index.php                     # Trang chủ: Danh sách sự kiện, tìm kiếm, lọc
├── event-detail.php              # Chi tiết sự kiện & form đăng ký vé
├── register-event.php            # Xử lý đăng ký, Transaction MySQL, sinh mã vé
├── my-tickets.php                # Ví vé QR & Bảng tổng kết Điểm rèn luyện
├── checkin.php                   # Quét QR điểm danh bằng Camera (HTML5-QRCode)
├── attendees.php                 # Quản lý DS sinh viên, điểm danh thủ công
├── export-attendees.php          # Xuất danh sách ra file Excel / CSV (UTF-8 BOM)
├── event-create.php              # Tạo sự kiện mới dành cho BTC & Quản trị
├── dashboard.php                 # Thống kê số liệu, biểu đồ Chart.js theo Khoa
└── notifications.php             # Trung tâm thông báo & hộp thư sự kiện
```

---
*Bản quyền phát triển thuộc Đoàn TNCS Hồ Chí Minh - Hội Sinh viên Trường Đại học Hải Phòng (2026).*
