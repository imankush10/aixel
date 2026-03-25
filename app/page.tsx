"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Spreadsheet } from "@/components/Spreadsheet";
import { ChatInterface } from "@/components/ChatInterface";
import { SheetTabs } from "@/components/SheetTabs";
import { useSpreadsheet } from "@/hooks/useSpreadsheet";
import { downloadXLSX } from "@/utils/exportXLSX";
import { importXLSX } from "@/utils/importXLSX";

// A unique id generator for chat messages
const generateId = () => Math.random().toString(36).substring(2, 9);

export default function Home() {
  const { 
    sheets, 
    setSheets, 
    activeSheetId, 
    setActiveSheetId, 
    activeSheet, 
    setActiveSheetData, 
    updateCells, 
    appendRows, 
    clearSheet, 
    getReadonlyActiveSheet, 
    addSheet,
    newFile
  } = useSpreadsheet();

  const [apiKey, setApiKey] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [sendAllRows, setSendAllRows] = useState(false);
  
  // Resize framework state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);
  
  // High-level chat messages for the UI
  const [uiMessages, setUiMessages] = useState<{ id: string; role: "user" | "assistant"; content: string }[]>([]);
  
  // Low-level Gemini history for the API
  const [geminiHistory, setGeminiHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const storedKey = localStorage.getItem("gemini_api_key");
    if (storedKey) setApiKey(storedKey);
  }, []);

  useEffect(() => {
    if (apiKey) {
      localStorage.setItem("gemini_api_key", apiKey);
    }
  }, [apiKey]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = document.body.clientWidth - e.clientX;
      // Impose realistic minimum and maximum sidebar widths
      if (newWidth > 200 && newWidth < 800) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => setIsResizing(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  const handleDownload = () => {
    downloadXLSX(sheets, "ai-spreadsheet.xlsx");
  };

  const handleUpload = async (file: File) => {
    try {
      const parsedSheets = await importXLSX(file);
      if (parsedSheets.length > 0) {
        setSheets(parsedSheets);
        setActiveSheetId(parsedSheets[0].id);
      }
    } catch (e: any) {
      alert("Failed to read file: " + e.message);
    }
  };

  const executeFunctionCall = (functionCall: any) => {
    const { name, args } = functionCall;
    console.log("Executing tool:", name, args);
    
    let result: any = { status: "success" };

    try {
      if (name === "update_cells") {
        updateCells(args.range, args.values);
        result.message = `Updated cells at row ${args.range.startRow}, col ${args.range.startCol}`;
      } else if (name === "append_rows") {
        appendRows(args.values);
        result.message = `Appended ${args.values.length} rows.`;
      } else if (name === "clear_sheet") {
        clearSheet();
        result.message = "Sheet cleared.";
      } else if (name === "read_sheet") {
        result.data = getReadonlyActiveSheet();
      }
    } catch (e: any) {
      result = { status: "error", error: e.message };
    }

    return result;
  };

  const callGemini = async (history: any[]) => {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history, apiKey }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to fetch response");
    }

    return await res.json();
  };

  const handleChatSubmit = async (text: string) => {
    if (!apiKey) {
      alert("Please enter a Gemini API Key in the header.");
      return;
    }

    setUiMessages((prev) => [...prev, { id: generateId(), role: "user", content: text }]);
    
    // Process context data length based on toggle
    const fullSheet = getReadonlyActiveSheet();
    const sheetToSend = sendAllRows ? fullSheet : fullSheet.slice(0, 40);

    let lastNonEmptyRow = -1;
    for (let i = fullSheet.length - 1; i >= 0; i--) {
      // Avoid undefined errors by checking cell truthiness before trim
      if (fullSheet[i] && fullSheet[i].some((cell: string) => !!cell && cell.toString().trim() !== "")) {
        lastNonEmptyRow = i; 
        break;
      }
    }

    const contextNotice = !sendAllRows && fullSheet.length > 40 
      ? `\n(Note: Displaying only the first 40 rows. The full sheet has ${fullSheet.length} rows.)` 
      : "";
      
    const appendNotice = lastNonEmptyRow >= 0 
      ? `\n(Note: The last row containing data is row ${lastNonEmptyRow}. IMPORTANT: To add data, you MUST call the "append_rows" function.)` 
      : `\n(Note: The sheet is empty. IMPORTANT: To add data, you MUST call the "append_rows" function.)`;

    const currentSheetContext = JSON.stringify(sheetToSend) + contextNotice + appendNotice;
    
    const newHistory = [...geminiHistory, {
      role: "user",
      parts: [
        { text: `Current Sheet Data:\n${currentSheetContext}\n\nUser Prompt: ${text}` }
      ]
    }];
    setGeminiHistory(newHistory);
    setIsLoading(true);

    try {
      let currentHistory = newHistory;
      let isDone = false;
      
      while (!isDone) {
        const responseMessage = await callGemini(currentHistory);
        currentHistory.push(responseMessage); 
        
        if (responseMessage.parts.some((p: any) => p.functionCall)) {
          const functionResponses = responseMessage.parts
            .filter((p: any) => p.functionCall)
            .map((p: any) => {
              const res = executeFunctionCall(p.functionCall);
              return {
                functionResponse: {
                  name: p.functionCall.name,
                  response: res,
                }
              };
            });
            
          const functionResponseMsg = {
            role: "function",
            parts: functionResponses
          };
          currentHistory.push(functionResponseMsg);
          
          setGeminiHistory([...currentHistory]);
          
          setUiMessages((prev) => [
            ...prev,
            { id: generateId(), role: "assistant", content: `Performed operations: ${functionResponses.map((r: any) => r.functionResponse.name).join(", ")}` }
          ]);
          
        } else {
          const modelText = responseMessage.parts.map((p: any) => p.text).join("");
          if (modelText) {
            setUiMessages((prev) => [...prev, { id: generateId(), role: "assistant", content: modelText }]);
          }
          setGeminiHistory([...currentHistory]);
          isDone = true;
        }
      }
    } catch (error: any) {
      console.error(error);
      setUiMessages((prev) => [...prev, { id: generateId(), role: "assistant", content: `Error: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isClient) return null; // Avoid hydration mismatch

  return (
    <div className={`flex flex-col h-screen w-full bg-gray-950 overflow-hidden font-sans ${isResizing ? "select-none cursor-col-resize" : ""}`}>
      <Header 
        apiKey={apiKey} 
        setApiKey={setApiKey} 
        onDownload={handleDownload} 
        onUpload={handleUpload} 
        onNewFile={newFile}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />
      
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 flex flex-col overflow-hidden relative">
          <SheetTabs 
            sheets={sheets} 
            activeSheetId={activeSheetId} 
            onTabChange={setActiveSheetId} 
            onAddSheet={addSheet} 
          />
          <div className="flex-1 relative">
            <Spreadsheet data={activeSheet.data} setData={setActiveSheetData} />
          </div>
        </main>
        
        {isSidebarOpen && (
          <>
            {/* The Draggable Strong Border Resizer */}
            <div 
              className="w-2 bg-gray-900 border-l border-r border-gray-700 cursor-col-resize hover:bg-emerald-600 transition-colors z-20 flex flex-col items-center justify-center shrink-0"
              onMouseDown={() => setIsResizing(true)}
              title="Drag to resize sidebar"
            >
              <div className="h-8 w-px bg-gray-500 rounded-full my-auto pointer-events-none"></div>
            </div>

            {/* Sidebar content */}
            <aside style={{ width: sidebarWidth }} className="flex-shrink-0 z-10 shadow-2xl bg-gray-900 overflow-hidden flex flex-col relative">
              <ChatInterface 
                messages={uiMessages} 
                onSubmit={handleChatSubmit} 
                isLoading={isLoading} 
                sendAllRows={sendAllRows}
                setSendAllRows={setSendAllRows}
                onClose={() => setIsSidebarOpen(false)}
              />
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
