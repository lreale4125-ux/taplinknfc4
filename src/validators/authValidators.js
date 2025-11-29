const { z } = require('zod');

const loginSchema = z.object({
  email: z.string().email('Email non valida'),
  password: z.string().min(1, 'Password richiesta')
});

const registerSchema = z.object({
  email: z.string().email('Email non valida'),
  username: z.string().min(3, 'Username deve essere almeno 3 caratteri'),
  password: z.string().min(8, 'Password deve essere almeno 8 caratteri')
});

module.exports = {
  loginSchema,
  registerSchema
};

