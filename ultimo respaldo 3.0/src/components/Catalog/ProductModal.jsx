import React, { useState, useEffect } from 'react';
import './ProductModal.css';
import API_CONFIG from '../../config';

const ProductModal = ({ product, onClose, isAdmin, onEdit, onDelete }) => {
  const [whatsappNumber, setWhatsappNumber] = useState('5491234567890');
  const [imageError, setImageError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [categorias, setCategorias] = useState([]);

  // Efecto para bloquear el scroll del fondo cuando el modal está abierto
  useEffect(() => {
    // Guardar el estado original del overflow
    const originalStyle = window.getComputedStyle(document.body).overflow;
    
    // Bloquear el scroll
    document.body.style.overflow = 'hidden';
    
    // Restaurar el scroll cuando el componente se desmonte
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch(`${API_CONFIG.baseUrl}/config.php?config=true`, {
          headers: {
            'Accept': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`Error al cargar la configuración: ${response.status}`);
        }

        const text = await response.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (error) {
          console.error('Error al parsear la respuesta:', text);
          throw new Error('Error al procesar la respuesta del servidor');
        }

        if (data.whatsapp) {
          setWhatsappNumber(data.whatsapp);
        }
      } catch (error) {
        console.error('Error al cargar la configuración:', error);
      }
    };

    loadConfig();
  }, []);

  // Efecto para cargar las categorías
  useEffect(() => {
    const fetchCategorias = async () => {
      try {
        const response = await fetch(`${API_CONFIG.baseUrl}/categorias.php`);
        if (!response.ok) {
          throw new Error('Error al cargar las categorías');
        }
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          setCategorias(data.data);
        }
      } catch (error) {
        console.error('Error al cargar categorías:', error);
      }
    };

    fetchCategorias();
  }, []);

  if (!product) return null;

  const getProductImage = (imagePath) => {
    if (!imagePath) {
      return process.env.NODE_ENV === 'production'
        ? 'https://www.ladivme.com/uploads/no-image.png'
        : 'http://localhost/ladivme/uploads/no-image.png';
    }
    if (typeof imagePath === 'string') {
      if (imagePath.startsWith('http')) {
        return imagePath;
      }
      // La ruta ya viene con 'uploads/' desde el backend
      return process.env.NODE_ENV === 'production'
        ? `https://www.ladivme.com/${imagePath}`
        : `http://localhost/ladivme/${imagePath}`;
    }
    return process.env.NODE_ENV === 'production'
      ? 'https://www.ladivme.com/uploads/no-image.png'
      : 'http://localhost/ladivme/uploads/no-image.png';
  };

  const handleWhatsAppClick = () => {
    const message = `Hola, estoy interesado en el producto: ${product.nombre} ($${parseInt(product.precio)})`;
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === 0 ? product.imagenes.length - 1 : prevIndex - 1
    );
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === product.imagenes.length - 1 ? 0 : prevIndex + 1
    );
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  // Función para obtener el nombre de la categoría
  const getCategoriaNombre = () => {
    if (!product.categoria_id) return 'Sin categoría';
    const categoria = categorias.find(cat => cat.id === product.categoria_id);
    return categoria ? categoria.nombre : 'Sin categoría';
  };

  return (
    <div className="product-modal-overlay" onClick={onClose}>
      <div className="product-modal-content" onClick={e => e.stopPropagation()}>
        <button className="close-button" onClick={onClose} aria-label="Cerrar modal">
          ×
        </button>
        <div className="modal-product">
          <div className="modal-image">
            {imageError ? (
              <div className="image-error">
                <span>Imagen no disponible</span>
              </div>
            ) : (
              <>
                <img 
                  src={getProductImage(product.imagenes[currentImageIndex])} 
                  alt={product.nombre} 
                  onError={handleImageError}
                  loading="lazy"
                />
                {product.imagenes && product.imagenes.length > 1 && (
                  <>
                    <button 
                      className="image-nav-button prev-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevImage();
                      }}
                      aria-label="Imagen anterior"
                    >
                      <i className="fas fa-chevron-left"></i>
                    </button>
                    <button 
                      className="image-nav-button next-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextImage();
                      }}
                      aria-label="Siguiente imagen"
                    >
                      <i className="fas fa-chevron-right"></i>
                    </button>
                    <div className="image-counter">
                      {currentImageIndex + 1} / {product.imagenes.length}
                    </div>
                  </>
                )}
              </>
            )}
            {product.isNew && <span className="new-badge">Nuevo</span>}
          </div>
          <div className="modal-info">
            <h2>{product.nombre || 'Producto sin nombre'}</h2>
            <p className="modal-price">
              {formatPrice(product.precio || 0)}
            </p>
            <div className="product-details">
              <h3>Detalles del producto</h3>
              <ul>
                <li>Categoría: {getCategoriaNombre()}</li>
                {product.stock !== undefined && (
                  <li>Stock disponible: {product.stock}</li>
                )}
                {product.video_link && (
                  <li>
                    <strong>Video del producto:</strong>{' '}
                    <a 
                      href={product.video_link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="video-link"
                    >
                      Ver video
                    </a>
                  </li>
                )}
                <li className="product-description">
                  <strong>Descripción:</strong> {product.descripcion || 'Sin descripción disponible'}
                </li>
              </ul>
            </div>
            <div className="modal-actions">
              <button 
                className="whatsapp-button"
                onClick={handleWhatsAppClick}
                aria-label="Consultar por WhatsApp"
              >
                <i className="fab fa-whatsapp"></i>
                Consultar por WhatsApp
              </button>
            </div>
            {isAdmin && (
              <div className="admin-actions">
                <button 
                  className="edit-button"
                  onClick={() => onEdit(product)}
                  aria-label="Editar producto"
                >
                  Editar
                </button>
                <button 
                  className="delete-button"
                  onClick={() => onDelete(product.id)}
                  aria-label="Eliminar producto"
                >
                  Eliminar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductModal; 