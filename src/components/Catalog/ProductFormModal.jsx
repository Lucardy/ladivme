import React, { useState, useEffect } from 'react';
import './ProductFormModal.css';
import API_CONFIG from '../../config';

const ProductFormModal = ({ product, onClose, onSave, isEditing }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    precio: '',
    categoria_id: '',
    descripcion: '',
    imagenes: [],
    video_link: ''
  });
  const [categorias, setCategorias] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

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
        setError('Error al cargar las categorías');
      }
    };

    fetchCategorias();

    if (product) {
      console.log('Producto recibido:', product); // Debug
      setFormData({
        nombre: product.nombre || '',
        precio: product.precio || '',
        categoria_id: product.categoria_id?.toString() || '',
        descripcion: product.descripcion || '',
        imagenes: product.imagenes || [],
        video_link: product.video_link || ''
      });
      
      // Asegurarse de que las imágenes existentes se muestren correctamente
      if (product.imagenes && product.imagenes.length > 0) {
        const imageUrls = product.imagenes.map(img => {
          if (typeof img === 'string') {
            // Asegurarse de que la ruta comience con 'uploads/'
            const ruta = img.startsWith('uploads/') ? img : `uploads/${img}`;
            return process.env.NODE_ENV === 'production'
              ? `https://www.ladivme.com/${ruta}`
              : `http://localhost/ladivme/${ruta}`;
          }
          return img;
        });
        setPreviewImages(imageUrls);
      }
    }
  }, [product]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (error) setError(null);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    
    // Validar número máximo de imágenes
    const totalImages = formData.imagenes.length + files.length;
    if (totalImages > 5) {
      setError('No puedes subir más de 5 imágenes en total');
      return;
    }

    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/gif'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB
      return isValidType && isValidSize;
    });

    if (validFiles.length !== files.length) {
      setError('Algunas imágenes no son válidas. Solo se permiten JPG, PNG y GIF de hasta 5MB');
      return;
    }

    // Crear URLs de previsualización para las nuevas imágenes
    const newPreviews = validFiles.map(file => URL.createObjectURL(file));

    // Actualizar el estado con las nuevas imágenes y previsualizaciones
    setFormData(prev => ({
      ...prev,
      imagenes: [...(prev.imagenes || []), ...validFiles]
    }));
    setPreviewImages(prev => [...prev, ...newPreviews]);
    setError(null);
  };

  const handleRemoveImage = (index) => {
    setFormData(prev => {
      const newImagenes = [...prev.imagenes];
      const removedImage = newImagenes[index];
      
      // Si es una URL de previsualización, revocarla
      if (removedImage instanceof File) {
        const previewUrl = previewImages[index];
        if (previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl);
        }
      }
      
      newImagenes.splice(index, 1);
      return {
        ...prev,
        imagenes: newImagenes
      };
    });

    setPreviewImages(prev => {
      const newPreviews = [...prev];
      newPreviews.splice(index, 1);
      return newPreviews;
    });
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Validar campos requeridos
      if (!formData.nombre.trim()) {
        setError('El nombre es requerido');
        return;
      }
      if (!formData.categoria_id) {
        setError('La categoría es requerida');
        return;
      }
      if (!formData.precio || formData.precio <= 0) {
        setError('El precio debe ser mayor a 0');
        return;
      }
      if (!formData.descripcion.trim()) {
        setError('La descripción es requerida');
        return;
      }

      // Validar que haya al menos una imagen al crear un nuevo producto
      if (!product && (!formData.imagenes || formData.imagenes.length === 0)) {
        setError('Debes subir al menos una imagen');
        return;
      }

      const formDataToSend = new FormData();
      formDataToSend.append('nombre', formData.nombre);
      formDataToSend.append('precio', formData.precio);
      formDataToSend.append('categoria_id', formData.categoria_id);
      formDataToSend.append('descripcion', formData.descripcion);
      formDataToSend.append('video_link', formData.video_link || '');

      // Agregar imágenes existentes que no han sido eliminadas
      if (product && formData.imagenes) {
        formData.imagenes.forEach((imagen, index) => {
          if (typeof imagen === 'string' && !imagen.startsWith('data:')) {
            // Asegurarse de que la ruta comience con 'uploads/'
            const ruta = imagen.startsWith('uploads/') ? imagen : `uploads/${imagen}`;
            formDataToSend.append('imagenes_existentes[]', ruta);
          }
        });
      }

      // Agregar nuevas imágenes
      if (formData.imagenes) {
        formData.imagenes.forEach((imagen, index) => {
          if (imagen instanceof File) {
            formDataToSend.append('imagenes[]', imagen);
          }
        });
      }

      // Debug
      console.log('Datos a enviar:', {
        nombre: formData.nombre,
        precio: formData.precio,
        categoria_id: formData.categoria_id,
        descripcion: formData.descripcion,
        video_link: formData.video_link,
        imagenes_existentes: formData.imagenes?.filter(img => typeof img === 'string' && !img.startsWith('data:')),
        nuevas_imagenes: formData.imagenes?.filter(img => img instanceof File)
      });

      const response = await onSave(formDataToSend);
      
      if (!response.success) {
        throw new Error(response.error || 'Error al guardar el producto');
      }

      // Actualizar las imágenes del producto si estamos editando
      if (product && response.data?.imagenes) {
        // Limpiar las URLs de previsualización anteriores
        previewImages.forEach(url => {
          if (url.startsWith('blob:')) {
            URL.revokeObjectURL(url);
          }
        });

        // Actualizar el estado con las nuevas imágenes
        setFormData(prev => ({
          ...prev,
          imagenes: response.data.imagenes
        }));
        
        // Actualizar las previsualizaciones
        const imageUrls = response.data.imagenes.map(img => {
          const ruta = img.startsWith('uploads/') ? img : `uploads/${img}`;
          return process.env.NODE_ENV === 'production'
            ? `https://www.ladivme.com/${ruta}`
            : `http://localhost/ladivme/${ruta}`;
        });
        setPreviewImages(imageUrls);
      }

      onClose();
    } catch (error) {
      console.error('Error al guardar:', error);
      setError(error.message || 'Error al guardar el producto');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>{isEditing ? 'Editar Producto' : 'Agregar Producto'}</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="nombre">Nombre *</label>
            <input
              type="text"
              id="nombre"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="Ingrese el nombre del producto"
              maxLength="100"
            />
          </div>

          <div className="form-group">
            <label htmlFor="precio">Precio *</label>
            <input
              type="number"
              id="precio"
              name="precio"
              value={formData.precio}
              onChange={handleChange}
              required
              min="0"
              step="1"
              disabled={isLoading}
              placeholder="Ingrese el precio del producto"
            />
          </div>

          <div className="form-group">
            <label htmlFor="categoria_id">Categoría *</label>
            <select
              id="categoria_id"
              name="categoria_id"
              value={formData.categoria_id}
              onChange={handleChange}
              required
              disabled={isLoading}
            >
              <option value="">Seleccione una categoría</option>
              {categorias.map(categoria => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="descripcion">Descripción *</label>
            <textarea
              id="descripcion"
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="Ingrese la descripción del producto"
              rows="4"
            />
          </div>

          <div className="form-group">
            <label htmlFor="video_link">Link del Video</label>
            <input
              type="url"
              id="video_link"
              name="video_link"
              value={formData.video_link}
              onChange={handleChange}
              disabled={isLoading}
              placeholder="Ingrese el link del video del producto"
            />
          </div>

          <div className="form-group">
            <label htmlFor="imagenes">Imágenes {!isEditing && '*'}</label>
            <div className="image-upload">
              <input
                type="file"
                id="imagenes"
                name="imagenes"
                onChange={handleImageChange}
                accept="image/*"
                disabled={isLoading}
                multiple
              />
              <label htmlFor="imagenes">
                <span>Haga clic para seleccionar imágenes (máximo 5)</span>
              </label>
              {previewImages.length > 0 && (
                <div className="image-preview-container">
                  {previewImages.map((preview, index) => (
                    <div key={index} className="image-preview-wrapper">
                      <div className="image-preview">
                        <img src={preview} alt={`Vista previa ${index + 1}`} />
                        <button
                          type="button"
                          className="remove-image"
                          onClick={() => handleRemoveImage(index)}
                          aria-label="Eliminar imagen"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              onClick={onClose} 
              disabled={isLoading}
              aria-label="Cancelar"
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              disabled={isLoading}
              aria-label={isLoading ? 'Guardando...' : 'Guardar producto'}
            >
              {isLoading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductFormModal; 