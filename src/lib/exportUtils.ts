import * as XLSX from 'xlsx';
import { format } from 'date-fns'; // Optional: if you need date formatting within export
import type { ProcessedSensorData } from '@/types'; // Import the processed data type

/**
 * Converts an array of ProcessedSensorData objects to CSV format and triggers download.
 * @param data The array of ProcessedSensorData objects.
 * @param filename The desired filename for the downloaded CSV file (without extension).
 */
export function exportToCSV(data: ProcessedSensorData[], filename: string): void {
  if (!data || data.length === 0) {
    console.warn('No data provided for CSV export.');
    return;
  }

  // Dynamically get headers from the first object keys
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','), // Header row
    ...data.map(row =>
      headers.map(fieldName => {
        // Handle potential commas or quotes in string values
        const value = (row as any)[fieldName]; // Access value using the header key
        // Format numbers to a fixed precision if desired, handle nulls
        let formattedValue = value;
        if (typeof value === 'number') {
            formattedValue = value.toFixed(2); // Example: format numbers to 2 decimal places
        } else if (value === null || typeof value === 'undefined') {
            formattedValue = ''; // Represent null/undefined as empty string in CSV
        } else if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
             // Enclose in quotes if it contains comma, quote, or newline
             formattedValue = `"${value.replace(/"/g, '""')}"`;
        }
        return formattedValue;
      }).join(',')
    )
  ];

  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
}


/**
 * Converts an array of ProcessedSensorData objects to Excel format (XLSX) and triggers download.
 * @param data The array of ProcessedSensorData objects.
 * @param filename The desired filename for the downloaded Excel file (without extension).
 */
export function exportToExcel(data: ProcessedSensorData[], filename: string): void {
  if (!data || data.length === 0) {
    console.warn('No data provided for Excel export.');
    return;
  }

  // Data is already processed, so it should be suitable for json_to_sheet
  const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
  const workbook: XLSX.WorkBook = { Sheets: { 'Sensor Data': worksheet }, SheetNames: ['Sensor Data'] };

  // Generate XLSX file and trigger download
  const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
  triggerDownload(blob, `${filename}.xlsx`);
}


/**
 * Helper function to trigger file download in the browser.
 * @param blob The Blob object containing the file data.
 * @param filename The desired filename for the download.
 */
function triggerDownload(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  if (link.download !== undefined) { // Feature detection
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Clean up the object URL
  } else {
    // Fallback for older browsers (optional, less common now)
    console.error('Browser does not support automatic download triggering.');
    // You could potentially use window.navigator.msSaveBlob for IE
  }
}
