import React, { useState, useRef, useMemo } from 'react';
import {
  User,
  Mail,
  Phone,
  Briefcase,
  Camera,
  Trash2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Loader2,
  CloudOff,
  AlertCircle,
  Quote,
  UploadCloud,
  Check,
  Wallet,
  Cloud,
  Copy,
  Save,
  Circle,
} from 'lucide-react';
import { compressAvatarImage } from '../../../lib/imageUtils';
import { saveProfileAuto, flushPendingSettingsSync, useSettingsSyncStatus } from '../../../lib/settings';
import { PRESET_AVATARS, resolveAvatarSrc } from '../../../lib/avatars';
import { pulseElement } from '../../../lib/animeEffects';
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
  const [localBio, setLocalBio] = useState(currentUser?.bio || '');
  const [localOccupation, setLocalOccupation] = useState(currentUser?.occupation || '');
  const [localAvatar, setLocalAvatar] = useState(currentUser?.avatar || '');

  const name = profileData ? profileData.name : localName;
  const avatar = profileData ? profileData.avatar : localAvatar;
  const phone = profileData ? profileData.phone : localPhone;
  const bio = profileData ? profileData.bio : localBio;
  const occupation = profileData ? profileData.occupation : localOccupation;
  const email = currentUser?.email || '';

  const syncStatus = useSettingsSyncStatus();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const occupationInputRef = useRef<HTMLInputElement>(null);
  const bioInputRef = useRef<HTMLTextAreaElement>(null);

  const resolvedAvatarSrc = resolveAvatarSrc(avatar);

  const checklist = useMemo(
    () => [
      { id: 'name', label: 'Nome', done: Boolean(name.trim()), ref: nameInputRef },
      { id: 'avatar', label: 'Avatar', done: Boolean(avatar), ref: null },
      { id: 'occupation', label: 'Profissão', done: Boolean(occupation.trim()), ref: occupationInputRef },
      { id: 'phone', label: 'Telefone', done: Boolean(phone.trim()), ref: phoneInputRef },
      { id: 'bio', label: 'Objetivo', done: Boolean(bio.trim()), ref: bioInputRef },
    ],
    [name, avatar, occupation, phone, bio]
  );

  const completionPct = useMemo(() => {
    const doneCount = checklist.filter((item) => item.done).length;
    return Math.round((doneCount / checklist.length) * 100);
  }, [checklist]);

  const handleFieldChange = (field: string, value: string) => {
    if (onProfileChange) {
      onProfileChange({ [field]: value });
    } else {
      const next = { name, avatar, phone, bio, occupation, [field]: value };
      if (field === 'name') setLocalName(value);
      if (field === 'phone') setLocalPhone(value);
      if (field === 'bio') setLocalBio(value);
      if (field === 'occupation') setLocalOccupation(value);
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

  const handleChecklistJump = (item: (typeof checklist)[number]) => {
    if (item.id === 'avatar') {
      fileInputRef.current?.click();
      return;
    }
    item.ref?.current?.focus();
    item.ref?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
          {syncStatus.phase === 'saving' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 text-[11px] font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Sincronizando...</span>
            </span>
          ) : syncStatus.phase === 'offline' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-[11px] font-semibold">
              <CloudOff className="w-3.5 h-3.5" />
              <span>Salvo offline</span>
            </span>
          ) : syncStatus.phase === 'error' ? (
            <button
              type="button"
              onClick={() => void flushPendingSettingsSync()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-500/25 text-[11px] font-semibold cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Tentar novamente</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sincronizado</span>
            </span>
          )}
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

      {/* Grid Principal: Editor à esquerda (7 cols) | Cartão de Membro à direita (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Coluna 1: Foto/Avatares + Dados Pessoais */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Foto de Exibição & Avatares */}
          <div data-anime-profile-card className="velora-card p-5 sm:p-6 space-y-5">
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
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[10.5px] font-semibold">
                  <Check className="w-3 h-3" />
                  Definido
                </span>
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
            data-anime-profile-card
            onSubmit={handleFormSubmit}
            className="velora-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center gap-3 pb-3.5 border-b border-zinc-100 dark:border-white/8">
              <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  Dados Pessoais & Apresentação
                </h3>
                <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                  Informações que identificam seu perfil na saudação e no cartão de membro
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
                  ref={nameInputRef}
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
                  ref={phoneInputRef}
                  type="tel"
                  value={phone}
                  onChange={(e) => handleFieldChange('phone', formatPhoneInput(e.target.value))}
                  placeholder="Ex: (11) 98765-4321"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) text-zinc-900 dark:text-zinc-100 text-xs font-medium font-mono-numbers focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 dark:focus:border-indigo-400 transition-all placeholder:text-zinc-400 placeholder:font-sans"
                />
              </div>

              {/* Ocupação / Cargo */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Profissão / Ocupação Principal
                </label>
                <input
                  ref={occupationInputRef}
                  type="text"
                  value={occupation}
                  onChange={(e) => handleFieldChange('occupation', e.target.value)}
                  placeholder="Ex: Engenheiro de Software, Analista Financeiro, Empreendedor..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) text-zinc-900 dark:text-zinc-100 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 dark:focus:border-indigo-400 transition-all placeholder:text-zinc-400"
                />
              </div>

              {/* Biografia / Objetivo Financeiro */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                    <Quote className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Biografia / Objetivo Financeiro
                  </label>
                  <span className="text-[10.5px] font-mono-numbers text-zinc-400 dark:text-zinc-500">
                    {bio.length}/280
                  </span>
                </div>
                <textarea
                  ref={bioInputRef}
                  rows={3}
                  maxLength={280}
                  value={bio}
                  onChange={(e) => handleFieldChange('bio', e.target.value)}
                  placeholder="Ex: Foco no controle de gastos recorrentes, reserva de emergência e investimentos."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) text-zinc-900 dark:text-zinc-100 text-xs font-normal focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 dark:focus:border-indigo-400 transition-all placeholder:text-zinc-400 resize-none"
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

        {/* Coluna 2: Pré-visualização em Tempo Real (Velora Executive Member Card + Aurora) */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Pré-visualização do Perfil
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Tempo Real
            </span>
          </div>

          {/* Velora Dark Feature Member Card com Aurora Squire */}
          <div
            data-anime-profile-card
            className="velora-dark-feature relative overflow-hidden p-6 text-white space-y-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-12 squire-aurora-beam z-0"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 squire-grain z-0"
            />

            {/* Topo: Identidade & Status */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-white text-indigo-800 flex items-center justify-center shadow-sm shrink-0">
                  <Wallet className="w-4 h-4 stroke-[2.2]" />
                </span>
                <div>
                  <h4 className="text-xs font-semibold tracking-tight leading-none text-white">
                    Finanças
                  </h4>
                  <p className="text-[9.5px] text-indigo-200/80 font-semibold tracking-[0.16em] uppercase mt-1">
                    CARTÃO DE MEMBRO
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-400/18 text-emerald-200 border border-emerald-300/30 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
                Ativo
              </span>
            </div>

            {/* Centro: Avatar + Nome + Cargo + Email */}
            <div className="relative z-10 flex items-center gap-4 pt-1">
              <div
                className={`w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center text-white text-2xl font-semibold shadow-lg ring-2 ring-white/25 shrink-0 ${
                  resolvedAvatarSrc ? 'bg-black/20' : 'bg-white/15'
                }`}
              >
                {resolvedAvatarSrc ? (
                  <img src={resolvedAvatarSrc} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <span>{userInitial}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-white truncate leading-tight">
                  {displayName}
                </h3>
                <p className="text-xs text-indigo-200/90 font-medium truncate mt-0.5">
                  {occupation.trim() || 'Membro da Plataforma'}
                </p>
                <p className="text-[11px] text-white/60 font-mono truncate mt-0.5">
                  {email || 'usuario@financas.local'}
                </p>
              </div>
            </div>

            {/* Biografia */}
            {bio.trim() && (
              <div className="relative z-10 p-3.5 rounded-2xl bg-white/[0.07] border border-white/12 text-[11.5px] text-white/85 leading-relaxed italic">
                “{bio.trim()}”
              </div>
            )}

            {/* Barra de Preenchimento + Checklist Interativo */}
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/75 font-medium">Preenchimento do perfil</span>
                <span className="font-mono-numbers font-semibold text-emerald-200">
                  {completionPct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
                <div
                  className="h-full rounded-full bg-linear-to-r from-indigo-400 via-emerald-300 to-white/90 transition-[width] duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {checklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChecklistJump(item)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors cursor-pointer ${
                      item.done
                        ? 'bg-emerald-400/18 border-emerald-300/30 text-emerald-100'
                        : 'bg-white/8 border-white/15 text-white/65 hover:bg-white/16 hover:text-white'
                    }`}
                  >
                    {item.done ? (
                      <Check className="w-2.5 h-2.5 stroke-3" />
                    ) : (
                      <Circle className="w-2 h-2" />
                    )}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Rodapé do Cartão */}
            <div className="relative z-10 pt-3 border-t border-white/12 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Conta Autenticada</span>
              </div>
              <span className="font-mono text-white/70 truncate">
                {phone.trim() || 'Sem telefone'}
              </span>
            </div>
          </div>

          {/* Nota de Sincronização */}
          <div
            data-anime-profile-card
            className="velora-card p-4 flex items-start gap-3 text-[11.5px] text-zinc-600 dark:text-zinc-300 leading-relaxed"
          >
            <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>
              Suas personalizações de perfil ficam sincronizadas com segurança no banco de dados e refletem automaticamente em todos os seus dispositivos.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
