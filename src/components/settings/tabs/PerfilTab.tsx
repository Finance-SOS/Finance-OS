import React, { useState, useRef, useEffect } from 'react';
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
  Save, 
  Quote,
  UploadCloud,
  Check
} from 'lucide-react';
import { compressAvatarImage } from '../../../lib/imageUtils';
import { updateUserProfile } from '../../../lib/settings';

// Avatares predefinidos estilizados e modernos gerados via SVG vetorial de alta definição
const PRESET_AVATARS = [
  {
    id: 'avatar-tech',
    label: 'Executivo Tech',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%236366f1"/><stop offset="100%" stop-color="%234338ca"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g1)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="8" fill="%236366f1"/><rect x="44" y="58" width="12" height="24" rx="3" fill="%234338ca"/></svg>`
  },
  {
    id: 'avatar-finance',
    label: 'Finanças & Invest',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2310b981"/><stop offset="100%" stop-color="%23047857"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g2)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><path d="M42 36 L47 41 L58 30" stroke="%2310b981" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`
  },
  {
    id: 'avatar-creative',
    label: 'Criativo & Design',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ec4899"/><stop offset="100%" stop-color="%238b5cf6"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g3)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="7" fill="%23ec4899"/></svg>`
  },
  {
    id: 'avatar-gold',
    label: 'VIP Gold',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g4" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23f59e0b"/><stop offset="100%" stop-color="%23b45309"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g4)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><polygon points="50,28 53,35 60,36 55,41 57,48 50,44 43,48 45,41 40,36 47,35" fill="%23f59e0b"/></svg>`
  },
  {
    id: 'avatar-cyan',
    label: 'Tech Neón',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g5" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2306b6d4"/><stop offset="100%" stop-color="%230284c7"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g5)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><rect x="42" y="34" width="16" height="8" rx="2" fill="%230284c7"/></svg>`
  },
  {
    id: 'avatar-dark',
    label: 'Noite Profunda',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g6" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23334155"/><stop offset="100%" stop-color="%230f172a"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g6)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="6" fill="%2338bdf8"/></svg>`
  }
];

interface PerfilTabProps {
  currentUser?: any;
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
  onUpdateUser?: (updatedUser: any) => void;
  setHasUnsavedChanges?: (hasChanges: boolean) => void;
  onSave?: () => Promise<void>;
  isSavingGlobal?: boolean;
}

export const PerfilTab: React.FC<PerfilTabProps> = ({
  currentUser,
  profileData,
  onProfileChange,
  onUpdateUser,
  setHasUnsavedChanges,
  onSave,
  isSavingGlobal = false,
}) => {
  // Estado local com fallback caso não seja controlado externamente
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

  const [isSavingLocal, setIsSavingLocal] = useState(false);
  const isSaving = isSavingLocal || isSavingGlobal;
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFieldChange = (field: string, value: string) => {
    if (onProfileChange) {
      onProfileChange({ [field]: value });
    } else {
      if (field === 'name') setLocalName(value);
      if (field === 'phone') setLocalPhone(value);
      if (field === 'bio') setLocalBio(value);
      if (field === 'occupation') setLocalOccupation(value);
      if (field === 'avatar') setLocalAvatar(value);
    }
    setErrorMessage(null);
    if (setHasUnsavedChanges) setHasUnsavedChanges(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP).');
      return;
    }

    try {
      const compressedDataUrl = await compressAvatarImage(file, 256);
      handleFieldChange('avatar', compressedDataUrl);
      setErrorMessage(null);
    } catch (err) {
      console.error('Falha ao processar foto de perfil:', err);
      setErrorMessage('Erro ao processar imagem. Tente uma foto diferente.');
    }
  };

  const handleSelectPreset = (svgData: string) => {
    handleFieldChange('avatar', svgData);
    setErrorMessage(null);
  };

  const handleRemoveAvatar = () => {
    handleFieldChange('avatar', '');
    setErrorMessage(null);
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (onSave) {
      await onSave();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      return;
    }

    setIsSavingLocal(true);
    setErrorMessage(null);

    const dataToSave = profileData || {
      name: name.trim(),
      avatar: avatar || '',
      phone: phone.trim(),
      bio: bio.trim(),
      occupation: occupation.trim(),
    };

    const res = await updateUserProfile(dataToSave);
    setIsSavingLocal(false);

    if (res.success && res.user) {
      setSaveSuccess(true);
      if (onUpdateUser) onUpdateUser(res.user);
      if (setHasUnsavedChanges) setHasUnsavedChanges(false);
      setTimeout(() => setSaveSuccess(false), 3000);
    } else {
      setErrorMessage(res.error || 'Não foi possível salvar o perfil. Verifique a conexão.');
    }
  };

  const userInitial = (name?.[0] || email?.[0] || 'U').toUpperCase();
  const displayName = name.trim() || email.split('@')[0] || 'Usuário';

  return (
    <div className="space-y-6 animate-in fade-in">
      
      {/* Header da Seção */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-500" />
            Personalização do Perfil
          </h2>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
            Configure seu nome de exibição, foto ou avatar ilustrado e informações de contato salvos diretamente no banco de dados.
          </p>
        </div>

        {/* Feedback Rápido */}
        {saveSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            <span>Salvo no Banco!</span>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
          <span>⚠️ {errorMessage}</span>
        </div>
      )}

      {/* Grid: Formulário à esquerda | Cartão de Membro à direita */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Coluna 1: Campos do Perfil e Seletor de Foto (8 colunas) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Card: Foto de Perfil & Avatares */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <Camera className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
                  Foto de Exibição & Avatar
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Faça upload de uma foto pessoal ou escolha um avatar estilizado
                </p>
              </div>
            </div>

            {/* Preview da Foto e Botões de Ação */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              
              {/* Foto Circular / Quadrada Arredondada */}
              <div className="relative group shrink-0">
                <div className="w-24 h-24 rounded-3xl overflow-hidden bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-500/20 border-2 border-white dark:border-slate-800">
                  {avatar ? (
                    <img 
                      src={avatar} 
                      alt={displayName} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                </div>

                {/* Botão Hover de Troca de Foto */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-3xl bg-black/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-2xs"
                  title="Alterar foto"
                >
                  <Camera className="w-6 h-6 mb-1" />
                  <span className="text-[10px] font-bold">Alterar</span>
                </button>

                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  accept="image/png,image/jpeg,image/webp,image/jpg" 
                  className="hidden" 
                />
              </div>

              {/* Controles de Foto */}
              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100">
                    Sua Imagem Atual
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    Formatos aceitos: JPG, PNG ou WebP. Cortada e otimizada automaticamente.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <UploadCloud className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Upload de Foto</span>
                  </button>

                  {avatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-bold transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remover Foto</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Galeria de Avatares Predefinidos */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-2.5">
                Ou selecione um avatar predefinido
              </span>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PRESET_AVATARS.map((p) => {
                  const isSelected = avatar === p.svg;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.svg)}
                      className={`relative flex flex-col items-center p-2 rounded-2xl border transition-all cursor-pointer group ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/30' 
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50'
                      }`}
                      title={p.label}
                    >
                      <img 
                        src={p.svg} 
                        alt={p.label} 
                        className="w-10 h-10 rounded-xl shadow-xs group-hover:scale-105 transition-transform" 
                      />
                      <span className="text-[10px] font-bold text-slate-600 dark:text-zinc-300 mt-1 truncate max-w-full">
                        {p.label.split(' ')[0]}
                      </span>
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-2.5 h-2.5 stroke-3" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card: Dados Textuais do Perfil */}
          <form onSubmit={handleSaveProfile} className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <Sparkles className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
                  Dados Pessoais & Apresentação
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Informações que identificam seu perfil e aparecem no topo do painel
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Nome Completo */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-indigo-500" />
                  Nome de Exibição
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="Ex: Rafael Moura"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-zinc-100 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* E-mail (Fixo/Verificado) */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    E-mail da Conta
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Verificado
                  </span>
                </label>
                <input
                  type="email"
                  value={email}
                  disabled
                  readOnly
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/50 text-slate-500 dark:text-zinc-400 text-xs font-medium cursor-not-allowed"
                  title="O e-mail da conta é vinculado ao login de acesso"
                />
              </div>

              {/* Telefone / WhatsApp */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-500" />
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="Ex: (11) 98765-4321"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-zinc-100 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Ocupação / Cargo */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
                  Profissão / Ocupação Principal
                </label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => handleFieldChange('occupation', e.target.value)}
                  placeholder="Ex: Engenheiro de Software, Consultor Financeiro, Empreendedor..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-zinc-100 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Biografia / Lema Financeiro */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Quote className="w-3.5 h-3.5 text-indigo-500" />
                  Biografia / Objetivo Financeiro
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => handleFieldChange('bio', e.target.value)}
                  placeholder="Ex: Foco no controle de gastos recorrentes, construção de reserva de emergência e investimentos de longo prazo."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-zinc-100 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder:text-slate-400 resize-none"
                />
              </div>
            </div>

            {/* Botão de Salvar Alterações */}
            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-black shadow-md shadow-indigo-500/25 transition-all cursor-pointer active:scale-95"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Salvando Alterações...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    <span>Salvo com Sucesso!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 stroke-[2.5]" />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Coluna 2: Live Card Preview / Identidade Financeira (5 colunas) */}
        <div className="lg:col-span-5 space-y-4 sticky top-6">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Pré-visualização do Perfil
            </span>
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
              Tempo Real
            </span>
          </div>

          {/* Cartão de Membro Moderno (Fintech Badge) */}
          <div className="relative rounded-3xl overflow-hidden p-6 bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-2xl border border-white/10 space-y-5">
            {/* Efeito Glow de Fundo */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/20 rounded-full blur-3xl pointer-events-none"></div>

            {/* Topo do Cartão: Brand & Chip Pro */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-linear-to-tr from-indigo-500 to-violet-500 flex items-center justify-center text-white text-xs font-black shadow-xs">
                  FP
                </div>
                <div>
                  <h4 className="text-xs font-black tracking-tight leading-none text-white">
                    Finanças Pro
                  </h4>
                  <p className="text-[9px] text-indigo-300 font-semibold tracking-wider uppercase mt-0.5">
                    Cartão de Membro
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Ativo
              </span>
            </div>

            {/* Meio: Foto de Perfil & Dados Principais */}
            <div className="relative z-10 flex items-center gap-4 pt-1">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white text-2xl font-black shadow-md border-2 border-white/20 shrink-0">
                {avatar ? (
                  <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <span>{userInitial}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base font-black text-white truncate leading-tight">
                  {displayName}
                </h3>
                <p className="text-xs text-indigo-200/90 font-medium truncate mt-0.5">
                  {occupation || 'Membro da Plataforma'}
                </p>
                <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                  {email || 'usuario@financas.local'}
                </p>
              </div>
            </div>

            {/* Biografia / Citação */}
            {bio && (
              <div className="relative z-10 p-3 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-slate-200 leading-relaxed italic">
                "{bio}"
              </div>
            )}

            {/* Rodapé do Cartão */}
            <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
              <div className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Conta Autenticada</span>
              </div>
              <span className="font-mono text-slate-400">
                {phone || 'Sem telefone'}
              </span>
            </div>
          </div>

          {/* Dica Informativa */}
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50 text-[11px] font-bold text-indigo-900 dark:text-indigo-300 leading-relaxed flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <span>
              As personalizações do seu perfil são sincronizadas com o banco de dados MongoDB Atlas e ficam salvas com segurança na sua conta.
            </span>
          </div>

        </div>

      </div>

    </div>
  );
};
