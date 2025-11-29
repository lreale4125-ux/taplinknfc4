const { z } = require('zod');

const paymentSchema = z.object({
  customer_id: z.number().int().positive('ID cliente non valido'),
  amount: z.number().positive('L\'importo deve essere positivo'),
  description: z.string().optional()
});

module.exports = {
  paymentSchema
};

