<?php
/**
 * NHẬT KÝ HỆ THỐNG (AUDIT LOGS - ADMIN ONLY)
 * Theo dõi mọi thao tác phê duyệt, cấm tổ chức, tạo và sửa sự kiện
 */
require_once __DIR__ . '/config/functions.php';

requireAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$actionFilter = $_GET['action'] ?? 'all';
$search = trim($_GET['search'] ?? '');

$sql = "SELECT * FROM audit_logs WHERE 1=1";
$params = [];

if ($actionFilter !== 'all') {
    $sql .= " AND action = :act";
    $params[':act'] = $actionFilter;
}

if (!empty($search)) {
    $sql .= " AND (user_name LIKE :s1 OR details LIKE :s2 OR target_type LIKE :s3)";
    $params[':s1'] = "%{$search}%";
    $params[':s2'] = "%{$search}%";
    $params[':s3'] = "%{$search}%";
}

$sql .= " ORDER BY id DESC LIMIT 200";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$logs = $stmt->fetchAll();

$pageTitle = "Nhật ký Hệ thống";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center space-x-2 text-xs font-bold text-sky-700 uppercase tracking-wider mb-1">
                <i class="fa-solid fa-clock-rotate-left text-sky-600"></i>
                <span>Truy Vết & An Ninh Hệ Thống ĐHHP</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">
                Nhật Ký Thao Tác Hệ Thống (Audit Logs)
            </h1>
            <p class="text-xs text-slate-500 mt-1">
                Ghi nhận minh bạch lịch sử duyệt sự kiện, cấm tổ chức, điểm danh và điều chỉnh quyền hạn.
            </p>
        </div>
    </div>

    <!-- Filter Bar -->
    <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
        <form method="GET" action="audit-logs.php" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
                <label class="block font-bold text-slate-700 mb-1">Lọc loại hành động</label>
                <select name="action" onchange="this.form.submit()" class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl">
                    <option value="all" <?= $actionFilter === 'all' ? 'selected' : '' ?>>Tất cả hành động</option>
                    <option value="APPROVE_EVENT" <?= $actionFilter === 'APPROVE_EVENT' ? 'selected' : '' ?>>Phê duyệt sự kiện (APPROVE_EVENT)</option>
                    <option value="BAN_EVENT" <?= $actionFilter === 'BAN_EVENT' ? 'selected' : '' ?>>Cấm tổ chức sự kiện (BAN_EVENT)</option>
                    <option value="CREATE_EVENT" <?= $actionFilter === 'CREATE_EVENT' ? 'selected' : '' ?>>Tạo sự kiện mới (CREATE_EVENT)</option>
                    <option value="UPDATE_EVENT" <?= $actionFilter === 'UPDATE_EVENT' ? 'selected' : '' ?>>Cập nhật sự kiện (UPDATE_EVENT)</option>
                    <option value="CHECKIN_ATTENDEE" <?= $actionFilter === 'CHECKIN_ATTENDEE' ? 'selected' : '' ?>>Điểm danh check-in (CHECKIN_ATTENDEE)</option>
                    <option value="UPDATE_USER_ROLE" <?= $actionFilter === 'UPDATE_USER_ROLE' ? 'selected' : '' ?>>Cập nhật phân quyền (UPDATE_USER_ROLE)</option>
                </select>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Tìm kiếm chi tiết</label>
                <div class="flex items-center space-x-1">
                    <input type="text" name="search" value="<?= htmlspecialchars($search) ?>" placeholder="Tên người thực hiện, nội dung chi tiết..." class="w-full p-2 bg-slate-50 border border-sky-100 rounded-xl">
                    <button type="submit" class="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-700">
                        <i class="fa-solid fa-magnifying-glass"></i>
                    </button>
                </div>
            </div>
        </form>
    </div>

    <!-- Logs Table -->
    <div class="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
                <thead>
                    <tr class="bg-sky-50/70 text-slate-700 border-b border-sky-100 font-bold">
                        <th class="py-3.5 px-4">Thời gian</th>
                        <th class="py-3.5 px-4">Người thực hiện</th>
                        <th class="py-3.5 px-4">Vai trò</th>
                        <th class="py-3.5 px-4">Hành động</th>
                        <th class="py-3.5 px-4">Chi tiết thao tác</th>
                        <th class="py-3.5 px-4">Địa chỉ IP</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($logs)): ?>
                        <tr>
                            <td colspan="6" class="text-center py-8 text-slate-400">Không có bản ghi nhật ký nào.</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($logs as $l): ?>
                            <tr class="hover:bg-sky-50/30 transition">
                                <td class="py-3 px-4 text-slate-500 font-mono whitespace-nowrap">
                                    <?= formatDateTimeVN($l['created_at']) ?>
                                </td>
                                <td class="py-3 px-4 font-bold text-slate-900">
                                    <?= htmlspecialchars($l['user_name']) ?>
                                </td>
                                <td class="py-3 px-4">
                                    <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase <?= $l['user_role'] === 'admin' ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800' ?>">
                                        <?= htmlspecialchars($l['user_role']) ?>
                                    </span>
                                </td>
                                <td class="py-3 px-4 font-mono font-bold text-sky-700">
                                    <?= htmlspecialchars($l['action']) ?>
                                </td>
                                <td class="py-3 px-4 text-slate-700">
                                    <?= htmlspecialchars($l['details']) ?>
                                </td>
                                <td class="py-3 px-4 font-mono text-slate-400 text-[11px]">
                                    <?= htmlspecialchars($l['ip_address'] ?? '127.0.0.1') ?>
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
