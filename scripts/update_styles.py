import re

def update_table():
    with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # Data cells
    content = content.replace(
        'px-4 py-2 md:px-6 md:py-4', 
        'px-6 py-4 md:px-8 md:py-5'
    )
    
    # Action cell
    content = content.replace(
        'px-4 py-3 md:px-6 md:py-4 flex justify-end items-center md:table-cell mt-1 md:mt-0', 
        'px-6 py-4 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-1 md:mt-0'
    )

    # Edit container cell
    content = content.replace(
        'className="px-4 py-4 bg-zinc-50/50 dark:bg-zinc-800/30 border-b md:border-none border-zinc-100 dark:border-zinc-800"', 
        'className="px-6 py-6 md:px-8 bg-zinc-50/50 dark:bg-zinc-800/30 border-b md:border-none border-zinc-100 dark:border-zinc-800"'
    )

    # Table footer cells
    content = content.replace(
        'px-6 py-4 font-bold text-zinc-800 dark:text-white text-right', 
        'px-8 py-5 font-bold text-zinc-800 dark:text-white text-right'
    )
    content = content.replace(
        'px-6 py-4 font-bold text-indigo-600 dark:text-indigo-400', 
        'px-8 py-5 font-bold text-indigo-600 dark:text-indigo-400'
    )
    content = content.replace(
        'px-6 py-4 font-bold text-zinc-800 dark:text-white', 
        'px-8 py-5 font-bold text-zinc-800 dark:text-white'
    )
    
    # If there is any leftover px-6 py-4 in tfoot
    content = content.replace(
        '<td className="hidden md:table-cell"></td>',
        '<td className="hidden md:table-cell px-8 py-5"></td>'
    )

    with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
        f.write(content)
        
    print('Styles updated.')

update_table()
