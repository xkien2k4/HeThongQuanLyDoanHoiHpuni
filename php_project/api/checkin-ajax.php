<?php
/**
 * API AJAX ĐIỂM DANH QR CODE (PHP & MYSQL - RBAC ISOLATION)
 * Kiểm tra phân quyền sở hữu đơn vị (department_id) trước khi ghi nhận điểm danh
 */
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/functions.php';

if (!isLoggedIn() || !hasRole('organizer', 'admin')) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Lỗi phân quyền: Bạn không có quyền thực hiện điểm danh!']);
    exit;
}

$currentUser = getCurrentUser();
$pdo = Database::getConnection();

// Hỗ trợ cả JSON body (quét QR camera) và POST Form (điểm danh thủ công)
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (strpos($contentType, 'application/json') !== false) {
    $input = json_decode(file_get_contents('php://input'), true);
} else {
    $input = $_POST;
}

$action = $input['action'] ?? 'qr_checkin';
$ticketCode = trim($input['ticket_code'] ?? '');
$attendeeId = (int)($input['attendee_id'] ?? 0);
$eventId = (int)($input['event_id'] ?? 0);

try {
    $pdo->beginTransaction();

    if ($action === 'manual_checkin') {
        if ($attendeeId <= 0) {
            throw new Exception("Mã định danh người tham dự không hợp lệ!");
        }
        $stmt = $pdo->prepare("SELECT a.*, e.title as event_title, e.training_points, e.department_id, d.name as department_name 
                               FROM attendees a 
                               JOIN events e ON a.event_id = e.id 
                               LEFT JOIN departments d ON e.department_id = d.id 
                               WHERE a.id = :id LIMIT 1");
        $stmt->execute([':id' => $attendeeId]);
        $attendee = $stmt->fetch();
    } else {
        if (empty($ticketCode)) {
            throw new Exception("Vui lòng cung cấp mã vé hoặc quét mã QR!");
        }
        $stmt = $pdo->prepare("SELECT a.*, e.title as event_title, e.training_points, e.department_id, d.name as department_name 
                               FROM attendees a 
                               JOIN events e ON a.event_id = e.id 
                               LEFT JOIN departments d ON e.department_id = d.id 
                               WHERE a.ticket_code = :code OR a.student_id = :code2 LIMIT 1");
        $stmt->execute([':code' => $ticketCode, ':code2' => $ticketCode]);
        $attendee = $stmt->fetch();
    }

    if (!$attendee) {
        throw new Exception("Không tìm thấy thông tin vé hoặc sinh viên trên hệ thống ĐHHP!");
    }

    // RBAC DATA ISOLATION: KIỂM TRA QUYỀN SỞ HỮU ĐƠN VỊ CỦA ORGANIZER
    if ($currentUser['role'] === 'organizer') {
        $userDept = (int)($currentUser['department_id'] ?? 0);
        $eventDept = (int)($attendee['department_id'] ?? 0);
        if ($userDept !== $eventDept) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => "TỪ CHỐI (RBAC 403): Bạn là cán bộ của {$currentUser['organizer_unit']}. Không có quyền điểm danh cho sự kiện thuộc {$attendee['department_name']}!"
            ]);
            $pdo->rollBack();
            exit;
        }
    }

    // Nếu có chọn eventId cụ thể mà vé không khớp sự kiện
    if ($eventId > 0 && (int)$attendee['event_id'] !== $eventId) {
        throw new Exception("Mã vé này thuộc sự kiện '{$attendee['event_title']}', không khớp sự kiện đang chọn quét!");
    }

    // Kiểm tra đã check-in chưa
    if ($attendee['status'] === 'checked_in') {
        $checkedTime = formatDateTimeVN($attendee['checked_in_at']);
        $checkedBy = $attendee['checked_in_by'] ?? 'Ban Tổ Chức';
        echo json_encode([
            'success' => false,
            'already_checked_in' => true,
            'message' => "CẢNH BÁO: Sinh viên {$attendee['full_name']} (MSV: {$attendee['student_id']}) đã được điểm danh trước đó lúc {$checkedTime} bởi {$checkedBy}!",
            'attendee' => $attendee
        ]);
        $pdo->rollBack();
        exit;
    }

    // Ghi nhận điểm danh
    $now = date('Y-m-d H:i:s');
    $operatorName = "{$currentUser['full_name']} (" . ($currentUser['role'] === 'admin' ? 'Admin Đoàn' : 'BTC Khoa') . ")";
    $awardedPoints = (int)$attendee['training_points'];

    $updateStmt = $pdo->prepare("UPDATE attendees 
                                 SET status = 'checked_in', checked_in_at = :now, checked_in_by = :by, awarded_points = :pts 
                                 WHERE id = :id");
    $updateStmt->execute([
        ':now' => $now,
        ':by' => $operatorName,
        ':pts' => $awardedPoints,
        ':id' => $attendee['id']
    ]);

    // Ghi log vào bảng checkins
    $chkLog = $pdo->prepare("INSERT INTO checkins (event_id, registration_id, checked_in_by, checkin_time, status) 
                             VALUES (:eid, :rid, :by, :now, 'success')");
    $chkLog->execute([
        ':eid' => $attendee['event_id'],
        ':rid' => $attendee['id'],
        ':by' => $operatorName,
        ':now' => $now
    ]);

    // Gửi thông báo đến sinh viên
    $notifStmt = $pdo->prepare("INSERT INTO notifications (user_id, student_id, title, message, type, event_id, ticket_code) 
                                VALUES (:uid, :sid, :title, :msg, 'checkin', :eid, :tcode)");
    $notifStmt->execute([
        ':uid' => $attendee['user_id'],
        ':sid' => $attendee['student_id'],
        ':title' => "Điểm danh thành công: {$attendee['event_title']}",
        ':msg' => "Bạn đã được điểm danh thành công lúc " . date('H:i d/m/Y') . ". Hệ thống ghi nhận +{$awardedPoints} Điểm rèn luyện.",
        ':eid' => $attendee['event_id'],
        ':tcode' => $attendee['ticket_code']
    ]);

    logAudit((int)$currentUser['id'], $currentUser['full_name'], $currentUser['role'], 'CHECKIN_ATTENDEE', 'attendees', (int)$attendee['id'], "Điểm danh thành công cho sinh viên {$attendee['full_name']} (MSV: {$attendee['student_id']})");

    $pdo->commit();

    $attendee['status'] = 'checked_in';
    $attendee['checked_in_at'] = $now;
    $attendee['checked_in_by'] = $operatorName;

    if ($action === 'manual_checkin' && empty($_SERVER['HTTP_X_REQUESTED_WITH'])) {
        setFlash('success', "Điểm danh thành công cho {$attendee['full_name']}! (+{$awardedPoints} ĐRL)");
        $ref = $_SERVER['HTTP_REFERER'] ?? '../attendees.php';
        header("Location: {$ref}");
        exit;
    }

    echo json_encode([
        'success' => true,
        'message' => "Điểm danh THÀNH CÔNG cho sinh viên {$attendee['full_name']} (MSV: {$attendee['student_id']})! Đã ghi nhận +{$awardedPoints} ĐRL.",
        'attendee' => $attendee
    ]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($action === 'manual_checkin' && empty($_SERVER['HTTP_X_REQUESTED_WITH'])) {
        setFlash('error', $e->getMessage());
        $ref = $_SERVER['HTTP_REFERER'] ?? '../attendees.php';
        header("Location: {$ref}");
        exit;
    }
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
