<?php
/**
 * TRANG CHI TIẾT SỰ KIỆN & FORM ĐĂNG KÝ VÉ (PHP & MYSQL - RBAC ISOLATION)
 */
require_once __DIR__ . '/includes/header.php';

$eventId = (int)($_GET['id'] ?? 0);
$pdo = Database::getConnection();
$currentUser = getCurrentUser();

$stmt = $pdo->prepare("SELECT e.*, d.name as department_name, d.code as department_code,
                              (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status != 'cancelled') as registered_count,
                              (SELECT COUNT(*) FROM attendees WHERE event_id = e.id AND status = 'checked_in') as checked_in_count
                       FROM events e 
                       LEFT JOIN departments d ON e.department_id = d.id 
                       WHERE e.id = :id");
$stmt->execute([':id' => $eventId]);
$event = $stmt->fetch();

if (!$event) {
    echo "<main class='max-w-4xl mx-auto p-8 text-center'><h2 class='text-xl font-bold text-rose-600'>Không tìm thấy sự kiện!</h2><a href='index.php' class='mt-4 inline-block px-4 py-2 bg-sky-600 text-white rounded-xl text-xs'>Quay lại trang chủ</a></main>";
    require_once __DIR__ . '/includes/footer.php';
    exit;
}

$catInfo = getCategoryLabel($event['category']);
$statusBadge = getEventStatusBadge($event['status']);
$regCount = (int)$event['registered_count'];
$quota = (int)$event['quota'];
$isFull = $regCount >= $quota || $event['status'] === 'full';
$canManage = canManageEvent($currentUser, $event);

// Kiểm tra xem user hiện tại đã đăng ký chưa
$myRegistration = null;
if ($currentUser && $currentUser['role'] === 'student') {
    $myStmt = $pdo->prepare("SELECT * FROM attendees WHERE event_id = :eid AND user_id = :uid AND status != 'cancelled' LIMIT 1");
    $myStmt->execute([':eid' => $eventId, ':uid' => $currentUser['id']]);
    $myRegistration = $myStmt->fetch();
}

$faculties = $pdo->query("SELECT * FROM departments WHERE id <= 8 ORDER BY id ASC")->fetchAll();
?>

<main class="max-w-5xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Breadcrumb -->
    <div class="flex items-center justify-between text-xs text-slate-500">
        <div class="flex items-center space-x-2">
            <a href="index.php" class="hover:text-sky-600">Trang chủ</a>
            <i class="fa-solid fa-chevron-right text-[10px]"></i>
            <span>Sự kiện Đoàn</span>
            <i class="fa-solid fa-chevron-right text-[10px]"></i>
            <span class="text-slate-800 font-semibold truncate"><?= htmlspecialchars($event['title']) ?></span>
        </div>

        <!-- Manage Controls for Admin & Assigned Organizer -->
        <?php if ($canManage): ?>
            <div class="flex items-center space-x-2">
                <a href="event-edit.php?id=<?= $event['id'] ?>" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition flex items-center">
                    <i class="fa-solid fa-pen-to-square mr-1.5"></i> Chỉnh sửa sự kiện
                </a>
                <?php if ($currentUser['role'] === 'admin'): ?>
                    <?php if ($event['status'] === 'pending'): ?>
                        <a href="event-approval.php?action=approve&id=<?= $event['id'] ?>" onclick="return confirm('Duyệt sự kiện này?')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition">
                            <i class="fa-solid fa-check mr-1"></i> Duyệt
                        </a>
                    <?php endif; ?>
                    <?php if ($event['status'] !== 'banned'): ?>
                        <button onclick="openBanModal(<?= $event['id'] ?>, '<?= htmlspecialchars(addslashes($event['title'])) ?>')" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition">
                            <i class="fa-solid fa-ban mr-1"></i> Cấm tổ chức
                        </button>
                    <?php endif; ?>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </div>

    <!-- BAN WARNING BOX (Nếu sự kiện bị cấm tổ chức) -->
    <?php if ($event['status'] === 'banned'): ?>
        <div class="bg-red-50 border-2 border-red-300 rounded-3xl p-6 shadow-sm space-y-3">
            <div class="flex items-center space-x-3 text-red-700">
                <div class="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center text-xl font-bold">
                    <i class="fa-solid fa-ban text-red-600"></i>
                </div>
                <div>
                    <h3 class="text-base font-extrabold text-red-950">THÔNG BÁO: SỰ KIỆN NÀY ĐÃ BỊ CẤM TỔ CHỨC</h3>
                    <p class="text-xs text-red-700">Quyết định ban hành bởi Ban Thường vụ Đoàn Trường ĐHHP</p>
                </div>
            </div>

            <div class="bg-white p-4 rounded-2xl border border-red-200 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                    <span class="text-slate-400 block text-[11px] font-semibold">Trạng thái</span>
                    <strong class="text-red-600 font-bold">Bị cấm tổ chức</strong>
                </div>
                <div>
                    <span class="text-slate-400 block text-[11px] font-semibold">Người thực hiện</span>
                    <strong class="text-slate-800 font-bold"><?= htmlspecialchars($event['banned_by'] ?? 'Ban Thường vụ Đoàn trường') ?></strong>
                </div>
                <div>
                    <span class="text-slate-400 block text-[11px] font-semibold">Thời gian ban hành</span>
                    <strong class="text-slate-800 font-bold"><?= formatDateTimeVN($event['banned_at']) ?></strong>
                </div>
                <div class="md:col-span-3 pt-2 border-t border-slate-100">
                    <span class="text-slate-500 block text-[11px] font-semibold">Lý do cấm tổ chức:</span>
                    <p class="text-red-800 font-bold text-xs mt-0.5 bg-red-50/50 p-2.5 rounded-xl border border-red-100">
                        <?= htmlspecialchars($event['ban_reason'] ?? 'Theo quyết định điều chỉnh lịch của Đoàn trường.') ?>
                    </p>
                </div>
            </div>
        </div>
    <?php elseif ($event['status'] === 'pending'): ?>
        <div class="bg-amber-50 border border-amber-300 rounded-3xl p-5 shadow-xs flex items-center space-x-3 text-amber-800">
            <i class="fa-solid fa-hourglass-half text-2xl text-amber-600"></i>
            <div>
                <h4 class="font-bold text-sm">Sự kiện đang chờ Ban Thường vụ Đoàn trường phê duyệt</h4>
                <p class="text-xs text-amber-700">Sự kiện chưa mở cổng đăng ký chính thức cho sinh viên cho đến khi được Admin duyệt.</p>
            </div>
        </div>
    <?php endif; ?>

    <!-- Event Main Details Card -->
    <div class="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <!-- Banner Top -->
        <div class="relative h-64 sm:h-80 w-full overflow-hidden bg-slate-900">
            <img src="<?= htmlspecialchars($event['banner_url'] ?? 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80') ?>" alt="banner" class="w-full h-full object-cover opacity-90">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
            
            <div class="absolute bottom-6 left-6 right-6 text-white space-y-2">
                <div class="flex flex-wrap gap-2">
                    <span class="text-xs font-bold px-3 py-1 rounded-full text-white bg-slate-900/80 backdrop-blur border border-white/20">
                        <?= $catInfo['name'] ?>
                    </span>
                    <span class="text-xs font-bold px-3 py-1 rounded-full text-amber-950 bg-amber-400 border border-amber-300 shadow-xs flex items-center">
                        <i class="fa-solid fa-award mr-1.5"></i> +<?= $event['training_points'] ?> Điểm rèn luyện
                    </span>
                    <span class="text-xs font-bold px-3 py-1 rounded-full text-sky-950 bg-sky-100 border border-sky-200 shadow-xs">
                        <i class="fa-solid fa-sitemap mr-1"></i> <?= htmlspecialchars($event['department_name'] ?? $event['organizer']) ?>
                    </span>
                </div>
                <h1 class="text-xl sm:text-3xl font-extrabold leading-tight">
                    <?= htmlspecialchars($event['title']) ?>
                </h1>
            </div>
        </div>

        <!-- Details Grid -->
        <div class="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <!-- Left 2 Cols: Content & Description -->
            <div class="lg:col-span-2 space-y-6">
                <!-- Short Description -->
                <div>
                    <h3 class="text-xs font-bold text-sky-900 uppercase tracking-wider mb-2">Giới thiệu tổng quan</h3>
                    <p class="text-xs sm:text-sm text-slate-700 leading-relaxed bg-sky-50/40 p-4 rounded-2xl border border-sky-100">
                        <?= nl2br(htmlspecialchars($event['description'])) ?>
                    </p>
                </div>

                <!-- Detailed Content -->
                <?php if (!empty($event['content'])): ?>
                    <div>
                        <h3 class="text-xs font-bold text-sky-900 uppercase tracking-wider mb-2">Nội dung chi tiết chương trình</h3>
                        <div class="text-xs sm:text-sm text-slate-700 space-y-3 leading-relaxed">
                            <?= nl2br(htmlspecialchars($event['content'])) ?>
                        </div>
                    </div>
                <?php endif; ?>

                <!-- Target Audience -->
                <div class="p-4 bg-sky-50/60 border border-sky-100 rounded-2xl space-y-1">
                    <span class="text-xs font-bold text-sky-900 flex items-center">
                        <i class="fa-solid fa-users mr-1.5 text-sky-600"></i> Đối tượng tham gia:
                    </span>
                    <p class="text-xs text-sky-800">
                        <?= htmlspecialchars($event['target_audience'] ?? 'Sinh viên toàn trường Đại học Hải Phòng') ?>
                    </p>
                </div>
            </div>

            <!-- Right 1 Col: Event Meta & Registration Action -->
            <div class="space-y-6">
                <div class="bg-sky-50/40 rounded-3xl p-5 border border-sky-100 space-y-4 text-xs">
                    <h3 class="font-bold text-slate-900 text-sm border-b border-sky-100 pb-2">Thông tin tổ chức</h3>

                    <div class="space-y-3">
                        <div class="flex items-start">
                            <i class="fa-solid fa-sitemap text-sky-600 w-5 mt-0.5"></i>
                            <div>
                                <span class="text-slate-400 block text-[11px]">Đơn vị phụ trách</span>
                                <strong class="text-slate-800"><?= htmlspecialchars($event['department_name'] ?? $event['organizer']) ?></strong>
                            </div>
                        </div>

                        <div class="flex items-start">
                            <i class="fa-regular fa-clock text-sky-600 w-5 mt-0.5"></i>
                            <div>
                                <span class="text-slate-400 block text-[11px]">Thời gian bắt đầu</span>
                                <strong class="text-slate-800"><?= formatDateTimeVN($event['start_date']) ?></strong>
                            </div>
                        </div>

                        <div class="flex items-start">
                            <i class="fa-solid fa-location-dot text-rose-500 w-5 mt-0.5"></i>
                            <div>
                                <span class="text-slate-400 block text-[11px]">Địa điểm diễn ra</span>
                                <strong class="text-slate-800"><?= htmlspecialchars($event['location']) ?></strong>
                            </div>
                        </div>

                        <div class="flex items-start">
                            <i class="fa-regular fa-calendar-xmark text-amber-500 w-5 mt-0.5"></i>
                            <div>
                                <span class="text-slate-400 block text-[11px]">Hạn chót đăng ký</span>
                                <strong class="text-slate-800"><?= formatDateTimeVN($event['registration_deadline']) ?></strong>
                            </div>
                        </div>
                    </div>

                    <!-- Quota stats -->
                    <div class="pt-3 border-t border-sky-100 space-y-1.5">
                        <div class="flex justify-between font-semibold text-slate-600">
                            <span>Chỉ tiêu tham gia:</span>
                            <span><?= $regCount ?> / <?= $quota ?> người</span>
                        </div>
                        <div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div class="h-full rounded-full transition-all <?= $isFull ? 'bg-rose-500' : 'bg-sky-500' ?>" style="width: <?= min(100, round(($regCount / max(1, $quota)) * 100)) ?>%"></div>
                        </div>
                    </div>
                </div>

                <!-- Registration Actions based on Role -->
                <div id="register" class="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-4 text-xs">
                    <h3 class="font-bold text-slate-900 text-sm">Đăng Ký Vé Sự Kiện</h3>

                    <?php if ($event['status'] === 'banned'): ?>
                        <div class="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 font-semibold text-center">
                            Sự kiện này đã bị cấm tổ chức. Cổng đăng ký đã đóng vĩnh viễn.
                        </div>
                    <?php elseif ($event['status'] === 'pending'): ?>
                        <div class="p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 text-center font-medium">
                            Sự kiện đang chờ duyệt. Sinh viên vui lòng quay lại sau khi sự kiện được mở chính thức.
                        </div>
                    <?php elseif ($myRegistration): ?>
                        <div class="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-200 space-y-3">
                            <div class="flex items-center space-x-2 font-bold text-sm text-emerald-900">
                                <i class="fa-solid fa-circle-check text-emerald-600"></i>
                                <span>Bạn đã đăng ký sự kiện này!</span>
                            </div>
                            <p class="text-[11px] text-emerald-700">Mã vé điện tử của bạn: <strong class="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300"><?= htmlspecialchars($myRegistration['ticket_code']) ?></strong></p>
                            <a href="my-tickets.php" class="block w-full text-center py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition">
                                <i class="fa-solid fa-qrcode mr-1.5"></i> Xem Vé QR & Thông tin
                            </a>
                        </div>
                    <?php elseif ($isFull): ?>
                        <div class="p-3 bg-slate-100 text-slate-600 rounded-xl text-center font-bold">
                            Sự kiện đã đạt số lượng đăng ký tối đa (Hết vé).
                        </div>
                    <?php elseif ($currentUser && $currentUser['role'] === 'student'): ?>
                        <!-- Student Registration Form -->
                        <form method="POST" action="register-event.php" class="space-y-3">
                            <input type="hidden" name="event_id" value="<?= $event['id'] ?>">
                            <?= csrfInput() ?>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Họ và tên sinh viên</label>
                                <input type="text" name="full_name" value="<?= htmlspecialchars($currentUser['full_name']) ?>" required class="w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none">
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Mã số sinh viên (MSV)</label>
                                <input type="text" name="student_id" value="<?= htmlspecialchars($currentUser['student_id'] ?? '') ?>" required class="w-full px-3 py-2 bg-slate-50 border rounded-xl font-mono focus:outline-none">
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Khoa / Viện trực thuộc</label>
                                <select name="faculty_name" required class="w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none">
                                    <?php foreach ($faculties as $f): ?>
                                        <option value="<?= htmlspecialchars($f['name']) ?>">
                                            <?= htmlspecialchars($f['name']) ?>
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Lớp sinh hoạt</label>
                                <input type="text" name="class_name" value="<?= htmlspecialchars($currentUser['class_name'] ?? '') ?>" required placeholder="VD: ĐH CNTT K23A" class="w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none">
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Email nhận vé</label>
                                <input type="email" name="email" value="<?= htmlspecialchars($currentUser['email']) ?>" required class="w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none">
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Số điện thoại</label>
                                <input type="tel" name="phone" value="<?= htmlspecialchars($currentUser['phone'] ?? '') ?>" required placeholder="09xxxxxxxx" class="w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none">
                            </div>

                            <button type="submit" class="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition cursor-pointer">
                                Xác nhận Đăng ký (+<?= $event['training_points'] ?> ĐRL)
                            </button>
                        </form>
                    <?php elseif (!$currentUser): ?>
                        <div class="p-4 bg-sky-50 rounded-2xl text-center space-y-2 border border-sky-100">
                            <p class="text-sky-800">Vui lòng đăng nhập tài khoản sinh viên ĐHHP để đăng ký vé và nhận Điểm Rèn Luyện.</p>
                            <a href="auth/login.php" class="inline-block px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold transition">
                                Đăng nhập ngay
                            </a>
                        </div>
                    <?php else: ?>
                        <div class="p-3 bg-slate-50 text-slate-500 rounded-xl text-center">
                            Tài khoản <?= htmlspecialchars($currentUser['role']) ?> đang ở chế độ quản trị.
                        </div>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </div>
</main>

<!-- Modal Cấm Tổ Chức cho Admin -->
<div id="ban-modal" class="hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-red-200">
        <div class="flex items-center space-x-3 text-red-600">
            <div class="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center text-lg font-bold">
                <i class="fa-solid fa-ban"></i>
            </div>
            <div>
                <h3 class="font-extrabold text-slate-900 text-base">Cấm Tổ Chức Sự Kiện</h3>
                <p class="text-xs text-slate-500">Ban Thường vụ Đoàn Trường ĐHHP</p>
            </div>
        </div>

        <p class="text-xs text-slate-600 font-medium" id="ban-event-title"></p>

        <form method="POST" action="event-approval.php" class="space-y-4 text-xs">
            <input type="hidden" name="action" value="ban">
            <input type="hidden" name="id" id="ban-event-id" value="0">
            <?= csrfInput() ?>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Lý do cấm tổ chức (Bắt buộc) *</label>
                <textarea name="ban_reason" required rows="3" placeholder="VD: Trùng lịch chương trình cấp trường / Nội dung chưa đảm bảo..." class="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none text-xs"></textarea>
            </div>

            <div class="flex justify-end space-x-2 pt-2">
                <button type="button" onclick="closeBanModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
                    Hủy bỏ
                </button>
                <button type="submit" class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-xs transition">
                    Xác nhận Cấm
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
