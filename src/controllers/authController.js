const authService = require('../services/authService');
const googleAuthService = require('../services/googleAuthService');
const { loginSchema, registerSchema } = require('../validators/authValidators');
const { validate } = require('../middleware/validation');
const { MOTIVATIONAL_URL, CORS_ORIGIN } = require('../config/env');

class AuthController {
  async login(req, res, next) {
    try {
      // Validazione già fatta dal middleware
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      
      let redirectUrl = null;
      if (result.user.role === 'motivazional') {
        redirectUrl = `${MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
      }

      res.json({ 
        success: true, 
        token: result.token, 
        user: result.user, 
        redirect: redirectUrl 
      });
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);
      const redirectUrl = `${MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
      
      res.status(201).json({ 
        success: true, 
        ...result, 
        redirect: redirectUrl 
      });
    } catch (error) {
      next(error);
    }
  }

  verifyToken(req, res, next) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({ error: 'Token mancante' });
      }

      const decoded = authService.verifyToken(token);
      res.json({ valid: true, user: decoded });
    } catch (error) {
      res.status(401).json({ valid: false, error: error.message });
    }
  }

  googleAuth(req, res) {
    const authUrl = googleAuthService.getAuthUrl();
    res.redirect(authUrl);
  }

  async googleAuthCallback(req, res, next) {
    try {
      const { code } = req.query;
      if (!code) {
        console.error('Google OAuth: No code provided');
        return res.redirect(`${MOTIVATIONAL_URL}?error=no_code`);
      }

      const result = await googleAuthService.handleCallback(code);
      
      if (!result || !result.token || !result.user) {
        console.error('Google OAuth: Invalid result from handleCallback', result);
        return res.redirect(`${MOTIVATIONAL_URL}?error=auth_failed`);
      }
      
      // Se l'utente viene da Google OAuth, reindirizza sempre a motivazional con token
      // La pagina motivazionale funziona anche come ospite, ma con token l'utente è autenticato
      const redirectUrl = `${MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
      console.log('Google OAuth: Redirecting to motivational with token');
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google auth error:', error);
      console.error('Error stack:', error.stack);
      // In caso di errore, reindirizza a motivazional come ospite (senza token)
      // L'utente potrà comunque usare la pagina ma come ospite
      res.redirect(`${MOTIVATIONAL_URL}?error=auth_failed`);
    }
  }
}

module.exports = new AuthController();
