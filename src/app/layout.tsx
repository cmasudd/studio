import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Correct import path
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils"; // Import the cn utility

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
    <html lang="en" suppressHydrationWarning>
      {/* Apply the Inter font className */}
      <body className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable // Use the variable name defined above
      )}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}

// Added cn import since it's used in the body className
// import { cn } from "@/lib/utils"; // Removed duplicate import