const db = require('../config/database');

class AnalyticsRepository {
  getStatsByLinkId(linkId) {
    return db.prepare('SELECT COUNT(*) as total FROM analytics WHERE link_id = ?').get(linkId);
  }

  getRecentActivity(linkId, limit = 10) {
    return db.prepare(`
      SELECT city, country, last_seen, device_type 
      FROM analytics 
      WHERE link_id = ? 
      ORDER BY last_seen DESC 
      LIMIT ?
    `).all(linkId, limit);
  }

  getRecentActivityWithDetails(linkId, limit = 10) {
    return db.prepare(`
      SELECT 
        city, country, last_seen, device_type,
        os_name, browser_name, source
      FROM analytics 
      WHERE link_id = ? 
      ORDER BY last_seen DESC 
      LIMIT ?
    `).all(linkId, limit);
  }

  getClicksOverTime(linkId, startDate, endDate, groupBy) {
    let dateFormat, groupByClause;
    
    if (groupBy === 'month') {
      dateFormat = "strftime('%Y-%m', last_seen)";
      groupByClause = "strftime('%Y-%m', last_seen)";
    } else if (groupBy === 'week') {
      dateFormat = "strftime('%Y-%W', last_seen)";
      groupByClause = "strftime('%Y-%W', last_seen)";
    } else { // day
      dateFormat = "date(last_seen)";
      groupByClause = "date(last_seen)";
    }

    return db.prepare(`
      SELECT 
        ${dateFormat} as time_group,
        SUM(click_count) as clicks
      FROM analytics
      WHERE link_id = ? 
        AND last_seen >= ? 
        AND last_seen <= ?
      GROUP BY ${groupByClause}
      ORDER BY time_group ASC
    `).all(linkId, startDate, endDate + ' 23:59:59');
  }

  getHeatmap(linkId, startDate, endDate) {
    return db.prepare(`
      SELECT 
        CAST(strftime('%H', last_seen) AS INTEGER) as hour_of_day,
        CAST(strftime('%w', last_seen) AS INTEGER) as day_of_week,
        SUM(click_count) as clicks
      FROM analytics
      WHERE link_id = ? 
        AND last_seen >= ? 
        AND last_seen <= ?
      GROUP BY hour_of_day, day_of_week
      ORDER BY day_of_week, hour_of_day
    `).all(linkId, startDate, endDate + ' 23:59:59');
  }

  create(analyticsData) {
    const { 
      link_id, keychain_id, ip_address, user_agent, 
      city, country, lat, lon, os_name, browser_name, 
      device_type, source, click_count, last_seen 
    } = analyticsData;
    
    // Usa ON CONFLICT per aggiornare se esiste già
    const stmt = db.prepare(`
      INSERT INTO analytics (
        link_id, keychain_id, ip_address, user_agent, 
        country, city, lat, lon, os_name, browser_name, 
        device_type, source, click_count, last_seen
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(link_id, ip_address, keychain_id, source) 
      DO UPDATE SET 
        click_count = click_count + 1, 
        last_seen = CURRENT_TIMESTAMP
    `);
    
    const info = stmt.run(
      link_id, keychain_id || null, ip_address || null, user_agent || null,
      country || null, city || null, lat || null, lon || null,
      os_name || null, browser_name || null,
      device_type || 'desktop', source || 'nfc',
      click_count || 1, last_seen || new Date().toISOString()
    );
    
    return { id: info.lastInsertRowid };
  }
}

module.exports = new AnalyticsRepository();

