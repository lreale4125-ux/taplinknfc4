const analyticsRepository = require('../repositories/analyticsRepository');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

function recordClick(linkId, keychainId, req, source = 'nfc') {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.connection.remoteAddress || req.socket.remoteAddress;
    const geo = geoip.lookup(ip) || {};
    const userAgent = req.get('User-Agent') || '';
    const parser = new UAParser(userAgent);
    const result = parser.getResult();

    // Usa il repository invece di accesso diretto al DB
    analyticsRepository.create({
      link_id: linkId,
      keychain_id: keychainId,
      ip_address: ip,
      user_agent: userAgent,
      country: geo.country || null,
      city: geo.city || null,
      lat: geo.ll?.[0] || null,
      lon: geo.ll?.[1] || null,
      os_name: result.os?.name || null,
      browser_name: result.browser?.name || null,
      device_type: result.device?.type || 'desktop',
      source: source,
      click_count: 1,
      last_seen: new Date().toISOString()
    });
  } catch (e) {
    console.error('Analytics error:', e.message);
  }
}

module.exports = { recordClick };
