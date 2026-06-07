import re

def run():
    with open('src/components/TransactionsTable.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Fix the table wrapper causing horizontal scroll
    # From: <table className="w-full text-left text-base whitespace-nowrap md:whitespace-normal">
    # To: <table className="w-full text-left text-sm md:text-base">
    content = content.replace(
        '<table className="w-full text-left text-base whitespace-nowrap md:whitespace-normal">',
        '<table className="w-full text-left text-sm md:text-base">'
    )

    # 2. Reduce padding on mobile cards
    # Data cells currently use px-4 py-3 on mobile
    content = content.replace(
        'px-4 py-3 md:px-8 md:py-5 flex justify-between',
        'px-3 py-2 md:px-8 md:py-5 flex justify-between'
    )
    content = content.replace(
        'px-4 py-3 md:px-8 md:py-5 flex flex-col',
        'px-3 py-2 md:px-8 md:py-5 flex flex-col'
    )
    
    # Description cell might be using different flex directions
    content = content.replace(
        'px-4 py-3 md:px-8 md:py-5 flex justify-between items-center md:table-cell font-bold',
        'px-3 py-2 md:px-8 md:py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell font-bold'
    )

    # Actions container
    content = content.replace(
        'px-4 py-3 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-2 md:mt-0',
        'px-3 py-2.5 md:px-8 md:py-5 flex justify-end items-center md:table-cell mt-1 md:mt-0'
    )

    # Editing container for mobile card
    content = content.replace(
        'px-4 py-5 md:px-8 bg-zinc-50/50',
        'px-3 py-4 md:px-8 bg-zinc-50/50'
    )
    
    # Edit mode inner gap
    content = content.replace(
        'gap-4 items-start w-full',
        'gap-3 md:gap-4 items-start w-full'
    )

    # Mobile summary padding
    content = content.replace(
        'bg-zinc-50 dark:bg-zinc-950 md:bg-transparent md:dark:bg-transparent">',
        'bg-zinc-50 dark:bg-zinc-950 md:bg-transparent md:dark:bg-transparent text-xs sm:text-sm md:text-base">'
    )

    # Make the Total labels on mobile smaller
    content = content.replace(
        '<span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">',
        '<span className="md:hidden font-bold uppercase text-[9px] sm:text-[10px] text-zinc-500">'
    )

    with open('src/components/TransactionsTable.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Fixed mobile scroll and reduced sizes.')

run()