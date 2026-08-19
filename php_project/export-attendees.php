<?php
/**
 * XUẤT DANH SÁCH SINH VIÊN THAM DỰ RA FILE CSV (PHP & MYSQL - RBAC ISOLATION)
 * Hỗ trợ chuẩn UTF-8 BOM cho Microsoft Excel tiếng Việt
 */
require_once __DIR__ . '/config/functions.php';

requireOrganizerOrAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$eventId = (int)($_GET['event_id'] ?? 0);
$departmentId = (int)($_GET['department_id'] ?? 0);
$statusFilter = $_GET['status'] ?? 'all';
$search = trim($_GET['search'] ?? '');

// RBAC: Nếu là Organizer thì bắt buộc kiểm tra quyền sở hữu
if ($eventId > 0 && $currentUser['role'] === 'organizer') {
    assertCanManageEvent($currentUser, $eventId);
}

$sql = "SELECT a.ticket_code, a.student_id, a.full_name, a.class_name, a.faculty_name,
               a.email, a.phone, a.status, a.registered_at, a.checked_in_at, a.checked_in_by,
               a.awarded_points, e.title as event_title, d.name as department_name
        FROM attendees a 
        JOIN events e ON a.event_id = e.id 
        LEFT JOIN departments d ON e.department_id = d.id 
        WHERE 1=1";
$params = [];

if ($currentUser['role'] === 'organizer') {
    $sql .= " AND e.department_id = :my_dept";
    $params[':my_dept'] = (int)$currentUser['department_id'];
} elseif ($currentUser['role'] === 'admin' && $departmentId > 0) {
    $sql .= " AND e.department_id = :dept_filter";
    $params[':dept_filter'] = $departmentId;
}

if ($eventId > 0) {
    $sql .= " AND a.event_id = :eid";
    $params[':eid'] = $eventId;
}

if ($statusFilter !== 'all') {
    $sql .= " AND a.status = :status";
    $params[':status'] = $statusFilter;
}

if (!empty($search)) {
    $sql .= " AND (a.full_name LIKE :s1 OR a.student_id LIKE :s2 OR a.ticket_code LIKE :s3)";
    $params[':s1'] = "%{$search}%";
    $params[':s2'] = "%{$search}%";
    $params[':s3'] = "%{$search}%";
}

$sql .= " ORDER BY a.id DESC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

// Tên file export
$filename = "Danh_sach_tham_du_DHHP_" . date('Ymd_His') . ".csv";

header('Content-Type: text/csv; charset=UTF-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Pragma: no-cache');
header('Expires: 0');

// Ghi UTF-8 BOM cho Excel tiếng Việt
echo "\xEF\xBB\xBF";

$output = fopen('php://output', 'w');

// Tiêu đề cột
fputcsv($output, [
    'STT',
    'Mã Vé',
    'Mã Sinh Viên',
    'Họ và Tên',
    'Lớp',
    'Khoa Trực Thuộc',
    'Email',
    'Số Điện Thoại',
    'Tên Sự Kiện',
    'Đơn Vị Phụ Trách',
    'Trạng Thái',
    'Thời Gian Đăng Ký',
    'Thời Gian Check-in',
    'Cán Bộ Điểm Danh',
    'Điểm Rèn Luyện (+ĐRL)'
]);

$stt = 1;
foreach ($rows as $row) {
    $statusText = 'Chưa điểm danh';
    if ($row['status'] === 'checked_in') $statusText = 'Đã có mặt điểm danh';
    elseif ($row['status'] === 'cancelled') $statusText = 'Đã hủy vé';

    fputcsv($output, [
        $stt++,
        $row['ticket_code'],
        $row['student_id'],
        $row['full_name'],
        $row['class_name'],
        $row['faculty_name'],
        $row['email'],
        $row['phone'],
        $row['event_title'],
        $row['department_name'],
        $statusText,
        $row['registered_at'],
        $row['checked_in_at'] ?? '---',
        $row['checked_in_by'] ?? '---',
        $row['status'] === 'checked_in' ? $row['awarded_points'] : 0
    ]);
}

fclose($output);
exit;
