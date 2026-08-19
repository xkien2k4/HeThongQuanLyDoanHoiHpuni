<?php
/**
 * TRANG CHỦ & QUẢN LÝ DANH SÁCH SỰ KIỆN (PHP & MYSQL - RBAC ISOLATION)
 * ADMIN: Xem & duyệt/cấm sự kiện toàn trường
 * ORGANIZER: Xem & quản lý sự kiện thuộc Khoa/Đơn vị phụ trách
 * STUDENT: Xem danh sách sự kiện được phép đăng ký (Approved/Open)
 */
$pageTitle = "Danh sách Sự kiện";
require_once __DIR__ . '/includes/header.php';

$pdo = Database::getConnection();
$currentUser = getCurrentUser();

// Xử lý bộ lọc & tìm kiếm
$category = $_GET['category'] ?? 'all';
$status = $_GET['status'] ?? 'all';
$search = trim($_GET['search'] ?? '');
$departmentFilter = (int)($_GET['department_id'] ?? 0);

// Xây dựng câu truy vấn SQL với Prepared Statements
$sql = "SELECT e.*, d.name as department_name, d.code as department_code,
               (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status != 'cancelled') as registered_count,
               (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status = 'checked_in') as checked_in_count
        FROM events e 
        LEFT JOIN departments d ON e.department_id = d.id 
        WHERE 1=1";
$params = [];

// Phân quyền hiển thị (RBAC Scope)
if (!$currentUser || $currentUser['role'] === 'student') {
    // Sinh viên & Khách chỉ được xem các sự kiện đã được ADMIN phê duyệt
    $sql .= " AND e.status IN ('approved', 'open', 'full', 'ongoing', 'completed', 'closed')";
} elseif ($currentUser['role'] === 'organizer') {
    // ORGANIZER xem sự kiện do Khoa mình phụ trách
    // Nếu có chọn lọc riêng thì vẫn trong phạm vi department_id của mình
    $sql .= " AND e.department_id = :my_dept";
    $params[':my_dept'] = (int)$currentUser['department_id'];
} elseif ($currentUser['role'] === 'admin') {
    // ADMIN xem toàn trường, có thể lọc theo từng Khoa
    if ($departmentFilter > 0) {
        $sql .= " AND e.department_id = :dept_filter";
        $params[':dept_filter'] = $departmentFilter;
    }
}

// Lọc theo Category
if ($category !== 'all') {
    $sql .= " AND e.category = :category";
    $params[':category'] = $category;
}

// Lọc theo Status
if ($status !== 'all') {
    $sql .= " AND e.status = :status";
    $params[':status'] = $status;
}

// Tìm kiếm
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

// Lấy danh sách ID các sự kiện user hiện tại đã đăng ký
$registeredEventIds = [];
if ($currentUser && $currentUser['role'] === 'student') {
    $attStmt = $pdo->prepare("SELECT event_id FROM attendees WHERE user_id = :uid AND status != 'cancelled'");
    $attStmt->execute([':uid' => $currentUser['id']]);
    $registeredEventIds = $attStmt->fetchAll(PDO::FETCH_COLUMN);
}

// Lấy danh sách Khoa cho bộ lọc Admin
$allDepartments = [];
if ($currentUser && $currentUser['role'] === 'admin') {
    $allDepartments = $pdo->query("SELECT * FROM departments ORDER BY id ASC")->fetchAll();
}
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Hero Banner ĐHHP (Xanh biển nhẹ & Trắng) -->
    <div class="bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-sm border border-sky-400/20">
        <div class="relative z-10 max-w-3xl space-y-3">
            <div class="inline-flex items-center space-x-2 bg-white/20 backdrop-blur px-3 py-1 rounded-full border border-white/30 text-xs font-semibold text-white">
                <i class="fa-solid fa-graduation-cap text-amber-300"></i>
                <span>TRƯỜNG ĐẠI HỌC HẢI PHÒNG • ĐOÀN THANH NIÊN - HỘI SINH VIÊN</span>
            </div>

            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Hệ thống Quản lý Sự kiện & Rèn luyện HPUni
            </h1>

            <p class="text-xs sm:text-sm text-sky-100 leading-relaxed max-w-2xl">
                <?php if ($currentUser && $currentUser['role'] === 'admin'): ?>
                    Trang quản trị toàn trường: Phê duyệt, quản lý chỉ tiêu, theo dõi và cấm tổ chức sự kiện theo quy chế Đoàn ĐHHP.
                <?php elseif ($currentUser && $currentUser['role'] === 'organizer'): ?>
                    Khu vực quản lý <strong><?= htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa trực thuộc') ?></strong>: Quản lý sự kiện, người đăng ký và điểm danh QR cho đơn vị của bạn.
                <?php else: ?>
                    Khám phá và đăng ký các hoạt động học thuật, tình nguyện, văn nghệ thể thao để tích lũy Điểm Rèn Luyện (ĐRL) chính thức.
                <?php endif; ?>
            </p>

            <!-- Search Bar in Hero -->
            <form method="GET" action="index.php" class="pt-2">
                <input type="hidden" name="category" value="<?= htmlspecialchars($category) ?>">
                <input type="hidden" name="status" value="<?= htmlspecialchars($status) ?>">
                <?php if ($departmentFilter > 0): ?>
                    <input type="hidden" name="department_id" value="<?= $departmentFilter ?>">
                <?php endif; ?>
                <div class="bg-white p-1.5 rounded-2xl shadow-md flex items-center border border-sky-100 max-w-xl">
                    <i class="fa-solid fa-magnifying-glass text-slate-400 ml-3 mr-2"></i>
                    <input type="text" name="search" value="<?= htmlspecialchars($search) ?>" placeholder="Tìm sự kiện, địa điểm, đơn vị tổ chức..." class="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none py-1.5">
                    <button type="submit" class="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition">
                        Tìm kiếm
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Category Pills & RBAC Filters -->
    <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs space-y-3">
        <div class="flex items-center justify-between flex-wrap gap-3">
            <!-- Categories -->
            <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
                <?php
                $cats = [
                    'all' => 'Tất cả thể loại',
                    'academic' => 'Học thuật & AI',
                    'volunteering' => 'Tình nguyện & Hiến máu',
                    'sports_arts' => 'Văn nghệ - Thể thao',
                    'skills' => 'Kỹ năng & Hướng nghiệp',
                    'ceremony' => 'Đại hội & Tọa đàm'
                ];
                foreach ($cats as $key => $name):
                ?>
                    <a href="index.php?category=<?= $key ?>&status=<?= htmlspecialchars($status) ?>&department_id=<?= $departmentFilter ?>&search=<?= urlencode($search) ?>" 
                       class="px-3 py-1.5 rounded-xl font-semibold transition shrink-0 <?= $category === $key ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700' ?>">
                        <?= $name ?>
                    </a>
                <?php endforeach; ?>
            </div>

            <!-- Filters (Status & Department for Admin) -->
            <form method="GET" action="index.php" class="flex flex-wrap items-center gap-2 text-xs">
                <input type="hidden" name="category" value="<?= htmlspecialchars($category) ?>">
                <input type="hidden" name="search" value="<?= htmlspecialchars($search) ?>">

                <?php if ($currentUser && $currentUser['role'] === 'admin'): ?>
                    <!-- Admin Department Filter -->
                    <select name="department_id" onchange="this.form.submit()" class="px-2.5 py-1.5 border border-sky-200 rounded-xl text-xs bg-slate-50 focus:outline-none font-medium">
                        <option value="0">--- Tất cả Khoa / Đơn vị ---</option>
                        <?php foreach ($allDepartments as $d): ?>
                            <option value="<?= $d['id'] ?>" <?= $departmentFilter === (int)$d['id'] ? 'selected' : '' ?>>
                                <?= htmlspecialchars($d['name']) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                <?php endif; ?>

                <!-- Status Filter -->
                <select name="status" onchange="this.form.submit()" class="px-2.5 py-1.5 border border-sky-200 rounded-xl text-xs bg-slate-50 focus:outline-none font-medium">
                    <option value="all" <?= $status === 'all' ? 'selected' : '' ?>>Tất cả trạng thái</option>
                    <option value="approved" <?= $status === 'approved' ? 'selected' : '' ?>>Đã duyệt / Mở đăng ký</option>
                    <?php if ($currentUser && in_array($currentUser['role'], ['organizer', 'admin'])): ?>
                        <option value="pending" <?= $status === 'pending' ? 'selected' : '' ?>>Chờ duyệt (Pending)</option>
                        <option value="banned" <?= $status === 'banned' ? 'selected' : '' ?>>Bị cấm tổ chức (Banned)</option>
                        <option value="full" <?= $status === 'full' ? 'selected' : '' ?>>Đã hết chỗ</option>
                    <?php endif; ?>
                </select>
            </form>
        </div>
    </div>

    <!-- Events List Section -->
    <div>
        <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-bold text-slate-900 flex items-center">
                <i class="fa-solid fa-layer-group text-sky-600 mr-2"></i>
                <?php if ($currentUser && $currentUser['role'] === 'organizer'): ?>
                    Sự kiện thuộc đơn vị của bạn (<?= count($events) ?>)
                <?php elseif ($currentUser && $currentUser['role'] === 'admin'): ?>
                    Toàn bộ sự kiện trong trường (<?= count($events) ?>)
                <?php else: ?>
                    Danh sách Hoạt động Đoàn - Hội (<?= count($events) ?>)
                <?php endif; ?>
            </h2>
            <span class="text-xs text-sky-700 font-semibold bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                <?= $currentUser['role'] === 'admin' ? 'Quyền Admin Toàn Trường' : ($currentUser['role'] === 'organizer' ? 'Phạm vi: ' . htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa') : 'Sinh viên ĐHHP') ?>
            </span>
        </div>

        <?php if (empty($events)): ?>
            <div class="bg-white rounded-3xl border border-sky-100 p-12 text-center text-slate-400 space-y-3 shadow-xs">
                <div class="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto text-2xl">
                    <i class="fa-regular fa-calendar-xmark"></i>
                </div>
                <h3 class="font-bold text-slate-700 text-sm">Không tìm thấy sự kiện nào</h3>
                <p class="text-xs text-slate-500 max-w-sm mx-auto">Không có sự kiện nào phù hợp với bộ lọc hiện tại hoặc đơn vị chưa khởi tạo sự kiện.</p>
                <?php if ($currentUser && in_array($currentUser['role'], ['organizer', 'admin'])): ?>
                    <a href="event-create.php" class="inline-flex items-center px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition">
                        <i class="fa-solid fa-plus-circle mr-1.5"></i> Tạo sự kiện mới ngay
                    </a>
                <?php endif; ?>
            </div>
        <?php else: ?>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <?php foreach ($events as $evt): 
                    $isRegistered = in_array((int)$evt['id'], $registeredEventIds, true);
                    $catInfo = getCategoryLabel($evt['category']);
                    $statusBadge = getEventStatusBadge($evt['status']);
                    $regCount = (int)$evt['registered_count'];
                    $quota = (int)$evt['quota'];
                    $isFull = $regCount >= $quota || $evt['status'] === 'full';
                    $canManage = canManageEvent($currentUser, $evt);
                ?>
                    <div class="bg-white rounded-3xl border border-sky-100/80 shadow-xs hover:shadow-md hover:border-sky-200 transition-all flex flex-col overflow-hidden group">
                        <!-- Banner Image -->
                        <div class="relative h-44 w-full overflow-hidden bg-slate-100">
                            <img src="<?= htmlspecialchars($evt['banner_url'] ?? 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80') ?>" alt="banner" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                            
                            <!-- Top Overlay Badges -->
                            <div class="absolute top-3 left-3 right-3 flex justify-between items-start">
                                <span class="text-[11px] font-bold px-2.5 py-1 rounded-full text-white bg-slate-900/80 backdrop-blur-xs border border-white/20">
                                    <?= $catInfo['name'] ?>
                                </span>
                                <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full text-amber-950 bg-amber-400 border border-amber-300 shadow-xs flex items-center">
                                    <i class="fa-solid fa-award mr-1"></i> +<?= $evt['training_points'] ?> ĐRL
                                </span>
                            </div>

                            <!-- Status Badge if Banned or Pending -->
                            <?php if ($evt['status'] === 'banned'): ?>
                                <div class="absolute bottom-3 left-3 right-3 bg-red-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-md flex items-center justify-between">
                                    <span><i class="fa-solid fa-ban mr-1.5"></i> BỊ CẤM TỔ CHỨC</span>
                                    <span class="text-[10px] opacity-90"><?= htmlspecialchars($evt['banned_by'] ?? 'Admin') ?></span>
                                </div>
                            <?php elseif ($evt['status'] === 'pending'): ?>
                                <div class="absolute bottom-3 left-3 right-3 bg-amber-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-md flex items-center">
                                    <i class="fa-solid fa-hourglass-half mr-1.5"></i> CHỜ ĐOÀN TRƯỜNG DUYỆT
                                </div>
                            <?php endif; ?>
                        </div>

                        <!-- Card Body -->
                        <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
                            <div class="space-y-2">
                                <div class="flex items-center space-x-1.5 text-[11px] text-sky-700 font-medium">
                                    <i class="fa-solid fa-sitemap text-sky-500"></i>
                                    <span class="truncate"><?= htmlspecialchars($evt['department_name'] ?? $evt['organizer']) ?></span>
                                </div>

                                <h3 class="text-sm font-bold text-slate-900 leading-snug line-clamp-2 hover:text-sky-700 transition">
                                    <a href="event-detail.php?id=<?= $evt['id'] ?>">
                                        <?= htmlspecialchars($evt['title']) ?>
                                    </a>
                                </h3>

                                <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                                    <?= htmlspecialchars($evt['description']) ?>
                                </p>
                            </div>

                            <!-- Meta Details -->
                            <div class="pt-3 border-t border-sky-50 space-y-2 text-xs text-slate-600">
                                <div class="flex items-center">
                                    <i class="fa-regular fa-clock text-sky-500 w-4 mr-1.5"></i>
                                    <span><?= formatDateTimeVN($evt['start_date']) ?></span>
                                </div>

                                <div class="flex items-center">
                                    <i class="fa-solid fa-location-dot text-rose-500 w-4 mr-1.5"></i>
                                    <span class="truncate"><?= htmlspecialchars($evt['location']) ?></span>
                                </div>

                                <!-- Progress Quota -->
                                <div class="space-y-1 pt-1">
                                    <div class="flex justify-between text-[11px]">
                                        <span class="text-slate-500 font-medium">Chỉ tiêu: <strong><?= $regCount ?>/<?= $quota ?></strong></span>
                                        <span class="font-bold <?= $isFull ? 'text-rose-600' : 'text-sky-700' ?>">
                                            <?= $isFull ? 'Hết vé' : 'Còn ' . ($quota - $regCount) . ' vé' ?>
                                        </span>
                                    </div>
                                    <div class="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                        <div class="h-full rounded-full transition-all <?= $isFull ? 'bg-rose-500' : 'bg-sky-500' ?>" style="width: <?= min(100, round(($regCount / max(1, $quota)) * 100)) ?>%"></div>
                                    </div>
                                </div>
                            </div>

                            <!-- Actions Row -->
                            <div class="pt-2 flex items-center justify-between gap-2 border-t border-sky-50">
                                <a href="event-detail.php?id=<?= $evt['id'] ?>" class="flex-1 text-center py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs rounded-xl transition">
                                    Chi tiết
                                </a>

                                <?php if ($currentUser && $currentUser['role'] === 'student'): ?>
                                    <?php if ($isRegistered): ?>
                                        <span class="px-3 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 flex items-center">
                                            <i class="fa-solid fa-check mr-1"></i> Đã có vé
                                        </span>
                                    <?php elseif ($evt['status'] === 'banned'): ?>
                                        <span class="px-3 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-200">
                                            Bị cấm
                                        </span>
                                    <?php elseif ($isFull): ?>
                                        <span class="px-3 py-2 bg-slate-100 text-slate-500 text-xs font-bold rounded-xl">
                                            Hết chỗ
                                        </span>
                                    <?php else: ?>
                                        <a href="event-detail.php?id=<?= $evt['id'] ?>#register" class="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition">
                                            Đăng ký
                                        </a>
                                    <?php endif; ?>
                                <?php endif; ?>

                                <!-- Quick Admin Approval Tools -->
                                <?php if ($currentUser && $currentUser['role'] === 'admin'): ?>
                                    <div class="flex items-center space-x-1">
                                        <?php if ($evt['status'] === 'pending'): ?>
                                            <a href="event-approval.php?action=approve&id=<?= $evt['id'] ?>" onclick="return confirm('Xác nhận duyệt cho phép tổ chức sự kiện này?')" class="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition" title="Duyệt sự kiện">
                                                <i class="fa-solid fa-check"></i>
                                            </a>
                                        <?php endif; ?>
                                        <?php if ($evt['status'] !== 'banned'): ?>
                                            <button onclick="openBanModal(<?= $evt['id'] ?>, '<?= htmlspecialchars(addslashes($evt['title'])) ?>')" class="p-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition" title="Cấm tổ chức">
                                                <i class="fa-solid fa-ban"></i>
                                            </button>
                                        <?php endif; ?>
                                        <a href="event-edit.php?id=<?= $evt['id'] ?>" class="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs" title="Chỉnh sửa">
                                            <i class="fa-solid fa-pen"></i>
                                        </a>
                                    </div>
                                <?php elseif ($canManage): ?>
                                    <a href="event-edit.php?id=<?= $evt['id'] ?>" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition">
                                        <i class="fa-solid fa-pen mr-1"></i> Sửa
                                    </a>
                                <?php endif; ?>
                            </div>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</main>

<!-- Modal Cấm Tổ Chức (Dành cho Admin) -->
<div id="ban-modal" class="hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-red-200 animate-in fade-in zoom-in-95">
        <div class="flex items-center space-x-3 text-red-600">
            <div class="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center text-lg font-bold">
                <i class="fa-solid fa-ban"></i>
            </div>
            <div>
                <h3 class="font-extrabold text-slate-900 text-base">Cấm Tổ Chức Sự Kiện</h3>
                <p class="text-xs text-slate-500">Quyết định từ Ban Thường vụ Đoàn Trường ĐHHP</p>
            </div>
        </div>

        <p class="text-xs text-slate-600 font-medium" id="ban-event-title"></p>

        <form method="POST" action="event-approval.php" class="space-y-4 text-xs">
            <input type="hidden" name="action" value="ban">
            <input type="hidden" name="id" id="ban-event-id" value="0">
            <?= csrfInput() ?>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Lý do cấm tổ chức (Bắt buộc) *</label>
                <textarea name="ban_reason" required rows="3" placeholder="VD: Trùng lịch chương trình cấp trường / Không đủ điều kiện an toàn..." class="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none text-xs"></textarea>
            </div>

            <div class="flex justify-end space-x-2 pt-2">
                <button type="button" onclick="closeBanModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
                    Hủy bỏ
                </button>
                <button type="submit" class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-xs transition">
                    Xác nhận Cấm tổ chức
                </button>
            </div>
        </form>
    </div>
</div>

<script>
function openBanModal(id, title) {
    document.getElementById('ban-event-id').value = id;
    document.getElementById('ban-event-title').innerText = "Sự kiện: " + title;
    document.getElementById('ban-modal').classList.remove('hidden');
}

function closeBanModal() {
    document.getElementById('ban-modal').classList.add('hidden');
}
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
