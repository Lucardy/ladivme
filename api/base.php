<?php
// Habilitar todos los errores para depuración
error_reporting(E_ALL);
ini_set('display_errors', 1);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

// Configurar headers
header('Content-Type: application/json; charset=utf-8');

// Incluir archivos necesarios
require_once 'config.php';

// Funciones de utilidad
function handleError($message, $code = 500) {
    error_log($message);
    http_response_code($code);
    echo json_encode([
        'success' => false,
        'error' => $message
    ]);
    exit;
}

function sanitizeInput($data) {
    if (is_array($data)) {
        return array_map('sanitizeInput', $data);
    }
    return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
}

function sendJsonResponse($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getRequestData() {
    $data = [];
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $data = $_GET;
    } else {
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (strpos($contentType, 'application/json') !== false) {
            $data = json_decode(file_get_contents('php://input'), true) ?? [];
        } else {
            $data = $_POST;
        }
    }
    return sanitizeInput($data);
}

function validateRequiredFields($data, $fields) {
    $missing = [];
    foreach ($fields as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            $missing[] = $field;
        }
    }
    if (!empty($missing)) {
        throw new Exception('Campos requeridos faltantes: ' . implode(', ', $missing));
    }
}

// Función para manejar la subida de archivos
function handleFileUpload($file, $allowedTypes = ['jpg', 'jpeg', 'png', 'gif'], $maxSize = 20971520) { // 20MB
    if (!isset($file) || $file['error'] !== UPLOAD_ERR_OK) {
        error_log("Error en handleFileUpload: " . json_encode($file));
        return null;
    }

    // Verificar tamaño
    if ($file['size'] > $maxSize) {
        error_log("Archivo demasiado grande: " . $file['size'] . " bytes");
        handleError('El archivo es demasiado grande. Tamaño máximo: ' . ($maxSize / 1024 / 1024) . 'MB', 400);
    }

    // Verificar tipo de archivo
    $fileExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($fileExtension, $allowedTypes)) {
        error_log("Tipo de archivo no permitido: " . $fileExtension);
        handleError('Tipo de archivo no permitido. Tipos permitidos: ' . implode(', ', $allowedTypes), 400);
    }

    // Crear directorio si no existe
    $uploadDir = dirname(__DIR__) . '/uploads/';
    if (!file_exists($uploadDir)) {
        error_log("Creando directorio de uploads: " . $uploadDir);
        if (!@mkdir($uploadDir, 0777, true)) {
            error_log("Error al crear directorio: " . error_get_last()['message']);
            handleError('Error al crear el directorio de uploads: ' . error_get_last()['message'], 500);
        }
    }

    // Verificar permisos del directorio
    if (!is_writable($uploadDir)) {
        error_log("Directorio no tiene permisos de escritura: " . $uploadDir);
        handleError('El directorio de uploads no tiene permisos de escritura', 500);
    }

    // Generar nombre único
    $fileName = uniqid() . '.' . $fileExtension;
    $targetPath = $uploadDir . $fileName;

    error_log("Intentando mover archivo a: " . $targetPath);

    // Mover archivo
    if (@move_uploaded_file($file['tmp_name'], $targetPath)) {
        // Establecer permisos del archivo
        @chmod($targetPath, 0666);
        error_log("Archivo subido exitosamente: " . $targetPath);
        return 'uploads/' . $fileName;
    } else {
        error_log("Error al mover archivo: " . error_get_last()['message']);
        handleError('Error al subir el archivo: ' . error_get_last()['message'], 500);
    }
}

// Función para limpiar y validar datos
function cleanData($data, $fields) {
    $cleaned = [];
    foreach ($fields as $field => $type) {
        if (isset($data[$field])) {
            switch ($type) {
                case 'string':
                    $cleaned[$field] = sanitizeInput($data[$field]);
                    break;
                case 'int':
                    $cleaned[$field] = intval($data[$field]);
                    break;
                case 'float':
                    $cleaned[$field] = floatval($data[$field]);
                    break;
                case 'bool':
                    $cleaned[$field] = boolval($data[$field]);
                    break;
                default:
                    $cleaned[$field] = $data[$field];
            }
        }
    }
    return $cleaned;
}
?> 