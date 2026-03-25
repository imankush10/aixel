import ExcelJS from "exceljs";

export interface ImportedSheet {
  id: string; // will be generated, but good to have type
  name: string;
  data: string[][];
}

export const importXLSX = async (file: File): Promise<ImportedSheet[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  const parsedSheets: ImportedSheet[] = [];

  workbook.eachSheet((worksheet) => {
    const data: string[][] = [];
    
    // exceljs is 1-indexed. rowCount might not reflect truly empty rows at start, but eachRow iterates all rows with values
    worksheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
      // pad empty rows if skipped. For simple imports, rowNumber is exact.
      while (data.length < rowNumber - 1) {
        data.push([]); // fill skipped rows
      }

      const rowData: string[] = [];
      // To ensure we get all values including empty cells, iterate by cell count
      const colCount = worksheet.columnCount || row.cellCount;
      for (let i = 1; i <= colCount; i++) {
        const cell = row.getCell(i);
        // Handle various cell values (formulas, text, numbers)
        let val = cell.value;
        if (cell.type === ExcelJS.ValueType.Formula && (cell.value as any)?.result !== undefined) {
          val = (cell.value as any).result;
        } else if (cell.value instanceof Date) {
          val = cell.value.toISOString().split("T")[0];
        } else if (val === null || val === undefined) {
          val = "";
        }
        
        rowData.push(String(val));
      }
      data.push(rowData);
    });

    // ensure all rows have same length safely
    const maxCols = Math.max(...data.map(r => r.length), 0);
    const normalizedData = data.map(r => {
      const newRow = [...r];
      while (newRow.length < maxCols) newRow.push("");
      return newRow;
    });

    parsedSheets.push({
      id: Math.random().toString(36).substring(2, 9),
      name: worksheet.name,
      data: normalizedData.length > 0 ? normalizedData : [[""]],
    });
  });

  return parsedSheets;
};
