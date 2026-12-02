export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export const AUTH_INPUT_CLASS =
  'block w-full h-11 px-4 text-[13.5px] rounded-2xl bg-[#f6f9fa] dark:bg-white/[0.04] border border-zinc-200/90 dark:border-white/10 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#156773] dark:focus:border-teal-400 focus:ring-2 focus:ring-[#156773]/20 dark:focus:ring-teal-400/20 transition-all';

export const AUTH_PRIMARY_BTN_CLASS =
  'w-full sm:w-auto min-w-36 h-11 px-7 inline-flex items-center justify-center gap-2 rounded-full text-[13px] font-semibold bg-[#156773] hover:bg-[#11545e] active:scale-[0.98] text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md shadow-[#156773]/25';

export const AUTH_HEADING_BY_MODE: Record<
  AuthMode,
  { eyebrow: string; title: string; subtitle: string }
> = {
  login: {
    eyebrow: 'Acesso à conta',
    title: 'Bem-vindo de volta',
    subtitle: 'Entre para acompanhar seu caixa, faturas, receitas e metas em tempo real.',
  },
  register: {
    eyebrow: 'Nova conta',
    title: 'Comece agora',
    subtitle: 'Gratuito e sincronizado automaticamente entre computador e celular.',
  },
  forgot: {
    eyebrow: 'Recuperação de acesso',
    title: 'Esqueceu sua senha?',
    subtitle: 'Informe seu e-mail cadastrado para receber um código de 6 dígitos.',
  },
  reset: {
    eyebrow: 'Redefinir senha',
    title: 'Defina sua nova senha',
    subtitle: 'Digite o código enviado por e-mail e escolha uma senha segura.',
  },
};
