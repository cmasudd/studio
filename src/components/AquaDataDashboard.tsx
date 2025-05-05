
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import type { SensorData } from '@/types'; // Import types

const API_ENDPOINT = '/api/sensor-data'; // Use the local API route

export function AquaDataDashboard() {
  const { toast } = useToast();
  const [rawData, setRawData] = useState<SensorData[] | null>(null); // Store raw data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRawData(null); // Reset raw data on new fetch
    console.log(`Fetching data from: ${API_ENDPOINT}`); // Log endpoint call

    try {
      const response = await fetch(API_ENDPOINT);
      console.log(`Response status: ${response.status}`); // Log status

      if (!response.ok) {
        let errorText = `HTTP error! status: ${response.status}`;
        try {
          const errorBody = await response.text();
          console.error(`External API error response body: ${errorBody.substring(0, 500)}...`); // Log part of the error body
          errorText += ` - ${errorBody.substring(0, 100)}`; // Add snippet to error message
        } catch (textError) {
          console.error('Could not read error response body:', textError);
        }
        throw new Error(errorText);
      }

      // Attempt to parse JSON safely
      let fetchedDataJson;
      const responseText = await response.text(); // Get raw text first
      try {
          fetchedDataJson = JSON.parse(responseText);
      } catch (jsonError) {
          console.error('Error parsing JSON response from external API:', jsonError);
          console.error('Raw response text:', responseText.substring(0, 500)); // Log part of raw response
          throw new Error('Received invalid JSON from sensor API'); // Throw specific error
      }

       // Basic data validation
       if (!Array.isArray(fetchedDataJson) || (fetchedDataJson.length > 0 && typeof fetchedDataJson[0]?.Fecha === 'undefined')) {
         console.error("Invalid data format received:", fetchedDataJson);
         throw new Error("Received invalid data format from sensor API.");
       }

       // Sort data by date ascending (important if processing depends on order)
       const sortedData = fetchedDataJson
        .map((item: any) => ({ ...item, FechaDate: new Date(item.Fecha) })) // Add Date obj for robust sorting
        .filter((item: any) => !isNaN(item.FechaDate.getTime())) // Filter out invalid dates before sorting
        .sort((a: any, b: any) => a.FechaDate.getTime() - b.FechaDate.getTime())
        .map(({ FechaDate, ...rest }: any) => rest); // Remove temporary Date object

      console.log("Fetched and sorted data:", sortedData); // Log the fetched data
      setRawData(sortedData as SensorData[]); // Store raw data

    } catch (err) {
        console.error("Failed to fetch or process data:", err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        setError(errorMessage);
        toast({
          title: "Error Fetching Data",
          description: `Could not fetch data from the sensor. Error: ${errorMessage}`,
          variant: "destructive",
        });
    } finally {
      setLoading(false);
    }
  }, [toast]);


  useEffect(() => {
    fetchData();
  }, [fetchData]);


  return (
    <div className="container mx-auto p-4 md:p-8 bg-background text-foreground rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-6 text-primary">AquaData Insights - Data Fetch Test</h1>

       <div className="mt-6 p-4 border rounded bg-card text-card-foreground">
         <h2 className="text-xl font-semibold mb-2">Data Fetch Status</h2>
        {loading && <p className="text-muted-foreground">Loading data...</p>}
        {error && <p className="text-destructive">Error loading data: {error}</p>}
        {!loading && !error && rawData === null && (
            <p className="text-muted-foreground">Attempting to fetch data...</p>
        )}
        {!loading && !error && rawData !== null && (
          <div>
            <p className="text-green-600 font-semibold">Data fetched successfully!</p>
            <p>Number of records received: {rawData.length}</p>
            <p>Check the browser console for the detailed data structure.</p>
            {rawData.length > 0 && (
                <div className="mt-2 text-sm text-muted-foreground">
                    <p>First record date: {rawData[0]?.Fecha || 'N/A'}</p>
                    <p>Last record date: {rawData[rawData.length - 1]?.Fecha || 'N/A'}</p>
                </div>
            )}
          </div>
        )}
        </div>

      {/* Charts and other UI elements removed for this testing phase */}
    </div>
  );
}

// Helper function to ensure keys passed to ChartContainer are valid SensorData keys
function isKeyOfSensorData(key: string): key is keyof SensorData {
    // Add all potential keys from the SensorData interface
    const validKeys: Array<keyof SensorData> = ['id', 'Fecha', 'ph', 'EC', 'Temp_agua', 'Temp_amb', 'Hum_amb'];
    return validKeys.includes(key as keyof SensorData);
}

