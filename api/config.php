<?php
// Habilitar todos los errores para depuración
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

// Configurar headers
header('Content-Type: application/json; charset=utf-8');

// Incluir archivos necesarios
require_once 'cors.php';

// Configuración de la aplicación
define('APP_URL', 'http://localhost/ladivme');
define('UPLOAD_DIR', dirname(__DIR__) . '/uploads/');

// Configuración de WhatsApp
define('WHATSAPP_NUMBER', '34600000000');

// Configuración de archivos
define('MAX_FILE_SIZE', 20 * 1024 * 1024); // 20MB
define('ALLOWED_FILE_TYPES', ['image/jpeg', 'image/png', 'image/gif']);

// Solo devolver la configuración si se solicita específicamente
if (basename($_SERVER['PHP_SELF']) === 'config.php' && isset($_GET['config']) && $_GET['config'] === 'true') {
    echo json_encode([
        'whatsapp' => WHATSAPP_NUMBER,
        'success' => true
    ]);
    exit;
}

// Si no se solicita la configuración, devolver error
http_response_code(400);
echo json_encode([
    'success' => false,
    'error' => 'Parámetro config no especificado'
]);
?> 