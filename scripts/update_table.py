import re

with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add imports
content = content.replace("X } from 'lucide-react';", "X, Search, Filter } from 'lucide-react';")

# Add states
states_block = """
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'paid' | 'pending'>('all');
"""
content = content.replace('  const [editingId, setEditingId] = useState<string | null>(null);', states_block)

# Update useMemo
sorted_memo_old = """  const sortedTransactions = useMemo(() => {
    let sortableItems = [...transactions];"""

sorted_memo_new = """  const sortedTransactions = useMemo(() => {
    let sortableItems = transactions.filter(tx => {
      const matchesSearch = tx.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' || tx.category === filterCategory;
      const matchesStatus = filterStatus === 'all' ? true : filterStatus === 'paid' ? tx.isPaid : !tx.isPaid;
      return matchesSearch && matchesCategory && matchesStatus;
    });"""

content = content.replace(sorted_memo_old, sorted_memo_new)
content = content.replace('[transactions, sortConfig]);', '[transactions, sortConfig, searchTerm, filterCategory, filterStatus]);')

# Update empty state text
content = content.replace('Nenhuma fatura encontrada.', 'Nenhuma fatura encontrada (ou filtros muito restritos).')

# Add filters UI
filters_ui = """
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6 items-center w-full">
        <div className="relative w-full sm:flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-zinc-400" />
          </div>
          <input 
            type="text"
            placeholder="Buscar fatura..."
            className="block w-full pl-10 pr-3 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all sm:text-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-40">
            <select 
              className="block w-full pl-3 pr-10 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all sm:text-sm appearance-none"
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
            >
              <option value="all">Todas Categorias</option>
              {Object.entries(categoryLabels).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <Filter className="h-4 w-4 text-zinc-400" />
            </div>
          </div>
          <div className="relative flex-1 sm:w-36">
            <select 
              className="block w-full pl-3 pr-10 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all sm:text-sm appearance-none"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value as any)}
            >
              <option value="all">Todos Status</option>
              <option value="paid">Pagos</option>
              <option value="pending">Pendentes</option>
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <Filter className="h-4 w-4 text-zinc-400" />
            </div>
          </div>
        </div>
      </div>
      
      {/* Desktop Container -> Modern seamless wrapper, Mobile Container -> Transparent for cards */}
"""

content = content.replace("""
    <div className="w-full flex flex-col">
      {/* Desktop Container -> Modern seamless wrapper, Mobile Container -> Transparent for cards */}
""", filters_ui)

# Table Header Status
th_old = """
              <tr>
                <th className="px-4 py-4 font-semibold text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
"""
th_new = """
              <tr>
                <th className="px-4 py-4 font-semibold text-xs text-zinc-500 dark:text-zinc-400 select-none w-10 text-center">Status</th>
                <th className="px-4 py-4 font-semibold text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
"""
content = content.replace(th_old, th_new)

# Table colspan +8
content = content.replace('colSpan={7}', 'colSpan={8}')

# Row class
row_class_old = 'className={`group transaction-row flex flex-col md:table-row bg-white dark:bg-zinc-900'
row_class_new = 'className={`group transaction-row flex flex-col md:table-row bg-white dark:bg-zinc-900 ${tx.isPaid ? "opacity-70 grayscale-[0.3]" : ""}'
content = content.replace(row_class_old, row_class_new)

# Checkbox TD
td_date_old = """
                        <td className="px-4 py-4 md:px-6 md:py-5 flex justify-between items-center md:table-cell text-zinc-600 dark:text-zinc-400 border-b md:border-none border-zinc-100 dark:border-zinc-800/50 relative">
"""
td_date_new = """
                        <td className="px-4 py-4 md:px-6 md:py-5 flex justify-center items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50">
                          <label className="cursor-pointer relative flex items-center justify-center w-full md:w-auto h-full min-h-[30px]" title="Marcar como Pago">
                            <input 
                              type="checkbox"
                              checked={tx.isPaid || false}
                              onChange={(e) => onUpdate({ ...tx, isPaid: e.target.checked })}
                              className="peer sr-only"
                            />
                            <div className="w-5 h-5 border-2 border-zinc-300 dark:border-zinc-600 rounded flex items-center justify-center peer-checked:bg-emerald-500 peer-checked:border-emerald-500 transition-all">
                              <Check className="w-3 h-3 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} />
                            </div>
                          </label>
                        </td>
                        <td className="px-4 py-4 md:px-6 md:py-5 flex justify-between items-center md:table-cell text-zinc-600 dark:text-zinc-400 border-b md:border-none border-zinc-100 dark:border-zinc-800/50 relative">
"""
content = content.replace(td_date_old, td_date_new)

# Footer colspan
content = content.replace('colSpan={4}', 'colSpan={5}')

with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
