<?php
// Habilitar todos los errores para depuración
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/error.log');

// Configurar headers antes de cualquier salida
header('Content-Type: application/json; charset=utf-8');

// Incluir archivos necesarios
require_once 'cors.php';
require_once 'db.php';

try {
    // Obtener el método de la solicitud
    $method = $_SERVER['REQUEST_METHOD'];
    $id = isset($_GET['id']) ? intval($_GET['id']) : null;

    switch ($method) {
        case 'GET':
            // Consulta para obtener todas las categorías
            $query = "SELECT * FROM categorias ORDER BY nombre";
            $result = $conn->query($query);
            
            if (!$result) {
                throw new Exception("Error en la consulta: " . $conn->error);
            }
            
            $categorias = [];
            while ($row = $result->fetch_assoc()) {
                $categorias[] = $row;
            }
            
            echo json_encode([
                'success' => true,
                'data' => $categorias
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'POST':
            // Obtener el contenido del body
            $json = file_get_contents('php://input');
            $data = json_decode($json, true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception('JSON inválido: ' . json_last_error_msg());
            }
            
            // Validar datos requeridos
            if (empty($data['nombre'])) {
                throw new Exception('El nombre es requerido');
            }

            $nombre = trim($data['nombre']);
            $descripcion = trim($data['descripcion'] ?? '');

            // Validar longitud
            if (strlen($nombre) > 100) {
                throw new Exception('El nombre no puede exceder los 100 caracteres');
            }
            if (strlen($descripcion) > 500) {
                throw new Exception('La descripción no puede exceder los 500 caracteres');
            }

            $stmt = $conn->prepare('INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)');
            $stmt->bind_param('ss', $nombre, $descripcion);
            
            if (!$stmt->execute()) {
                throw new Exception('Error al crear la categoría: ' . $stmt->error);
            }
            
            $id = $stmt->insert_id;
            echo json_encode([
                'success' => true,
                'id' => $id,
                'nombre' => $nombre,
                'descripcion' => $descripcion
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'PUT':
            if (!$id) {
                throw new Exception('ID de categoría es requerido');
            }

            // Validar existencia de la categoría
            $query = "SELECT id FROM categorias WHERE id = ?";
            $stmt = $conn->prepare($query);
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows === 0) {
                throw new Exception('La categoría no existe');
            }

            // Obtener el contenido del body
            $json = file_get_contents('php://input');
            $data = json_decode($json, true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception('JSON inválido: ' . json_last_error_msg());
            }
            
            // Validar datos requeridos
            if (empty($data['nombre'])) {
                throw new Exception('El nombre es requerido');
            }

            $nombre = trim($data['nombre']);
            $descripcion = trim($data['descripcion'] ?? '');

            // Validar longitud
            if (strlen($nombre) > 100) {
                throw new Exception('El nombre no puede exceder los 100 caracteres');
            }
            if (strlen($descripcion) > 500) {
                throw new Exception('La descripción no puede exceder los 500 caracteres');
            }

            $stmt = $conn->prepare('UPDATE categorias SET nombre = ?, descripcion = ? WHERE id = ?');
            $stmt->bind_param('ssi', $nombre, $descripcion, $id);
            
            if (!$stmt->execute()) {
                throw new Exception('Error al actualizar la categoría: ' . $stmt->error);
            }
            
            echo json_encode([
                'success' => true,
                'id' => $id,
                'nombre' => $nombre,
                'descripcion' => $descripcion
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'DELETE':
            if (!$id) {
                throw new Exception('ID de categoría es requerido');
            }

            // Verificar si la categoría existe
            $query = "SELECT id FROM categorias WHERE id = ?";
            $stmt = $conn->prepare($query);
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows === 0) {
                throw new Exception('La categoría no existe');
            }

            // Verificar si hay productos asociados
            $query = "SELECT COUNT(*) as count FROM productos WHERE categoria_id = ?";
            $stmt = $conn->prepare($query);
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();
            $row = $result->fetch_assoc();

            if ($row['count'] > 0) {
                throw new Exception('No se puede eliminar la categoría porque tiene productos asociados');
            }

            // Eliminar la categoría
            $query = "DELETE FROM categorias WHERE id = ?";
            $stmt = $conn->prepare($query);
            $stmt->bind_param("i", $id);

            if (!$stmt->execute()) {
                throw new Exception('Error al eliminar la categoría: ' . $stmt->error);
            }

            echo json_encode([
                'success' => true,
                'message' => 'Categoría eliminada exitosamente'
            ], JSON_UNESCAPED_UNICODE);
            break;

        default:
            throw new Exception('Método no permitido');
    }
} catch (Exception $e) {
    error_log("Error en categorias.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?> 