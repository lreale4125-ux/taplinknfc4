const userRepository = require('../repositories/userRepository');
const linkRepository = require('../repositories/linkRepository');
const analyticsRepository = require('../repositories/analyticsRepository');
const transactionRepository = require('../repositories/transactionRepository');
const db = require('../config/database');

class UserService {
  getWallet(userId) {
    return userRepository.getWalletData(userId);
  }

  getLinks(companyId) {
    if (!companyId) {
      throw new Error('Nessuna azienda associata');
    }
    return linkRepository.findByCompanyId(companyId);
  }

  getAnalytics(linkId, companyId, startDate, endDate, groupBy = 'day') {
    // Verifica che il link appartenga alla company
    const link = linkRepository.findByCompanyAndId(linkId, companyId);
    if (!link) {
      throw new Error('Accesso negato');
    }

    const stats = analyticsRepository.getStatsByLinkId(linkId);
    const recent = analyticsRepository.getRecentActivityWithDetails(linkId, 10);
    const clicksOverTime = analyticsRepository.getClicksOverTime(linkId, startDate, endDate, groupBy);

    return {
      total_clicks: stats.total,
      recent_activity: recent,
      clicks_over_time: clicksOverTime,
      geo_distribution: [] // TODO: implementare distribuzione geografica
    };
  }

  getHeatmap(linkId, companyId, startDate, endDate) {
    // Verifica che il link appartenga alla company
    const link = linkRepository.findByCompanyAndId(linkId, companyId);
    if (!link) {
      throw new Error('Accesso negato');
    }

    return analyticsRepository.getHeatmap(linkId, startDate, endDate);
  }

  processPayment(customerId, vendorId, amount, description) {
    const customer = userRepository.findById(customerId);
    if (!customer) {
      throw new Error('Cliente non trovato');
    }

    if (customer.balance_tap < amount) {
      throw new Error('Fondi insufficienti');
    }

    // Transazione atomica
    const txn = db.transaction(() => {
      // Decrementa saldo cliente
      const newCustomerBalance = customer.balance_tap - amount;
      userRepository.updateBalance(customerId, newCustomerBalance);
      
      // Incrementa saldo venditore
      const vendor = userRepository.findById(vendorId);
      const newVendorBalance = (vendor.balance_tap || 0) + amount;
      userRepository.updateBalance(vendorId, newVendorBalance);

      // Crea transazioni
      transactionRepository.create({
        user_id: customerId,
        tap_change: -amount,
        type: 'PAYMENT_SENT',
        description
      });

      transactionRepository.create({
        user_id: vendorId,
        tap_change: amount,
        type: 'PAYMENT_RECEIVED',
        description
      });
    });

    try {
      txn();
      return { success: true, message: 'Pagamento avvenuto' };
    } catch (error) {
      throw new Error(`Errore durante il pagamento: ${error.message}`);
    }
  }
}

module.exports = new UserService();

