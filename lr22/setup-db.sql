-- ЛР22: создание БД и пользователя (выполнять от root)
-- mysql -uroot -p < setup-db.sql
CREATE DATABASE IF NOT EXISTS bbmo_01_23
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'student'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON bbmo_01_23.* TO 'student'@'localhost';

CREATE USER IF NOT EXISTS 'student'@'127.0.0.1' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON bbmo_01_23.* TO 'student'@'127.0.0.1';

FLUSH PRIVILEGES;
