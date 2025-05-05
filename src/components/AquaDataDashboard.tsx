"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import type { SensorData } from '@/types'; // Import types
import { cn } from "@/lib/utils"; // Import cn utility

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
      try {
          fetchedDataJson = await response.json();
           // Ensure the fetched data is an array
           if (!Array.isArray(fetchedDataJson)) {
             console.error("API response is not an array:", fetchedDataJson);
             throw new Error("Received invalid data format from sensor API (not an array).");
          }
          // Check if the first element has the expected 'timestamp' field
          if (fetchedDataJson.length > 0 && typeof fetchedDataJson[0]?.timestamp === 'undefined') {
             console.error("Invalid data structure in array element:", fetchedDataJson[0]);
             throw new Error("Received invalid data structure from sensor API (missing 'timestamp').");
          }
      } catch (jsonError) {
          console.error('Error parsing JSON response from external API:', jsonError);
          const responseText = await response.text(); // Get raw text if JSON fails
          console.error('Raw response text:', responseText.substring(0, 500)); // Log part of raw response
          throw new Error('Received invalid JSON from sensor API'); // Throw specific error
      }


        // Add a temporary Date object for robust sorting, then remove it
        const sortedData = fetchedDataJson
            .map((item: any) => ({ ...item, timestampDate: new Date(item.timestamp) })) // Use 'timestamp' field
            .filter((item: any) => !isNaN(item.timestampDate.getTime())) // Filter out invalid dates *before* sorting
            .sort((a: any, b: any) => a.timestampDate.getTime() - b.timestampDate.getTime()) // Sort by date
            .map(({ timestampDate, ...rest }: any) => rest); // Remove temporary Date object

      console.log("Fetched and sorted data:", sortedData); // Log the fetched data
      setRawData(sortedData as SensorData[]); // Store raw data using the updated type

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
    // Set up interval to fetch data every 5 minutes (300000 ms)
    const intervalId = setInterval(fetchData, 300000);

    // Clear interval on component unmount
    return () => clearInterval(intervalId);
  }, [fetchData]);


  return (
    <div className={cn("container", "mx-auto", "p-4", "md:p-8", "bg-background", "text-foreground", "rounded-lg", "shadow-lg")}>
      <h1 className={cn("text-3xl", "font-bold", "mb-6", "text-primary")}>AquaData Insights - Data Reader</h1>

       <div className={cn("mt-6", "p-4", "border", "rounded", "bg-card", "text-card-foreground")}>
         <h2 className={cn("text-xl", "font-semibold", "mb-2")}>Raw Sensor Data</h2>
        {loading && <p className={cn("text-muted-foreground")}>Loading data...</p>}
        {error && <p className={cn("text-destructive")}>Error loading data: {error}</p>}
        {!loading && !error && rawData === null && (
            <p className={cn("text-muted-foreground")}>No data fetched yet.</p>
        )}
        {!loading && !error && rawData !== null && (
          <div>
            <p className={cn("text-green-600", "font-semibold")}>Data fetched successfully!</p>
            <p>Number of records: {rawData.length}</p>
             {rawData.length > 0 && (
                 <div className={cn("mt-2", "text-sm", "text-muted-foreground")}>
                     {/* Display using 'timestamp' field */}
                     <p>First record date: {rawData[0]?.timestamp || 'N/A'}</p>
                     <p>Last record date: {rawData[rawData.length - 1]?.timestamp || 'N/A'}</p>
                 </div>
             )}
             {/* Displaying a snippet of the raw data */}
             <details className="mt-4">
                <summary className="cursor-pointer font-medium">View Raw Data Snippet (first 5 records)</summary>
                <pre className={cn("mt-2", "p-2", "bg-muted", "rounded", "text-xs", "overflow-auto", "max-h-60")}>
                    {JSON.stringify(rawData.slice(0, 5), null, 2)}
                </pre>
             </details>
          </div>
        )}
        </div>
    </div>
  );
}
