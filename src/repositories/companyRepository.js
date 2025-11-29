const db = require('../config/database');

class CompanyRepository {
  findAll() {
    return db.prepare('SELECT * FROM companies').all();
  }

  findById(id) {
    return db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
  }

  create(companyData) {
    const { name, description } = companyData;
    const stmt = db.prepare('INSERT INTO companies (name, description) VALUES (?, ?)');
    const info = stmt.run(name, description || null);
    return { id: info.lastInsertRowid, name, description };
  }

  delete(id) {
    db.prepare('DELETE FROM companies WHERE id = ?').run(id);
  }
}

module.exports = new CompanyRepository();

