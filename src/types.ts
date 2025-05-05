export interface SensorData {
    id: string;
    timestamp: string; // Expecting ISO 8601 format string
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
    peso: number | null;
}

export interface ProcessedSensorData {
    timestamp: string; // Formatted for display
    timestampDate: Date; // Keep the Date object for potential use
    pH1: number | null;
    pH2: number | null;
    pH3: number | null;
    temp1: number | null;
    temp2: number | null;
    temp3: number | null;
    ec1: number | null; // Electrical Conductivity
    ec2: number | null;
    ec3: number | null;
    environmental_temperature: number | null;
    humidity: number | null;
    peso: number | null;
}


export interface ChartConfig {
    [key: string]: {
      label: string;
      color: string;
      icon?: React.ComponentType<{ className?: string }>; // Optional icon component
    };
  }
