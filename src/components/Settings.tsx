import React, { useState, useEffect, useRef } from 'react';
import { 
  useSettings, 
  CustomCategory, 
  CustomAccount, 
  FONT_PRESETS, 
  applyFontPreset, 
  getSelectedFontPreset,
  usePreferences,
  exportBackupData,
  importBackupData
} from '../lib/settings';
import { 
  PlusIcon, 
  Trash2, 
  SaveIcon, 
  Check, 
  Type, 
  Utensils, 
  Car, 
  Home, 
  Film, 
  HeartPulse, 
  GraduationCap, 
  Shirt, 
  PawPrint, 
  Sofa, 
  Landmark, 
  TrendingUp, 
  Laptop, 
  Sparkles, 
  Gift, 
  CircleEllipsis, 
  Briefcase, 
  Coffee, 
  Music, 
  ShoppingBag, 
  Plane, 
  Gamepad2, 
  Wrench, 
  Scissors, 
  Zap,
  Eye,
  EyeOff,
  Globe,
  SlidersHorizontal,
  Download,
  Upload,
  RotateCcw,
  Bell,
  Sparkle,
  Palette,
  Droplets
} from 'lucide-react';

const ICON_OPTIONS = [
  { name: 'Utensils', icon: Utensils },
  { name: 'Car', icon: Car },
  { name: 'Home', icon: Home },
  { name: 'Film', icon: Film },
  { name: 'HeartPulse', icon: HeartPulse },
  { name: 'GraduationCap', icon: GraduationCap },
  { name: 'Shirt', icon: Shirt },
  { name: 'PawPrint', icon: PawPrint },
  { name: 'Sofa', icon: Sofa },
  { name: 'Landmark', icon: Landmark },
  { name: 'TrendingUp', icon: TrendingUp },
  { name: 'Laptop', icon: Laptop },
  { name: 'Sparkles', icon: Sparkles },
  { name: 'Gift', icon: Gift },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Coffee', icon: Coffee },
  { name: 'Music', icon: Music },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'Plane', icon: Plane },
  { name: 'Gamepad2', icon: Gamepad2 },
  { name: 'Wrench', icon: Wrench },
  { name: 'Scissors', icon: Scissors },
  { name: 'Zap', icon: Zap },
  { name: 'CircleEllipsis', icon: CircleEllipsis },
];

export function Settings() {
  const { categories, accounts, saveCategories, saveAccounts } = useSettings();
  const { preferences, updatePreferences } = usePreferences();
  
  const [editingCats, setEditingCats] = useState<CustomCategory[]>(() => categories);
  const [editingAccs, setEditingAccs] = useState<CustomAccount[]>(() => accounts);
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [selectedFont, setSelectedFont] = useState<string>(() => getSelectedFontPreset());
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFontChange = (presetId: string) => {
    setSelectedFont(presetId);
    applyFontPreset(presetId);
  };

  useEffect(() => {
    setEditingCats(categories);
    setEditingAccs(accounts);
  }, [categories, accounts]);

  const handleSave = () => {
    const validCats = editingCats.filter(c => c.label.trim() !== '');
    const validAccs = editingAccs.filter(a => a.label.trim() !== '');
    saveCategories(validCats);
    saveAccounts(validAccs);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const addCategory = () => {
    const id = `cat_${Math.random().toString(36).substring(2, 8)}`;
    setEditingCats([...editingCats, { id, label: '', color: '#8b5cf6', icon: 'CircleEllipsis' }]);
  };

  const removeCategory = (id: string) => {
    setEditingCats(editingCats.filter(c => c.id !== id));
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    setEditingCats(editingCats.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const addAccount = () => {
    const id = `acc_${Math.random().toString(36).substring(2, 8)}`;
    setEditingAccs([...editingAccs, { id, label: '' }]);
  };

  const removeAccount = (id: string) => {
    setEditingAccs(editingAccs.filter(a => a.id !== id));
  };

  const updateAccount = (id: string, label: string) => {
    setEditingAccs(editingAccs.map(a => a.id === id ? { ...a, label } : a));
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content && importBackupData(content)) {
        alert('Backup importado com sucesso! A página será atualizada.');
        window.location.reload();
      } else {
        alert('Falha ao importar o arquivo de backup. Verifique a formatação do JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetWorkspace = () => {
    localStorage.clear();
    alert('Planilha resetada para o padrão inicial!');
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-8 animate-in fade-in slide-in-from-bottom-3 relative">
      {savedSuccess && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-600 text-white font-extrabold text-xs px-4 py-3 rounded-2xl shadow-xl animate-in slide-in-from-bottom-3 border-t border-white/40 backdrop-blur-md">
          <Check className="w-4 h-4 stroke-[2.5]" />
          Configurações salvas com sucesso!
        </div>
      )}
      
      {/* Settings Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100 drop-shadow-xs">
            Central de Configurações
          </h2>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mt-0.5">
            Personalize visual Liquid Glass, moedas, privacidade, categorias e salvamento de dados.
          </p>
        </div>
        <button 
          onClick={handleSave}
          className="flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/30 border-t border-white/40 cursor-pointer"
        >
          <SaveIcon className="w-4 h-4 stroke-[2.5]" />
          Salvar Tudo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* 1. Liquid Glass Aesthetic & Accent Themes */}
        <div className="glass-card p-6 border-t border-white/80 dark:border-white/20 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Droplets className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Aparência & Vidro Líquido</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Desfoque, animação e tema de iluminação</p>
            </div>
          </div>

          {/* Accent Theme Selector */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" /> Tema de Cor de Acento
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { id: 'indigo', label: 'Índigo', bg: 'bg-indigo-600' },
                { id: 'emerald', label: 'Verde', bg: 'bg-emerald-500' },
                { id: 'cyan', label: 'Ciano', bg: 'bg-cyan-500' },
                { id: 'rose', label: 'Rosa', bg: 'bg-rose-500' },
                { id: 'amber', label: 'Âmbar', bg: 'bg-amber-500' },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updatePreferences({ accentTheme: t.id as any })}
                  className={`py-2 px-1 rounded-xl text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer border ${
                    preferences.accentTheme === t.id
                      ? 'glass-card ring-2 ring-indigo-500/50 scale-105 shadow-md'
                      : 'glass-panel opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full ${t.bg} border-t border-white/40 shadow-xs`} />
                  <span className="text-[10px] font-black capitalize text-slate-800 dark:text-zinc-200">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Glass Blur Level */}
          <div className="space-y-2 pt-2 border-t border-slate-200/40 dark:border-white/10">
            <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Intensidade do Blur (Vidro)
            </label>
            <div className="flex glass-pill-container p-1 rounded-2xl shadow-xs">
              {[
                { id: 'high', label: 'Pro (Ultra Blur)' },
                { id: 'medium', label: 'Médio' },
                { id: 'low', label: 'Sutil' }
              ].map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updatePreferences({ blurLevel: b.id as any })}
                  className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                    preferences.blurLevel === b.id
                      ? 'bg-indigo-600 text-white shadow-md border-t border-white/40'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Animated Background Blobs Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/40 dark:border-white/10">
            <div>
              <p className="text-xs font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Sparkle className="w-3.5 h-3.5 text-indigo-500" /> Malha Fluida Animada no Fundo
              </p>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Ativa rotação dos blobs orgânicos de iluminação</p>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ animatedBg: !preferences.animatedBg })}
              className={`w-12 h-6 rounded-full transition-all relative p-1 cursor-pointer ${
                preferences.animatedBg ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-zinc-700'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white shadow-md transition-all ${preferences.animatedBg ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>

        {/* 2. Preferences & Privacy Settings */}
        <div className="glass-card p-6 border-t border-white/80 dark:border-white/20 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Globe className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Preferências & Privacidade</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Moedas, ocultação de saldos e lembretes</p>
            </div>
          </div>

          {/* Currency Selection */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400">
              Moeda Principal da Planilha
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'BRL', label: 'R$ Real' },
                { id: 'USD', label: '$ Dólar' },
                { id: 'EUR', label: '€ Euro' },
                { id: 'GBP', label: '£ Libra' },
              ].map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updatePreferences({ currency: c.id as any })}
                  className={`py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                    preferences.currency === c.id
                      ? 'bg-indigo-600 text-white shadow-md border-t border-white/40'
                      : 'glass-button text-slate-700 dark:text-zinc-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Privacy Mode Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/40 dark:border-white/10">
            <div>
              <p className="text-xs font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                {preferences.privacyMode ? <EyeOff className="w-3.5 h-3.5 text-rose-500" /> : <Eye className="w-3.5 h-3.5 text-indigo-500" />}
                Modo Privacidade (Ocultar Valores)
              </p>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Substitui saldos por <code className="text-indigo-600 dark:text-indigo-400 font-mono">R$ •••••</code></p>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-12 h-6 rounded-full transition-all relative p-1 cursor-pointer ${
                preferences.privacyMode ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-zinc-700'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white shadow-md transition-all ${preferences.privacyMode ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Reminder Days Stepper */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/40 dark:border-white/10">
            <div>
              <p className="text-xs font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-indigo-500" /> Antecedência de Alerta de Faturas
              </p>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Dias antes do vencimento para alertar em amarelo</p>
            </div>
            <div className="flex items-center gap-1.5 glass-pill-container p-1 rounded-xl">
              {[3, 5, 7].map(days => (
                <button
                  key={days}
                  type="button"
                  onClick={() => updatePreferences({ reminderDays: days })}
                  className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                    preferences.reminderDays === days
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Categories Manager */}
        <div className="glass-card p-6 border-t border-white/80 dark:border-white/20 shadow-2xl">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Categorias</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Personalize ícones e cores</p>
            </div>
            <button onClick={addCategory} className="p-2.5 glass-button text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-105 transition-all cursor-pointer" title="Adicionar Categoria">
              <PlusIcon className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
            {editingCats.map(cat => (
              <div key={cat.id} className="flex gap-2 items-center glass-panel p-2 rounded-2xl">
                <input 
                  type="color" 
                  value={cat.color}
                  onChange={e => updateCategory(cat.id, 'color', e.target.value)}
                  className="w-9 h-9 rounded-xl cursor-pointer border-0 bg-transparent p-0 shrink-0 shadow-xs"
                  title="Cor da Categoria"
                />
                
                <div className="relative flex items-center shrink-0">
                  <button 
                    type="button"
                    onClick={() => setOpenPickerId(openPickerId === cat.id ? null : cat.id)}
                    className="flex items-center justify-center w-10 h-9 glass-button text-slate-700 dark:text-zinc-300 rounded-xl outline-none cursor-pointer"
                    title="Escolher Ícone"
                  >
                    {(() => {
                      const SelectedIcon = ICON_OPTIONS.find(opt => opt.name === (cat.icon || 'CircleEllipsis'))?.icon || CircleEllipsis;
                      return <SelectedIcon className="w-4 h-4 stroke-[2.2]" />;
                    })()}
                  </button>
                  
                  {openPickerId === cat.id && (
                    <div className="absolute z-50 top-full left-0 mt-2 w-56 glass-card backdrop-blur-3xl border-t border-white/80 dark:border-white/20 rounded-2xl shadow-2xl p-2 grid grid-cols-5 gap-1.5 h-44 overflow-y-auto">
                      {ICON_OPTIONS.map(opt => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.name}
                            type="button"
                            onClick={() => {
                              updateCategory(cat.id, 'icon', opt.name);
                              setOpenPickerId(null);
                            }}
                            className={`flex items-center justify-center p-2 rounded-xl transition-all cursor-pointer ${cat.icon === opt.name ? 'bg-indigo-600 text-white shadow-md' : 'glass-button text-slate-600 dark:text-zinc-400'}`}
                            title={opt.name}
                          >
                            <Icon className="w-4 h-4" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <input 
                  type="text" 
                  value={cat.label}
                  onChange={e => updateCategory(cat.id, 'label', e.target.value)}
                  placeholder="Nome da categoria"
                  className="flex-1 min-w-0 glass-input rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none"
                />
                <button onClick={() => removeCategory(cat.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingCats.length === 0 && <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Nenhuma categoria adicionada.</p>}
          </div>
        </div>

        {/* 4. Accounts Manager */}
        <div className="glass-card p-6 border-t border-white/80 dark:border-white/20 shadow-2xl">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Contas e Cartões</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Cadastre métodos de pagamento</p>
            </div>
            <button onClick={addAccount} className="p-2.5 glass-button text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-105 transition-all cursor-pointer" title="Adicionar Conta">
              <PlusIcon className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
            {editingAccs.map(acc => (
              <div key={acc.id} className="flex gap-2 items-center glass-panel p-2 rounded-2xl">
                <input 
                  type="text" 
                  value={acc.label}
                  onChange={e => updateAccount(acc.id, e.target.value)}
                  placeholder="Nome da conta (ex: Nubank, Itaú)"
                  className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none"
                />
                <button onClick={() => removeAccount(acc.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingAccs.length === 0 && <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Nenhuma conta adicionada.</p>}
          </div>
        </div>

        {/* 5. Typography & Font Preset Selector Card */}
        <div className="glass-card p-6 md:col-span-2 border-t border-white/80 dark:border-white/20 shadow-2xl">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Type className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Estilo de Fonte e Tipografia</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Escolha o estilo de fontes para personalizar toda a planilha</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {FONT_PRESETS.map((preset) => {
              const isSelected = selectedFont === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleFontChange(preset.id)}
                  className={`p-4 rounded-2xl text-left transition-all relative flex flex-col justify-between cursor-pointer border-t ${
                    isSelected
                      ? 'glass-card bg-indigo-500/15 border-indigo-500 shadow-lg ring-2 ring-indigo-500/40'
                      : 'glass-panel hover:border-indigo-400/50'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between mb-1.5">
                      <span className="text-xs font-black text-slate-900 dark:text-zinc-100">
                        {preset.name}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 ml-2 shadow-sm border-t border-white/40">
                          <Check className="w-3 h-3 stroke-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-bold mb-3">
                      {preset.description}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200/50 dark:border-white/10 flex items-center justify-between text-[11px]">
                    <span style={{ fontFamily: preset.display }} className="font-extrabold text-slate-800 dark:text-zinc-200">
                      Finanças
                    </span>
                    <span style={{ fontFamily: preset.mono }} className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                      R$ 1.250,00
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Backup & Data Management Card */}
        <div className="glass-card p-6 md:col-span-2 border-t border-white/80 dark:border-white/20 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Download className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Gerenciamento de Dados & Backup</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Exporte, importe ou restaure as informações da sua planilha</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Export JSON Backup */}
            <div className="glass-panel p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-indigo-500" /> Exportar Backup JSON
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Baixe um arquivo seguro com todas as suas faturas, categorias e orçamentos.
                </p>
              </div>
              <button
                type="button"
                onClick={exportBackupData}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 glass-button text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-extrabold transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Download className="w-4 h-4" /> Exportar Arquivo
              </button>
            </div>

            {/* Import JSON Backup */}
            <div className="glass-panel p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-indigo-500" /> Importar Backup
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Restaure seus lançamentos enviando um arquivo de backup em JSON.
                </p>
              </div>
              <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 glass-button text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-extrabold transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Selecionar Arquivo
              </button>
            </div>

            {/* Reset Workspace */}
            <div className="glass-panel p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" /> Restaurar Padrões
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Limpa todos os dados salvos localmente e reinicia a planilha ao estado inicial.
                </p>
              </div>
              {showResetConfirm ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResetWorkspace}
                    className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-black hover:bg-rose-700 transition-all cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-2 glass-button text-slate-600 dark:text-zinc-400 rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-extrabold transition-all hover:bg-rose-500/25 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Redefinir Dados
                </button>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
