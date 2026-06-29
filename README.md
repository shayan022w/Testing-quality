# Personal Health Tracker

A polished static web app for tracking daily wellness metrics, goals, and trends.

## Features

- Log weight, hydration, calories, sleep, mood, and notes.
- Set goals for weight, water, sleep, and calories.
- View 7-day trend charts and recent history.
- Persists data in browser local storage.
- Responsive, glassmorphism UI with advanced styling.
- Optional PHP/MySQL backend for XAMPP integration.

## Run locally without database

1. Open `index.html` in your browser.
2. Start logging daily health metrics.
3. Your data is stored locally, no backend required.

## Run with XAMPP + MySQL

1. Copy the project folder into your XAMPP `htdocs` directory.
2. Start Apache and MySQL in the XAMPP control panel.
3. Open `http://localhost/MAD project/index.html` in your browser.
4. The app now uses `api.php` to store data in MySQL.

### Authentication

- The app now includes login and sign-up flows.
- New users can register with email, full name, username, and password.
- Returning users should log in to access their personal tracker data.
- Each account stores separate entries and goals.

### XAMPP database setup

1. Open `http://localhost/phpmyadmin`.
2. Create a database named `personal_health_tracker` (if it does not already exist).
3. The backend will create the required tables automatically.

### Notes

- `db.php` uses `root` with an empty password by default.
- If your XAMPP MySQL password is different, update `db.php` accordingly.
- The project requires PHP sessions, so run it through Apache rather than opening `index.html` directly from disk.
