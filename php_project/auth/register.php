<?php
/**
 * TRANG ĐĂNG KÝ TÀI KHOẢN SINH VIÊN (PHP THUẦN & MYSQL - RBAC)
 */
require_once __DIR__ . '/../config/functions.php';

if (isLoggedIn()) {
    header('Location: ../index.php');
    exit;
}

$error = '';
$fullName = '';
$email = '';
$studentId = '';
$className = '';
$phone = '';
$deptId = 1;

$pdo = Database::getConnection();
$departments = $pdo->query("SELECT * FROM departments ORDER BY id ASC")->fetchAll();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $fullName = trim($_POST['full_name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $studentId = trim($_POST['student_id'] ?? '');
    $className = trim($_POST['class_name'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $deptId = (int)($_POST['department_id'] ?? 1);
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';

    if (empty($fullName) || empty($email) || empty($studentId) || empty($password)) {
        $error = 'Vui lòng điền đầy đủ các thông tin bắt buộc (*)!';
    } elseif ($password !== $confirmPassword) {
        $error = 'Mật khẩu xác nhận không khớp!';
    } else {
        // Kiểm tra trùng email hoặc student_id
        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = :email OR student_id = :sid OR username = :uname LIMIT 1");
        $stmt->execute([':email' => $email, ':sid' => $studentId, ':uname' => $studentId]);
        if ($stmt->fetch()) {
            $error = 'Mã sinh viên hoặc Email đã được đăng ký trên hệ thống!';
        } else {
            // Hash password
            $hashed = password_hash($password, PASSWORD_BCRYPT);
            $insert = $pdo->prepare("INSERT INTO users (username, password, full_name, email, phone, role, student_id, class_name, department_id, faculty_id) 
                                     VALUES (:uname, :pwd, :name, :email, :phone, 'student', :sid, :cls, :dept, :fac)");
            $insert->execute([
                ':uname' => $studentId,
                ':pwd' => $hashed,
                ':name' => $fullName,
                ':email' => $email,
                ':phone' => $phone,
                ':sid' => $studentId,
                ':cls' => $className,
                ':dept' => $deptId,
                ':fac' => $deptId
            ]);
            $newId = (int)$pdo->lastInsertId();

            // Tự động đăng nhập
            $_SESSION['user'] = [
                'id' => $newId,
                'username' => $studentId,
                'full_name' => $fullName,
                'email' => $email,
                'role' => 'student',
                'department_id' => $deptId,
                'student_id' => $studentId,
                'class_name' => $className,
                'organizer_unit' => null,
                'avatar' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'
            ];

            setFlash('success', 'Đăng ký tài khoản sinh viên thành công!');
            header('Location: ../index.php');
            exit;
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đăng ký tài khoản - Cổng Sự kiện ĐHHP</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
    </style>
</head>
<body class="bg-sky-50/40 min-h-screen flex items-center justify-center p-4">
    <div class="max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-sky-100 space-y-6 my-8">
        <div class="text-center space-y-2">
            <div class="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center mx-auto text-xl font-bold shadow-xs">
                <i class="fa-solid fa-user-plus"></i>
            </div>
            <h1 class="text-xl font-extrabold text-slate-900">Đăng Ký Tài Khoản Sinh Viên</h1>
            <p class="text-xs text-slate-500">Đại học Hải Phòng — Tích lũy Điểm Rèn Luyện qua từng hoạt động</p>
        </div>

        <?php if (!empty($error)): ?>
            <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center">
                <i class="fa-solid fa-circle-exclamation mr-2"></i>
                <span><?= htmlspecialchars($error) ?></span>
            </div>
        <?php endif; ?>

        <form method="POST" action="register.php" class="space-y-3.5 text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Họ và tên sinh viên *</label>
                    <input type="text" name="full_name" value="<?= htmlspecialchars($fullName) ?>" required placeholder="VD: Nguyễn Văn An" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Mã số sinh viên (MSV) *</label>
                    <input type="text" name="student_id" value="<?= htmlspecialchars($studentId) ?>" required placeholder="VD: 22010150" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Khoa / Viện trực thuộc *</label>
                    <select name="department_id" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                        <?php foreach ($departments as $d): ?>
                            <option value="<?= $d['id'] ?>" <?= $deptId == $d['id'] ? 'selected' : '' ?>>
                                <?= htmlspecialchars($d['name']) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Lớp sinh hoạt / Chi đoàn *</label>
                    <input type="text" name="class_name" value="<?= htmlspecialchars($className) ?>" required placeholder="VD: ĐH CNTT K23A" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Email sinh viên ĐHHP *</label>
                    <input type="email" name="email" value="<?= htmlspecialchars($email) ?>" required placeholder="VD: an.nv22@sv.dhhp.edu.vn" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Số điện thoại liên hệ</label>
                    <input type="text" name="phone" value="<?= htmlspecialchars($phone) ?>" placeholder="VD: 0912345678" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Mật khẩu *</label>
                    <input type="password" name="password" required placeholder="Nhập mật khẩu" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Xác nhận mật khẩu *</label>
                    <input type="password" name="confirm_password" required placeholder="Nhập lại mật khẩu" class="w-full px-3 py-2 bg-slate-50 border border-sky-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none">
                </div>
            </div>

            <button type="submit" class="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition mt-2">
                Hoàn tất đăng ký & Đăng nhập
            </button>
        </form>

        <div class="text-center text-xs text-slate-500 space-x-1 pt-2 border-t border-sky-100">
            <span>Đã có tài khoản?</span>
            <a href="login.php" class="text-sky-600 font-bold hover:underline">Đăng nhập</a>
        </div>
    </div>
</body>
</html>
