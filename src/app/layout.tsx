import type {Metadata} from 'next';
import { Inter } from 'next/font/google'; // Import Inter from next/font/google
import './globals.css';
import { Toaster } from "@/components/ui/toaster";

// Instantiate the Inter font
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans', // Use a standard variable name if needed, or apply directly
});


export const metadata: Metadata = {
  title: 'AquaData Insights',
  description: 'Visualize and analyze water quality data.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* Apply the Inter font className */}
      <body className={`${inter.className} antialiased`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
