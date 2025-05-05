import { NextResponse } from 'next/server';

const SENSOR_API_ENDPOINT = 'https://southamerica-west1-redbiodigestores.cloudfunctions.net/listarDatos?idSensor=3';

export async function GET() {
  console.log(`Fetching data from: ${SENSOR_API_ENDPOINT}`);
  try {
    const response = await fetch(SENSOR_API_ENDPOINT);

    if (!response.ok) {
      let errorText = `Failed to fetch sensor data. Status: ${response.status}`;
      try {
        const errorBody = await response.text();
        console.error(`External API error response: ${errorBody.substring(0,500)}`); // Log more of the error
        errorText += ` - ${errorBody.substring(0, 200)}`;
      } catch (textError) {
        console.error('Could not read error response body:', textError);
      }
      return NextResponse.json({ error: errorText }, { status: response.status });
    }

    let rawResponseJson;
    try {
        rawResponseJson = await response.json();
    } catch (jsonError) {
        console.error('Error parsing JSON response from external API:', jsonError);
        const responseText = await response.text(); // Attempt to get raw text
        console.error('Raw response text:', responseText.substring(0, 500)); // Log part of raw text
        return NextResponse.json({ error: 'Received invalid JSON from sensor API' }, { status: 502 }); // Bad Gateway
    }

    // Check if the response has the 'data' property and it's an array
    if (typeof rawResponseJson !== 'object' || rawResponseJson === null || !Array.isArray(rawResponseJson.data)) {
        console.error('Unexpected API response structure. Expected an object with a "data" array.', rawResponseJson);
        return NextResponse.json({ error: 'Received unexpected data structure from sensor API.' }, { status: 502 });
    }

    const sensorDataArray = rawResponseJson.data;

    // Add CORS headers
    const headers = new Headers();
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');

    // Return the extracted data array
    return NextResponse.json(sensorDataArray, { status: 200, headers });

  } catch (error) {
    console.error('Error fetching sensor data (network or unexpected issue):', error);
    return NextResponse.json(
      { error: 'Internal Server Error while fetching sensor data. Please check server logs.' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS requests for CORS preflight
export async function OPTIONS() {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return new Response(null, { status: 204, headers });
}
