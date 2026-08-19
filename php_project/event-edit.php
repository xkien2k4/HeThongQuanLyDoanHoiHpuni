<?php
/**
 * CHỈNH SỬA SỰ KIỆN (PHP & MYSQL - RBAC ISOLATION)
 * Bắt buộc kiểm tra quyền sở hữu đơn vị: assertCanManageEvent()
 * ORGANIZER sửa sự kiện đơn vị khác -> Chặn HTTP 403 Forbidden
 */
require_once __DIR__ . '/config/functions.php';

requireOrganizerOrAdmin();

$currentUser = getCurrentUser();
$eventId = (int)($_GET['id'] ?? ($_POST['id'] ?? 0));

if ($eventId <= 0) {
    setFlash('error', 'Mã sự kiện không hợp lệ!');
    header('Location: index.php');
    exit;
}

// Bắt buộc xác thực quyền sở hữu - Throws 403 nếu cố tình sửa sự kiện Khoa khác
$event = assertCanManageEvent($currentUser, $eventId);
$pdo = Database::getConnection();
$error = '';

$departments = $pdo->query("SELECT * FROM departments WHERE status = 'active' ORDER BY id ASC")->fetchAll();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!validateCsrfToken($_POST['csrf_token'] ?? '')) {
        $error = 'Mã bảo mật CSRF không hợp lệ!';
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

        // Department handling
        if ($currentUser['role'] === 'admin') {
            $departmentId = (int)($_POST['department_id'] ?? $event['department_id']);
        } else {
            // Organizer cannot switch department
            $departmentId = (int)$event['department_id'];
        }

        if (empty($title) || empty($description) || empty($location) || empty($startDate) || empty($endDate) || empty($regDeadline)) {
            $error = 'Vui lòng điền đầy đủ các trường thông tin bắt buộc (*)!';
        } else {
            try {
                $sql = "UPDATE events SET 
                            title = :title,
                            category = :category,
                            department_id = :dept_id,
                            banner_url = :banner,
                            description = :description,
                            content = :content,
                            organizer_contact = :contact,
                            location = :location,
                            start_date = :start_date,
                            end_date = :end_date,
                            start_time = :start_time,
                            end_time = :end_time,
                            registration_deadline = :reg_deadline,
                            quota = :quota,
                            capacity = :capacity,
                            training_points = :training_points,
                            target_audience = :target_audience
                        WHERE id = :id";

                $stmt = $pdo->prepare($sql);
                $stmt->execute([
                    ':title' => $title,
                    ':category' => $category,
                    ':dept_id' => $departmentId,
                    ':banner' => $bannerUrl,
                    ':description' => $description,
                    ':content' => $content,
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
                    ':id' => $eventId
                ]);

                logAudit((int)$currentUser['id'], $currentUser['full_name'], $currentUser['role'], 'UPDATE_EVENT', 'events', $eventId, "Cập nhật thông tin sự kiện '{$title}'");

                setFlash('success', "Cập nhật sự kiện '{$title}' thành công!");
                header("Location: event-detail.php?id={$eventId}");
                exit;

            } catch (Exception $e) {
                $error = 'Lỗi hệ thống: ' . $e->getMessage();
            }
        }
    }
}

$pageTitle = "Chỉnh sửa Sự kiện";
require_once __DIR__ . '/includes/header.php';
?>

<main class="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
    <div class="bg-white rounded-3xl border border-sky-100 p-6 sm:p-8 shadow-xs space-y-6">
        <div class="flex items-center justify-between border-b border-sky-50 pb-4">
            <div>
                <h1 class="text-xl font-extrabold text-slate-900 flex items-center">
                    <i class="fa-solid fa-pen-to-square text-sky-600 mr-2.5"></i>
                    Chỉnh Sửa Sự Kiện #<?= $event['id'] ?>
                </h1>
                <p class="text-xs text-slate-500 mt-1">
                    Đơn vị phụ trách: <strong class="text-sky-700"><?= htmlspecialchars($event['department_name'] ?? $event['organizer']) ?></strong>
                </p>
            </div>
            <a href="event-detail.php?id=<?= $event['id'] ?>" class="text-xs text-slate-500 hover:text-sky-600 font-semibold">
                <i class="fa-solid fa-arrow-left mr-1"></i> Quay lại chi tiết
            </a>
        </div>

        <?php if (!empty($error)): ?>
            <div class="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center">
                <i class="fa-solid fa-circle-exclamation mr-2 text-rose-600"></i>
                <span><?= htmlspecialchars($error) ?></span>
            </div>
        <?php endif; ?>

        <form method="POST" action="event-edit.php" class="space-y-6 text-xs">
            <input type="hidden" name="id" value="<?= $event['id'] ?>">
            <?= csrfInput() ?>

            <!-- Title & Category -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="md:col-span-2">
                    <label class="block font-bold text-slate-700 mb-1.5">Tên sự kiện / Hoạt động *</label>
                    <input type="text" name="title" value="<?= htmlspecialchars($event['title']) ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800 font-semibold">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Danh mục hoạt động *</label>
                    <select name="category" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                        <option value="academic" <?= $event['category'] === 'academic' ? 'selected' : '' ?>>Học thuật & AI</option>
                        <option value="volunteering" <?= $event['category'] === 'volunteering' ? 'selected' : '' ?>>Tình nguyện & Hiến máu</option>
                        <option value="sports_arts" <?= $event['category'] === 'sports_arts' ? 'selected' : '' ?>>Văn nghệ - Thể thao</option>
                        <option value="skills" <?= $event['category'] === 'skills' ? 'selected' : '' ?>>Kỹ năng & Hướng nghiệp</option>
                        <option value="ceremony" <?= $event['category'] === 'ceremony' ? 'selected' : '' ?>>Đại hội & Tọa đàm</option>
                    </select>
                </div>
            </div>

            <!-- Department selection (Admin only vs Organizer locked) -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Khoa / Đơn vị phụ trách *</label>
                    <?php if ($currentUser['role'] === 'admin'): ?>
                        <select name="department_id" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                            <?php foreach ($departments as $d): ?>
                                <option value="<?= $d['id'] ?>" <?= (int)$event['department_id'] === (int)$d['id'] ? 'selected' : '' ?>>
                                    <?= htmlspecialchars($d['name']) ?> (<?= htmlspecialchars($d['code']) ?>)
                                </option>
                            <?php endforeach; ?>
                        </select>
                    <?php else: ?>
                        <input type="text" disabled value="<?= htmlspecialchars($event['department_name'] ?? 'Khoa trực thuộc') ?>" class="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 font-semibold cursor-not-allowed">
                        <p class="text-[11px] text-sky-600 mt-1"><i class="fa-solid fa-lock mr-1"></i> Khóa theo quyền hạn của tài khoản cán bộ Khoa</p>
                    <?php endif; ?>
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Email / Số điện thoại liên hệ BTC</label>
                    <input type="text" name="organizer_contact" value="<?= htmlspecialchars($event['organizer_contact'] ?? '') ?>" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Location & Audience -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Địa điểm tổ chức *</label>
                    <input type="text" name="location" value="<?= htmlspecialchars($event['location']) ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Đối tượng tham gia</label>
                    <input type="text" name="target_audience" value="<?= htmlspecialchars($event['target_audience'] ?? '') ?>" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Times -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Thời gian bắt đầu *</label>
                    <input type="datetime-local" name="start_date" value="<?= date('Y-m-d\TH:i', strtotime($event['start_date'])) ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Thời gian kết thúc *</label>
                    <input type="datetime-local" name="end_date" value="<?= date('Y-m-d\TH:i', strtotime($event['end_date'])) ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Hạn chót đăng ký vé *</label>
                    <input type="datetime-local" name="registration_deadline" value="<?= date('Y-m-d\TH:i', strtotime($event['registration_deadline'])) ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Quota, Training Points & Banner URL -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Chỉ tiêu số lượng (Vé) *</label>
                    <input type="number" name="quota" min="1" value="<?= (int)$event['quota'] ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800 font-bold">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Điểm rèn luyện tích lũy (+ĐRL) *</label>
                    <input type="number" name="training_points" min="1" max="20" value="<?= (int)$event['training_points'] ?>" required class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-amber-700 font-bold">
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Ảnh Banner (URL)</label>
                    <input type="url" name="banner_url" value="<?= htmlspecialchars($event['banner_url'] ?? '') ?>" class="w-full p-2.5 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800">
                </div>
            </div>

            <!-- Description & Content -->
            <div class="space-y-4">
                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Mô tả tóm tắt sự kiện *</label>
                    <textarea name="description" rows="3" required class="w-full p-3 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800"><?= htmlspecialchars($event['description']) ?></textarea>
                </div>

                <div>
                    <label class="block font-bold text-slate-700 mb-1.5">Nội dung chi tiết chương trình</label>
                    <textarea name="content" rows="4" class="w-full p-3 bg-slate-50 border border-sky-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none text-xs text-slate-800"><?= htmlspecialchars($event['content'] ?? '') ?></textarea>
                </div>
            </div>

            <div class="flex justify-end space-x-3 pt-4 border-t border-sky-50">
                <a href="event-detail.php?id=<?= $event['id'] ?>" class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
                    Hủy bỏ
                </a>
                <button type="submit" class="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition">
                    <i class="fa-solid fa-check mr-1.5"></i> Lưu Thay Đổi
                </button>
            </div>
        </form>
    </div>
</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
