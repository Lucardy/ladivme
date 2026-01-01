import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star } from '@phosphor-icons/react';
import './FeaturedProducts.css';
import API_CONFIG from '../../config';

const FeaturedProducts = () => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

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
      // Tomar solo los primeros 3 productos
      setProducts(data.slice(0, 3));
    } catch (error) {
      console.error('Error:', error);
      setError(error.message || 'Error al cargar los productos. Por favor, intente nuevamente.');
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const getProductImage = (product) => {
    if (product.imagenes && product.imagenes.length > 0) {
      const primeraImagen = product.imagenes[0];
      if (typeof primeraImagen === 'string') {
        if (primeraImagen.startsWith('http')) {
          return primeraImagen;
        }
        return process.env.NODE_ENV === 'production'
          ? `https://www.ladivme.com/${primeraImagen}`
          : `http://localhost/ladivme/${primeraImagen}`;
      }
    }
    return process.env.NODE_ENV === 'production'
      ? 'https://www.ladivme.com/uploads/no-image.png'
      : 'http://localhost/ladivme/uploads/no-image.png';
  };

  if (isLoading) {
    return (
      <section className="featured-products">
        <div className="featured-loading">
          <Star size={32} weight="fill" className="loading-icon" />
          <p>Cargando productos destacados...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="featured-products">
        <div className="featured-error">
          <Star size={32} weight="fill" className="error-icon" />
          <p>{error}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="featured-products">
      <div className="featured-header">
        <h2>✨ Productos Destacados ✨</h2>
        <p>Descubrí nuestra selección de productos más exclusivos</p>
      </div>

      <div className="featured-grid">
        {products.map(product => (
          <div key={product.id} className="featured-card">
            <div className="featured-image">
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
            </div>
            <div className="featured-info">
              <h3>{product.nombre}</h3>
              <p className="featured-price">${parseFloat(product.precio).toFixed(2)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="featured-actions">
        <Link to="/catalogo" className="view-all-button">
          Ver Catálogo Completo
          <Star size={24} weight="fill" />
        </Link>
      </div>
    </section>
  );
};

export default FeaturedProducts; 