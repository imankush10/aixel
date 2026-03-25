"use client";

import { useEffect, useRef } from "react";
import { HotTable } from "@handsontable/react";
import { registerAllModules } from "handsontable/registry";
import "handsontable/styles/handsontable.min.css";
import "handsontable/styles/ht-theme-main.min.css";

// Register Handsontable's modules
registerAllModules();

interface SpreadsheetProps {
  data: string[][];
  setData: React.Dispatch<React.SetStateAction<string[][]>>;
}

export function Spreadsheet({ data, setData }: SpreadsheetProps) {
  // When Handsontable changes, if it's a manual edit, update parent state
  const afterChange = (changes: any[] | null, source: string) => {
    // Only react to manual edits or autofill to avoid infinite loops if 'loadData' triggers it
    if (!changes || source === "loadData") return;

    setData((prev) => {
      const newData = [...prev.map(row => [...row])];
      changes.forEach(([row, prop, oldValue, newValue]) => {
        if (oldValue !== newValue) {
          // Handontable might add rows internally, ensure we don't crash
          if (!newData[row]) {
            newData[row] = [];
          }
          newData[row][prop as number] = newValue;
        }
      });
      return newData;
    });
  };

  return (
    <div id="hot-app" className="absolute inset-0 bg-gray-950 [&>div]:w-full [&>div]:h-full">
      <HotTable
        data={data}
        rowHeaders={true}
        colHeaders={true}
        height="100%"
        width="100%"
        contextMenu={true}
        manualRowResize={true}
        manualColumnResize={true}
        afterChange={afterChange}
        licenseKey="non-commercial-and-evaluation" // for Handsontable
      />
    </div>
  );
}
