import React, { useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Camera,
  Trash2,
  CheckCircle2,
  Sparkles,
  Loader2,
  AlertCircle,
  UploadCloud,
  Check,
  Cloud,
  Copy,
  Save,
} from 'lucide-react';
import { compressAvatarImage } from '../../../lib/imageUtils';
import { saveProfileAuto, flushPendingSettingsSync, useSettingsSyncStatus } from '../../../lib/settings';
import { PRESET_AVATARS, resolveAvatarSrc } from '../../../lib/avatars';
import { pulseElement } from '../../../lib/animeEffects';
import { SettingsSyncPill } from '../SettingsHeader';
import { StatusPill } from '../../ui/StatusPill';
import type { UserProfile } from '../../../types';

interface PerfilTabProps {
  currentUser?: UserProfile | null;
  profileData?: {
    name: string;
    avatar: string;
    phone: string;
    bio: string;
    occupation: string;
  };
  onProfileChange?: (updates: Partial<{
    name: string;
    avatar: string;
    phone: string;
    bio: string;
    occupation: string;
  }>) => void;
}

function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 0) return '';
  if (digits.length > 11) return raw.slice(0, 20);
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export const PerfilTab: React.FC<PerfilTabProps> = ({
  currentUser,
  profileData,
  onProfileChange,
}) => {
  const [localName, setLocalName] = useState(currentUser?.name || '');
  const [localPhone, setLocalPhone] = useState(currentUser?.phone || '');
  const [localAvatar, setLocalAvatar] = useState(currentUser?.avatar || '');

  const name = profileData ? profileData.name : localName;
  const avatar = profileData ? profileData.avatar : localAvatar;
  const phone = profileData ? profileData.phone : localPhone;
  const email = currentUser?.email || '';

  const syncStatus = useSettingsSyncStatus();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resolvedAvatarSrc = resolveAvatarSrc(avatar);

  const handleFieldChange = (field: 'name' | 'avatar' | 'phone', value: string) => {
    if (onProfileChange) {
      onProfileChange({ [field]: value });
    } else {
      const next = {
        name,
        avatar,
        phone,
        bio: currentUser?.bio || '',
        occupation: currentUser?.occupation || '',
        [field]: value,
      };
      if (field === 'name') setLocalName(value);
      if (field === 'phone') setLocalPhone(value);
      if (field === 'avatar') setLocalAvatar(value);
      saveProfileAuto(next);
    }
    setErrorMessage(null);
  };

  const processAvatarFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor, selecione um arquivo de imagem válido (PNG, JPG ou WebP).');
      return;
    }

    setIsProcessingAvatar(true);
    try {
      const compressedDataUrl = await compressAvatarImage(file, 256);
      handleFieldChange('avatar', compressedDataUrl);
      setErrorMessage(null);
    } catch (err) {
      console.error('Falha ao processar foto de perfil:', err);
      setErrorMessage('Erro ao processar imagem. Tente uma foto diferente.');
    } finally {
      setIsProcessingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processAvatarFile(file);
  };

  const handleDropAvatar = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processAvatarFile(file);
  };

  const handleSelectPreset = (presetId: string, el: HTMLElement | null) => {
    pulseElement(el, 'pop');
    handleFieldChange('avatar', presetId);
    setErrorMessage(null);
  };

  const handleRemoveAvatar = () => {
    handleFieldChange('avatar', '');
    setErrorMessage(null);
  };

  const handleCopyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void flushPendingSettingsSync();
  };

  const userInitial = (name?.[0] || email?.[0] || 'U').toUpperCase();
  const displayName = name.trim() || email.split('@')[0] || 'Usuário';
  const hasPendingSync = syncStatus.phase === 'saving' || syncStatus.pendingCount > 0;

  return (
    <div className="space-y-6">
      {/* Header da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/70 dark:border-white/8">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base sm:text-xl font-semibold text-zinc-900 dark:text-zinc-50 leading-tight">
              Meu Perfil
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Personalize sua foto, identidade e informações sincronizadas entre seus dispositivos.
            </p>
          </div>
        </div>

        {/* Status de Sincronização Compacto */}
        <div className="self-start sm:self-auto shrink-0">
          <SettingsSyncPill
            syncStatus={syncStatus}
            onRetrySync={() => void flushPendingSettingsSync()}
            compact
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="squire-blur-in p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="space-y-5">
        {/* Card 1: Foto de Exibição & Avatares */}
        <div className="velora-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-zinc-100 dark:border-white/8">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Camera className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  Foto de Exibição & Avatar
                </h3>
                <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                  Arraste uma foto, envie do dispositivo ou escolha um emblema
                </p>
              </div>
            </div>
            {avatar && (
              <StatusPill tone="success" size="xs" className="hidden sm:inline-flex">
                Definido
              </StatusPill>
            )}
          </div>

            {/* Preview da Foto Atual + Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDraggingFile) setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleDropAvatar}
              className={`flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl border-2 border-dashed transition-all duration-200 ${
                isDraggingFile
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35 scale-[1.01]'
                  : 'border-(--border-hairline) bg-(--surface-subtle)'
              }`}
            >
              <div className="relative group shrink-0">
                <div
                  className={`w-24 h-24 rounded-3xl overflow-hidden flex items-center justify-center text-white text-3xl font-semibold shadow-md ring-4 ring-(--surface-card) transition-transform duration-300 ${
                    isDraggingFile ? 'scale-105' : ''
                  } ${
                    resolvedAvatarSrc
                      ? 'bg-zinc-900/5 dark:bg-white/5'
                      : 'bg-linear-to-br from-indigo-800 via-indigo-600 to-indigo-400'
                  }`}
                >
                  {isProcessingAvatar ? (
                    <Loader2 className="w-7 h-7 animate-spin text-white" />
                  ) : resolvedAvatarSrc ? (
                    <img
                      src={resolvedAvatarSrc}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-3xl bg-black/55 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-2xs"
                  title="Alterar foto"
                >
                  <Camera className="w-5 h-5 mb-1" />
                  <span className="text-[10.5px] font-semibold">Alterar</span>
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  className="hidden"
                />
              </div>

              <div className="flex-1 space-y-3 text-center sm:text-left min-w-0">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {isDraggingFile ? 'Solte a imagem para aplicar' : 'Sua Imagem Atual'}
                  </h4>
                  <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    JPG, PNG ou WebP. Recortada e otimizada automaticamente para carregamento instantâneo.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    disabled={isProcessingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 h-9 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  >
                    {isProcessingAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>{isProcessingAvatar ? 'Processando...' : 'Enviar Foto'}</span>
                  </button>

                  {avatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-white dark:bg-white/6 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-zinc-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-medium transition-all cursor-pointer border border-zinc-200 dark:border-white/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remover</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Galeria de 8 Avatares Vetoriais */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Ou escolha um ícone ilustrado
                </span>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  {PRESET_AVATARS.length} estilos
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PRESET_AVATARS.map((p) => {
                  const isSelected = avatar === p.id || avatar === p.svg;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={(e) => handleSelectPreset(p.id, e.currentTarget)}
                      className={`relative flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all duration-200 cursor-pointer group ${
                        isSelected
                          ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-950/45 ring-2 ring-indigo-600/25 dark:ring-indigo-400/20 shadow-xs'
                          : 'border-(--border-hairline) hover:border-indigo-500/40 dark:hover:border-indigo-400/35 bg-(--surface-subtle) hover:-translate-y-0.5'
                      }`}
                      title={p.label}
                    >
                      <div className="w-13 h-13 rounded-2xl overflow-hidden shadow-sm ring-1 ring-black/5 dark:ring-white/10 group-hover:scale-105 transition-transform">
                        <img
                          src={p.svg}
                          alt={p.label}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span
                        className={`text-[11.5px] font-medium leading-tight ${
                          isSelected
                            ? 'text-indigo-700 dark:text-indigo-200 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {p.shortLabel}
                      </span>

                      {isSelected && (
                        <span className="animate-in zoom-in-50 absolute top-2 right-2 w-4.5 h-4.5 rounded-full bg-indigo-600 dark:bg-indigo-400 text-white dark:text-indigo-950 flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 2: Dados Textuais do Perfil */}
          <form
            onSubmit={handleFormSubmit}
            className="velora-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center gap-3 pb-3.5 border-b border-zinc-100 dark:border-white/8">
              <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  Dados Pessoais
                </h3>
                <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                  Informações básicas da sua conta sincronizadas entre seus dispositivos
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nome Completo */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Nome de Exibição
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="Ex: Rafael Merlo Mendes"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) text-zinc-900 dark:text-zinc-100 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 dark:focus:border-indigo-400 transition-all placeholder:text-zinc-400"
                />
              </div>

              {/* E-mail (Fixo/Verificado + Copiar) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-zinc-400" />
                    E-mail da Conta
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Verificado
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    disabled
                    readOnly
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-2xl border border-zinc-200/70 dark:border-white/8 bg-zinc-100/80 dark:bg-white/2 text-zinc-500 dark:text-zinc-400 text-xs font-medium cursor-not-allowed"
                    title="O e-mail da conta é vinculado ao login de acesso"
                  />
                  {email && (
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      title={emailCopied ? 'E-mail copiado!' : 'Copiar e-mail'}
                      aria-label="Copiar e-mail"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-xl flex items-center justify-center text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-zinc-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {emailCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Telefone / WhatsApp */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Telefone / WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => handleFieldChange('phone', formatPhoneInput(e.target.value))}
                  placeholder="Ex: (11) 98765-4321"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) text-zinc-900 dark:text-zinc-100 text-xs font-medium font-mono-numbers focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 dark:focus:border-indigo-400 transition-all placeholder:text-zinc-400 placeholder:font-sans"
                />
              </div>
            </div>

            <div className="pt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 dark:border-white/8 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-indigo-500/80 shrink-0" />
                As alterações são salvas automaticamente enquanto você digita.
              </span>
              {hasPendingSync && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  <span>Salvar agora</span>
                </button>
              )}
            </div>
          </form>
      </div>
    </div>
  );
};
