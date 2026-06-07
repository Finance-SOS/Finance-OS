import re

def run():
    with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # Outer container
    # From: <div className="bg-white dark:bg-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-zinc-200 dark:border-zinc-800 rounded-[1.25rem] transition-colors w-full flex flex-col overflow-hidden">
    # To: <div className="w-full flex flex-col overflow-visible">
    content = content.replace(
        '<div className="bg-white dark:bg-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-zinc-200 dark:border-zinc-800 rounded-[1.25rem] transition-colors w-full flex flex-col overflow-hidden">',
        '<div className="w-full flex flex-col overflow-visible">'
    )

    # Table
    content = content.replace(
        '<table className="w-full text-left text-sm md:text-base">',
        '<table className="w-full text-left text-sm md:text-base border-collapse md:border-separate md:border-spacing-y-3">'
    )

    # Thead
    content = content.replace(
        '<thead className="hidden md:table-header-group bg-zinc-50 dark:bg-zinc-800/90 backdrop-blur border-b border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 sticky top-0 z-10 shadow-sm">',
        '<thead className="hidden md:table-header-group text-zinc-500 dark:text-zinc-400 z-10">'
    )
    
    # Clean up TH classes (make font-semibold instead of font-bold, remove uppercase, make text-xs)
    content = re.sub(
        r'<th className="px-8 py-5 font-bold uppercase tracking-wider text-xs(.*?)"',
        r'<th className="px-6 py-2 font-medium text-xs\1"',
        content
    )
    
    # Table body
    content = content.replace(
        '<tbody className="block md:table-row-group md:divide-y divide-zinc-200 dark:divide-zinc-800 p-4 md:p-0 bg-zinc-50 dark:bg-zinc-950 md:bg-transparent md:dark:bg-transparent text-xs sm:text-sm md:text-base">',
        '<tbody className="block md:table-row-group text-xs sm:text-sm md:text-base">'
    )

    # Rows
    # Current: className={`transaction-row hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:table-row bg-white dark:bg-zinc-900 md:bg-transparent md:dark:bg-transparent mb-4 md:mb-0 rounded-2xl md:rounded-none shadow-sm md:shadow-none border border-zinc-200 dark:border-zinc-800 md:border-none md:border-b md:border-zinc-200 md:dark:border-zinc-800 overflow-hidden ${
    # New: className={`transaction-row flex flex-col md:table-row bg-white dark:bg-zinc-900 mb-4 md:mb-0 rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-transparent hover:border-zinc-200 dark:border-zinc-800/50 dark:hover:border-zinc-700 transition-all duration-200 ${
    content = re.sub(
        r'className={`transaction-row hover:bg-zinc-50.*?overflow-hidden \${',
        r'className={`transaction-row flex flex-col md:table-row bg-white dark:bg-zinc-900 mb-4 md:mb-0 rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-transparent md:border hover:border-zinc-200 dark:hover:border-zinc-700 dark:border-zinc-800/50 transition-all duration-200 ${',
        content,
        flags=re.DOTALL
    )
    
    # Td general updates for desktop border-radius
    # In order for border-radius to work on table-row with border-separate, we need to add first:rounded-l-2xl last:rounded-r-2xl to the tds
    # Let's just wrap the tds content in a clean padding or apply it globally in css, but for now we can rely on border-separate applying backgrounds to td or tr.
    # Actually, if tr has bg-white, and table has border-separate, the border-radius usually works on td, not tr in CSS.
    # So we need to add class to all first and last tds.
    # We will do this by adding a small inline style to the tr: overflow: hidden, border-radius: 1rem. But wait, border-radius on tr is ignored by many browsers even with border-separate.
    # A common trick is to apply rounded corners to the first and last td:
    
    content = content.replace(
        '<td className="px-3 py-2 md:px-8 md:py-5 flex justify-between items-center md:table-cell font-medium',
        '<td className="first:md:rounded-l-2xl px-4 py-3 md:px-6 md:py-5 flex justify-between items-center md:table-cell font-medium'
    )
    content = content.replace(
        '<td className="px-3 py-2 md:px-8 md:py-5 flex flex-col sm:flex-row',
        '<td className="px-4 py-3 md:px-6 md:py-5 flex flex-col sm:flex-row'
    )
    content = content.replace(
        '<td className="px-3 py-2 md:px-8 md:py-5 flex justify-between items-center md:table-cell text-zinc-500',
        '<td className="px-4 py-3 md:px-6 md:py-5 flex justify-between items-center md:table-cell text-zinc-500'
    )
    content = content.replace(
        '<td className="px-3 py-2 md:px-8 md:py-5 flex justify-between items-center md:table-cell font-bold',
        '<td className="px-4 py-3 md:px-6 md:py-5 flex justify-between items-center md:table-cell font-bold'
    )
    
    # Action cell
    content = content.replace(
        '<td className="px-3 py-2.5 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-1 md:mt-0 bg-zinc-50/50 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent">',
        '<td className="last:md:rounded-r-2xl px-4 py-3 md:px-6 md:py-5 flex justify-end items-center md:table-cell mt-2 md:mt-0 bg-zinc-50/50 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent">'
    )

    # Edit cell
    content = content.replace(
        '<td colSpan={6} className="px-3 py-4 md:px-8 bg-zinc-50/50 dark:bg-zinc-800/30 border-b md:border-none border-zinc-100 dark:border-zinc-800">',
        '<td colSpan={6} className="first:md:rounded-l-2xl last:md:rounded-r-2xl px-4 py-4 md:px-6 bg-zinc-50/50 dark:bg-zinc-800/30 border-b md:border-none border-zinc-100 dark:border-zinc-800">'
    )

    # Footer
    content = content.replace(
        '<tfoot className="flex flex-col md:table-footer-group bg-zinc-50 dark:bg-zinc-800/50 sticky bottom-0 z-10 border-t border-zinc-200 dark:border-zinc-800 shadow-[0_-1px_3px_rgba(0,0,0,0.05)] p-6 md:p-0">',
        '<tfoot className="flex flex-col md:table-footer-group bg-white dark:bg-zinc-900 md:bg-transparent md:dark:bg-transparent sticky bottom-0 z-10 rounded-2xl shadow-sm md:shadow-none p-6 md:p-0 mt-4 md:mt-8">'
    )

    # Fix border indicators on edit/fixed rows
    content = content.replace(
        "tx.isFixed ? 'border-l-4 border-l-purple-500 bg-purple-50/50 dark:bg-purple-900/10 dark:border-l-purple-600' :",
        "tx.isFixed ? 'border-l-4 border-l-purple-500 md:bg-white md:dark:bg-zinc-900 dark:border-l-purple-600' :"
    )
    content = content.replace(
        "? 'border-l-4 border-l-blue-500 bg-blue-50/50 dark:bg-blue-900/10 dark:border-l-blue-600'",
        "? 'border-l-4 border-l-blue-500 md:bg-white md:dark:bg-zinc-900 dark:border-l-blue-600'"
    )

    with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Modern table layout applied.')

run()