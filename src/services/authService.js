const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { JWT_SECRET } = require('../config/env');

class AuthService {
  generateToken(user) {
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      company_id: user.company_id,
      can_access_wallet: user.can_access_wallet || 0,
      can_access_analytics: user.can_access_analytics || 0,
      can_access_pos: user.can_access_pos || 0
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
  }

  async login(email, password) {
    const user = userRepository.findByEmail(email);
    if (!user) {
      throw new Error('Credenziali non valide');
    }

    const passwordField = user.password_hash || user.password;
    if (!passwordField) {
      throw new Error('Usa il login social');
    }

    const isValid = await bcrypt.compare(password, passwordField);
    if (!isValid) {
      throw new Error('Credenziali non valide');
    }

    // Rimuovi dati sensibili prima di restituire
    const { password: _, password_hash: __, ...safeUser } = user;

    return {
      token: this.generateToken(user),
      user: safeUser
    };
  }

  async register(data) {
    const { email, username, password } = data;
    
    const existing = userRepository.findByEmailOrUsername(email, username);
    if (existing) {
      throw new Error('Utente già registrato');
    }

    const hashed = await bcrypt.hash(password, 10);
    const userData = {
      email,
      password: hashed,
      username,
      role: 'motivazional'
    };
    
    const newUser = userRepository.create(userData);
    const { password: _, ...safeUser } = newUser;
    
    return {
      token: this.generateToken(newUser),
      user: safeUser
    };
  }

  async registerWithGoogle(googleUser) {
    let user = userRepository.findByEmail(googleUser.email);
    
    if (!user) {
      const userData = {
        email: googleUser.email,
        password: '', // No password for social login
        username: googleUser.name || googleUser.email,
        role: 'motivazional'
      };
      user = userRepository.create(userData);
    }

    const { password: _, password_hash: __, ...safeUser } = user;
    return {
      token: this.generateToken(user),
      user: safeUser
    };
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error('Token non valido');
    }
  }
}

module.exports = new AuthService();
