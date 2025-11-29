// Middleware per validazione con Zod
const validate = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error.errors) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return res.status(400).json({ 
          error: 'Errore di validazione',
          details: errors
        });
      }
      return res.status(400).json({ error: error.message });
    }
  };
};

module.exports = { validate };

