import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Spec calls for Inter
import "./globals.css";
import { RemoteConfigProvider } from "@/lib/remoteConfigContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DocVerse",
  description: "The Knowledge Social Network",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <RemoteConfigProvider>
          {children}
        </RemoteConfigProvider>
      </body>
    </html>
  );
}
