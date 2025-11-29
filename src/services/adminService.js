const userRepository = require('../repositories/userRepository');
const linkRepository = require('../repositories/linkRepository');
const companyRepository = require('../repositories/companyRepository');
const selectorRepository = require('../repositories/selectorRepository');
const keychainRepository = require('../repositories/keychainRepository');
const { generateAndSaveQR } = require('../utils/qrGenerator');
const bcrypt = require('bcryptjs');

class AdminService {
  getStats() {
    // TODO: implementare statistiche aggregate
    return { status: 'active' };
  }

  getLinks() {
    return linkRepository.findAll();
  }

  getLinksWithQr() {
    return linkRepository.findAllWithQr();
  }

  createLink(linkData, createdBy) {
    return linkRepository.create({
      ...linkData,
      created_by: createdBy
    });
  }

  getUsers() {
    return userRepository.getAll();
  }

  async createUser(userData) {
    const { password, ...rest } = userData;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    return userRepository.create({
      ...rest,
      password: hashedPassword
    });
  }

  deleteUser(userId, currentUserId) {
    if (userId === currentUserId) {
      throw new Error('Non puoi eliminare il tuo stesso account');
    }
    userRepository.delete(userId);
  }

  getCompanies() {
    return companyRepository.findAll();
  }

  createCompany(companyData) {
    return companyRepository.create(companyData);
  }

  getSelectors() {
    return selectorRepository.findAll();
  }

  createSelector(selectorData, createdBy) {
    return selectorRepository.create({
      ...selectorData,
      created_by: createdBy
    });
  }

  updateSelector(selectorId, selectorData) {
    return selectorRepository.update(selectorId, selectorData);
  }

  deleteSelector(selectorId) {
    selectorRepository.delete(selectorId);
  }

  async createKeychainQr(keychainData) {
    const { link_id, keychain_id, user_id } = keychainData;
    keychainRepository.create({
      user_id,
      link_id,
      keychain_number: keychain_id,
      data: '{}'
    });
    await generateAndSaveQR(keychain_id);
    return { message: 'QR Creato e associato' };
  }

  adjustBalance(userId, operation, amount) {
    const user = userRepository.findById(userId);
    if (!user) {
      throw new Error('Utente non trovato');
    }

    let newBalance = user.balance_tap || 0;
    if (operation === 'add') {
      newBalance += amount;
    } else if (operation === 'subtract') {
      newBalance -= amount;
    } else if (operation === 'set_zero') {
      newBalance = 0;
    } else {
      throw new Error('Operazione non valida');
    }

    userRepository.updateBalance(userId, newBalance);
    return { message: 'Saldo aggiornato' };
  }

  async generateQrCode(keychainId) {
    await generateAndSaveQR(keychainId);
    return { message: 'QR generated' };
  }

  updateUser(userId, userData) {
    return userRepository.update(userId, userData);
  }

  updateLink(linkId, linkData) {
    return linkRepository.update(linkId, linkData);
  }

  getAnalyticsSummary(linkId) {
    const db = require('../config/database');
    return db.prepare(`
      SELECT country, city, SUM(click_count) as total_clicks 
      FROM analytics 
      WHERE link_id = ? 
      GROUP BY country, city 
      ORDER BY total_clicks DESC
    `).all(linkId);
  }

  getAnalyticsDetail(linkId) {
    const db = require('../config/database');
    return db.prepare(`
      SELECT ip_address, country, city, user_agent, click_count, first_seen, last_seen, source
      FROM analytics 
      WHERE link_id = ? 
      ORDER BY last_seen DESC
    `).all(linkId);
  }

  resetTestData() {
    const db = require('../config/database');
    const { resetTestData } = require('../config/databaseInit');
    resetTestData(db);
    return { message: 'Reset dei dati di test eseguito con successo' };
  }
}

module.exports = new AdminService();

