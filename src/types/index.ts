// Define the structure of the raw data coming from the API
export interface SensorData {
  idDato?: number; // Assuming this is the primary key, make it optional if sometimes missing
  idSensor?: number;
  Fecha: string; // Original timestamp string from API
  pH1: number | null;
  pH2: number | null;
  pH3: number | null;
  temLiqui1: number | null;
  temLiqui2: number | null;
  temLiqui3: number | null;
  electro1: number | null;
  electro2: number | null;
  electro3: number | null;
  tempExt: number | null;
  hum: number | null;
  peso?: number | null; // Assuming peso might be optional
  lat?: number | null; // Added optional lat/lon based on sample, adjust if always present
  lon?: number | null;
  timestamp: string; // This will be the formatted timestamp string used for display
  timestampDate?: Date; // Optional: Store the Date object for sorting/filtering
}


// Define the structure of the data after processing for the chart
export interface ProcessedSensorData {
  timestamp: string; // Formatted timestamp string for display (e.g., 'yyyy-MM-dd HH:mm:ss')
  timestampDate?: Date; // Optional: Keep the Date object for internal use like sorting
  pH1: number | null;
  pH2: number | null;
  pH3: number | null;
  temp1: number | null;
  temp2: number | null;
  temp3: number | null;
  ec1: number | null;
  ec2: number | null;
  ec3: number | null;
  environmental_temperature: number | null;
  humidity: number | null;
  peso: number | null;
}


// Define the structure for chart configuration
export type ChartConfig = {
  // Use keys from ProcessedSensorData (excluding timestamp fields)
  [key in keyof Omit<ProcessedSensorData, 'timestamp' | 'timestampDate'>]?: {
    label: React.ReactNode;
    color: string;
    icon?: React.ComponentType; // Optional icon component
  };
};