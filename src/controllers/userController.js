const userService = require('../services/userService');

class UserController {
  getWallet(req, res, next) {
    try {
      const data = userService.getWallet(req.user.id);
      res.json(data);
    } catch (error) {
      next(error);
    }
  }

  getLinks(req, res, next) {
    try {
      const links = userService.getLinks(req.user.company_id);
      res.json({ links });
    } catch (error) {
      next(error);
    }
  }

  getAnalytics(req, res, next) {
    try {
      const { linkId } = req.params;
      let { startDate, endDate, groupBy = 'day' } = req.query;
      
      if (!startDate || !endDate) {
        // Default: ultimi 7 giorni
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 6);
        startDate = start.toISOString().split('T')[0];
        endDate = end.toISOString().split('T')[0];
      }
      
      const analytics = userService.getAnalytics(
        parseInt(linkId), 
        req.user.company_id,
        startDate,
        endDate,
        groupBy
      );
      res.json(analytics);
    } catch (error) {
      next(error);
    }
  }

  getHeatmap(req, res, next) {
    try {
      const { linkId } = req.params;
      let { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 6);
        startDate = start.toISOString().split('T')[0];
        endDate = end.toISOString().split('T')[0];
      }
      
      const heatmap = userService.getHeatmap(
        parseInt(linkId), 
        req.user.company_id,
        startDate,
        endDate
      );
      res.json(heatmap);
    } catch (error) {
      next(error);
    }
  }

  getGeostats(req, res, next) {
    // TODO: implementare geostats
    res.json([]);
  }

  processPayment(req, res, next) {
    try {
      const { customer_id, amount, description } = req.body;
      const result = userService.processPayment(customer_id, req.user.id, amount, description);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
