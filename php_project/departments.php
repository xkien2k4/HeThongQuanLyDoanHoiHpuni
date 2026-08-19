<?php
/**
 * QUẢN LÝ ĐƠN VỊ / KHOA / VIỆN (ADMIN ONLY - RBAC)
 */
require_once __DIR__ . '/config/functions.php';

requireAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

$departments = $pdo->query("SELECT d.*, 
                                   (SELECT COUNT(*) FROM users WHERE department_id = d.id AND role = 'organizer') as organizer_count,
                                   (SELECT COUNT(*) FROM events WHERE department_id = d.id) as event_count,
                                   (SELECT COUNT(*) FROM attendees a JOIN events e ON a.event_id = e.id WHERE e.department_id = d.id AND a.status != 'cancelled') as total_attendees
                            FROM departments d
                            ORDER BY d.id ASC")->fetchAll();

$pageTitle = "Đơn vị & Khoa Trực thuộc";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <div class="flex items-center space-x-2 text-xs font-bold text-sky-700 uppercase tracking-wider mb-1">
                <i class="fa-solid fa-sitemap text-sky-600"></i>
                <span>Cơ Cấu Tổ Chức Đoàn - Hội ĐHHP</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">
                Danh Sách Khoa & Đơn Vị Trực Thuộc
            </h1>
            <p class="text-xs text-slate-500 mt-1">
                Mỗi đơn vị được phân quyền độc lập (Data Isolation), chỉ cán bộ của đơn vị mới có quyền tạo và quản lý sự kiện của đơn vị mình.
            </p>
        </div>
    </div>

    <!-- Departments Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <?php foreach ($departments as $d): ?>
            <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between">
                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                            <?= htmlspecialchars($d['code']) ?>
                        </span>
                        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Hoạt động
                        </span>
                    </div>

                    <h3 class="text-sm font-bold text-slate-900 leading-snug">
                        <?= htmlspecialchars($d['name']) ?>
                    </h3>
                </div>

                <div class="grid grid-cols-3 gap-2 pt-3 border-t border-sky-50 text-center text-xs">
                    <div class="p-2 bg-slate-50 rounded-xl">
                        <span class="text-[10px] text-slate-400 block">Sự kiện</span>
                        <strong class="text-slate-800 font-extrabold"><?= (int)$d['event_count'] ?></strong>
                    </div>
                    <div class="p-2 bg-sky-50 rounded-xl">
                        <span class="text-[10px] text-sky-600 block">Cán bộ</span>
                        <strong class="text-sky-800 font-extrabold"><?= (int)$d['organizer_count'] ?></strong>
                    </div>
                    <div class="p-2 bg-blue-50 rounded-xl">
                        <span class="text-[10px] text-blue-600 block">Lượt ĐK</span>
                        <strong class="text-blue-800 font-extrabold"><?= (int)$d['total_attendees'] ?></strong>
                    </div>
                </div>

                <div class="pt-1">
                    <a href="index.php?department_id=<?= $d['id'] ?>" class="block w-full text-center py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs rounded-xl transition">
                        Xem sự kiện của đơn vị này
                    </a>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
