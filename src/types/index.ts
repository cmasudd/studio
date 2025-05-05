export interface SensorData {
    id: string; // Assuming id is always present
    timestamp: string; // String format from API
    ph1: number | null; // Adjusted to match actual API keys
    ph2: number | null;
    ph3: number | null;
    ec1: number | null; // Changed from electro1
    ec2: number | null; // Changed from electro2
    ec3: number | null; // Changed from electro3
    tempExt: number | null; // Changed from environmental_temperature
    hum: number | null; // Changed from humidity
    temLiqui1: number | null; // Changed from temp1
    temLiqui2: number | null; // Changed from temp2
    temLiqui3: number | null; // Changed from temp3
    peso: number | null; // Assuming peso is number or null
  }

  // Keep ProcessedSensorData as is, as it represents the structured data for the chart
  export interface ProcessedSensorData {
    timestamp: string; // Formatted timestamp string for the x-axis
    pH1: number | null;
    pH2: number | null;
    pH3: number | null;
    ec1: number | null;
    ec2: number | null;
    ec3: number | null;
    temp1: number | null;
    temp2: number | null;
    temp3: number | null;
    environmental_temperature: number | null;
    humidity: number | null;
    peso: number | null;
  }


  export type ChartConfig = {
    [key: string]: {
      label: React.ReactNode;
      color: string;
      icon?: React.ComponentType<{ className?: string }>;
    };
  };
  