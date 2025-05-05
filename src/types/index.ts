import React from 'react';

// Raw sensor data structure from the API
export interface SensorData {
  electro1: number | null;
  electro2: number | null;
  electro3: number | null;
  hum: number | null;
  idDato: number;
  idSensor: number;
  lat: number | null;
  lon: number | null;
  pH1: number | null;
  pH2: number | null;
  pH3: number | null;
  peso: number | null;
  temLiqui1: number | null;
  temLiqui2: number | null;
  temLiqui3: number | null;
  tempExt: number | null;
  timestamp: string; // Raw timestamp string from API
}

// Processed data structure specifically for charts and potentially export
// Includes individual readings now
export interface ProcessedSensorData {
  timestamp: string; // Formatted timestamp string for the x-axis
  ph1: number | null;
  ph2: number | null;
  ph3: number | null;
  ec1: number | null;
  ec2: number | null;
  ec3: number | null;
  temp1: number | null;
  temp2: number | null;
  temp3: number | null;
  environmental_temperature: number | null;
  humidity: number | null;
  peso: number | null;
  // Add other processed fields if needed
}


export type ChartConfig = {
  [k in string]: {
    label: React.ReactNode;
    icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>; // Icon is optional
    color: string;
  };
};
