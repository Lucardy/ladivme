<?php
require_once __DIR__ . '/producto_handler.php';

class ProductoEditHandler extends ProductoHandler {
    public function updateProducto() {
        try {
            if (!$this->id) {
                throw new Exception('ID del producto es requerido');
            }

            // Debug
            error_log("Método de solicitud: " . $_SERVER['REQUEST_METHOD']);
            error_log("Content-Type: " . $_SERVER['CONTENT_TYPE']);
            error_log("Datos recibidos en PUT: " . print_r($_POST, true));
            error_log("Archivos recibidos en PUT: " . print_r($_FILES, true));

            // Procesar el cuerpo de la solicitud multipart/form-data
            if (strpos($_SERVER['CONTENT_TYPE'], 'multipart/form-data') !== false) {
                $this->processMultipartData();
            }

            // Validar campos requeridos
            $this->validateRequiredFields(['nombre', 'precio', 'categoria_id', 'descripcion']);

            // Validar y sanitizar datos
            $nombre = $this->sanitizeInput($_POST['nombre']);
            $precio = filter_var($_POST['precio'], FILTER_VALIDATE_FLOAT);
            $categoria_id = filter_var($_POST['categoria_id'], FILTER_VALIDATE_INT);
            $descripcion = $this->sanitizeInput($_POST['descripcion']);
            $video_link = isset($_POST['video_link']) ? filter_var($_POST['video_link'], FILTER_SANITIZE_URL) : '';

            if ($precio === false || $precio <= 0) {
                throw new Exception('El precio debe ser un número positivo');
            }

            if ($categoria_id === false || $categoria_id <= 0) {
                throw new Exception('La categoría no es válida');
            }

            // Verificar que el producto exista
            $stmt = $this->conn->prepare("SELECT id FROM productos WHERE id = ?");
            $stmt->bind_param("i", $this->id);
            $stmt->execute();
            if ($stmt->get_result()->num_rows === 0) {
                throw new Exception('El producto no existe');
            }

            // Iniciar transacción
            $this->conn->begin_transaction();

            try {
                // Actualizar el producto
                $stmt = $this->conn->prepare("UPDATE productos SET nombre = ?, precio = ?, categoria_id = ?, descripcion = ?, video_link = ? WHERE id = ?");
                if (!$stmt) {
                    throw new Exception("Error al preparar la consulta: " . $this->conn->error);
                }
                
                if (!$stmt->bind_param("sdisi", $nombre, $precio, $categoria_id, $descripcion, $video_link, $this->id)) {
                    throw new Exception("Error al vincular parámetros: " . $stmt->error);
                }
                
                if (!$stmt->execute()) {
                    throw new Exception("Error al actualizar el producto: " . $stmt->error);
                }

                // Obtener las imágenes actuales antes de eliminarlas
                $stmt = $this->conn->prepare("SELECT ruta FROM imagenes_productos WHERE producto_id = ?");
                $stmt->bind_param("i", $this->id);
                $stmt->execute();
                $result = $stmt->get_result();
                $imagenesActuales = [];
                while ($row = $result->fetch_assoc()) {
                    $imagenesActuales[] = $row['ruta'];
                }

                // Eliminar todas las imágenes existentes
                $stmt = $this->conn->prepare("DELETE FROM imagenes_productos WHERE producto_id = ?");
                $stmt->bind_param("i", $this->id);
                if (!$stmt->execute()) {
                    throw new Exception("Error al eliminar las imágenes existentes: " . $stmt->error);
                }

                // Procesar imágenes existentes que se mantienen
                if (isset($_POST['imagenes_existentes']) && is_array($_POST['imagenes_existentes'])) {
                    $stmt = $this->conn->prepare("INSERT INTO imagenes_productos (producto_id, ruta) VALUES (?, ?)");
                    foreach ($_POST['imagenes_existentes'] as $ruta) {
                        if (!empty($ruta)) {
                            // Asegurarse de que la ruta comience con 'uploads/'
                            $ruta = strpos($ruta, 'uploads/') === 0 ? $ruta : 'uploads/' . $ruta;
                            error_log("Insertando imagen existente: " . $ruta);
                            $stmt->bind_param("is", $this->id, $ruta);
                            if (!$stmt->execute()) {
                                throw new Exception("Error al insertar imagen existente: " . $stmt->error);
                            }
                        }
                    }
                }

                // Procesar nuevas imágenes
                $this->processNewImages();

                // Obtener las imágenes actualizadas
                $stmt = $this->conn->prepare("SELECT ruta FROM imagenes_productos WHERE producto_id = ?");
                $stmt->bind_param("i", $this->id);
                $stmt->execute();
                $result = $stmt->get_result();
                $imagenes = [];
                while ($row = $result->fetch_assoc()) {
                    $imagenes[] = $row['ruta'];
                }

                // Si no hay imágenes después de la actualización, revertir los cambios
                if (empty($imagenes)) {
                    throw new Exception("El producto debe tener al menos una imagen");
                }

                // Confirmar transacción
                $this->conn->commit();

                return [
                    'success' => true,
                    'message' => 'Producto actualizado exitosamente',
                    'imagenes' => $imagenes
                ];
            } catch (Exception $e) {
                // Revertir transacción en caso de error
                $this->conn->rollback();
                throw $e;
            }
        } catch (Exception $e) {
            error_log("Error en updateProducto: " . $e->getMessage());
            throw $e;
        }
    }

    private function processMultipartData() {
        $input = file_get_contents('php://input');
        error_log("Cuerpo de la solicitud: " . $input);
        
        $boundary = substr(strstr($_SERVER['CONTENT_TYPE'], 'boundary='), 9);
        $parts = explode('--' . $boundary, $input);
        
        foreach ($parts as $part) {
            if (empty($part) || $part === '--') continue;
            
            if (preg_match('/name="([^"]+)"/', $part, $matches)) {
                $name = $matches[1];
                
                if (preg_match('/filename="([^"]+)"/', $part, $fileMatches)) {
                    $filename = $fileMatches[1];
                    $contentType = '';
                    if (preg_match('/Content-Type: ([^\r\n]+)/', $part, $typeMatches)) {
                        $contentType = $typeMatches[1];
                    }
                    
                    $content = preg_replace('/.*?\r\n\r\n/s', '', $part);
                    $content = trim($content);
                    
                    $tempFile = tempnam(sys_get_temp_dir(), 'upload_');
                    file_put_contents($tempFile, $content);
                    
                    if (!isset($_FILES[$name])) {
                        $_FILES[$name] = [
                            'name' => [],
                            'type' => [],
                            'tmp_name' => [],
                            'error' => [],
                            'size' => []
                        ];
                    }
                    
                    $_FILES[$name]['name'][] = $filename;
                    $_FILES[$name]['type'][] = $contentType;
                    $_FILES[$name]['tmp_name'][] = $tempFile;
                    $_FILES[$name]['error'][] = UPLOAD_ERR_OK;
                    $_FILES[$name]['size'][] = filesize($tempFile);
                    
                    error_log("Archivo procesado: " . print_r([
                        'name' => $filename,
                        'type' => $contentType,
                        'size' => filesize($tempFile)
                    ], true));
                } else {
                    $value = preg_replace('/.*?\r\n\r\n/s', '', $part);
                    $value = trim($value);
                    
                    if (preg_match('/\[\]$/', $name)) {
                        $name = str_replace('[]', '', $name);
                        if (!isset($_POST[$name])) {
                            $_POST[$name] = [];
                        }
                        $_POST[$name][] = $value;
                    } else {
                        $_POST[$name] = $value;
                    }
                }
            }
        }

        // Debug de los datos procesados
        error_log("Datos POST procesados: " . print_r($_POST, true));
        error_log("Archivos procesados: " . print_r($_FILES, true));
    }

    protected function processNewImages() {
        error_log("Iniciando procesamiento de nuevas imágenes");
        error_log("Contenido de _FILES: " . print_r($_FILES, true));

        if (!isset($_FILES['imagenes']) || !is_array($_FILES['imagenes']['name'])) {
            error_log("No se encontraron nuevas imágenes para procesar");
            return;
        }

        // La carpeta uploads está en la raíz del proyecto, al mismo nivel que la carpeta api
        $uploadDir = dirname(dirname(__DIR__)) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR;
        error_log("Directorio de uploads: " . $uploadDir);

        if (!file_exists($uploadDir)) {
            if (!mkdir($uploadDir, 0777, true)) {
                error_log("Error al crear el directorio de uploads");
                throw new Exception("Error al crear el directorio de uploads");
            }
        }

        // Verificar permisos del directorio
        if (!is_writable($uploadDir)) {
            error_log("El directorio de uploads no tiene permisos de escritura");
            throw new Exception("El directorio de uploads no tiene permisos de escritura");
        }

        $uploadedFiles = 0;
        foreach ($_FILES['imagenes']['tmp_name'] as $key => $tmp_name) {
            error_log("Procesando archivo " . ($key + 1));
            error_log("Nombre: " . $_FILES['imagenes']['name'][$key]);
            error_log("Tipo: " . $_FILES['imagenes']['type'][$key]);
            error_log("Tmp_name: " . $tmp_name);
            error_log("Error: " . $_FILES['imagenes']['error'][$key]);
            error_log("Size: " . $_FILES['imagenes']['size'][$key]);

            if ($_FILES['imagenes']['error'][$key] === UPLOAD_ERR_OK) {
                $file = [
                    'name' => $_FILES['imagenes']['name'][$key],
                    'type' => $_FILES['imagenes']['type'][$key],
                    'tmp_name' => $tmp_name,
                    'error' => $_FILES['imagenes']['error'][$key],
                    'size' => $_FILES['imagenes']['size'][$key]
                ];

                // Validar tipo de archivo
                $finfo = finfo_open(FILEINFO_MIME_TYPE);
                $mimeType = finfo_file($finfo, $file['tmp_name']);
                finfo_close($finfo);

                $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
                if (!in_array($mimeType, $allowedTypes)) {
                    error_log("Tipo de archivo no permitido: " . $mimeType);
                    continue;
                }

                // Validar tamaño del archivo (5MB)
                if ($file['size'] > 5 * 1024 * 1024) {
                    error_log("Archivo demasiado grande: " . $file['size']);
                    continue;
                }

                // Generar nombre único para el archivo
                $fileName = uniqid() . '_' . preg_replace('/[^a-zA-Z0-9.]/', '_', basename($file['name']));
                $targetPath = $uploadDir . $fileName;

                error_log("Intentando mover archivo a: " . $targetPath);
                
                // Intentar mover el archivo
                if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                    // Guardar la ruta relativa en la base de datos
                    $ruta = 'uploads/' . $fileName;
                    error_log("Imagen guardada exitosamente: " . $ruta);
                    
                    $stmt = $this->conn->prepare("INSERT INTO imagenes_productos (producto_id, ruta) VALUES (?, ?)");
                    if (!$stmt) {
                        error_log("Error al preparar la consulta: " . $this->conn->error);
                        @unlink($targetPath);
                        continue;
                    }
                    
                    $stmt->bind_param("is", $this->id, $ruta);
                    if (!$stmt->execute()) {
                        error_log("Error al insertar la imagen en la base de datos: " . $stmt->error);
                        // Intentar eliminar el archivo si falló la inserción en la base de datos
                        @unlink($targetPath);
                        continue;
                    }
                    
                    error_log("Imagen insertada en la base de datos correctamente");
                    $uploadedFiles++;
                } else {
                    $error = error_get_last();
                    error_log("Error al mover el archivo subido: " . print_r($error, true));
                }
            } else {
                error_log("Error en la subida del archivo: " . $_FILES['imagenes']['error'][$key]);
            }
        }

        if ($uploadedFiles === 0 && isset($_FILES['imagenes'])) {
            error_log("No se pudo procesar ninguna imagen");
            throw new Exception("No se pudo procesar ninguna imagen. Verifica que los archivos sean válidos.");
        }
    }
} 