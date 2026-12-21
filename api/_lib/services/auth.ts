import crypto from 'crypto';
import bcrypt from 'bcryptjs';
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
} from '../models.js';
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
} from '../auth.js';
import { sendPasswordResetEmail } from '../emailService.js';
import { getConfiguredGoogleClientIds, verifyGoogleIdToken } from '../googleAuth.js';
import { seedInitialUserData } from '../initialUserData.js';
import { encryptField } from '../crypto.js';
import { maskEmail, safeLogError, safeLogSecurityEvent, safeLogWarn } from '../logger.js';
import {
  MAX_PASSWORD_LEN,
  isStrictObjectId,
  sanitizeProfilePayload,
  validatePasswordStrength,
} from '../validators.js';
import type { ServiceResponse } from './helpers.js';

const BCRYPT_ROUNDS = 12;
const MAX_RESET_CODE_ATTEMPTS = 5;
const RESET_CODE_COOLDOWN_MS = 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
// Hash bcrypt válido (cost 12) usado para igualar o tempo de resposta quando o e-mail não existe (anti-timing enumeration)
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4I3uU8f9lP5dO2Z1B6H2x7v8c9K1q';

/**
 * Incrementa atomicamente `failedLoginAttempts` no MongoDB e aplica lockout quando o limite é atingido.
 * Evita bypass por requisições paralelas (read-modify-write).
 */
async function recordFailedPasswordAttempt(userId: string): Promise<{ attempts: number; shouldLock: boolean }> {
  const updated = await UserModel.findByIdAndUpdate(
    userId,
    { $inc: { failedLoginAttempts: 1 } },
    { returnDocument: 'after' }
  )
    .select('+failedLoginAttempts +lockUntil -avatar')
    .lean<{ failedLoginAttempts?: number }>();

  const attempts = updated?.failedLoginAttempts ?? 1;
  const shouldLock = attempts >= MAX_FAILED_LOGIN_ATTEMPTS;

  if (shouldLock) {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          failedLoginAttempts: 0,
          lockUntil: new Date(Date.now() + LOGIN_LOCKOUT_MS),
        },
      }
    );
  }

  return { attempts, shouldLock };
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

  if (acceptedTerms !== true) {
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

  // Inicializa categorias, contas e preferências padrão para o novo usuário (em paralelo, skip counts)
  await seedInitialUserData(user._id.toString(), true).catch((seedErr) => {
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
    const { attempts: nextAttempts, shouldLock } = await recordFailedPasswordAttempt(user._id.toString());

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

  const pref = await PreferenceModel.findOne({ userId: user._id.toString() })
    .select('maxSessionHours')
    .lean<{ maxSessionHours?: number }>();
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

export async function googleLoginService(body: Record<string, unknown>): Promise<ServiceResponse> {
  if (isSingleOwnerMode() && !getOwnerEmail()) {
    return { status: 503, body: { error: 'Acesso bloqueado: OWNER_EMAIL não configurado no servidor.' } };
  }

  if (getConfiguredGoogleClientIds().length === 0) {
    return {
      status: 503,
      body: { error: 'Login com Google não está configurado neste servidor (GOOGLE_CLIENT_ID ausente).' },
    };
  }

  const rawCredential = typeof body.credential === 'string' ? body.credential.trim() : '';
  const rememberMe = body.rememberMe;
  const privacyPolicyVersion =
    typeof body.privacyPolicyVersion === 'string' && body.privacyPolicyVersion.trim()
      ? body.privacyPolicyVersion.trim().slice(0, 32)
      : '2026.10';

  if (!rawCredential) {
    return { status: 400, body: { error: 'Credencial do Google é obrigatória.' } };
  }

  let profile;
  try {
    profile = await verifyGoogleIdToken(rawCredential);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Falha ao validar credencial do Google.';
    safeLogSecurityEvent('auth.login_failed', { reason: 'google_token_invalid' });
    return { status: 401, body: { error: msg } };
  }

  const email = profile.email;
  if (!isEmailAuthorized(email)) {
    safeLogSecurityEvent('auth.login_failed', { email: maskEmail(email), reason: 'google_unauthorized_email' });
    return { status: 403, body: { error: 'Este e-mail Google não tem permissão de acesso neste servidor.' } };
  }

  let user = await UserModel.findOne({
    $or: [{ googleId: profile.googleId }, { email }],
  }).select('+tokenVersion +googleId +failedLoginAttempts +lockUntil');

  let isNewUser = false;

  if (!user) {
    if (isSingleOwnerMode()) {
      return {
        status: 403,
        body: { error: 'Cadastro de novos usuários desativado neste servidor.' },
      };
    }

    // Senha aleatória de alta entropia (usuário pode definir senha depois via "Esqueceu a senha?")
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const hashedPassword = await bcrypt.hash(randomPassword, BCRYPT_ROUNDS);

    try {
      user = await UserModel.create({
        email,
        password: hashedPassword,
        googleId: profile.googleId,
        authProvider: 'google',
        name: profile.name,
        ...(profile.picture ? { avatar: profile.picture } : {}),
        tokenVersion: 0,
        failedLoginAttempts: 0,
        termsAcceptedAt: new Date(),
        privacyPolicyVersion,
      });
      isNewUser = true;
    } catch (err: unknown) {
      const mongoErr = err as { code?: number };
      if (mongoErr?.code === 11000) {
        user = await UserModel.findOne({ email }).select('+tokenVersion +googleId +failedLoginAttempts +lockUntil');
      } else {
        throw err;
      }
    }

    if (!user) {
      return { status: 500, body: { error: 'Não foi possível concluir o cadastro com Google.' } };
    }

    if (isNewUser) {
      await seedInitialUserData(user._id.toString(), true).catch((seedErr) => {
        safeLogWarn('google-register', 'Falha ao semear dados iniciais do usuário Google', {
          userId: user!._id.toString(),
          reason: seedErr instanceof Error ? seedErr.message : String(seedErr),
        });
      });
    }
  } else {
    let dirty = false;
    if (!user.googleId) {
      user.googleId = profile.googleId;
      user.authProvider = user.authProvider === 'google' ? 'google' : 'hybrid';
      dirty = true;
    }
    if (!user.name && profile.name) {
      user.name = profile.name;
      dirty = true;
    }
    if (!user.avatar && profile.picture) {
      user.avatar = profile.picture;
      dirty = true;
    }
    if ((user.failedLoginAttempts ?? 0) > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      dirty = true;
    }
    if (dirty) {
      await user.save();
    }
  }

  const pref = await PreferenceModel.findOne({ userId: user._id.toString() })
    .select('maxSessionHours')
    .lean<{ maxSessionHours?: number }>();
  const maxHours =
    typeof pref?.maxSessionHours === 'number' && pref.maxSessionHours > 0
      ? Math.min(pref.maxSessionHours, 720)
      : 168;
  const expiresIn = rememberMe === false ? '12h' : (`${maxHours}h` as `${number}h`);

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email, tokenVersion: user.tokenVersion ?? 0 },
    expiresIn
  );

  safeLogSecurityEvent(isNewUser ? 'auth.register_success' : 'auth.login_success', {
    userId: user._id.toString(),
    email: maskEmail(email),
    provider: 'google',
  });

  return {
    status: isNewUser ? 201 : 200,
    body: {
      token,
      user: user.toJSON(),
      isNewUser,
    },
  };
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

  const existingUser = await UserModel.findById(payload.userId)
    .select('+tokenVersion email -avatar')
    .lean<{ email?: string; tokenVersion?: number }>();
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
    { $set: encryptedUpdate, $inc: { 'syncVersions.profile': 1 } },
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

  const user = await UserModel.findById(payload.userId).select(
    '+password +tokenVersion +failedLoginAttempts +lockUntil'
  );
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const remainingMin = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    safeLogSecurityEvent('auth.account_locked', {
      userId: user._id.toString(),
      context: 'change_password',
      remainingMin,
    });
    return {
      status: 423,
      body: {
        error: `Conta temporariamente bloqueada após múltiplas tentativas inválidas. Tente novamente em ${remainingMin} minuto(s).`,
      },
    };
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    const { attempts: nextAttempts, shouldLock } = await recordFailedPasswordAttempt(user._id.toString());

    safeLogSecurityEvent(shouldLock ? 'auth.account_locked' : 'auth.login_failed', {
      userId: user._id.toString(),
      context: 'change_password',
      attempts: nextAttempts,
    });
    if (shouldLock) {
      return {
        status: 423,
        body: {
          error: 'Muitas tentativas inválidas. Por segurança, a operação foi bloqueada por 15 minutos.',
        },
      };
    }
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

  const user = await UserModel.findById(payload.userId).select('+tokenVersion email -avatar');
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

  const user = await UserModel.findById(payload.userId).select(
    '+password +tokenVersion +failedLoginAttempts +lockUntil -avatar'
  );
  if (!user || !isEmailAuthorized(user.email) || !isTokenVersionValid(payload, user.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão inválida ou expirada.' } };
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const remainingMin = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    safeLogSecurityEvent('auth.account_locked', {
      userId: user._id.toString(),
      context: 'delete_account',
      remainingMin,
    });
    return {
      status: 423,
      body: {
        error: `Conta temporariamente bloqueada após múltiplas tentativas inválidas. Tente novamente em ${remainingMin} minuto(s).`,
      },
    };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const { attempts: nextAttempts, shouldLock } = await recordFailedPasswordAttempt(user._id.toString());

    safeLogSecurityEvent(shouldLock ? 'auth.account_locked' : 'auth.login_failed', {
      userId: user._id.toString(),
      context: 'delete_account',
      attempts: nextAttempts,
    });
    if (shouldLock) {
      return {
        status: 423,
        body: {
          error: 'Muitas tentativas inválidas. Por segurança, a operação foi bloqueada por 15 minutos.',
        },
      };
    }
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
    '+resetCode +resetCodeExpires +resetCodeAttempts +resetCodeLastSentAt -avatar'
  );
  if (!user) {
    return { status: 200, body: genericOk };
  }

  // Cooldown anti-spam de 60s por conta — retorna a mesma resposta neutra (200) para evitar enumeração de e-mails
  if (user.resetCodeLastSentAt && Date.now() - user.resetCodeLastSentAt.getTime() < RESET_CODE_COOLDOWN_MS) {
    safeLogSecurityEvent('security.rate_limited', {
      context: 'forgot_password_cooldown',
      userId: user._id.toString(),
      email: maskEmail(email),
    });
    return {
      status: 200,
      body: genericOk,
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
    '+resetCode +resetCodeExpires +resetCodeAttempts +tokenVersion -avatar'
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
    const incremented = await UserModel.findByIdAndUpdate(
      user._id,
      { $inc: { resetCodeAttempts: 1 } },
      { returnDocument: 'after' }
    )
      .select('+resetCodeAttempts -avatar')
      .lean<{ resetCodeAttempts?: number }>();
    const nextAttempts = incremented?.resetCodeAttempts ?? attempts + 1;
    if (nextAttempts >= MAX_RESET_CODE_ATTEMPTS) {
      await UserModel.updateOne(
        { _id: user._id },
        { $unset: { resetCode: 1, resetCodeExpires: 1 }, $set: { resetCodeAttempts: 0 } }
      );
    }
    return invalidCodeResponse;
  }

  // Consome o código atomicamente para impedir corrida/replay paralelo e revoga JWTs anteriores
  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const consumedUser = await UserModel.findOneAndUpdate(
    {
      _id: user._id,
      resetCode: user.resetCode,
      resetCodeExpires: { $gt: new Date() },
      resetCodeAttempts: { $lt: MAX_RESET_CODE_ATTEMPTS },
    },
    {
      $set: {
        password: hashedPassword,
        resetCodeAttempts: 0,
        failedLoginAttempts: 0,
      },
      $unset: {
        resetCode: 1,
        resetCodeExpires: 1,
        lockUntil: 1,
      },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: 'after' }
  ).select('+tokenVersion');

  if (!consumedUser) {
    return invalidCodeResponse;
  }

  safeLogSecurityEvent('auth.password_reset', {
    userId: consumedUser._id.toString(),
    email: maskEmail(email),
  });

  const token = signAuthToken(
    { userId: consumedUser._id.toString(), email: consumedUser.email, tokenVersion: consumedUser.tokenVersion ?? 1 },
    '7d'
  );
  return {
    status: 200,
    body: {
      message: 'Senha redefinida com sucesso!',
      token,
      user: consumedUser.toJSON(),
    },
  };
}
