<?php
//productos.php
// Configurar headers antes de cualquier salida
header('Content-Type: application/json; charset=utf-8');

// Incluir archivos necesarios
require_once 'cors.php';
require_once 'db.php';
require_once 'handlers/producto_handler.php';
require_once 'handlers/producto_edit_handler.php';

// Configuración de errores
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

try {
    // Obtener el método de la solicitud
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Obtener el ID si existe
    $id = null;
    if (isset($_GET['id'])) {
        $id = filter_var($_GET['id'], FILTER_SANITIZE_NUMBER_INT);
    }

    // Crear conexión a la base de datos
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    
    if ($conn->connect_error) {
        throw new Exception("Error de conexión: " . $conn->connect_error);
    }

    // Configurar charset
    $conn->set_charset("utf8mb4");

    // Registrar información de depuración
    error_log("Método de solicitud: " . $method);
    error_log("ID recibido: " . ($id ? $id : 'ninguno'));
    
    if ($method === 'POST' || $method === 'PUT') {
        error_log("Datos POST: " . print_r($_POST, true));
        error_log("Archivos: " . print_r($_FILES, true));
    }

    // Crear el manejador apropiado
    if ($method === 'PUT') {
        $handler = new ProductoEditHandler($conn, $method, $id);
    } else {
        $handler = new ProductoHandler($conn, $method, $id);
    }

    // Procesar la solicitud
    $result = $handler->handle();

    // Asegurarse de que el resultado sea un array
    if (!is_array($result)) {
        throw new Exception('Error: La respuesta del manejador no es válida');
    }

    // Devolver la respuesta
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

} catch (Exception $e) {
    error_log("Error en productos.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'trace' => $e->getTraceAsString() // Agregar stack trace en desarrollo
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} finally {
    if (isset($conn)) {
        $conn->close();
    }
}
?> 