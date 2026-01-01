<?php
// Configuración de la base de datos
define('DB_HOST', 'localhost');
define('DB_USER', 'u239851822_lucardy5');
define('DB_PASS', '7SQH.-G-*nhE8ER');
define('DB_NAME', 'u239851822_ladivme');

// Configuración de zona horaria
date_default_timezone_set('America/Guayaquil');

// Configuración de errores para producción
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

// Configuración de caracteres
mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');

// Crear conexión
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Verificar conexión
if ($conn->connect_error) {
    error_log("Error de conexión: " . $conn->connect_error);
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Error de conexión a la base de datos'
    ]);
    exit();
}

// Configurar charset
$conn->set_charset("utf8mb4");
?> 