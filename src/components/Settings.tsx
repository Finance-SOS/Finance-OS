import React, { useState } from 'react';
import { useSettings, CustomCategory, CustomAccount } from '../lib/settings';
import { PlusIcon, Trash2, SaveIcon } from 'lucide-react';

export function Settings() {
  const { categories, accounts, saveCategories, saveAccounts } = useSettings();
  
  const [editingCats, setEditingCats] = useState<CustomCategory[]>([]);
  const [editingAccs, setEditingAccs] = useState<CustomAccount[]>([]);
  const [initialized, setInitialized] = useState(false);

  if (!initialized && categories.length > 0) {
    setEditingCats([...categories]);
    setEditingAccs([...accounts]);
    setInitialized(true);
  }

  const handleSave = () => {
    saveCategories(editingCats.filter(c => c.label.trim() !== ''));
    saveAccounts(editingAccs.filter(a => a.label.trim() !== ''));
    alert('Configurações salvas com sucesso!');
  };

  const addCategory = () => {
    const id = `cat_${Math.random().toString(36).substr(2, 6)}`;
    setEditingCats([...editingCats, { id, label: '', color: '#8b5cf6' }]);
  };

  const removeCategory = (id: string) => {
    setEditingCats(editingCats.filter(c => c.id !== id));
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    setEditingCats(editingCats.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const addAccount = () => {
    const id = `acc_${Math.random().toString(36).substr(2, 6)}`;
    setEditingAccs([...editingAccs, { id, label: '' }]);
  };

  const removeAccount = (id: string) => {
    setEditingAccs(editingAccs.filter(a => a.id !== id));
  };

  const updateAccount = (id: string, label: string) => {
    setEditingAccs(editingAccs.map(a => a.id === id ? { ...a, label } : a));
  };

  if (!initialized) return <div className="p-8 text-center">Carregando configurações...</div>;

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto pb-6 animate-in fade-in slide-in-from-bottom-4">
      
      <div className="flex justify-between items-center mb-2">
        <div>
          <h2 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100">Configurações</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Personalize suas categorias e métodos de pagamento.</p>
        </div>
        <button 
          onClick={handleSave}
          className="flex bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl items-center gap-2 transition-colors font-medium shadow-sm"
        >
          <SaveIcon className="w-4 h-4" />
          Salvar Tudo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Categories Manager */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100">Categorias</h3>
            <button onClick={addCategory} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 p-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3">
            {editingCats.map(cat => (
              <div key={cat.id} className="flex gap-3 items-center bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded-xl border border-zinc-100 dark:border-zinc-800">
                <input 
                  type="color" 
                  value={cat.color}
                  onChange={e => updateCategory(cat.id, 'color', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent p-0"
                  title="Cor da Categoria"
                />
                <input 
                  type="text" 
                  value={cat.label}
                  onChange={e => updateCategory(cat.id, 'label', e.target.value)}
                  placeholder="Nome da categoria"
                  className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button onClick={() => removeCategory(cat.id)} className="p-2 text-zinc-400 hover:text-rose-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingCats.length === 0 && <p className="text-sm text-zinc-500">Nenhuma categoria adicionada.</p>}
          </div>
        </div>

        {/* Accounts Manager */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100">Contas e Cartões</h3>
            <button onClick={addAccount} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 p-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3">
            {editingAccs.map(acc => (
              <div key={acc.id} className="flex gap-3 items-center bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded-xl border border-zinc-100 dark:border-zinc-800">
                <input 
                  type="text" 
                  value={acc.label}
                  onChange={e => updateAccount(acc.id, e.target.value)}
                  placeholder="Nome da conta (ex: Nubank)"
                  className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button onClick={() => removeAccount(acc.id)} className="p-2 text-zinc-400 hover:text-rose-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {editingAccs.length === 0 && <p className="text-sm text-zinc-500">Nenhuma conta adicionada.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
