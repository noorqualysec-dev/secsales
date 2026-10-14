import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SecSales CRM",
  description: "Sales workspace for the SecSales team",
};

import { Providers } from "./providers";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
