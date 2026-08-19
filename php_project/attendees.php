<?php
/**
 * QUẢN LÝ DANH SÁCH NGƯỜI ĐĂNG KÝ & THAM DỰ (PHP & MYSQL - RBAC ISOLATION)
 * ORGANIZER: Chỉ xem và quản lý sinh viên thuộc các sự kiện của Khoa mình.
 * ADMIN: Xem toàn trường, lọc theo Khoa và Sự kiện.
 */
require_once __DIR__ . '/config/functions.php';

requireOrganizerOrAdmin();

$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$eventId = (int)($_GET['event_id'] ?? 0);
$departmentId = (int)($_GET['department_id'] ?? 0);
$statusFilter = $_GET['status'] ?? 'all';
$search = trim($_GET['search'] ?? '');

// Nếu là ORGANIZER và có truyền event_id -> Phải kiểm tra ownership bằng assertCanManageEvent()
if ($eventId > 0 && $currentUser['role'] === 'organizer') {
    assertCanManageEvent($currentUser, $eventId);
}

// Xây dựng truy vấn danh sách sự kiện cho dropdown filter
if ($currentUser['role'] === 'organizer') {
    $eventsQuery = $pdo->prepare("SELECT id, title FROM events WHERE department_id = :dept_id ORDER BY id DESC");
    $eventsQuery->execute([':dept_id' => $currentUser['department_id']]);
    $filterEvents = $eventsQuery->fetchAll();
} else {
    // Admin
    $filterEvents = $pdo->query("SELECT id, title FROM events ORDER BY id DESC")->fetchAll();
    $allDepartments = $pdo->query("SELECT * FROM departments ORDER BY id ASC")->fetchAll();
}

// Xây dựng câu truy vấn Attendees
$sql = "SELECT a.*, e.title as event_title, e.training_points as event_points, e.department_id, d.name as department_name 
        FROM attendees a 
        JOIN events e ON a.event_id = e.id 
        LEFT JOIN departments d ON e.department_id = d.id 
        WHERE 1=1";
$params = [];

// RBAC Isolation
if ($currentUser['role'] === 'organizer') {
    $sql .= " AND e.department_id = :my_dept";
    $params[':my_dept'] = (int)$currentUser['department_id'];
} elseif ($currentUser['role'] === 'admin') {
    if ($departmentId > 0) {
        $sql .= " AND e.department_id = :dept_filter";
        $params[':dept_filter'] = $departmentId;
    }
}

if ($eventId > 0) {
    $sql .= " AND a.event_id = :evt_id";
    $params[':evt_id'] = $eventId;
}

if ($statusFilter !== 'all') {
    $sql .= " AND a.status = :status";
    $params[':status'] = $statusFilter;
}

if (!empty($search)) {
    $sql .= " AND (a.full_name LIKE :s1 OR a.student_id LIKE :s2 OR a.ticket_code LIKE :s3 OR a.class_name LIKE :s4)";
    $params[':s1'] = "%{$search}%";
    $params[':s2'] = "%{$search}%";
    $params[':s3'] = "%{$search}%";
    $params[':s4'] = "%{$search}%";
}

$sql .= " ORDER BY a.id DESC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$attendees = $stmt->fetchAll();

// Thống kê nhanh
$totalCount = count($attendees);
$checkedInCount = 0;
foreach ($attendees as $att) {
    if ($att['status'] === 'checked_in') $checkedInCount++;
}

$pageTitle = "Danh sách Người đăng ký";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Header Title & Export -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-sky-100 shadow-xs">
        <div>
            <h1 class="text-xl font-extrabold text-slate-900 flex items-center">
                <i class="fa-solid fa-users text-sky-600 mr-2.5"></i>
                Danh Sách Người Đăng Ký & Tham Dự
            </h1>
            <p class="text-xs text-slate-500 mt-1">
                <?= $currentUser['role'] === 'organizer' 
                    ? 'Phạm vi quản lý: <strong class="text-sky-700">' . htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa của bạn') . '</strong>'
                    : '<strong class="text-emerald-700">Quyền Quản trị viên toàn trường:</strong> Toàn bộ sinh viên đăng ký tham gia các sự kiện' ?>
            </p>
        </div>

        <div class="flex items-center space-x-3">
            <a href="export-attendees.php?event_id=<?= $eventId ?>&status=<?= htmlspecialchars($statusFilter) ?>&search=<?= urlencode($search) ?><?= ($currentUser['role'] === 'admin' && $departmentId > 0) ? '&department_id=' . $departmentId : '' ?>" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center">
                <i class="fa-solid fa-file-csv mr-2 text-sm"></i> Xuất Danh Sách CSV
            </a>
            <a href="checkin.php" class="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center">
                <i class="fa-solid fa-qrcode mr-2 text-sm"></i> Điểm Danh QR
            </a>
        </div>
    </div>

    <!-- Filter Bar -->
    <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs space-y-3">
        <form method="GET" action="attendees.php" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <!-- Event Dropdown -->
            <div>
                <label class="block font-bold text-slate-700 mb-1">Lọc theo sự kiện</label>
                <select name="event_id" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                    <option value="0">--- Tất cả sự kiện ---</option>
                    <?php foreach ($filterEvents as $evt): ?>
                        <option value="<?= $evt['id'] ?>" <?= $eventId === (int)$evt['id'] ? 'selected' : '' ?>>
                            #<?= $evt['id'] ?> - <?= htmlspecialchars($evt['title']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>

            <?php if ($currentUser['role'] === 'admin'): ?>
                <!-- Admin Department Filter -->
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Lọc theo Khoa / Đơn vị</label>
                    <select name="department_id" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                        <option value="0">--- Tất cả Khoa / Viện ---</option>
                        <?php foreach ($allDepartments as $d): ?>
                            <option value="<?= $d['id'] ?>" <?= $departmentId === (int)$d['id'] ? 'selected' : '' ?>>
                                <?= htmlspecialchars($d['name']) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>
            <?php endif; ?>

            <!-- Status Filter -->
            <div>
                <label class="block font-bold text-slate-700 mb-1">Trạng thái điểm danh</label>
                <select name="status" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                    <option value="all" <?= $statusFilter === 'all' ? 'selected' : '' ?>>Tất cả trạng thái</option>
                    <option value="registered" <?= $statusFilter === 'registered' ? 'selected' : '' ?>>Chưa điểm danh (Đã đăng ký)</option>
                    <option value="checked_in" <?= $statusFilter === 'checked_in' ? 'selected' : '' ?>>Đã điểm danh (Có mặt)</option>
                    <option value="cancelled" <?= $statusFilter === 'cancelled' ? 'selected' : '' ?>>Đã hủy vé</option>
                </select>
            </div>

            <!-- Search input -->
            <div>
                <label class="block font-bold text-slate-700 mb-1">Tìm kiếm sinh viên</label>
                <div class="flex items-center space-x-1">
                    <input type="text" name="search" value="<?= htmlspecialchars($search) ?>" placeholder="Tên, MSV, mã vé, lớp..." class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl focus:outline-none">
                    <button type="submit" class="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-700">
                        <i class="fa-solid fa-magnifying-glass"></i>
                    </button>
                </div>
            </div>
        </form>
    </div>

    <!-- Quick Stats Metric Pills -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="bg-white p-4 rounded-2xl border border-sky-100 shadow-xs">
            <span class="text-slate-400 text-[11px] font-semibold block">Tổng lượt đăng ký</span>
            <strong class="text-slate-900 text-lg font-extrabold"><?= $totalCount ?></strong>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-emerald-100 shadow-xs">
            <span class="text-emerald-600 text-[11px] font-semibold block">Đã có mặt điểm danh</span>
            <strong class="text-emerald-700 text-lg font-extrabold"><?= $checkedInCount ?></strong>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-amber-100 shadow-xs">
            <span class="text-amber-600 text-[11px] font-semibold block">Chưa đến check-in</span>
            <strong class="text-amber-700 text-lg font-extrabold"><?= max(0, $totalCount - $checkedInCount) ?></strong>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-sky-100 shadow-xs">
            <span class="text-sky-600 text-[11px] font-semibold block">Tỷ lệ tham gia thực tế</span>
            <strong class="text-sky-700 text-lg font-extrabold"><?= $totalCount > 0 ? round(($checkedInCount / $totalCount) * 100, 1) : 0 ?>%</strong>
        </div>
    </div>

    <!-- Attendees Table -->
    <div class="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
                <thead>
                    <tr class="bg-sky-50/70 text-slate-700 border-b border-sky-100 font-bold">
                        <th class="py-3.5 px-4">#</th>
                        <th class="py-3.5 px-4">Mã vé</th>
                        <th class="py-3.5 px-4">Sinh viên / MSV</th>
                        <th class="py-3.5 px-4">Lớp / Khoa</th>
                        <th class="py-3.5 px-4">Sự kiện đăng ký</th>
                        <th class="py-3.5 px-4">Trạng thái</th>
                        <th class="py-3.5 px-4">Thời gian</th>
                        <th class="py-3.5 px-4 text-center">Thao tác</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($attendees)): ?>
                        <tr>
                            <td colspan="8" class="text-center py-10 text-slate-400">
                                <i class="fa-regular fa-folder-open text-3xl block mb-2 text-slate-300"></i>
                                Không tìm thấy người đăng ký nào phù hợp với bộ lọc.
                            </td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($attendees as $idx => $att): ?>
                            <tr class="hover:bg-sky-50/30 transition">
                                <td class="py-3 px-4 text-slate-400 font-mono"><?= $idx + 1 ?></td>
                                <td class="py-3 px-4">
                                    <span class="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100">
                                        <?= htmlspecialchars($att['ticket_code']) ?>
                                    </span>
                                </td>
                                <td class="py-3 px-4">
                                    <div class="font-bold text-slate-900"><?= htmlspecialchars($att['full_name']) ?></div>
                                    <div class="text-[11px] text-slate-500 font-mono">MSV: <?= htmlspecialchars($att['student_id']) ?></div>
                                </td>
                                <td class="py-3 px-4">
                                    <div class="font-medium text-slate-800"><?= htmlspecialchars($att['class_name']) ?></div>
                                    <div class="text-[10px] text-slate-500 truncate max-w-[150px]"><?= htmlspecialchars($att['faculty_name']) ?></div>
                                </td>
                                <td class="py-3 px-4">
                                    <a href="event-detail.php?id=<?= $att['event_id'] ?>" class="font-semibold text-slate-800 hover:text-sky-600 line-clamp-1">
                                        <?= htmlspecialchars($att['event_title']) ?>
                                    </a>
                                    <div class="text-[10px] text-sky-600">
                                        <?= htmlspecialchars($att['department_name'] ?? 'Khoa') ?>
                                    </div>
                                </td>
                                <td class="py-3 px-4">
                                    <?php if ($att['status'] === 'checked_in'): ?>
                                        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            <i class="fa-solid fa-circle-check mr-1 text-[10px]"></i> Đã có mặt (+<?= $att['awarded_points'] ?> ĐRL)
                                        </span>
                                    <?php elseif ($att['status'] === 'cancelled'): ?>
                                        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
                                            Đã hủy
                                        </span>
                                    <?php else: ?>
                                        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                            <i class="fa-regular fa-clock mr-1 text-[10px]"></i> Chưa điểm danh
                                        </span>
                                    <?php endif; ?>
                                </td>
                                <td class="py-3 px-4 text-slate-500 text-[11px]">
                                    <div>ĐK: <?= formatDateTimeVN($att['registered_at']) ?></div>
                                    <?php if ($att['checked_in_at']): ?>
                                        <div class="text-emerald-600 font-medium">Check-in: <?= formatDateTimeVN($att['checked_in_at']) ?></div>
                                    <?php endif; ?>
                                </td>
                                <td class="py-3 px-4 text-center">
                                    <?php if ($att['status'] === 'registered'): ?>
                                        <form method="POST" action="api/checkin-ajax.php" onsubmit="return confirm('Xác nhận điểm danh thủ công cho sinh viên này?')">
                                            <input type="hidden" name="action" value="manual_checkin">
                                            <input type="hidden" name="attendee_id" value="<?= $att['id'] ?>">
                                            <?= csrfInput() ?>
                                            <button type="submit" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shadow-xs transition">
                                                <i class="fa-solid fa-check mr-1"></i> Điểm danh
                                            </button>
                                        </form>
                                    <?php else: ?>
                                        <span class="text-slate-400 font-mono text-[11px]">Hoàn tất</span>
                                    <?php endif; ?>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
