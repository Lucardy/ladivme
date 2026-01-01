<?php
require_once 'cors.php';
require_once 'db.php';

// Obtener la ruta del archivo solicitado
$file = $_GET['file'] ?? '';
$file = str_replace(['..', '/'], '', $file); // Prevenir directory traversal

// Mapeo de extensiones a tipos MIME
$mime_types = [
    'css' => 'text/css',
    'js' => 'application/javascript',
    'mjs' => 'application/javascript',
    'json' => 'application/json',
    'png' => 'image/png',
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'gif' => 'image/gif',
    'svg' => 'image/svg+xml',
    'ico' => 'image/x-icon'
];

// Obtener la extensión del archivo
$extension = strtolower(pathinfo($file, PATHINFO_EXTENSION));

// Establecer el tipo MIME correcto
if (isset($mime_types[$extension])) {
    header('Content-Type: ' . $mime_types[$extension]);
}

// Ruta al archivo
$file_path = __DIR__ . '/../assets/' . $file;

// Servir el archivo si existe
if (file_exists($file_path)) {
    // Agregar headers de caché
    header('Cache-Control: public, max-age=31536000'); // 1 año
    header('Expires: ' . gmdate('D, d M Y H:i:s \G\M\T', time() + 31536000));
    header('Last-Modified: ' . gmdate('D, d M Y H:i:s \G\M\T', filemtime($file_path)));
    
    readfile($file_path);
} else {
    http_response_code(404);
    echo 'Archivo no encontrado';
} 