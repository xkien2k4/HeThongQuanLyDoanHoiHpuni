<?php
/**
 * TẠO SỰ KIỆN MỚI (PHP & MYSQL - RBAC ISOLATION)
 * ORGANIZER: Tự động gán department_id của mình, status = 'pending' (chờ Đoàn trường duyệt)
 * ADMIN: Chọn bất kỳ department_id nào, có thể set status = 'approved' trực tiếp
 */
require_once __DIR__ . '/config/functions.php';

// Chặn sinh viên và khách
requireOrganizerOrAdmin();

$currentUser = getCurrentUser();
$pdo = Database::getConnection();
$error = '';
$success = '';

$departments = $pdo->query("SELECT * FROM departments WHERE status = 'active' ORDER BY id ASC")->fetchAll();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!validateCsrfToken($_POST['csrf_token'] ?? '')) {
        $error = 'Mã bảo mật CSRF không hợp lệ! Vui lòng tải lại trang.';
    } else {
        $title = trim($_POST['title'] ?? '');
        $category = $_POST['category'] ?? 'academic';
        $description = trim($_POST['description'] ?? '');
        $content = trim($_POST['content'] ?? '');
        $location = trim($_POST['location'] ?? '');
        $startDate = $_POST['start_date'] ?? '';
        $endDate = $_POST['end_date'] ?? '';
        $regDeadline = $_POST['registration_deadline'] ?? '';
        $quota = (int)($_POST['quota'] ?? 200);
        $trainingPoints = (int)($_POST['training_points'] ?? 5);
        $targetAudience = trim($_POST['target_audience'] ?? 'Sinh viên toàn trường');
        $bannerUrl = trim($_POST['banner_url'] ?? '');
        $organizerContact = trim($_POST['organizer_contact'] ?? '');

        // RBAC: Quyết định department_id và status
        if ($currentUser['role'] === 'organizer') {
            $departmentId = (int)$currentUser['department_id'];
            $organizerName = $currentUser['organizer_unit'] ?? 'Liên chi đoàn Khoa';
            $status = 'pending'; // Organizer tạo luôn luôn là Chờ duyệt (Pending)
        } else {
            // ADMIN
            $departmentId = (int)($_POST['department_id'] ?? $currentUser['department_id']);
            $deptStmt = $pdo->prepare("SELECT name FROM departments WHERE id = :id");
            $deptStmt->execute([':id' => $departmentId]);
            $deptRow = $deptStmt->fetch();
            $organizerName = $deptRow['name'] ?? 'Ban Thường vụ Đoàn Trường';
            $status = $_POST['status'] ?? 'approved';
        }

        if (empty($bannerUrl)) {
            $bannerUrl = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80';
        }

        if (empty($title) || empty($description) || empty($location) || empty($startDate) || empty($endDate) || empty($regDeadline)) {
            $error = 'Vui lòng điền đầy đủ các thông tin bắt buộc (*)!';
        } elseif ($quota <= 0) {
            $error = 'Chỉ tiêu số lượng tham dự phải lớn hơn 0!';
        } else {
            try {
                $sql = "INSERT INTO events (
                            title, category, department_id, banner_url, description, content,
                            organizer, organizer_contact, location, start_date, end_date,
                            start_time, end_time, registration_deadline, quota, capacity,
                            training_points, target_audience, status, created_by,
                            approved_by, approved_at
                        ) VALUES (
                            :title, :category, :dept_id, :banner, :description, :content,
                            :organizer, :contact, :location, :start_date, :end_date,
                            :start_time, :end_time, :reg_deadline, :quota, :capacity,
                            :training_points, :target_audience, :status, :created_by,
                            :approved_by, :approved_at
                        )";

                $approvedBy = ($status === 'approved') ? "{$currentUser['full_name']} (Admin Đoàn)" : null;
                $approvedAt = ($status === 'approved') ? date('Y-m-d H:i:s') : null;

                $stmt = $pdo->prepare($sql);
                $stmt->execute([
                    ':title' => $title,
                    ':category' => $category,
                    ':dept_id' => $departmentId,
                    ':banner' => $bannerUrl,
                    ':description' => $description,
                    ':content' => $content,
                    ':organizer' => $organizerName,
                    ':contact' => $organizerContact,
                    ':location' => $location,
                    ':start_date' => $startDate,
                    ':end_date' => $endDate,
                    ':start_time' => $startDate,
                    ':end_time' => $endDate,
                    ':reg_deadline' => $regDeadline,
                    ':quota' => $quota,
                    ':capacity' => $quota,
                    ':training_points' => $trainingPoints,
                    ':target_audience' => $targetAudience,
                    ':status' => $status,
                    ':created_by' => $currentUser['id'],
                    ':approved_by' => $approvedBy,
                    ':approved_at' => $approvedAt
                ]);

                $newId = $pdo->lastInsertId();
                logAudit((int)$currentUser['id'], $currentUser['full_name'], $currentUser['role'], 'CREATE_EVENT', 'events', (int)$newId, "Tạo sự kiện mới '{$title}' với trạng thái {$status}");

                setFlash('success', ($currentUser['role'] === 'organizer') 
                    ? "Tạo sự kiện thành công! Kế hoạch đã được chuyển đến Ban Thường vụ Đoàn trường để phê duyệt."
                    : "Khởi tạo và duyệt sự kiện toàn trường thành công!");

                header("Location: event-detail.php?id={$newId}");
                exit;

            } catch (Exception $e) {
                $error = 'Lỗi hệ thống: ' . $e->getMessage();
            }
        }
    }
}

$pageTitle = "Tạo Sự kiện mới";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
    <div class="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs space-y-6">
        <div class="flex items-center justify-between border-b border-sky-50 pb-4">
            <div>
                <h1 class="text-xl font-extrabold text-slate-900 flex items-center">
                    <i class="fa-solid fa-calendar-plus text-sky-600 mr-2.5"></i>
                    Khởi Tạo Kế Hoạch Sự Kiện Mới
                </h1>
                <p class="text-xs text-slate-500 mt-1">
                    <?= $currentUser['role'] === 'organizer' 
                        ? 'Đơn vị phụ trách: <strong class="text-sky-700">' . htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa trực thuộc') . '</strong> (Sẽ gửi duyệt tới Đoàn trường)' 
                        : '<span class="text-emerald-700 font-bold">Quyền Quản trị viên: Có thể duyệt trực tiếp hoặc phân bổ cho các Khoa</span>' ?>
                </p>
            </div>
            <a href="index.php" class="text-xs text-slate-500 hover:text-sky-600 font-semibold">
                <i class="fa-solid fa-arrow-left mr-1"></i> Quay lại
            </a>
        </div>

        <?php if (!empty($error)): ?>
            <div class="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center">
                <i class="fa-solid fa-circle-exclamation mr-2 text-rose-600"></i>
                <span><?= htmlspecialchars($error) ?></span>
            </div>
        <?php endif; ?>

        <form method="POST" action="event-create.php" class="space-y-6 text-xs">
            <?= csrfInput() ?>

            <!-- Title & Category -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="md:col-span-2">
                    <label class="block font-bold text-slate-700 mb-1.5">Tên sự kiện / Hoạt động *</label>
                    <input type="text" name="title" required placeholder="VD: Hội thảo Nghiên cứu Khoa học Sinh viên 2026" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Danh mục hoạt động *</label>
                    <select name="category" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                        <option value="academic">Học thuật & AI</option>
                        <option value="volunteering">Tình nguyện & Hiến máu</option>
                        <option value="sports_arts">Văn nghệ - Thể thao</option>
                        <option value="skills">Kỹ năng & Hướng nghiệp</option>
                        <option value="ceremony">Đại hội & Tọa đàm</option>
                    </select>
                </div>
            </div>

            <!-- Department selection (Admin only vs Organizer locked) -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Đơn vị tổ chức / Khoa trực thuộc *</label>
                    <?php if ($currentUser['role'] === 'admin'): ?>
                        <select name="department_id" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                            <?php foreach ($departments as $d): ?>
                                <option value="<?= $d['id'] ?>">
                                    <?= htmlspecialchars($d['name']) ?> (<?= htmlspecialchars($d['code']) ?>)
                                </option>
                            <?php endforeach; ?>
                        </select>
                    <?php else: ?>
                        <input type="text" disabled value="<?= htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa của bạn') ?>" class="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 font-semibold cursor-not-allowed">
                        <p class="text-[11px] text-sky-600 mt-1"><i class="fa-solid fa-lock mr-1"></i> Khóa theo quyền hạn của tài khoản cán bộ Khoa</p>
                    <?php endif; ?>
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Email / Số điện thoại liên hệ BTC</label>
                    <input type="text" name="organizer_contact" placeholder="VD: lcd_cntt@dhhp.edu.vn / 0912345678" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Location & Audience -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Địa điểm tổ chức *</label>
                    <input type="text" name="location" required placeholder="VD: Hội trường A1, 171 Phan Đăng Lưu, Kiến An" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Đối tượng tham gia</label>
                    <input type="text" name="target_audience" value="Sinh viên toàn trường Đại học Hải Phòng" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Times: Start, End, Deadline -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Thời gian bắt đầu *</label>
                    <input type="datetime-local" name="start_date" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Thời gian kết thúc *</label>
                    <input type="datetime-local" name="end_date" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Hạn chót đăng ký vé *</label>
                    <input type="datetime-local" name="registration_deadline" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Quota, Training Points & Banner URL -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Chỉ tiêu số lượng (Vé) *</label>
                    <input type="number" name="quota" min="1" value="200" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800 font-bold">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Điểm rèn luyện tích lũy (+ĐRL) *</label>
                    <input type="number" name="training_points" min="1" max="20" value="5" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-amber-700 font-bold">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Ảnh Banner (URL)</label>
                    <input type="url" name="banner_url" placeholder="https://..." value="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Description & Content -->
            <div class="space-y-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Mô tả tóm tắt sự kiện *</label>
                    <textarea name="description" rows="3" required placeholder="Mô tả mục đích và ý nghĩa sự kiện..." class="w-full p-3 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800"></textarea>
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Nội dung chi tiết chương trình</label>
                    <textarea name="content" rows="4" placeholder="Lịch trình cụ thể, diễn giả, quyền lợi sinh viên..." class="w-full p-3 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800"></textarea>
                </div>
            </div>

            <?php if ($currentUser['role'] === 'admin'): ?>
                <div class="p-4 bg-sky-50 rounded-2xl border border-sky-100">
                    <label class="block font-bold text-slate-700 mb-1.5">Trạng thái phê duyệt sự kiện ban đầu</label>
                    <div class="flex items-center space-x-4">
                        <label class="inline-flex items-center space-x-2">
                            <input type="radio" name="status" value="approved" checked class="text-sky-600">
                            <span class="font-semibold text-emerald-700">Duyệt & Mở đăng ký ngay (Approved)</span>
                        </label>
                        <label class="inline-flex items-center space-x-2">
                            <input type="radio" name="status" value="pending" class="text-sky-600">
                            <span class="font-semibold text-amber-700">Chờ duyệt (Pending)</span>
                        </label>
                    </div>
                </div>
            <?php endif; ?>

            <div class="flex justify-end space-x-3 pt-4 border-t border-sky-50">
                <a href="index.php" class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
                    Hủy bỏ
                </a>
                <button type="submit" class="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition">
                    <i class="fa-solid fa-check mr-1.5"></i> Hoàn tất Khởi tạo
                </button>
            </div>
        </form>
    </div>
</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
