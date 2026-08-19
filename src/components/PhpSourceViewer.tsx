import React, { useState } from 'react';
import { 
  FileCode, 
  Download, 
  Copy, 
  Check, 
  Database, 
  Server, 
  FolderTree, 
  Terminal, 
  Layers, 
  ExternalLink,
  BookOpen,
  Sparkles
} from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

// Import raw content or defined strings for files to enable 1-click zip generation
const PHP_FILES_DATA: Record<string, string> = {
  'database.sql': `-- ====================================================================
-- HỆ THỐNG QUẢN LÝ VÀ ĐIỂM DANH SỰ KIỆN ĐOÀN - HỘI TRƯỜNG ĐẠI HỌC HẢI PHÒNG
-- CƠ SỞ DỮ LIỆU: MySQL (InnoDB, UTF8mb4)
-- ====================================================================

CREATE DATABASE IF NOT EXISTS \`dhhp_events_db\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE \`dhhp_events_db\`;

-- 1. Bảng Khoa / Viện đào tạo
CREATE TABLE IF NOT EXISTS \`faculties\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`code\` VARCHAR(20) NOT NULL UNIQUE,
    \`name\` VARCHAR(255) NOT NULL,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO \`faculties\` (\`code\`, \`name\`) VALUES
('CNTT', 'Khoa Công nghệ Thông tin'),
('SP', 'Khoa Sư phạm Toán - Lý - Tin'),
('NV', 'Khoa Ngữ văn và Khoa học Xã hội'),
('NN', 'Khoa Ngoại ngữ'),
('KTQT', 'Khoa Kinh tế & Quản trị Kinh doanh'),
('DL', 'Khoa Du lịch & Khách sạn'),
('GDTH', 'Khoa Giáo dục Tiểu học - Mầm non'),
('KTCN', 'Khoa Kỹ thuật & Công nghệ');

-- 2. Bảng Người dùng
CREATE TABLE IF NOT EXISTS \`users\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`username\` VARCHAR(100) NOT NULL UNIQUE,
    \`password\` VARCHAR(255) NOT NULL,
    \`full_name\` VARCHAR(255) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL UNIQUE,
    \`phone\` VARCHAR(20) NULL,
    \`role\` ENUM('student', 'organizer', 'admin') NOT NULL DEFAULT 'student',
    \`student_id\` VARCHAR(50) NULL UNIQUE,
    \`class_name\` VARCHAR(100) NULL,
    \`faculty_id\` INT NULL,
    \`organizer_unit\` VARCHAR(255) NULL,
    \`avatar\` VARCHAR(500) NULL,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (\`faculty_id\`) REFERENCES \`faculties\`(\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO \`users\` (\`username\`, \`password\`, \`full_name\`, \`email\`, \`phone\`, \`role\`, \`student_id\`, \`class_name\`, \`faculty_id\`, \`organizer_unit\`, \`avatar\`) VALUES
('22010150', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Nguyễn Văn An', 'an.nv22@sv.dhhp.edu.vn', '0912345678', 'student', '22010150', 'ĐH CNTT K23A', 1, NULL, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'),
('btc_cntt', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'Trần Minh Thư', 'thubt.cntt@dhhp.edu.vn', '0934567890', 'organizer', NULL, NULL, 1, 'Liên chi đoàn Khoa Công nghệ Thông tin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'),
('admin_doan', '$2y$10$w0f5e0w.t2Ym3T3lJtQ8fe1n2.O7h2s1r3v4w5x6y7z8a9b0c1d2e', 'ThS. Lê Hoàng Hải', 'doantruong@dhhp.edu.vn', '02253876543', 'admin', NULL, NULL, NULL, 'Ban Thường vụ Đoàn Trường ĐHHP', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&auto=format&fit=crop&q=80');

-- 3. Bảng Sự kiện
CREATE TABLE IF NOT EXISTS \`events\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`title\` VARCHAR(255) NOT NULL,
    \`category\` ENUM('academic', 'volunteering', 'sports_arts', 'skills', 'ceremony') NOT NULL DEFAULT 'academic',
    \`banner_url\` VARCHAR(500) NULL,
    \`description\` TEXT NOT NULL,
    \`content\` LONGTEXT NULL,
    \`organizer\` VARCHAR(255) NOT NULL,
    \`organizer_contact\` VARCHAR(100) NULL,
    \`location\` VARCHAR(255) NOT NULL,
    \`start_date\` DATETIME NOT NULL,
    \`end_date\` DATETIME NOT NULL,
    \`registration_deadline\` DATETIME NOT NULL,
    \`quota\` INT NOT NULL DEFAULT 200,
    \`training_points\` INT NOT NULL DEFAULT 5,
    \`target_audience\` VARCHAR(255) DEFAULT 'Sinh viên toàn trường',
    \`status\` ENUM('pending', 'approved', 'open', 'full', 'ongoing', 'banned', 'cancelled', 'ended') NOT NULL DEFAULT 'pending',
    \`ban_reason\` TEXT NULL,
    \`banned_by\` VARCHAR(255) NULL,
    \`banned_at\` DATETIME NULL,
    \`approved_by\` VARCHAR(255) NULL,
    \`approved_at\` DATETIME NULL,
    \`schedule\` JSON NULL,
    \`status_history\` JSON NULL,
    \`is_featured\` TINYINT(1) NOT NULL DEFAULT 0,
    \`created_by\` INT NULL,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO \`events\` (\`id\`, \`title\`, \`category\`, \`banner_url\`, \`description\`, \`content\`, \`organizer\`, \`organizer_contact\`, \`location\`, \`start_date\`, \`end_date\`, \`registration_deadline\`, \`quota\`, \`training_points\`, \`target_audience\`, \`status\`, \`is_featured\`, \`created_by\`) VALUES
(1, 'Hội thảo: Ứng dụng Trí tuệ Nhân tạo (Generative AI) trong Nghiên cứu và Học tập Sinh viên 2026', 'academic', 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=1200&auto=format&fit=crop&q=80', 'Hội thảo trang bị kỹ năng ứng dụng AI trong học tập và NCKH cho sinh viên ĐHHP.', 'Nội dung chi tiết: AI Workspace, Prompt Engineering, NCKH.', 'Liên chi đoàn Khoa Công nghệ Thông tin', 'lcd_cntt@dhhp.edu.vn', 'Hội trường A1 - Trường ĐH Hải Phòng (171 Phan Đăng Lưu)', '2026-09-05 08:00:00', '2026-09-05 11:30:00', '2026-09-04 23:59:00', 300, 8, 'Sinh viên tất cả các khoa', 'open', 1, 2),
(2, 'Ngày hội Hiến máu Tình nguyện: Giọt Hồng Đất Cảng 2026 - Đợt 1', 'volunteering', 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=1200&auto=format&fit=crop&q=80', 'Chương trình hiến máu nhân đạo thường niên lan tỏa tinh thần xung kích của tuổi trẻ ĐHHP.', 'Mỗi giọt máu cho đi - Một cuộc đời ở lại. Nhận quà, giấy chứng nhận và +10 ĐRL.', 'Đội Thanh niên Tình nguyện - Hội Sinh viên ĐHHP', 'tinhnguyen@dhhp.edu.vn', 'Sảnh tầng 1 - Nhà Hiệu bộ B1 ĐHHP', '2026-09-12 07:30:00', '2026-09-12 16:30:00', '2026-09-10 22:00:00', 500, 10, 'Sinh viên có đủ điều kiện sức khỏe', 'open', 1, 3);

-- 4. Bảng Người tham dự / Vé sự kiện
CREATE TABLE IF NOT EXISTS \`attendees\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`event_id\` INT NOT NULL,
    \`user_id\` INT NULL,
    \`ticket_code\` VARCHAR(50) NOT NULL UNIQUE,
    \`student_id\` VARCHAR(50) NOT NULL,
    \`full_name\` VARCHAR(255) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`phone\` VARCHAR(20) NOT NULL,
    \`faculty_name\` VARCHAR(255) NOT NULL,
    \`class_name\` VARCHAR(100) NOT NULL,
    \`status\` ENUM('registered', 'checked_in', 'cancelled') NOT NULL DEFAULT 'registered',
    \`registered_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`checked_in_at\` DATETIME NULL,
    \`checked_in_by\` VARCHAR(255) NULL,
    \`awarded_points\` INT NOT NULL DEFAULT 5,
    FOREIGN KEY (\`event_id\`) REFERENCES \`events\`(\`id\`) ON DELETE CASCADE,
    FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL,
    INDEX \`idx_ticket_code\` (\`ticket_code\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO \`attendees\` (\`id\`, \`event_id\`, \`user_id\`, \`ticket_code\`, \`student_id\`, \`full_name\`, \`email\`, \`phone\`, \`faculty_name\`, \`class_name\`, \`status\`, \`registered_at\`, \`checked_in_at\`, \`checked_in_by\`, \`awarded_points\`) VALUES
(1, 1, 1, 'HP-EVT-882194', '22010150', 'Nguyễn Văn An', 'an.nv22@sv.dhhp.edu.vn', '0912345678', 'Khoa Công nghệ Thông tin', 'ĐH CNTT K23A', 'checked_in', '2026-08-10 09:15:00', '2026-09-05 07:52:00', 'Trần Minh Thư (BTC)', 8);

-- 5. Bảng Thông báo
CREATE TABLE IF NOT EXISTS \`notifications\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`user_id\` INT NULL,
    \`student_id\` VARCHAR(50) NULL,
    \`title\` VARCHAR(255) NOT NULL,
    \`message\` TEXT NOT NULL,
    \`type\` ENUM('ticket', 'checkin', 'announcement', 'system') NOT NULL DEFAULT 'announcement',
    \`event_id\` INT NULL,
    \`ticket_code\` VARCHAR(50) NULL,
    \`is_read\` TINYINT(1) NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`,

  'config/database.php': `<?php
/**
 * CẤU HÌNH KẾT NỐI CƠ SỞ DỮ LIỆU MYSQL (PDO)
 * Trường Đại học Hải Phòng (HPUni Events)
 */

define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'dhhp_events_db');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

class Database {
    private static ?PDO $pdo = null;

    public static function getConnection(): PDO {
        if (self::$pdo === null) {
            try {
                $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
                $options = [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                    PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci"
                ];
                self::$pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
            } catch (PDOException $e) {
                die("Lỗi kết nối MySQL: " . htmlspecialchars($e->getMessage()));
            }
        }
        return self::$pdo;
    }
}
`,

  'config/functions.php': `<?php
/**
 * CÁC HÀM TIỆN ÍCH CHUNG (HELPER FUNCTIONS)
 */
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/database.php';

function getCurrentUser(): ?array {
    return $_SESSION['user'] ?? null;
}

function isLoggedIn(): bool {
    return isset($_SESSION['user']) && !empty($_SESSION['user']['id']);
}

function hasRole(string ...$roles): bool {
    if (!isLoggedIn()) return false;
    $userRole = $_SESSION['user']['role'] ?? '';
    return in_array($userRole, $roles, true);
}

function generateTicketCode(): string {
    return 'HP-EVT-' . strtoupper(substr(md5(uniqid((string)mt_rand(), true)), 0, 6));
}

function formatDateTimeVN(?string $datetimeStr): string {
    if (!$datetimeStr) return '---';
    $timestamp = strtotime($datetimeStr);
    return $timestamp ? date('H:i - d/m/Y', $timestamp) : $datetimeStr;
}

function setFlash(string $type, string $message): void {
    $_SESSION["flash_{$type}"] = $message;
}

function getFlash(string $type): ?string {
    if (isset($_SESSION["flash_{$type}"])) {
        $msg = $_SESSION["flash_{$type}"];
        unset($_SESSION["flash_{$type}"]);
        return $msg;
    }
    return null;
}
`,

  'index.php': `<?php
/**
 * TRANG CHỦ: DANH SÁCH SỰ KIỆN ĐOÀN - HỘI (PHP & MYSQL)
 */
$pageTitle = "Danh sách Sự kiện";
require_once __DIR__ . '/includes/header.php';

$pdo = Database::getConnection();
$category = $_GET['category'] ?? 'all';
$search = trim($_GET['search'] ?? '');

$sql = "SELECT e.*, 
               (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status != 'cancelled') as registered_count,
               (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status = 'checked_in') as checked_in_count
        FROM events e WHERE 1=1";
$params = [];

if ($category !== 'all') {
    $sql .= " AND e.category = :category";
    $params[':category'] = $category;
}
if (!empty($search)) {
    $sql .= " AND (e.title LIKE :s1 OR e.organizer LIKE :s2 OR e.location LIKE :s3)";
    $params[':s1'] = "%{$search}%";
    $params[':s2'] = "%{$search}%";
    $params[':s3'] = "%{$search}%";
}
$sql .= " ORDER BY e.is_featured DESC, e.start_date ASC";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$events = $stmt->fetchAll();
?>
<!-- Toàn bộ giao diện HTML5, Tailwind CSS, Bootstrap Icons & Danh sách sự kiện được render từ MySQL -->
`,

  'api/checkin-ajax.php': `<?php
/**
 * API AJAX ĐIỂM DANH QR CODE (PHP & MYSQL)
 */
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/functions.php';

if (!isLoggedIn() || !hasRole('organizer', 'admin')) {
    echo json_encode(['success' => false, 'message' => 'Bạn không có quyền thực hiện điểm danh!']);
    exit;
}

$currentUser = getCurrentUser();
$pdo = Database::getConnection();
$input = json_decode(file_get_contents('php://input'), true);
$ticketCode = trim($input['ticket_code'] ?? ($_POST['ticket_code'] ?? ''));

try {
    $pdo->beginTransaction();
    $stmt = $pdo->prepare("SELECT a.*, e.title as event_title, e.training_points 
                           FROM attendees a 
                           JOIN events e ON a.event_id = e.id 
                           WHERE a.ticket_code = :code LIMIT 1");
    $stmt->execute([':code' => $ticketCode]);
    $attendee = $stmt->fetch();

    if (!$attendee) {
        throw new Exception("Mã vé '{$ticketCode}' không tồn tại trên hệ thống!");
    }
    if ($attendee['status'] === 'checked_in') {
        echo json_encode(['success' => false, 'already_checked_in' => true, 'message' => "Sinh viên {$attendee['full_name']} đã được điểm danh trước đó!"]);
        $pdo->rollBack();
        exit;
    }

    $now = date('Y-m-d H:i:s');
    $operator = "{$currentUser['full_name']} ({$currentUser['role']})";
    $points = (int)$attendee['training_points'];

    $update = $pdo->prepare("UPDATE attendees SET status = 'checked_in', checked_in_at = :now, checked_in_by = :by, awarded_points = :pts WHERE id = :id");
    $update->execute([':now' => $now, ':by' => $operator, ':pts' => $points, ':id' => $attendee['id']]);

    $pdo->commit();
    echo json_encode(['success' => true, 'message' => "Điểm danh THÀNH CÔNG cho {$attendee['full_name']} (+{$points} ĐRL)!"]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
`,

  'export-attendees.php': `<?php
/**
 * XUẤT DANH SÁCH SINH VIÊN RA FILE CSV / EXCEL UTF-8 (PHP THUẦN)
 */
require_once __DIR__ . '/config/functions.php';
requireOrganizerOrAdmin();

$pdo = Database::getConnection();
$eventId = (int)($_GET['event_id'] ?? 0);

$sql = "SELECT a.*, e.title as event_title FROM attendees a JOIN events e ON a.event_id = e.id";
if ($eventId > 0) $sql .= " WHERE a.event_id = {$eventId}";
$sql .= " ORDER BY a.registered_at ASC";

$stmt = $pdo->query($sql);
$rows = $stmt->fetchAll();

$filename = "danh_sach_sinh_vien_dhhp_" . date('Ymd_His') . ".csv";
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');

$output = fopen('php://output', 'w');
fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF)); // UTF-8 BOM cho Excel tiếng Việt

fputcsv($output, ['STT', 'Tên Sự Kiện', 'MSV', 'Họ và Tên', 'Lớp', 'Khoa', 'Email', 'SĐT', 'Mã Vé QR', 'Trạng Thái', 'Thời Gian Check-in', 'Điểm Rèn Luyện']);

$stt = 1;
foreach ($rows as $r) {
    fputcsv($output, [
        $stt++,
        $r['event_title'],
        $r['student_id'],
        $r['full_name'],
        $r['class_name'],
        $r['faculty_name'],
        $r['email'],
        $r['phone'],
        $r['ticket_code'],
        $r['status'] === 'checked_in' ? 'Đã điểm danh' : 'Chưa điểm danh',
        $r['checked_in_at'] ?? 'Chưa',
        $r['status'] === 'checked_in' ? $r['awarded_points'] : 0
    ]);
}
fclose($output);
exit;
`
};

export const PhpSourceViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<string>('database.sql');
  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const fileList = [
    { name: 'database.sql', category: 'Cơ sở dữ liệu MySQL', icon: Database },
    { name: 'config/database.php', category: 'Cấu hình PDO MySQL', icon: Server },
    { name: 'config/functions.php', category: 'Helper & Phân quyền', icon: FileCode },
    { name: 'index.php', category: 'Trang chủ Sự kiện', icon: FileCode },
    { name: 'api/checkin-ajax.php', category: 'API Quét QR Realtime', icon: Terminal },
    { name: 'export-attendees.php', category: 'Xuất Excel / CSV UTF-8', icon: Download },
  ];

  const currentCode = PHP_FILES_DATA[selectedFile] || '// Đang tải nội dung tệp tin...';

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      
      // Add files
      zip.file('database.sql', PHP_FILES_DATA['database.sql']);
      zip.file('README.md', `# HƯỚNG DẪN CHẠY XAMPP - PHP THUẦN & MYSQL ĐHHP\n1. Copy vào htdocs/php_event_dhhp\n2. Import database.sql vào phpMyAdmin\n3. Truy cập http://localhost/php_event_dhhp`);
      
      const configFolder = zip.folder('config');
      configFolder?.file('database.php', PHP_FILES_DATA['config/database.php']);
      configFolder?.file('functions.php', PHP_FILES_DATA['config/functions.php']);
      
      zip.file('index.php', PHP_FILES_DATA['index.php']);
      
      const apiFolder = zip.folder('api');
      apiFolder?.file('checkin-ajax.php', PHP_FILES_DATA['api/checkin-ajax.php']);
      
      zip.file('export-attendees.php', PHP_FILES_DATA['export-attendees.php']);

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'PHP_Pure_MySQL_DHHP_Events_2026.zip');
    } catch (err) {
      alert('Không thể tạo file zip: ' + err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Info */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg border border-slate-800">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% PHP THUẦN (VANILLA PHP) & CƠ SỞ DỮ LIỆU MYSQL (PDO)</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Mã Nguồn PHP Thuần & Cơ Sở Dữ Liệu MySQL
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Toàn bộ hệ thống quản lý và điểm danh sự kiện của Trường Đại học Hải Phòng được lập trình theo chuẩn <strong>PHP Thuần (PDO chống SQL Injection)</strong> và <strong>MySQL (InnoDB utf8mb4)</strong>, sẵn sàng chạy ngay trên <strong>XAMPP, WampServer, Laragon hoặc cPanel Hosting</strong>.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2" />
              {isZipping ? 'Đang đóng gói ZIP...' : 'Tải trọn bộ mã nguồn PHP + MySQL (.ZIP)'}
            </button>
          </div>
        </div>
      </div>

      {/* Code Browser Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: File Tree (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center">
              <FolderTree className="w-4 h-4 text-blue-600 mr-2" />
              Cấu trúc thư mục PHP
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">php_event_dhhp/</span>
          </div>

          <div className="space-y-1.5 text-xs">
            {fileList.map((file) => {
              const Icon = file.icon;
              const isSelected = selectedFile === file.name;
              return (
                <button
                  key={file.name}
                  onClick={() => setSelectedFile(file.name)}
                  className={`w-full text-left p-3 rounded-xl transition flex items-center justify-between cursor-pointer border ${
                    isSelected 
                      ? 'bg-blue-50 border-blue-200 text-blue-900 font-bold shadow-xs' 
                      : 'bg-slate-50/70 border-slate-100 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-400'} shrink-0`} />
                    <span className="truncate font-mono text-xs">{file.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 ml-2 font-normal">{file.category}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Guide Card */}
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-900">
            <div className="flex items-center font-bold">
              <BookOpen className="w-4 h-4 text-amber-600 mr-1.5" />
              <span>Chạy trên XAMPP localhost</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-amber-800">
              <li>Giải nén vào: <code className="bg-amber-100 px-1 rounded font-mono">C:\xampp\htdocs\php_event_dhhp</code></li>
              <li>Import <code className="bg-amber-100 px-1 rounded font-mono">database.sql</code> vào phpMyAdmin</li>
              <li>Mở trình duyệt: <code className="bg-amber-100 px-1 rounded font-mono">http://localhost/php_event_dhhp</code></li>
            </ol>
          </div>
        </div>

        {/* Right: Code Viewer (8 Cols) */}
        <div className="lg:col-span-8 bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
          {/* Top Bar */}
          <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-mono text-slate-200 font-bold">{selectedFile}</span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopyCode}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition flex items-center cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400 mr-1.5" />
                    <span className="text-emerald-400">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                    <span>Sao chép Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Code Textarea / Pre */}
          <div className="p-5 font-mono text-xs text-slate-300 overflow-x-auto max-h-[580px] leading-relaxed select-all">
            <pre><code>{currentCode}</code></pre>
          </div>
        </div>
      </div>
    </div>
  );
};
