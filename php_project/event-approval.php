<?php
/**
 * PHÊ DUYỆT & CẤM TỔ CHỨC SỰ KIỆN (ADMIN ONLY - RBAC)
 * Ban Thường vụ Đoàn Trường ĐHHP
 */
require_once __DIR__ . '/config/functions.php';

// Chỉ ADMIN mới có quyền duyệt / cấm tổ chức sự kiện
requireAdmin();

$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$action = $_POST['action'] ?? ($_GET['action'] ?? '');
$eventId = (int)($_POST['id'] ?? ($_GET['id'] ?? 0));

if ($eventId <= 0 || empty($action)) {
    setFlash('error', 'Yêu cầu không hợp lệ!');
    header('Location: index.php');
    exit;
}

$stmt = $pdo->prepare("SELECT e.*, d.name as department_name FROM events e LEFT JOIN departments d ON e.department_id = d.id WHERE e.id = :id");
$stmt->execute([':id' => $eventId]);
$event = $stmt->fetch();

if (!$event) {
    setFlash('error', 'Không tìm thấy sự kiện!');
    header('Location: index.php');
    exit;
}

$now = date('Y-m-d H:i:s');
$adminName = "{$currentUser['full_name']} (Admin Đoàn)";

try {
    if ($action === 'approve') {
        // Duyệt sự kiện: PENDING -> APPROVED
        $update = $pdo->prepare("UPDATE events 
                                 SET status = 'approved', approved_by = :by, approved_at = :now 
                                 WHERE id = :id");
        $update->execute([':by' => $adminName, ':now' => $now, ':id' => $eventId]);

        // Gửi thông báo đến người tạo sự kiện (Organizer)
        if (!empty($event['created_by'])) {
            $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, type, event_id) 
                                    VALUES (:uid, :title, :msg, 'approval', :eid)");
            $notif->execute([
                ':uid' => $event['created_by'],
                ':title' => "Sự kiện đã được phê duyệt: {$event['title']}",
                ':msg' => "Ban Thường vụ Đoàn trường đã phê duyệt cho phép mở đăng ký và tổ chức sự kiện vào lúc " . formatDateTimeVN($now),
                ':eid' => $eventId
            ]);
        }

        logAudit((int)$currentUser['id'], $currentUser['full_name'], 'admin', 'APPROVE_EVENT', 'events', $eventId, "Duyệt cho phép tổ chức sự kiện '{$event['title']}' thuộc {$event['department_name']}");
        setFlash('success', "Đã PHÊ DUYỆT cho phép tổ chức sự kiện: {$event['title']}");

    } elseif ($action === 'reject') {
        // Từ chối sự kiện: PENDING -> REJECTED
        $update = $pdo->prepare("UPDATE events SET status = 'rejected' WHERE id = :id");
        $update->execute([':id' => $eventId]);

        if (!empty($event['created_by'])) {
            $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, type, event_id) 
                                    VALUES (:uid, :title, :msg, 'system', :eid)");
            $notif->execute([
                ':uid' => $event['created_by'],
                ':title' => "Sự kiện bị từ chối: {$event['title']}",
                ':msg' => "Kế hoạch tổ chức sự kiện của bạn chưa được Ban Thường vụ Đoàn trường thông qua.",
                ':eid' => $eventId
            ]);
        }

        logAudit((int)$currentUser['id'], $currentUser['full_name'], 'admin', 'REJECT_EVENT', 'events', $eventId, "Từ chối kế hoạch tổ chức sự kiện '{$event['title']}'");
        setFlash('success', "Đã từ chối sự kiện: {$event['title']}");

    } elseif ($action === 'ban') {
        // Cấm tổ chức sự kiện: PENDING / APPROVED -> BANNED
        $banReason = trim($_POST['ban_reason'] ?? '');
        if (empty($banReason)) {
            throw new Exception('Vui lòng nhập lý do cấm tổ chức sự kiện!');
        }

        $update = $pdo->prepare("UPDATE events 
                                 SET status = 'banned', ban_reason = :reason, banned_by = :by, banned_at = :now 
                                 WHERE id = :id");
        $update->execute([
            ':reason' => $banReason,
            ':by' => $adminName,
            ':now' => $now,
            ':id' => $eventId
        ]);

        // Thông báo cho người tạo
        if (!empty($event['created_by'])) {
            $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, type, event_id) 
                                    VALUES (:uid, :title, :msg, 'ban', :eid)");
            $notif->execute([
                ':uid' => $event['created_by'],
                ':title' => "QUYẾT ĐỊNH CẤM TỔ CHỨC: {$event['title']}",
                ':msg' => "Sự kiện đã bị Ban Thường vụ Đoàn trường cấm tổ chức. Lý do: {$banReason}",
                ':eid' => $eventId
            ]);
        }

        logAudit((int)$currentUser['id'], $currentUser['full_name'], 'admin', 'BAN_EVENT', 'events', $eventId, "Cấm tổ chức sự kiện '{$event['title']}'. Lý do: {$banReason}");
        setFlash('success', "Đã ban hành QUYẾT ĐỊNH CẤM TỔ CHỨC sự kiện: {$event['title']}");
    }

} catch (Exception $e) {
    setFlash('error', $e->getMessage());
}

$redirectUrl = $_SERVER['HTTP_REFERER'] ?? 'index.php';
header("Location: {$redirectUrl}");
exit;
