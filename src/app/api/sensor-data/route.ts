import { NextResponse } from 'next/server';

const SENSOR_API_ENDPOINT = 'https://southamerica-west1-redbiodigestores.cloudfunctions.net/listarDatos?idSensor=3';

export async function GET() {
  try {
    const response = await fetch(SENSOR_API_ENDPOINT);

    if (!response.ok) {
      // Forward the error status and message from the external API
      const errorText = await response.text();
      return NextResponse.json(
        { error: `Failed to fetch sensor data: ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Add CORS headers to the response going back to the browser
    const headers = new Headers();
    headers.set('Access-Control-Allow-Origin', '*'); // Or restrict to your frontend domain
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');

    return NextResponse.json(data, { status: 200, headers });

  } catch (error) {
    console.error('Error fetching sensor data:', error);
    return NextResponse.json(
      { error: 'Internal Server Error fetching sensor data' },
      { status: 500 }
    );
  }
}

// Optional: Handle OPTIONS requests for CORS preflight
export async function OPTIONS() {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', '*'); // Or restrict
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return new Response(null, { status: 204, headers });
}
