<?php
require_once 'cors.php';
require_once 'db.php';

// Configuración de errores y logs
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

// Función para logging
function logDebug($message, $data = null) {
    $logMessage = date('Y-m-d H:i:s') . " - " . $message;
    if ($data !== null) {
        $logMessage .= " - Data: " . print_r($data, true);
    }
    error_log($logMessage);
}

logDebug("Iniciando proceso de login");

try {
    // Obtener datos del POST
    $rawData = file_get_contents('php://input');
    logDebug("Datos recibidos (raw)", $rawData);
    
    $data = json_decode($rawData, true);
    logDebug("Datos decodificados", $data);

    // Validar estructura de datos
    if (!is_array($data)) {
        logDebug("Error: Datos inválidos - No es un array");
        throw new Exception('Datos inválidos');
    }

    // Verificar que los datos necesarios estén presentes
    if (!isset($data['nombre']) || !isset($data['password'])) {
        logDebug("Error: Faltan campos requeridos", $data);
        throw new Exception('Faltan datos requeridos');
    }

    // Sanitizar inputs
    $nombre = filter_var($data['nombre'], FILTER_SANITIZE_STRING);
    $password = $data['password'];
    logDebug("Datos sanitizados", ['nombre' => $nombre, 'password_length' => strlen($password)]);

    if (empty($nombre) || empty($password)) {
        logDebug("Error: Campos vacíos después de sanitización");
        throw new Exception('Los campos no pueden estar vacíos');
    }

    // Verificar conexión a la base de datos
    if ($conn->connect_error) {
        logDebug("Error de conexión a la base de datos", $conn->connect_error);
        throw new Exception('Error de conexión a la base de datos');
    }
    logDebug("Conexión a la base de datos exitosa");

    // Primero, verificar si el usuario existe
    $checkUser = $conn->prepare("SELECT id, nombre, email, rol FROM usuarios WHERE nombre = ?");
    $checkUser->bind_param("s", $nombre);
    $checkUser->execute();
    $userResult = $checkUser->get_result();
    logDebug("Verificación de usuario existente", [
        'usuario_existe' => $userResult->num_rows > 0,
        'nombre_buscado' => $nombre
    ]);

    // Buscar usuario con credenciales
    $query = "SELECT id, nombre, email, rol FROM usuarios WHERE nombre = ? AND password = ?";
    logDebug("Preparando consulta", $query);
    
    $stmt = $conn->prepare($query);
    if (!$stmt) {
        logDebug("Error en la preparación de la consulta", $conn->error);
        throw new Exception('Error en la preparación de la consulta: ' . $conn->error);
    }
    logDebug("Consulta preparada exitosamente");

    $stmt->bind_param("ss", $nombre, $password);
    logDebug("Parámetros vinculados a la consulta", [
        'nombre' => $nombre,
        'password' => $password
    ]);
    
    if (!$stmt->execute()) {
        logDebug("Error al ejecutar la consulta", $stmt->error);
        throw new Exception('Error al ejecutar la consulta: ' . $stmt->error);
    }
    logDebug("Consulta ejecutada exitosamente");

    $result = $stmt->get_result();
    logDebug("Número de resultados encontrados", $result->num_rows);

    if ($result->num_rows > 0) {
        // Login exitoso
        $usuario = $result->fetch_assoc();
        logDebug("Usuario encontrado", $usuario);
        
        // Iniciar sesión
        session_start();
        $_SESSION['user_id'] = $usuario['id'];
        $_SESSION['user_name'] = $usuario['nombre'];
        $_SESSION['user_role'] = $usuario['rol'];
        logDebug("Sesión iniciada", $_SESSION);

        $response = [
            'success' => true,
            'user' => [
                'id' => $usuario['id'],
                'nombre' => $usuario['nombre'],
                'email' => $usuario['email'],
                'rol' => $usuario['rol']
            ]
        ];
        logDebug("Enviando respuesta exitosa", $response);
        echo json_encode($response);
    } else {
        // Login fallido
        logDebug("Login fallido - Credenciales incorrectas", [
            'nombre_proporcionado' => $nombre,
            'password_proporcionado' => $password
        ]);
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'error' => 'Credenciales incorrectas'
        ]);
    }

} catch (Exception $e) {
    logDebug("Error en login.php", [
        'message' => $e->getMessage(),
        'trace' => $e->getTraceAsString()
    ]);
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Error en el servidor: ' . $e->getMessage()
    ]);
} finally {
    if (isset($stmt)) {
        $stmt->close();
        logDebug("Statement cerrado");
    }
    if (isset($conn)) {
        $conn->close();
        logDebug("Conexión cerrada");
    }
    logDebug("Proceso de login finalizado");
}
?> 