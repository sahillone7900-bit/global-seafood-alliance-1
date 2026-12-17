import { PhpSourceFile } from '../types';

export const PHP_SOURCE_FILES: PhpSourceFile[] = [
  {
    filename: 'database.sql',
    category: 'Database',
    language: 'sql',
    summary: 'Complete FruitGo MySQL schema: users, plans, investments, bank_accounts, transactions, gift_codes, and notifications.',
    content: `-- FruitGo PHP + MySQL Investment Platform Schema
CREATE DATABASE IF NOT EXISTS fruitgo_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fruitgo_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_code VARCHAR(16) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    city VARCHAR(80) DEFAULT '',
    invite_code VARCHAR(20) NOT NULL UNIQUE,
    referred_by INT NULL,
    recharge_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    withdrawable_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_deposits DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_income DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    team_income DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    first_plan_claimed TINYINT(1) NOT NULL DEFAULT 0,
    is_blocked TINYINT(1) NOT NULL DEFAULT 0,
    kyc_status ENUM('unverified', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'unverified',
    kyc_full_name VARCHAR(120) DEFAULT '',
    kyc_doc_id VARCHAR(40) DEFAULT '',
    last_checkin_date DATE NULL,
    weekly_salary_earned DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    monthly_salary_earned DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    last_weekly_salary_date DATE NULL,
    last_monthly_salary_date DATE NULL,
    weekly_salary_unlocked TINYINT(1) NOT NULL DEFAULT 0,
    monthly_salary_unlocked TINYINT(1) NOT NULL DEFAULT 0,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (referred_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(15,2) NOT NULL,
    daily_income DECIMAL(15,2) NOT NULL,
    duration_days INT NOT NULL,
    tier ENUM('popular', 'sweet', 'premium', 'plants') DEFAULT 'popular',
    image_url VARCHAR(500) DEFAULT '',
    description TEXT,
    is_sold_out TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS investments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    plan_id INT NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    daily_income DECIMAL(15,2) NOT NULL,
    duration_days INT NOT NULL,
    days_credited INT NOT NULL DEFAULT 0,
    total_earned DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    status ENUM('active', 'completed') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bank_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    bank_name VARCHAR(120) NOT NULL,
    holder_name VARCHAR(120) NOT NULL,
    account_number VARCHAR(40) NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    txn_code VARCHAR(32) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    category ENUM('deposit', 'withdrawal', 'other_income') NOT NULL,
    title VARCHAR(120) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    fee DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    net_amount DECIMAL(15,2) NOT NULL,
    reference VARCHAR(160) DEFAULT '',
    bank_name VARCHAR(120) DEFAULT '',
    holder_name VARCHAR(120) DEFAULT '',
    account_number VARCHAR(40) DEFAULT '',
    ifsc_code VARCHAR(20) DEFAULT '',
    salary_period ENUM('weekly', 'monthly') NULL,
    status ENUM('pending', 'approved', 'success', 'failed') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gift_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    reward_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    distribution_mode ENUM('fixed', 'random') NOT NULL DEFAULT 'fixed',
    min_reward DECIMAL(15,2) NOT NULL DEFAULT 1.00,
    max_reward DECIMAL(15,2) NOT NULL DEFAULT 9.00,
    max_uses INT NOT NULL DEFAULT 100,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gift_redemptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    gift_code_id INT NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    redeemed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_user_gift (user_id, gift_code_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (gift_code_id) REFERENCES gift_codes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO plans (name, price, daily_income, duration_days, tier, description) VALUES
('Cavendish Banana', 560.00, 26.00, 42, 'popular', 'Premium earning plan with structured daily rewards and multi-level team commission.'),
('Golden Apple', 2700.00, 121.00, 45, 'popular', 'Consistent daily rewards credited directly to your withdrawable wallet.'),
('Dragon Fruit', 4500.00, 210.00, 45, 'popular', 'Accelerated orchard yield allocation with elevated team bonuses.'),
('Rambutan', 9000.00, 440.00, 45, 'premium', 'High-yield exotic harvest tier for active investors.'),
('Pineapple', 16000.00, 820.00, 45, 'premium', 'Top-tier partnership delivering maximum daily returns.');

INSERT INTO gift_codes (code, reward_amount) VALUES
('FRUIT50', 50.00),
('WELCOME110', 110.00);

CREATE TABLE IF NOT EXISTS site_settings (
    id TINYINT UNSIGNED PRIMARY KEY,
    app_name VARCHAR(80) NOT NULL DEFAULT 'FruitGo',
    user_panel_bg VARCHAR(20) NOT NULL DEFAULT '#f8f6f7',
    upi_id VARCHAR(120) NOT NULL,
    upi_merchant_name VARCHAR(120) NOT NULL,
    upi_ch1_name VARCHAR(120) NOT NULL DEFAULT 'FruitGo Pay 1',
    upi_ch1_id VARCHAR(120) NOT NULL DEFAULT 'demo.fruitgo@upi',
    upi_ch1_qr TEXT,
    upi_ch2_name VARCHAR(120) NOT NULL DEFAULT 'FruitGo Pay 2',
    upi_ch2_id VARCHAR(120) NOT NULL DEFAULT 'fruitgo.fast@ybl',
    upi_ch2_qr TEXT,
    upi_ch3_name VARCHAR(120) NOT NULL DEFAULT 'FruitGo Pay 3',
    upi_ch3_id VARCHAR(120) NOT NULL DEFAULT 'fruitgo.vip@okaxis',
    upi_ch3_qr TEXT,
    support_whatsapp VARCHAR(40) NOT NULL,
    telegram_support VARCHAR(160) NOT NULL DEFAULT 'https://t.me/fruitgo_support',
    telegram_channel VARCHAR(160) NOT NULL DEFAULT 'https://t.me/fruitgo_official',
    withdrawal_fee_percent DECIMAL(5,2) NOT NULL DEFAULT 7.00,
    min_withdrawal DECIMAL(15,2) NOT NULL DEFAULT 110.00,
    welcome_bonus DECIMAL(15,2) NOT NULL DEFAULT 110.00,
    announcement_text VARCHAR(255) NOT NULL DEFAULT '',
    level_b_percent DECIMAL(5,2) NOT NULL DEFAULT 8.00,
    level_c_percent DECIMAL(5,2) NOT NULL DEFAULT 4.00,
    level_d_percent DECIMAL(5,2) NOT NULL DEFAULT 2.00,
    daily_checkin_reward DECIMAL(15,2) NOT NULL DEFAULT 10.00,
    weekly_salary_amount DECIMAL(15,2) NOT NULL DEFAULT 500.00,
    weekly_salary_target INT NOT NULL DEFAULT 5,
    monthly_salary_amount DECIMAL(15,2) NOT NULL DEFAULT 2500.00,
    monthly_salary_target INT NOT NULL DEFAULT 20,
    next_weekly_salary_date VARCHAR(20) NOT NULL DEFAULT '2026-12-21',
    next_weekly_salary_amount DECIMAL(15,2) NOT NULL DEFAULT 500.00,
    next_monthly_salary_date VARCHAR(20) NOT NULL DEFAULT '2027-01-01',
    next_monthly_salary_amount DECIMAL(15,2) NOT NULL DEFAULT 2500.00,
    pdf_guide_note VARCHAR(255) NOT NULL DEFAULT 'Official FruitGo Plan Brochure & Investment Schedule.',
    maintenance_mode TINYINT(1) NOT NULL DEFAULT 0,
    require_kyc_withdraw TINYINT(1) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO site_settings (id, app_name, user_panel_bg, upi_id, upi_merchant_name, upi_ch1_name, upi_ch1_id, upi_ch2_name, upi_ch2_id, upi_ch3_name, upi_ch3_id, support_whatsapp, telegram_support, telegram_channel, withdrawal_fee_percent, min_withdrawal, welcome_bonus, announcement_text, level_b_percent, level_c_percent, level_d_percent, daily_checkin_reward, weekly_salary_amount, weekly_salary_target, monthly_salary_amount, monthly_salary_target, next_weekly_salary_date, next_weekly_salary_amount, next_monthly_salary_date, next_monthly_salary_amount, pdf_guide_note, maintenance_mode, require_kyc_withdraw) VALUES
(1, 'FruitGo', '#f8f6f7', 'demo.fruitgo@upi', 'FruitGoDemo', 'FruitGo Pay 1', 'demo.fruitgo@upi', 'FruitGo Pay 2', 'fruitgo.fast@ybl', 'FruitGo Pay 3', 'fruitgo.vip@okaxis', '+91 90000 00000', 'https://t.me/fruitgo_support', 'https://t.me/fruitgo_official', 7.00, 110.00, 110.00, 'Daily orchard rewards settle every 24 hours.', 8.00, 4.00, 2.00, 10.00, 500.00, 5, 2500.00, 20, '2026-12-21', 500.00, '2027-01-01', 2500.00, 'Official FruitGo Plan Brochure & Investment Schedule.', 0, 0)
ON DUPLICATE KEY UPDATE id = id;
`,
  },
  {
    filename: 'config.php',
    category: 'Core & Security',
    language: 'php',
    summary: 'PDO database connection, secure session setup, and helper functions for currency & XSS escaping.',
    content: `<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

$host = getenv('DB_HOST') ?: '127.0.0.1';
$db   = getenv('DB_NAME') ?: 'fruitgo_db';
$user = getenv('DB_USER') ?: 'root';
$pass = getenv('DB_PASS') ?: '';

try {
    $pdo = new PDO("mysql:host={$host};dbname={$db};charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    exit('Database connection failed.');
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function require_user(): int
{
    if (empty($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'user') {
        header('Location: login.php');
        exit;
    }
    return (int) $_SESSION['user_id'];
}

function require_admin(): int
{
    if (empty($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'admin') {
        header('Location: admin_login.php');
        exit;
    }
    return (int) $_SESSION['user_id'];
}
`,
  },
  {
    filename: 'csrf.php',
    category: 'Core & Security',
    language: 'php',
    summary: 'CSRF token generation and verification helpers for all POST actions.',
    content: `<?php
declare(strict_types=1);

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function verify_csrf(): void
{
    $submitted = $_POST['csrf_token'] ?? '';
    $stored = $_SESSION['csrf_token'] ?? '';
    if (!$submitted || !$stored || !hash_equals($stored, $submitted)) {
        http_response_code(403);
        exit('Invalid security token.');
    }
}
`,
  },
  {
    filename: 'register.php',
    category: 'Authentication',
    language: 'php',
    summary: 'FruitGo signup with phone number, password confirmation, and invitation code linking.',
    content: `<?php
require __DIR__ . '/config.php';
require __DIR__ . '/csrf.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();

    $name       = trim($_POST['name'] ?? '');
    $phone      = preg_replace('/\\D+/', '', $_POST['phone'] ?? '');
    $password   = $_POST['password'] ?? '';
    $confirm    = $_POST['confirm_password'] ?? '';
    $inviteUsed = strtoupper(trim($_POST['invite_code'] ?? ''));

    if (strlen($name) < 2) {
        $error = 'Enter your full name.';
    } elseif (strlen($phone) < 10) {
        $error = 'Enter a valid 10-digit mobile number.';
    } elseif (strlen($password) < 6 || $password !== $confirm) {
        $error = 'Passwords must match and be at least 6 characters.';
    } else {
        $referredBy = null;
        if ($inviteUsed !== '') {
            $refStmt = $pdo->prepare('SELECT id FROM users WHERE invite_code = ? LIMIT 1');
            $refStmt->execute([$inviteUsed]);
            $referredBy = $refStmt->fetchColumn() ?: null;
        }

        $userCode   = 'PB' . random_int(100000, 999999);
        $ownInvite  = 'FRUIT' . random_int(100, 999);
        $hash       = password_hash($password, PASSWORD_DEFAULT);

        try {
            $stmt = $pdo->prepare('INSERT INTO users (user_code, name, phone, password, invite_code, referred_by) VALUES (?, ?, ?, ?, ?, ?)');
            $stmt->execute([$userCode, $name, $phone, $hash, $ownInvite, $referredBy]);
            header('Location: login.php?registered=1');
            exit;
        } catch (PDOException $ex) {
            $error = 'Mobile number is already registered.';
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Create Fruitgo Account</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body class="bg-light">
<div class="container py-5" style="max-width:440px;">
  <div class="card border-0 shadow-sm rounded-4 p-4">
    <h1 class="h4 fw-bold mb-1">Create Your Fruitgo Account</h1>
    <p class="text-muted small mb-4">Freshness meets growth — join today.</p>
    <?php if ($error): ?><div class="alert alert-danger py-2 small"><?= e($error) ?></div><?php endif; ?>
    <form method="POST">
      <?= csrf_field() ?>
      <div class="mb-3"><input type="text" name="name" class="form-control rounded-pill" placeholder="Enter your full name" required></div>
      <div class="mb-3"><input type="tel" name="phone" class="form-control rounded-pill" placeholder="+91 Mobile number" required></div>
      <div class="mb-3"><input type="password" name="password" class="form-control rounded-pill" placeholder="Create a strong password" required></div>
      <div class="mb-3"><input type="password" name="confirm_password" class="form-control rounded-pill" placeholder="Re-enter your password" required></div>
      <div class="mb-3"><input type="text" name="invite_code" class="form-control rounded-pill" placeholder="Enter invitation code (optional)"></div>
      <button class="btn btn-danger w-100 rounded-pill fw-semibold">Sign Up</button>
    </form>
    <p class="text-center small mt-3 mb-0">Already have an account? <a href="login.php">Log In</a></p>
  </div>
</div>
</body>
</html>
`,
  },
  {
    filename: 'login.php',
    category: 'Authentication',
    language: 'php',
    summary: 'Phone + password authentication routing investors to dashboard.php and admins to admin_dashboard.php.',
    content: `<?php
require __DIR__ . '/config.php';
require __DIR__ . '/csrf.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $phone = preg_replace('/\\D+/', '', $_POST['phone'] ?? '');
    $pass  = $_POST['password'] ?? '';

    $stmt = $pdo->prepare('SELECT id, name, password, role FROM users WHERE phone = ? LIMIT 1');
    $stmt->execute([$phone]);
    $user = $stmt->fetch();

    if ($user && password_verify($pass, $user['password'])) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $user['id'];
        $_SESSION['name']    = $user['name'];
        $_SESSION['role']    = $user['role'];
        header('Location: ' . ($user['role'] === 'admin' ? 'admin_dashboard.php' : 'dashboard.php'));
        exit;
    }
    $error = 'Invalid mobile number or password.';
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Welcome Back to Fruitgo</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body class="bg-light">
<div class="container py-5" style="max-width:440px;">
  <div class="card border-0 shadow-sm rounded-4 p-4">
    <h1 class="h4 fw-bold mb-1">Welcome Back to Fruitgo</h1>
    <p class="text-muted small mb-4">Freshness you can taste — sign in to continue</p>
    <?php if (isset($_GET['registered'])): ?><div class="alert alert-success py-2 small">Account created! Please sign in.</div><?php endif; ?>
    <?php if ($error): ?><div class="alert alert-danger py-2 small"><?= e($error) ?></div><?php endif; ?>
    <form method="POST">
      <?= csrf_field() ?>
      <div class="mb-3"><input type="tel" name="phone" class="form-control rounded-pill" placeholder="+91 Mobile Number" required></div>
      <div class="mb-3"><input type="password" name="password" class="form-control rounded-pill" placeholder="Password" required></div>
      <button class="btn btn-danger w-100 rounded-pill fw-semibold">Log In</button>
    </form>
    <p class="text-center small mt-3 mb-0">Don't have an account? <a href="register.php">Create Account</a></p>
  </div>
</div>
</body>
</html>
`,
  },
  {
    filename: 'admin_login.php',
    category: 'Admin Panel',
    language: 'php',
    summary: 'Separate Admin Login portal protecting admin_dashboard.php independently from user login.php.',
    content: `<?php
require __DIR__ . '/config.php';
require __DIR__ . '/csrf.php';

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $phone = preg_replace('/\\D+/', '', $_POST['phone'] ?? '');
    $pass  = $_POST['password'] ?? '';

    $stmt = $pdo->prepare("SELECT id, name, password, role FROM users WHERE phone = ? AND role = 'admin' LIMIT 1");
    $stmt->execute([$phone]);
    $admin = $stmt->fetch();

    if ($admin && password_verify($pass, $admin['password'])) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $admin['id'];
        $_SESSION['name']    = $admin['name'];
        $_SESSION['role']    = 'admin';
        header('Location: admin_dashboard.php');
        exit;
    }
    $error = 'Invalid admin credentials or insufficient privileges.';
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Admin Login</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body class="bg-dark text-white d-flex align-items-center min-vh-100">
<div class="container" style="max-width:420px;">
  <div class="card text-dark border-0 shadow-lg rounded-4 p-4">
    <h1 class="h4 fw-bold mb-1">Admin Panel Login</h1>
    <p class="text-muted small mb-4">Separate Admin Console Authentication</p>
    <?php if ($error): ?><div class="alert alert-danger py-2 small"><?= e($error) ?></div><?php endif; ?>
    <form method="POST">
      <?= csrf_field() ?>
      <div class="mb-3"><input type="tel" name="phone" class="form-control rounded-pill" placeholder="Admin Phone" required></div>
      <div class="mb-3"><input type="password" name="password" class="form-control rounded-pill" placeholder="Admin Password" required></div>
      <button class="btn btn-danger w-100 rounded-pill fw-semibold">Login to Admin Panel</button>
    </form>
  </div>
</div>
</body>
</html>
`,
  },
  {
    filename: 'dashboard.php',
    category: 'User App',
    language: 'php',
    summary: 'User Panel handling plan purchases (with ₹110 first-plan bonus), UTR deposit submissions, 7% fee withdrawals, bank accounts, and gift codes.',
    content: `<?php
require __DIR__ . '/config.php';
require __DIR__ . '/csrf.php';

$userId = require_user();
$msg = '';
$err = '';

$siteSettings = $pdo->query('SELECT * FROM site_settings WHERE id = 1')->fetch() ?: [
    'app_name' => 'FruitGo',
    'user_panel_bg' => '#f8f6f7',
    'upi_id' => 'demo.fruitgo@upi',
    'upi_merchant_name' => 'FruitGoDemo',
    'upi_ch1_name' => 'FruitGo Pay 1',
    'upi_ch1_id' => 'demo.fruitgo@upi',
    'upi_ch1_qr' => '',
    'upi_ch2_name' => 'FruitGo Pay 2',
    'upi_ch2_id' => 'fruitgo.fast@ybl',
    'upi_ch2_qr' => '',
    'upi_ch3_name' => 'FruitGo Pay 3',
    'upi_ch3_id' => 'fruitgo.vip@okaxis',
    'upi_ch3_qr' => '',
    'support_whatsapp' => '+91 90000 00000',
    'telegram_support' => 'https://t.me/fruitgo_support',
    'telegram_channel' => 'https://t.me/fruitgo_official',
    'withdrawal_fee_percent' => 7.00,
    'min_withdrawal' => 110.00,
    'welcome_bonus' => 110.00,
    'announcement_text' => '',
    'daily_checkin_reward' => 10.00,
    'weekly_salary_amount' => 500.00,
    'weekly_salary_target' => 5,
    'monthly_salary_amount' => 2500.00,
    'monthly_salary_target' => 20,
    'maintenance_mode' => 0,
    'require_kyc_withdraw' => 0,
];

$invCountStmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE referred_by = ?');
$invCountStmt->execute([$userId]);
$directInvitesCount = (int) $invCountStmt->fetchColumn();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'claim_salary') {
        $period = ($_POST['period'] ?? 'weekly') === 'monthly' ? 'monthly' : 'weekly';
        $target = $period === 'weekly' ? (int) ($siteSettings['weekly_salary_target'] ?? 5) : (int) ($siteSettings['monthly_salary_target'] ?? 20);
        $reward = $period === 'weekly' ? (float) ($siteSettings['weekly_salary_amount'] ?? 500) : (float) ($siteSettings['monthly_salary_amount'] ?? 2500);
        $uSalStmt = $pdo->prepare('SELECT is_blocked, weekly_salary_unlocked, monthly_salary_unlocked, last_weekly_salary_date, last_monthly_salary_date FROM users WHERE id = ?');
        $uSalStmt->execute([$userId]);
        $uSal = $uSalStmt->fetch();
        $isUnlocked = $period === 'weekly' ? !empty($uSal['weekly_salary_unlocked']) : !empty($uSal['monthly_salary_unlocked']);

        $pendChk = $pdo->prepare("SELECT id FROM transactions WHERE user_id = ? AND salary_period = ? AND status = 'pending' LIMIT 1");
        $pendChk->execute([$userId, $period]);

        if (!empty($siteSettings['maintenance_mode'])) {
            $err = 'Salary claims paused during maintenance.';
        } elseif (!empty($uSal['is_blocked'])) {
            $err = 'Account restricted by Admin.';
        } elseif ($pendChk->fetch()) {
            $err = ucfirst($period) . ' salary request is already pending Admin approval.';
        } elseif (!$isUnlocked && $directInvitesCount < $target) {
            $err = "Pending: Invite at least {$target} direct members or wait for Admin to open {$period} salary.";
        } elseif ($reward > 0) {
            $txnCode = 'SAL' . date('ymdHis');
            $title = $period === 'weekly' ? 'Weekly Salary Request' : 'Monthly Salary Request';
            $ref = $isUnlocked ? 'Admin Unlocked Claim' : "{$directInvitesCount}/{$target} Invites";
            $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, salary_period, status) VALUES (?, ?, 'other_income', ?, ?, 0, ?, ?, ?, 'pending')")->execute([$txnCode, $userId, $title, $reward, $reward, $ref, $period]);
            $msg = ucfirst($period) . " salary request (₹{$reward}) submitted as Pending for Admin approval!";
        }
    }

    if ($action === 'daily_checkin') {
        $reward = (float) ($siteSettings['daily_checkin_reward'] ?? 0);
        if (!empty($siteSettings['maintenance_mode'])) {
            $err = 'Daily check-in paused during scheduled maintenance.';
        } elseif ($reward > 0) {
            $today = date('Y-m-d');
            $chk = $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ?, last_checkin_date = ? WHERE id = ? AND is_blocked = 0 AND (last_checkin_date IS NULL OR last_checkin_date <> ?)');
            $chk->execute([$reward, $reward, $today, $userId, $today]);
            if ($chk->rowCount() > 0) {
                $txnCode = 'CHK' . date('ymdHis');
                $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', 'Daily Check-In Bonus', ?, 0, ?, ?, 'approved')")->execute([$txnCode, $userId, $reward, $reward, $today]);
                $msg = "Claimed ₹{$reward} daily check-in bonus!";
            } else {
                $err = 'Daily check-in already claimed today.';
            }
        }
    }

    if ($action === 'deposit_utr') {
        $amount  = round((float) ($_POST['amount'] ?? 0), 2);
        $utr     = trim($_POST['utr'] ?? '');
        $channel = trim($_POST['channel_label'] ?? 'Channel 1');
        if ($amount < 100 || strlen($utr) < 6) {
            $err = 'Enter valid amount and UTR reference number.';
        } else {
            $txnCode = 'DEP' . date('ymdHis') . strtoupper(bin2hex(random_bytes(2)));
            $stmt = $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'deposit', ?, ?, 0, ?, ?, 'pending')");
            $stmt->execute([$txnCode, $userId, "UPI Deposit ({$channel})", $amount, $amount, "{$channel} · UTR " . $utr]);
            $msg = "Deposit {$txnCode} ({$channel}) submitted for admin verification.";
        }
    }

    if ($action === 'add_bank') {
        $stmt = $pdo->prepare('INSERT INTO bank_accounts (user_id, bank_name, holder_name, account_number, ifsc_code) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([
            $userId,
            trim($_POST['bank_name']),
            trim($_POST['holder_name']),
            preg_replace('/\\D+/', '', $_POST['account_number']),
            strtoupper(trim($_POST['ifsc_code'])),
        ]);
        $msg = 'Bank account saved.';
    }

    if ($action === 'withdraw') {
        $amount = round((float) ($_POST['amount'] ?? 0), 2);
        $bankId = (int) ($_POST['bank_id'] ?? 0);
        $feePct = (float) $siteSettings['withdrawal_fee_percent'];
        $minW   = (float) $siteSettings['min_withdrawal'];
        $fee    = round($amount * ($feePct / 100), 2);
        $net    = round($amount - $fee, 2);

        $pdo->beginTransaction();
        try {
            $uStmt = $pdo->prepare('SELECT withdrawable_balance, is_blocked, kyc_status FROM users WHERE id = ? FOR UPDATE');
            $uStmt->execute([$userId]);
            $uRow = $uStmt->fetch();
            $bal = (float) ($uRow['withdrawable_balance'] ?? 0);

            $bStmt = $pdo->prepare('SELECT bank_name, holder_name, account_number, ifsc_code FROM bank_accounts WHERE id = ? AND user_id = ?');
            $bStmt->execute([$bankId, $userId]);
            $bank = $bStmt->fetch();

            if (!empty($siteSettings['maintenance_mode'])) {
                $pdo->rollBack();
                $err = 'Withdrawals paused during scheduled maintenance.';
            } elseif (!empty($siteSettings['require_kyc_withdraw']) && ($uRow['kyc_status'] ?? '') !== 'verified') {
                $pdo->rollBack();
                $err = 'Complete KYC verification before requesting a withdrawal.';
            } elseif (!empty($uRow['is_blocked'])) {
                $pdo->rollBack();
                $err = 'Account is restricted by Admin. Withdrawals disabled.';
            } elseif ($amount < $minW || $amount > 500000 || $bal < $amount || !$bank) {
                $pdo->rollBack();
                $err = "Check minimum ₹{$minW}, withdrawable balance, and saved bank account.";
            } else {
                $txnCode = 'WDR' . date('ymdHis') . strtoupper(bin2hex(random_bytes(2)));
                $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance - ? WHERE id = ?')->execute([$amount, $userId]);
                $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, bank_name, holder_name, account_number, ifsc_code, status) VALUES (?, ?, 'withdrawal', 'Bank Withdrawal', ?, ?, ?, ?, ?, ?, ?, ?, 'pending')")->execute([
                    $txnCode, $userId, $amount, $fee, $net, $bank['bank_name'] . ' ****' . substr($bank['account_number'], -4), $bank['bank_name'], $bank['holder_name'], $bank['account_number'], $bank['ifsc_code']
                ]);
                $pdo->commit();
                $msg = "Withdrawal {$txnCode} submitted (Net payout ₹{$net}).";
            }
        } catch (Throwable $ex) {
            $pdo->rollBack();
            $err = 'Withdrawal error.';
        }
    }

    if ($action === 'buy_plan') {
        $planId = (int) ($_POST['plan_id'] ?? 0);
        $pdo->beginTransaction();
        try {
            $uStmt = $pdo->prepare('SELECT recharge_balance, withdrawable_balance, first_plan_claimed, is_blocked FROM users WHERE id = ? FOR UPDATE');
            $uStmt->execute([$userId]);
            $u = $uStmt->fetch();

            $pStmt = $pdo->prepare('SELECT * FROM plans WHERE id = ? AND is_active = 1');
            $pStmt->execute([$planId]);
            $plan = $pStmt->fetch();

            $totalAvailable = (float) $u['recharge_balance'] + (float) $u['withdrawable_balance'];
            if (!empty($siteSettings['maintenance_mode'])) {
                $pdo->rollBack();
                $err = 'Plan purchases paused during scheduled maintenance.';
            } elseif (!empty($u['is_blocked'])) {
                $pdo->rollBack();
                $err = 'Account is restricted by Admin.';
            } elseif (!$plan) {
                $pdo->rollBack();
                $err = 'Plan not found.';
            } elseif (!empty($plan['is_sold_out'])) {
                $pdo->rollBack();
                $err = 'This plan is currently Sold Out.';
            } elseif ($totalAvailable < (float) $plan['price']) {
                $pdo->rollBack();
                $err = 'Insufficient balance to purchase this plan.';
            } else {
                $price = (float) $plan['price'];
                $fromRecharge = min((float) $u['recharge_balance'], $price);
                $fromWithdrawable = $price - $fromRecharge;

                $bonus = ((int) $u['first_plan_claimed'] === 0) ? (float) $siteSettings['welcome_bonus'] : 0.00;
                $pdo->prepare('UPDATE users SET recharge_balance = recharge_balance - ?, withdrawable_balance = withdrawable_balance - ? + ?, first_plan_claimed = 1 WHERE id = ?')->execute([
                    $fromRecharge, $fromWithdrawable, $bonus, $userId
                ]);
                $pdo->prepare('INSERT INTO investments (user_id, plan_id, amount, daily_income, duration_days) VALUES (?, ?, ?, ?, ?)')->execute([
                    $userId, $planId, $price, $plan['daily_income'], $plan['duration_days']
                ]);
                if ($bonus > 0) {
                    $txnCode = 'BON' . date('ymdHis');
                    $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', 'First Plan Welcome Bonus', ?, 0, ?, ?, 'approved')")->execute([
                        $txnCode, $userId, $bonus, $bonus, $plan['name']
                    ]);
                }
                $pdo->commit();
                $msg = "Purchased {$plan['name']}!" . ($bonus > 0 ? " ₹{$bonus} Welcome Bonus credited." : '');
            }
        } catch (Throwable $ex) {
            $pdo->rollBack();
            $err = 'Plan purchase failed.';
        }
    }

    if ($action === 'redeem_gift') {
        $code = strtoupper(trim($_POST['gift_code'] ?? ''));
        $pdo->beginTransaction();
        try {
            $gStmt = $pdo->prepare('SELECT * FROM gift_codes WHERE code = ? AND is_active = 1 LIMIT 1');
            $gStmt->execute([$code]);
            $gift = $gStmt->fetch();

            if (!$gift) {
                $pdo->rollBack();
                $err = 'Invalid or expired gift code.';
            } else {
                $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM gift_redemptions WHERE gift_code_id = ? FOR UPDATE');
                $cntStmt->execute([$gift['id']]);
                $usedCount = (int) $cntStmt->fetchColumn();

                $cStmt = $pdo->prepare('SELECT id FROM gift_redemptions WHERE user_id = ? AND gift_code_id = ?');
                $cStmt->execute([$userId, $gift['id']]);
                if ($cStmt->fetch()) {
                    $pdo->rollBack();
                    $err = 'Gift code already redeemed on your account.';
                } elseif ($usedCount >= (int) ($gift['max_uses'] ?? 100)) {
                    $pdo->rollBack();
                    $err = 'This gift code has reached its maximum member limit.';
                } else {
                    if (($gift['distribution_mode'] ?? 'fixed') === 'random') {
                        $minR = max(1, (int) ($gift['min_reward'] ?? 1));
                        $maxR = max($minR, (int) ($gift['max_reward'] ?? 9));
                        $amt = (float) random_int($minR, $maxR);
                    } else {
                        $amt = (float) $gift['reward_amount'];
                    }
                    $pdo->prepare('INSERT INTO gift_redemptions (user_id, gift_code_id, amount) VALUES (?, ?, ?)')->execute([$userId, $gift['id'], $amt]);
                    $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ? WHERE id = ?')->execute([$amt, $amt, $userId]);
                    $txnCode = 'GFT' . date('ymdHis');
                    $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', 'Gift Code Reward', ?, 0, ?, ?, 'approved')")->execute([
                        $txnCode, $userId, $amt, $amt, $code
                    ]);
                    $pdo->commit();
                    $msg = "Gift code {$code} redeemed for ₹{$amt}!";
                }
            }
        } catch (Throwable $ex) {
            $pdo->rollBack();
            $err = 'Gift redemption failed.';
        }
    }
}

$userStmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
$userStmt->execute([$userId]);
$user = $userStmt->fetch();
$todayIncomeStmt = $pdo->prepare("SELECT COALESCE(SUM(net_amount), 0) FROM transactions WHERE user_id = ? AND category = 'other_income' AND status = 'approved' AND DATE(created_at) = CURDATE() AND txn_code NOT LIKE 'ADJ%'");
$todayIncomeStmt->execute([$userId]);
$todayIncome = (float) $todayIncomeStmt->fetchColumn();
$prodStmt = $pdo->prepare('SELECT COALESCE(SUM(price), 0) FROM investments WHERE user_id = ?');
$prodStmt->execute([$userId]);
$totalProductsValue = (float) $prodStmt->fetchColumn();
$plans = $pdo->query('SELECT * FROM plans WHERE is_active = 1 ORDER BY price ASC')->fetchAll();
$banksStmt = $pdo->prepare('SELECT * FROM bank_accounts WHERE user_id = ?');
$banksStmt->execute([$userId]);
$banks = $banksStmt->fetchAll();
$appName = $siteSettings['app_name'] ?? 'FruitGo';
$userBg  = $siteSettings['user_panel_bg'] ?? '#f8f6f7';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title><?= e($appName) ?> — User Dashboard</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body style="background-color: <?= e($userBg) ?>;">
<div class="bg-danger text-white p-3 d-flex justify-content-between align-items-center">
  <strong><?= e($appName) ?> · <?= e($user['name']) ?> (<?= e($user['user_code']) ?>)</strong>
  <a href="logout.php" class="btn btn-sm btn-outline-light">Logout</a>
</div>
<div class="container py-4">
  <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>
  <?php if ($err): ?><div class="alert alert-danger py-2 small"><?= e($err) ?></div><?php endif; ?>
  <div class="row g-3 mb-4">
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Withdraw Balance</div><strong class="fs-6">₹<?= number_format((float)$user['withdrawable_balance'], 2) ?></strong></div></div>
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Today Income</div><strong class="fs-6">₹<?= number_format($todayIncome, 2) ?></strong></div></div>
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Recharge Balance</div><strong class="fs-6">₹<?= number_format((float)$user['recharge_balance'], 2) ?></strong></div></div>
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Team Income</div><strong class="fs-6">₹<?= number_format((float)$user['team_income'], 2) ?></strong></div></div>
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Total Products</div><strong class="fs-6">₹<?= number_format($totalProductsValue, 2) ?></strong></div></div>
    <div class="col-6 col-md-4"><div class="card p-3"><div class="small text-muted">Total Income</div><strong class="fs-6">₹<?= number_format((float)$user['total_income'], 2) ?></strong></div></div>
  </div>
  <?php if (!empty($user['weekly_salary_unlocked']) || !empty($user['monthly_salary_unlocked'])): ?>
  <div class="row g-3 mb-3">
    <?php if (!empty($user['weekly_salary_unlocked'])): ?>
    <div class="col-md-6">
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <div class="small text-muted">Weekly Salary</div>
            <div class="h5 fw-bold mb-0">₹<?= number_format((float)($siteSettings['weekly_salary_amount'] ?? 500), 0) ?></div>
            <div class="small text-muted">Invites: <?= $directInvitesCount ?> / <?= (int)($siteSettings['weekly_salary_target'] ?? 5) ?></div>
          </div>
          <form method="POST">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="claim_salary">
            <input type="hidden" name="period" value="weekly">
            <button class="btn btn-warning btn-sm">Claim Weekly</button>
          </form>
        </div>
      </div>
    </div>
    <?php endif; ?>
    <?php if (!empty($user['monthly_salary_unlocked'])): ?>
    <div class="col-md-6">
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <div class="small text-muted">Monthly Salary</div>
            <div class="h5 fw-bold text-success mb-0">₹<?= number_format((float)($siteSettings['monthly_salary_amount'] ?? 2500), 0) ?></div>
            <div class="small text-muted">Invites: <?= $directInvitesCount ?> / <?= (int)($siteSettings['monthly_salary_target'] ?? 20) ?></div>
          </div>
          <form method="POST">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="claim_salary">
            <input type="hidden" name="period" value="monthly">
            <button class="btn btn-success btn-sm">Claim Monthly</button>
          </form>
        </div>
      </div>
    </div>
    <?php endif; ?>
  </div>
  <?php endif; ?>
  <div class="card p-3 mb-4">
    <h2 class="h6 fw-bold mb-2">Recharge UPI Channels (Channel 1 / Channel 2 / Channel 3)</h2>
    <div class="row g-2 mb-3">
      <div class="col-md-4"><div class="border rounded p-2 small"><strong>Channel 1 · <?= e($siteSettings['upi_ch1_name'] ?? 'FruitGo Pay 1') ?></strong><div>UPI: <code><?= e($siteSettings['upi_ch1_id'] ?? $siteSettings['upi_id']) ?></code></div><?php if (!empty($siteSettings['upi_ch1_qr'])): ?><img src="<?= e($siteSettings['upi_ch1_qr']) ?>" alt="Channel 1 QR" class="mt-2 rounded" style="max-height:110px;"><?php endif; ?></div></div>
      <div class="col-md-4"><div class="border rounded p-2 small"><strong>Channel 2 · <?= e($siteSettings['upi_ch2_name'] ?? 'FruitGo Pay 2') ?></strong><div>UPI: <code><?= e($siteSettings['upi_ch2_id'] ?? '') ?></code></div><?php if (!empty($siteSettings['upi_ch2_qr'])): ?><img src="<?= e($siteSettings['upi_ch2_qr']) ?>" alt="Channel 2 QR" class="mt-2 rounded" style="max-height:110px;"><?php endif; ?></div></div>
      <div class="col-md-4"><div class="border rounded p-2 small"><strong>Channel 3 · <?= e($siteSettings['upi_ch3_name'] ?? 'FruitGo Pay 3') ?></strong><div>UPI: <code><?= e($siteSettings['upi_ch3_id'] ?? '') ?></code></div><?php if (!empty($siteSettings['upi_ch3_qr'])): ?><img src="<?= e($siteSettings['upi_ch3_qr']) ?>" alt="Channel 3 QR" class="mt-2 rounded" style="max-height:110px;"><?php endif; ?></div></div>
    </div>
    <form method="POST" class="row g-2">
      <?= csrf_field() ?>
      <input type="hidden" name="action" value="deposit_utr">
      <div class="col-md-3"><select name="channel_label" class="form-select form-select-sm"><option value="Channel 1">Channel 1</option><option value="Channel 2">Channel 2</option><option value="Channel 3">Channel 3</option></select></div>
      <div class="col-md-3"><input type="number" name="amount" min="100" class="form-control form-control-sm" placeholder="Amount ₹" required></div>
      <div class="col-md-4"><input type="text" name="utr" class="form-control form-control-sm" placeholder="12-digit UTR / Ref No" required></div>
      <div class="col-md-2"><button class="btn btn-danger btn-sm w-100">Submit UTR</button></div>
    </form>
  </div>
  <div class="alert alert-light border small mb-4">
    Min Withdraw: <strong>₹<?= number_format((float)$siteSettings['min_withdrawal'], 0) ?></strong> (Fee <?= number_format((float)$siteSettings['withdrawal_fee_percent'], 1) ?>%) ·
    WhatsApp: <strong><?= e($siteSettings['support_whatsapp']) ?></strong> ·
    <a href="<?= e($siteSettings['telegram_support'] ?? '#') ?>" target="_blank" rel="noopener">Telegram Customer Service</a> ·
    <a href="<?= e($siteSettings['telegram_channel'] ?? '#') ?>" target="_blank" rel="noopener">Telegram Channel</a>
  </div>
  <h2 class="h5 fw-bold mb-3"><?= e($appName) ?> Investment Plans</h2>
  <div class="row g-3">
    <?php foreach ($plans as $plan): $soldOut = !empty($plan['is_sold_out']); ?>
    <div class="col-md-4">
      <div class="card p-3 h-100 <?= $soldOut ? 'opacity-75 bg-light' : '' ?>">
        <?php if (!empty($plan['image_url'])): ?>
          <img src="<?= e($plan['image_url']) ?>" alt="<?= e($plan['name']) ?>" class="w-100 rounded mb-2" style="height:140px;object-fit:cover;">
        <?php endif; ?>
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="badge bg-secondary-subtle text-dark text-capitalize"><?= e($plan['tier']) ?></span>
          <?php if ($soldOut): ?><span class="badge bg-danger">Sold Out</span><?php endif; ?>
        </div>
        <h5><?= e($plan['name']) ?></h5>
        <div class="h4 text-danger">₹<?= number_format((float)$plan['price']) ?></div>
        <div class="small text-muted mb-3">₹<?= number_format((float)$plan['daily_income']) ?>/day · <?= (int)$plan['duration_days'] ?> days</div>
        <form method="POST" class="mt-auto">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="buy_plan">
          <input type="hidden" name="plan_id" value="<?= (int)$plan['id'] ?>">
          <button class="btn <?= $soldOut ? 'btn-secondary' : 'btn-danger' ?> w-100 btn-sm" <?= $soldOut ? 'disabled' : '' ?>><?= $soldOut ? 'Sold Out' : 'Confirm Purchase' ?></button>
        </form>
      </div>
    </div>
    <?php endforeach; ?>
  </div>
</div>
</body>
</html>
`,
  },
  {
    filename: 'admin_dashboard.php',
    category: 'Admin Panel',
    language: 'php',
    summary: 'FruitGo Admin Console to approve/reject UTR deposits, adjust member wallets (credit/deduct), update UPI & support settings, credit daily income, and create gift codes.',
    content: `<?php
require __DIR__ . '/config.php';
require __DIR__ . '/csrf.php';

$adminId = require_admin();
$msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'approve_tx' || $action === 'success_tx' || $action === 'fail_tx') {
        $txId = (int) ($_POST['tx_id'] ?? 0);
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("SELECT * FROM transactions WHERE id = ? AND status IN ('pending', 'approved') FOR UPDATE");
            $stmt->execute([$txId]);
            $tx = $stmt->fetch();

            if ($tx) {
                if ($action === 'approve_tx' && $tx['status'] === 'pending') {
                    if ($tx['category'] === 'deposit') {
                        $pdo->prepare('UPDATE users SET recharge_balance = recharge_balance + ?, total_deposits = total_deposits + ? WHERE id = ?')->execute([
                            $tx['amount'], $tx['amount'], $tx['user_id']
                        ]);
                    } elseif ($tx['category'] === 'other_income' && !empty($tx['salary_period'])) {
                        $today = date('Y-m-d');
                        if ($tx['salary_period'] === 'weekly') {
                            $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ?, weekly_salary_earned = weekly_salary_earned + ?, last_weekly_salary_date = ? WHERE id = ?')->execute([$tx['amount'], $tx['amount'], $tx['amount'], $today, $tx['user_id']]);
                        } else {
                            $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ?, monthly_salary_earned = monthly_salary_earned + ?, last_monthly_salary_date = ? WHERE id = ?')->execute([$tx['amount'], $tx['amount'], $tx['amount'], $today, $tx['user_id']]);
                        }
                    }
                    $pdo->prepare("UPDATE transactions SET status = 'approved' WHERE id = ?")->execute([$txId]);
                    $pdo->prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')->execute([
                        $tx['user_id'], 'Transaction ' . $tx['txn_code'], 'Your ' . $tx['category'] . ' of ₹' . $tx['amount'] . ' was approved.'
                    ]);
                    $msg = "Approved {$tx['txn_code']}.";
                } elseif ($action === 'success_tx' && $tx['category'] === 'withdrawal') {
                    $pdo->prepare("UPDATE transactions SET status = 'success' WHERE id = ?")->execute([$txId]);
                    $pdo->prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')->execute([
                        $tx['user_id'], 'Withdrawal ' . $tx['txn_code'] . ' Success', 'Your withdrawal payout of ₹' . $tx['net_amount'] . ' is completed.'
                    ]);
                    $msg = "Marked {$tx['txn_code']} Success.";
                } elseif ($action === 'fail_tx') {
                    if ($tx['category'] === 'withdrawal') {
                        $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ? WHERE id = ?')->execute([
                            $tx['amount'], $tx['user_id']
                        ]);
                    }
                    $pdo->prepare("UPDATE transactions SET status = 'failed' WHERE id = ?")->execute([$txId]);
                    $pdo->prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')->execute([
                        $tx['user_id'], ucfirst($tx['category']) . ' ' . $tx['txn_code'], ucfirst($tx['category']) . ' ' . $tx['txn_code'] . ' was marked failed by admin.'
                    ]);
                    $msg = "Marked {$tx['txn_code']} failed.";
                }
                $pdo->commit();
            } else {
                $pdo->rollBack();
            }
        } catch (Throwable $ex) {
            $pdo->rollBack();
        }
    }

    if ($action === 'credit_daily') {
        $invId = (int) ($_POST['inv_id'] ?? 0);
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("SELECT * FROM investments WHERE id = ? AND status = 'active' FOR UPDATE");
            $stmt->execute([$invId]);
            $inv = $stmt->fetch();

            if ($inv) {
                $daily = (float) $inv['daily_income'];
                $nextDays = (int) $inv['days_credited'] + 1;
                $newStatus = ($nextDays >= (int) $inv['duration_days']) ? 'completed' : 'active';

                $pdo->prepare('UPDATE investments SET days_credited = ?, total_earned = total_earned + ?, status = ? WHERE id = ?')->execute([
                    $nextDays, $daily, $newStatus, $invId
                ]);
                $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ? WHERE id = ?')->execute([
                    $daily, $daily, $inv['user_id']
                ]);
                $txnCode = 'INC' . date('ymdHis') . random_int(10, 99);
                $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', 'Daily Plan Yield', ?, 0, ?, ?, 'approved')")->execute([
                    $txnCode, $inv['user_id'], $daily, $daily, 'Investment #' . $invId
                ]);
                $pdo->commit();
                $msg = "Credited ₹{$daily} daily yield.";
            } else {
                $pdo->rollBack();
            }
        } catch (Throwable $ex) {
            $pdo->rollBack();
        }
    }

    if ($action === 'add_gift_code') {
        $code     = strtoupper(trim($_POST['code'] ?? ''));
        $distMode = ($_POST['distribution_mode'] ?? 'fixed') === 'random' ? 'random' : 'fixed';
        $minR     = max(1, (int) ($_POST['min_reward'] ?? 1));
        $maxR     = max($minR, (int) ($_POST['max_reward'] ?? 9));
        $amt      = $distMode === 'random' ? (float) $maxR : (float) ($_POST['reward_amount'] ?? 0);
        $maxUses  = max(1, (int) ($_POST['max_uses'] ?? 100));
        if ($code !== '' && ($distMode === 'random' || $amt > 0)) {
            $pdo->prepare('INSERT INTO gift_codes (code, reward_amount, distribution_mode, min_reward, max_reward, max_uses) VALUES (?, ?, ?, ?, ?, ?)')->execute([
                $code, $amt, $distMode, $minR, $maxR, $maxUses
            ]);
            $msg = $distMode === 'random'
                ? "Lucky gift code {$code} created (Random ₹{$minR}-₹{$maxR} for {$maxUses} members)."
                : "Gift code {$code} created (₹{$amt} for {$maxUses} members).";
        }
    }

    if ($action === 'delete_gift_code') {
        $giftId = (int) ($_POST['gift_id'] ?? 0);
        if ($giftId > 0) {
            $pdo->prepare('DELETE FROM gift_codes WHERE id = ?')->execute([$giftId]);
            $msg = 'Gift code removed.';
        }
    }

    if ($action === 'delete_used_gift_codes') {
        $pdo->exec('DELETE g FROM gift_codes g INNER JOIN gift_redemptions gr ON gr.gift_code_id = g.id');
        $msg = 'Removed all used gift codes.';
    }

    if ($action === 'add_plan') {
        $pName  = trim($_POST['plan_name'] ?? '');
        $pPrice = (float) ($_POST['plan_price'] ?? 0);
        $pDaily = (float) ($_POST['plan_daily'] ?? 0);
        $pDays  = (int) ($_POST['plan_days'] ?? 0);
        $pImage = trim($_POST['plan_image'] ?? '');
        $allowedTiers = ['popular', 'sweet', 'premium', 'plants'];
        $pTier  = in_array($_POST['plan_tier'] ?? 'popular', $allowedTiers, true) ? $_POST['plan_tier'] : 'popular';
        if ($pName !== '' && $pPrice > 0 && $pDaily > 0 && $pDays > 0) {
            $pdo->prepare('INSERT INTO plans (name, price, daily_income, duration_days, tier, image_url, description) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([
                $pName, $pPrice, $pDaily, $pDays, $pTier, $pImage, "{$pName} — Daily reward ₹{$pDaily} for {$pDays} days."
            ]);
            $msg = "Plan {$pName} ({$pTier}) created.";
        }
    }

    if ($action === 'edit_plan_image') {
        $planId = (int) ($_POST['plan_id'] ?? 0);
        $pImage = trim($_POST['plan_image'] ?? '');
        if ($planId > 0) {
            $pdo->prepare('UPDATE plans SET image_url = ? WHERE id = ?')->execute([$pImage, $planId]);
            $msg = 'Plan image updated.';
        }
    }

    if ($action === 'toggle_sold_out') {
        $planId = (int) ($_POST['plan_id'] ?? 0);
        if ($planId > 0) {
            $pdo->prepare('UPDATE plans SET is_sold_out = IF(is_sold_out = 1, 0, 1) WHERE id = ?')->execute([$planId]);
            $msg = 'Updated plan Sold Out status.';
        }
    }

    if ($action === 'adjust_wallet') {
        $targetUserId = (int) ($_POST['user_id'] ?? 0);
        $walletType   = ($_POST['wallet_type'] ?? 'recharge') === 'withdrawable' ? 'withdrawable' : 'recharge';
        $mode         = ($_POST['mode'] ?? 'credit') === 'deduct' ? 'deduct' : 'credit';
        $amt          = round((float) ($_POST['amount'] ?? 0), 2);
        $note         = trim($_POST['note'] ?? 'Admin adjustment');

        if ($targetUserId > 0 && $amt > 0) {
            $pdo->beginTransaction();
            try {
                $col = $walletType === 'recharge' ? 'recharge_balance' : 'withdrawable_balance';
                $uStmt = $pdo->prepare("SELECT {$col} FROM users WHERE id = ? FOR UPDATE");
                $uStmt->execute([$targetUserId]);
                $curr = (float) $uStmt->fetchColumn();
                if ($mode === 'deduct' && $curr < $amt) {
                    $pdo->rollBack();
                    $msg = 'Insufficient wallet balance to deduct.';
                } else {
                    $delta = $mode === 'credit' ? $amt : -$amt;
                    $pdo->prepare("UPDATE users SET {$col} = {$col} + ? WHERE id = ?")->execute([$delta, $targetUserId]);
                    $txnCode = 'ADJ' . date('ymdHis') . random_int(10, 99);
                    $title   = 'Admin ' . ($mode === 'credit' ? 'Credit' : 'Deduct') . " ({$walletType})";
                    $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', ?, ?, 0, ?, ?, 'approved')")->execute([
                        $txnCode, $targetUserId, $title, $amt, $amt, $note
                    ]);
                    $pdo->prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')->execute([
                        $targetUserId, $title, "Admin {$mode}ed ₹{$amt} ({$walletType}): {$note}"
                    ]);
                    $pdo->commit();
                    $msg = "Applied {$mode} of ₹{$amt} on {$walletType} wallet.";
                }
            } catch (Throwable $ex) {
                $pdo->rollBack();
            }
        }
    }

    if ($action === 'credit_all_daily') {
        $pdo->beginTransaction();
        try {
            $rows = $pdo->query("SELECT * FROM investments WHERE status = 'active' FOR UPDATE")->fetchAll();
            foreach ($rows as $inv) {
                $daily = (float) $inv['daily_income'];
                $nextDays = (int) $inv['days_credited'] + 1;
                $newStatus = ($nextDays >= (int) $inv['duration_days']) ? 'completed' : 'active';
                $pdo->prepare('UPDATE investments SET days_credited = ?, total_earned = total_earned + ?, status = ? WHERE id = ?')->execute([
                    $nextDays, $daily, $newStatus, $inv['id']
                ]);
                $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ? WHERE id = ?')->execute([
                    $daily, $daily, $inv['user_id']
                ]);
                $txnCode = 'INC' . date('ymdHis') . random_int(100, 999);
                $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', 'Daily Plan Yield', ?, 0, ?, ?, 'approved')")->execute([
                    $txnCode, $inv['user_id'], $daily, $daily, 'Investment #' . $inv['id']
                ]);
            }
            $pdo->commit();
            $msg = 'Credited daily yield for ' . count($rows) . ' active plan(s).';
        } catch (Throwable $ex) {
            $pdo->rollBack();
        }
    }

    if ($action === 'toggle_block') {
        $targetUserId = (int) ($_POST['user_id'] ?? 0);
        if ($targetUserId > 0) {
            $pdo->prepare('UPDATE users SET is_blocked = IF(is_blocked = 1, 0, 1) WHERE id = ?')->execute([$targetUserId]);
            $msg = 'Updated member block status.';
        }
    }

    if ($action === 'approve_kyc' || $action === 'reject_kyc') {
        $targetUserId = (int) ($_POST['user_id'] ?? 0);
        if ($targetUserId > 0) {
            $newStatus = $action === 'approve_kyc' ? 'verified' : 'rejected';
            $pdo->prepare('UPDATE users SET kyc_status = ? WHERE id = ?')->execute([$newStatus, $targetUserId]);
            $msg = "Updated KYC status to {$newStatus}.";
        }
    }

    if ($action === 'pay_salary') {
        $targetUserId = (int) ($_POST['user_id'] ?? 0);
        $salaryType = $_POST['period'] ?? 'weekly';
        $period = ($salaryType === 'monthly' || $salaryType === 'next_monthly') ? 'monthly' : 'weekly';
        $sRow = $pdo->query('SELECT weekly_salary_amount, monthly_salary_amount FROM site_settings WHERE id = 1')->fetch();
        $customAmt = (float) ($_POST['custom_amount'] ?? 0);
        $amt = $customAmt > 0 ? $customAmt : ($period === 'weekly' ? (float) ($sRow['weekly_salary_amount'] ?? 500) : (float) ($sRow['monthly_salary_amount'] ?? 2500));
        $labelMap = ['weekly' => 'Weekly Salary', 'next_weekly' => 'Next Weekly Salary', 'monthly' => 'Monthly Salary', 'next_monthly' => 'Next Monthly Salary'];
        $title = ($labelMap[$salaryType] ?? ($period === 'weekly' ? 'Weekly Salary' : 'Monthly Salary')) . ' Payout';
        if ($targetUserId > 0 && $amt > 0) {
            $today = date('Y-m-d');
            if ($period === 'weekly') {
                $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ?, weekly_salary_earned = weekly_salary_earned + ?, last_weekly_salary_date = ? WHERE id = ?')->execute([$amt, $amt, $amt, $today, $targetUserId]);
            } else {
                $pdo->prepare('UPDATE users SET withdrawable_balance = withdrawable_balance + ?, total_income = total_income + ?, monthly_salary_earned = monthly_salary_earned + ?, last_monthly_salary_date = ? WHERE id = ?')->execute([$amt, $amt, $amt, $today, $targetUserId]);
            }
            $txnCode = 'SAL' . date('ymdHis') . random_int(10, 99);
            $pdo->prepare("INSERT INTO transactions (txn_code, user_id, category, title, amount, fee, net_amount, reference, status) VALUES (?, ?, 'other_income', ?, ?, 0, ?, 'Admin Salary Payout', 'approved')")->execute([$txnCode, $targetUserId, $title, $amt, $amt]);
            $pdo->prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')->execute([$targetUserId, $title, "Admin credited ₹{$amt} {$title} to your withdrawable wallet."]);
            $msg = "Credited ₹{$amt} {$title}.";
        }
    }

    if ($action === 'toggle_salary_unlock') {
        $targetUserId = (int) ($_POST['user_id'] ?? 0);
        $period = ($_POST['period'] ?? 'weekly') === 'monthly' ? 'monthly' : 'weekly';
        if ($targetUserId > 0) {
            $col = $period === 'weekly' ? 'weekly_salary_unlocked' : 'monthly_salary_unlocked';
            $pdo->prepare("UPDATE users SET {$col} = IF({$col} = 1, 0, 1) WHERE id = ?")->execute([$targetUserId]);
            $msg = 'Updated ' . ucfirst($period) . ' salary visibility in User Panel.';
        }
    }

    if ($action === 'toggle_salary_all') {
        $period = ($_POST['period'] ?? 'weekly') === 'monthly' ? 'monthly' : 'weekly';
        $showVal = (int) ($_POST['show_val'] ?? 1) === 1 ? 1 : 0;
        $col = $period === 'weekly' ? 'weekly_salary_unlocked' : 'monthly_salary_unlocked';
        $pdo->prepare("UPDATE users SET {$col} = ?")->execute([$showVal]);
        $msg = ucfirst($period) . ' salary ' . ($showVal ? 'shown' : 'hidden') . ' in User Panel for all members.';
    }

    if ($action === 'update_settings') {
        $appName = trim($_POST['app_name'] ?? 'FruitGo');
        $userBg  = trim($_POST['user_panel_bg'] ?? '#f8f6f7');
        $ch1Name = trim($_POST['upi_ch1_name'] ?? 'FruitGo Pay 1');
        $ch1Id   = trim($_POST['upi_ch1_id'] ?? 'demo.fruitgo@upi');
        $ch1Qr   = trim($_POST['upi_ch1_qr'] ?? '');
        $ch2Name = trim($_POST['upi_ch2_name'] ?? 'FruitGo Pay 2');
        $ch2Id   = trim($_POST['upi_ch2_id'] ?? 'fruitgo.fast@ybl');
        $ch2Qr   = trim($_POST['upi_ch2_qr'] ?? '');
        $ch3Name = trim($_POST['upi_ch3_name'] ?? 'FruitGo Pay 3');
        $ch3Id   = trim($_POST['upi_ch3_id'] ?? 'fruitgo.vip@okaxis');
        $ch3Qr   = trim($_POST['upi_ch3_qr'] ?? '');
        $waNum   = trim($_POST['support_whatsapp'] ?? '+91 90000 00000');
        $tgSupp  = trim($_POST['telegram_support'] ?? 'https://t.me/fruitgo_support');
        $tgChan  = trim($_POST['telegram_channel'] ?? 'https://t.me/fruitgo_official');
        $feePct  = max(0, min(50, (float) ($_POST['withdrawal_fee_percent'] ?? 7)));
        $minW    = max(10, (float) ($_POST['min_withdrawal'] ?? 110));
        $bonus   = max(0, (float) ($_POST['welcome_bonus'] ?? 110));
        $checkIn = max(0, (float) ($_POST['daily_checkin_reward'] ?? 10));
        $wkAmt   = max(0, (float) ($_POST['weekly_salary_amount'] ?? 500));
        $wkTgt   = max(1, (int) ($_POST['weekly_salary_target'] ?? 5));
        $moAmt   = max(0, (float) ($_POST['monthly_salary_amount'] ?? 2500));
        $moTgt   = max(1, (int) ($_POST['monthly_salary_target'] ?? 20));
        $nWkDate = trim($_POST['next_weekly_salary_date'] ?? '2026-12-21');
        $nWkAmt  = max(0, (float) ($_POST['next_weekly_salary_amount'] ?? $wkAmt));
        $nMoDate = trim($_POST['next_monthly_salary_date'] ?? '2027-01-01');
        $nMoAmt  = max(0, (float) ($_POST['next_monthly_salary_amount'] ?? $moAmt));
        $pdfNote = trim($_POST['pdf_guide_note'] ?? '');
        $maint   = !empty($_POST['maintenance_mode']) ? 1 : 0;
        $reqKyc  = !empty($_POST['require_kyc_withdraw']) ? 1 : 0;
        $notice  = trim($_POST['announcement_text'] ?? '');
        $pdo->prepare('UPDATE site_settings SET app_name = ?, user_panel_bg = ?, upi_id = ?, upi_merchant_name = ?, upi_ch1_name = ?, upi_ch1_id = ?, upi_ch1_qr = ?, upi_ch2_name = ?, upi_ch2_id = ?, upi_ch2_qr = ?, upi_ch3_name = ?, upi_ch3_id = ?, upi_ch3_qr = ?, support_whatsapp = ?, telegram_support = ?, telegram_channel = ?, withdrawal_fee_percent = ?, min_withdrawal = ?, welcome_bonus = ?, daily_checkin_reward = ?, weekly_salary_amount = ?, weekly_salary_target = ?, monthly_salary_amount = ?, monthly_salary_target = ?, next_weekly_salary_date = ?, next_weekly_salary_amount = ?, next_monthly_salary_date = ?, next_monthly_salary_amount = ?, pdf_guide_note = ?, maintenance_mode = ?, require_kyc_withdraw = ?, announcement_text = ? WHERE id = 1')->execute([
            $appName, $userBg, $ch1Id, $ch1Name, $ch1Name, $ch1Id, $ch1Qr, $ch2Name, $ch2Id, $ch2Qr, $ch3Name, $ch3Id, $ch3Qr, $waNum, $tgSupp, $tgChan, $feePct, $minW, $bonus, $checkIn, $wkAmt, $wkTgt, $moAmt, $moTgt, $nWkDate, $nWkAmt, $nMoDate, $nMoAmt, $pdfNote, $maint, $reqKyc, $notice
        ]);
        $msg = 'Platform, UPI channels, and branding settings updated.';
    }
}

$pendingWithdrawals = $pdo->query("SELECT t.*, u.name, u.user_code FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.category = 'withdrawal' AND t.status IN ('pending', 'approved') ORDER BY t.id DESC")->fetchAll();
$pendingDeposits = $pdo->query("SELECT t.*, u.name, u.user_code FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.category = 'deposit' AND t.status = 'pending' ORDER BY t.id DESC")->fetchAll();
$pendingSalaries = $pdo->query("SELECT t.*, u.name, u.user_code FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.salary_period IS NOT NULL AND t.status = 'pending' ORDER BY t.id DESC")->fetchAll();
$recentLedger = $pdo->query("SELECT t.*, u.name, u.user_code FROM transactions t JOIN users u ON t.user_id = u.id ORDER BY t.id DESC LIMIT 30")->fetchAll();
$activeInvs = $pdo->query("SELECT i.*, u.name, p.name AS plan_name FROM investments i JOIN users u ON i.user_id = u.id JOIN plans p ON i.plan_id = p.id WHERE i.status = 'active' ORDER BY i.id DESC")->fetchAll();
$allUsers = $pdo->query("SELECT id, name, user_code, recharge_balance, withdrawable_balance, weekly_salary_earned, monthly_salary_earned, weekly_salary_unlocked, monthly_salary_unlocked, is_blocked, kyc_status, kyc_full_name, kyc_doc_id, (SELECT COUNT(*) FROM users r WHERE r.referred_by = users.id) AS direct_invites FROM users WHERE role = 'user' ORDER BY id DESC")->fetchAll();
$allPlans = $pdo->query('SELECT * FROM plans ORDER BY price ASC')->fetchAll();
$allGiftCodes = $pdo->query('SELECT g.*, (SELECT COUNT(*) FROM gift_redemptions gr WHERE gr.gift_code_id = g.id) AS used_count FROM gift_codes g ORDER BY g.id DESC')->fetchAll();
$giftRedemptionsLog = $pdo->query("SELECT gr.amount, gr.redeemed_at, gc.code, u.name, u.user_code FROM gift_redemptions gr JOIN gift_codes gc ON gr.gift_code_id = gc.id JOIN users u ON gr.user_id = u.id ORDER BY gr.id DESC LIMIT 100")->fetchAll();
$analyticsRow = $pdo->query("SELECT COALESCE(SUM(CASE WHEN category='deposit' AND status='approved' THEN amount ELSE 0 END),0) AS total_deposits, COALESCE(SUM(CASE WHEN category='withdrawal' AND status IN ('approved', 'success') THEN net_amount ELSE 0 END),0) AS total_payouts FROM transactions")->fetch();
$settingsRow = $pdo->query('SELECT * FROM site_settings WHERE id = 1')->fetch();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>FruitGo Admin Console</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <style>@media print { body * { visibility: hidden; } #plansPdfArea, #plansPdfArea * { visibility: visible; } #plansPdfArea { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }</style>
</head>
<body class="bg-light">
<nav class="navbar navbar-dark bg-dark px-4">
  <span class="navbar-brand fw-bold">FruitGo Admin Console</span>
  <div class="d-flex gap-2">
    <button type="button" onclick="window.print()" class="btn btn-light btn-sm">Download Plan PDF</button>
    <a href="logout.php" class="btn btn-outline-light btn-sm">Logout</a>
  </div>
</nav>
<div class="container py-4">
  <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>

  <div class="card p-3 mb-4">
    <h2 class="h6 fw-bold mb-3">Bank Withdrawal Requests (Pending → Approval → Success)</h2>
    <div class="table-responsive">
      <table class="table table-sm mb-0">
        <thead><tr><th>Member</th><th>Bank Name</th><th>Holder Name</th><th>Account No.</th><th>IFSC Code</th><th class="text-end">Amount</th><th>Status</th><th class="text-end">Action</th></tr></thead>
        <tbody>
        <?php foreach ($pendingWithdrawals as $tx): ?>
          <tr>
            <td><?= e($tx['name']) ?> <span class="small text-muted">(<?= e($tx['user_code']) ?>)</span></td>
            <td><?= e($tx['bank_name'] ?: $tx['reference']) ?></td>
            <td><?= e($tx['holder_name'] ?: '—') ?></td>
            <td class="small"><?= e($tx['account_number'] ?: '—') ?></td>
            <td class="small"><?= e($tx['ifsc_code'] ?: '—') ?></td>
            <td class="text-end fw-semibold">₹<?= number_format((float)$tx['amount'], 2) ?> <div class="small text-success">Net ₹<?= number_format((float)$tx['net_amount'], 2) ?></div></td>
            <td><span class="badge <?= $tx['status'] === 'approved' ? 'bg-info text-dark' : 'bg-warning text-dark' ?>"><?= e(ucfirst($tx['status'])) ?></span></td>
            <td class="text-end">
              <form method="POST" class="d-inline">
                <?= csrf_field() ?>
                <input type="hidden" name="tx_id" value="<?= (int)$tx['id'] ?>">
                <?php if ($tx['status'] === 'pending'): ?>
                  <button name="action" value="approve_tx" class="btn btn-primary btn-sm">Approve</button>
                <?php endif; ?>
                <button name="action" value="success_tx" class="btn btn-success btn-sm">Mark Success</button>
                <button name="action" value="fail_tx" class="btn btn-danger btn-sm">Failed</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>

  <div class="card p-3 mb-4">
    <h2 class="h6 fw-bold mb-3">Pending UTR Deposits</h2>
    <table class="table table-sm mb-0">
      <thead><tr><th>TXN</th><th>Member</th><th>UTR Ref</th><th class="text-end">Amount</th><th class="text-end">Action</th></tr></thead>
      <tbody>
      <?php foreach ($pendingDeposits as $tx): ?>
        <tr>
          <td class="small"><?= e($tx['txn_code']) ?></td>
          <td><?= e($tx['name']) ?> (<?= e($tx['user_code']) ?>)</td>
          <td class="small text-muted"><?= e($tx['reference']) ?></td>
          <td class="text-end">₹<?= number_format((float)$tx['amount'], 2) ?></td>
          <td class="text-end">
            <form method="POST" class="d-inline">
              <?= csrf_field() ?>
              <input type="hidden" name="tx_id" value="<?= (int)$tx['id'] ?>">
              <button name="action" value="approve_tx" class="btn btn-success btn-sm">Approve</button>
              <button name="action" value="fail_tx" class="btn btn-danger btn-sm">Mark Failed</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <div class="card p-3">
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h6 fw-bold mb-0">Active Fruit Plans (Daily Yield Settlement)</h2>
      <form method="POST" class="d-inline">
        <?= csrf_field() ?>
        <button name="action" value="credit_all_daily" class="btn btn-success btn-sm">Credit +1 Day to All</button>
      </form>
    </div>
    <table class="table table-sm mb-0">
      <thead><tr><th>Member</th><th>Plan</th><th>Progress</th><th class="text-end">Daily Yield</th><th class="text-end">Action</th></tr></thead>
      <tbody>
      <?php foreach ($activeInvs as $inv): ?>
        <tr>
          <td><?= e($inv['name']) ?></td>
          <td><?= e($inv['plan_name']) ?></td>
          <td><?= (int)$inv['days_credited'] ?> / <?= (int)$inv['duration_days'] ?> days</td>
          <td class="text-end">₹<?= number_format((float)$inv['daily_income'], 2) ?></td>
          <td class="text-end">
            <form method="POST" class="d-inline">
              <?= csrf_field() ?>
              <input type="hidden" name="inv_id" value="<?= (int)$inv['id'] ?>">
              <button name="action" value="credit_daily" class="btn btn-primary btn-sm">Credit +1 Day</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <div class="row g-4 mt-1">
    <div class="col-lg-6">
      <div class="card p-3">
        <h2 class="h6 fw-bold mb-3">Member Wallet Credit / Deduct</h2>
        <form method="POST" class="row g-2">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="adjust_wallet">
          <div class="col-12">
            <select name="user_id" class="form-select form-select-sm" required>
              <?php foreach ($allUsers as $mu): ?>
                <option value="<?= (int)$mu['id'] ?>"><?= e($mu['name']) ?> (<?= e($mu['user_code']) ?>) — R: ₹<?= number_format((float)$mu['recharge_balance'], 0) ?> / W: ₹<?= number_format((float)$mu['withdrawable_balance'], 0) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="col-6">
            <select name="wallet_type" class="form-select form-select-sm">
              <option value="recharge">Recharge Wallet</option>
              <option value="withdrawable">Withdrawable Wallet</option>
            </select>
          </div>
          <div class="col-6">
            <select name="mode" class="form-select form-select-sm">
              <option value="credit">+ Credit</option>
              <option value="deduct">- Deduct</option>
            </select>
          </div>
          <div class="col-5"><input type="number" step="0.01" min="1" name="amount" class="form-control form-control-sm" placeholder="Amount ₹" required></div>
          <div class="col-7"><input type="text" name="note" class="form-control form-control-sm" placeholder="Reason / Note" required></div>
          <div class="col-12"><button class="btn btn-dark btn-sm w-100">Apply Balance Adjustment</button></div>
        </form>
      </div>
    </div>

    <div class="col-lg-6">
      <div class="card p-3">
        <h2 class="h6 fw-bold mb-3">3 UPI Channels, Branding &amp; Platform Settings</h2>
        <form method="POST" class="row g-2">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="update_settings">
          <div class="col-6"><input type="text" name="app_name" class="form-control form-control-sm" value="<?= e($settingsRow['app_name'] ?? 'FruitGo') ?>" placeholder="User Panel Name" required></div>
          <div class="col-6"><input type="color" name="user_panel_bg" class="form-control form-control-sm form-control-color w-100" value="<?= e($settingsRow['user_panel_bg'] ?? '#f8f6f7') ?>" title="User Panel Background"></div>
          <div class="col-4"><input type="text" name="upi_ch1_name" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch1_name'] ?? 'FruitGo Pay 1') ?>" placeholder="Ch1 Display Name" required></div>
          <div class="col-4"><input type="text" name="upi_ch1_id" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch1_id'] ?? 'demo.fruitgo@upi') ?>" placeholder="Ch1 UPI ID" required></div>
          <div class="col-4"><input type="text" name="upi_ch1_qr" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch1_qr'] ?? '') ?>" placeholder="Ch1 Scanner URL"></div>
          <div class="col-4"><input type="text" name="upi_ch2_name" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch2_name'] ?? 'FruitGo Pay 2') ?>" placeholder="Ch2 Display Name" required></div>
          <div class="col-4"><input type="text" name="upi_ch2_id" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch2_id'] ?? 'fruitgo.fast@ybl') ?>" placeholder="Ch2 UPI ID" required></div>
          <div class="col-4"><input type="text" name="upi_ch2_qr" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch2_qr'] ?? '') ?>" placeholder="Ch2 Scanner URL"></div>
          <div class="col-4"><input type="text" name="upi_ch3_name" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch3_name'] ?? 'FruitGo Pay 3') ?>" placeholder="Ch3 Display Name" required></div>
          <div class="col-4"><input type="text" name="upi_ch3_id" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch3_id'] ?? 'fruitgo.vip@okaxis') ?>" placeholder="Ch3 UPI ID" required></div>
          <div class="col-4"><input type="text" name="upi_ch3_qr" class="form-control form-control-sm" value="<?= e($settingsRow['upi_ch3_qr'] ?? '') ?>" placeholder="Ch3 Scanner URL"></div>
          <div class="col-4"><input type="text" name="support_whatsapp" class="form-control form-control-sm" value="<?= e($settingsRow['support_whatsapp'] ?? '+91 90000 00000') ?>" placeholder="WhatsApp" required></div>
          <div class="col-4"><input type="text" name="telegram_support" class="form-control form-control-sm" value="<?= e($settingsRow['telegram_support'] ?? 'https://t.me/fruitgo_support') ?>" placeholder="Telegram Support" required></div>
          <div class="col-4"><input type="text" name="telegram_channel" class="form-control form-control-sm" value="<?= e($settingsRow['telegram_channel'] ?? 'https://t.me/fruitgo_official') ?>" placeholder="Telegram Channel" required></div>
          <div class="col-4"><input type="number" step="0.5" min="0" max="50" name="withdrawal_fee_percent" class="form-control form-control-sm" value="<?= e((string)($settingsRow['withdrawal_fee_percent'] ?? '7')) ?>" placeholder="Fee %" required></div>
          <div class="col-4"><input type="number" step="1" min="10" name="min_withdrawal" class="form-control form-control-sm" value="<?= e((string)($settingsRow['min_withdrawal'] ?? '110')) ?>" placeholder="Min ₹" required></div>
          <div class="col-4"><input type="number" step="1" min="0" name="welcome_bonus" class="form-control form-control-sm" value="<?= e((string)($settingsRow['welcome_bonus'] ?? '110')) ?>" placeholder="Bonus ₹" required></div>
          <div class="col-3"><input type="number" step="1" min="0" name="weekly_salary_amount" class="form-control form-control-sm" value="<?= e((string)($settingsRow['weekly_salary_amount'] ?? '500')) ?>" placeholder="Weekly ₹" required></div>
          <div class="col-3"><input type="number" step="1" min="1" name="weekly_salary_target" class="form-control form-control-sm" value="<?= e((string)($settingsRow['weekly_salary_target'] ?? '5')) ?>" placeholder="Wk Invites" required></div>
          <div class="col-3"><input type="number" step="1" min="0" name="monthly_salary_amount" class="form-control form-control-sm" value="<?= e((string)($settingsRow['monthly_salary_amount'] ?? '2500')) ?>" placeholder="Monthly ₹" required></div>
          <div class="col-3"><input type="number" step="1" min="1" name="monthly_salary_target" class="form-control form-control-sm" value="<?= e((string)($settingsRow['monthly_salary_target'] ?? '20')) ?>" placeholder="Mo Invites" required></div>
          <div class="col-3"><input type="number" step="1" min="0" name="next_weekly_salary_amount" class="form-control form-control-sm" value="<?= e((string)($settingsRow['next_weekly_salary_amount'] ?? '500')) ?>" placeholder="Next Wk ₹" required></div>
          <div class="col-3"><input type="date" name="next_weekly_salary_date" class="form-control form-control-sm" value="<?= e($settingsRow['next_weekly_salary_date'] ?? '2026-12-21') ?>" required></div>
          <div class="col-3"><input type="number" step="1" min="0" name="next_monthly_salary_amount" class="form-control form-control-sm" value="<?= e((string)($settingsRow['next_monthly_salary_amount'] ?? '2500')) ?>" placeholder="Next Mo ₹" required></div>
          <div class="col-3"><input type="date" name="next_monthly_salary_date" class="form-control form-control-sm" value="<?= e($settingsRow['next_monthly_salary_date'] ?? '2027-01-01') ?>" required></div>
          <div class="col-4"><input type="number" step="1" min="0" name="daily_checkin_reward" class="form-control form-control-sm" value="<?= e((string)($settingsRow['daily_checkin_reward'] ?? '10')) ?>" placeholder="Check-in ₹" required></div>
          <div class="col-4"><div class="form-check small pt-1"><input class="form-check-input" type="checkbox" name="maintenance_mode" id="maintMode" <?= !empty($settingsRow['maintenance_mode']) ? 'checked' : '' ?>><label class="form-check-label" for="maintMode">Maintenance</label></div></div>
          <div class="col-4"><div class="form-check small pt-1"><input class="form-check-input" type="checkbox" name="require_kyc_withdraw" id="reqKyc" <?= !empty($settingsRow['require_kyc_withdraw']) ? 'checked' : '' ?>><label class="form-check-label" for="reqKyc">Require KYC</label></div></div>
          <div class="col-12"><input type="text" name="announcement_text" class="form-control form-control-sm" value="<?= e($settingsRow['announcement_text'] ?? '') ?>" placeholder="Home notice banner"></div>
          <div class="col-12"><input type="text" name="pdf_guide_note" class="form-control form-control-sm" value="<?= e($settingsRow['pdf_guide_note'] ?? '') ?>" placeholder="PDF plan guide note"></div>
          <div class="col-12"><button class="btn btn-danger btn-sm w-100">Save Platform Settings</button></div>
        </form>
      </div>
    </div>
  </div>

  <div class="row g-3 mt-3">
    <div class="col-md-4"><div class="card p-3"><div class="small text-muted">Approved Deposits</div><div class="h5 text-success mb-0">₹<?= number_format((float)($analyticsRow['total_deposits'] ?? 0), 2) ?></div></div></div>
    <div class="col-md-4"><div class="card p-3"><div class="small text-muted">Approved Payouts</div><div class="h5 text-danger mb-0">₹<?= number_format((float)($analyticsRow['total_payouts'] ?? 0), 2) ?></div></div></div>
    <div class="col-md-4"><div class="card p-3"><div class="small text-muted">Net Cashflow</div><div class="h5 mb-0">₹<?= number_format((float)($analyticsRow['total_deposits'] ?? 0) - (float)($analyticsRow['total_payouts'] ?? 0), 2) ?></div></div></div>
  </div>

  <div class="card p-3 mt-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h2 class="h6 fw-bold mb-0">Members, Invites, Salary &amp; Block Control</h2>
      <form method="POST" class="d-flex flex-wrap gap-2">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="toggle_salary_all">
        <input type="hidden" name="period" value="weekly">
        <input type="hidden" name="show_val" value="1">
        <button onclick="this.form.period.value='weekly';this.form.show_val.value='1'" class="btn btn-warning btn-sm">Show Weekly in User Panel (All)</button>
        <button onclick="this.form.period.value='weekly';this.form.show_val.value='0'" class="btn btn-outline-secondary btn-sm">Hide Weekly (All)</button>
        <button onclick="this.form.period.value='monthly';this.form.show_val.value='1'" class="btn btn-info btn-sm">Show Monthly in User Panel (All)</button>
        <button onclick="this.form.period.value='monthly';this.form.show_val.value='0'" class="btn btn-outline-secondary btn-sm">Hide Monthly (All)</button>
      </form>
    </div>
    <table class="table table-sm mb-0">
      <thead><tr><th>Code</th><th>Name</th><th>Direct Invites</th><th>KYC</th><th class="text-end">Recharge</th><th class="text-end">Withdrawable</th><th class="text-end">Actions</th></tr></thead>
      <tbody>
      <?php foreach ($allUsers as $mu): ?>
        <tr>
          <td class="small"><?= e($mu['user_code']) ?></td>
          <td><?= e($mu['name']) ?></td>
          <td class="small fw-bold"><?= (int)($mu['direct_invites'] ?? 0) ?></td>
          <td class="small"><?= e($mu['kyc_status'] ?? 'unverified') ?></td>
          <td class="text-end">₹<?= number_format((float)$mu['recharge_balance'], 2) ?></td>
          <td class="text-end">₹<?= number_format((float)$mu['withdrawable_balance'], 2) ?></td>
          <td class="text-end">
            <form method="POST" class="d-inline">
              <?= csrf_field() ?>
              <input type="hidden" name="user_id" value="<?= (int)$mu['id'] ?>">
              <button name="action" value="toggle_salary_unlock" onclick="this.form.period.value='weekly'" class="btn btn-sm btn-outline-warning"><?= !empty($mu['weekly_salary_unlocked']) ? 'Wk: Shown in User' : 'Wk: Hidden (Show)' ?></button>
              <button name="action" value="toggle_salary_unlock" onclick="this.form.period.value='monthly'" class="btn btn-sm btn-outline-info"><?= !empty($mu['monthly_salary_unlocked']) ? 'Mo: Shown in User' : 'Mo: Hidden (Show)' ?></button>
              <button name="action" value="pay_salary" onclick="this.form.period.value='weekly'" class="btn btn-sm btn-warning">Pay Wk</button>
              <button name="action" value="pay_salary" onclick="this.form.period.value='monthly'" class="btn btn-sm btn-info">Pay Mo</button>
              <input type="hidden" name="period" value="weekly">
              <?php if (($mu['kyc_status'] ?? '') === 'pending'): ?>
                <button name="action" value="approve_kyc" class="btn btn-sm btn-success">Verify KYC</button>
                <button name="action" value="reject_kyc" class="btn btn-sm btn-warning">Reject KYC</button>
              <?php endif; ?>
              <button name="action" value="toggle_block" class="btn btn-sm <?= !empty($mu['is_blocked']) ? 'btn-success' : 'btn-outline-danger' ?>"><?= !empty($mu['is_blocked']) ? 'Unblock' : 'Block' ?></button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <div class="row g-4 mt-2">
    <div class="col-lg-7">
      <div id="plansPdfArea" class="card p-3">
        <h2 class="h6 fw-bold mb-3">Fruit Plans (Popular, Sweet, Premium, Plants &amp; Sold Out)</h2>
        <form method="POST" class="row g-2 mb-3 no-print">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="add_plan">
          <div class="col-md-4"><input type="text" name="plan_name" class="form-control form-control-sm" placeholder="Plan Name" required></div>
          <div class="col-md-2"><input type="number" name="plan_price" min="100" class="form-control form-control-sm" placeholder="Price" required></div>
          <div class="col-md-2"><input type="number" name="plan_daily" min="1" class="form-control form-control-sm" placeholder="Daily" required></div>
          <div class="col-md-2"><input type="number" name="plan_days" min="1" class="form-control form-control-sm" placeholder="Days" required></div>
          <div class="col-md-2">
            <select name="plan_tier" class="form-select form-select-sm">
              <option value="popular">Popular</option>
              <option value="sweet">Sweet</option>
              <option value="premium">Premium</option>
              <option value="plants">Plants</option>
            </select>
          </div>
          <div class="col-md-9"><input type="text" name="plan_image" class="form-control form-control-sm" placeholder="Plan Image URL (optional)"></div>
          <div class="col-md-3"><button class="btn btn-danger btn-sm w-100">Add Plan</button></div>
        </form>
        <table class="table table-sm mb-0">
          <thead><tr><th>Image</th><th>Plan</th><th>Tier</th><th class="text-end">Price</th><th class="text-end">Daily</th><th class="text-end">Days</th><th class="text-end no-print">Stock / Image</th></tr></thead>
          <tbody>
          <?php foreach ($allPlans as $ap): ?>
            <tr>
              <td><?php if (!empty($ap['image_url'])): ?><img src="<?= e($ap['image_url']) ?>" alt="" class="rounded" style="width:36px;height:36px;object-fit:cover;"><?php else: ?><span class="small text-muted">—</span><?php endif; ?></td>
              <td><?= e($ap['name']) ?> <?= !empty($ap['is_sold_out']) ? '(Sold Out)' : '' ?></td>
              <td class="text-capitalize small"><?= e($ap['tier']) ?></td>
              <td class="text-end">₹<?= number_format((float)$ap['price'], 0) ?></td>
              <td class="text-end">₹<?= number_format((float)$ap['daily_income'], 0) ?></td>
              <td class="text-end"><?= (int)$ap['duration_days'] ?>d</td>
              <td class="text-end no-print">
                <form method="POST" class="d-inline-flex gap-1 align-items-center">
                  <?= csrf_field() ?>
                  <input type="hidden" name="plan_id" value="<?= (int)$ap['id'] ?>">
                  <input type="text" name="plan_image" value="<?= e($ap['image_url'] ?? '') ?>" placeholder="Image URL" class="form-control form-control-sm" style="width:120px;">
                  <button name="action" value="edit_plan_image" class="btn btn-sm btn-outline-primary">Save Img</button>
                  <button name="action" value="toggle_sold_out" class="btn btn-sm <?= !empty($ap['is_sold_out']) ? 'btn-success' : 'btn-outline-danger' ?>"><?= !empty($ap['is_sold_out']) ? 'Restock' : 'Sold Out' ?></button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>

    <div class="col-lg-5">
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="h6 fw-bold mb-0">Gift Codes (Lucky Random ₹1-₹9 &amp; 100/200 Members)</h2>
          <form method="POST" class="d-inline">
            <?= csrf_field() ?>
            <button name="action" value="delete_used_gift_codes" class="btn btn-outline-danger btn-sm">Remove All Used</button>
          </form>
        </div>
        <form method="POST" class="row g-2 mb-3">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="add_gift_code">
          <div class="col-4"><input type="text" name="code" class="form-control form-control-sm text-uppercase" placeholder="CODE" required></div>
          <div class="col-4">
            <select name="distribution_mode" class="form-select form-select-sm">
              <option value="random">Lucky Random (₹1-₹9)</option>
              <option value="fixed">Fixed (₹)</option>
            </select>
          </div>
          <div class="col-4"><input type="number" name="max_uses" min="1" class="form-control form-control-sm" placeholder="100 / 200 Members" value="100" required></div>
          <div class="col-3"><input type="number" name="min_reward" min="1" class="form-control form-control-sm" placeholder="Min ₹" value="1"></div>
          <div class="col-3"><input type="number" name="max_reward" min="1" class="form-control form-control-sm" placeholder="Max ₹" value="9"></div>
          <div class="col-3"><input type="number" name="reward_amount" min="1" class="form-control form-control-sm" placeholder="Fixed ₹" value="50"></div>
          <div class="col-3"><button class="btn btn-dark btn-sm w-100">Add</button></div>
        </form>
        <table class="table table-sm mb-0">
          <thead><tr><th>Code</th><th>Used / Max</th><th class="text-end">Action</th></tr></thead>
          <tbody>
          <?php foreach ($allGiftCodes as $gc): ?>
            <tr>
              <td class="fw-bold small">
                <?= e($gc['code']) ?>
                <?php if (($gc['distribution_mode'] ?? 'fixed') === 'random'): ?>
                  (Random ₹<?= (int)($gc['min_reward'] ?? 1) ?>–₹<?= (int)($gc['max_reward'] ?? 9) ?>)
                <?php else: ?>
                  (₹<?= number_format((float)$gc['reward_amount'], 0) ?>)
                <?php endif; ?>
              </td>
              <td class="small"><?= (int)$gc['used_count'] ?> / <?= (int)($gc['max_uses'] ?? 100) ?></td>
              <td class="text-end">
                <form method="POST" class="d-inline">
                  <?= csrf_field() ?>
                  <input type="hidden" name="gift_id" value="<?= (int)$gc['id'] ?>">
                  <button name="action" value="delete_gift_code" class="btn btn-outline-danger btn-sm">Remove</button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="card p-3 mt-4">
    <h2 class="h6 fw-bold mb-3">Gift Code Received Members</h2>
    <table class="table table-sm mb-0">
      <thead><tr><th>Member</th><th>User ID</th><th>Code</th><th class="text-end">Amount</th><th>Received At</th></tr></thead>
      <tbody>
      <?php foreach ($giftRedemptionsLog as $gr): ?>
        <tr>
          <td><?= e($gr['name']) ?></td>
          <td class="small"><?= e($gr['user_code']) ?></td>
          <td class="fw-bold small"><?= e($gr['code']) ?></td>
          <td class="text-end text-success fw-bold">₹<?= number_format((float)$gr['amount'], 2) ?></td>
          <td class="small text-muted"><?= e($gr['redeemed_at']) ?></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <div class="card p-3 mt-4">
    <h2 class="h6 fw-bold mb-3">Recent Transactions Ledger</h2>
    <table class="table table-sm mb-0">
      <thead><tr><th>TXN</th><th>Member</th><th>Title</th><th>Status</th><th class="text-end">Amount</th></tr></thead>
      <tbody>
      <?php foreach ($recentLedger as $tx): ?>
        <tr>
          <td class="small"><?= e($tx['txn_code']) ?></td>
          <td><?= e($tx['name']) ?></td>
          <td class="small"><?= e($tx['title']) ?></td>
          <td class="small"><?= e($tx['status']) ?></td>
          <td class="text-end">₹<?= number_format((float)$tx['amount'], 2) ?></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
</body>
</html>
`,
  },
  {
    filename: 'logout.php',
    category: 'Authentication',
    language: 'php',
    summary: 'Clears session cookies and returns the investor or admin to the FruitGo login page.',
    content: `<?php
require __DIR__ . '/config.php';

$_SESSION = [];
session_destroy();
header('Location: login.php');
exit;
`,
  },
  {
    filename: 'README.md',
    category: 'Guide',
    language: 'markdown',
    summary: 'Deployment instructions for XAMPP/cPanel and promoting a user to Admin.',
    content: `# FruitGo — PHP & MySQL Investment Website

## Setup Steps
1. Upload these files into \`htdocs/fruitgo/\` (XAMPP) or \`public_html/\` (cPanel).
2. Create \`fruitgo_db\` in phpMyAdmin and import \`database.sql\`.
3. Update \`config.php\` with your MySQL host, database name, username, and password.
4. Register an account via \`register.php\`, then promote it to Admin in SQL:
   \`\`\`sql
   UPDATE users SET role = 'admin' WHERE phone = '9541675289';
   \`\`\`
5. Sign in at \`admin_login.php\` (separate Admin Portal) to access \`admin_dashboard.php\`.
`,
  },
];
