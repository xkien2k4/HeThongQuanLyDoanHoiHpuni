<?php
/**
 * CỔNG QUÉT QR ĐIỂM DANH TRỰC TIẾP (PHP, HTML5-QRCode, MYSQL - RBAC ISOLATION)
 * ORGANIZER: Chỉ quét và chọn sự kiện của đơn vị mình.
 * ADMIN: Quét và chọn sự kiện toàn trường.
 */
$pageTitle = "Quét QR Điểm danh";
require_once __DIR__ . '/includes/header.php';

requireOrganizerOrAdmin();
$currentUser = getCurrentUser();
$pdo = Database::getConnection();

// Lấy danh sách sự kiện theo RBAC
if ($currentUser['role'] === 'organizer') {
    $stmt = $pdo->prepare("SELECT id, title, start_date, location, quota, department_id,
                                  (SELECT COUNT(*) FROM attendees WHERE event_id = events.id AND status != 'cancelled') as registered_count,
                                  (SELECT COUNT(*) FROM attendees WHERE event_id = events.id AND status = 'checked_in') as checked_in_count
                           FROM events 
                           WHERE department_id = :dept_id
                           ORDER BY start_date DESC");
    $stmt->execute([':dept_id' => $currentUser['department_id']]);
    $events = $stmt->fetchAll();
} else {
    // Admin
    $events = $pdo->query("SELECT id, title, start_date, location, quota, department_id,
                                  (SELECT COUNT(*) FROM attendees WHERE event_id = events.id AND status != 'cancelled') as registered_count,
                                  (SELECT COUNT(*) FROM attendees WHERE event_id = events.id AND status = 'checked_in') as checked_in_count
                           FROM events 
                           ORDER BY start_date DESC")->fetchAll();
}

$selectedEventId = (int)($_GET['event_id'] ?? ($events[0]['id'] ?? 0));

// Nếu là Organizer và chọn eventId -> Xác thực quyền sở hữu
if ($selectedEventId > 0 && $currentUser['role'] === 'organizer') {
    assertCanManageEvent($currentUser, $selectedEventId);
}

$currentEvent = null;
foreach ($events as $e) {
    if ((int)$e['id'] === $selectedEventId) {
        $currentEvent = $e;
        break;
    }
}

// Lấy 10 sinh viên vừa check-in gần nhất của sự kiện này
$recentCheckins = [];
if ($selectedEventId > 0) {
    $rStmt = $pdo->prepare("SELECT * FROM attendees 
                            WHERE event_id = :eid AND status = 'checked_in' 
                            ORDER BY checked_in_at DESC LIMIT 10");
    $rStmt->execute([':eid' => $selectedEventId]);
    $recentCheckins = $rStmt->fetchAll();
}
?>

<main class="max-w-6xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
    <!-- Top Selector -->
    <div class="bg-white rounded-3xl p-6 border border-sky-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
            <div class="flex items-center space-x-2 text-xs text-sky-700 font-bold uppercase tracking-wider mb-1">
                <i class="fa-solid fa-qrcode text-sky-600"></i>
                <span>Cổng Điểm Danh Trực Tiếp ĐHHP</span>
            </div>
            <h1 class="text-lg sm:text-xl font-extrabold text-slate-900">
                Quét Mã QR Vé & Tự Động Ghi Nhận +ĐRL
            </h1>
            <p class="text-xs text-slate-500 mt-0.5">
                <?= $currentUser['role'] === 'organizer' 
                    ? 'Đơn vị phụ trách: <strong class="text-sky-700">' . htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa trực thuộc') . '</strong>' 
                    : '<strong class="text-emerald-700">Quyền Quản trị viên toàn trường</strong>' ?>
            </p>
        </div>

        <!-- Choose Event Dropdown -->
        <?php if (!empty($events)): ?>
            <form method="GET" action="checkin.php" class="flex items-center space-x-2 text-xs">
                <span class="text-slate-600 font-bold whitespace-nowrap">Chọn sự kiện:</span>
                <select name="event_id" onchange="this.form.submit()" class="px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none max-w-xs truncate text-xs">
                    <?php foreach ($events as $ev): ?>
                        <option value="<?= $ev['id'] ?>" <?= $selectedEventId === (int)$ev['id'] ? 'selected' : '' ?>>
                            #<?= $ev['id'] ?> - <?= htmlspecialchars($ev['title']) ?> (<?= $ev['checked_in_count'] ?>/<?= $ev['registered_count'] ?>)
                        </option>
                    <?php endforeach; ?>
                </select>
            </form>
        <?php endif; ?>
    </div>

    <?php if (empty($events)): ?>
        <div class="bg-white rounded-3xl border border-sky-100 p-12 text-center text-slate-400 space-y-3">
            <i class="fa-regular fa-calendar-xmark text-4xl text-slate-300"></i>
            <h3 class="font-bold text-slate-700 text-sm">Chưa có sự kiện nào để điểm danh</h3>
            <p class="text-xs text-slate-500">Đơn vị của bạn chưa khởi tạo sự kiện nào hoặc các sự kiện chưa được duyệt.</p>
            <a href="event-create.php" class="inline-block px-4 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold">
                Tạo sự kiện mới
            </a>
        </div>
    <?php else: ?>
        <!-- Scanner & Live Log Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Left: Camera Scanner & Manual Input (7 Cols) -->
            <div class="lg:col-span-7 space-y-6">
                <!-- Camera Scanner Card -->
                <div class="bg-slate-900 rounded-3xl p-6 text-white shadow-md border border-slate-800 space-y-4">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2">
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                            <h2 class="text-xs font-bold tracking-wide">Camera Quét QR Trực Tiếp</h2>
                        </div>
                        <button id="btn-toggle-camera" onclick="toggleCamera()" class="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs rounded-xl border border-slate-700 transition">
                            Bật/Tắt Camera
                        </button>
                    </div>

                    <!-- Live Camera Viewport -->
                    <div class="relative w-full aspect-video bg-black rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800">
                        <div id="qr-reader" class="w-full h-full"></div>
                        <div id="camera-placeholder" class="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-400 bg-slate-950">
                            <i class="fa-solid fa-camera text-4xl mb-3 text-slate-600"></i>
                            <p class="text-xs font-semibold text-slate-300">Nhấn "Bật/Tắt Camera" để quét mã QR vé sinh viên</p>
                            <p class="text-[11px] text-slate-500 mt-1">Hoặc nhập mã vé/MSV vào ô bên dưới</p>
                        </div>
                    </div>

                    <!-- Manual Code Input -->
                    <div class="pt-2">
                        <p class="text-[11px] text-slate-400 font-semibold mb-1.5 uppercase tracking-wider">Hoặc nhập mã vé / MSV thủ công:</p>
                        <form onsubmit="handleManualSubmit(event)" class="flex gap-2">
                            <div class="relative flex-1">
                                <i class="fa-solid fa-barcode absolute left-3.5 top-3 text-slate-500 text-sm"></i>
                                <input type="text" id="manual-ticket-code" placeholder="VD: HP-EVT-882194 hoặc 22010150" class="w-full pl-10 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none font-mono uppercase">
                            </div>
                            <button type="submit" class="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition">
                                Điểm danh
                            </button>
                        </form>
                    </div>
                </div>

                <!-- Result Status Alert Box -->
                <div id="checkin-alert" class="hidden rounded-2xl p-4 border text-xs font-medium space-y-2"></div>
            </div>

            <!-- Right: Realtime Event Stats & Recent Logs (5 Cols) -->
            <div class="lg:col-span-5 space-y-6">
                <!-- Event Mini Stat Card -->
                <?php if ($currentEvent): 
                    $reg = (int)$currentEvent['registered_count'];
                    $chk = (int)$currentEvent['checked_in_count'];
                    $pct = $reg > 0 ? round(($chk / $reg) * 100) : 0;
                ?>
                    <div class="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-3">
                        <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Tiến độ điểm danh sự kiện</h3>
                        <h4 class="text-sm font-extrabold text-slate-900 leading-snug"><?= htmlspecialchars($currentEvent['title']) ?></h4>

                        <div class="grid grid-cols-2 gap-3 pt-1">
                            <div class="p-3 bg-sky-50 rounded-2xl border border-sky-100">
                                <span class="text-[11px] text-sky-700 font-semibold block">Đã đăng ký</span>
                                <strong class="text-xl font-extrabold text-sky-950" id="stat-registered"><?= $reg ?></strong>
                            </div>
                            <div class="p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                                <span class="text-[11px] text-emerald-700 font-semibold block">Đã có mặt</span>
                                <strong class="text-xl font-extrabold text-emerald-950" id="stat-checkedin"><?= $chk ?> (<?= $pct ?>%)</strong>
                            </div>
                        </div>

                        <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div id="stat-progress-bar" class="bg-emerald-600 h-full rounded-full transition-all" style="width: <?= $pct ?>%"></div>
                        </div>
                    </div>
                <?php endif; ?>

                <!-- Live Check-in Log Table -->
                <div class="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden flex flex-col">
                    <div class="p-4 bg-sky-50/50 border-b border-sky-100 flex justify-between items-center">
                        <h3 class="text-xs font-bold text-slate-800 flex items-center">
                            <i class="fa-solid fa-list-check text-sky-600 mr-1.5"></i>
                            Vừa điểm danh gần nhất
                        </h3>
                        <span class="text-[10px] text-slate-400">Tự động ghi nhận</span>
                    </div>

                    <div class="divide-y divide-slate-100 max-h-80 overflow-y-auto" id="recent-logs-container">
                        <?php if (empty($recentCheckins)): ?>
                            <div class="p-6 text-center text-xs text-slate-400" id="empty-log-msg">
                                Chưa có sinh viên nào điểm danh trong sự kiện này.
                            </div>
                        <?php else: ?>
                            <?php foreach ($recentCheckins as $chk): ?>
                                <div class="p-3 hover:bg-sky-50/30 transition flex items-center justify-between text-xs">
                                    <div>
                                        <div class="font-bold text-slate-900"><?= htmlspecialchars($chk['full_name']) ?></div>
                                        <div class="text-[11px] text-slate-500 font-mono">MSV: <?= htmlspecialchars($chk['student_id']) ?> | <?= htmlspecialchars($chk['class_name']) ?></div>
                                    </div>
                                    <div class="text-right">
                                        <span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded text-[10px] border border-emerald-200 block">
                                            +<?= $chk['awarded_points'] ?> ĐRL
                                        </span>
                                        <span class="text-[10px] text-slate-400 mt-0.5 block"><?= formatDateTimeVN($chk['checked_in_at']) ?></span>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        </div>
    <?php endif; ?>
</main>

<script>
let html5QrCode = null;
let isCameraRunning = false;
const currentEventId = <?= $selectedEventId ?>;

function toggleCamera() {
    if (isCameraRunning) {
        stopCamera();
    } else {
        startCamera();
    }
}

function startCamera() {
    document.getElementById('camera-placeholder').classList.add('hidden');
    html5QrCode = new Html5Qrcode("qr-reader");
    
    html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
            sendCheckinRequest(decodedText);
        },
        (errorMessage) => {
            // Ignore frame scan errors
        }
    ).then(() => {
        isCameraRunning = true;
        document.getElementById('btn-toggle-camera').innerText = "Tắt Camera";
    }).catch(err => {
        alert("Không thể truy cập camera: " + err);
        document.getElementById('camera-placeholder').classList.remove('hidden');
    });
}

function stopCamera() {
    if (html5QrCode && isCameraRunning) {
        html5QrCode.stop().then(() => {
            isCameraRunning = false;
            document.getElementById('btn-toggle-camera').innerText = "Bật Camera";
            document.getElementById('camera-placeholder').classList.remove('hidden');
        });
    }
}

function handleManualSubmit(e) {
    e.preventDefault();
    const code = document.getElementById('manual-ticket-code').value.trim();
    if (!code) return;
    sendCheckinRequest(code);
    document.getElementById('manual-ticket-code').value = '';
}

function sendCheckinRequest(ticketCode) {
    const alertBox = document.getElementById('checkin-alert');
    alertBox.className = "rounded-2xl p-4 border text-xs font-medium space-y-1 block bg-sky-50 border-sky-200 text-sky-800";
    alertBox.innerHTML = "<i class='fa-solid fa-spinner fa-spin mr-1.5'></i> Đang xử lý mã: <strong>" + ticketCode + "</strong>...";

    fetch('api/checkin-ajax.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ticket_code: ticketCode,
            event_id: currentEventId
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            alertBox.className = "rounded-2xl p-4 border text-xs font-medium space-y-1 block bg-emerald-50 border-emerald-200 text-emerald-900";
            alertBox.innerHTML = `
                <div class="flex items-center font-bold text-sm text-emerald-700">
                    <i class="fa-solid fa-circle-check text-lg mr-2"></i> ${data.message}
                </div>
                <div class="pt-1 text-slate-600">
                    Sinh viên: <strong>${data.attendee.full_name}</strong> | MSV: <strong>${data.attendee.student_id}</strong> | Lớp: ${data.attendee.class_name}
                </div>
            `;
            updateRecentLogs(data.attendee);
        } else if (data.already_checked_in) {
            alertBox.className = "rounded-2xl p-4 border text-xs font-medium space-y-1 block bg-amber-50 border-amber-300 text-amber-900";
            alertBox.innerHTML = `
                <div class="flex items-center font-bold text-sm text-amber-700">
                    <i class="fa-solid fa-triangle-exclamation text-lg mr-2"></i> ${data.message}
                </div>
            `;
        } else {
            alertBox.className = "rounded-2xl p-4 border text-xs font-medium space-y-1 block bg-rose-50 border-rose-200 text-rose-900";
            alertBox.innerHTML = `
                <div class="flex items-center font-bold text-sm text-rose-700">
                    <i class="fa-solid fa-circle-xmark text-lg mr-2"></i> ${data.message}
                </div>
            `;
        }
    })
    .catch(err => {
        alertBox.className = "rounded-2xl p-4 border text-xs font-medium space-y-1 block bg-rose-50 border-rose-200 text-rose-900";
        alertBox.innerHTML = "Lỗi kết nối máy chủ!";
    });
}

function updateRecentLogs(att) {
    const container = document.getElementById('recent-logs-container');
    const emptyMsg = document.getElementById('empty-log-msg');
    if (emptyMsg) emptyMsg.remove();

    const row = document.createElement('div');
    row.className = "p-3 bg-emerald-50/50 hover:bg-sky-50/30 transition flex items-center justify-between text-xs animate-in fade-in";
    row.innerHTML = `
        <div>
            <div class="font-bold text-slate-900">${att.full_name}</div>
            <div class="text-[11px] text-slate-500 font-mono">MSV: ${att.student_id} | ${att.class_name}</div>
        </div>
        <div class="text-right">
            <span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded text-[10px] border border-emerald-200 block">
                +${att.awarded_points} ĐRL
            </span>
            <span class="text-[10px] text-slate-400 mt-0.5 block">Vừa xong</span>
        </div>
    `;
    container.insertBefore(row, container.firstChild);

    // Update stat numbers
    const chkEl = document.getElementById('stat-checkedin');
    if (chkEl) {
        let current = parseInt(chkEl.innerText) || 0;
        chkEl.innerText = (current + 1);
    }
}
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
