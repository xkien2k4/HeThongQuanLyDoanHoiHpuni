<?php
/**
 * XỬ LÝ ĐĂNG KÝ VÉ THAM DỰ SỰ KIỆN (PHP & MYSQL)
 */
require_once __DIR__ . '/config/functions.php';

requireLogin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.php');
    exit;
}

$currentUser = getCurrentUser();
$eventId = (int)($_POST['event_id'] ?? 0);
$fullName = trim($_POST['full_name'] ?? '');
$studentId = trim($_POST['student_id'] ?? '');
$facultyName = trim($_POST['faculty_name'] ?? '');
$className = trim($_POST['class_name'] ?? '');
$email = trim($_POST['email'] ?? '');
$phone = trim($_POST['phone'] ?? '');

$pdo = Database::getConnection();

try {
    $pdo->beginTransaction();

    // 1. Kiểm tra sự kiện tồn tại & chỉ tiêu
    $stmt = $pdo->prepare("SELECT * FROM events WHERE id = :id FOR UPDATE");
    $stmt->execute([':id' => $eventId]);
    $event = $stmt->fetch();

    if (!$event) {
        throw new Exception('Sự kiện không tồn tại!');
    }

    // 2. Kiểm tra đã đăng ký chưa
    $checkStmt = $pdo->prepare("SELECT id FROM attendees WHERE event_id = :eid AND (user_id = :uid OR student_id = :sid OR email = :email) AND status != 'cancelled' LIMIT 1");
    $checkStmt->execute([
        ':eid' => $eventId,
        ':uid' => $currentUser['id'],
        ':sid' => $studentId,
        ':email' => $email
    ]);

    if ($checkStmt->fetch()) {
        throw new Exception('Bạn đã đăng ký tham gia sự kiện này rồi!');
    }

    // 3. Đếm số lượng đăng ký hiện tại
    $countStmt = $pdo->prepare("SELECT COUNT(*) as total FROM attendees WHERE event_id = :eid AND status != 'cancelled'");
    $countStmt->execute([':eid' => $eventId]);
    $totalReg = (int)$countStmt->fetch()['total'];

    if ($totalReg >= $event['quota']) {
        throw new Exception('Sự kiện đã đủ số lượng đăng ký!');
    }

    // 4. Sinh mã vé ngẫu nhiên duy nhất
    $ticketCode = generateTicketCode();

    // 5. Chèn vé vào bảng attendees
    $insertAttendee = $pdo->prepare("INSERT INTO attendees (event_id, user_id, ticket_code, student_id, full_name, email, phone, faculty_name, class_name, status, awarded_points) 
                                     VALUES (:eid, :uid, :tcode, :sid, :name, :email, :phone, :faculty, :cls, 'registered', :points)");
    $insertAttendee->execute([
        ':eid' => $eventId,
        ':uid' => $currentUser['id'],
        ':tcode' => $ticketCode,
        ':sid' => $studentId,
        ':name' => $fullName,
        ':email' => $email,
        ':phone' => $phone,
        ':faculty' => $facultyName,
        ':cls' => $className,
        ':points' => $event['training_points']
    ]);

    // 6. Cập nhật trạng thái sự kiện nếu đầy
    if ($totalReg + 1 >= $event['quota']) {
        $updateEvt = $pdo->prepare("UPDATE events SET status = 'full' WHERE id = :id");
        $updateEvt->execute([':id' => $eventId]);
    }

    // 7. Tạo thông báo trong hệ thống
    $insertNotif = $pdo->prepare("INSERT INTO notifications (user_id, student_id, title, message, type, event_id, ticket_code, is_read) 
                                 VALUES (:uid, :sid, :title, :msg, 'ticket', :eid, :tcode, 0)");
    $insertNotif->execute([
        ':uid' => $currentUser['id'],
        ':sid' => $studentId,
        ':title' => "Đăng ký thành công: " . $event['title'],
        ':msg' => "Mã vé của bạn là {$ticketCode}. Hãy xuất trình mã QR tại bàn tiếp đón để nhận +{$event['training_points']} Điểm rèn luyện.",
        ':eid' => $eventId,
        ':tcode' => $ticketCode
    ]);

    $pdo->commit();

    setFlash('success', "Đăng ký thành công sự kiện: {$event['title']}! Mã vé QR của bạn là {$ticketCode}");
    header('Location: my-tickets.php');
    exit;

} catch (Exception $e) {
    $pdo->rollBack();
    setFlash('error', $e->getMessage());
    header("Location: event-detail.php?id={$eventId}");
    exit;
}
