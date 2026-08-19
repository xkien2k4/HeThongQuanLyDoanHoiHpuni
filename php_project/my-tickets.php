<?php
/**
 * TRANG VÍ VÉ ĐIỆN TỬ & ĐIỂM RÈN LUYỆN (PHP & MYSQL - RBAC)
 * Dành cho Sinh viên (STUDENT) theo dõi vé và lịch sử tích lũy +ĐRL
 */
$pageTitle = "Vé của tôi & Điểm Rèn Luyện";
require_once __DIR__ . '/includes/header.php';

requireLogin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

// Lấy danh sách vé của sinh viên
$stmt = $pdo->prepare("SELECT a.*, e.title as event_title, e.banner_url, e.start_date, e.end_date, e.location, e.organizer, e.training_points, e.category, d.name as department_name
                       FROM attendees a
                       JOIN events e ON a.event_id = e.id
                       LEFT JOIN departments d ON e.department_id = d.id
                       WHERE a.user_id = :uid OR (a.student_id IS NOT NULL AND a.student_id = :sid)
                       ORDER BY a.registered_at DESC");
$stmt->execute([
    ':uid' => $currentUser['id'],
    ':sid' => $currentUser['student_id'] ?? ''
]);
$tickets = $stmt->fetchAll();

$totalEarnedPoints = 0;
$checkedInCount = 0;
foreach ($tickets as $t) {
    if ($t['status'] === 'checked_in') {
        $totalEarnedPoints += (int)$t['awarded_points'];
        $checkedInCount++;
    }
}
?>

<main class="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full space-y-8">
    <!-- Header Stat Summary (Soft Sky Blue Theme) -->
    <div class="bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 text-white rounded-3xl p-6 sm:p-8 shadow-xs border border-sky-400/30">
        <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div class="space-y-2">
                <div class="inline-flex items-center space-x-2 bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold text-white">
                    <i class="fa-solid fa-graduation-cap text-amber-300"></i>
                    <span>HỒ SƠ RÈN LUYỆN ĐOÀN VIÊN - HỘI VIÊN ĐHHP</span>
                </div>
                <h1 class="text-xl sm:text-2xl font-extrabold">Ví Vé & Điểm Rèn Luyện Sinh Viên</h1>
                <p class="text-xs sm:text-sm text-sky-100">
                    Sinh viên: <strong><?= htmlspecialchars($currentUser['full_name']) ?></strong> • MSV: <strong class="font-mono text-amber-300"><?= htmlspecialchars($currentUser['student_id'] ?? 'N/A') ?></strong> • Lớp: <strong><?= htmlspecialchars($currentUser['class_name'] ?? 'N/A') ?></strong>
                </p>
            </div>

            <!-- Stats Badge -->
            <div class="flex items-center space-x-4 bg-white/20 backdrop-blur p-4 rounded-2xl border border-white/30" id="points">
                <div class="text-center px-2">
                    <span class="text-xs text-sky-100 block font-medium">Tổng vé đăng ký</span>
                    <strong class="text-2xl font-black text-white"><?= count($tickets) ?></strong>
                </div>
                <div class="h-8 w-px bg-white/20"></div>
                <div class="text-center px-2">
                    <span class="text-xs text-amber-200 block font-medium">Điểm rèn luyện</span>
                    <strong class="text-2xl font-black text-amber-300">+<?= $totalEarnedPoints ?> ĐRL</strong>
                </div>
            </div>
        </div>
    </div>

    <!-- Tickets List -->
    <div id="history">
        <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-bold text-slate-900 flex items-center">
                <i class="fa-solid fa-ticket text-sky-600 mr-2"></i>
                Danh Sách Vé Của Bạn (<?= count($tickets) ?>)
            </h2>
            <span class="text-xs text-slate-500">Xuất trình mã QR khi đến Hội trường để được điểm danh</span>
        </div>

        <?php if (empty($tickets)): ?>
            <div class="bg-white rounded-3xl border border-sky-100 p-12 text-center text-slate-400 space-y-3 shadow-xs">
                <i class="fa-solid fa-ticket-simple text-4xl text-slate-300"></i>
                <h3 class="font-bold text-slate-700 text-sm">Bạn chưa đăng ký sự kiện nào</h3>
                <p class="text-xs text-slate-500 max-w-sm mx-auto">Hãy duyệt qua danh mục sự kiện và đăng ký các hoạt động Đoàn - Hội để tích lũy điểm rèn luyện.</p>
                <a href="index.php" class="inline-block px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-xs">
                    Khám phá sự kiện ngay
                </a>
            </div>
        <?php else: ?>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <?php foreach ($tickets as $t): 
                    $isCheckedIn = $t['status'] === 'checked_in';
                    $catInfo = getCategoryLabel($t['category']);
                ?>
                    <div class="bg-white rounded-3xl border <?= $isCheckedIn ? 'border-emerald-200' : 'border-sky-100' ?> shadow-xs overflow-hidden flex flex-col justify-between">
                        <!-- Top Ticket Header -->
                        <div class="p-5 bg-gradient-to-r <?= $isCheckedIn ? 'from-emerald-700 to-teal-800' : 'from-sky-700 to-blue-800' ?> text-white flex justify-between items-start">
                            <div>
                                <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-white/20 backdrop-blur">
                                    <?= $catInfo['name'] ?>
                                </span>
                                <h3 class="text-sm font-bold mt-2 leading-snug line-clamp-2"><?= htmlspecialchars($t['event_title']) ?></h3>
                                <p class="text-[11px] text-sky-100 mt-0.5 font-medium"><?= htmlspecialchars($t['department_name'] ?? $t['organizer']) ?></p>
                            </div>
                            <div class="shrink-0 ml-3">
                                <?php if ($isCheckedIn): ?>
                                    <span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-400 text-emerald-950 flex items-center shadow-xs">
                                        <i class="fa-solid fa-circle-check mr-1"></i> Đã Check-in
                                    </span>
                                <?php else: ?>
                                    <span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 flex items-center shadow-xs">
                                        <i class="fa-regular fa-clock mr-1"></i> Chưa Check-in
                                    </span>
                                <?php endif; ?>
                            </div>
                        </div>

                        <!-- Ticket Body: QR & Details -->
                        <div class="p-6 flex flex-col sm:flex-row items-center gap-6 bg-white">
                            <!-- QR Code Canvas -->
                            <div class="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-2xl border border-sky-100 shrink-0">
                                <div id="qrcode-<?= $t['id'] ?>" class="w-32 h-32 bg-white p-1 rounded-xl shadow-xs"></div>
                                <span class="font-mono text-[11px] font-bold text-sky-800 mt-2">
                                    <?= htmlspecialchars($t['ticket_code']) ?>
                                </span>
                            </div>

                            <!-- Info Column -->
                            <div class="flex-1 space-y-2.5 text-xs text-slate-600 w-full">
                                <div>
                                    <span class="text-slate-400 block text-[11px]">Thời gian diễn ra</span>
                                    <strong class="text-slate-900"><?= formatDateTimeVN($t['start_date']) ?></strong>
                                </div>

                                <div>
                                    <span class="text-slate-400 block text-[11px]">Địa điểm</span>
                                    <strong class="text-slate-900"><?= htmlspecialchars($t['location']) ?></strong>
                                </div>

                                <div class="pt-2 border-t border-sky-50 flex items-center justify-between">
                                    <span class="text-slate-500">Quyền lợi:</span>
                                    <span class="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                        +<?= $t['awarded_points'] ?> Điểm rèn luyện
                                    </span>
                                </div>

                                <?php if ($isCheckedIn): ?>
                                    <div class="p-2 bg-emerald-50 text-emerald-800 rounded-xl text-[11px]">
                                        <i class="fa-solid fa-check mr-1"></i> Điểm danh lúc: <strong><?= formatDateTimeVN($t['checked_in_at']) ?></strong>
                                    </div>
                                <?php endif; ?>
                            </div>
                        </div>

                        <!-- Bottom Action -->
                        <div class="p-3 bg-sky-50/50 border-t border-sky-100 flex justify-between items-center text-xs">
                            <span class="text-[11px] text-slate-400">Đăng ký ngày: <?= formatDateVN($t['registered_at']) ?></span>
                            <a href="event-detail.php?id=<?= $t['event_id'] ?>" class="text-sky-600 font-bold hover:underline">
                                Xem chi tiết sự kiện &rarr;
                            </a>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</main>

<script>
document.addEventListener("DOMContentLoaded", function() {
    <?php foreach ($tickets as $t): ?>
        new QRCode(document.getElementById("qrcode-<?= $t['id'] ?>"), {
            text: "<?= htmlspecialchars($t['ticket_code']) ?>",
            width: 120,
            height: 120,
            colorDark : "#0f172a",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });
    <?php endforeach; ?>
});
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
