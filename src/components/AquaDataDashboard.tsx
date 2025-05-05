"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { format } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast"; // Corrected import path
import type { SensorData, ChartConfig } from '@/types'; // Assuming types are defined in '@/types'
import { cn } from "@/lib/utils"; // Import cn utility

// Assuming exportToCSV and exportToExcel are defined in '@/lib/exportUtils'
// You'll need to create this file and functions if they don't exist
const exportToCSV = (data: any[], filename: string) => {
    console.log("Exporting to CSV:", filename, data);
    // Add actual CSV export logic here
    alert("CSV Export functionality not yet implemented.");
};

const exportToExcel = (data: any[], filename: string) => {
    console.log("Exporting to Excel:", filename, data);
    // Add actual Excel export logic here
    alert("Excel Export functionality not yet implemented.");
};


const chartConfig = {
  ph: { label: "pH", color: "hsl(var(--chart-1))" },
  temperature: { label: "Temp (°C)", color: "hsl(var(--chart-2))" },
  ec: { label: "EC (µS/cm)", color: "hsl(var(--chart-3))" },
  environmental_temperature: {
    label: "Env Temp (°C)",
    color: "hsl(var(--chart-4))",
  },
  humidity: { label: "Humidity (%)", color: "hsl(var(--chart-5))" },
} satisfies ChartConfig;

// Define the structure of the raw data items based on the example
interface RawSensorData {
  idDato: number; // Assuming idDato is the unique ID
  timestamp: string; // Assuming Fecha is the timestamp string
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
  idSensor: number;
  lat: number | null;
  lon: number | null;
}


// Define the structure of the processed data for charts
interface ProcessedSensorData {
    timestamp: string; // Formatted timestamp string for the x-axis
    ph: number | null;
    temperature: number | null;
    ec: number | null;
    environmental_temperature: number | null;
    humidity: number | null;
    peso: number | null;
    // Add other properties if needed, mapping from RawSensorData
  }


export function AquaDataDashboard() {
  const { toast } = useToast();
  const [rawData, setRawData] = useState<SensorData[]>([]);
  const [processedData, setProcessedData] = useState<ProcessedSensorData[]>([]); // Use the specific processed type
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("all"); // Default to 'all' initially

  const processAndSetData = useCallback((data: SensorData[]) => {
      if (!data || data.length === 0) {
          console.log("No data to process.");
          setProcessedData([]);
          return;
      }
      try {
           console.log("Processing raw data:", data.slice(0, 5)); // Log first 5 raw items
           const processed = data
             .map(item => {
               // Attempt to parse the timestamp. Handle potential errors.
               let timestampDate: Date | null = null;
               try {
                 // Replace space with 'T' if necessary for ISO 8601 compliance
                 const isoTimestamp = item.timestamp.includes('T') ? item.timestamp : item.timestamp.replace(' ', 'T');
                 timestampDate = new Date(isoTimestamp);
                 if (isNaN(timestampDate.getTime())) {
                   console.warn("Invalid date parsed:", item.timestamp, "->", timestampDate);
                   timestampDate = null; // Mark as invalid if parsing fails
                 }
               } catch (e) {
                 console.warn("Error parsing date:", item.timestamp, e);
                 timestampDate = null;
               }

               // Map API fields to chartConfig keys. Handle potential nulls by mapping to null or 0.
               // Also ensure the values are numbers or null
               const getNumberOrNull = (value: any): number | null => {
                 const num = Number(value);
                 return isNaN(num) ? null : num;
               };


               return {
                 timestampDate: timestampDate, // Keep Date object for sorting/filtering
                 // Use the correct field names from the API response structure
                 ph: getNumberOrNull(item.pH1),
                 temperature: getNumberOrNull(item.temLiqui1),
                 ec: getNumberOrNull(item.electro1),
                 environmental_temperature: getNumberOrNull(item.tempExt),
                 humidity: getNumberOrNull(item.hum),
                 peso: getNumberOrNull(item.peso),
               };
             })
             .filter(item => item.timestampDate !== null) // Filter out items with invalid dates
             .sort((a, b) => a.timestampDate!.getTime() - b.timestampDate!.getTime()) // Sort by date, use non-null assertion
             .map(item => ({
               // Format timestamp for display on the chart *after* sorting
               timestamp: format(item.timestampDate!, 'yyyy-MM-dd HH:mm'), // Use non-null assertion
               ph: item.ph,
               temperature: item.temperature,
               ec: item.ec,
               environmental_temperature: item.environmental_temperature,
               humidity: item.humidity,
               peso: item.peso,
             }));

           console.log("Processed data for chart:", processed.slice(0,5));
           setProcessedData(processed);
      } catch (processingError: any) {
          console.error("Error processing data:", processingError);
          setError("Failed to process sensor data: " + processingError.message);
          setProcessedData([]);
          toast({
              title: "Data Processing Error",
              description: "Could not process the fetched sensor data.",
              variant: "destructive",
          });
      }
  }, [toast]); // processAndSetData depends on toast

  const fetchData = useCallback(async (/* range: string */) => { // Range parameter currently unused
    setLoading(true);
    setError(null);
    // Keep previous raw data for filtering
    // Reset processed data before fetching new full set
    setProcessedData([]);
    const url = `/api/sensor-data`; // Using the local API route

    try {
      console.log(`Fetching data from: ${url}`);
      const response = await fetch(url);
      console.log(`Response status: ${response.status}`);

      if (!response.ok) {
        let errorText = `Failed to fetch sensor data. Status: ${response.status}`;
        try {
          const errorBody = await response.text();
          console.error(`API error response: ${errorBody.substring(0, 500)}...`);
          errorText += ` - ${errorBody.substring(0, 200)}`;
        } catch (textError) {
          console.error('Could not read error response body:', textError);
        }
        throw new Error(errorText);
      }

      let fetchedDataJson;
      try {
          fetchedDataJson = await response.json();
      } catch (jsonError) {
          console.error('Error parsing JSON response from external API:', jsonError);
          // Attempt to read as text for better debugging
          const responseText = await response.text();
          console.error('Raw response text (first 500 chars):', responseText.substring(0, 500));
          throw new Error('Received invalid JSON from sensor API');
      }

      // *** Check if the response has the 'data' property and it's an array ***
      if (typeof fetchedDataJson === 'object' && fetchedDataJson !== null && Array.isArray(fetchedDataJson.data)) {
         const sensorDataArray = fetchedDataJson.data as SensorData[];
         console.log("Fetched raw data array (from data property):", sensorDataArray.slice(0, 5));
         setRawData(sensorDataArray); // Store the raw array
         processAndSetData(sensorDataArray); // Process the array within 'data'
     } else if (Array.isArray(fetchedDataJson)) {
         // Handle case where the API returns the array directly
         const sensorDataArray = fetchedDataJson as SensorData[];
         console.log("Fetched raw data array (direct):", sensorDataArray.slice(0, 5));
         setRawData(sensorDataArray); // Store raw data for potential export
         processAndSetData(sensorDataArray); // Process data for charts
      } else {
        console.error('Unexpected API response structure. Expected an object with a "data" array or an array directly.', fetchedDataJson);
        throw new Error('Received unexpected data structure from sensor API.');
      }

    } catch (err: any) {
      console.error("Failed to fetch or process data:", err);
      setError(err.message || 'An unknown error occurred');
      toast({
        title: "Error",
        description: `Could not fetch or process data: ${err.message}`,
        variant: "destructive",
      });
      setRawData([]); // Clear raw data on error
      setProcessedData([]); // Clear processed data on error
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast, processAndSetData]); // Removed selectedTimeRange from dependencies for now

  useEffect(() => {
    fetchData(); // Fetch initial data
    const intervalId = setInterval(fetchData, 300000); // Refresh every 5 minutes
    return () => clearInterval(intervalId); // Cleanup on unmount
  }, [fetchData]); // Only run on mount and when fetchData changes

  // Filter data based on selected time range
  const handleTimeRangeChange = (value: string) => {
    setSelectedTimeRange(value);
    if (!rawData || rawData.length === 0) {
        console.log("Raw data is empty, cannot filter.");
        setProcessedData([]); // Clear processed data if raw data is empty
        return;
    }
    console.log(`Filtering data for range: ${value}`);

    const now = new Date();
    let startTime: Date | null = null;

    switch(value) {
        case '1h': startTime = new Date(now.getTime() - 60 * 60 * 1000); break;
        case '6h': startTime = new Date(now.getTime() - 6 * 60 * 60 * 1000); break;
        case '24h': startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000); break;
        case '7d': startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break;
        case '30d': startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
        case 'all':
        default: startTime = null; // No start time filter needed
    }

    const filteredRawData = startTime
      ? rawData.filter(item => {
          try {
            const isoTimestamp = item.timestamp.includes('T') ? item.timestamp : item.timestamp.replace(' ', 'T');
            const itemDate = new Date(isoTimestamp);
            return !isNaN(itemDate.getTime()) && itemDate >= startTime!;
          } catch (e) {
            console.warn("Error parsing date during filter:", item.timestamp, e);
            return false;
          }
        })
      : [...rawData]; // Use a copy for 'all' to avoid modifying original

    console.log(`Filtered raw data count for ${value}: ${filteredRawData.length}`);
    processAndSetData(filteredRawData); // Process the filtered *raw* data
  };

    // Export handlers
    const handleExportCSV = () => {
        if (processedData.length > 0) {
            exportToCSV(processedData, `sensor_data_${selectedTimeRange}`);
        } else {
            toast({ title: "No data to export", variant: "destructive" });
        }
    };

    const handleExportExcel = () => {
        if (processedData.length > 0) {
            exportToExcel(processedData, `sensor_data_${selectedTimeRange}`);
        } else {
            toast({ title: "No data to export", variant: "destructive" });
        }
    };

    const renderChart = (dataKey: keyof ChartConfig, title: string) => {
        // Ensure dataKey exists in chartConfig before accessing its properties
        const config = chartConfig[dataKey];
        if (!config) {
            console.warn(`No chart configuration found for key: ${dataKey}`);
            return null; // Or render a placeholder/error message
        }

        return (
            <Card key={dataKey}>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent className="pl-2">
                    {/* Use ResponsiveContainer for better layout */}
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={processedData} margin={{ left: 12, right: 12, top: 5, bottom: 20 }}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" />
                            <XAxis
                                dataKey="timestamp"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => {
                                    try {
                                        // Dynamic formatting based on range or data density
                                        if (!value) return "";
                                        const date = new Date(value);
                                        if(isNaN(date.getTime())) return "";

                                        if (selectedTimeRange === '1h' || selectedTimeRange === '6h') {
                                            return format(date, "HH:mm");
                                        } else if (selectedTimeRange === '24h') {
                                            return format(date, "HH:mm"); // Maybe HH:mm is enough for 24h too
                                        } else {
                                             return format(date, "MM/dd HH:mm"); // Date and time for longer ranges
                                        }
                                    } catch (e) {
                                        console.warn("Invalid date format for tick:", value, e);
                                        return "";
                                    }
                                }}
                                angle={-30} // Slightly angle labels
                                textAnchor="end" // Adjust anchor for angled labels
                                interval="preserveStartEnd" // Show first and last tick
                                // Consider adding minTickGap for density control
                                // minTickGap={50} // Example: minimum pixels between ticks
                            />
                            <YAxis
                                dataKey={dataKey}
                                type="number"
                                domain={['auto', 'auto']} // Let recharts determine the domain
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => typeof value === 'number' ? value.toFixed(1) : value} // Adjust precision
                                width={50} // Adjust width if needed
                            />
                            <Tooltip
                                content={({ active, payload, label }) => {
                                    if (active && payload && payload.length) {
                                        const currentItem = payload[0];
                                        const itemConfig = chartConfig[currentItem.name as keyof ChartConfig];
                                        return (
                                        <div className="rounded-lg border bg-background p-2 shadow-sm">
                                            <div className="grid grid-cols-2 gap-2">
                                            <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                {itemConfig?.label || currentItem.name}
                                                </span>
                                                <span className="font-bold text-foreground">
                                                 {typeof currentItem.value === 'number' ? currentItem.value.toFixed(2) : currentItem.value}
                                                </span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                Time
                                                </span>
                                                <span className="font-bold text-foreground">
                                                 {format(new Date(label), 'Pp')} {/* More detailed time format */}
                                                </span>
                                            </div>
                                            </div>
                                        </div>
                                        );
                                    }
                                    return null;
                                }}
                                wrapperStyle={{ outline: 'none' }} // Remove default outline if desired
                            />

                            <Legend />
                            <Line
                                dataKey={dataKey}
                                type="monotone"
                                stroke={config.color} // Use color from chartConfig
                                strokeWidth={2}
                                dot={false}
                                name={config.label as string} // Use label from chartConfig
                                connectNulls // Important if you have missing data points
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        );
    };


  return (
    <div className={cn("container", "mx-auto", "p-4", "md:p-8", "bg-background", "text-foreground", "rounded-lg", "shadow-lg", "w-full")}>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h1 className={cn("text-3xl", "font-bold", "text-primary")}>AquaData Insights</h1>
        <div className="flex items-center gap-2 flex-wrap">
         {/* Date Range Selector */}
          <Select value={selectedTimeRange} onValueChange={handleTimeRangeChange}>
             <SelectTrigger className="w-[180px]">
               <SelectValue placeholder="Select time range" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="1h">Last Hour</SelectItem>
               <SelectItem value="6h">Last 6 Hours</SelectItem>
               <SelectItem value="24h">Last 24 Hours</SelectItem>
               <SelectItem value="7d">Last 7 Days</SelectItem>
               <SelectItem value="30d">Last 30 Days</SelectItem>
               <SelectItem value="all">All Time</SelectItem>
             </SelectContent>
           </Select>
          <Button onClick={handleExportCSV} variant="outline" size="sm" disabled={processedData.length === 0}>Export CSV</Button>
          <Button onClick={handleExportExcel} variant="outline" size="sm" disabled={processedData.length === 0}>Export Excel</Button>
          <Button onClick={() => fetchData(selectedTimeRange)} variant="secondary" size="sm" disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center h-64">
          <p className="text-muted-foreground">Loading data...</p>
          {/* You could add a spinner component here for better UX */}
          {/* <Spinner size="large" /> */}
        </div>
      )}
      {error && !loading && ( // Only show error if not loading
         <Card className="bg-destructive/10 border-destructive text-destructive-foreground">
           <CardHeader>
             <CardTitle>Error Loading Data</CardTitle>
           </CardHeader>
           <CardContent>
             <p>{error}</p>
             <Button variant="outline" size="sm" onClick={() => fetchData(selectedTimeRange)} className="mt-4">
                Retry
             </Button>
           </CardContent>
         </Card>
      )}

      {!loading && !error && processedData.length === 0 && (
        <Card className="text-center py-10">
          <CardHeader>
            <CardTitle>No Data Available</CardTitle>
          </CardHeader>
          <CardContent>
             <p className="text-muted-foreground">No sensor data found for the selected time range or the API returned no data.</p>
          </CardContent>
        </Card>
      )}

      {!loading && !error && processedData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.keys(chartConfig).map((key) =>
            renderChart(key as keyof ChartConfig, chartConfig[key as keyof ChartConfig].label as string)
          )}
        </div>
      )}
    </div>
  );
}

// --- Chart Components (Assuming these exist or are imported) ---
// Replace with your actual implementations or imports if needed.
// These are basic placeholders to satisfy the compiler.

const ChartContainer = ({ children, className, config }: { children: React.ReactNode, className?: string, config: any }) => (
  <div className={cn("chart-container", className)} style={config}> {/* Use config to avoid unused var error */}
    {children}
  </div>
);

const ChartTooltipContent = ({ formatter, labelFormatter, hideLabel, ...props }: any) => {
    // Basic placeholder - Implement actual tooltip logic here
    if (!props.active || !props.payload?.length) return null;

    const label = labelFormatter ? labelFormatter(props.label, props.payload) : props.label;
    return (
        <div className="p-2 bg-background border rounded shadow-sm">
            {!hideLabel && <div className="font-medium">{label}</div>}
            {props.payload.map((item: any, index: number) => {
                const formatted = formatter ? formatter(item.value, item.name, item, index, item.payload) : `${item.name}: ${item.value}`;
                return <div key={index}>{formatted}</div>;
            })}
        </div>
    );
};

const ChartLegendContent = ({ payload }: { payload?: any[] }) => {
  // Basic placeholder
  if (!payload) return null;
  return (
    <div className="flex justify-center gap-4 text-xs">
      {payload.map((entry: any, index: number) => (
        <div key={`item-${index}`} style={{ color: entry.color }} className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
          {entry.value}
        </div>
      ))}
    </div>
  );
};
