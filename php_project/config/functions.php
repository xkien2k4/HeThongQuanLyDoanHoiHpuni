<?php
/**
 * CÁC HÀM TIỆN ÍCH CHUNG & XÁC THỰC PHÂN QUYỀN (RBAC) - HPUNI EVENTS
 * Pure PHP + PDO MySQL Prepared Statements
 * Tuân thủ bảo mật 3 vai trò: STUDENT, ORGANIZER (Khoa/Đơn vị), ADMIN (Toàn trường)
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once __DIR__ . '/database.php';

// Base URL helper
function getBaseUrl(): string {
    $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https://" : "http://";
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $script = dirname($_SERVER['SCRIPT_NAME'] ?? '');
    return rtrim($protocol . $host . $script, '/\\');
}

// Lấy thông tin user hiện tại đang đăng nhập
function getCurrentUser(): ?array {
    return $_SESSION['user'] ?? null;
}

// Kiểm tra đã đăng nhập chưa
function isLoggedIn(): bool {
    return isset($_SESSION['user']) && !empty($_SESSION['user']['id']);
}

// Kiểm tra vai trò
function hasRole(string ...$roles): bool {
    if (!isLoggedIn()) return false;
    $userRole = $_SESSION['user']['role'] ?? '';
    return in_array($userRole, $roles, true);
}

// Bắt buộc đăng nhập
function requireLogin(): void {
    if (!isLoggedIn()) {
        $_SESSION['flash_error'] = 'Vui lòng đăng nhập để tiếp tục!';
        header('Location: auth/login.php');
        exit;
    }
}

// Bắt buộc quyền cụ thể
function requireRole(string ...$roles): void {
    requireLogin();
    if (!hasRole(...$roles)) {
        http_response_code(403);
        echo "<!DOCTYPE html><html lang='vi'><head><meta charset='UTF-8'><title>403 Forbidden</title><script src='https://cdn.tailwindcss.com'></script></head><body class='bg-slate-50 flex items-center justify-center min-h-screen p-4'><div class='max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4'><div class='w-14 h-14 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold'>403</div><h1 class='text-xl font-bold text-slate-900'>Không Có Quyền Truy Cập</h1><p class='text-xs text-slate-500'>Tài khoản của bạn không có thẩm quyền thực hiện thao tác này trong hệ thống ĐHHP.</p><a href='index.php' class='inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700'>Quay lại Trang chủ</a></div></body></html>";
        exit;
    }
}

// Bắt buộc quyền Admin
function requireAdmin(): void {
    requireRole('admin');
}

// Bắt buộc quyền BTC hoặc Admin
function requireOrganizerOrAdmin(): void {
    requireRole('organizer', 'admin');
}

/**
 * KIỂM TRA QUYỀN QUẢN LÝ SỰ KIỆN THEO ĐƠN VỊ (DATA ISOLATION RBAC)
 * ADMIN: Toàn quyền với mọi sự kiện
 * ORGANIZER: Chỉ quản lý sự kiện có event.department_id === user.department_id
 * STUDENT: Không có quyền quản lý sự kiện
 */
function canManageEvent(?array $user, ?array $event): bool {
    if (!$user || !$event) return false;
    
    if ($user['role'] === 'admin') {
        return true;
    }
    
    if ($user['role'] === 'organizer') {
        $userDeptId = (int)($user['department_id'] ?? 0);
        $eventDeptId = (int)($event['department_id'] ?? 0);
        return $userDeptId > 0 && $userDeptId === $eventDeptId;
    }
    
    return false;
}

/**
 * XÁC THỰC BẮT BUỘC QUYỀN QUẢN LÝ SỰ KIỆN Ở MỨC BACKEND
 * Chặn truy cập trái phép bằng URL manipulation (HTTP 403)
 */
function assertCanManageEvent(array $user, int $eventId): array {
    $pdo = Database::getConnection();
    $stmt = $pdo->prepare("SELECT e.*, d.name as department_name 
                           FROM events e 
                           LEFT JOIN departments d ON e.department_id = d.id 
                           WHERE e.id = :id");
    $stmt->execute([':id' => $eventId]);
    $event = $stmt->fetch();

    if (!$event) {
        http_response_code(404);
        echo "<!DOCTYPE html><html lang='vi'><head><meta charset='UTF-8'><title>404 Not Found</title><script src='https://cdn.tailwindcss.com'></script></head><body class='bg-slate-50 flex items-center justify-center min-h-screen p-4'><div class='max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4'><div class='w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold'>404</div><h1 class='text-xl font-bold text-slate-900'>Sự kiện Không Tồn Tại</h1><p class='text-xs text-slate-500'>Không tìm thấy sự kiện có mã ID #{$eventId} trong cơ sở dữ liệu.</p><a href='index.php' class='inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold'>Quay lại</a></div></body></html>";
        exit;
    }

    if (!canManageEvent($user, $event)) {
        http_response_code(403);
        echo "<!DOCTYPE html><html lang='vi'><head><meta charset='UTF-8'><title>403 Forbidden</title><script src='https://cdn.tailwindcss.com'></script></head><body class='bg-slate-50 flex items-center justify-center min-h-screen p-4'><div class='max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4'><div class='w-14 h-14 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold'>403</div><h1 class='text-xl font-bold text-slate-900'>Từ Chối Truy Cập (Data Isolation)</h1><p class='text-xs text-slate-600'>Bạn là cán bộ phụ trách đơn vị <strong>" . htmlspecialchars($user['organizer_unit'] ?? 'Khoa của bạn') . "</strong>. Sự kiện #{$eventId} thuộc quyền quản lý của đơn vị khác (<strong>" . htmlspecialchars($event['department_name'] ?? 'Đơn vị khác') . "</strong>).</p><div class='p-3 bg-amber-50 rounded-xl text-[11px] text-amber-800 border border-amber-200'>Hệ thống bảo vệ phân quyền nghiêm ngặt theo chính sách RBAC Đoàn - Hội ĐHHP.</div><a href='index.php' class='inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700'>Quay về Sự kiện của tôi</a></div></body></html>";
        exit;
    }

    return $event;
}

// Ghi nhật ký hệ thống (Audit Log)
function logAudit(int $userId, string $userName, string $userRole, string $action, string $targetType, ?int $targetId, string $details): void {
    try {
        $pdo = Database::getConnection();
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        $stmt = $pdo->prepare("INSERT INTO audit_logs (user_id, user_name, user_role, action, target_type, target_id, details, ip_address) 
                               VALUES (:uid, :uname, :urole, :act, :ttype, :tid, :details, :ip)");
        $stmt->execute([
            ':uid' => $userId,
            ':uname' => $userName,
            ':urole' => $userRole,
            ':act' => $action,
            ':ttype' => $targetType,
            ':tid' => $targetId,
            ':details' => $details,
            ':ip' => $ip
        ]);
    } catch (Exception $e) {
        // Silently skip if table is busy
    }
}

// CSRF Protection Helpers
function generateCsrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function validateCsrfToken(?string $token): bool {
    if (empty($token) || empty($_SESSION['csrf_token'])) {
        return false;
    }
    return hash_equals($_SESSION['csrf_token'], $token);
}

function csrfInput(): string {
    $token = generateCsrfToken();
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars($token) . '">';
}

// Sinh mã vé ngẫu nhiên duy nhất: HP-EVT-XXXXXX
function generateTicketCode(): string {
    return 'HP-EVT-' . strtoupper(substr(md5(uniqid((string)mt_rand(), true)), 0, 6));
}

// Định dạng ngày giờ chuẩn tiếng Việt
function formatDateTimeVN(?string $datetimeStr): string {
    if (!$datetimeStr) return '---';
    $timestamp = strtotime($datetimeStr);
    if (!$timestamp) return $datetimeStr;
    return date('H:i - d/m/Y', $timestamp);
}

function formatDateVN(?string $datetimeStr): string {
    if (!$datetimeStr) return '---';
    $timestamp = strtotime($datetimeStr);
    if (!$timestamp) return $datetimeStr;
    return date('d/m/Y', $timestamp);
}

// Category Badge
function getCategoryLabel(string $cat): array {
    switch ($cat) {
        case 'academic':
            return ['name' => 'Học thuật & AI', 'class' => 'badge-academic', 'color' => '#2563eb'];
        case 'volunteering':
            return ['name' => 'Tình nguyện & Hiến máu', 'class' => 'badge-volunteer', 'color' => '#dc2626'];
        case 'sports_arts':
            return ['name' => 'Văn nghệ - Thể thao', 'class' => 'badge-sports', 'color' => '#ea580c'];
        case 'skills':
            return ['name' => 'Kỹ năng & Hướng nghiệp', 'class' => 'badge-skills', 'color' => '#059669'];
        case 'ceremony':
            return ['name' => 'Đại hội & Tọa đàm', 'class' => 'badge-ceremony', 'color' => '#7c3aed'];
        default:
            return ['name' => 'Sự kiện Đoàn', 'class' => 'badge-default', 'color' => '#475569'];
    }
}

// Trạng thái phê duyệt / Sự kiện
function getEventStatusBadge(string $status, ?string $banReason = null): array {
    switch ($status) {
        case 'approved':
        case 'open':
            return ['text' => 'Đã duyệt / Đang mở', 'bg' => 'bg-emerald-50 text-emerald-700 border-emerald-200', 'icon' => 'fa-circle-check'];
        case 'pending':
            return ['text' => 'Chờ Admin duyệt', 'bg' => 'bg-amber-50 text-amber-700 border-amber-200', 'icon' => 'fa-hourglass-half'];
        case 'rejected':
            return ['text' => 'Bị từ chối', 'bg' => 'bg-rose-50 text-rose-700 border-rose-200', 'icon' => 'fa-circle-xmark'];
        case 'banned':
            return ['text' => 'Bị cấm tổ chức', 'bg' => 'bg-red-100 text-red-800 border-red-300 font-bold', 'icon' => 'fa-ban'];
        case 'full':
            return ['text' => 'Đã hết chỗ (Full)', 'bg' => 'bg-indigo-50 text-indigo-700 border-indigo-200', 'icon' => 'fa-user-check'];
        case 'ongoing':
            return ['text' => 'Đang diễn ra', 'bg' => 'bg-sky-50 text-sky-700 border-sky-200', 'icon' => 'fa-bolt'];
        case 'completed':
        case 'closed':
            return ['text' => 'Đã kết thúc', 'bg' => 'bg-slate-100 text-slate-700 border-slate-200', 'icon' => 'fa-flag-checkered'];
        default:
            return ['text' => $status, 'bg' => 'bg-slate-50 text-slate-700 border-slate-200', 'icon' => 'fa-circle-info'];
    }
}

// Flash Message helper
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

// Lấy tổng điểm rèn luyện tích lũy của sinh viên
function getStudentTotalTrainingPoints(int $userId): int {
    $pdo = Database::getConnection();
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(awarded_points), 0) as total 
                           FROM attendees 
                           WHERE user_id = :uid AND status = 'checked_in'");
    $stmt->execute([':uid' => $userId]);
    $row = $stmt->fetch();
    return (int)($row['total'] ?? 0);
}

// Lấy số lượng thông báo chưa đọc
function getUnreadNotificationsCount(int $userId): int {
    $pdo = Database::getConnection();
    $stmt = $pdo->prepare("SELECT COUNT(*) as unread FROM notifications WHERE user_id = :uid AND is_read = 0");
    $stmt->execute([':uid' => $userId]);
    $row = $stmt->fetch();
    return (int)($row['unread'] ?? 0);
}
