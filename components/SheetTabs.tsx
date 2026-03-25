import { Plus } from "lucide-react";

interface Sheet {
  id: string;
  name: string;
}

interface SheetTabsProps {
  sheets: Sheet[];
  activeSheetId: string;
  onTabChange: (id: string) => void;
  onAddSheet: () => void;
}

export function SheetTabs({ sheets, activeSheetId, onTabChange, onAddSheet }: SheetTabsProps) {
  return (
    <div className="flex bg-gray-900 border-t border-gray-800 w-full overflow-x-auto select-none no-scrollbar items-center h-10 px-2 shrink-0">
      <div className="flex gap-1 h-full pt-1">
        {sheets.map((sheet) => (
          <div
            key={sheet.id}
            onClick={() => onTabChange(sheet.id)}
            className={`
              flex items-center px-4 py-1.5 min-w-[100px] border border-b-0 cursor-pointer text-sm transition-colors rounded-t-md
              ${activeSheetId === sheet.id
                ? 'bg-gray-800 border-gray-700 text-emerald-500 font-medium z-10 shadow-[0_-2px_4px_rgba(0,0,0,0.5)]'
                : 'bg-gray-900 border-transparent text-gray-400 hover:bg-gray-800 hover:text-gray-300'
              }
            `}
          >
            {sheet.name}
          </div>
        ))}
      </div>
      
      <button
        onClick={onAddSheet}
        className="ml-2 p-1.5 rounded-md hover:bg-gray-800 text-gray-400 hover:text-emerald-500 transition-colors"
        title="Add new sheet"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
