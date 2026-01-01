import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

// Estructura esperada del usuario
const validateUserStructure = (userData) => {
  if (!userData) return false;
  
  // Validar tipos de datos
  const isValid = (
    typeof userData === 'object' &&
    typeof userData.id === 'number' &&
    typeof userData.nombre === 'string' &&
    typeof userData.email === 'string' &&
    typeof userData.rol === 'string' &&
    ['admin', 'usuario'].includes(userData.rol)
  );

  // Validar que los campos no estén vacíos
  const hasValidValues = (
    userData.id > 0 &&
    userData.nombre.trim() !== '' &&
    userData.email.trim() !== '' &&
    userData.rol.trim() !== ''
  );

  return isValid && hasValidValues;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          try {
            const parsedUser = JSON.parse(storedUser);
            if (validateUserStructure(parsedUser)) {
              setUser(parsedUser);
            } else {
              console.warn('Estructura de usuario inválida en localStorage');
              localStorage.removeItem('user');
            }
          } catch (parseError) {
            console.error('Error al parsear usuario del localStorage:', parseError);
            localStorage.removeItem('user');
          }
        }
      } catch (error) {
        console.error('Error al inicializar la autenticación:', error);
        setError('Error al cargar la sesión del usuario');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (responseData) => {
    try {
      if (!responseData || typeof responseData !== 'object') {
        throw new Error('Respuesta inválida del servidor');
      }

      if (!responseData.success) {
        throw new Error(responseData.error || 'Error al iniciar sesión');
      }

      if (!responseData.user) {
        throw new Error('Datos de usuario no proporcionados');
      }

      if (!validateUserStructure(responseData.user)) {
        throw new Error('Estructura de usuario inválida');
      }

      // Guardar datos en localStorage
      localStorage.setItem('user', JSON.stringify(responseData.user));
      setUser(responseData.user);
      setError(null);
      return responseData.user;
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      setError(error.message);
      throw error;
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem('user');
      setUser(null);
      setError(null);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      setError('Error al cerrar sesión');
    }
  };

  const isAdmin = () => {
    return user?.rol === 'admin';
  };

  const isAuthenticated = () => {
    return !!user;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      error, 
      login, 
      logout, 
      isAdmin,
      isAuthenticated 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export default AuthContext; 