const db = require('../config/database');

class KeychainRepository {
  create(keychainData) {
    const { user_id, link_id, keychain_number, data } = keychainData;
    const stmt = db.prepare(`
      INSERT INTO keychains (user_id, link_id, keychain_number, data) 
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(user_id, link_id, keychain_number, data || '{}');
    return { id: info.lastInsertRowid };
  }

  findByLinkId(linkId) {
    return db.prepare('SELECT * FROM keychains WHERE link_id = ?').get(linkId);
  }

  findByKeychainNumber(keychainNumber) {
    return db.prepare('SELECT * FROM keychains WHERE keychain_number = ?').get(keychainNumber);
  }
}

module.exports = new KeychainRepository();

