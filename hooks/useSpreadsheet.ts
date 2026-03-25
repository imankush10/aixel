import { useState, useCallback, useEffect } from "react";

export interface Sheet {
  id: string;
  name: string;
  data: string[][];
}

const DEFAULT_ROWS = 20;
const DEFAULT_COLS = 10;
const createEmptyData = (rows: number, cols: number) => Array.from({ length: rows }, () => Array(cols).fill(""));

const loadInitialSheets = (): Sheet[] => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("ai_excel_sheets");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Local storage load failed", e);
      }
    }
  }
  return [{ id: "sheet-1", name: "Sheet 1", data: createEmptyData(DEFAULT_ROWS, DEFAULT_COLS) }];
};

export function useSpreadsheet() {
  const [sheets, setSheets] = useState<Sheet[]>(loadInitialSheets);
  const [activeSheetId, setActiveSheetId] = useState<string>(sheets[0].id);

  useEffect(() => {
    localStorage.setItem("ai_excel_sheets", JSON.stringify(sheets));
  }, [sheets]);

  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];

  const updateCells = useCallback((
    range: { startRow: number; startCol: number; endRow: number; endCol: number },
    values: string[][]
  ) => {
    setSheets((prev) => prev.map(sheet => {
      if (sheet.id !== activeSheetId) return sheet;
      
      const newData = sheet.data.map((row) => [...row]);
      for (let r = 0; r < values.length; r++) {
        const targetRow = range.startRow + r;
        if (targetRow >= newData.length) newData.push(Array(newData[0]?.length || DEFAULT_COLS).fill(""));
        for (let c = 0; c < values[r].length; c++) {
          const targetCol = range.startCol + c;
          if (targetCol >= newData[targetRow].length) {
            newData[targetRow].length = targetCol + 1;
            newData[targetRow].fill("", newData[targetRow].length - 1, targetCol + 1);
          }
          newData[targetRow][targetCol] = values[r][c];
        }
      }
      return { ...sheet, data: newData };
    }));
  }, [activeSheetId]);

  const appendRows = useCallback((values: string[][]) => {
    setSheets((prev) => prev.map(sheet => {
      if (sheet.id !== activeSheetId) return sheet;
      
      const newData = sheet.data.map((row) => [...row]);
      let lastNonEmptyRow = -1;
      for (let i = newData.length - 1; i >= 0; i--) {
        if (newData[i].some(cell => !!cell && cell.trim() !== "")) {
          lastNonEmptyRow = i; break;
        }
      }
      const insertAt = lastNonEmptyRow + 1;
      for (let r = 0; r < values.length; r++) {
        if (insertAt + r >= newData.length) newData.push(Array(newData[0]?.length || DEFAULT_COLS).fill(""));
        for (let c = 0; c < values[r].length; c++) {
          if (c >= newData[insertAt + r].length) {
             newData[insertAt + r].length = c + 1;
             newData[insertAt + r].fill("", newData[insertAt + r].length - 1, c + 1);
          }
          newData[insertAt + r][c] = values[r][c];
        }
      }
      return { ...sheet, data: newData };
    }));
  }, [activeSheetId]);

  const clearSheet = useCallback(() => {
    setSheets((prev) => prev.map(sheet => 
      sheet.id === activeSheetId ? { ...sheet, data: createEmptyData(DEFAULT_ROWS, DEFAULT_COLS) } : sheet
    ));
  }, [activeSheetId]);

  const getReadonlyActiveSheet = useCallback(() => {
    // Return active sheet data cleanly
    return sheets.find(s => s.id === activeSheetId)?.data || [];
  }, [sheets, activeSheetId]);

  const addSheet = useCallback(() => {
    const newId = Math.random().toString(36).substring(2, 9);
    setSheets(prev => {
      const newSheet = { id: newId, name: `Sheet ${prev.length + 1}`, data: createEmptyData(DEFAULT_ROWS, DEFAULT_COLS) };
      return [...prev, newSheet];
    });
    setActiveSheetId(newId);
  }, []);

  const newFile = useCallback(() => {
    const newId = Math.random().toString(36).substring(2, 9);
    setSheets([{ id: newId, name: "Sheet 1", data: createEmptyData(DEFAULT_ROWS, DEFAULT_COLS) }]);
    setActiveSheetId(newId);
  }, []);

  // Expose an updater identical to useState setter for Spreadsheet sync
  const setActiveSheetData: React.Dispatch<React.SetStateAction<string[][]>> = useCallback((action) => {
    setSheets((prevSheets) => prevSheets.map(sheet => {
      if (sheet.id === activeSheetId) {
        const newData = typeof action === 'function' ? action(sheet.data) : action;
        return { ...sheet, data: newData };
      }
      return sheet;
    }));
  }, [activeSheetId]);

  return {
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
  };
}
