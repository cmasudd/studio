import React from 'react';

export interface SensorData {
  id: string;
  Fecha: string; // Keep as string, parse when needed
  ph: number;
  EC: number;
  Temp_agua: number;
  Temp_amb: number;
  Hum_amb: number;
}

export type ChartConfig = {
  [k in string]: {
    label: React.ReactNode;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    color: string;
  };
};
