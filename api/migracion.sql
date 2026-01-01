-- 1. Crear la nueva tabla imagenes_productos
CREATE TABLE IF NOT EXISTS imagenes_productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    ruta VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

-- 2. Crear índices para mejorar el rendimiento
CREATE INDEX idx_imagen_producto ON imagenes_productos(producto_id);

-- 3. Migrar los datos existentes
INSERT INTO imagenes_productos (producto_id, ruta)
SELECT id, imagen
FROM productos
WHERE imagen IS NOT NULL AND imagen != '';

-- 4. Verificar la migración
SELECT COUNT(*) as total_productos FROM productos;
SELECT COUNT(*) as total_imagenes FROM imagenes_productos;

-- 5. Eliminar la columna imagen de la tabla productos
ALTER TABLE productos DROP COLUMN imagen;

-- 6. Verificar que la migración fue exitosa
SELECT p.id, p.nombre, GROUP_CONCAT(ip.ruta) as imagenes
FROM productos p
LEFT JOIN imagenes_productos ip ON p.id = ip.producto_id
GROUP BY p.id;

-- Agregar campo video_link a la tabla productos
ALTER TABLE productos ADD COLUMN video_link VARCHAR(255) DEFAULT NULL; 