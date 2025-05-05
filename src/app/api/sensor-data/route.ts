import { NextResponse } from 'next/server';

// Consider moving this to environment variables for flexibility
const SENSOR_API_ENDPOINT = 'https://southamerica-west1-redbiodigestores.cloudfunctions.net/listarDatos?idSensor=3';

export async function GET() {
  console.log(`Fetching data from: ${SENSOR_API_ENDPOINT}`); // Log the endpoint being called
  try {
    const response = await fetch(SENSOR_API_ENDPOINT, {
      // Optional: Add timeout and caching headers if needed
      // cache: 'no-store', // Example: prevent caching
      // next: { revalidate: 10 } // Example: ISR revalidation every 10 seconds
    });

    if (!response.ok) {
      let errorText = `Failed to fetch sensor data. Status: ${response.status}`;
      try {
        const errorBody = await response.text(); // Try reading the body for more details
        console.error(`External API error response: ${errorBody}`);
        errorText += ` - ${errorBody.substring(0, 200)}`; // Include part of the error body
      } catch (textError) {
        console.error('Could not read error response body:', textError);
      }
      // Return the error response immediately
      return NextResponse.json({ error: errorText }, { status: response.status });
    }

    // Try parsing the JSON response safely
    let data;
    try {
        data = await response.json();
    } catch (jsonError) {
        console.error('Error parsing JSON response from external API:', jsonError);
        const responseText = await response.text(); // Get raw text if JSON fails
        console.error('Raw response text:', responseText.substring(0, 500)); // Log part of raw response
        // Return the error response immediately
        return NextResponse.json({ error: 'Received invalid JSON from sensor API' }, { status: 502 }); // Bad Gateway
    }

    // Add CORS headers to the response going back to the browser
    const headers = new Headers();
    headers.set('Access-Control-Allow-Origin', '*'); // Adjust in production for security
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');

    // Return the successfully fetched and parsed data
    return NextResponse.json(data, { status: 200, headers });

  } catch (error) {
    console.error('Error fetching sensor data (network or unexpected issue):', error);
    // Provide a more generic error to the client for security
    return NextResponse.json(
      { error: 'Internal Server Error while fetching sensor data. Please check server logs.' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS requests for CORS preflight
export async function OPTIONS() {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', '*'); // Adjust in production
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Add any other headers your frontend sends
  return new Response(null, { status: 204, headers });
}
