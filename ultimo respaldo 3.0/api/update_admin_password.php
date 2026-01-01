<?php
require_once 'db.php';

try {
    // Obtener el usuario admin
    $stmt = $conn->prepare("SELECT id, password FROM usuarios WHERE nombre = 'admin'");
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        echo "Usuario admin no encontrado\n";
        exit();
    }
    
    $user = $result->fetch_assoc();
    
    // Si la contraseña no está hasheada, actualizarla
    if (!password_verify('admin', $user['password'])) {
        $hashedPassword = password_hash('admin', PASSWORD_DEFAULT);
        $updateStmt = $conn->prepare("UPDATE usuarios SET password = ? WHERE id = ?");
        $updateStmt->bind_param("si", $hashedPassword, $user['id']);
        
        if ($updateStmt->execute()) {
            echo "Contraseña actualizada exitosamente\n";
        } else {
            echo "Error al actualizar la contraseña: " . $conn->error . "\n";
        }
    } else {
        echo "La contraseña ya está hasheada\n";
    }
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?> 