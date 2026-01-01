import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Login.css';
import API_CONFIG from '../../config';

// Función para logging
const logDebug = (message, data = null) => {
  const logMessage = `${new Date().toISOString()} - ${message}`;
  if (data !== null) {
    console.log(logMessage, data);
  } else {
    console.log(logMessage);
  }
};

const Login = () => {
  const [formData, setFormData] = useState({
    nombre: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    logDebug('Componente Login montado');
    return () => {
      logDebug('Componente Login desmontado');
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    logDebug('Cambio en campo', { name, value });
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (error) {
      logDebug('Limpiando error al escribir');
      setError('');
    }
  };

  const validateForm = () => {
    logDebug('Validando formulario', formData);
    
    if (!formData.nombre.trim()) {
      logDebug('Error de validación: nombre vacío');
      setError('El nombre de usuario es requerido');
      return false;
    }
    if (!formData.password.trim()) {
      logDebug('Error de validación: contraseña vacía');
      setError('La contraseña es requerida');
      return false;
    }
    
    logDebug('Formulario válido');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    logDebug('Iniciando submit del formulario');
    setError('');

    if (!validateForm()) {
      logDebug('Submit cancelado: formulario inválido');
      return;
    }

    setIsLoading(true);
    logDebug('Estado de carga activado');

    try {
      logDebug('Preparando petición a la API', {
        url: `${API_CONFIG.baseUrl}/login.php`,
        method: 'POST',
        headers: API_CONFIG.headers,
        body: formData
      });

      const response = await fetch(`${API_CONFIG.baseUrl}/login.php`, {
        method: 'POST',
        headers: API_CONFIG.headers,
        body: JSON.stringify(formData)
      });

      logDebug('Respuesta recibida', {
        status: response.status,
        statusText: response.statusText
      });

      const data = await response.json();
      logDebug('Datos de respuesta', data);

      if (!response.ok) {
        throw new Error(data.error || `Error HTTP: ${response.status}`);
      }

      if (data.success) {
        logDebug('Login exitoso, procediendo a login y navegación');
        try {
          // Enviamos la estructura completa que espera el contexto
          const loginData = {
            success: true,
            user: data.user
          };
          logDebug('Intentando login con datos', loginData);
          await login(loginData);
          logDebug('Login exitoso en el contexto');
          
          const redirectPath = data.user.rol === 'admin' ? '/catalogo' : '/';
          logDebug('Redirigiendo a', redirectPath);
          navigate(redirectPath);
        } catch (loginError) {
          logDebug('Error en el proceso de login del contexto', {
            error: loginError,
            message: loginError.message,
            stack: loginError.stack
          });
          throw new Error('Error al procesar el login: ' + loginError.message);
        }
      } else {
        logDebug('Login fallido', data.error);
        setError(data.error || 'Error al iniciar sesión');
      }
    } catch (error) {
      logDebug('Error en el proceso de login', {
        message: error.message,
        stack: error.stack
      });
      setError(error.message || 'Error al conectar con el servidor. Por favor, intente nuevamente.');
    } finally {
      setIsLoading(false);
      logDebug('Estado de carga desactivado');
    }
  };

  return (
    <div className="login-container">
      <div className="login-form">
        <h2>Iniciar Sesión</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="nombre">Nombre de usuario:</label>
            <input
              type="text"
              id="nombre"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              required
              placeholder="Ingresa tu nombre de usuario"
              disabled={isLoading}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Contraseña:</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Ingresa tu contraseña"
              disabled={isLoading}
            />
          </div>
          <button 
            type="submit" 
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login; 