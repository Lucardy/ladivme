<?php
require_once __DIR__ . '/../db.php';

class ProductoHandler {
    protected $conn;
    protected $id;
    protected $method;

    public function __construct($conn, $method, $id = null) {
        $this->conn = $conn;
        $this->method = $method;
        $this->id = $id;
    }

    public function handle() {
        switch ($this->method) {
            case 'GET':
                return $this->getProductos();
            case 'POST':
                return $this->createProducto();
            case 'PUT':
                return $this->updateProducto();
            case 'DELETE':
                return $this->deleteProducto();
            default:
                throw new Exception('Método no permitido', 405);
        }
    }

    public function getProductos() {
        $query = "SELECT p.*, GROUP_CONCAT(ip.ruta) as imagenes 
                 FROM productos p 
                 LEFT JOIN imagenes_productos ip ON p.id = ip.producto_id 
                 GROUP BY p.id";
        
        $result = $this->conn->query($query);
        
        if (!$result) {
            throw new Exception("Error al obtener productos: " . $this->conn->error);
        }
        
        $productos = [];
        while ($row = $result->fetch_assoc()) {
            // Procesar las imágenes
            $imagenes = [];
            if ($row['imagenes']) {
                $rutas = explode(',', $row['imagenes']);
                foreach ($rutas as $ruta) {
                    // Asegurarse de que la ruta comience con 'uploads/'
                    if (strpos($ruta, 'uploads/') !== 0) {
                        $ruta = 'uploads/' . $ruta;
                    }
                    $imagenes[] = $ruta;
                }
            }
            $row['imagenes'] = $imagenes;
            
            // Asegurar que el precio sea entero
            $row['precio'] = (int)$row['precio'];
            
            // Asegurar que el video_link sea una cadena vacía si es null
            $row['video_link'] = $row['video_link'] ?? '';
            
            $productos[] = $row;
        }
        
        return [
            'success' => true,
            'data' => $productos
        ];
    }

    protected function validateRequiredFields($fields) {
        foreach ($fields as $field) {
            if (!isset($_POST[$field]) || empty($_POST[$field])) {
                throw new Exception("El campo {$field} es requerido");
            }
        }
    }

    protected function sanitizeInput($input) {
        return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
    }

    public function createProducto() {
        try {
            error_log("Método de solicitud: " . $_SERVER['REQUEST_METHOD']);
            error_log("ID recibido: " . (isset($_POST['id']) ? $_POST['id'] : 'ninguno'));
            error_log("Content-Type: " . $_SERVER['CONTENT_TYPE']);
            error_log("Datos POST: " . print_r($_POST, true));
            error_log("Archivos: " . print_r($_FILES, true));

            // Validar que se hayan enviado archivos
            if (!isset($_FILES['imagenes']) || empty($_FILES['imagenes']['name'][0])) {
                throw new Exception('Se requiere al menos una imagen');
            }

            // Validar campos requeridos
            if (empty($_POST['nombre']) || empty($_POST['precio']) || empty($_POST['categoria_id']) || empty($_POST['descripcion'])) {
                throw new Exception('Todos los campos son requeridos');
            }

            // Sanitizar y validar datos
            $nombre = htmlspecialchars(trim($_POST['nombre']), ENT_QUOTES, 'UTF-8');
            // Convertir precio a entero
            $precio = (int)$_POST['precio'];
            $categoria_id = filter_var($_POST['categoria_id'], FILTER_SANITIZE_NUMBER_INT);
            $descripcion = htmlspecialchars(trim($_POST['descripcion']), ENT_QUOTES, 'UTF-8');
            $video_link = isset($_POST['video_link']) ? filter_var($_POST['video_link'], FILTER_SANITIZE_URL) : null;

            // Validar precio
            if ($precio <= 0) {
                throw new Exception('El precio debe ser mayor a 0');
            }

            // Iniciar transacción
            $this->conn->begin_transaction();

            try {
                // Insertar producto
                $stmt = $this->conn->prepare("
                    INSERT INTO productos (nombre, precio, categoria_id, descripcion, video_link) 
                    VALUES (?, ?, ?, ?, ?)
                ");
                
                if (!$stmt) {
                    throw new Exception("Error al preparar la consulta: " . $this->conn->error);
                }

                if (!$stmt->bind_param("sdiss", $nombre, $precio, $categoria_id, $descripcion, $video_link)) {
                    throw new Exception("Error al vincular parámetros: " . $stmt->error);
                }

                if (!$stmt->execute()) {
                    throw new Exception("Error al ejecutar la consulta: " . $stmt->error);
                }

                $producto_id = $this->conn->insert_id;

                // Procesar imágenes
                $uploadDir = dirname(dirname(__DIR__)) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR;
                if (!file_exists($uploadDir)) {
                    if (!mkdir($uploadDir, 0777, true)) {
                        throw new Exception('Error al crear el directorio de uploads');
                    }
                }

                // Verificar permisos del directorio
                if (!is_writable($uploadDir)) {
                    throw new Exception('El directorio de uploads no tiene permisos de escritura');
                }

                $imagenesProcesadas = 0;
                $rutasImagenes = [];

                // Procesar cada imagen
                foreach ($_FILES['imagenes']['tmp_name'] as $key => $tmp_name) {
                    if ($_FILES['imagenes']['error'][$key] === UPLOAD_ERR_OK) {
                        $fileType = $_FILES['imagenes']['type'][$key];
                        $fileSize = $_FILES['imagenes']['size'][$key];
                        $fileName = $_FILES['imagenes']['name'][$key];

                        // Validar tipo de archivo
                        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
                        if (!in_array($fileType, $allowedTypes)) {
                            throw new Exception('Tipo de archivo no permitido: ' . $fileType);
                        }

                        // Validar tamaño (5MB máximo)
                        if ($fileSize > 5 * 1024 * 1024) {
                            throw new Exception('El archivo es demasiado grande: ' . $fileName);
                        }

                        // Generar nombre único
                        $extension = pathinfo($fileName, PATHINFO_EXTENSION);
                        $newFileName = uniqid() . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', $fileName);
                        $uploadFile = $uploadDir . $newFileName;

                        // Mover archivo
                        if (move_uploaded_file($tmp_name, $uploadFile)) {
                            // Guardar ruta en la base de datos
                            $ruta = 'uploads/' . $newFileName;
                            $stmt = $this->conn->prepare("
                                INSERT INTO imagenes_productos (producto_id, ruta) 
                                VALUES (?, ?)
                            ");
                            
                            if (!$stmt) {
                                unlink($uploadFile);
                                throw new Exception("Error al preparar la consulta de imagen: " . $this->conn->error);
                            }

                            if (!$stmt->bind_param("is", $producto_id, $ruta)) {
                                unlink($uploadFile);
                                throw new Exception("Error al vincular parámetros de imagen: " . $stmt->error);
                            }

                            if (!$stmt->execute()) {
                                unlink($uploadFile);
                                throw new Exception("Error al guardar la imagen en la base de datos: " . $stmt->error);
                            }

                            $imagenesProcesadas++;
                            $rutasImagenes[] = $ruta;
                        } else {
                            throw new Exception('Error al mover el archivo subido: ' . $fileName);
                        }
                    }
                }

                if ($imagenesProcesadas === 0) {
                    throw new Exception('No se pudo procesar ninguna imagen');
                }

                // Confirmar transacción
                $this->conn->commit();

                return [
                    'success' => true,
                    'message' => 'Producto creado exitosamente',
                    'data' => [
                        'id' => $producto_id,
                        'nombre' => $nombre,
                        'precio' => $precio,
                        'categoria_id' => $categoria_id,
                        'descripcion' => $descripcion,
                        'video_link' => $video_link,
                        'imagenes' => $rutasImagenes
                    ]
                ];

            } catch (Exception $e) {
                $this->conn->rollback();
                throw $e;
            }

        } catch (Exception $e) {
            error_log("Error en createProducto: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    protected function deleteProducto() {
        if (!$this->id) {
            throw new Exception('ID del producto es requerido', 400);
        }

        // Verificar que el producto exista
        $stmt = $this->conn->prepare("SELECT id FROM productos WHERE id = ?");
        $stmt->bind_param("i", $this->id);
        $stmt->execute();
        if ($stmt->get_result()->num_rows === 0) {
            throw new Exception('El producto no existe', 404);
        }

        // Eliminar el producto (las imágenes se eliminarán automáticamente por ON DELETE CASCADE)
        $stmt = $this->conn->prepare("DELETE FROM productos WHERE id = ?");
        $stmt->bind_param("i", $this->id);
        
        if (!$stmt->execute()) {
            throw new Exception("Error al eliminar el producto: " . $stmt->error);
        }

        return [
            'success' => true,
            'message' => 'Producto eliminado exitosamente'
        ];
    }
} 