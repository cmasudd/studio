"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import type { SensorData, ChartConfig } from '@/types'; // Import types
import { cn } from "@/lib/utils"; // Import cn utility
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { LineChart, CartesianGrid, XAxis, YAxis, Line, Tooltip } from "recharts";
import { Button } from "@/components/ui/button";
import { exportToCSV, exportToExcel } from "@/lib/exportUtils";
import { format } from 'date-fns';

const API_ENDPOINT = '/api/sensor-data'; // Use the local API route

const chartConfig = {
  pH1: { label: "pH1", color: "hsl(var(--chart-1))" },
  pH2: { label: "pH2", color: "hsl(var(--chart-2))" },
  pH3: { label: "pH3", color: "hsl(var(--chart-3))" },
  temLiqui1: { label: "Temp. Liq 1 (°C)", color: "hsl(var(--chart-4))" },
  temLiqui2: { label: "Temp. Liq 2 (°C)", color: "hsl(var(--chart-5))" },
  temLiqui3: { label: "Temp. Liq 3 (°C)", color: "hsl(var(--chart-1))" }, // Reuse colors if needed
  electro1: { label: "Electro 1", color: "hsl(var(--chart-2))" },
  electro2: { label: "Electro 2", color: "hsl(var(--chart-3))" },
  electro3: { label: "Electro 3", color: "hsl(var(--chart-4))" },
  tempExt: { label: "Temp. Ext (°C)", color: "hsl(var(--chart-5))" },
  hum: { label: "Humedad Ext (%)", color: "hsl(var(--chart-1))" },
  peso: { label: "Peso", color: "hsl(var(--chart-2))" },
} satisfies ChartConfig;


export function AquaDataDashboard() {
  const { toast } = useToast();
  const [rawData, setRawData] = useState<SensorData[] | null>(null);
  const [processedData, setProcessedData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const processAndSetData = useCallback((data: SensorData[]) => {
      if (!data || data.length === 0) {
          setProcessedData([]);
          return;
      }
      try {
           // Add a temporary Date object, filter invalid dates, sort, and format
           const sortedAndFormattedData = data
           .map(item => ({
               ...item,
               timestampDate: new Date(item.timestamp) // Assuming timestamp is a valid date string
           }))
           .filter(item => !isNaN(item.timestampDate.getTime())) // Filter out invalid dates
           .sort((a, b) => a.timestampDate.getTime() - b.timestampDate.getTime()) // Sort by date
           .map(item => {
                // Format timestamp for display on the chart
               const formattedTimestamp = format(item.timestampDate, 'yyyy-MM-dd HH:mm');
                // Remove the temporary timestampDate before setting state
               const { timestampDate, ...rest } = item;
               return {
                 ...rest,
                 timestamp: formattedTimestamp, // Use formatted timestamp for X-axis
               };
           });

        console.log("Processed data for chart:", sortedAndFormattedData);
        setProcessedData(sortedAndFormattedData);
      } catch (processingError) {
        console.error("Error processing data:", processingError);
        setError("Failed to process sensor data.");
        setProcessedData([]);
        toast({
          title: "Data Processing Error",
          description: "Could not process the fetched sensor data.",
          variant: "destructive",
        });
      }

  }, [toast]); // Include dependencies if processAndSetData relies on external state/props

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRawData(null);
    setProcessedData([]); // Reset processed data too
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
        const responseText = await response.text();
        console.error('Raw response text:', responseText.substring(0, 500));
        throw new Error('Received invalid JSON from sensor API');
      }

      // The API now directly returns the array inside the 'data' property
       if (typeof fetchedDataJson !== 'object' || fetchedDataJson === null || !Array.isArray(fetchedDataJson.data)) {
          console.error('Unexpected API response structure. Expected an object with a "data" array.', fetchedDataJson);
          throw new Error('Received unexpected data structure from sensor API.');
       }

       const sensorDataArray = fetchedDataJson.data;

        // Basic data validation (check if it's an array and has expected structure)
       if (!Array.isArray(sensorDataArray)) {
         console.error("API response's 'data' property is not an array:", sensorDataArray);
         throw new Error("Received invalid data format from sensor API (data property is not an array).");
       }
       // Check if the first element has the expected 'timestamp' field
       if (sensorDataArray.length > 0 && typeof sensorDataArray[0]?.timestamp === 'undefined') {
          console.error("Invalid data structure in array element:", sensorDataArray[0]);
          throw new Error("Received invalid data structure from sensor API (missing 'timestamp').");
       }

      console.log("Fetched raw data array:", sensorDataArray);
      setRawData(sensorDataArray as SensorData[]); // Store raw data
      processAndSetData(sensorDataArray as SensorData[]); // Process data for charts

    } catch (err) {
        console.error("Failed to fetch or process data:", err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        setError(errorMessage);
        toast({
          title: "Error Fetching Data",
          description: `Could not fetch data from the sensor. Error: ${errorMessage}`,
          variant: "destructive",
        });
         setProcessedData([]); // Ensure processed data is empty on error
    } finally {
      setLoading(false);
    }
  }, [toast, processAndSetData]);


  useEffect(() => {
    fetchData();
    const intervalId = setInterval(fetchData, 300000); // Fetch every 5 minutes
    return () => clearInterval(intervalId);
  }, [fetchData]);

  const handleExportCSV = () => {
    if (rawData && rawData.length > 0) {
      exportToCSV(rawData, 'sensor_data');
      toast({ title: "Export Successful", description: "Data exported to sensor_data.csv" });
    } else {
      toast({ title: "Export Failed", description: "No data available to export.", variant: "destructive" });
    }
  };

  const handleExportExcel = () => {
    if (rawData && rawData.length > 0) {
      exportToExcel(rawData, 'sensor_data');
      toast({ title: "Export Successful", description: "Data exported to sensor_data.xlsx" });
    } else {
      toast({ title: "Export Failed", description: "No data available to export.", variant: "destructive" });
    }
  };


  return (
    <div className={cn("container", "mx-auto", "p-4", "md:p-8", "bg-background", "text-foreground", "rounded-lg", "shadow-lg", "w-full")}>
      <div className="flex justify-between items-center mb-6">
        <h1 className={cn("text-3xl", "font-bold", "text-primary")}>AquaData Insights</h1>
         <div className="flex space-x-2">
           <Button onClick={handleExportCSV} variant="outline" size="sm">Export CSV</Button>
           <Button onClick={handleExportExcel} variant="outline" size="sm">Export Excel</Button>
           <Button onClick={fetchData} variant="secondary" size="sm" disabled={loading}>
             {loading ? 'Refreshing...' : 'Refresh Data'}
           </Button>
         </div>
      </div>

       {loading && <p className={cn("text-muted-foreground", "text-center", "my-8")}>Loading data...</p>}
       {error && <p className={cn("text-destructive", "text-center", "my-8")}>Error loading data: {error}</p>}

       {!loading && !error && processedData.length === 0 && (
         <p className={cn("text-muted-foreground", "text-center", "my-8")}>No data available to display.</p>
       )}

      {!loading && !error && processedData.length > 0 && (
           <Card className="w-full">
             <CardHeader>
               <CardTitle>Sensor Readings Over Time</CardTitle>
             </CardHeader>
             <CardContent>
               <ChartContainer config={chartConfig} className="aspect-auto h-[400px] w-full">
                 <LineChart data={processedData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                   <CartesianGrid vertical={false} strokeDasharray="3 3" />
                   <XAxis
                     dataKey="timestamp"
                     tickLine={false}
                     axisLine={false}
                     tickMargin={8}
                     tickFormatter={(value) => format(new Date(value), "MMM d, HH:mm")} // Format X-axis ticks
                     // Consider adding angle for better readability if labels overlap
                     // angle={-45}
                     // textAnchor="end"
                     // interval={'preserveStartEnd'} // Show first and last tick, adjust as needed
                     // minTickGap={50} // Adjust gap between ticks
                     />
                   <YAxis
                     tickLine={false}
                     axisLine={false}
                     tickMargin={8}
                    //  domain={['auto', 'auto']} // Adjust domain if needed
                    />
                   <ChartTooltip
                     cursor={false}
                     content={
                       <ChartTooltipContent
                         indicator="line"
                         labelFormatter={(label, payload) => {
                            // Find the original data point based on the formatted timestamp
                            const originalTimestamp = payload?.[0]?.payload?.timestamp;
                            return originalTimestamp ? format(new Date(originalTimestamp), 'PPpp') : label;
                          }}
                       />
                     }
                   />
                   <ChartLegend content={<ChartLegendContent />} />
                   {/* Add Lines for desired data points */}
                   <Line dataKey="pH1" type="monotone" stroke="var(--color-pH1)" strokeWidth={2} dot={false} name="pH 1" />
                   <Line dataKey="pH2" type="monotone" stroke="var(--color-pH2)" strokeWidth={2} dot={false} name="pH 2" />
                   <Line dataKey="pH3" type="monotone" stroke="var(--color-pH3)" strokeWidth={2} dot={false} name="pH 3" />
                   <Line dataKey="temLiqui1" type="monotone" stroke="var(--color-temLiqui1)" strokeWidth={2} dot={false} name="Temp Liq 1" />
                   <Line dataKey="temLiqui2" type="monotone" stroke="var(--color-temLiqui2)" strokeWidth={2} dot={false} name="Temp Liq 2" />
                    <Line dataKey="temLiqui3" type="monotone" stroke="var(--color-temLiqui3)" strokeWidth={2} dot={false} name="Temp Liq 3" />
                    <Line dataKey="electro1" type="monotone" stroke="var(--color-electro1)" strokeWidth={2} dot={false} name="Electro 1" />
                    <Line dataKey="electro2" type="monotone" stroke="var(--color-electro2)" strokeWidth={2} dot={false} name="Electro 2" />
                    <Line dataKey="electro3" type="monotone" stroke="var(--color-electro3)" strokeWidth={2} dot={false} name="Electro 3" />
                   <Line dataKey="tempExt" type="monotone" stroke="var(--color-tempExt)" strokeWidth={2} dot={false} name="Temp Ext" />
                   <Line dataKey="hum" type="monotone" stroke="var(--color-hum)" strokeWidth={2} dot={false} name="Hum Ext" />
                   <Line dataKey="peso" type="monotone" stroke="var(--color-peso)" strokeWidth={2} dot={false} name="Peso" />
                 </LineChart>
               </ChartContainer>
             </CardContent>
           </Card>
      )}


       {/* Raw Data Display (Optional) */}
       {rawData && rawData.length > 0 && (
         <details className="mt-6">
           <summary className="cursor-pointer font-medium text-primary">View Raw Data Snippet (first 5 records)</summary>
           <pre className={cn("mt-2", "p-2", "bg-muted", "rounded", "text-xs", "overflow-auto", "max-h-60")}>
               {JSON.stringify(rawData.slice(0, 5), null, 2)}
           </pre>
         </details>
       )}
    </div>
  );
}