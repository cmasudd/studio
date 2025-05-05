
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { DateRange } from 'react-day-picker';
import { Download, Thermometer, Droplet, Zap, Sun, DropletIcon } from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { exportToCSV, exportToExcel } from '@/lib/exportUtils';
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils"; // Import the cn utility function

interface SensorData {
  id: string;
  Fecha: string; // Assuming Fecha is a string like "YYYY-MM-DD HH:MM:SS"
  ph: number;
  EC: number;
  Temp_agua: number;
  Temp_amb: number;
  Hum_amb: number;
}

const API_ENDPOINT = '/api/sensor-data'; // Use the local API route

export function AquaDataDashboard() {
  const { toast } = useToast();
  const [data, setData] = useState<SensorData[]>([]);
  const [filteredData, setFilteredData] = useState<SensorData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const defaultEndDate = new Date();
  const defaultStartDate = startOfMonth(subMonths(defaultEndDate, 1));

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: defaultStartDate,
    to: defaultEndDate,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_ENDPOINT);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      const fetchedData: SensorData[] = await response.json();

      // Sort data by date ascending to ensure correct chart rendering
      const sortedData = fetchedData.sort((a, b) => new Date(a.Fecha).getTime() - new Date(b.Fecha).getTime());

      setData(sortedData);
    } catch (err) {
        console.error("Failed to fetch data:", err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        toast({
          title: "Error Fetching Data",
          description: `Could not fetch data from the sensor. Error: ${err instanceof Error ? err.message : 'Unknown error'}`,
          variant: "destructive",
        });
    } finally {
      setLoading(false);
    }
  }, [toast]); // Removed API_ENDPOINT from dependency array as it's constant now

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!dateRange?.from || !dateRange?.to) {
      // Default to last month if no range selected
      const end = new Date();
      const start = startOfMonth(subMonths(end, 1));
      setFilteredData(
          data.filter(item => {
              const itemDate = new Date(item.Fecha);
              return itemDate >= start && itemDate <= end;
          })
      );
      return;
    }

    const { from, to } = dateRange;
    const filtered = data.filter(item => {
      const itemDate = new Date(item.Fecha);
      // Ensure the comparison includes the start and end dates fully
      const startTime = from.getTime();
      const endTime = new Date(to).setHours(23, 59, 59, 999); // Include the entire end day
      return itemDate.getTime() >= startTime && itemDate.getTime() <= endTime;
    });
    setFilteredData(filtered);

  }, [data, dateRange]);


  const handleExportCSV = () => {
    if (filteredData.length === 0) {
       toast({ title: "No Data", description: "No data available to export for the selected range." });
       return;
    }
    exportToCSV(filteredData, 'AquaData_Insights');
    toast({ title: "Export Successful", description: "Data exported to CSV." });
  };

  const handleExportExcel = () => {
     if (filteredData.length === 0) {
       toast({ title: "No Data", description: "No data available to export for the selected range." });
       return;
    }
    exportToExcel(filteredData, 'AquaData_Insights');
    toast({ title: "Export Successful", description: "Data exported to Excel." });
  };

  const chartConfig = {
    ph: { label: "pH", color: "hsl(var(--chart-1))", icon: DropletIcon },
    EC: { label: "EC (µS/cm)", color: "hsl(var(--chart-2))", icon: Zap },
    Temp_agua: { label: "Water Temp (°C)", color: "hsl(var(--chart-3))", icon: Thermometer },
    Temp_amb: { label: "Env Temp (°C)", color: "hsl(var(--chart-4))", icon: Sun },
    Hum_amb: { label: "Env Humidity (%)", color: "hsl(var(--chart-5))", icon: Droplet },
  } satisfies ChartConfig;


  return (
    <div className="container mx-auto p-4 md:p-8 bg-background text-foreground rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-6 text-primary">AquaData Insights</h1>

      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id="date"
              variant={"outline"}
              className={cn(
                "w-full md:w-[300px] justify-start text-left font-normal",
                !dateRange && "text-muted-foreground"
              )}
            >
              {dateRange?.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, "LLL dd, y")} -{" "}
                    {format(dateRange.to, "LLL dd, y")}
                  </>
                ) : (
                  format(dateRange.from, "LLL dd, y")
                )
              ) : (
                <span>Pick a date range</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={dateRange?.from}
              selected={dateRange}
              onSelect={setDateRange}
              numberOfMonths={2}
            />
          </PopoverContent>
        </Popover>

        <div className="flex gap-2">
          <Button onClick={handleExportCSV} variant="outline" size="sm" disabled={filteredData.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={handleExportExcel} variant="outline" size="sm" disabled={filteredData.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export Excel
          </Button>
        </div>
      </div>

      {loading && <p className="text-center text-muted-foreground">Loading data...</p>}
      {error && <p className="text-center text-destructive">Error loading data: {error}</p>}

      {!loading && !error && filteredData.length === 0 && (
        <p className="text-center text-muted-foreground">No data available for the selected period.</p>
      )}

      {!loading && !error && filteredData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(chartConfig).map(([key, config]) => (
             <Card key={key}>
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                 <CardTitle className="text-sm font-medium flex items-center">
                   <config.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                   {config.label}
                 </CardTitle>
               </CardHeader>
               <CardContent>
                 <ChartContainer config={ { [key as keyof SensorData]: config } } className="h-[200px] w-full">
                   <ResponsiveContainer>
                     <LineChart
                       data={filteredData}
                       margin={{ top: 5, right: 10, left: -20, bottom: 0 }} // Adjusted left margin for Y-axis labels
                     >
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))"/>
                       <XAxis
                         dataKey="Fecha"
                         tickFormatter={(value) => format(new Date(value), 'MM/dd HH:mm')}
                         tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                         angle={-30} // Angle labels slightly
                         textAnchor="end" // Align angled labels
                         height={40} // Increase height for angled labels
                       />
                       <YAxis
                         tickFormatter={(value) => value.toFixed(key === 'ph' ? 2 : 0)} // Adjust precision based on data type
                         domain={['auto', 'auto']}
                         tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                         width={40} // Ensure enough width for Y-axis labels
                       />
                       <ChartTooltip
                         cursor={false}
                         content={<ChartTooltipContent indicator="line" />}
                       />
                       <Line
                         dataKey={key as keyof SensorData} // Cast key to keyof SensorData
                         type="monotone"
                         stroke={config.color}
                         strokeWidth={2}
                         dot={false}
                         name={config.label as string} // Cast label to string
                       />
                     </LineChart>
                   </ResponsiveContainer>
                 </ChartContainer>
               </CardContent>
             </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Define ChartConfig type locally or import if defined elsewhere
type ChartConfig = {
  [k in string]: {
    label: React.ReactNode;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; // Use SVGProps for better type safety with icons
    color: string;
  };
};

// Helper function to ensure keys passed to ChartContainer are valid
function isKeyOfSensorData(key: string): key is keyof SensorData {
    return ['id', 'Fecha', 'ph', 'EC', 'Temp_agua', 'Temp_amb', 'Hum_amb'].includes(key);
}
