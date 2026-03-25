import { Download, Upload, Settings, MessageSquare, FilePlus } from "lucide-react";
import { useRef } from "react";

interface HeaderProps {
  apiKey: string;
  setApiKey: (key: string) => void;
  onDownload: () => void;
  onUpload: (file: File) => void;
  onNewFile: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (val: boolean) => void;
}

export function Header({ apiKey, setApiKey, onDownload, onUpload, onNewFile, isSidebarOpen, setIsSidebarOpen }: HeaderProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files[0]);
    }
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-gray-900 border-b border-gray-800 text-white shrink-0">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/20">
          AI
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Excel Clone</h1>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
            <Settings size={16} />
          </div>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Gemini API Key"
            className="pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none w-64 transition-all"
          />
        </div>
        
        <input type="file" accept=".xlsx" className="hidden" ref={fileRef} onChange={handleFileChange} />

        <button
          onClick={onNewFile}
          className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 border border-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <FilePlus size={16} />
          New
        </button>
        
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 border border-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Upload size={16} />
          Import
        </button>

        <button
          onClick={onDownload}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-600/20"
        >
          <Download size={16} />
          Export
        </button>

        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors ${
            isSidebarOpen 
            ? "bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700" 
            : "bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-600/20"
          }`}
        >
          <MessageSquare size={16} />
          {isSidebarOpen ? "Hide AI" : "Show AI"}
        </button>
      </div>
    </header>
  );
}
