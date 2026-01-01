// Configuración de la API
const isProduction = process.env.NODE_ENV === 'production';

const API_CONFIG = {
  baseUrl: isProduction ? 'https://ladivme.com/api' : 'http://localhost/ladivme/api',
  timeout: 30000, // 30 segundos
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  },
  uploadConfig: {
    maxFileSize: 20 * 1024 * 1024, // 20MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif'],
    maxFiles: 5
  }
};

// Validar la configuración
if (!API_CONFIG.baseUrl) {
  console.error('Error: API_URL no está configurada correctamente');
}

export default API_CONFIG; 