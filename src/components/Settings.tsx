import React, { useState, useEffect } from 'react';
import { useSettings, CustomCategory, CustomAccount, FONT_PRESETS, applyFontPreset, getSelectedFontPreset } from '../lib/settings';
import { PlusIcon, Trash2, SaveIcon, Check, Type, Utensils, Car, Home, Film, HeartPulse, GraduationCap, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, CircleEllipsis, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap } from 'lucide-react';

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
  
  const [editingCats, setEditingCats] = useState<CustomCategory[]>(() => categories);
  const [editingAccs, setEditingAccs] = useState<CustomAccount[]>(() => accounts);
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [selectedFont, setSelectedFont] = useState<string>(() => getSelectedFontPreset());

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

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-6 animate-in fade-in slide-in-from-bottom-3 relative">
      {savedSuccess && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-600 text-white font-bold text-xs px-4 py-3 rounded-2xl shadow-xl animate-in slide-in-from-bottom-3">
          <Check className="w-4 h-4" />
          Configurações salvas com sucesso!
        </div>
      )}
      
      <div className="flex justify-between items-center mb-2">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-100">Configurações</h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">Personalize suas categorias e métodos de pagamento.</p>
        </div>
        <button 
          onClick={handleSave}
          className="flex items-center gap-2 bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-500/20 ring-1 ring-white/20"
        >
          <SaveIcon className="w-4 h-4" />
          Salvar Tudo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Categories Manager */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-100">Categorias</h3>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">Personalize ícones e cores</p>
            </div>
            <button onClick={addCategory} className="p-2 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl border border-indigo-200/50 dark:border-indigo-800/40 transition-colors" title="Adicionar Categoria">
              <PlusIcon className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3">
            {editingCats.map(cat => (
              <div key={cat.id} className="flex gap-2 items-center bg-slate-50 dark:bg-zinc-950/50 p-2 rounded-xl border border-slate-200/70 dark:border-zinc-800">
                <input 
                  type="color" 
                  value={cat.color}
                  onChange={e => updateCategory(cat.id, 'color', e.target.value)}
                  className="w-9 h-9 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0 shadow-sm"
                  title="Cor da Categoria"
                />
                
                <div className="relative flex items-center shrink-0 border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg">
                  <button 
                    type="button"
                    onClick={() => setOpenPickerId(openPickerId === cat.id ? null : cat.id)}
                    className="flex items-center justify-center w-10 h-9 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors rounded-lg outline-none"
                    title="Escolher Ícone"
                  >
                    {(() => {
                      const SelectedIcon = ICON_OPTIONS.find(opt => opt.name === (cat.icon || 'CircleEllipsis'))?.icon || CircleEllipsis;
                      return <SelectedIcon className="w-4 h-4" />;
                    })()}
                  </button>
                  
                  {openPickerId === cat.id && (
                    <div className="absolute z-50 top-full left-0 mt-1 w-56 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-2 grid grid-cols-5 gap-1 h-40 overflow-y-auto">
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
                            className={`flex items-center justify-center p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors ${cat.icon === opt.name ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-zinc-400'}`}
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
                  className="flex-1 min-w-0 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <button onClick={() => removeCategory(cat.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingCats.length === 0 && <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Nenhuma categoria adicionada.</p>}
          </div>
        </div>

        {/* Accounts Manager */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-100">Contas e Cartões</h3>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">Cadastre métodos de pagamento</p>
            </div>
            <button onClick={addAccount} className="p-2 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl border border-indigo-200/50 dark:border-indigo-800/40 transition-colors" title="Adicionar Conta">
              <PlusIcon className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3">
            {editingAccs.map(acc => (
              <div key={acc.id} className="flex gap-2 items-center bg-slate-50 dark:bg-zinc-950/50 p-2 rounded-xl border border-slate-200/70 dark:border-zinc-800">
                <input 
                  type="text" 
                  value={acc.label}
                  onChange={e => updateAccount(acc.id, e.target.value)}
                  placeholder="Nome da conta (ex: Nubank, Itaú)"
                  className="flex-1 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <button onClick={() => removeAccount(acc.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingAccs.length === 0 && <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Nenhuma conta adicionada.</p>}
          </div>
        </div>

        {/* Typography & Font Preset Selector Card */}
        <div className="glass-card p-6 md:col-span-2">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-100">Estilo de Fonte e Tipografia</h3>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">Escolha o estilo de fontes para personalizar toda a planilha</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FONT_PRESETS.map((preset) => {
              const isSelected = selectedFont === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleFontChange(preset.id)}
                  className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border-indigo-500 shadow-md ring-1 ring-indigo-500/40'
                      : 'bg-slate-50/60 dark:bg-zinc-950/40 border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between mb-1.5">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-zinc-100">
                        {preset.name}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 ml-2">
                          <Check className="w-3 h-3 stroke-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mb-3">
                      {preset.description}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200/60 dark:border-zinc-800 flex items-center justify-between text-[11px]">
                    <span style={{ fontFamily: preset.display }} className="font-bold text-slate-800 dark:text-zinc-200">
                      Finanças
                    </span>
                    <span style={{ fontFamily: preset.mono }} className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      R$ 1.250,00
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
