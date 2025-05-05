import * as XLSX from 'xlsx';

/**
 * Converts an array of data objects into a CSV string.
 * @param data The array of data objects.
 * @returns The CSV string representation of the data.
 */
function convertToCSV(data: Record<string, any>[]): string {
  if (!data || data.length === 0) {
    return '';
  }
  const header = Object.keys(data[0]);
  const headerString = header.join(',');

  // Convert rows
  const rows = data.map(row => {
    return header.map(fieldName => {
      let cellValue = row[fieldName];
      // Handle null or undefined values
      if (cellValue === null || cellValue === undefined) {
        return '';
      }
      // Escape double quotes by doubling them
      cellValue = String(cellValue).replace(/"/g, '""');
      // If the value contains a comma, newline, or double quote, enclose it in double quotes
      if (String(cellValue).includes(',') || String(cellValue).includes('\n') || String(cellValue).includes('"')) {
        cellValue = `"${cellValue}"`;
      }
      return cellValue;
    }).join(',');
  });

  return [headerString, ...rows].join('\n');
}

/**
 * Triggers a file download in the browser.
 * @param blob The Blob object containing the file data.
 * @param filename The desired filename for the download.
 */
function triggerDownload(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports data to a CSV file and triggers download.
 * @param data The array of data objects to export.
 * @param filename The desired filename for the CSV file (without extension).
 */
export const exportToCSV = (data: Record<string, any>[], filename: string): void => {
  const csvString = convertToCSV(data);
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
};

/**
 * Exports data to an Excel file (XLSX) and triggers download.
 * @param data The array of data objects to export.
 * @param filename The desired filename for the Excel file (without extension).
 */
export const exportToExcel = (data: Record<string, any>[], filename: string): void => {
  const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
  const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
  triggerDownload(blob, `${filename}.xlsx`);
};
