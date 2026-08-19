<?php
/**
 * HEADER TEMPLATE - HPUNI EVENTS
 * Navbar phân quyền động theo vai trò (ADMIN, ORGANIZER, STUDENT)
 */
require_once __DIR__ . '/../config/functions.php';

$currentUser = getCurrentUser();
$studentPoints = 0;
$unreadCount = 0;

if ($currentUser && $currentUser['role'] === 'student') {
    $studentPoints = getStudentTotalTrainingPoints((int)$currentUser['id']);
    $unreadCount = getUnreadNotificationsCount((int)$currentUser['id']);
} elseif ($currentUser) {
    $unreadCount = getUnreadNotificationsCount((int)$currentUser['id']);
}

$currentPage = basename($_SERVER['PHP_SELF']);
$currentRole = $currentUser['role'] ?? 'guest';
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= isset($pageTitle) ? htmlspecialchars($pageTitle) . ' - ' : '' ?>HPUni Events — Quản lý Sự kiện Đoàn - Hội ĐHHP (PHP Pure & MySQL)</title>
    <!-- Tailwind CSS CDN -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <!-- QR Code Generator & Scanner CDN -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
    <script src="https://unpkg.com/html5-qrcode"></script>
    <!-- Chart.js CDN for Dashboard -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body {
            font-family: 'Plus Jakarta Sans', sans-serif;
            background-color: #f8fafc;
        }
    </style>
</head>
<body class="min-h-screen flex flex-col text-slate-800 bg-slate-50">
    <!-- Top micro banner Đoàn trường -->
    <div class="bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 text-white text-xs py-1.5 px-4 shadow-sm">
        <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center space-x-2 font-medium">
                <span class="w-2 h-2 rounded-full bg-cyan-200 inline-block animate-pulse"></span>
                <span>ĐOÀN TNCS HỒ CHÍ MINH - HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC HẢI PHÒNG</span>
                <span class="hidden md:inline text-sky-200">|</span>
                <span class="hidden md:inline text-sky-100">Hệ thống Phân quyền Chuẩn RBAC 2026</span>
            </div>
            <div class="flex items-center space-x-4 text-xs">
                <?php if ($currentUser && $currentUser['role'] === 'student'): ?>
                    <div class="flex items-center bg-white/20 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/30 text-white">
                        <i class="fa-solid fa-award text-amber-300 mr-1.5"></i>
                        <span>Điểm rèn luyện: <strong class="text-amber-200 font-bold">+<?= $studentPoints ?> ĐRL</strong></span>
                    </div>
                <?php elseif ($currentUser && $currentUser['role'] === 'organizer'): ?>
                    <div class="flex items-center bg-white/20 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/30 text-white">
                        <i class="fa-solid fa-building-user text-sky-200 mr-1.5"></i>
                        <span>Đơn vị: <strong><?= htmlspecialchars($currentUser['organizer_unit'] ?? 'Khoa trực thuộc') ?></strong></span>
                    </div>
                <?php elseif ($currentUser && $currentUser['role'] === 'admin'): ?>
                    <div class="flex items-center bg-white/20 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/30 text-white">
                        <i class="fa-solid fa-shield-halved text-amber-300 mr-1.5"></i>
                        <span>Quyền hạn: <strong>Ban Thường vụ Toàn Trường</strong></span>
                    </div>
                <?php endif; ?>
                <span class="text-sky-100 text-[11px]"><i class="fa-solid fa-database mr-1"></i> MySQL</span>
            </div>
        </div>
    </div>

    <!-- Main Navigation Bar -->
    <header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-sky-100 shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
            <div class="flex items-center justify-between h-16">
                <!-- Brand Logo -->
                <a href="index.php" class="flex items-center space-x-3 group">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm border border-sky-400/30 group-hover:scale-105 transition">
                        <i class="fa-solid fa-graduation-cap text-amber-300"></i>
                    </div>
                    <div>
                        <div class="flex items-center space-x-2">
                            <span class="font-bold text-slate-900 text-base leading-tight tracking-tight">HPUni Events</span>
                            <span class="text-[10px] uppercase font-semibold bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">ĐHHP</span>
                        </div>
                        <p class="text-[11px] text-sky-600 leading-tight">Quản lý Sự kiện Đoàn - Hội</p>
                    </div>
                </a>

                <!-- Role-Specific Navigation Menu (Menu theo Mục 18) -->
                <nav class="hidden xl:flex items-center space-x-1 text-xs font-semibold">
                    <?php if ($currentRole === 'admin'): ?>
                        <!-- ADMIN MENU -->
                        <a href="dashboard.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'dashboard.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-chart-pie mr-1 text-sky-600"></i> Dashboard
                        </a>
                        <a href="index.php" class="px-2.5 py-1.5 rounded-lg transition <?= ($currentPage === 'index.php' && !isset($_GET['status'])) ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-regular fa-calendar mr-1 text-sky-600"></i> Sự kiện toàn trường
                        </a>
                        <a href="index.php?status=pending" class="px-2.5 py-1.5 rounded-lg transition <?= (isset($_GET['status']) && $_GET['status'] === 'pending') ? 'bg-amber-50 text-amber-800 font-bold border border-amber-200' : 'text-amber-700 hover:bg-amber-50' ?>">
                            <i class="fa-solid fa-clipboard-check mr-1 text-amber-600"></i> Duyệt sự kiện
                        </a>
                        <a href="users.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'users.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-user-gear mr-1 text-sky-600"></i> Người dùng
                        </a>
                        <a href="departments.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'departments.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-sitemap mr-1 text-sky-600"></i> Đơn vị/Khoa
                        </a>
                        <a href="attendees.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'attendees.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-users mr-1 text-sky-600"></i> Người tham dự
                        </a>
                        <a href="notifications.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'notifications.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-bullhorn mr-1 text-sky-600"></i> Thông báo
                        </a>
                        <a href="audit-logs.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'audit-logs.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-clock-rotate-left mr-1 text-sky-600"></i> Nhật ký
                        </a>

                    <?php elseif ($currentRole === 'organizer'): ?>
                        <!-- ORGANIZER MENU -->
                        <a href="dashboard.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'dashboard.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-chart-pie mr-1 text-sky-600"></i> Dashboard
                        </a>
                        <a href="index.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'index.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-regular fa-calendar mr-1 text-sky-600"></i> Sự kiện của tôi
                        </a>
                        <a href="event-create.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'event-create.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-plus-circle mr-1 text-sky-600"></i> Tạo sự kiện
                        </a>
                        <a href="attendees.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'attendees.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-users mr-1 text-sky-600"></i> Người đăng ký
                        </a>
                        <a href="checkin.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'checkin.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-qrcode mr-1 text-sky-600"></i> Điểm danh QR
                        </a>
                        <a href="notifications.php" class="px-2.5 py-1.5 rounded-lg transition <?= $currentPage === 'notifications.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-envelope-open-text mr-1 text-sky-600"></i> Thông báo
                        </a>

                    <?php else: ?>
                        <!-- STUDENT & GUEST MENU -->
                        <a href="index.php" class="px-3 py-1.5 rounded-lg transition <?= $currentPage === 'index.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                            <i class="fa-solid fa-house mr-1 text-sky-600"></i> Trang chủ
                        </a>
                        <a href="index.php" class="px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-sky-700 hover:bg-sky-50/50">
                            <i class="fa-regular fa-calendar mr-1 text-sky-600"></i> Sự kiện
                        </a>
                        <?php if ($currentUser && $currentUser['role'] === 'student'): ?>
                            <a href="my-tickets.php" class="px-3 py-1.5 rounded-lg transition <?= $currentPage === 'my-tickets.php' ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200' : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/50' ?>">
                                <i class="fa-solid fa-ticket mr-1 text-sky-600"></i> Vé của tôi
                            </a>
                            <a href="my-tickets.php#history" class="px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-sky-700 hover:bg-sky-50/50">
                                <i class="fa-solid fa-clock-rotate-left mr-1 text-sky-600"></i> Lịch sử tham gia
                            </a>
                            <a href="my-tickets.php#points" class="px-3 py-1.5 rounded-lg transition text-slate-600 hover:text-sky-700 hover:bg-sky-50/50">
                                <i class="fa-solid fa-award mr-1 text-amber-500"></i> Điểm rèn luyện
                            </a>
                        <?php endif; ?>
                    <?php endif; ?>
                </nav>

                <!-- Right Action Buttons & Auth Profile -->
                <div class="flex items-center space-x-3">
                    <?php if ($currentUser && in_array($currentUser['role'], ['organizer', 'admin'])): ?>
                        <a href="event-create.php" class="hidden sm:inline-flex items-center px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition">
                            <i class="fa-solid fa-circle-plus mr-1.5"></i> Tạo sự kiện
                        </a>
                    <?php endif; ?>

                    <?php if ($currentUser): ?>
                        <a href="notifications.php" class="relative p-2 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition" title="Thông báo">
                            <i class="fa-regular fa-bell text-lg"></i>
                            <?php if ($unreadCount > 0): ?>
                                <span class="absolute top-1 right-1 w-4 h-4 bg-sky-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                                    <?= $unreadCount ?>
                                </span>
                            <?php endif; ?>
                        </a>

                        <!-- User Profile Dropdown -->
                        <div class="relative group">
                            <button class="flex items-center space-x-2 p-1.5 pl-2 rounded-xl border border-sky-100 hover:border-sky-200 bg-sky-50/50 hover:bg-sky-100/60 transition text-left">
                                <img src="<?= htmlspecialchars($currentUser['avatar'] ?? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80') ?>" alt="avatar" class="w-7 h-7 rounded-full object-cover border border-sky-200">
                                <div class="hidden sm:block pr-1">
                                    <div class="text-xs font-semibold text-slate-800 leading-tight"><?= htmlspecialchars($currentUser['full_name']) ?></div>
                                    <div class="text-[10px] text-sky-700 font-medium leading-tight">
                                        <?= $currentUser['role'] === 'student' ? 'Sinh viên' : ($currentUser['role'] === 'organizer' ? 'Ban Tổ Chức' : 'Quản trị Đoàn') ?>
                                    </div>
                                </div>
                                <i class="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                            </button>

                            <div class="hidden group-hover:block absolute right-0 mt-1 w-64 bg-white rounded-2xl shadow-xl border border-sky-100 py-2 z-50">
                                <div class="px-4 py-2 border-b border-slate-100">
                                    <p class="text-xs font-bold text-slate-900"><?= htmlspecialchars($currentUser['full_name']) ?></p>
                                    <p class="text-[11px] text-slate-500"><?= htmlspecialchars($currentUser['email']) ?></p>
                                    <?php if (!empty($currentUser['student_id'])): ?>
                                        <p class="text-[10px] text-sky-700 font-semibold mt-0.5">MSV: <?= htmlspecialchars($currentUser['student_id']) ?></p>
                                    <?php endif; ?>
                                    <?php if (!empty($currentUser['organizer_unit'])): ?>
                                        <p class="text-[10px] text-sky-800 font-medium mt-0.5"><?= htmlspecialchars($currentUser['organizer_unit']) ?></p>
                                    <?php endif; ?>
                                </div>
                                <a href="auth/logout.php" class="block px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-semibold">
                                    <i class="fa-solid fa-arrow-right-from-bracket mr-2"></i> Đăng xuất
                                </a>
                            </div>
                        </div>
                    <?php else: ?>
                        <a href="auth/login.php" class="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-sm">
                            Đăng nhập
                        </a>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </header>

    <?php if ($msg = getFlash('success')): ?>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div class="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center shadow-xs">
                <i class="fa-solid fa-circle-check text-base mr-2.5 text-emerald-600"></i>
                <span><?= htmlspecialchars($msg) ?></span>
            </div>
        </div>
    <?php endif; ?>

    <?php if ($err = getFlash('error')): ?>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div class="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center shadow-xs">
                <i class="fa-solid fa-circle-exclamation text-base mr-2.5 text-rose-600"></i>
                <span><?= htmlspecialchars($err) ?></span>
            </div>
        </div>
    <?php endif; ?>
