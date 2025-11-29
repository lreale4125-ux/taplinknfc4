const adminService = require('../services/adminService');

class AdminController {
  getStats(req, res, next) {
    try {
      const stats = adminService.getStats();
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }

  getLinks(req, res, next) {
    try {
      const links = adminService.getLinks();
      res.json(links);
    } catch (error) {
      next(error);
    }
  }

  getLinksWithQr(req, res, next) {
    try {
      const links = adminService.getLinksWithQr();
      res.json(links);
    } catch (error) {
      next(error);
    }
  }

  createLink(req, res, next) {
    try {
      const link = adminService.createLink(req.body, req.user.id);
      res.status(201).json({ id: link.id, message: 'Link creato' });
    } catch (error) {
      next(error);
    }
  }

  getUsers(req, res, next) {
    try {
      const users = adminService.getUsers();
      res.json(users);
    } catch (error) {
      next(error);
    }
  }

  async createUser(req, res, next) {
    try {
      await adminService.createUser(req.body);
      res.status(201).json({ message: 'Utente creato' });
    } catch (error) {
      next(error);
    }
  }

  deleteUser(req, res, next) {
    try {
      adminService.deleteUser(parseInt(req.params.id), req.user.id);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  }

  getCompanies(req, res, next) {
    try {
      const companies = adminService.getCompanies();
      res.json(companies);
    } catch (error) {
      next(error);
    }
  }

  createCompany(req, res, next) {
    try {
      adminService.createCompany(req.body);
      res.status(201).json({ message: 'Azienda creata' });
    } catch (error) {
      next(error);
    }
  }

  getSelectors(req, res, next) {
    try {
      const selectors = adminService.getSelectors();
      res.json(selectors);
    } catch (error) {
      next(error);
    }
  }

  createSelector(req, res, next) {
    try {
      adminService.createSelector(req.body, req.user.id);
      res.json({ message: 'Selettore creato' });
    } catch (error) {
      next(error);
    }
  }

  updateSelector(req, res, next) {
    try {
      adminService.updateSelector(parseInt(req.params.id), req.body);
      res.json({ message: 'Selettore aggiornato' });
    } catch (error) {
      next(error);
    }
  }

  deleteSelector(req, res, next) {
    try {
      adminService.deleteSelector(parseInt(req.params.id));
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  }

  async createKeychainQr(req, res, next) {
    try {
      const result = await adminService.createKeychainQr(req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  adjustBalance(req, res, next) {
    try {
      const { user_id, operation, amount } = req.body;
      adminService.adjustBalance(user_id, operation, amount);
      res.json({ message: 'Saldo aggiornato' });
    } catch (error) {
      next(error);
    }
  }

  async generateQrCode(req, res, next) {
    try {
      const result = await adminService.generateQrCode(req.params.keychainId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  updateUser(req, res, next) {
    try {
      const user = adminService.updateUser(parseInt(req.params.id), req.body);
      res.json({ message: 'Utente aggiornato', user });
    } catch (error) {
      next(error);
    }
  }

  updateLink(req, res, next) {
    try {
      const link = adminService.updateLink(parseInt(req.params.id), req.body);
      res.json({ message: 'Link aggiornato', link });
    } catch (error) {
      next(error);
    }
  }

  getAnalyticsSummary(req, res, next) {
    try {
      const summary = adminService.getAnalyticsSummary(parseInt(req.params.linkId));
      res.json(summary);
    } catch (error) {
      next(error);
    }
  }

  getAnalyticsDetail(req, res, next) {
    try {
      const detail = adminService.getAnalyticsDetail(parseInt(req.params.linkId));
      res.json(detail);
    } catch (error) {
      next(error);
    }
  }

  resetTestData(req, res, next) {
    try {
      const result = adminService.resetTestData();
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AdminController();
