-- ====================================================================
-- HỆ THỐNG QUẢN LÝ VÀ ĐIỂM DANH SỰ KIỆN ĐOÀN - HỘI TRƯỜNG ĐẠI HỌC HẢI PHÒNG
-- CƠ SỞ DỮ LIỆU: MySQL (InnoDB, UTF8mb4) - CHUẨN HÓA RBAC & ISOLATION
-- ====================================================================

CREATE DATABASE IF NOT EXISTS `dhhp_events_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `dhhp_events_db`;

-- 1. Bảng Đơn vị / Khoa / Viện đào tạo (departments)
CREATE TABLE IF NOT EXISTS `departments` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(255) NOT NULL,
    `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `departments` (`id`, `code`, `name`, `status`) VALUES
(1, 'CNTT', 'Khoa Công nghệ Thông tin', 'active'),
(2, 'SP', 'Khoa Sư phạm Toán - Lý - Tin', 'active'),
(3, 'NV', 'Khoa Ngữ văn và Khoa học Xã hội', 'active'),
(4, 'NN', 'Khoa Ngoại ngữ', 'active'),
(5, 'KTQT', 'Khoa Kinh tế & Quản trị Kinh doanh', 'active'),
(6, 'DL', 'Khoa Du lịch & Khách sạn', 'active'),
(7, 'GDTH', 'Khoa Giáo dục Tiểu học - Mầm non', 'active'),
(8, 'KTCN', 'Khoa Kỹ thuật & Công nghệ', 'active'),
(9, 'BTV_DOAN', 'Ban Thường vụ Đoàn Trường ĐHHP', 'active')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 2. Bảng Danh mục sự kiện (categories)
CREATE TABLE IF NOT EXISTS `categories` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(255) NOT NULL,
    `color` VARCHAR(50) DEFAULT '#2563eb',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `categories` (`id`, `code`, `name`, `color`) VALUES
(1, 'academic', 'Học thuật & AI', '#2563eb'),
(2, 'volunteering', 'Tình nguyện & Hiến máu', '#dc2626'),
(3, 'sports_arts', 'Văn nghệ - Thể thao', '#ea580c'),
(4, 'skills', 'Kỹ năng & Hướng nghiệp', '#059669'),
(5, 'ceremony', 'Đại hội & Tọa đàm', '#7c3aed')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 3. Bảng Người dùng (users) - STUDENT, ORGANIZER, ADMIN
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(100) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(191) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NULL,
    `role` ENUM('student', 'organizer', 'admin') NOT NULL DEFAULT 'student',
    `student_id` VARCHAR(50) NULL UNIQUE,
    `student_code` VARCHAR(50) NULL,
    `class_name` VARCHAR(100) NULL,
    `department_id` INT NULL,
    `organizer_unit` VARCHAR(255) NULL,
    `avatar` VARCHAR(500) NULL,
    `status` ENUM('active', 'locked') NOT NULL DEFAULT 'active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
    INDEX `idx_user_role` (`role`),
    INDEX `idx_user_dept` (`department_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mật khẩu mặc định cho các tài khoản mẫu: 123456 (Bcrypt hash)
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `role`, `student_id`, `student_code`, `class_name`, `department_id`, `organizer_unit`, `avatar`, `status`) VALUES
(1, '22010150', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Nguyễn Văn An', 'an.nv22@sv.dhhp.edu.vn', '0912345678', 'student', '22010150', '22010150', 'ĐH CNTT K23A', 1, NULL, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80', 'active'),
(2, '22010288', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Phạm Thị Mai', 'mai.pt22@sv.dhhp.edu.vn', '0987654321', 'student', '22010288', '22010288', 'ĐH Ngôn ngữ Anh K23B', 4, NULL, 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80', 'active'),
(3, '21010344', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Lê Quốc Bảo', 'bao.lq21@sv.dhhp.edu.vn', '0901234567', 'student', '21010344', '21010344', 'ĐH Quản trị Kinh doanh K22', 5, NULL, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80', 'active'),
(4, 'btc_cntt', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Trần Minh Thư', 'thubt.cntt@dhhp.edu.vn', '0934567890', 'organizer', NULL, NULL, NULL, 1, 'Liên chi đoàn Khoa Công nghệ Thông tin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80', 'active'),
(5, 'btc_ktqt', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Nguyễn Thị Hương', 'huong.ktqt@dhhp.edu.vn', '0945678901', 'organizer', NULL, NULL, NULL, 5, 'Liên chi đoàn Khoa Kinh tế & QTKD', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80', 'active'),
(6, 'admin_doan', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'ThS. Lê Hoàng Hải', 'doantruong@dhhp.edu.vn', '02253876543', 'admin', NULL, NULL, NULL, 9, 'Ban Thường vụ Đoàn Trường ĐHHP', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&auto=format&fit=crop&q=80', 'active')
ON DUPLICATE KEY UPDATE `full_name`=VALUES(`full_name`);

-- 4. Bảng Sự kiện (events) với department_id và Phê duyệt / Cấm tổ chức
CREATE TABLE IF NOT EXISTS `events` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `title` VARCHAR(255) NOT NULL,
    `category` ENUM('academic', 'volunteering', 'sports_arts', 'skills', 'ceremony') NOT NULL DEFAULT 'academic',
    `category_id` INT NULL,
    `department_id` INT NOT NULL,
    `organizer_id` INT NULL,
    `banner` VARCHAR(500) NULL,
    `banner_url` VARCHAR(500) NULL,
    `description` TEXT NOT NULL,
    `content` LONGTEXT NULL,
    `organizer` VARCHAR(255) NOT NULL,
    `organizer_contact` VARCHAR(100) NULL,
    `location` VARCHAR(255) NOT NULL,
    `start_time` DATETIME NOT NULL,
    `end_time` DATETIME NOT NULL,
    `start_date` DATETIME NOT NULL,
    `end_date` DATETIME NOT NULL,
    `registration_deadline` DATETIME NOT NULL,
    `capacity` INT NOT NULL DEFAULT 200,
    `quota` INT NOT NULL DEFAULT 200,
    `training_points` INT NOT NULL DEFAULT 5,
    `target_audience` VARCHAR(255) DEFAULT 'Sinh viên toàn trường',
    `status` ENUM('pending', 'approved', 'rejected', 'banned', 'open', 'full', 'ongoing', 'closed', 'completed') NOT NULL DEFAULT 'pending',
    `ban_reason` TEXT NULL,
    `banned_by` VARCHAR(255) NULL,
    `banned_at` DATETIME NULL,
    `approved_by` VARCHAR(255) NULL,
    `approved_at` DATETIME NULL,
    `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
    `created_by` INT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_event_dept` (`department_id`),
    INDEX `idx_event_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `events` (`id`, `title`, `category`, `department_id`, `banner_url`, `description`, `content`, `organizer`, `organizer_contact`, `location`, `start_date`, `end_date`, `start_time`, `end_time`, `registration_deadline`, `quota`, `capacity`, `training_points`, `target_audience`, `status`, `is_featured`, `created_by`, `approved_by`, `approved_at`) VALUES
(1, 'Hội thảo: Ứng dụng Trí tuệ Nhân tạo (Generative AI) trong Nghiên cứu và Học tập Sinh viên 2026', 'academic', 1, 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=1200&auto=format&fit=crop&q=80', 'Hội thảo trang bị kỹ năng ứng dụng AI trong học tập và nghiên cứu khoa học cho sinh viên Đại học Hải Phòng.', 'Nội dung chi tiết chương trình bao gồm: Giới thiệu AI Workspace, thực hành Prompt Engineering, ứng dụng viết báo cáo khoa học.', 'Liên chi đoàn Khoa Công nghệ Thông tin', 'lcd_cntt@dhhp.edu.vn', 'Hội trường A1 - Trường ĐH Hải Phòng (171 Phan Đăng Lưu)', '2026-09-05 08:00:00', '2026-09-05 11:30:00', '2026-09-05 08:00:00', '2026-09-05 11:30:00', '2026-09-04 23:59:00', 300, 300, 8, 'Sinh viên tất cả các khoa', 'approved', 1, 4, 'ThS. Lê Hoàng Hải (Admin Đoàn)', '2026-08-15 10:00:00'),
(2, 'Ngày hội Hiến máu Tình nguyện: Giọt Hồng Đất Cảng 2026 - Đợt 1', 'volunteering', 9, 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=1200&auto=format&fit=crop&q=80', 'Chương trình hiến máu nhân đạo thường niên lan tỏa tinh thần xung kích vì cộng đồng của tuổi trẻ ĐHHP.', 'Mỗi giọt máu cho đi - Một cuộc đời ở lại. Sinh viên tham gia được nhận quà lưu niệm, giấy chứng nhận hiến máu và điểm rèn luyện loại xuất sắc.', 'Đội Thanh niên Tình nguyện - Hội Sinh viên ĐHHP', 'tinhnguyen@dhhp.edu.vn', 'Sảnh tầng 1 - Nhà Hiệu bộ B1 ĐHHP', '2026-09-12 07:30:00', '2026-09-12 16:30:00', '2026-09-12 07:30:00', '2026-09-12 16:30:00', '2026-09-10 22:00:00', 500, 500, 10, 'Sinh viên có đủ điều kiện sức khỏe', 'approved', 1, 6, 'ThS. Lê Hoàng Hải (Admin Đoàn)', '2026-08-14 09:00:00'),
(3, 'Giải Bóng đá Nam Nữ Sinh viên HPUni Cup 2026', 'sports_arts', 9, 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&auto=format&fit=crop&q=80', 'Giải đấu thể thao truyền thống chào mừng năm học mới 2026 - 2027.', 'Quy tụ các đội bóng xuất sắc đại diện cho 8 khoa viện trường Đại học Hải Phòng tham gia tranh tài sôi nổi.', 'Hội Sinh viên Trường Đại học Hải Phòng', 'hoisinhvien@dhhp.edu.vn', 'Sân vận động Trung tâm ĐHHP', '2026-09-20 15:00:00', '2026-09-28 17:30:00', '2026-09-20 15:00:00', '2026-09-28 17:30:00', '2026-09-18 18:00:00', 150, 150, 6, 'Vận động viên & Cổ động viên', 'approved', 0, 6, 'ThS. Lê Hoàng Hải (Admin Đoàn)', '2026-08-16 11:00:00'),
(4, 'Workshop: Kỹ năng Viết CV & Phỏng vấn Chinh phục Nhà tuyển dụng', 'skills', 5, 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=1200&auto=format&fit=crop&q=80', 'Chuỗi tọa đàm hướng nghiệp kết nối doanh nghiệp FDI tại Hải Phòng dành cho sinh viên năm 3 và năm cuối.', 'Chia sẻ bí quyết viết CV chuẩn ATS, thực hành phỏng vấn trực tiếp cùng Giám đốc Nhân sự các tập đoàn lớn.', 'Liên chi đoàn Khoa Kinh tế & QTKD', 'khoaecon@dhhp.edu.vn', 'Phòng Hội thảo Quốc tế C2', '2026-09-25 14:00:00', '2026-09-25 17:00:00', '2026-09-25 14:00:00', '2026-09-25 17:00:00', '2026-09-24 12:00:00', 180, 180, 5, 'Ưu tiên sinh viên K22, K23', 'approved', 0, 5, 'ThS. Lê Hoàng Hải (Admin Đoàn)', '2026-08-17 14:00:00'),
(5, 'Đại hội Đại biểu Đoàn TNCS Hồ Chí Minh Trường ĐHHP Nhiệm kỳ 2026 - 2028', 'ceremony', 9, 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80', 'Sự kiện chính trị quan trọng của tuổi trẻ Trường Đại học Hải Phòng.', 'Đánh giá kết quả công tác Đoàn nhiệm kỳ qua, bầu Ban Chấp hành mới và thông qua phương hướng hành động nhiệm kỳ mới.', 'Ban Thường vụ Đoàn Trường', 'doantruong@dhhp.edu.vn', 'Hội trường Lớn A1', '2026-10-10 07:30:00', '2026-10-10 17:30:00', '2026-10-10 07:30:00', '2026-10-10 17:30:00', '2026-10-05 18:00:00', 400, 400, 10, 'Đại biểu được triệu tập', 'approved', 1, 6, 'ThS. Lê Hoàng Hải (Admin Đoàn)', '2026-08-12 08:00:00'),
(6, 'Giải Đấu Cờ Vua Sinh viên Khoa CNTT Mở Rộng 2026 (Đang Chờ Duyệt)', 'sports_arts', 1, 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=1200&auto=format&fit=crop&q=80', 'Giải đấu giao lưu trí tuệ cờ vua cấp Liên chi đoàn Khoa Công nghệ Thông tin.', 'Tạo sân chơi lành mạnh cho sinh viên rèn luyện tư duy logic chiến thuật.', 'Liên chi đoàn Khoa Công nghệ Thông tin', 'lcd_cntt@dhhp.edu.vn', 'Sảnh Tòa C1 Khoa CNTT', '2026-09-30 08:00:00', '2026-09-30 17:00:00', '2026-09-30 08:00:00', '2026-09-30 17:00:00', '2026-09-28 23:59:00', 60, 60, 4, 'Sinh viên yêu thích cờ vua', 'pending', 0, 4, NULL, NULL)
ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);

-- 5. Bảng Người tham dự / Đăng ký vé (registrations / attendees)
CREATE TABLE IF NOT EXISTS `attendees` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `event_id` INT NOT NULL,
    `user_id` INT NULL,
    `student_id` VARCHAR(50) NOT NULL,
    `ticket_code` VARCHAR(50) NOT NULL UNIQUE,
    `qr_code` VARCHAR(500) NULL,
    `full_name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `faculty_name` VARCHAR(255) NOT NULL,
    `class_name` VARCHAR(100) NOT NULL,
    `status` ENUM('registered', 'checked_in', 'cancelled') NOT NULL DEFAULT 'registered',
    `registration_status` ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
    `registered_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `cancelled_at` DATETIME NULL,
    `checked_in_at` DATETIME NULL,
    `checked_in_by` VARCHAR(255) NULL,
    `awarded_points` INT NOT NULL DEFAULT 5,
    `notes` TEXT NULL,
    FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX `idx_ticket_code` (`ticket_code`),
    INDEX `idx_student_id` (`student_id`),
    INDEX `idx_event_status` (`event_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `attendees` (`id`, `event_id`, `user_id`, `ticket_code`, `student_id`, `full_name`, `email`, `phone`, `faculty_name`, `class_name`, `status`, `registered_at`, `checked_in_at`, `checked_in_by`, `awarded_points`) VALUES
(1, 1, 1, 'HP-EVT-882194', '22010150', 'Nguyễn Văn An', 'an.nv22@sv.dhhp.edu.vn', '0912345678', 'Khoa Công nghệ Thông tin', 'ĐH CNTT K23A', 'checked_in', '2026-08-10 09:15:00', '2026-09-05 07:52:00', 'Trần Minh Thư (BTC Khoa CNTT)', 8),
(2, 1, 2, 'HP-EVT-774102', '22010288', 'Phạm Thị Mai', 'mai.pt22@sv.dhhp.edu.vn', '0987654321', 'Khoa Ngoại ngữ', 'ĐH Ngôn ngữ Anh K23B', 'registered', '2026-08-11 14:20:00', NULL, NULL, 8),
(3, 1, 3, 'HP-EVT-339182', '21010344', 'Lê Quốc Bảo', 'bao.lq21@sv.dhhp.edu.vn', '0901234567', 'Khoa Kinh tế & Quản trị Kinh doanh', 'ĐH Quản trị Kinh doanh K22', 'checked_in', '2026-08-12 10:00:00', '2026-09-05 07:55:00', 'Trần Minh Thư (BTC Khoa CNTT)', 8),
(4, 2, 1, 'HP-EVT-994123', '22010150', 'Nguyễn Văn An', 'an.nv22@sv.dhhp.edu.vn', '0912345678', 'Khoa Công nghệ Thông tin', 'ĐH CNTT K23A', 'registered', '2026-08-15 08:30:00', NULL, NULL, 10),
(5, 4, 3, 'HP-EVT-445891', '21010344', 'Lê Quốc Bảo', 'bao.lq21@sv.dhhp.edu.vn', '0901234567', 'Khoa Kinh tế & Quản trị Kinh doanh', 'ĐH Quản trị Kinh doanh K22', 'registered', '2026-08-16 16:45:00', NULL, NULL, 5)
ON DUPLICATE KEY UPDATE `full_name`=VALUES(`full_name`);

-- 6. Bảng Check-in Log (checkins)
CREATE TABLE IF NOT EXISTS `checkins` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `event_id` INT NOT NULL,
    `registration_id` INT NOT NULL,
    `checked_in_by` VARCHAR(255) NOT NULL,
    `checkin_time` DATETIME NOT NULL,
    `status` ENUM('success', 'revoked') NOT NULL DEFAULT 'success',
    FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`registration_id`) REFERENCES `attendees`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng Nhật ký Hệ thống (audit_logs) - Dành riêng cho ADMIN tra cứu
CREATE TABLE IF NOT EXISTS `audit_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NULL,
    `user_name` VARCHAR(255) NOT NULL,
    `user_role` VARCHAR(50) NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `target_type` VARCHAR(50) NOT NULL,
    `target_id` INT NULL,
    `details` TEXT NOT NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `audit_logs` (`user_id`, `user_name`, `user_role`, `action`, `target_type`, `target_id`, `details`, `ip_address`) VALUES
(6, 'ThS. Lê Hoàng Hải', 'admin', 'APPROVE_EVENT', 'events', 1, 'Phê duyệt sự kiện Hội thảo Generative AI 2026 của Khoa CNTT', '127.0.0.1'),
(6, 'ThS. Lê Hoàng Hải', 'admin', 'APPROVE_EVENT', 'events', 4, 'Phê duyệt sự kiện Workshop CV của Khoa Kinh tế & QTKD', '127.0.0.1'),
(4, 'Trần Minh Thư', 'organizer', 'CREATE_EVENT', 'events', 6, 'Khởi tạo sự kiện Giải Cờ vua Sinh viên CNTT (Chờ duyệt)', '127.0.0.1');

-- 8. Bảng Thông báo (notifications)
CREATE TABLE IF NOT EXISTS `notifications` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NULL,
    `student_id` VARCHAR(50) NULL,
    `title` VARCHAR(255) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('ticket', 'checkin', 'announcement', 'system', 'approval', 'ban') NOT NULL DEFAULT 'announcement',
    `event_id` INT NULL,
    `ticket_code` VARCHAR(50) NULL,
    `is_read` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `notifications` (`user_id`, `student_id`, `title`, `message`, `type`, `event_id`, `ticket_code`, `is_read`) VALUES
(1, '22010150', 'Đăng ký thành công: Hội thảo Generative AI 2026', 'Mã vé của bạn là HP-EVT-882194. Vui lòng xuất trình mã QR tại Hội trường A1 để được điểm danh và nhận +8 ĐRL.', 'ticket', 1, 'HP-EVT-882194', 1),
(1, '22010150', 'Điểm danh thành công: Hội thảo Generative AI 2026', 'Bạn đã điểm danh thành công lúc 07:52. Hệ thống đã ghi nhận +8 Điểm rèn luyện vào hồ sơ sinh viên của bạn.', 'checkin', 1, 'HP-EVT-882194', 1),
(1, '22010150', 'Đăng ký thành công: Ngày hội Hiến máu Giọt Hồng Đất Cảng 2026', 'Mã vé của bạn là HP-EVT-994123. Bạn được cộng +10 ĐRL sau khi hoàn thành hiến máu.', 'ticket', 2, 'HP-EVT-994123', 0);
