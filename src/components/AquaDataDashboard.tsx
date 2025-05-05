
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
import { useToast } from "@/hooks/use-toast";
import type { SensorData, ChartConfig, ProcessedSensorData } from '@/types';
import { cn } from "@/lib/utils";
import { exportToCSV, exportToExcel } from "@/lib/exportUtils";
import { ChartTooltipContent } from '@/components/ui/chart'; // Import ChartTooltipContent

const API_ENDPOINT = '/api/sensor-data'; // Use the local API route

// Updated chartConfig to include individual readings
const chartConfig = {
  ph1: { label: "pH 1", color: "hsl(var(--chart-1))" },
  ph2: { label: "pH 2", color: "hsl(120, 70%, 40%)" }, // Added pH2
  ph3: { label: "pH 3", color: "hsl(180, 70%, 40%)" }, // Added pH3
  temp1: { label: "Temp 1 (°C)", color: "hsl(var(--chart-2))" },
  temp2: { label: "Temp 2 (°C)", color: "hsl(30, 70%, 50%)" }, // Added Temp2
  temp3: { label: "Temp 3 (°C)", color: "hsl(60, 70%, 50%)" }, // Added Temp3
  ec1: { label: "EC 1 (µS/cm)", color: "hsl(var(--chart-3))" },
  ec2: { label: "EC 2 (µS/cm)", color: "hsl(270, 70%, 60%)" }, // Added EC2
  ec3: { label: "EC 3 (µS/cm)", color: "hsl(300, 70%, 60%)" }, // Added EC3
  environmental_temperature: {
    label: "Env Temp (°C)",
    color: "hsl(var(--chart-4))",
  },
  humidity: { label: "Humidity (%)", color: "hsl(var(--chart-5))" },
  peso: { label: "Peso", color: "hsl(240, 40%, 60%)" }, // Added Peso
} satisfies ChartConfig;


export function AquaDataDashboard() {
  const { toast } = useToast();
  const [rawData, setRawData] = useState<SensorData[]>([]); // Store raw data for potential filtering/export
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
               let timestampDate: Date | null = null;
               try {
                 // Attempt to handle both 'T' and space separators
                 const isoTimestamp = item.timestamp.includes('T') ? item.timestamp : item.timestamp.replace(' ', 'T');
                 timestampDate = new Date(isoTimestamp);
                 if (isNaN(timestampDate.getTime())) {
                   console.warn("Invalid date parsed:", item.timestamp, "->", timestampDate);
                   timestampDate = null;
                 }
               } catch (e) {
                 console.warn("Error parsing date:", item.timestamp, e);
                 timestampDate = null;
               }

               const getNumberOrNull = (value: any): number | null => {
                 // Explicitly check for -127 and treat as null
                 if (value === -127) return null;
                 const num = Number(value);
                 return isNaN(num) ? null : num;
               };

               // Map individual sensor readings directly
               return {
                 timestampDate: timestampDate,
                 ph1: getNumberOrNull(item.pH1),
                 ph2: getNumberOrNull(item.pH2),
                 ph3: getNumberOrNull(item.pH3),
                 temp1: getNumberOrNull(item.temLiqui1),
                 temp2: getNumberOrNull(item.temLiqui2),
                 temp3: getNumberOrNull(item.temLiqui3),
                 ec1: getNumberOrNull(item.electro1),
                 ec2: getNumberOrNull(item.electro2),
                 ec3: getNumberOrNull(item.electro3),
                 environmental_temperature: getNumberOrNull(item.tempExt),
                 humidity: getNumberOrNull(item.hum),
                 peso: getNumberOrNull(item.peso),
               };
             })
             .filter(item => item.timestampDate !== null) // Filter out items with invalid dates
             .sort((a, b) => a.timestampDate!.getTime() - b.timestampDate!.getTime()) // Sort by date, use non-null assertion
             .map(({ timestampDate, ...rest }) => ({ // Destructure to remove timestampDate
               // Format timestamp for display on the chart *after* sorting
               timestamp: format(timestampDate!, 'yyyy-MM-dd HH:mm'), // Use non-null assertion
               ...rest, // Spread the rest of the properties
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

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    console.log(`Fetching data from: ${API_ENDPOINT}`);

    try {
      const response = await fetch(API_ENDPOINT);
      console.log(`Response status: ${response.status}`);

      if (!response.ok) {
        let errorText = `HTTP error! status: ${response.status}`;
        try {
          const errorBody = await response.text();
          console.error(`API error response body: ${errorBody.substring(0, 500)}...`);
          errorText += ` - ${errorBody.substring(0, 100)}`;
        } catch (textError) {
          console.error('Could not read error response body:', textError);
        }
        throw new Error(errorText);
      }

      let fetchedDataJson;
      try {
        fetchedDataJson = await response.json();
      } catch (jsonError) {
        console.error('Error parsing JSON response from API:', jsonError);
         const responseText = await response.text(); // Get raw text if JSON fails
         console.error('Raw response text:', responseText.substring(0, 500)); // Log part of raw response
        throw new Error('Received invalid JSON from sensor API');
      }

       // Now expect an object with a 'data' array property
       if (typeof fetchedDataJson === 'object' && fetchedDataJson !== null && Array.isArray(fetchedDataJson.data)) {
         const sensorDataArray = fetchedDataJson.data as SensorData[];
         console.log("Fetched raw data array:", sensorDataArray.slice(0, 5));
         setRawData(sensorDataArray); // Store the raw array
         processAndSetData(sensorDataArray); // Process the fetched array
      } else {
        // This case should ideally not happen if the API route works correctly
        console.error('Unexpected API response structure. Expected an object with a "data" array.', fetchedDataJson);
        throw new Error('Received unexpected data structure from sensor API.');
      }

    } catch (err) {
      console.error("Failed to fetch or process data:", err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
      setRawData([]); // Clear raw data on error
      setProcessedData([]); // Clear processed data on error
      toast({
        title: "Error Fetching Data",
        description: `Could not fetch data from the sensor. Error: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [processAndSetData, toast]);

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
            // Use the same parsing logic as in processAndSetData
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

    // Export handlers - Ensure they use processedData
    const handleExportCSV = () => {
        if (processedData.length > 0) {
            exportToCSV(processedData, `sensor_data_${selectedTimeRange}`);
            toast({ title: "Exporting CSV..." });
        } else {
            toast({ title: "No data to export", description: "Please select a time range with data.", variant: "destructive" });
        }
    };

    const handleExportExcel = () => {
        if (processedData.length > 0) {
            exportToExcel(processedData, `sensor_data_${selectedTimeRange}`);
            toast({ title: "Exporting Excel..." });
        } else {
            toast({ title: "No data to export", description: "Please select a time range with data.", variant: "destructive" });
        }
    };

    // Updated renderChart function to accept a string key
    const renderChart = (dataKey: string, title: string) => {
        // Ensure dataKey exists in chartConfig before accessing its properties
        const config = chartConfig[dataKey as keyof ChartConfig];
        if (!config) {
            return null; // Don't render if no config
        }

        return (
            <Card key={String(dataKey)}>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent className="pl-2">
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
                                        if (!value) return "";
                                        const date = new Date(value.replace(' ', 'T')); // Ensure 'T' separator
                                        if(isNaN(date.getTime())) return "";

                                        if (selectedTimeRange === '1h' || selectedTimeRange === '6h' || selectedTimeRange === '24h') {
                                            return format(date, "HH:mm");
                                        } else {
                                             return format(date, "MM/dd HH:mm");
                                        }
                                    } catch (e) {
                                        console.warn("Invalid date format for tick:", value, e);
                                        return "";
                                    }
                                }}
                                angle={-30}
                                textAnchor="end"
                                interval="preserveStartEnd"
                            />
                            <YAxis
                                dataKey={dataKey} // Use the string key directly
                                type="number"
                                domain={['auto', 'auto']}
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => typeof value === 'number' ? value.toFixed(1) : value}
                                width={50}
                            />
                             {/* Use the imported ChartTooltipContent */}
                           <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                            <Legend />
                            <Line
                                dataKey={dataKey} // Use the string key directly
                                type="monotone"
                                stroke={config.color}
                                strokeWidth={2}
                                dot={false}
                                name={config.label as string}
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
          <Button onClick={() => fetchData()} variant="secondary" size="sm" disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center h-64">
          <p className="text-muted-foreground">Loading data...</p>
        </div>
      )}
      {error && !loading && ( // Only show error if not loading
         <Card className="bg-destructive/10 border-destructive text-destructive-foreground">
           <CardHeader>
             <CardTitle>Error Loading Data</CardTitle>
           </CardHeader>
           <CardContent>
             <p>{error}</p>
             <Button variant="outline" size="sm" onClick={() => fetchData()} className="mt-4">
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
          {/* Render charts for all keys defined in chartConfig */}
          {(Object.keys(chartConfig) as Array<keyof typeof chartConfig>).map((key) =>
            renderChart(key, chartConfig[key].label as string)
          )}
        </div>
      )}
    </div>
  );
}
