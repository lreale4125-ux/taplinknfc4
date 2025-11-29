const db = require('../config/database');

class SelectorRepository {
  findAll() {
    return db.prepare('SELECT * FROM selectors').all();
  }

  findById(id) {
    return db.prepare('SELECT * FROM selectors WHERE id = ?').get(id);
  }

  create(selectorData) {
    const { name, redirect_url, description, created_by } = selectorData;
    const stmt = db.prepare(`
      INSERT INTO selectors (name, redirect_url, description, created_by) 
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(name, redirect_url || null, description || null, created_by);
    return { id: info.lastInsertRowid, ...selectorData };
  }

  update(id, selectorData) {
    const { name, redirect_url, description } = selectorData;
    db.prepare('UPDATE selectors SET name=?, redirect_url=?, description=? WHERE id=?')
      .run(name, redirect_url, description, id);
  }

  delete(id) {
    db.prepare('DELETE FROM selectors WHERE id=?').run(id);
  }
}

module.exports = new SelectorRepository();

