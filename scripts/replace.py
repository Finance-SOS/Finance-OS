import sys

def run():
    try:
        with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
            content = f.read()
            
        start_marker = '                  {isEditing ? ('
        
        start_idx = content.find(start_marker)
        if start_idx == -1:
            print('Start marker not found')
            return
            
        block_start = content.find('<>', start_idx)
        block_end = content.find('</>', block_start)
        
        if block_start == -1 or block_end == -1:
            print('Could not find <> or </>')
            return
            
        new_block = """<td colSpan={6} className="px-4 py-4 bg-zinc-50/50 dark:bg-zinc-800/30 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                      <div className="flex flex-col md:flex-row md:flex-wrap lg:flex-nowrap gap-4 items-start w-full">
                        <div className="flex flex-col gap-1 w-full md:w-auto shrink-0">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Data</span>
                          <input 
                            type="date"
                            className="w-full md:w-[130px] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1.5 text-xs outline-none"
                            value={editDate} onChange={e => setEditDate(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-col gap-1 w-full md:w-auto flex-1 min-w-[200px]">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Descrição</span>
                          <div className="flex flex-col gap-2 w-full">
                            <input 
                              type="text" 
                              className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1.5 text-xs outline-none"
                              value={editDescription} onChange={e => setEditDescription(e.target.value)}
                            />
                            <label className="flex items-center gap-1 cursor-pointer w-fit">
                              <input 
                                type="checkbox" 
                                checked={editIsFixed}
                                onChange={e => {
                                  setEditIsFixed(e.target.checked);
                                  if(e.target.checked) {
                                    setEditTotalInst('1');
                                    setEditCurrentInst('1');
                                    setEditTotalAmount(editAmount);
                                  }
                                }}
                                className="w-3 h-3 text-purple-600 rounded border-zinc-300 focus:ring-purple-500 bg-white"
                              />
                              <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">Fixo</span>
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 w-full md:w-auto shrink-0">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Categoria</span>
                          <select 
                            className="w-full md:w-[140px] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1.5 text-xs outline-none"
                            value={editCategory} onChange={e => setEditCategory(e.target.value)}
                          >
                            {Object.entries(categoryLabels).map(([key, label]) => (
                              <option key={key} value={key}>{label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Parcelas</span>
                          <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded p-1 w-max h-[30px]">
                            <div className="flex items-center">
                              <button
                                type="button"
                                onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                                className="w-5 h-5 flex items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                              >
                                -
                              </button>
                              <input 
                                type="number" 
                                className="w-8 bg-transparent text-center text-xs font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                                max={editTotalInst}
                              />
                              <button
                                type="button"
                                onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                                className="w-5 h-5 flex items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-zinc-400 font-medium text-[10px] mx-1">de</span>
                            <div className="flex items-center">
                              <button
                                type="button"
                                onClick={() => {
                                  const newVal = Math.max(1, (parseInt(editTotalInst) || 1) - 1).toString();
                                  setEditTotalInst(newVal);
                                  if ((parseInt(editCurrentInst) || 1) > parseInt(newVal)) {
                                    setEditCurrentInst(newVal);
                                  }
                                  const amt = parseFloat(editAmount);
                                  if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                                }}
                                className="w-5 h-5 flex items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                              >
                                -
                              </button>
                              <input 
                                type="number" 
                                className="w-8 bg-transparent text-center text-xs font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                value={editTotalInst} onChange={e => {
                                  const val = e.target.value;
                                  setEditTotalInst(val);
                                  const inst = parseInt(val) || 1;
                                  if (parseInt(editCurrentInst) > inst) {
                                    setEditCurrentInst(inst.toString());
                                  }
                                  const amt = parseFloat(editAmount);
                                  if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
                                }} min="1"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newVal = ((parseInt(editTotalInst) || 1) + 1).toString();
                                  setEditTotalInst(newVal);
                                  const amt = parseFloat(editAmount);
                                  if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                                }}
                                className="w-5 h-5 flex items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 w-full md:w-auto shrink-0">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Valor Parcela</span>
                          <div className="relative">
                            <span className="absolute left-2 top-[7px] text-zinc-400 text-xs">R$</span>
                            <input 
                              type="number" step="0.01" className="w-full md:w-[110px] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded pl-7 pr-2 py-1.5 text-xs outline-none"
                              value={editAmount} onChange={e => {
                                const val = e.target.value;
                                setEditAmount(val);
                                const amt = parseFloat(val);
                                const inst = parseInt(editTotalInst) || 1;
                                if (!isNaN(amt)) {
                                  setEditTotalAmount((amt * inst).toFixed(2));
                                }
                              }}
                            />
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 w-full md:w-auto shrink-0">
                          <span className="font-bold uppercase text-[10px] text-zinc-500">Valor Total</span>
                          <div className="relative">
                            <span className="absolute left-2 top-[7px] text-zinc-400 text-xs">R$</span>
                            <input 
                              type="number" step="0.01" className="w-full md:w-[110px] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded pl-7 pr-2 py-1.5 text-xs outline-none"
                              value={editTotalAmount} onChange={e => {
                                const val = e.target.value;
                                setEditTotalAmount(val);
                                const total = parseFloat(val);
                                const inst = parseInt(editTotalInst) || 1;
                                if (!isNaN(total)) {
                                  setEditAmount((total / inst).toFixed(2));
                                }
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>"""
                    
        new_content = content[:block_start] + new_block + content[block_end + 3:]
        
        with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
            f.write(new_content)
        
        print('Successfully replaced the block')
        
    except Exception as e:
        print(f'Error: {e}')

run()