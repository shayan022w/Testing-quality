<?php
session_start();
require_once 'db.php';
header('Content-Type: application/json; charset=utf-8');

function respond($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonBody() {
    $body = file_get_contents('php://input');
    return $body ? json_decode($body, true) : [];
}

function currentUser() {
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $stmt = $GLOBALS['pdo']->prepare('SELECT id, username, email, full_name FROM users WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => (int) $_SESSION['user_id']]);
    return $stmt->fetch();
}

function requireAuth() {
    $user = currentUser();
    if (!$user) {
        respond(['error' => 'Please log in first'], 401);
    }
    return $user;
}

$action = $_GET['action'] ?? '';

if ($action === 'me') {
    $user = currentUser();
    if (!$user) {
        respond(['error' => 'Not authenticated'], 401);
    }
    respond(['user' => $user]);
}

if ($action === 'register') {
    $data = getJsonBody();
    $email = trim($data['email'] ?? '');
    $fullName = trim($data['fullName'] ?? '');
    $username = trim($data['username'] ?? '');
    $password = $data['password'] ?? '';

    if (!$username || !$password || !$email) {
        respond(['error' => 'Username, email and password are required'], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['error' => 'A valid email is required'], 400);
    }

    $stmt = $GLOBALS['pdo']->prepare('SELECT id FROM users WHERE username = :username OR email = :email LIMIT 1');
    $stmt->execute([':username' => $username, ':email' => $email]);
    if ($stmt->fetch()) {
        respond(['error' => 'That username or email is already in use'], 409);
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $GLOBALS['pdo']->prepare('INSERT INTO users (username, email, full_name, password_hash) VALUES (:username, :email, :full_name, :password_hash)');
    $stmt->execute([
        ':username' => $username,
        ':email' => $email,
        ':full_name' => $fullName,
        ':password_hash' => $passwordHash
    ]);

    $_SESSION['user_id'] = (int) $GLOBALS['pdo']->lastInsertId();
    respond([
        'user' => [
            'id' => (int) $_SESSION['user_id'],
            'username' => $username,
            'email' => $email,
            'full_name' => $fullName
        ],
        'message' => 'Account created successfully'
    ]);
}

if ($action === 'login') {
    $data = getJsonBody();
    $username = trim($data['username'] ?? '');
    $password = $data['password'] ?? '';

    if (!$username || !$password) {
        respond(['error' => 'Username and password are required'], 400);
    }

    $stmt = $GLOBALS['pdo']->prepare('SELECT id, username, email, full_name, password_hash FROM users WHERE username = :username LIMIT 1');
    $stmt->execute([':username' => $username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        respond(['error' => 'Invalid username or password'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];

    respond([
        'user' => [
            'id' => (int) $user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'full_name' => $user['full_name']
        ],
        'message' => 'Signed in successfully'
    ]);
}

if ($action === 'resetPassword') {
    $data = getJsonBody();
    $username = trim($data['username'] ?? '');
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';

    if (!$username || !$email || !$password) {
        respond(['error' => 'Username, email and new password are required'], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['error' => 'A valid email is required'], 400);
    }

    $stmt = $GLOBALS['pdo']->prepare('SELECT id FROM users WHERE username = :username AND email = :email LIMIT 1');
    $stmt->execute([':username' => $username, ':email' => $email]);
    $user = $stmt->fetch();

    if (!$user) {
        respond(['error' => 'No user matches that username and email'], 404);
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    $update = $GLOBALS['pdo']->prepare('UPDATE users SET password_hash = :password_hash WHERE id = :id');
    $update->execute([':password_hash' => $passwordHash, ':id' => $user['id']]);

    respond(['message' => 'Password updated successfully']);
}

if ($action === 'logout') {
    session_unset();
    session_destroy();
    respond(['status' => 'ok']);
}

if ($action === 'getState') {
    $user = requireAuth();
    $stmt = $GLOBALS['pdo']->prepare('SELECT * FROM goals WHERE user_id = :user_id LIMIT 1');
    $stmt->execute([':user_id' => $user['id']]);
    $goals = $stmt->fetch();

    $stmt = $GLOBALS['pdo']->prepare('SELECT * FROM entries WHERE user_id = :user_id ORDER BY date DESC');
    $stmt->execute([':user_id' => $user['id']]);
    $entries = $stmt->fetchAll();

    if (!$goals) {
        $goals = [
            'target_weight' => 70,
            'water' => 2.5,
            'sleep' => 8,
            'calories' => 2000,
            'note' => 'Stay consistent and balanced.'
        ];
    } else {
        $goals = [
            'weight' => $goals['target_weight'],
            'water' => $goals['water'],
            'sleep' => $goals['sleep'],
            'calories' => $goals['calories'],
            'note' => $goals['note']
        ];
    }

    respond(['entries' => $entries, 'goals' => $goals]);
}

if ($action === 'entry') {
    $user = requireAuth();
    $data = getJsonBody();
    if (empty($data['date'])) {
        respond(['error' => 'Date is required'], 400);
    }

    $stmt = $GLOBALS['pdo']->prepare(
        'INSERT INTO entries (user_id, date, weight, water, calories, sleep, mood, notes)
         VALUES (:user_id, :date, :weight, :water, :calories, :sleep, :mood, :notes)
         ON DUPLICATE KEY UPDATE
           weight = VALUES(weight),
           water = VALUES(water),
           calories = VALUES(calories),
           sleep = VALUES(sleep),
           mood = VALUES(mood),
           notes = VALUES(notes)'
    );
    $stmt->execute([
        ':user_id' => $user['id'],
        ':date' => $data['date'],
        ':weight' => $data['weight'] ?: null,
        ':water' => $data['water'] ?: null,
        ':calories' => $data['calories'] ?: null,
        ':sleep' => $data['sleep'] ?: null,
        ':mood' => $data['mood'] ?: null,
        ':notes' => $data['notes'] ?: null,
    ]);
    respond(['status' => 'ok']);
}

if ($action === 'goals') {
    $user = requireAuth();
    $data = getJsonBody();
    $stmt = $GLOBALS['pdo']->prepare(
        'INSERT INTO goals (user_id, target_weight, water, sleep, calories, note)
         VALUES (:user_id, :weight, :water, :sleep, :calories, :note)
         ON DUPLICATE KEY UPDATE
           target_weight = VALUES(target_weight),
           water = VALUES(water),
           sleep = VALUES(sleep),
           calories = VALUES(calories),
           note = VALUES(note)'
    );
    $stmt->execute([
        ':user_id' => $user['id'],
        ':weight' => $data['weight'] ?: null,
        ':water' => $data['water'] ?: null,
        ':sleep' => $data['sleep'] ?: null,
        ':calories' => $data['calories'] ?: null,
        ':note' => $data['note'] ?: null,
    ]);
    respond(['status' => 'ok']);
}

if ($action === 'clear') {
    $user = requireAuth();
    $GLOBALS['pdo']->prepare('DELETE FROM entries WHERE user_id = :user_id')->execute([':user_id' => $user['id']]);
    $GLOBALS['pdo']->prepare('DELETE FROM goals WHERE user_id = :user_id')->execute([':user_id' => $user['id']]);
    respond(['status' => 'ok']);
}

respond(['error' => 'Unknown action'], 400);
