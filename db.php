<?php
$host = '127.0.0.1';
$user = 'root';
$pass = '';
$dbname = 'personal_health_tracker';
$dsn = "mysql:host=$host;charset=utf8mb4";
$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

function columnExists(PDO $pdo, string $table, string $column): bool {
    $stmt = $pdo->query("SHOW COLUMNS FROM `$table`");
    $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    return in_array($column, $columns, true);
}

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$dbname` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("USE `$dbname`");

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            email VARCHAR(255) NOT NULL UNIQUE,
            full_name VARCHAR(100) NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS goals (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            target_weight DOUBLE NULL,
            water DOUBLE NULL,
            sleep DOUBLE NULL,
            calories INT NULL,
            note VARCHAR(255) NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_user_goal (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS entries (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            date DATE NOT NULL,
            weight DOUBLE NULL,
            water DOUBLE NULL,
            calories INT NULL,
            sleep DOUBLE NULL,
            mood TINYINT NULL,
            notes TEXT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_user_date (user_id, date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    if (!columnExists($pdo, 'goals', 'user_id')) {
        $pdo->exec('ALTER TABLE goals ADD COLUMN user_id INT NOT NULL DEFAULT 0');
        $pdo->exec('ALTER TABLE goals ADD UNIQUE KEY unique_user_goal (user_id)');
    }

    if (!columnExists($pdo, 'entries', 'user_id')) {
        $pdo->exec('ALTER TABLE entries ADD COLUMN user_id INT NOT NULL DEFAULT 0');
        $pdo->exec('ALTER TABLE entries ADD UNIQUE KEY unique_user_date (user_id, date)');
    }
} catch (PDOException $exception) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Database connection failed: ' . $exception->getMessage()]);
    exit;
}
