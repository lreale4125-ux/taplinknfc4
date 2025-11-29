const { z } = require('zod');

const createUserSchema = z.object({
  username: z.string().min(3, 'Username deve essere almeno 3 caratteri'),
  email: z.string().email('Email non valida'),
  password: z.string().min(8, 'Password deve essere almeno 8 caratteri'),
  company_id: z.number().int().positive().optional(),
  role: z.enum(['admin', 'user', 'motivazional']).default('user'),
  can_access_wallet: z.boolean().default(false),
  can_access_analytics: z.boolean().default(false),
  can_access_pos: z.boolean().default(false)
});

const createLinkSchema = z.object({
  name: z.string().min(1, 'Nome link richiesto'),
  url: z.string().url('URL non valido').optional().or(z.literal('')),
  description: z.string().optional(),
  company_id: z.number().int().positive('ID azienda richiesto'),
  selector_id: z.number().int().positive().optional()
});

const createCompanySchema = z.object({
  name: z.string().min(1, 'Nome azienda richiesto'),
  description: z.string().optional()
});

const createSelectorSchema = z.object({
  name: z.string().min(1, 'Nome selettore richiesto'),
  redirect_url: z.string().url('URL non valido').optional().or(z.literal('')),
  description: z.string().optional()
});

const updateSelectorSchema = z.object({
  name: z.string().min(1, 'Nome selettore richiesto'),
  redirect_url: z.string().url('URL non valido').optional().or(z.literal('')),
  description: z.string().optional()
});

const createKeychainQrSchema = z.object({
  link_id: z.number().int().positive('ID link richiesto'),
  keychain_id: z.string().min(1, 'ID keychain richiesto'),
  user_id: z.number().int().positive('ID utente richiesto')
});

const adjustBalanceSchema = z.object({
  user_id: z.number().int().positive('ID utente richiesto'),
  operation: z.enum(['add', 'subtract', 'set_zero'], {
    errorMap: () => ({ message: 'Operazione deve essere: add, subtract o set_zero' })
  }),
  amount: z.number().nonnegative('L\'importo deve essere positivo o zero').optional()
});

const updateUserSchema = z.object({
  username: z.string().min(3, 'Username deve essere almeno 3 caratteri'),
  email: z.string().email('Email non valida'),
  role: z.enum(['admin', 'user', 'motivazional']).default('user'),
  company_id: z.number().int().positive().nullable().optional(),
  can_access_wallet: z.boolean().default(true),
  can_access_analytics: z.boolean().default(false),
  can_access_pos: z.boolean().default(false)
});

const updateLinkSchema = z.object({
  name: z.string().min(1, 'Nome link richiesto'),
  url: z.string().url('URL non valido').nullable().optional().or(z.literal('')),
  description: z.string().max(500).nullable().optional(),
  company_id: z.number().int().positive('ID azienda richiesto'),
  selector_id: z.number().int().positive().nullable().optional()
});

module.exports = {
  createUserSchema,
  createLinkSchema,
  createCompanySchema,
  createSelectorSchema,
  updateSelectorSchema,
  createKeychainQrSchema,
  adjustBalanceSchema,
  updateUserSchema,
  updateLinkSchema
};

