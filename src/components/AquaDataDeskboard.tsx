import React, { useState, useEffect, useCallback } from "react";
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
import type { SensorData, ChartConfig } from "@/types"; // Assuming types are defined in '@/types'

// Assuming exportToCSV and exportToExcel are defined in '@/lib/exportUtils'
import { exportToCSV, exportToExcel } from "@/lib/exportUtils"; // Assuming this file exists

const chartConfig: ChartConfig = {
  ph: { label: "pH", color: "#8884d8" },
  temperature: { label: "Temperature (°C)", color: "#82ca9d" },
  ec: { label: "EC (µS/cm)", color: "#ffc658" },
  environmental_temperature: {
    label: "Env Temp (°C)",
    color: "#ff7300",
  },
  humidity: { label: "Humidity (%)", color: "#00C49F" },
};

export const AquaDataDashboard: React.FC = () => {
  const [rawData, setRawData] = useState<SensorData[]>([]);
  const [processedData, setProcessedData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("24h");

  const fetchData = useCallback(async (range: string) => {
    setLoading(true);
    setError(null);
    let url = `/api/sensor-data`; // Default to your local API endpoint
    // If you plan to use a real backend for fetching based on range, uncomment and adjust this:
    // if (range !== 'all') {
    //   url = `/api/sensor-data?range=${range}`; // Example endpoint structure
    // }

    try {
      console.log(`Fetching data from: ${url}`);
      const response = await fetch(url);
      console.log(`Response status: ${response.status}`);

      if (!response.ok) {
        let errorText = `Failed to fetch sensor data. Status: ${response.status}`;
        try {
          const errorBody = await response.text();
          console.error(`API error response: ${errorBody}`);
          errorText += ` - ${errorBody.substring(0, 200)}`;
        } catch (textError) {
          console.error('Could not read error response body:', textError);
        }
        throw new Error(errorText);
      }

      const fetchedDataJson = await response.json();

      // Check if fetchedDataJson is an array directly
      if (!Array.isArray(fetchedDataJson)) {
          console.error('Unexpected API response structure. Expected an array.', fetchedDataJson);
          throw new Error('Received unexpected data structure from sensor API.');
       }


       const sensorDataArray = fetchedDataJson as SensorData[];

      // Basic data validation
      if (sensorDataArray.length > 0 && typeof sensorDataArray[0]?.timestamp === 'undefined') {
        console.error("Invalid data structure in array element:", sensorDataArray[0]);
        throw new Error("Received invalid data structure from sensor API (missing 'timestamp').");
      }


      console.log("Fetched raw data array:", sensorDataArray);
      setRawData(sensorDataArray); // Store raw data

      const processed = sensorDataArray
        .map(item => ({
            ...item,
            timestampDate: new Date(item.timestamp) // Convert string timestamp to Date object
        }))
        .filter(item => !isNaN(item.timestampDate.getTime())) // Filter out invalid dates
        .sort((a, b) => a.timestampDate.getTime() - b.timestampDate.getTime()) // Sort by date
        .map(item => ({
            ...item,
            // Format timestamp for display on the chart
            timestamp: format(item.timestampDate, 'yyyy-MM-dd HH:mm'),
            // Rename fields to match chartConfig keys if necessary
            temperature: item.Temp_agua,
            ec: item.EC,
            environmental_temperature: item.Temp_amb,
            humidity: item.Hum_amb,
            ph: item.pH1 // Assuming pH1 is the primary pH reading to display
        }));


      console.log("Processed data for chart:", processed);
      setProcessedData(processed);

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
  }, [toast]); // Dependencies for useCallback

  useEffect(() => {
    fetchData(selectedTimeRange); // Fetch data initially and when range changes
    // Optionally set up an interval for automatic refresh
    // const intervalId = setInterval(() => fetchData(selectedTimeRange), 300000); // Fetch every 5 minutes
    // return () => clearInterval(intervalId);
  }, [selectedTimeRange, fetchData]); // Re-fetch when selectedTimeRange changes


  // Placeholder for date range filtering logic (implement based on your needs)
  const handleTimeRangeChange = (value: string) => {
    setSelectedTimeRange(value);
    // In a real application, you might refetch data with the new range:
    // fetchData(value);
  };

  const renderChart = (dataKey: keyof ChartConfig, title: string) => (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="pl-2">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <LineChart data={processedData} margin={{ left: 12, right: 12 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="timestamp"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => format(new Date(value), "HH:mm")} // Format time for X-axis
            />
            <YAxis
                dataKey={dataKey}
                type="number"
                domain={['auto', 'auto']} // Let recharts determine the domain automatically
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => value.toFixed(2)} // Format Y-axis labels
            />
            <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
            />
             <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey={dataKey}
              type="monotone"
              stroke={`var(--color-${dataKey})`}
              strokeWidth={2}
              dot={false}
              name={chartConfig[dataKey]?.label || dataKey.toString()}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );

  return (
    <div className={cn("w-full space-y-6")}>
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className={cn("text-3xl font-bold text-primary")}>AquaData Insights</h1>
        <div className="flex items-center gap-2 flex-wrap">
         {/* Date Range Selector - Placeholder */}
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
          <Button onClick={handleExportCSV} variant="outline" size="sm">Export CSV</Button>
          <Button onClick={handleExportExcel} variant="outline" size="sm">Export Excel</Button>
          <Button onClick={() => fetchData(selectedTimeRange)} variant="secondary" size="sm" disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center h-64">
          <p className="text-muted-foreground">Loading data...</p>
          {/* You could add a spinner component here */}
        </div>
      )}
      {error && (
         <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      )}

      {!loading && !error && processedData.length === 0 && (
        <div className="text-center py-10">
          <p className="text-muted-foreground">No data available for the selected range.</p>
        </div>
      )}

      {!loading && !error && processedData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {renderChart("ph", "pH Level")}
          {renderChart("temperature", "Water Temperature (°C)")}
          {renderChart("ec", "Electrical Conductivity (µS/cm)")}
          {renderChart("environmental_temperature", "Environmental Temp (°C)")}
          {renderChart("humidity", "Environmental Humidity (%)")}
        </div>
      )}
    </div>
  );
}
