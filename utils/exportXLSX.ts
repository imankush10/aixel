import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { Sheet } from "@/hooks/useSpreadsheet";

export const downloadXLSX = async (sheets: Sheet[], filename = "spreadsheet.xlsx") => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AI Excel Clone";
  workbook.created = new Date();

  sheets.forEach((sheet) => {
    // some name sanitation just in case
    const safeName = sheet.name.replace(/[\\/*?:\[\]]/g, "_").substring(0, 31);
    const worksheet = workbook.addWorksheet(safeName);

    // Add rows sequentially
    sheet.data.forEach((row) => {
      worksheet.addRow(row);
    });

    // Apply some minimal styling to header (Optional but nice)
    if (sheet.data.length > 0) {
      const firstRow = worksheet.getRow(1);
      firstRow.font = { bold: true };
    }
  });

  // Generate buffer and save
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  saveAs(blob, filename);
};
