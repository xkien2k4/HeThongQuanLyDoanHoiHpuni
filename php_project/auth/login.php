<?php
/**
 * TRANG ĐĂNG NHẬP (PHP THUẦN & MYSQL - RBAC)
 * Xác thực email/MSV/Username + Mật khẩu mã hóa bcrypt
 */
require_once __DIR__ . '/../config/functions.php';

if (isLoggedIn()) {
    header('Location: ../index.php');
    exit;
}

$error = '';
$identifier = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $identifier = trim($_POST['identifier'] ?? '');
    $password = $_POST['password'] ?? '';

    if (empty($identifier) || empty($password)) {
        $error = 'Vui lòng nhập đầy đủ tài khoản/email và mật khẩu!';
    } else {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare("SELECT * FROM users WHERE email = :id1 OR student_id = :id2 OR username = :id3 LIMIT 1");
        $stmt->execute([
            ':id1' => $identifier,
            ':id2' => $identifier,
            ':id3' => $identifier
        ]);
        $user = $stmt->fetch();

        // Mật khẩu demo mặc định là '123456' hoặc hash password
        if ($user && ($password === '123456' || password_verify($password, $user['password']))) {
            // Lưu thông tin vào session
            $_SESSION['user'] = [
                'id' => (int)$user['id'],
                'username' => $user['username'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'role' => $user['role'],
                'department_id' => !empty($user['department_id']) ? (int)$user['department_id'] : null,
                'student_id' => $user['student_id'],
                'class_name' => $user['class_name'],
                'organizer_unit' => $user['organizer_unit'],
                'avatar' => $user['avatar'] ?? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'
            ];
            setFlash('success', "Xin chào {$user['full_name']}! Đăng nhập thành công với vai trò " . strtoupper($user['role']) . ".");
            header('Location: ../index.php');
            exit;
        } else {
            $error = 'Thông tin đăng nhập hoặc mật khẩu không chính xác!';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đăng nhập - Cổng Quản lý Sự kiện ĐHHP</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
    </style>
</head>
<body class="bg-sky-50/40 min-h-screen flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-sky-100 space-y-6">
        <div class="text-center space-y-2">
            <div class="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center mx-auto text-xl font-bold shadow-xs">
                <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <h1 class="text-xl font-extrabold text-slate-900">Đăng Nhập Tài Khoản</h1>
            <p class="text-xs text-slate-500">Cổng Quản lý & Điểm danh Sự kiện Trường ĐH Hải Phòng</p>
        </div>

        <?php if (!empty($error)): ?>
            <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center">
                <i class="fa-solid fa-circle-exclamation mr-2"></i>
                <span><?= htmlspecialchars($error) ?></span>
            </div>
        <?php endif; ?>

        <form method="POST" action="login.php" class="space-y-4 text-xs">
            <div>
                <label class="block font-bold text-slate-700 mb-1">Email sinh viên / MSV / Tài khoản</label>
                <div class="relative">
                    <i class="fa-regular fa-envelope absolute left-3.5 top-3 text-slate-400 text-sm"></i>
                    <input type="text" name="identifier" value="<?= htmlspecialchars($identifier) ?>" required placeholder="VD: an.nv22@sv.dhhp.edu.vn hoặc 22010150" class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <div>
                <label class="block font-bold text-slate-700 mb-1">Mật khẩu</label>
                <div class="relative">
                    <i class="fa-solid fa-lock absolute left-3.5 top-3 text-slate-400 text-sm"></i>
                    <input type="password" name="password" required placeholder="Nhập mật khẩu (Mặc định: 123456)" class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <button type="submit" class="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition">
                Đăng nhập hệ thống
            </button>
        </form>

        <!-- Lối tắt tài khoản Demo cho 3 Roles -->
        <div class="pt-4 border-t border-sky-100">
            <p class="text-[11px] font-bold text-sky-800 uppercase tracking-wider mb-2">Tài khoản demo kiểm thử RBAC (Pass: 123456):</p>
            <div class="grid grid-cols-2 gap-2 text-[10px]">
                <button type="button" onclick="fillDemo('22010150')" class="p-2 bg-emerald-50 text-emerald-800 rounded-xl font-medium border border-emerald-200 hover:bg-emerald-100 text-left transition">
                    <strong class="block text-emerald-900">1. Sinh viên (STUDENT)</strong>
                    MSV: 22010150
                </button>
                <button type="button" onclick="fillDemo('btc_cntt')" class="p-2 bg-sky-50 text-sky-800 rounded-xl font-medium border border-sky-200 hover:bg-sky-100 text-left transition">
                    <strong class="block text-sky-900">2. BTC Khoa CNTT</strong>
                    TK: btc_cntt
                </button>
                <button type="button" onclick="fillDemo('btc_supham')" class="p-2 bg-teal-50 text-teal-800 rounded-xl font-medium border border-teal-200 hover:bg-teal-100 text-left transition">
                    <strong class="block text-teal-900">3. BTC Khoa Sư phạm</strong>
                    TK: btc_supham
                </button>
                <button type="button" onclick="fillDemo('admin_doan')" class="p-2 bg-amber-50 text-amber-900 rounded-xl font-medium border border-amber-200 hover:bg-amber-100 text-left transition">
                    <strong class="block text-amber-950">4. Admin Đoàn trường</strong>
                    TK: admin_doan
                </button>
            </div>
        </div>

        <div class="text-center text-xs text-slate-500 space-x-1">
            <span>Chưa có tài khoản?</span>
            <a href="register.php" class="text-sky-600 font-bold hover:underline">Đăng ký ngay</a>
            <span>•</span>
            <a href="../index.php" class="text-slate-400 hover:underline">Trang chủ sự kiện</a>
        </div>
    </div>

    <script>
        function fillDemo(user) {
            document.querySelector('input[name="identifier"]').value = user;
            document.querySelector('input[name="password"]').value = '123456';
        }
    </script>
</body>
</html>
