import * as XLSX from 'xlsx';

interface SensorData {
  id: string;
  Fecha: string;
  ph: number;
  EC: number;
  Temp_agua: number;
  Temp_amb: number;
  Hum_amb: number;
}

/**
 * Converts an array of SensorData objects to CSV format and triggers download.
 * @param data The array of SensorData objects.
 * @param filename The desired filename for the downloaded CSV file (without extension).
 */
export function exportToCSV(data: SensorData[], filename: string): void {
  if (!data || data.length === 0) {
    console.warn('No data provided for CSV export.');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','), // Header row
    ...data.map(row =>
      headers.map(fieldName => {
        // Handle potential commas or quotes in string values
        const value = (row as any)[fieldName];
        const formattedValue = typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
        return formattedValue;
      }).join(',')
    )
  ];

  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
}


/**
 * Converts an array of SensorData objects to Excel format (XLSX) and triggers download.
 * @param data The array of SensorData objects.
 * @param filename The desired filename for the downloaded Excel file (without extension).
 */
export function exportToExcel(data: SensorData[], filename: string): void {
  if (!data || data.length === 0) {
    console.warn('No data provided for Excel export.');
    return;
  }

  // Prepare data for worksheet: Convert dates if necessary, handle headers
  const worksheetData = data.map(row => ({
    ...row,
    // Optionally format Date string if needed for Excel, though usually strings work fine
    // Fecha: format(new Date(row.Fecha), 'yyyy-MM-dd HH:mm:ss') // Example using date-fns
  }));

  const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };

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
