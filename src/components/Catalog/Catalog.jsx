import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import './Catalog.css';
import ProductModal from './ProductModal';
import ProductFormModal from './ProductFormModal';
import CategoryFormModal from './CategoryFormModal';
import Notification from '../Notifications/Notification';
import API_CONFIG from '../../config';

const Catalog = () => {
  const { user, loading } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('todos');
  const [sortBy, setSortBy] = useState('relevancia');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  // Efecto para cargar datos iniciales
  useEffect(() => {
    fetchProducts();
    fetchCategorias();
  }, []);

  // Efecto para depuración
  useEffect(() => {
    const filteredProducts = Array.isArray(products) ? products.filter(product => {
      const matchesCategory = selectedCategory === 'todos' || 
        product.categoria_id === parseInt(selectedCategory);
      return matchesCategory;
    }) : [];

    console.log('Productos cargados:', products);
    console.log('Categorías cargadas:', categorias);
    console.log('Productos filtrados:', filteredProducts);
  }, [products, categorias, selectedCategory]);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch(`${API_CONFIG.baseUrl}/productos.php`, {
        method: 'GET',
        headers: API_CONFIG.headers
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error al cargar los productos: ${response.status}`);
      }

      const responseData = await response.json();
      if (!responseData.success) {
        throw new Error(responseData.error || 'Error desconocido al cargar los productos');
      }

      const data = responseData.data;
      if (!Array.isArray(data)) {
        console.error('Los datos recibidos no son un array:', data);
        setProducts([]);
        return;
      }
      setProducts(data);
    } catch (error) {
      console.error('Error:', error);
      setError(error.message || 'Error al cargar los productos. Por favor, intente nuevamente.');
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategorias = async () => {
    try {
      setError(null);
      const response = await fetch(`${API_CONFIG.baseUrl}/categorias.php`, {
        method: 'GET',
        headers: API_CONFIG.headers
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error al cargar las categorías: ${response.status}`);
      }

      const responseData = await response.json();
      if (!responseData.success) {
        throw new Error(responseData.error || 'Error desconocido al cargar las categorías');
      }

      const data = responseData.data;
      if (!Array.isArray(data)) {
        console.error('Los datos de categorías no son un array:', data);
        setCategorias([]);
        return;
      }
      setCategorias(data);
    } catch (error) {
      console.error('Error:', error);
      setError(error.message || 'Error al cargar las categorías. Por favor, intente nuevamente.');
      setCategorias([]);
    }
  };

  if (loading) {
    return <div>Cargando...</div>;
  }

  // Asegurarse de que products sea un array antes de usar filter
  const filteredProducts = Array.isArray(products) ? products.filter(product => {
    const matchesCategory = selectedCategory === 'todos' || 
      product.categoria_id.toString() === selectedCategory;
    return matchesCategory;
  }) : [];

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'precio-asc':
        return parseFloat(a.precio) - parseFloat(b.precio);
      case 'precio-desc':
        return parseFloat(b.precio) - parseFloat(a.precio);
      case 'nuevos':
        return b.id - a.id;
      default:
        return 0;
    }
  });

  const handleSaveProduct = async (formData) => {
    try {
      const method = editingProduct ? 'PUT' : 'POST';
      const url = editingProduct 
        ? `${API_CONFIG.baseUrl}/productos.php?id=${editingProduct.id}`
        : `${API_CONFIG.baseUrl}/productos.php`;

      const response = await fetch(url, {
        method,
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Error del servidor:', errorData);
        throw new Error('Error al guardar el producto');
      }

      const data = await response.json();
      console.log('Respuesta del servidor: ', data);

      if (!data.success) {
        throw new Error(data.error || 'Error al guardar el producto');
      }

      // Actualizar la lista de productos
      await fetchProducts();
      
      // Mostrar notificación de éxito
      setNotification({
        type: 'success',
        message: editingProduct ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente'
      });

      // Cerrar el modal y limpiar el producto en edición
      setShowAddProduct(false);
      setEditingProduct(null);

      return data;
    } catch (error) {
      console.error('Error al guardar:', error);
      setNotification({
        type: 'error',
        message: error.message || 'Error al guardar el producto'
      });
      throw error;
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowAddProduct(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setShowAddProduct(true);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        setIsSaving(true);
        setError(null);
        
        const response = await fetch(`${API_CONFIG.baseUrl}/productos.php?id=${productId}`, {
          method: 'DELETE'
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Error al eliminar el producto');
        }

        await fetchProducts();
        setNotification({
          message: 'Producto eliminado exitosamente',
          type: 'success'
        });
      } catch (error) {
        console.error('Error:', error);
        setError(error.message);
        setNotification({
          message: 'Error al eliminar el producto',
          type: 'error'
        });
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleProductClick = (product) => {
    setSelectedProduct(product);
  };

  const handleCloseModal = () => {
    setSelectedProduct(null);
  };

  const sortOptions = [
    { id: 'relevancia', name: 'Relevancia' },
    { id: 'precio-asc', name: 'Precio: Menor a Mayor' },
    { id: 'precio-desc', name: 'Precio: Mayor a Menor' },
    { id: 'nuevos', name: 'Más nuevos' }
  ];

  const handleAddCategory = () => {
    setEditingCategory(null);
    setShowCategoryModal(true);
  };

  const handleEditCategory = (category) => {
    setEditingCategory(category);
    setShowCategoryModal(true);
  };

  const handleCategorySave = async (categoryData) => {
    try {
      setIsSaving(true);
      setError(null);
      
      const url = categoryData.id 
        ? `${API_CONFIG.baseUrl}/categorias.php?id=${categoryData.id}`
        : `${API_CONFIG.baseUrl}/categorias.php`;

      const response = await fetch(url, {
        method: categoryData.id ? 'PUT' : 'POST',
        headers: API_CONFIG.headers,
        body: JSON.stringify(categoryData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al guardar la categoría');
      }

      const result = await response.json();
      if (result.success) {
        await fetchCategorias();
        setShowCategoryModal(false);
        setEditingCategory(null);
        setNotification({
          message: categoryData.id ? 'Categoría actualizada exitosamente' : 'Categoría agregada exitosamente',
          type: 'success'
        });
      }
    } catch (error) {
      console.error('Error:', error);
      setError(error.message);
      setNotification({
        message: 'Error al guardar la categoría',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getProductImage = (product) => {
    if (product.imagenes && product.imagenes.length > 0) {
      const primeraImagen = product.imagenes[0];
      if (typeof primeraImagen === 'string') {
        if (primeraImagen.startsWith('http')) {
          return primeraImagen;
        }
        // La ruta ya viene con 'uploads/' desde el backend
        return process.env.NODE_ENV === 'production'
          ? `https://www.ladivme.com/${primeraImagen}`
          : `http://localhost/ladivme/${primeraImagen}`;
      }
    }
    return process.env.NODE_ENV === 'production'
      ? 'https://www.ladivme.com/uploads/no-image.png'
      : 'http://localhost/ladivme/uploads/no-image.png';
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta categoría?')) {
      try {
        setIsSaving(true);
        setError(null);
        
        const response = await fetch(`${API_CONFIG.baseUrl}/categorias.php?id=${categoryId}`, {
          method: 'DELETE'
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Error al eliminar la categoría');
        }

        await fetchCategorias();
        setNotification({
          message: 'Categoría eliminada exitosamente',
          type: 'success'
        });
      } catch (error) {
        console.error('Error:', error);
        setError(error.message);
        setNotification({
          message: 'Error al eliminar la categoría',
          type: 'error'
        });
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <section className="catalog" id="catalog">
      <div className="catalog-wrapper">
        <div className="catalog-header">
          <h1>Nuestro Catálogo</h1>
          <p>Descubre nuestra selección de productos exclusivos</p>
          {user && user.rol === 'admin' && (
            <div className="admin-actions">
              <button 
                className="admin-button"
                onClick={handleAddProduct}
              >
                Agregar Producto
              </button>
              <button 
                className="admin-button"
                onClick={handleAddCategory}
              >
                Gestionar Categorías
              </button>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="loading-message">Cargando productos...</div>
        ) : (
          <div className="catalog-content">
            <div className="filters-sidebar">
              <div className="filter-section">
                <h3>Categorías</h3>
                <div className="category-list">
                  <button
                    className={`category-button ${selectedCategory === 'todos' ? 'active' : ''}`}
                    onClick={() => setSelectedCategory('todos')}
                  >
                    Todos los productos
                  </button>
                  {categorias.map(categoria => (
                    <div key={categoria.id} className="category-item">
                    <button
                      className={`category-button ${selectedCategory === categoria.id.toString() ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(categoria.id.toString())}
                    >
                      {categoria.nombre}
                    </button>
                      {user && user.rol === 'admin' && (
                        <div className="category-actions">
                          <button
                            className="delete-category-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCategory(categoria.id);
                            }}
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="products-section">
              <div className="products-header">
                <div className="products-count">
                  Mostrando {sortedProducts.length} productos
                </div>
                <div className="sort-options">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="sort-select"
                  >
                    {sortOptions.map(option => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="products-grid">
                {sortedProducts.length > 0 ? (
                  sortedProducts.map(product => (
                    <div 
                      key={product.id} 
                      className="product-card"
                      onClick={() => handleProductClick(product)}
                    >
                      <img 
                        src={getProductImage(product)} 
                        alt={product.nombre}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = process.env.NODE_ENV === 'production'
                            ? 'https://www.ladivme.com/uploads/no-image.png'
                            : 'http://localhost/ladivme/uploads/no-image.png';
                        }}
                      />
                      <div className="product-info">
                        <h3>{product.nombre}</h3>
                        <p className="product-price">{formatPrice(product.precio)}</p>
                        {user && user.rol === 'admin' && (
                          <div className="admin-actions">
                            <button 
                              className="edit-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditProduct(product);
                              }}
                            >
                              Editar
                            </button>
                            <button 
                              className="delete-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProduct(product.id);
                              }}
                            >
                              Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-products">
                    No se encontraron productos
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="catalog-decoration">
        <div className="circle circle-1"></div>
        <div className="circle circle-2"></div>
        <div className="circle circle-3"></div>
      </div>

      {selectedProduct && (
        <ProductModal 
          product={selectedProduct} 
          onClose={handleCloseModal}
          isAdmin={user && user.rol === 'admin'}
          onEdit={handleEditProduct}
          onDelete={handleDeleteProduct}
        />
      )}

      {showAddProduct && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => {
            setShowAddProduct(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
          API_URL={API_CONFIG.baseUrl}
          isEditing={Boolean(editingProduct)}
        />
      )}

      {showCategoryModal && (
        <CategoryFormModal
          category={editingCategory}
          onClose={() => {
            setShowCategoryModal(false);
            setEditingCategory(null);
          }}
          onSave={handleCategorySave}
          API_URL={API_CONFIG.baseUrl}
        />
      )}

      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
    </section>
  );
};

export default Catalog; 