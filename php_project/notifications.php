<?php
/**
 * TRUNG TÂM THÔNG BÁO & PHÁT THÔNG TIN ĐOÀN - HỘI (PHP & MYSQL - RBAC)
 * Sinh viên: Nhận thông báo vé QR, điểm danh, quyết định duyệt/cấm
 * BTC / Admin: Gửi thông báo đến sinh viên tham gia
 */
require_once __DIR__ . '/config/functions.php';

requireLogin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

// Xử lý gửi thông báo broadcast từ BTC hoặc Admin
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'send_broadcast') {
    if (validateCsrfToken($_POST['csrf_token'] ?? '')) {
        $title = trim($_POST['title'] ?? '');
        $message = trim($_POST['message'] ?? '');
        $targetEventId = (int)($_POST['target_event_id'] ?? 0);

        if (empty($title) || empty($message)) {
            setFlash('error', 'Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo!');
        } else {
            // Kiểm tra quyền đối với targetEventId nếu là Organizer
            if ($currentUser['role'] === 'organizer' && $targetEventId > 0) {
                assertCanManageEvent($currentUser, $targetEventId);
            }

            // Lấy danh sách người nhận
            if ($targetEventId > 0) {
                $userStmt = $pdo->prepare("SELECT DISTINCT user_id, student_id FROM attendees WHERE event_id = :eid AND user_id IS NOT NULL");
                $userStmt->execute([':eid' => $targetEventId]);
                $recipients = $userStmt->fetchAll();
            } elseif ($currentUser['role'] === 'admin') {
                // Admin gửi toàn trường
                $recipients = $pdo->query("SELECT id as user_id, student_id FROM users WHERE role = 'student'")->fetchAll();
            } else {
                $recipients = [];
            }

            $count = 0;
            $ins = $pdo->prepare("INSERT INTO notifications (user_id, student_id, title, message, type, event_id) 
                                 VALUES (:uid, :sid, :title, :msg, 'announcement', :eid)");
            foreach ($recipients as $r) {
                if (!empty($r['user_id'])) {
                    $ins->execute([
                        ':uid' => $r['user_id'],
                        ':sid' => $r['student_id'],
                        ':title' => $title,
                        ':msg' => $message,
                        ':eid' => $targetEventId > 0 ? $targetEventId : null
                    ]);
                    $count++;
                }
            }

            logAudit((int)$currentUser['id'], $currentUser['full_name'], $currentUser['role'], 'SEND_BROADCAST', 'notifications', $targetEventId ?: null, "Phát thông báo '{$title}' tới {$count} sinh viên");
            setFlash('success', "Đã gửi thông báo thành công tới {$count} sinh viên!");
            header('Location: notifications.php');
            exit;
        }
    }
}

// Đánh dấu đã đọc tất cả
if (isset($_GET['action']) && $_GET['action'] === 'mark_read') {
    $stmt = $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = :uid");
    $stmt->execute([':uid' => $currentUser['id']]);
    setFlash('success', 'Đã đánh dấu tất cả thông báo là đã đọc');
    header('Location: notifications.php');
    exit;
}

// Lấy danh sách thông báo của người dùng hiện tại
$stmt = $pdo->prepare("SELECT n.*, e.title as event_title 
                       FROM notifications n
                       LEFT JOIN events e ON n.event_id = e.id
                       WHERE n.user_id = :uid OR (n.student_id IS NOT NULL AND n.student_id = :sid)
                       ORDER BY n.created_at DESC");
$stmt->execute([
    ':uid' => $currentUser['id'],
    ':sid' => $currentUser['student_id'] ?? ''
]);
$notifications = $stmt->fetchAll();

// Lấy danh sách sự kiện cho form broadcast
$broadcastEvents = [];
if ($currentUser['role'] === 'organizer') {
    $beStmt = $pdo->prepare("SELECT id, title FROM events WHERE department_id = :dept ORDER BY id DESC");
    $beStmt->execute([':dept' => $currentUser['department_id']]);
    $broadcastEvents = $beStmt->fetchAll();
} elseif ($currentUser['role'] === 'admin') {
    $broadcastEvents = $pdo->query("SELECT id, title FROM events ORDER BY id DESC")->fetchAll();
}

$pageTitle = "Trung tâm Thông báo";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-4xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Broadcast Form for Organizer & Admin -->
    <?php if (in_array($currentUser['role'], ['organizer', 'admin'])): ?>
        <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs space-y-4">
            <div class="flex items-center space-x-2 text-xs font-bold text-sky-700 uppercase tracking-wider">
                <i class="fa-solid fa-bullhorn text-sky-600"></i>
                <span>Phát Thông Báo / Email Mô Phỏng Tới Sinh Viên</span>
            </div>

            <form method="POST" action="notifications.php" class="space-y-4 text-xs">
                <input type="hidden" name="action" value="send_broadcast">
                <?= csrfInput() ?>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block font-bold text-slate-700 mb-1">Gửi tới đối tượng</label>
                        <select name="target_event_id" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                            <?php if ($currentUser['role'] === 'admin'): ?>
                                <option value="0">--- Toàn bộ sinh viên trong trường ---</option>
                            <?php endif; ?>
                            <?php foreach ($broadcastEvents as $be): ?>
                                <option value="<?= $be['id'] ?>">
                                    Sinh viên đăng ký: <?= htmlspecialchars($be['title']) ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div>
                        <label class="block font-bold text-slate-700 mb-1">Tiêu đề thông báo *</label>
                        <input type="text" name="title" required placeholder="VD: Nhắc nhở thời gian & trang phục tham dự" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                    </div>
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1">Nội dung chi tiết thông báo *</label>
                    <textarea name="message" required rows="3" placeholder="Nhập nội dung cần truyền tải đến sinh viên..." class="w-full p-3 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none"></textarea>
                </div>

                <div class="flex justify-end">
                    <button type="submit" class="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition flex items-center">
                        <i class="fa-solid fa-paper-plane mr-2"></i> Gửi thông báo ngay
                    </button>
                </div>
            </form>
        </div>
    <?php endif; ?>

    <!-- User Notifications List -->
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-xs space-y-6">
        <div class="flex items-center justify-between">
            <div>
                <h1 class="text-xl font-extrabold text-slate-900">Thông Báo Của Bạn</h1>
                <p class="text-xs text-slate-500 mt-0.5">Lịch sử nhận mã vé điện tử, kết quả điểm danh và các chỉ đạo từ Đoàn trường</p>
            </div>
            <?php if (!empty($notifications)): ?>
                <a href="notifications.php?action=mark_read" class="px-3 py-1.5 bg-slate-100 hover:bg-sky-50 text-sky-700 text-xs font-semibold rounded-xl transition">
                    <i class="fa-solid fa-check-double mr-1"></i> Đã đọc tất cả
                </a>
            <?php endif; ?>
        </div>

        <div class="divide-y divide-slate-100">
            <?php if (empty($notifications)): ?>
                <div class="text-center py-12 text-slate-400 text-xs space-y-2">
                    <i class="fa-regular fa-bell-slash text-3xl text-slate-300"></i>
                    <p>Bạn chưa có thông báo nào.</p>
                </div>
            <?php else: ?>
                <?php foreach ($notifications as $n): 
                    $isTicket = $n['type'] === 'ticket';
                    $isCheckin = $n['type'] === 'checkin';
                    $isBan = $n['type'] === 'ban';
                    $isApproval = $n['type'] === 'approval';
                ?>
                    <div class="py-4 flex items-start space-x-3.5 <?= $n['is_read'] ? 'opacity-80' : 'bg-sky-50/40 p-3 rounded-2xl' ?>">
                        <div class="w-9 h-9 rounded-xl <?= $isCheckin ? 'bg-emerald-100 text-emerald-700' : ($isTicket ? 'bg-sky-100 text-sky-700' : ($isBan ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700')) ?> flex items-center justify-center text-sm shrink-0 font-bold">
                            <i class="fa-solid <?= $isCheckin ? 'fa-circle-check' : ($isTicket ? 'fa-ticket' : ($isBan ? 'fa-ban' : 'fa-bullhorn')) ?>"></i>
                        </div>
                        <div class="flex-1 space-y-1 text-xs">
                            <div class="flex items-center justify-between">
                                <strong class="text-slate-900"><?= htmlspecialchars($n['title']) ?></strong>
                                <span class="text-[11px] text-slate-400"><?= formatDateTimeVN($n['created_at']) ?></span>
                            </div>
                            <p class="text-slate-600 leading-relaxed"><?= nl2br(htmlspecialchars($n['message'])) ?></p>
                            <?php if (!empty($n['ticket_code'])): ?>
                                <div class="pt-1">
                                    <a href="my-tickets.php" class="inline-flex items-center text-sky-600 font-bold hover:underline text-[11px]">
                                        <i class="fa-solid fa-qrcode mr-1"></i> Xem vé QR trong Ví của bạn
                                    </a>
                                </div>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>
    </div>
</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
