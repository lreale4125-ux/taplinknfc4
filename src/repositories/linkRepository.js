const db = require('../config/database');

class LinkRepository {
  findAll() {
    return db.prepare(`
      SELECT l.*, c.name as company_name 
      FROM links l 
      LEFT JOIN companies c ON l.company_id = c.id 
      ORDER BY l.id DESC
    `).all();
  }

  findAllWithQr() {
    return db.prepare(`
      SELECT l.id, l.name, l.url, l.selector_id, c.name as company_name, s.name as selector_name,
             (CASE WHEN k.link_id IS NOT NULL THEN 1 ELSE 0 END) as has_qr_code, 
             k.keychain_number AS keychain_id 
      FROM links l 
      LEFT JOIN companies c ON l.company_id = c.id 
      LEFT JOIN selectors s ON l.selector_id = s.id
      LEFT JOIN keychains k ON l.id = k.link_id 
      GROUP BY l.id 
      ORDER BY l.id DESC
    `).all();
  }

  findByCompanyId(companyId) {
    return db.prepare(`
      SELECT l.id, l.name, l.url, 
             SUM(COALESCE(a.click_count, 0)) as total_clicks,
             SUM(CASE WHEN a.source = 'qr' THEN COALESCE(a.click_count, 0) ELSE 0 END) as qr_clicks,
             SUM(CASE WHEN a.source = 'nfc' THEN COALESCE(a.click_count, 0) ELSE 0 END) as nfc_clicks
      FROM links l 
      LEFT JOIN analytics a ON l.id = a.link_id 
      WHERE l.company_id = ? 
      GROUP BY l.id 
      ORDER BY total_clicks DESC
    `).all(companyId);
  }

  findById(id) {
    return db.prepare(`
      SELECT l.*, s.redirect_url as selector_url 
      FROM links l 
      LEFT JOIN selectors s ON l.selector_id = s.id 
      WHERE l.id = ?
    `).get(id);
  }

  findByCompanyAndId(linkId, companyId) {
    return db.prepare('SELECT id FROM links WHERE id = ? AND company_id = ?').get(linkId, companyId);
  }

  create(linkData) {
    const { name, url, description, company_id, created_by, selector_id } = linkData;
    const stmt = db.prepare(`
      INSERT INTO links (name, url, description, company_id, created_by, selector_id) 
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(name, url || null, description || null, company_id, created_by, selector_id || null);
    return { id: info.lastInsertRowid, ...linkData };
  }

  update(linkId, linkData) {
    const { name, url, description, company_id, selector_id } = linkData;
    db.prepare(`
      UPDATE links 
      SET name = ?, url = ?, description = ?, company_id = ?, selector_id = ?
      WHERE id = ?
    `).run(name, url || null, description || null, company_id, selector_id || null, linkId);
    return this.findById(linkId);
  }

  delete(id) {
    db.prepare('DELETE FROM links WHERE id = ?').run(id);
  }
}

module.exports = new LinkRepository();

