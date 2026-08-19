<?php
/**
 * DASHBOARD THỐNG KÊ BÁO CÁO & ĐIỂM RÈN LUYỆN (PHP & MYSQL - RBAC ISOLATION)
 * ORGANIZER: Thống kê độc quyền theo department_id của Khoa mình phụ trách.
 * ADMIN: Thống kê toàn trường và so sánh hiệu quả giữa các Khoa.
 */
require_once __DIR__ . '/config/functions.php';

requireOrganizerOrAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$pageTitle = "Dashboard Thống kê";
require_once __DIR__ . '/includes/header.php';

$isOrganizer = ($currentUser['role'] === 'organizer');
$deptId = (int)($currentUser['department_id'] ?? 0);

// Tính toán số liệu thống kê (Metrics)
if ($isOrganizer) {
    // Phạm vi Khoa
    $eventStmt = $pdo->prepare("SELECT COUNT(*) as total,
                                       SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
                                       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                                       SUM(CASE WHEN status = 'banned' THEN 1 ELSE 0 END) as banned_count
                                FROM events WHERE department_id = :dept_id");
    $eventStmt->execute([':dept_id' => $deptId]);
    $evtMetrics = $eventStmt->fetch();

    $attStmt = $pdo->prepare("SELECT COUNT(*) as total_reg,
                                     SUM(CASE WHEN a.status = 'checked_in' THEN 1 ELSE 0 END) as total_checked_in,
                                     SUM(CASE WHEN a.status = 'checked_in' THEN a.awarded_points ELSE 0 END) as total_points
                              FROM attendees a
                              JOIN events e ON a.event_id = e.id
                              WHERE e.department_id = :dept_id AND a.status != 'cancelled'");
    $attStmt->execute([':dept_id' => $deptId]);
    $attMetrics = $attStmt->fetch();

    // Phân bổ theo thể loại của Khoa
    $catStmt = $pdo->prepare("SELECT category, COUNT(*) as count FROM events WHERE department_id = :dept_id GROUP BY category");
    $catStmt->execute([':dept_id' => $deptId]);
    $catData = $catStmt->fetchAll(PDO::FETCH_KEY_PAIR);

    // Top 5 sự kiện đông sinh viên nhất của Khoa
    $topEvtStmt = $pdo->prepare("SELECT e.id, e.title, e.start_date, e.quota, e.status,
                                        (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status = 'checked_in') as checked_in_count,
                                        (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status != 'cancelled') as reg_count
                                 FROM events e 
                                 WHERE e.department_id = :dept_id 
                                 ORDER BY reg_count DESC LIMIT 5");
    $topEvtStmt->execute([':dept_id' => $deptId]);
    $topEvents = $topEvtStmt->fetchAll();

} else {
    // Phạm vi Toàn trường (Admin)
    $evtMetrics = $pdo->query("SELECT COUNT(*) as total,
                                      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
                                      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                                      SUM(CASE WHEN status = 'banned' THEN 1 ELSE 0 END) as banned_count
                               FROM events")->fetch();

    $attMetrics = $pdo->query("SELECT COUNT(*) as total_reg,
                                      SUM(CASE WHEN status = 'checked_in' THEN 1 ELSE 0 END) as total_checked_in,
                                      SUM(CASE WHEN status = 'checked_in' THEN awarded_points ELSE 0 END) as total_points
                               FROM attendees WHERE status != 'cancelled'")->fetch();

    $catData = $pdo->query("SELECT category, COUNT(*) as count FROM events GROUP BY category")->fetchAll(PDO::FETCH_KEY_PAIR);

    // So sánh hoạt động giữa các Khoa/Đơn vị
    $deptStats = $pdo->query("SELECT d.name, d.code,
                                     COUNT(DISTINCT e.id) as event_count,
                                     COUNT(DISTINCT a.id) as attendee_count,
                                     SUM(CASE WHEN a.status = 'checked_in' THEN a.awarded_points ELSE 0 END) as total_points
                              FROM departments d
                              LEFT JOIN events e ON d.id = e.department_id
                              LEFT JOIN attendees a ON e.id = a.event_id AND a.status != 'cancelled'
                              GROUP BY d.id
                              ORDER BY attendee_count DESC")->fetchAll();

    $topEvents = $pdo->query("SELECT e.id, e.title, e.start_date, e.quota, e.status, d.name as department_name,
                                     (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status = 'checked_in') as checked_in_count,
                                     (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status != 'cancelled') as reg_count
                              FROM events e 
                              LEFT JOIN departments d ON e.department_id = d.id
                              ORDER BY reg_count DESC LIMIT 5")->fetchAll();
}

$totalEvents = (int)($evtMetrics['total'] ?? 0);
$totalReg = (int)($attMetrics['total_reg'] ?? 0);
$totalCheckedIn = (int)($attMetrics['total_checked_in'] ?? 0);
$totalPoints = (int)($attMetrics['total_points'] ?? 0);
$checkinRate = $totalReg > 0 ? round(($totalCheckedIn / $totalReg) * 100, 1) : 0;
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
    <!-- Dashboard Title Banner -->
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center space-x-2 text-xs font-bold text-sky-700 uppercase tracking-wider mb-1">
                <i class="fa-solid fa-chart-pie"></i>
                <span>Trung tâm Báo cáo & Thống kê Đoàn - Hội HPUni</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">
                <?= $isOrganizer 
                    ? 'Báo cáo Hoạt động: ' . htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa trực thuộc')
                    : 'Tổng quan Hoạt động Sự kiện Toàn Trường ĐHHP' ?>
            </h1>
            <p class="text-xs text-slate-500 mt-1">
                Dữ liệu đồng bộ trực tiếp từ cơ sở dữ liệu MySQL theo quyền hạn <strong><?= strtoupper($currentUser['role']) ?></strong>.
            </p>
        </div>

        <div class="flex items-center space-x-3">
            <a href="export-attendees.php<?= $isOrganizer ? '?department_id=' . $deptId : '' ?>" class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center">
                <i class="fa-solid fa-file-csv mr-2"></i> Xuất Báo Cáo CSV
            </a>
        </div>
    </div>

    <!-- 4 Major Stat Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <!-- Events Count -->
        <div class="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs text-slate-400 font-semibold">Tổng số sự kiện</span>
                <div class="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-sm font-bold">
                    <i class="fa-regular fa-calendar"></i>
                </div>
            </div>
            <div class="text-2xl font-extrabold text-slate-900"><?= $totalEvents ?></div>
            <div class="text-[11px] text-slate-500 flex items-center space-x-2">
                <span class="text-emerald-600 font-bold"><?= (int)($evtMetrics['approved_count'] ?? 0) ?> đã duyệt</span>
                <span>•</span>
                <span class="text-amber-600 font-bold"><?= (int)($evtMetrics['pending_count'] ?? 0) ?> chờ duyệt</span>
            </div>
        </div>

        <!-- Total Registrations -->
        <div class="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs text-slate-400 font-semibold">Lượt sinh viên đăng ký</span>
                <div class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-sm font-bold">
                    <i class="fa-solid fa-ticket"></i>
                </div>
            </div>
            <div class="text-2xl font-extrabold text-blue-950"><?= number_format($totalReg) ?></div>
            <div class="text-[11px] text-blue-600 font-medium">Vé điện tử phát hành</div>
        </div>

        <!-- Checkin Rate -->
        <div class="bg-white rounded-3xl p-5 border border-emerald-100 shadow-xs space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs text-emerald-600 font-semibold">Đã tham dự & Điểm danh</span>
                <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm font-bold">
                    <i class="fa-solid fa-qrcode"></i>
                </div>
            </div>
            <div class="text-2xl font-extrabold text-emerald-950"><?= number_format($totalCheckedIn) ?></div>
            <div class="text-[11px] text-emerald-700 font-semibold">
                Tỷ lệ có mặt: <strong><?= $checkinRate ?>%</strong>
            </div>
        </div>

        <!-- Training Points Awarded -->
        <div class="bg-white rounded-3xl p-5 border border-amber-100 shadow-xs space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs text-amber-600 font-semibold">Điểm rèn luyện đã cấp</span>
                <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-bold">
                    <i class="fa-solid fa-award"></i>
                </div>
            </div>
            <div class="text-2xl font-extrabold text-amber-950">+<?= number_format($totalPoints) ?></div>
            <div class="text-[11px] text-amber-800 font-medium">Tích lũy hồ sơ sinh viên</div>
        </div>
    </div>

    <!-- Charts & Tables Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left 7 Cols: Top Events or Department Comparison -->
        <div class="lg:col-span-7 space-y-6">
            <?php if (!$isOrganizer && !empty($deptStats)): ?>
                <!-- Admin Department Comparison -->
                <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs space-y-4">
                    <div class="flex items-center justify-between">
                        <h2 class="text-sm font-bold text-slate-900 flex items-center">
                            <i class="fa-solid fa-sitemap text-sky-600 mr-2"></i>
                            Thống kê Hoạt động theo Đơn vị / Khoa
                        </h2>
                        <span class="text-[11px] text-sky-700 font-semibold">Toàn trường</span>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr class="bg-sky-50/50 text-slate-700 border-b border-sky-100 font-bold">
                                    <th class="py-2.5 px-3">Khoa / Đơn vị</th>
                                    <th class="py-2.5 px-3 text-center">Số sự kiện</th>
                                    <th class="py-2.5 px-3 text-center">Lượt đăng ký</th>
                                    <th class="py-2.5 px-3 text-right">Tổng ĐRL</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                <?php foreach ($deptStats as $ds): ?>
                                    <tr class="hover:bg-sky-50/30 transition">
                                        <td class="py-2.5 px-3 font-semibold text-slate-800">
                                            <?= htmlspecialchars($ds['name']) ?>
                                        </td>
                                        <td class="py-2.5 px-3 text-center font-bold text-sky-700">
                                            <?= (int)$ds['event_count'] ?>
                                        </td>
                                        <td class="py-2.5 px-3 text-center font-bold text-slate-700">
                                            <?= number_format((int)$ds['attendee_count']) ?>
                                        </td>
                                        <td class="py-2.5 px-3 text-right font-extrabold text-amber-700">
                                            +<?= number_format((int)$ds['total_points']) ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            <?php endif; ?>

            <!-- Top Active Events List -->
            <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs space-y-4">
                <div class="flex items-center justify-between">
                    <h2 class="text-sm font-bold text-slate-900 flex items-center">
                        <i class="fa-solid fa-fire text-amber-500 mr-2"></i>
                        Top Sự kiện Thu hút Đông Sinh viên Nhất
                    </h2>
                </div>

                <div class="space-y-3">
                    <?php if (empty($topEvents)): ?>
                        <p class="text-xs text-slate-400 py-4 text-center">Chưa có sự kiện nào.</p>
                    <?php else: ?>
                        <?php foreach ($topEvents as $te): 
                            $pct = (int)$te['quota'] > 0 ? round(((int)$te['reg_count'] / (int)$te['quota']) * 100) : 0;
                        ?>
                            <div class="p-3.5 bg-sky-50/40 hover:bg-sky-50/80 rounded-2xl border border-sky-100 transition space-y-2 text-xs">
                                <div class="flex items-center justify-between">
                                    <a href="event-detail.php?id=<?= $te['id'] ?>" class="font-bold text-slate-900 hover:text-sky-600 line-clamp-1">
                                        #<?= $te['id'] ?> - <?= htmlspecialchars($te['title']) ?>
                                    </a>
                                    <span class="font-extrabold text-sky-700 whitespace-nowrap ml-2">
                                        <?= $te['reg_count'] ?> / <?= $te['quota'] ?> vé
                                    </span>
                                </div>

                                <div class="flex items-center justify-between text-[11px] text-slate-500">
                                    <span><?= formatDateTimeVN($te['start_date']) ?></span>
                                    <span class="text-emerald-700 font-semibold">Đã check-in: <?= $te['checked_in_count'] ?></span>
                                </div>

                                <div class="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div class="bg-sky-600 h-full rounded-full" style="width: <?= min(100, $pct) ?>%"></div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
            </div>
        </div>

        <!-- Right 5 Cols: Category Breakdown Chart -->
        <div class="lg:col-span-5 space-y-6">
            <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs space-y-4">
                <h2 class="text-sm font-bold text-slate-900 flex items-center">
                    <i class="fa-solid fa-chart-pie text-sky-600 mr-2"></i>
                    Cơ Cấu Sự Kiện Theo Danh Mục
                </h2>

                <div class="relative aspect-square max-h-64 mx-auto flex items-center justify-center">
                    <canvas id="categoryChart"></canvas>
                </div>

                <div class="space-y-2 pt-2 border-t border-sky-50 text-xs">
                    <?php
                    $catLabels = [
                        'academic' => 'Học thuật & AI',
                        'volunteering' => 'Tình nguyện & Hiến máu',
                        'sports_arts' => 'Văn nghệ - Thể thao',
                        'skills' => 'Kỹ năng & Hướng nghiệp',
                        'ceremony' => 'Đại hội & Tọa đàm'
                    ];
                    $catColors = [
                        'academic' => '#0284c7',
                        'volunteering' => '#dc2626',
                        'sports_arts' => '#ea580c',
                        'skills' => '#059669',
                        'ceremony' => '#7c3aed'
                    ];
                    foreach ($catLabels as $key => $name):
                        $val = (int)($catData[$key] ?? 0);
                    ?>
                        <div class="flex items-center justify-between text-slate-600">
                            <span class="flex items-center">
                                <span class="w-2.5 h-2.5 rounded-full mr-2" style="background-color: <?= $catColors[$key] ?>"></span>
                                <?= $name ?>
                            </span>
                            <strong class="font-bold text-slate-900"><?= $val ?> sự kiện</strong>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        </div>
    </div>
</main>

<script>
document.addEventListener("DOMContentLoaded", function() {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Học thuật', 'Tình nguyện', 'Văn thể', 'Kỹ năng', 'Đại hội'],
            datasets: [{
                data: [
                    <?= (int)($catData['academic'] ?? 0) ?>,
                    <?= (int)($catData['volunteering'] ?? 0) ?>,
                    <?= (int)($catData['sports_arts'] ?? 0) ?>,
                    <?= (int)($catData['skills'] ?? 0) ?>,
                    <?= (int)($catData['ceremony'] ?? 0) ?>
                ],
                backgroundColor: ['#0284c7', '#dc2626', '#ea580c', '#059669', '#7c3aed'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            cutout: '68%'
        }
    });
});
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
