const linkRepository = require('../repositories/linkRepository');
const keychainRepository = require('../repositories/keychainRepository');
const { recordClick } = require('../utils/analytics');

class RedirectController {
  handleLinkRedirect(req, res, next) {
    try {
      const { linkId } = req.params;
      const link = linkRepository.findById(parseInt(linkId));
      
      if (!link) {
        return res.status(404).send('Link non trovato');
      }

      // Se c'è un selector, usa il suo redirect_url, altrimenti usa l'url del link
      const finalUrl = link.selector_id && link.selector_url 
        ? link.selector_url 
        : link.url;

      if (!finalUrl) {
        return res.status(404).send('URL non configurato');
      }

      recordClick(linkId, null, req, 'direct');
      res.redirect(finalUrl);
    } catch (error) {
      next(error);
    }
  }

  handleKeychainRedirect(req, res, next) {
    try {
      const { identifier } = req.params;
      const source = req.query.source === 'qr' ? 'qr' : 'nfc';
      
      // Cerca keychain per identifier
      let keychain = keychainRepository.findByKeychainNumber(identifier);
      
      // Fallback per QA
      if (!keychain) {
        keychain = keychainRepository.findByKeychainNumber('QA' + identifier);
      }

      if (!keychain) {
        return res.status(404).send('Keychain non trovato');
      }

      const link = linkRepository.findById(keychain.link_id);
      if (!link) {
        return res.status(404).send('Link non associato');
      }

      const finalUrl = link.selector_id && link.selector_url 
        ? link.selector_url 
        : link.url;

      if (!finalUrl) {
        return res.status(404).send('URL non configurato');
      }

      recordClick(keychain.link_id, keychain.id, req, source);
      res.redirect(finalUrl);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RedirectController();
