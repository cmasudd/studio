import React from 'react';

// Updated SensorData interface to match the provided structure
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
  timestamp: string; // Changed from Fecha to timestamp
}

export type ChartConfig = {
  [k in string]: {
    label: React.ReactNode;
    icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>; // Icon is optional
    color: string;
  };
};
