import type { Metadata } from "next";
import { Inter, Space_Mono, Petit_Formal_Script } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-space-mono" });
const petitFormal = Petit_Formal_Script({ weight: ["400"], subsets: ["latin"], variable: "--font-cursive" });

export const metadata: Metadata = {
  title: "FundChain | Programmable Welfare Distribution",
  description: "Transparent, automated, and corruption-free welfare distribution powered by blockchain.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className={`${inter.variable} ${spaceMono.variable} ${petitFormal.variable} font-sans min-h-screen bg-background text-foreground`}>
        <Web3Provider>
          {children}
          <Toaster position="top-right" />
        </Web3Provider>
      </body>
    </html>
  );
}

