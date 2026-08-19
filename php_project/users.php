<?php
/**
 * QUẢN LÝ NGƯỜI DÙNG & PHÂN QUYỀN (ADMIN ONLY - RBAC)
 * Quản trị viên Ban Thường vụ Đoàn Trường ĐHHP
 */
require_once __DIR__ . '/config/functions.php';

requireAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$roleFilter = $_GET['role'] ?? 'all';
$deptFilter = (int)($_GET['department_id'] ?? 0);
$search = trim($_GET['search'] ?? '');

$departments = $pdo->query("SELECT * FROM departments ORDER BY id ASC")->fetchAll();

// Xử lý cập nhật vai trò / đơn vị
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'update_user') {
    if (validateCsrfToken($_POST['csrf_token'] ?? '')) {
        $userId = (int)$_POST['user_id'];
        $newRole = $_POST['role'] ?? 'student';
        $newDeptId = !empty($_POST['department_id']) ? (int)$_POST['department_id'] : null;
        $unitName = trim($_POST['organizer_unit'] ?? '');

        if ($newRole !== 'organizer') {
            $unitName = null;
        }

        $stmt = $pdo->prepare("UPDATE users SET role = :r, department_id = :d, organizer_unit = :u WHERE id = :id");
        $stmt->execute([
            ':r' => $newRole,
            ':d' => $newDeptId,
            ':u' => $unitName,
            ':id' => $userId
        ]);

        logAudit((int)$currentUser['id'], $currentUser['full_name'], 'admin', 'UPDATE_USER_ROLE', 'users', $userId, "Cập nhật vai trò người dùng #{$userId} thành {$newRole}");
        setFlash('success', "Cập nhật quyền hạn người dùng #{$userId} thành công!");
        header('Location: users.php');
        exit;
    }
}

// Truy vấn danh sách người dùng
$sql = "SELECT u.*, d.name as department_name,
               (SELECT COUNT(*) FROM attendees WHERE user_id = u.id AND status = 'checked_in') as attended_count,
               (SELECT COALESCE(SUM(awarded_points), 0) FROM attendees WHERE user_id = u.id AND status = 'checked_in') as total_points
        FROM users u 
        LEFT JOIN departments d ON u.department_id = d.id 
        WHERE 1=1";
$params = [];

if ($roleFilter !== 'all') {
    $sql .= " AND u.role = :role";
    $params[':role'] = $roleFilter;
}

if ($deptFilter > 0) {
    $sql .= " AND u.department_id = :dept";
    $params[':dept'] = $deptFilter;
}

if (!empty($search)) {
    $sql .= " AND (u.full_name LIKE :s1 OR u.username LIKE :s2 OR u.email LIKE :s3 OR u.student_id LIKE :s4)";
    $params[':s1'] = "%{$search}%";
    $params[':s2'] = "%{$search}%";
    $params[':s3'] = "%{$search}%";
    $params[':s4'] = "%{$search}%";
}

$sql .= " ORDER BY FIELD(u.role, 'admin', 'organizer', 'student'), u.id ASC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$users = $stmt->fetchAll();

$pageTitle = "Quản lý Người dùng";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Header -->
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center space-x-2 text-xs font-bold text-sky-700 uppercase tracking-wider mb-1">
                <i class="fa-solid fa-user-shield text-sky-600"></i>
                <span>Cổng Quản Trị Hệ Thống RBAC</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">
                Quản Lý Người Dùng & Phân Bổ Quyền Hạn
            </h1>
            <p class="text-xs text-slate-500 mt-1">
                Thiết lập 3 cấp độ quyền: <strong>STUDENT</strong> (Sinh viên), <strong>ORGANIZER</strong> (Cán bộ Khoa), <strong>ADMIN</strong> (Ban Thường vụ Đoàn trường).
            </p>
        </div>
    </div>

    <!-- Filter Bar -->
    <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
        <form method="GET" action="users.php" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
                <label class="block font-bold text-slate-700 mb-1">Lọc theo vai trò (Role)</label>
                <select name="role" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl">
                    <option value="all" <?= $roleFilter === 'all' ? 'selected' : '' ?>>Tất cả vai trò</option>
                    <option value="student" <?= $roleFilter === 'student' ? 'selected' : '' ?>>STUDENT (Sinh viên)</option>
                    <option value="organizer" <?= $roleFilter === 'organizer' ? 'selected' : '' ?>>ORGANIZER (Ban Tổ Chức Khoa)</option>
                    <option value="admin" <?= $roleFilter === 'admin' ? 'selected' : '' ?>>ADMIN (Quản trị viên Đoàn)</option>
                </select>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Lọc theo Khoa / Viện</label>
                <select name="department_id" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl">
                    <option value="0">Tất cả đơn vị</option>
                    <?php foreach ($departments as $d): ?>
                        <option value="<?= $d['id'] ?>" <?= $deptFilter === (int)$d['id'] ? 'selected' : '' ?>>
                            <?= htmlspecialchars($d['name']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Tìm kiếm người dùng</label>
                <div class="flex items-center space-x-1">
                    <input type="text" name="search" value="<?= htmlspecialchars($search) ?>" placeholder="Tên, MSV, Username, Email..." class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl">
                    <button type="submit" class="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-700">
                        <i class="fa-solid fa-magnifying-glass"></i>
                    </button>
                </div>
            </div>
        </form>
    </div>

    <!-- Users Table -->
    <div class="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
                <thead>
                    <tr class="bg-sky-50/70 text-slate-700 border-b border-sky-100 font-bold">
                        <th class="py-3.5 px-4">Tài khoản</th>
                        <th class="py-3.5 px-4">Họ và tên</th>
                        <th class="py-3.5 px-4">Vai trò (Role)</th>
                        <th class="py-3.5 px-4">Khoa / Đơn vị trực thuộc</th>
                        <th class="py-3.5 px-4">MSV / Lớp</th>
                        <th class="py-3.5 px-4 text-center">ĐRL Tích Lũy</th>
                        <th class="py-3.5 px-4 text-center">Hành động</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($users as $u): ?>
                        <tr class="hover:bg-sky-50/30 transition">
                            <td class="py-3 px-4 font-mono font-bold text-sky-700">
                                <?= htmlspecialchars($u['username']) ?>
                            </td>
                            <td class="py-3 px-4">
                                <div class="font-bold text-slate-900"><?= htmlspecialchars($u['full_name']) ?></div>
                                <div class="text-[11px] text-slate-500"><?= htmlspecialchars($u['email']) ?></div>
                            </td>
                            <td class="py-3 px-4">
                                <?php if ($u['role'] === 'admin'): ?>
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                        <i class="fa-solid fa-shield-halved mr-1 text-[10px]"></i> ADMIN
                                    </span>
                                <?php elseif ($u['role'] === 'organizer'): ?>
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                                        <i class="fa-solid fa-building-user mr-1 text-[10px]"></i> ORGANIZER
                                    </span>
                                <?php else: ?>
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                                        STUDENT
                                    </span>
                                <?php endif; ?>
                            </td>
                            <td class="py-3 px-4 text-slate-700 font-medium">
                                <?= htmlspecialchars($u['department_name'] ?? ($u['organizer_unit'] ?? '---')) ?>
                            </td>
                            <td class="py-3 px-4 text-slate-600">
                                <?php if (!empty($u['student_id'])): ?>
                                    <span class="font-mono font-bold text-slate-800"><?= htmlspecialchars($u['student_id']) ?></span>
                                    <div class="text-[11px] text-slate-400"><?= htmlspecialchars($u['class_name'] ?? '') ?></div>
                                <?php else: ?>
                                    <span class="text-slate-400">---</span>
                                <?php endif; ?>
                            </td>
                            <td class="py-3 px-4 text-center">
                                <?php if ($u['role'] === 'student'): ?>
                                    <span class="font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                        +<?= (int)$u['total_points'] ?> ĐRL
                                    </span>
                                <?php else: ?>
                                    <span class="text-slate-400">---</span>
                                <?php endif; ?>
                            </td>
                            <td class="py-3 px-4 text-center">
                                <button onclick="openEditRoleModal(<?= htmlspecialchars(json_encode($u)) ?>)" class="px-2.5 py-1 bg-slate-100 hover:bg-sky-50 text-sky-700 hover:text-sky-800 rounded-xl font-bold transition text-[11px]">
                                    <i class="fa-solid fa-user-gear mr-1"></i> Phân quyền
                                </button>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</main>

<!-- Edit Role Modal -->
<div id="role-modal" class="hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-sky-100">
        <div class="flex items-center space-x-3 text-sky-700">
            <div class="w-10 h-10 rounded-2xl bg-sky-50 flex items-center justify-center text-lg font-bold">
                <i class="fa-solid fa-user-gear"></i>
            </div>
            <div>
                <h3 class="font-extrabold text-slate-900 text-base">Cấu Hình Phân Quyền</h3>
                <p class="text-xs text-slate-500" id="modal-user-name"></p>
            </div>
        </div>

        <form method="POST" action="users.php" class="space-y-4 text-xs">
            <input type="hidden" name="action" value="update_user">
            <input type="hidden" name="user_id" id="modal-user-id" value="0">
            <?= csrfInput() ?>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Vai trò hệ thống (Role) *</label>
                <select name="role" id="modal-user-role" required class="w-full p-2.5 bg-slate-50 border border-sky-200 rounded-xl font-semibold">
                    <option value="student">STUDENT (Sinh viên - Đăng ký vé & tích lũy ĐRL)</option>
                    <option value="organizer">ORGANIZER (Cán bộ Khoa - Quản lý sự kiện & điểm danh theo đơn vị)</option>
                    <option value="admin">ADMIN (Quản trị viên Ban Thường vụ - Toàn quyền)</option>
                </select>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Khoa / Đơn vị phân công</label>
                <select name="department_id" id="modal-user-dept" class="w-full p-2.5 bg-slate-50 border border-sky-200 rounded-xl">
                    <option value="">--- Không thuộc khoa (Hoặc Đoàn trường) ---</option>
                    <?php foreach ($departments as $d): ?>
                        <option value="<?= $d['id'] ?>">
                            <?= htmlspecialchars($d['name']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Tên đơn vị hiển thị (Nếu là Organizer)</label>
                <input type="text" name="organizer_unit" id="modal-user-unit" placeholder="VD: Liên chi đoàn Khoa Công nghệ Thông tin" class="w-full p-2.5 bg-slate-50 border border-sky-200 rounded-xl">
            </div>

            <div class="flex justify-end space-x-2 pt-2">
                <button type="button" onclick="closeEditRoleModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
                    Hủy bỏ
                </button>
                <button type="submit" class="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition">
                    Lưu phân quyền
                </button>
            </div>
        </form>
    </div>
</div>

<script>
function openEditRoleModal(user) {
    document.getElementById('modal-user-id').value = user.id;
    document.getElementById('modal-user-name').innerText = user.full_name + ' (@' + user.username + ')';
    document.getElementById('modal-user-role').value = user.role;
    document.getElementById('modal-user-dept').value = user.department_id || '';
    document.getElementById('modal-user-unit').value = user.organizer_unit || '';
    document.getElementById('role-modal').classList.remove('hidden');
}

function closeEditRoleModal() {
    document.getElementById('role-modal').classList.add('hidden');
}
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
