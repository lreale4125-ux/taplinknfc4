const fetch = require('node-fetch');
const authService = require('./authService');
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CORS_ORIGIN } = require('../config/env');

class GoogleAuthService {
  getAuthUrl() {
    const redirectUri = `${CORS_ORIGIN}/api/auth/google/callback`;
    const scope = 'email profile';
    return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;
  }

  async exchangeCodeForToken(code) {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${CORS_ORIGIN}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      throw new Error('Token exchange failed');
    }

    return tokenData.access_token;
  }

  async getUserInfo(accessToken) {
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!userRes.ok) {
      throw new Error('Failed to fetch user info');
    }

    return userRes.json();
  }

  async handleCallback(code) {
    try {
      const accessToken = await this.exchangeCodeForToken(code);
      if (!accessToken) {
        throw new Error('Failed to exchange code for token');
      }
      
      const googleUser = await this.getUserInfo(accessToken);
      if (!googleUser || !googleUser.email) {
        throw new Error('Failed to get user info from Google');
      }
      
      const result = await authService.registerWithGoogle(googleUser);
      if (!result || !result.token || !result.user) {
        throw new Error('Failed to register/login user with Google');
      }
      
      return result;
    } catch (error) {
      console.error('GoogleAuthService.handleCallback error:', error);
      throw error;
    }
  }
}

module.exports = new GoogleAuthService();

