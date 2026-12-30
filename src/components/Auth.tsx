import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { animate, stagger, type JSAnimation } from 'animejs';
import type { UserProfile } from '../types';
import type { PublicPageSlug } from './PublicLegalPage';
import { ArrowLeft } from 'lucide-react';
import { clearSessionLogoutReason, SESSION_KEYS } from '../lib/session';
import { APP_INFO } from '../lib/constants';
import {
  isNativePasswordManagerSupported,
  requestSavedPasswordCredential,
  savePasswordCredential,
} from '../lib/passwordManager';
import { celebrateBurst, prefersReducedMotion, pulseElement } from '../lib/animeEffects';
import {
  getInitialSessionExpiredNotice,
  requestForgotPassword,
  requestGoogleLogin,
  requestLogin,
  requestRegister,
  requestResetPassword,
} from './auth/authApi';
import { AUTH_HEADING_BY_MODE, type AuthMode } from './auth/authConstants';
import { AuthAlerts, AuthFooter, AuthTopBar } from './auth/AuthChrome';
import { AuthBrandPanel } from './auth/AuthBrandPanel';
import { GoogleSignInButton } from './auth/GoogleSignInButton';
import { MaskedTextReveal } from './ui/MaskedTextReveal';
import { LoginForm } from './auth/LoginForm';
import { RegisterForm } from './auth/RegisterForm';
import { ForgotPasswordForm } from './auth/ForgotPasswordForm';
import { ResetPasswordForm } from './auth/ResetPasswordForm';

interface AuthProps {
  initialMode?: 'login' | 'register';
  onLogin: (token: string, user: UserProfile, rememberMe?: boolean) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

const MODE_ORDER: Record<AuthMode, number> = {
  login: 0,
  register: 1,
  forgot: 2,
  reset: 3,
};

export function Auth({
  initialMode = 'login',
  onLogin,
  isDark,
  onToggleDark,
  onOpenPublicPage,
}: AuthProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [transitionDir, setTransitionDir] = useState<1 | -1>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  // LGPD Art. 7º, I / Art. 8º: consentimento deve ser livre e opt-in (nunca pré-marcado)
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(
    getInitialSessionExpiredNotice
  );

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const resetRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPromptedRef = useRef(false);
  const passwordPromptInFlightRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const formColRef = useRef<HTMLDivElement>(null);
  const brandColRef = useRef<HTMLDivElement>(null);
  const formStageRef = useRef<HTMLDivElement>(null);
  const isFirstModeRenderRef = useRef(true);
  const isSwitchingRef = useRef(false);
  const pendingFlipRef = useRef<{ formLeft: number; brandLeft: number } | null>(null);
  const showNativePasswordButton = isNativePasswordManagerSupported();

  // Entrada suave do card principal ao abrir a tela de autenticação
  useLayoutEffect(() => {
    const cardEl = cardRef.current;
    if (!cardEl || prefersReducedMotion()) return;
    cardEl.style.willChange = 'transform, opacity';
    const anim = animate(cardEl, {
      opacity: [0, 1],
      translateY: [16, 0],
      scale: [0.985, 1],
      duration: 600,
      ease: 'outQuint',
      onComplete: () => {
        cardEl.style.willChange = '';
      },
    });
    return () => {
      anim.cancel();
      cardEl.style.willChange = '';
    };
  }, []);

  // FLIP split-screen (desktop): desliza painel e coluna do formulário cruzando o card entre Login ↔ Cadastro
  useLayoutEffect(() => {
    const prev = pendingFlipRef.current;
    pendingFlipRef.current = null;
    if (!prev || prefersReducedMotion()) return;

    const formEl = formColRef.current;
    const brandEl = brandColRef.current;
    if (!formEl || !brandEl) return;

    const dxForm = prev.formLeft - formEl.getBoundingClientRect().left;
    const dxBrand = prev.brandLeft - brandEl.getBoundingClientRect().left;

    const anims: JSAnimation[] = [];
    if (Math.abs(dxForm) > 4) {
      anims.push(
        animate(formEl, {
          translateX: [dxForm, 0],
          duration: 580,
          ease: 'inOutQuart',
        })
      );
    }
    if (Math.abs(dxBrand) > 4) {
      brandEl.style.zIndex = '20';
      anims.push(
        animate(brandEl, {
          translateX: [dxBrand, 0],
          scale: [0.99, 1],
          duration: 580,
          ease: 'inOutQuart',
          onComplete: () => {
            brandEl.style.zIndex = '';
          },
        })
      );
    }

    return () => {
      anims.forEach((a) => a.cancel());
      brandEl.style.zIndex = '';
    };
  }, [mode]);

  // Transição direcional de entrada em cascata (useLayoutEffect = antes do paint, sem piscar)
  useLayoutEffect(() => {
    const stageEl = formStageRef.current;
    if (!stageEl || prefersReducedMotion()) {
      isFirstModeRenderRef.current = false;
      return;
    }

    const targets = Array.from(stageEl.querySelectorAll<HTMLElement>('[data-anime-auth-field]'));
    const isInitial = isFirstModeRenderRef.current;
    isFirstModeRenderRef.current = false;

    const xOffset = isInitial ? 0 : transitionDir * 22;
    const yOffset = isInitial ? 10 : 0;

    const stageAnim = animate(stageEl, {
      opacity: [0, 1],
      translateX: [xOffset, 0],
      translateY: [yOffset, 0],
      duration: isInitial ? 520 : 480,
      ease: 'outQuint',
    });

    const fieldsAnim =
      targets.length > 0
        ? animate(targets, {
            opacity: [0, 1],
            translateY: [8, 0],
            duration: 420,
            delay: stagger(28, { start: 30 }),
            ease: 'outQuint',
          })
        : null;

    return () => {
      stageAnim.cancel();
      fieldsAnim?.cancel();
    };
  }, [mode, transitionDir]);

  const completeAuthTransition = (
    authToken: string,
    userObj: UserProfile,
    remember: boolean,
    withBurst = false
  ) => {
    if (withBurst) {
      celebrateBurst(formStageRef.current, '#10b981', 14);
    }
    if (!cardRef.current || prefersReducedMotion()) {
      onLogin(authToken, userObj, remember);
      return;
    }
    animate(cardRef.current, {
      opacity: [1, 0],
      scale: [1, 0.98],
      translateY: [0, -10],
      duration: 300,
      ease: 'outCubic',
      onComplete: () => {
        onLogin(authToken, userObj, remember);
      },
    });
  };

  const performLoginWithCredentials = async (
    loginEmail: string,
    loginPassword: string,
    options?: { skipSavePrompt?: boolean }
  ) => {
    clearMessages();
    setIsLoading(true);
    try {
      const data = await requestLogin({ email: loginEmail, password: loginPassword, rememberMe });
      clearSessionLogoutReason();
      const userObj = data.user as UserProfile;
      if (!options?.skipSavePrompt) {
        void savePasswordCredential(loginEmail, loginPassword, userObj?.name);
      }
      completeAuthTransition(String(data.token), userObj, rememberMe);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao realizar login.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseGooglePasswordManager = async () => {
    if (isLoading || passwordPromptInFlightRef.current) return;
    passwordPromptInFlightRef.current = true;
    try {
      const saved = await requestSavedPasswordCredential();
      if (saved.found && saved.username && saved.password) {
        setEmail(saved.username);
        setPassword(saved.password);
        await performLoginWithCredentials(saved.username, saved.password, { skipSavePrompt: true });
      }
    } finally {
      passwordPromptInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (!showNativePasswordButton || autoPromptedRef.current || mode !== 'login') return;
    // Evita re-login automático imediato quando o usuário acabou de clicar em Sair
    const logoutReason =
      typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEYS.LOGOUT_REASON) : null;
    if (logoutReason === 'manual') {
      autoPromptedRef.current = true;
      return;
    }
    // Solicita credencial salva no Google Password Manager ao abrir o app Android
    const timer = setTimeout(() => {
      if (autoPromptedRef.current) return;
      autoPromptedRef.current = true;
      void handleUseGooglePasswordManager();
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showNativePasswordButton, mode]);

  useEffect(() => {
    return () => {
      if (resetRedirectTimerRef.current) clearTimeout(resetRedirectTimerRef.current);
    };
  }, []);

  const clearMessages = () => {
    setError('');
    setSuccessMsg('');
    setSessionExpiredNotice(null);
    clearSessionLogoutReason();
  };

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode || isSwitchingRef.current) return;
    const dir: 1 | -1 = MODE_ORDER[nextMode] >= MODE_ORDER[mode] ? 1 : -1;

    const commitModeChange = () => {
      const willSwapSplit = (mode === 'register') !== (nextMode === 'register');
      if (willSwapSplit && formColRef.current && brandColRef.current) {
        const formRect = formColRef.current.getBoundingClientRect();
        const brandRect = brandColRef.current.getBoundingClientRect();
        if (brandRect.width > 0) {
          pendingFlipRef.current = {
            formLeft: formRect.left,
            brandLeft: brandRect.left,
          };
        }
      }
      setTransitionDir(dir);
      setMode(nextMode);
      clearMessages();
      if (nextMode === 'login') {
        setPassword('');
        setConfirmPassword('');
      }
      isSwitchingRef.current = false;
    };

    const stageEl = formStageRef.current;
    if (!stageEl || prefersReducedMotion()) {
      commitModeChange();
      return;
    }

    isSwitchingRef.current = true;
    animate(stageEl, {
      opacity: [1, 0],
      translateX: [0, -dir * 18],
      duration: 210,
      ease: 'outCubic',
      onComplete: commitModeChange,
    });
  };

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    clearMessages();

    if (!email) {
      setError('Informe seu e-mail cadastrado.');
      return;
    }

    setIsLoading(true);
    try {
      const message = await requestForgotPassword(email);
      setSuccessMsg(message);
      setTransitionDir(1);
      setMode('reset');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao solicitar código de recuperação.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetCode || resetCode.length !== 6) {
      setError('Informe o código de 6 dígitos recebido por e-mail.');
      return;
    }

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('A nova senha deve ter no mínimo 8 caracteres, incluindo letras e números.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await requestResetPassword({
        email,
        code: resetCode,
        newPassword: password,
      });
      void savePasswordCredential(email, password);
      setSuccessMsg('Senha redefinida com sucesso. Conectando...');
      if (resetRedirectTimerRef.current) clearTimeout(resetRedirectTimerRef.current);
      resetRedirectTimerRef.current = setTimeout(() => {
        if (typeof data.token === 'string' && data.user) {
          completeAuthTransition(data.token, data.user as UserProfile, rememberMe, true);
        } else {
          switchMode('login');
          setPassword('');
          setConfirmPassword('');
          setResetCode('');
        }
      }, 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao redefinir senha.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('A senha deve ter no mínimo 8 caracteres, incluindo letras e números.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    if (!acceptedTerms) {
      setError('Aceite os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await requestRegister({
        name: name.trim(),
        email,
        password,
        rememberMe,
        privacyPolicyVersion: APP_INFO.policyVersion,
      });
      clearSessionLogoutReason();
      const userObj = data.user as UserProfile;
      void savePasswordCredential(email, password, userObj?.name || name.trim());
      completeAuthTransition(String(data.token), userObj, rememberMe, true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao criar conta.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLoginWithCredentials(email, password);
  };

  const handleGoogleCredential = async (credential: string) => {
    clearMessages();
    setIsLoading(true);
    try {
      const data = await requestGoogleLogin({
        credential,
        rememberMe,
        privacyPolicyVersion: APP_INFO.policyVersion,
      });
      clearSessionLogoutReason();
      const userObj = data.user as UserProfile;
      completeAuthTransition(String(data.token), userObj, rememberMe, Boolean(data.isNewUser));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao autenticar com o Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full relative flex items-center justify-center bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 px-3 sm:px-6 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-6 lg:py-8 antialiased overflow-x-hidden">
      {/* Signature Ocean Teal Atmospheric Backdrop (matches Dashboard & Header) */}
      <div
        aria-hidden="true"
        className="velora-hero-backdrop absolute inset-x-0 top-0 h-90 sm:h-102.5 pointer-events-none z-0"
      />

      {/* Main Split Velora Card */}
      <div
        ref={cardRef}
        className="relative z-10 w-full max-w-270 lg:min-h-162.5 velora-card rounded-[28px] p-3 sm:p-4 shadow-[0_28px_70px_-24px_rgba(11,39,46,0.28)] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)] grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 overflow-hidden"
      >
        {/* FORM COLUMN (troca suavemente de lado no desktop entre Login e Cadastro) */}
        <div
          ref={formColRef}
          className={`lg:col-span-6 px-4 sm:px-8 lg:px-10 py-5 sm:py-7 flex flex-col justify-between ${
            mode === 'register' ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <AuthTopBar
            mode={mode}
            onSwitchMode={switchMode}
            isDark={isDark}
            onToggleDark={onToggleDark}
          />

          {/* Center Form Block */}
          <div
            ref={formStageRef}
            key={mode}
            className="w-full max-w-97.5 mx-auto lg:mx-0 my-7 lg:my-6 overflow-x-clip"
          >
            {(mode === 'forgot' || mode === 'reset') && (
              <button
                data-anime-auth-field
                type="button"
                onClick={(e) => {
                  pulseElement(e.currentTarget, 'subtle');
                  switchMode('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-300 mb-4 cursor-pointer transition-colors group"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span>Voltar ao login</span>
              </button>
            )}

            <span
              data-anime-auth-field
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-[10.5px] font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-300 shadow-2xs"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] animate-pulse" />
              {AUTH_HEADING_BY_MODE[mode].eyebrow}
            </span>

            <div data-anime-auth-field className="mt-2.5">
              <MaskedTextReveal
                text={AUTH_HEADING_BY_MODE[mode].title}
                as="h1"
                className="text-[28px] sm:text-[34px] font-semibold tracking-tight leading-[1.1] text-zinc-950 dark:text-white"
                accentLastWordClassName="text-indigo-600 dark:text-indigo-300"
                delayStep={45}
                duration={560}
              />
            </div>
            <p
              data-anime-auth-field
              className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-2 mb-6 leading-relaxed"
            >
              {AUTH_HEADING_BY_MODE[mode].subtitle}
            </p>

            <AuthAlerts
              sessionExpiredNotice={sessionExpiredNotice}
              onDismissSessionNotice={() => {
                setSessionExpiredNotice(null);
                clearSessionLogoutReason();
              }}
              error={error}
              successMsg={successMsg}
            />

            {mode === 'login' && (
              <LoginForm
                email={email}
                onEmailChange={setEmail}
                password={password}
                onPasswordChange={setPassword}
                showPassword={showPassword}
                onToggleShowPassword={() => setShowPassword(!showPassword)}
                rememberMe={rememberMe}
                onRememberMeChange={setRememberMe}
                isLoading={isLoading}
                onForgotPassword={() => switchMode('forgot')}
                onSubmit={handleLogin}
                showGooglePasswordButton={showNativePasswordButton}
                onUseGooglePasswordManager={handleUseGooglePasswordManager}
              />
            )}

            {mode === 'register' && (
              <RegisterForm
                name={name}
                onNameChange={setName}
                email={email}
                onEmailChange={setEmail}
                password={password}
                onPasswordChange={setPassword}
                confirmPassword={confirmPassword}
                onConfirmPasswordChange={setConfirmPassword}
                showPassword={showPassword}
                onToggleShowPassword={() => setShowPassword(!showPassword)}
                showConfirmPassword={showConfirmPassword}
                onToggleShowConfirmPassword={() => setShowConfirmPassword(!showConfirmPassword)}
                acceptedTerms={acceptedTerms}
                onAcceptedTermsChange={setAcceptedTerms}
                isLoading={isLoading}
                onOpenPublicPage={onOpenPublicPage}
                onSubmit={handleRegister}
              />
            )}

            {mode === 'forgot' && (
              <ForgotPasswordForm
                email={email}
                onEmailChange={setEmail}
                isLoading={isLoading}
                onSubmit={handleForgotPassword}
              />
            )}

            {mode === 'reset' && (
              <ResetPasswordForm
                email={email}
                resetCode={resetCode}
                onResetCodeChange={setResetCode}
                password={password}
                onPasswordChange={setPassword}
                confirmPassword={confirmPassword}
                onConfirmPasswordChange={setConfirmPassword}
                showPassword={showPassword}
                onToggleShowPassword={() => setShowPassword(!showPassword)}
                showConfirmPassword={showConfirmPassword}
                onToggleShowConfirmPassword={() => setShowConfirmPassword(!showConfirmPassword)}
                isLoading={isLoading}
                onResendCode={() => handleForgotPassword()}
                onSubmit={handleResetPassword}
              />
            )}
            {(mode === 'login' || mode === 'register') && (
              <GoogleSignInButton
                mode={mode}
                isDark={isDark}
                disabled={isLoading}
                onCredential={handleGoogleCredential}
                onError={(msg) => setError(msg)}
              />
            )}
          </div>

          <AuthFooter
            mode={mode}
            onSwitchMode={switchMode}
            onOpenPublicPage={onOpenPublicPage}
          />
        </div>

        {/* SHOWCASE COLUMN (desliza suavemente entre direita e esquerda via FLIP) */}
        <div
          ref={brandColRef}
          className={`hidden lg:flex lg:col-span-6 ${
            mode === 'register' ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <AuthBrandPanel mode={mode} onOpenPublicPage={onOpenPublicPage} />
        </div>
      </div>
    </div>
  );
}
