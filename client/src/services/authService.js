import api from './api';

export const authService = {
  async login(email, password) {
    return api.post('/api/auth/login', { email, password });
  },

  async register(email, username, password) {
    return api.post('/api/auth/register', { email, username, password });
  },

  async verifyToken() {
    return api.get('/api/auth/verify');
  },

  logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
  },

  getStoredUser() {
    const userData = localStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  },

  getToken() {
    return localStorage.getItem('authToken');
  },

  isAuthenticated() {
    return !!this.getToken();
  },
};

