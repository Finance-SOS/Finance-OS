import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Model } from 'mongoose';
import {
  UserModel,
  TransactionModel,
  IncomeModel,
  FolderModel,
  CategoryModel,
  BudgetModel,
  AccountModel,
  PreferenceModel,
  NoteModel,
  FuturePurchaseModel,
  SavingsGoalModel,
} from './models.js';
import {
  getOwnerEmail,
  isEmailAuthorized,
  isSingleOwnerMode,
  isValidEmail,
  hashResetCode,
  verifyResetCode,
  signAuthToken,
  isTokenVersionValid,
  type AuthTokenPayload,
} from './auth.js';
import { sendPasswordResetEmail } from './emailService.js';
import { seedInitialUserData } from './initialUserData.js';
import { migrateLegacyIncomes } from './incomes.js';
import { decryptField, encryptField } from './crypto.js';
import { maskEmail, safeLogError, safeLogSecurityEvent, safeLogWarn } from './logger.js';
import {
  MAX_BULK_ITEMS,
  MAX_PASSWORD_LEN,
  isRecurringSeriesId,
  isStrictObjectId,
  sanitizeAccountPayload,
  sanitizeAmount,
  sanitizeCategoryPayload,
  sanitizeFinancialEntry,
  sanitizeFolderName,
  sanitizeFuturePurchasePayload,
  sanitizeHexColor,
  sanitizeNotePayload,
  sanitizePreferencesPayload,
  sanitizeProfilePayload,
  sanitizeSavingsGoalPayload,
  validatePasswordStrength,
} from './validators.js';

export interface ServiceResponse<T = unknown> {
  status: number;
  body: T;
}

const BCRYPT_ROUNDS = 12;
const MAX_RESET_CODE_ATTEMPTS = 5;
const RESET_CODE_COOLDOWN_MS = 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
// Hash bcrypt válido (cost 12) usado para igualar o tempo de resposta quando o e-mail não existe (anti-timing enumeration)
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4I3uU8f9lP5dO2Z1B6H2x7v8c9K1q';

function stripLeanMeta<T extends Record<string, unknown>>(doc: T): Omit<T, '_id' | '__v'> & { id: string } {
  const { _id, __v, ...rest } = doc;
  return {
    ...rest,
    id: String(rest.id || _id || ''),
  } as Omit<T, '_id' | '__v'> & { id: string };
}

// ============================================================
// AUTH SERVICES
// ============================================================

export async function registerService(body: Record<string, unknown>): Promise<ServiceResponse> {
  if (isSingleOwnerMode()) {
    return {
      status: 403,
      body: { error: 'Cadastro de novos usuários desativado neste servidor.' },
    };
  }

  const rawEmail = body.email;
  const rawPassword = body.password;
  const rawName = body.name;
  const rememberMe = body.rememberMe;
  const acceptedTerms = body.acceptedTerms;
  const privacyPolicyVersion =
    typeof body.privacyPolicyVersion === 'string' && body.privacyPolicyVersion.trim()
      ? body.privacyPolicyVersion.trim().slice(0, 32)
      : '2026.10';

  if (!isValidEmail(rawEmail)) {
    return { status: 400, body: { error: 'Informe um endereço de e-mail válido.' } };
  }

  const pwdCheck = validatePasswordStrength(rawPassword);
  if (!pwdCheck.valid) {
    return { status: 400, body: { error: pwdCheck.error } };
  }

  if (acceptedTerms === false) {
    return {
      status: 400,
      body: { error: 'É necessário aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.' },
    };
  }

  const email = rawEmail.trim().toLowerCase();
  const cleanName = typeof rawName === 'string' ? rawName.trim().slice(0, 100) : '';

  const existing = await UserModel.findOne({ email }).select('_id').lean();
  if (existing) {
    return { status: 409, body: { error: 'Este e-mail já está cadastrado. Faça login ou recupere sua senha.' } };
  }

  const hashedPassword = await bcrypt.hash(rawPassword as string, BCRYPT_ROUNDS);
  let user;
  try {
    user = await UserModel.create({
      email,
      password: hashedPassword,
      name: cleanName || email.split('@')[0],
      tokenVersion: 0,
      failedLoginAttempts: 0,
      termsAcceptedAt: new Date(),
      privacyPolicyVersion,
    });
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return { status: 409, body: { error: 'Este e-mail já está cadastrado. Faça login ou recupere sua senha.' } };
    }
    throw err;
  }

  // Inicializa categorias, contas e preferências padrão para o novo usuário
  await seedInitialUserData(user._id.toString()).catch((seedErr) => {
    safeLogWarn('register', 'Falha ao semear dados iniciais do usuário', {
      userId: user._id.toString(),
      reason: seedErr instanceof Error ? seedErr.message : String(seedErr),
    });
  });

  safeLogSecurityEvent('auth.register_success', {
    userId: user._id.toString(),
    email: maskEmail(email),
    privacyPolicyVersion,
  });

  const expiresIn = rememberMe === false ? '12h' : '7d';
  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email, tokenVersion: user.tokenVersion ?? 0 },
    expiresIn
  );

  return {
    status: 201,
    body: {
      message: 'Conta criada com sucesso!',
      token,
      user: user.toJSON(),
    },
  };
}

export async function loginService(body: Record<string, unknown>): Promise<ServiceResponse> {
  if (isSingleOwnerMode() && !getOwnerEmail()) {
    return { status: 503, body: { error: 'Acesso bloqueado: OWNER_EMAIL não configurado no servidor.' } };
  }

  const rawEmail = body.email;
  const rawPassword = body.password;
  const rememberMe = body.rememberMe;

  if (typeof rawEmail !== 'string' || !rawEmail.trim() || typeof rawPassword !== 'string' || !rawPassword) {
    return { status: 400, body: { error: 'E-mail e senha são obrigatórios' } };
  }
  if (rawPassword.length > MAX_PASSWORD_LEN) {
    return { status: 400, body: { error: 'E-mail ou senha incorretos' } };
  }

  const email = rawEmail.trim().toLowerCase();
  if (!isEmailAuthorized(email)) {
    await bcrypt.compare(rawPassword, DUMMY_BCRYPT_HASH);
    return { status: 401, body: { error: 'E-mail ou senha incorretos' } };
  }

  const user = await UserModel.findOne({ email }).select(
    '+password +tokenVersion +failedLoginAttempts +lockUntil'
  );
  if (!user) {
    // Executa bcrypt dummy para mitigar enumeração de contas por tempo de resposta
    await bcrypt.compare(rawPassword, DUMMY_BCRYPT_HASH);
    safeLogSecurityEvent('auth.login_failed', { email: maskEmail(email), reason: 'not_found' });
    return { status: 401, body: { error: 'E-mail ou senha incorretos' } };
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const remainingMin = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    safeLogSecurityEvent('auth.account_locked', {
      userId: user._id.toString(),
      email: maskEmail(email),
      remainingMin,
    });
    return {
      status: 423,
      body: {
        error: `Conta temporariamente bloqueada após múltiplas tentativas inválidas. Tente novamente em ${remainingMin} minuto(s) ou redefina sua senha.`,
      },
    };
  }

  const isMatch = await bcrypt.compare(rawPassword, user.password);
  if (!isMatch) {
    const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;
    const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
    user.failedLoginAttempts = shouldLock ? 0 : nextAttempts;
    user.lockUntil = shouldLock ? new Date(Date.now() + LOGIN_LOCKOUT_MS) : undefined;
    await user.save();

    safeLogSecurityEvent(shouldLock ? 'auth.account_locked' : 'auth.login_failed', {
      userId: user._id.toString(),
      email: maskEmail(email),
      attempts: nextAttempts,
    });

    if (shouldLock) {
      return {
        status: 423,
        body: {
          error: 'Muitas tentativas inválidas. Por segurança, o login foi bloqueado por 15 minutos.',
        },
      };
    }

    return { status: 401, body: { error: 'E-mail ou senha incorretos' } };
  }

  if ((user.failedLoginAttempts ?? 0) > 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
  }

  const pref = await PreferenceModel.findOne({ userId: user._id.toString() }).lean();
  const maxHours = typeof pref?.maxSessionHours === 'number' && pref.maxSessionHours > 0
    ? Math.min(pref.maxSessionHours, 720)
    : 168;
  const expiresIn = rememberMe === false ? '12h' : (`${maxHours}h` as `${number}h`);

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email, tokenVersion: user.tokenVersion ?? 0 },
    expiresIn
  );
  safeLogSecurityEvent('auth.login_success', {
    userId: user._id.toString(),
    email: maskEmail(email),
  });
  return { status: 200, body: { token, user: user.toJSON() } };
}

export async function verifyUserService(payload: AuthTokenPayload): Promise<ServiceResponse> {
  if (!isStrictObjectId(payload.userId)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }
  const user = await UserModel.findById(payload.userId).select('+tokenVersion');
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }
  return { status: 200, body: { user: user.toJSON() } };
}

export async function updateProfileService(
  payload: AuthTokenPayload,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(payload.userId)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }
  const { data: updateData, error: validationErr } = sanitizeProfilePayload(body);
  if (validationErr || !updateData) {
    return { status: 400, body: { error: validationErr || 'Dados de perfil inválidos' } };
  }

  const existingUser = await UserModel.findById(payload.userId).select('+tokenVersion email');
  if (!existingUser || !isEmailAuthorized(existingUser.email) || !isTokenVersionValid(payload, existingUser.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const encryptedUpdate: Record<string, unknown> = { ...updateData };
  if (typeof encryptedUpdate.phone === 'string') {
    encryptedUpdate.phone = encryptField(encryptedUpdate.phone);
  }
  if (typeof encryptedUpdate.bio === 'string') {
    encryptedUpdate.bio = encryptField(encryptedUpdate.bio);
  }
  if (typeof encryptedUpdate.occupation === 'string') {
    encryptedUpdate.occupation = encryptField(encryptedUpdate.occupation);
  }

  const user = await UserModel.findByIdAndUpdate(
    payload.userId,
    { $set: encryptedUpdate },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) return { status: 404, body: { error: 'Usuário não encontrado' } };

  return {
    status: 200,
    body: {
      success: true,
      message: 'Perfil atualizado com sucesso!',
      user: user.toJSON(),
    },
  };
}

export async function changePasswordService(
  payload: AuthTokenPayload,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(payload.userId)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const currentPassword = body.currentPassword;
  const newPassword = body.newPassword;

  if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > MAX_PASSWORD_LEN) {
    return { status: 400, body: { error: 'Informe sua senha atual.' } };
  }

  const pwdCheck = validatePasswordStrength(newPassword);
  if (!pwdCheck.valid) {
    return { status: 400, body: { error: pwdCheck.error } };
  }

  if (currentPassword === newPassword) {
    return { status: 400, body: { error: 'A nova senha deve ser diferente da senha atual.' } };
  }

  const user = await UserModel.findById(payload.userId).select('+password +tokenVersion');
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    safeLogSecurityEvent('auth.login_failed', {
      userId: user._id.toString(),
      context: 'change_password',
    });
    return { status: 400, body: { error: 'A senha atual informada está incorreta.' } };
  }

  user.password = await bcrypt.hash(newPassword as string, BCRYPT_ROUNDS);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email, tokenVersion: user.tokenVersion },
    '7d'
  );

  safeLogSecurityEvent('auth.password_changed', { userId: user._id.toString() });

  return {
    status: 200,
    body: {
      message: 'Senha alterada com sucesso! Outras sessões ativas foram desconectadas.',
      token,
      user: user.toJSON(),
    },
  };
}

export async function logoutAllSessionsService(payload: AuthTokenPayload): Promise<ServiceResponse> {
  if (!isStrictObjectId(payload.userId)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const user = await UserModel.findById(payload.userId).select('+tokenVersion email');
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  safeLogSecurityEvent('auth.sessions_revoked', { userId: user._id.toString() });

  return {
    status: 200,
    body: { message: 'Todas as sessões ativas foram encerradas com segurança.' },
  };
}

/**
 * Exclusão definitiva da conta e de TODOS os dados pessoais e financeiros vinculados
 * ao usuário em todas as 11 coleções (LGPD Art. 18, VI).
 */
export async function deleteUserAccountService(
  payload: AuthTokenPayload,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(payload.userId)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const password = body.password;
  if (typeof password !== 'string' || !password || password.length > MAX_PASSWORD_LEN) {
    return { status: 400, body: { error: 'Informe sua senha atual para confirmar a exclusão definitiva da conta.' } };
  }

  const user = await UserModel.findById(payload.userId).select('+password +tokenVersion');
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return { status: 401, body: { error: 'Senha incorreta. A exclusão da conta foi cancelada.' } };
  }

  const userId = user._id.toString();

  await Promise.all([
    TransactionModel.deleteMany({ userId }),
    IncomeModel.deleteMany({ userId }),
    FolderModel.deleteMany({ userId }),
    CategoryModel.deleteMany({ userId }),
    AccountModel.deleteMany({ userId }),
    BudgetModel.deleteMany({ userId }),
    PreferenceModel.deleteMany({ userId }),
    NoteModel.deleteMany({ userId }),
    FuturePurchaseModel.deleteMany({ userId }),
    SavingsGoalModel.deleteMany({ userId }),
  ]);

  await UserModel.deleteOne({ _id: user._id });

  safeLogSecurityEvent('auth.account_deleted', {
    userId,
    email: maskEmail(user.email),
  });

  return {
    status: 200,
    body: {
      deleted: true,
      message: 'Sua conta e todos os dados associados foram excluídos permanentemente do banco de dados.',
    },
  };
}

export async function forgotPasswordService(body: Record<string, unknown>): Promise<ServiceResponse> {
  if (isSingleOwnerMode() && !getOwnerEmail()) {
    return { status: 503, body: { error: 'Acesso bloqueado: OWNER_EMAIL não configurado no servidor.' } };
  }

  const rawEmail = body.email;
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    return { status: 400, body: { error: 'O e-mail é obrigatório' } };
  }

  const email = rawEmail.trim().toLowerCase();
  const genericOk = {
    message: 'Se este e-mail estiver cadastrado, enviaremos um código de verificação em instantes. Verifique sua caixa de entrada e spam.',
    emailSent: true,
  };

  if (!isEmailAuthorized(email)) {
    return { status: 200, body: genericOk };
  }

  const user = await UserModel.findOne({ email }).select(
    '+resetCode +resetCodeExpires +resetCodeAttempts +resetCodeLastSentAt'
  );
  if (!user) {
    return { status: 200, body: genericOk };
  }

  // Cooldown anti-spam de 60s por conta
  if (user.resetCodeLastSentAt && Date.now() - user.resetCodeLastSentAt.getTime() < RESET_CODE_COOLDOWN_MS) {
    return {
      status: 429,
      body: { error: 'Aguarde 1 minuto antes de solicitar um novo código de recuperação.' },
    };
  }

  const resetCode = crypto.randomInt(100000, 1000000).toString();
  const prevCode = user.resetCode;
  const prevExpires = user.resetCodeExpires;
  const prevAttempts = user.resetCodeAttempts;
  const prevLastSent = user.resetCodeLastSentAt;

  user.resetCode = hashResetCode(resetCode, user._id.toString());
  user.resetCodeExpires = new Date(Date.now() + 15 * 60 * 1000);
  user.resetCodeAttempts = 0;
  user.resetCodeLastSentAt = new Date();
  await user.save();

  const emailResult = await sendPasswordResetEmail(email, resetCode);

  if (!emailResult.success) {
    // Reverte código pendente caso o envio falhe
    user.resetCode = prevCode;
    user.resetCodeExpires = prevExpires;
    user.resetCodeAttempts = prevAttempts;
    user.resetCodeLastSentAt = prevLastSent;
    await user.save().catch(() => {});

    safeLogError('forgot-password', emailResult.error || 'Email delivery failed');
    return {
      status: 502,
      body: {
        error: 'Não foi possível enviar o e-mail de recuperação no momento. Tente novamente em instantes.',
        emailSent: false,
      },
    };
  }

  // Usa a mesma mensagem neutra para não enumerar e-mails cadastrados
  return {
    status: 200,
    body: genericOk,
  };
}

export async function resetPasswordService(body: Record<string, unknown>): Promise<ServiceResponse> {
  if (isSingleOwnerMode() && !getOwnerEmail()) {
    return { status: 503, body: { error: 'Acesso bloqueado: OWNER_EMAIL não configurado no servidor.' } };
  }

  const rawEmail = body.email;
  const rawCode = body.code;
  const newPassword = body.newPassword;

  if (
    typeof rawEmail !== 'string' ||
    !rawEmail.trim() ||
    typeof rawCode !== 'string' ||
    !rawCode.trim() ||
    typeof newPassword !== 'string' ||
    !newPassword
  ) {
    return { status: 400, body: { error: 'E-mail, código e nova senha são obrigatórios' } };
  }

  const pwdCheck = validatePasswordStrength(newPassword);
  if (!pwdCheck.valid) {
    return { status: 400, body: { error: pwdCheck.error } };
  }

  const email = rawEmail.trim().toLowerCase();
  const code = rawCode.trim();
  const invalidCodeResponse: ServiceResponse = {
    status: 400,
    body: { error: 'Código de recuperação inválido ou expirado. Solicite um novo código se necessário.' },
  };

  if (!isEmailAuthorized(email)) {
    return invalidCodeResponse;
  }

  const user = await UserModel.findOne({ email }).select(
    '+resetCode +resetCodeExpires +resetCodeAttempts +tokenVersion'
  );
  if (!user || !user.resetCode || !user.resetCodeExpires) {
    return invalidCodeResponse;
  }

  if (new Date() > user.resetCodeExpires) {
    user.resetCode = undefined;
    user.resetCodeExpires = undefined;
    user.resetCodeAttempts = 0;
    await user.save();
    return invalidCodeResponse;
  }

  const attempts = user.resetCodeAttempts ?? 0;
  if (attempts >= MAX_RESET_CODE_ATTEMPTS) {
    user.resetCode = undefined;
    user.resetCodeExpires = undefined;
    user.resetCodeAttempts = 0;
    await user.save();
    return { status: 429, body: { error: 'Muitas tentativas incorretas. Solicite um novo código de recuperação.' } };
  }

  if (!verifyResetCode(code, user.resetCode, user._id.toString())) {
    const nextAttempts = attempts + 1;
    if (nextAttempts >= MAX_RESET_CODE_ATTEMPTS) {
      user.resetCode = undefined;
      user.resetCodeExpires = undefined;
      user.resetCodeAttempts = 0;
    } else {
      user.resetCodeAttempts = nextAttempts;
    }
    await user.save();
    return invalidCodeResponse;
  }

  // Revoga todos os JWTs emitidos anteriormente incrementando tokenVersion e limpa lockout de login
  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.resetCode = undefined;
  user.resetCodeExpires = undefined;
  user.resetCodeAttempts = 0;
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  safeLogSecurityEvent('auth.password_reset', {
    userId: user._id.toString(),
    email: maskEmail(email),
  });

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email, tokenVersion: user.tokenVersion },
    '7d'
  );
  return {
    status: 200,
    body: {
      message: 'Senha redefinida com sucesso!',
      token,
      user: user.toJSON(),
    },
  };
}

// ============================================================
// TRANSACTIONS & INCOMES SERVICES
// ============================================================

export async function listTransactionsService(userId: string): Promise<ServiceResponse> {
  const transactions = await TransactionModel.find({
    userId,
    type: { $ne: 'income' },
  })
    .sort({ date: -1 })
    .lean();

  const mapped = transactions.map((t) => ({
    ...stripLeanMeta(t as unknown as Record<string, unknown>),
    type: 'expense' as const,
  }));
  return { status: 200, body: mapped };
}

export async function createTransactionService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitized = sanitizeFinancialEntry(body, 'expense');
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

  const newTx = new TransactionModel({ ...sanitized.data, userId });
  const savedTx = await newTx.save();
  return { status: 201, body: savedTx.toJSON() };
}

export async function updateTransactionService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) {
    return { status: 400, body: { error: 'ID de transação inválido' } };
  }

  const sanitized = sanitizeFinancialEntry(body, 'expense', { partial: true });
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

  const updatedTx = await TransactionModel.findOneAndUpdate(
    { _id: id, userId, type: { $ne: 'income' } },
    { $set: sanitized.data },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updatedTx) {
    return { status: 404, body: { error: 'Transaction not found or unauthorized' } };
  }
  return { status: 200, body: updatedTx.toJSON() };
}

export async function deleteTransactionService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) {
    return { status: 400, body: { error: 'ID de transação inválido' } };
  }

  const txToDelete = await TransactionModel.findOne({ _id: id, userId, type: { $ne: 'income' } });
  if (!txToDelete) {
    return { status: 200, body: { message: 'Transaction already deleted' } };
  }

  await TransactionModel.findOneAndDelete({ _id: id, userId, type: { $ne: 'income' } });

  const rec = txToDelete.recurrence;
  if (isRecurringSeriesId(rec)) {
    await TransactionModel.deleteMany({ recurrence: rec, userId, type: { $ne: 'income' } });
    if (isStrictObjectId(rec)) {
      await TransactionModel.findOneAndDelete({ _id: rec, userId, type: { $ne: 'income' } });
    }
  } else {
    await TransactionModel.deleteMany({ recurrence: id, userId, type: { $ne: 'income' } });
  }

  return { status: 200, body: { message: 'Transaction and its series deleted successfully' } };
}

export async function bulkImportTransactionsService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawItems = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.items)
      ? ((body as Record<string, unknown>).items as unknown[])
      : [];

  if (rawItems.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por importação excedido.` } };
  }

  const validDocs: Record<string, unknown>[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (obj.type === 'income') continue;
    const sanitized = sanitizeFinancialEntry(obj, 'expense');
    if (!sanitized.error && sanitized.data) {
      validDocs.push({ ...sanitized.data, userId });
    }
  }

  if (validDocs.length > 0) {
    await TransactionModel.insertMany(validDocs, { ordered: false });
  }
  return { status: 201, body: { importedCount: validDocs.length } };
}

export async function bulkUpdateTransactionsService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
  if (ids.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por atualização em lote excedido.` } };
  }
  const validIds = ids.filter((id) => isStrictObjectId(id));
  const sanitized = sanitizeFinancialEntry(
    (body.updates as Record<string, unknown>) || {},
    'expense',
    { partial: true }
  );
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };
  if (validIds.length === 0) return { status: 200, body: { modifiedCount: 0 } };

  const result = await TransactionModel.updateMany(
    { _id: { $in: validIds }, userId, type: { $ne: 'income' } },
    { $set: sanitized.data }
  );
  return { status: 200, body: { modifiedCount: result.modifiedCount } };
}

export async function bulkDeleteTransactionsService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
  if (ids.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por exclusão em lote excedido.` } };
  }
  const validIds = ids.filter((id) => isStrictObjectId(id));
  if (validIds.length === 0) return { status: 200, body: { deletedCount: 0 } };

  const txs = await TransactionModel.find({
    _id: { $in: validIds },
    userId,
    type: { $ne: 'income' },
  }).lean();

  const seriesIds = new Set<string>();
  txs.forEach((tx) => {
    const rec = tx.recurrence;
    seriesIds.add(isRecurringSeriesId(rec) ? rec : tx._id.toString());
  });

  const seriesObjectIds = Array.from(seriesIds).filter((id) => isStrictObjectId(id));
  const resDel = await TransactionModel.deleteMany({
    userId,
    type: { $ne: 'income' },
    $or: [
      { _id: { $in: [...validIds, ...seriesObjectIds] } },
      { recurrence: { $in: Array.from(seriesIds) } },
    ],
  });
  return { status: 200, body: { deletedCount: resDel.deletedCount } };
}

// --- INCOMES ---

export async function listIncomesService(userId: string): Promise<ServiceResponse> {
  await migrateLegacyIncomes(userId);
  const incomes = await IncomeModel.find({ userId }).sort({ date: -1 }).lean();
  const mapped = incomes.map((inc) => ({
    ...stripLeanMeta(inc as unknown as Record<string, unknown>),
    type: 'income' as const,
  }));
  return { status: 200, body: mapped };
}

export async function createIncomeService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitized = sanitizeFinancialEntry(body, 'income');
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

  const newIncome = new IncomeModel({ ...sanitized.data, userId });
  const savedIncome = await newIncome.save();
  return { status: 201, body: savedIncome.toJSON() };
}

export async function updateIncomeService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) {
    return { status: 400, body: { error: 'ID de receita inválido' } };
  }

  const sanitized = sanitizeFinancialEntry(body, 'income', { partial: true });
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

  const updatedIncome = await IncomeModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: sanitized.data },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updatedIncome) {
    return { status: 404, body: { error: 'Income not found or unauthorized' } };
  }
  return { status: 200, body: updatedIncome.toJSON() };
}

export async function deleteIncomeService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) {
    return { status: 400, body: { error: 'ID de receita inválido' } };
  }

  const incomeToDelete = await IncomeModel.findOne({ _id: id, userId });
  if (!incomeToDelete) {
    return { status: 200, body: { message: 'Income already deleted' } };
  }

  await IncomeModel.findOneAndDelete({ _id: id, userId });

  const rec = incomeToDelete.recurrence;
  if (isRecurringSeriesId(rec)) {
    await IncomeModel.deleteMany({ recurrence: rec, userId });
    if (isStrictObjectId(rec)) {
      await IncomeModel.findOneAndDelete({ _id: rec, userId });
    }
  } else {
    await IncomeModel.deleteMany({ recurrence: id, userId });
  }

  return { status: 200, body: { message: 'Income and its series deleted successfully' } };
}

export async function bulkImportIncomesService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawItems = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.items)
      ? ((body as Record<string, unknown>).items as unknown[])
      : [];

  if (rawItems.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por importação excedido.` } };
  }

  const validDocs: Record<string, unknown>[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const sanitized = sanitizeFinancialEntry(item as Record<string, unknown>, 'income');
    if (!sanitized.error && sanitized.data) {
      validDocs.push({ ...sanitized.data, userId });
    }
  }
  if (validDocs.length > 0) {
    await IncomeModel.insertMany(validDocs, { ordered: false });
  }
  return { status: 201, body: { importedCount: validDocs.length } };
}

export async function bulkUpdateIncomesService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
  if (ids.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por atualização em lote excedido.` } };
  }
  const validIds = ids.filter((id) => isStrictObjectId(id));
  const sanitized = sanitizeFinancialEntry(
    (body.updates as Record<string, unknown>) || {},
    'income',
    { partial: true }
  );
  if (sanitized.error) return { status: 400, body: { error: sanitized.error } };
  if (validIds.length === 0) return { status: 200, body: { modifiedCount: 0 } };

  const result = await IncomeModel.updateMany(
    { _id: { $in: validIds }, userId },
    { $set: sanitized.data }
  );
  return { status: 200, body: { modifiedCount: result.modifiedCount } };
}

export async function bulkDeleteIncomesService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
  if (ids.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por exclusão em lote excedido.` } };
  }
  const validIds = ids.filter((id) => isStrictObjectId(id));
  if (validIds.length === 0) return { status: 200, body: { deletedCount: 0 } };

  const incs = await IncomeModel.find({
    _id: { $in: validIds },
    userId,
  }).lean();

  const seriesIds = new Set<string>();
  incs.forEach((inc) => {
    const rec = inc.recurrence;
    seriesIds.add(isRecurringSeriesId(rec) ? rec : inc._id.toString());
  });

  const seriesObjectIds = Array.from(seriesIds).filter((id) => isStrictObjectId(id));
  const resDel = await IncomeModel.deleteMany({
    userId,
    $or: [
      { _id: { $in: [...validIds, ...seriesObjectIds] } },
      { recurrence: { $in: Array.from(seriesIds) } },
    ],
  });
  return { status: 200, body: { deletedCount: resDel.deletedCount } };
}

// ============================================================
// FOLDERS SERVICES (race-free rename + color preservation)
// ============================================================

export async function listFoldersService(userId: string): Promise<ServiceResponse> {
  const [storedFolders, txGroups, incGroups] = await Promise.all([
    FolderModel.find({ userId }).sort({ name: 1 }).lean(),
    TransactionModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
    IncomeModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
  ]);

  const map = new Map<string, { id?: string; name: string; color: string }>();
  storedFolders.forEach((f) => {
    if (f.name?.trim()) {
      map.set(f.name.trim(), { id: f._id?.toString(), name: f.name.trim(), color: f.color || '#6366f1' });
    }
  });
  [...txGroups, ...incGroups].forEach((g) => {
    const clean = typeof g === 'string' ? g.trim() : '';
    if (clean && !map.has(clean)) {
      map.set(clean, { name: clean, color: '#6366f1' });
    }
  });

  return { status: 200, body: Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)) };
}

export async function createFolderService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const name = sanitizeFolderName(body.name);
  if (!name) return { status: 400, body: { error: 'Nome da pasta inválido' } };

  const color = sanitizeHexColor(body.color, '#6366f1');
  const folder = await FolderModel.findOneAndUpdate(
    { userId, name },
    { $set: { userId, name, color } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  return { status: 201, body: folder.toJSON() };
}

export async function renameFolderService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const oldName = sanitizeFolderName(body.oldName);
  const newName = sanitizeFolderName(body.newName);
  if (!oldName || !newName) {
    return { status: 400, body: { error: 'Informe o nome atual e o novo nome da pasta' } };
  }

  const incomingColor = typeof body.color === 'string' && body.color.trim()
    ? sanitizeHexColor(body.color, '#6366f1')
    : undefined;

  if (oldName === newName) {
    // Apenas atualização de cor ou no-op — nunca deletar o próprio registro!
    const existing = await FolderModel.findOne({ userId, name: oldName }).lean();
    const resolvedColor = incomingColor || existing?.color || '#6366f1';
    const updated = await FolderModel.findOneAndUpdate(
      { userId, name: oldName },
      { $set: { userId, name: oldName, color: resolvedColor } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    return { status: 200, body: { oldName, newName, folder: updated.toJSON(), message: 'Pasta atualizada com sucesso' } };
  }

  // Lê a cor atual antes de remover o registro antigo para preservá-la
  const previousFolder = await FolderModel.findOne({ userId, name: oldName }).lean();
  const preservedColor = incomingColor || previousFolder?.color || '#6366f1';

  await FolderModel.findOneAndUpdate(
    { userId, name: newName },
    { $set: { userId, name: newName, color: preservedColor } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  await Promise.all([
    FolderModel.findOneAndDelete({ userId, name: oldName }),
    TransactionModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
    IncomeModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
  ]);

  return { status: 200, body: { oldName, newName, message: 'Pasta renomeada com sucesso' } };
}

export async function deleteFolderService(userId: string, rawName: string): Promise<ServiceResponse> {
  const name = sanitizeFolderName(rawName);
  if (!name) return { status: 400, body: { error: 'Nome da pasta obrigatório' } };

  await Promise.all([
    FolderModel.deleteMany({ userId, name }),
    TransactionModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
    IncomeModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
  ]);
  return { status: 200, body: { message: 'Pasta excluída e desvinculada com sucesso' } };
}

// ============================================================
// SETTINGS SERVICES (Categories, Accounts, Budgets, Preferences)
// ============================================================

export async function listCategoriesService(userId: string): Promise<ServiceResponse> {
  let categories = await CategoryModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  if (!categories || categories.length === 0) {
    await seedInitialUserData(userId);
    categories = await CategoryModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  }
  return {
    status: 200,
    body: categories.map((c) => ({
      ...stripLeanMeta(c as unknown as Record<string, unknown>),
      id: c.categoryId || c._id?.toString(),
    })),
  };
}

export async function syncCategoriesService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawList = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.categories)
      ? ((body as Record<string, unknown>).categories as unknown[])
      : null;

  if (!rawList || rawList.length === 0) {
    return { status: 400, body: { error: 'Lista de categorias vazia ou formato inválido.' } };
  }
  if (rawList.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} categorias excedido.` } };
  }

  const bulkOps = [];
  const sentCategoryIds: string[] = [];

  for (let index = 0; index < rawList.length; index++) {
    const rawCat = rawList[index];
    if (!rawCat || typeof rawCat !== 'object') continue;
    const cat = rawCat as Record<string, unknown>;
    const rawId = cat.id || cat.categoryId || cat.label;
    if (!rawId) continue;
    const normalizedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);
    const sanitized = sanitizeCategoryPayload({ ...cat, categoryId: normalizedId, label: cat.label || normalizedId }, index);
    if (sanitized.error || !sanitized.data) continue;

    sentCategoryIds.push(normalizedId);
    bulkOps.push({
      updateOne: {
        filter: { userId, categoryId: normalizedId },
        update: { $set: { userId, ...sanitized.data } },
        upsert: true,
      },
    });
  }

  if (bulkOps.length === 0) {
    return { status: 400, body: { error: 'Nenhuma categoria válida informada.' } };
  }

  const result = await CategoryModel.bulkWrite(bulkOps);
  await CategoryModel.deleteMany({ userId, categoryId: { $nin: sentCategoryIds } });
  const totalCount = await CategoryModel.countDocuments({ userId });

  return {
    status: 200,
    body: {
      message: `${bulkOps.length} categorias sincronizadas com sucesso!`,
      upsertedCount: result.upsertedCount,
      modifiedCount: result.modifiedCount,
      totalCount,
    },
  };
}

export async function upsertCategoryService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawId = body.categoryId || body.id || body.label;
  if (!rawId) return { status: 400, body: { error: 'Identificador ou nome da categoria obrigatório.' } };
  const resolvedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);

  const sanitized = sanitizeCategoryPayload({ ...body, categoryId: resolvedId, label: body.label || resolvedId });
  if (sanitized.error || !sanitized.data) {
    return { status: 400, body: { error: sanitized.error || 'Dados de categoria inválidos.' } };
  }

  const cat = await CategoryModel.findOneAndUpdate(
    { userId, categoryId: resolvedId },
    { $set: { userId, ...sanitized.data } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  return { status: 201, body: cat.toJSON() };
}

export async function deleteCategoryService(userId: string, rawCategoryId: string): Promise<ServiceResponse> {
  const categoryId = rawCategoryId.trim().toLowerCase();
  if (!categoryId) return { status: 400, body: { error: 'categoryId obrigatório' } };

  await CategoryModel.findOneAndDelete({ userId, categoryId });
  return { status: 200, body: { message: 'Category deleted from database successfully' } };
}

// --- ACCOUNTS ---

export async function listAccountsService(userId: string): Promise<ServiceResponse> {
  let accounts = await AccountModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  if (!accounts || accounts.length === 0) {
    await seedInitialUserData(userId);
    accounts = await AccountModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  }
  return {
    status: 200,
    body: accounts.map((acc) => ({
      ...stripLeanMeta(acc as unknown as Record<string, unknown>),
      id: acc.accountId || acc._id?.toString(),
    })),
  };
}

export async function syncAccountsService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawList = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.accounts)
      ? ((body as Record<string, unknown>).accounts as unknown[])
      : null;

  if (!rawList || rawList.length === 0) {
    return { status: 400, body: { error: 'Lista de contas bancárias inválida ou vazia' } };
  }
  if (rawList.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} contas excedido.` } };
  }

  const bulkOps = [];
  const sentAccountIds: string[] = [];

  for (let index = 0; index < rawList.length; index++) {
    const rawAcc = rawList[index];
    if (!rawAcc || typeof rawAcc !== 'object') continue;
    const acc = rawAcc as Record<string, unknown>;
    const rawId = acc.id || acc.accountId || acc.label;
    if (!rawId) continue;
    const normalizedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);
    const sanitized = sanitizeAccountPayload({ ...acc, accountId: normalizedId, label: acc.label || normalizedId }, index);
    if (sanitized.error || !sanitized.data) continue;

    sentAccountIds.push(normalizedId);
    bulkOps.push({
      updateOne: {
        filter: { userId, accountId: normalizedId },
        update: { $set: { userId, ...sanitized.data } },
        upsert: true,
      },
    });
  }

  if (bulkOps.length === 0) {
    return { status: 400, body: { error: 'Nenhuma conta válida informada.' } };
  }

  const result = await AccountModel.bulkWrite(bulkOps);
  await AccountModel.deleteMany({ userId, accountId: { $nin: sentAccountIds } });
  const totalCount = await AccountModel.countDocuments({ userId });

  return {
    status: 200,
    body: {
      message: `${bulkOps.length} contas bancárias sincronizadas com sucesso!`,
      upsertedCount: result.upsertedCount,
      totalCount,
    },
  };
}

export async function upsertAccountService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawId = body.accountId || body.id || body.label;
  if (!rawId) return { status: 400, body: { error: 'Identificador ou nome da conta obrigatório.' } };
  const resolvedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);

  const sanitized = sanitizeAccountPayload({ ...body, accountId: resolvedId, label: body.label || resolvedId });
  if (sanitized.error || !sanitized.data) {
    return { status: 400, body: { error: sanitized.error || 'Dados de conta inválidos.' } };
  }

  const account = await AccountModel.findOneAndUpdate(
    { userId, accountId: resolvedId },
    { $set: { userId, ...sanitized.data } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  return { status: 201, body: account.toJSON() };
}

export async function deleteAccountService(userId: string, rawAccountId: string): Promise<ServiceResponse> {
  const accountId = rawAccountId.trim().toLowerCase();
  if (!accountId) return { status: 400, body: { error: 'accountId obrigatório' } };

  await AccountModel.findOneAndDelete({ userId, accountId });
  return { status: 200, body: { message: 'Conta bancária excluída com sucesso do banco de dados' } };
}

// --- BUDGETS ---

export async function listBudgetsService(userId: string): Promise<ServiceResponse> {
  const budgets = await BudgetModel.find({ userId }).lean();
  const budgetMap: Record<string, number> = {};
  budgets.forEach((b) => {
    if (b.categoryKey && Number(b.limitAmount) > 0) {
      budgetMap[b.categoryKey] = Number(b.limitAmount);
    }
  });
  return {
    status: 200,
    body: {
      budgets: budgetMap,
      items: budgets.map((b) => stripLeanMeta(b as unknown as Record<string, unknown>)),
    },
  };
}

export async function syncBudgetsService(userId: string, body: Record<string, unknown>): Promise<ServiceResponse> {
  const rawBudgets = body.budgets !== undefined ? body.budgets : body;
  if (!rawBudgets || typeof rawBudgets !== 'object') {
    return { status: 400, body: { error: 'Formato de orçamentos inválido' } };
  }

  const entries: Array<[string, number]> = Array.isArray(rawBudgets)
    ? rawBudgets.slice(0, MAX_BULK_ITEMS).map((b: Record<string, unknown>) => [
        String(b?.categoryKey || b?.category || '').trim().toLowerCase().slice(0, 80),
        sanitizeAmount(b?.limitAmount ?? b?.amount) ?? 0,
      ])
    : Object.entries(rawBudgets as Record<string, unknown>)
        .slice(0, MAX_BULK_ITEMS)
        .map(([k, v]) => [String(k).trim().toLowerCase().slice(0, 80), sanitizeAmount(v) ?? 0]);

  const validEntries = entries.filter(([catKey, amount]) => Boolean(catKey) && amount > 0);
  const bulkOps = validEntries.map(([catKey, limitAmount]) => ({
    updateOne: {
      filter: { userId, categoryKey: catKey, period: 'monthly' },
      update: {
        $set: {
          userId,
          categoryKey: catKey,
          limitAmount,
          period: 'monthly',
        },
      },
      upsert: true,
    },
  }));

  if (bulkOps.length > 0) {
    await BudgetModel.bulkWrite(bulkOps);
  }

  const sentBudgetKeys = validEntries.map(([catKey]) => catKey);
  await BudgetModel.deleteMany({ userId, categoryKey: { $nin: sentBudgetKeys } });
  const totalCount = await BudgetModel.countDocuments({ userId });

  return {
    status: 200,
    body: {
      message: `${validEntries.length} tetos orçamentários sincronizados com sucesso!`,
      totalCount,
    },
  };
}

export async function upsertBudgetService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawKey = body.categoryKey;
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.trim()) {
    return { status: 400, body: { error: 'Categoria obrigatória' } };
  }
  const key = rawKey.trim().toLowerCase().slice(0, 80);
  const limitAmount = sanitizeAmount(body.limitAmount);
  if (limitAmount === null) {
    return { status: 400, body: { error: 'Valor de teto orçamentário inválido' } };
  }

  if (limitAmount === 0) {
    await BudgetModel.findOneAndDelete({ userId, categoryKey: key, period: 'monthly' });
    return { status: 200, body: { categoryKey: key, limitAmount: 0, deleted: true } };
  }

  const updated = await BudgetModel.findOneAndUpdate(
    { userId, categoryKey: key, period: 'monthly' },
    { $set: { userId, categoryKey: key, limitAmount, period: 'monthly' } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  return { status: 200, body: updated.toJSON() };
}

// --- PREFERENCES ---

export async function getPreferencesService(userId: string): Promise<ServiceResponse> {
  let prefs = await PreferenceModel.findOne({ userId }).lean();
  if (!prefs) {
    await seedInitialUserData(userId);
    prefs = await PreferenceModel.findOne({ userId }).lean();
  }
  return { status: 200, body: prefs ? stripLeanMeta(prefs as unknown as Record<string, unknown>) : {} };
}

export async function updatePreferencesService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitizedPrefs = sanitizePreferencesPayload(body);
  const updated = await PreferenceModel.findOneAndUpdate(
    { userId },
    { $set: { userId, ...sanitizedPrefs } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  return { status: 200, body: updated.toJSON() };
}

// ============================================================
// WORKSPACE SERVICES (Notes, Future Purchases, Savings Goals)
// ============================================================

export async function listNotesService(userId: string): Promise<ServiceResponse> {
  const notes = await NoteModel.find({ userId }).sort({ pinned: -1, updatedAt: -1 }).lean();
  return {
    status: 200,
    body: notes.map((n) => {
      const cleaned = stripLeanMeta(n as unknown as Record<string, unknown>);
      if (typeof cleaned.content === 'string') {
        cleaned.content = decryptField(cleaned.content) ?? '';
      }
      return cleaned;
    }),
  };
}

export async function createNoteService(userId: string, body: Record<string, unknown>): Promise<ServiceResponse> {
  const sanitized = sanitizeNotePayload(body, { partial: false });
  const payload = {
    ...sanitized,
    ...(typeof sanitized.content === 'string' ? { content: encryptField(sanitized.content) } : {}),
  };
  const saved = await new NoteModel({ userId, ...payload }).save();
  return { status: 201, body: saved.toJSON() };
}

export async function updateNoteService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de nota inválido' } };
  const updateData = sanitizeNotePayload(body, { partial: true });
  if (typeof updateData.content === 'string') {
    updateData.content = encryptField(updateData.content);
  }
  const updated = await NoteModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Nota não encontrada' } };
  return { status: 200, body: updated.toJSON() };
}

export async function deleteNoteService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de nota inválido' } };
  await NoteModel.findOneAndDelete({ _id: id, userId });
  return { status: 200, body: { message: 'Nota excluída com sucesso' } };
}

export async function listFuturePurchasesService(userId: string): Promise<ServiceResponse> {
  const items = await FuturePurchaseModel.find({ userId }).sort({ targetDate: 1, createdAt: -1 }).lean();
  return { status: 200, body: items.map((i) => stripLeanMeta(i as unknown as Record<string, unknown>)) };
}

export async function createFuturePurchaseService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const { data: sanitized, error: validationErr } = sanitizeFuturePurchasePayload(body, { partial: false });
  if (validationErr || !sanitized) {
    return { status: 400, body: { error: validationErr || 'Dados inválidos' } };
  }
  const saved = await new FuturePurchaseModel({ userId, ...sanitized }).save();
  return { status: 201, body: saved.toJSON() };
}

export async function updateFuturePurchaseService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID inválido' } };
  const { data: updateData, error: validationErr } = sanitizeFuturePurchasePayload(body, { partial: true });
  if (validationErr || !updateData) {
    return { status: 400, body: { error: validationErr || 'Dados inválidos' } };
  }
  const updated = await FuturePurchaseModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Item não encontrado' } };
  return { status: 200, body: updated.toJSON() };
}

export async function deleteFuturePurchaseService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID inválido' } };
  await FuturePurchaseModel.findOneAndDelete({ _id: id, userId });
  return { status: 200, body: { message: 'Compra planejada excluída com sucesso' } };
}

export async function listSavingsGoalsService(userId: string): Promise<ServiceResponse> {
  const goals = await SavingsGoalModel.find({ userId }).sort({ createdAt: -1 }).lean();
  return { status: 200, body: goals.map((g) => stripLeanMeta(g as unknown as Record<string, unknown>)) };
}

export async function createSavingsGoalService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitized = sanitizeSavingsGoalPayload(body, { partial: false });
  const saved = await new SavingsGoalModel({ userId, ...sanitized }).save();
  return { status: 201, body: saved.toJSON() };
}

export async function updateSavingsGoalService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de meta inválido' } };
  const updateData = sanitizeSavingsGoalPayload(body, { partial: true });
  const updated = await SavingsGoalModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Meta de economia não encontrada' } };
  return { status: 200, body: updated.toJSON() };
}

export async function deleteSavingsGoalService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de meta inválido' } };
  await SavingsGoalModel.findOneAndDelete({ _id: id, userId });
  return { status: 200, body: { message: 'Meta de economia excluída com sucesso' } };
}

// ============================================================
// CROSS-DEVICE SYNC FINGERPRINT SERVICE
// ============================================================

export interface SyncVersionsPayload {
  transactions: string;
  incomes: string;
  folders: string;
  categories: string;
  accounts: string;
  budgets: string;
  preferences: string;
  notes: string;
  futurePurchases: string;
  savingsGoals: string;
  profile: string;
}

async function computeCollectionVersion(
  model: Model<any>,
  filter: Record<string, unknown>
): Promise<string> {
  const [count, latest] = await Promise.all([
    model.countDocuments(filter),
    model
      .findOne(filter)
      .sort({ updatedAt: -1 })
      .select('_id updatedAt')
      .lean<{ _id?: unknown; updatedAt?: Date }>(),
  ]);
  const ts = latest?.updatedAt ? new Date(latest.updatedAt).getTime() : 0;
  const id = latest?._id ? String(latest._id) : '';
  return `${count}:${ts}:${id}`;
}

export async function getSyncStateService(
  userPayload: AuthTokenPayload
): Promise<ServiceResponse<{ serverTime: number; versions: SyncVersionsPayload } | { error: string }>> {
  const { userId } = userPayload;

  const [
    transactions,
    incomes,
    folders,
    categories,
    accounts,
    budgets,
    notes,
    futurePurchases,
    savingsGoals,
    preferenceDoc,
    userDoc,
  ] = await Promise.all([
    computeCollectionVersion(TransactionModel, { userId, type: { $ne: 'income' } }),
    computeCollectionVersion(IncomeModel, { userId }),
    computeCollectionVersion(FolderModel, { userId }),
    computeCollectionVersion(CategoryModel, { userId }),
    computeCollectionVersion(AccountModel, { userId }),
    computeCollectionVersion(BudgetModel, { userId }),
    computeCollectionVersion(NoteModel, { userId }),
    computeCollectionVersion(FuturePurchaseModel, { userId }),
    computeCollectionVersion(SavingsGoalModel, { userId }),
    PreferenceModel.findOne({ userId }).select('updatedAt').lean<{ updatedAt?: Date }>(),
    isStrictObjectId(userId)
      ? UserModel.findById(userId)
          .select('+tokenVersion updatedAt')
          .lean<{ updatedAt?: Date; tokenVersion?: number }>()
      : Promise.resolve(null),
  ]);

  if (!userDoc || !isTokenVersionValid(userPayload, userDoc.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão revogada. Faça login novamente.' } };
  }

  const versions: SyncVersionsPayload = {
    transactions,
    incomes,
    folders,
    categories,
    accounts,
    budgets,
    preferences: String(preferenceDoc?.updatedAt ? new Date(preferenceDoc.updatedAt).getTime() : 0),
    notes,
    futurePurchases,
    savingsGoals,
    profile: String(userDoc?.updatedAt ? new Date(userDoc.updatedAt).getTime() : 0),
  };

  return {
    status: 200,
    body: {
      serverTime: Date.now(),
      versions,
    },
  };
}
