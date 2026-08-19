<?php
/**
 * ĐĂNG XUẤT TÀI KHOẢN (PHP THUẦN)
 */
require_once __DIR__ . '/../config/functions.php';

$_SESSION = [];
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $params["path"], $params["domain"],
        $params["secure"], $params["httponly"]
    );
}
session_destroy();

session_start();
setFlash('success', 'Đã đăng xuất tài khoản an toàn.');
header('Location: login.php');
exit;
