import re

def run():
    with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # The issue on mobile often comes from flex wrapping strangely or flex-direction on small screens
    # In the main non-editing view:
    # `px-6 py-4 md:px-8 md:py-5 flex justify-between items-center md:table-cell` 
    # This works ok for mobile typically (label on left, value on right)
    
    # Let's check the edit view:
    # `<div className="flex flex-col md:flex-row md:flex-wrap lg:flex-nowrap gap-4 items-start w-full">`
    # Let's adjust this one to have better spacing on mobile.
    content = content.replace(
        'className="flex flex-col md:flex-row md:flex-wrap lg:flex-nowrap gap-4 items-start w-full"',
        'className="flex flex-col md:flex-row flex-wrap lg:flex-nowrap gap-4 items-start w-full"'
    )

    # Let's check the labels on the non-editing view. They look like:
    # `<span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Data</span>`
    
    # Also adjust the mobile total card
    # <tfoot className="flex flex-col md:table-footer-group bg-zinc-50 dark:bg-zinc-800/50 sticky bottom-0 z-10 border-t border-zinc-200 dark:border-zinc-800 shadow-[0_-1px_3px_rgba(0,0,0,0.05)] p-4 md:p-0">
    # This looks okay, but we can increase the padding of the total summary for mobile to match the big cells
    content = content.replace(
        'p-4 md:p-0">',
        'p-6 md:p-0">'
    )

    # The action buttons in non-edit mode
    content = content.replace(
        'flex-1 md:flex-none flex justify-center items-center py-2 md:py-0',
        'flex-1 md:flex-none flex justify-center items-center py-2.5 md:py-0'
    )
    # The action buttons in edit mode
    content = content.replace(
        'px-3 py-2 md:py-1.5 rounded-lg text-zinc-500',
        'px-4 py-2.5 md:px-3 md:py-1.5 rounded-lg text-zinc-500'
    )
    content = content.replace(
        'px-3 py-2 md:py-1.5 rounded-lg text-white',
        'px-4 py-2.5 md:px-3 md:py-1.5 rounded-lg text-white'
    )

    with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Responsive adjustments applied.')

run()
