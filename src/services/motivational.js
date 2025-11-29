const db = require('../config/database');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const userRepository = require('../repositories/userRepository');

async function getQuoteOnly(req, res) {
  try {
    let username = 'Ospite';
    let keychainId = req.query.id || 'Ospite';
    
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const user = jwt.verify(token, JWT_SECRET);
        keychainId = user.id || keychainId;
        username = user.username || user.name || user.email || user.id || username;
      } catch (e) {
        // Token non valido, usa username di default
      }
    }
    
    const topic = req.query.topic || 'motivazione';
    
    // Analytics tracking
    try {
      db.prepare(`
        INSERT INTO motivational_analytics (keychain_id, topic, view_count)
        VALUES (?, ?, 1)
        ON CONFLICT(keychain_id, topic) DO UPDATE SET view_count = view_count + 1
      `).run(keychainId, topic);
    } catch (dbError) {
      console.error("Errore DB analytics:", dbError.message);
    }
    
    const quote = db.prepare(`
      SELECT phrase_text as quote, author 
      FROM motivational_phrases 
      WHERE category LIKE ? 
      ORDER BY RANDOM() 
      LIMIT 1
    `).get(`%${topic}%`);
    
    if (quote) {
      quote.quote = quote.quote.replace(/\[nome\]/gi, username);
      quote.quote = quote.quote.replace(/l'utente/gi, username);
      return res.json(quote);
    }
    
    res.json({ quote: "La motivazione è dentro di te.", author: "System" });
  } catch (error) {
    console.error('Error in getQuoteOnly:', error);
    res.status(500).json({ error: 'Errore interno del server' });
  }
}

async function updateUserNickname(req, res) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Token mancante' });
    }

    const user = jwt.verify(token, JWT_SECRET);
    const { nickname } = req.body;
    
    if (!nickname || nickname.trim().length < 3) {
      return res.status(400).json({ error: 'Nickname deve essere almeno 3 caratteri' });
    }

    // Usa il repository invece di accesso diretto
    const existingUser = userRepository.findById(user.id);
    if (!existingUser) {
      return res.status(404).json({ error: 'Utente non trovato' });
    }

    // Aggiorna username (qui potremmo creare un metodo update nel repository)
    db.prepare('UPDATE users SET username = ? WHERE id = ?').run(nickname.trim(), user.id);
    
    res.json({ success: true });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token non valido o scaduto' });
    }
    console.error('Error in updateUserNickname:', error);
    res.status(500).json({ error: 'Errore interno del server' });
  }
}

module.exports = { getQuoteOnly, updateUserNickname };
