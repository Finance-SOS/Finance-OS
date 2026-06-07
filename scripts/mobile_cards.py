import re

def run():
    with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # The mobile view (non-editing) currently shows cells like:
    # <td className="px-6 py-4 md:px-8 md:py-5 flex justify-between items-center md:table-cell ...">
    #   <span className="md:hidden ...">Data</span>
    #   <span className="text-right md:text-left">...</span>
    # </td>
    # The problem might be padding/margins on mobile making the "cards" too big or misaligned.
    
    # Let's adjust the row container first
    # `className={`transaction-row hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:table-row border-b border-zinc-200 dark:border-zinc-800 md:border-b-0 py-3 md:py-0 ${...}`
    # We can add bg-white dark:bg-zinc-900 rounded-2xl mb-4 shadow-sm border to the cards on mobile.
    
    content = content.replace(
        'transaction-row hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:table-row border-b border-zinc-200 dark:border-zinc-800 md:border-b-0 py-3 md:py-0',
        'transaction-row hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:table-row bg-white dark:bg-zinc-900 md:bg-transparent md:dark:bg-transparent mb-4 md:mb-0 rounded-2xl md:rounded-none shadow-sm md:shadow-none border border-zinc-200 dark:border-zinc-800 md:border-none md:border-b md:border-zinc-200 md:dark:border-zinc-800 overflow-hidden'
    )
    
    # The tbody needs padding on mobile to accommodate the cards
    content = content.replace(
        '<tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 block md:table-row-group">',
        '<tbody className="block md:table-row-group md:divide-y divide-zinc-200 dark:divide-zinc-800 p-4 md:p-0 bg-zinc-50 dark:bg-zinc-950 md:bg-transparent md:dark:bg-transparent">'
    )
    
    # Now we adjust the individual cells for mobile
    # Reduce mobile padding back from px-6 py-4 to px-4 py-3 for mobile cards
    content = content.replace(
        'px-6 py-4 md:px-8 md:py-5 flex justify-between',
        'px-4 py-3 md:px-8 md:py-5 flex justify-between'
    )
    content = content.replace(
        'px-6 py-4 md:px-8 md:py-5 flex flex-col',
        'px-4 py-3 md:px-8 md:py-5 flex flex-col'
    )
    
    # Description cell is a bit tricky
    content = content.replace(
        'px-4 py-3 md:px-8 md:py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell font-bold',
        'px-4 py-3 md:px-8 md:py-5 flex justify-between items-center md:table-cell font-bold'
    )
    
    # Actions container
    content = content.replace(
        'px-6 py-4 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-1 md:mt-0',
        'px-4 py-3 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-2 md:mt-0 bg-zinc-50/50 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent'
    )
    
    # Editing container for mobile card
    content = content.replace(
        'px-6 py-6 md:px-8 bg-zinc-50/50',
        'px-4 py-5 md:px-8 bg-zinc-50/50'
    )

    with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Applied true card layout for mobile.')

run()