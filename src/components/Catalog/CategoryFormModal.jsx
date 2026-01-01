import React, { useState, useEffect } from 'react';
import './CategoryFormModal.css';

const CategoryFormModal = ({ category, onClose, onSave, API_URL }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: ''
  });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (category) {
      setFormData({
        nombre: category.nombre,
        descripcion: category.descripcion
      });
    }
  }, [category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar error cuando el usuario comienza a escribir
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (!formData.nombre.trim()) {
      setError('El nombre de la categoría es requerido');
      return;
    }

    try {
      setIsLoading(true);
      await onSave(formData);
    } catch (error) {
      console.error('Error al guardar la categoría:', error);
      setError(error.message || 'Error al guardar la categoría');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!category) return;

    if (!window.confirm('¿Estás seguro de que deseas eliminar esta categoría?')) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(`${API_URL}/categorias.php?id=${category.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al eliminar la categoría');
      }

      onClose();
    } catch (error) {
      console.error('Error al eliminar la categoría:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>{category ? 'Editar Categoría' : 'Agregar Categoría'}</h2>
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
              placeholder="Ingrese el nombre de la categoría"
              maxLength="50"
            />
          </div>

          <div className="form-group">
            <label htmlFor="descripcion">Descripción</label>
            <textarea
              id="descripcion"
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              disabled={isLoading}
              placeholder="Ingrese una descripción para la categoría (opcional)"
              maxLength="200"
            />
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
            {category && (
              <button 
                type="button" 
                onClick={handleDelete} 
                disabled={isLoading}
                className="delete-button"
                aria-label="Eliminar categoría"
              >
                Eliminar
              </button>
            )}
            <button 
              type="submit" 
              disabled={isLoading}
              aria-label={isLoading ? 'Guardando...' : 'Guardar categoría'}
            >
              {isLoading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoryFormModal; 