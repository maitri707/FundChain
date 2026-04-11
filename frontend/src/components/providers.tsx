"use client";

import React from "react";
import {
  RainbowKitProvider,
  getDefaultConfig,
  darkTheme,
} from "@rainbow-me/rainbowkit";
import { WagmiProvider, http } from "wagmi";
import { sepolia, hardhat } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@rainbow-me/rainbowkit/styles.css";

const config = getDefaultConfig({
  appName: "FundChain",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "YOUR_PROJECT_ID",
  chains: [sepolia, hardhat],
  transports: {
    [sepolia.id]: http(),
    [hardhat.id]: http(),
  },
  ssr: true,
});

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const customTheme = darkTheme({
    accentColor: "oklch(0.7 0.18 200)", // matches --primary
    accentColorForeground: "oklch(0.15 0.04 260)", // matches --primary-foreground
    borderRadius: "none", // sharp corners to match the UI
    fontStack: "system",
    overlayBlur: "small",
  });

  // Further style the modal and button to match the brutalist dark theme
  customTheme.colors.modalBackground = "oklch(0.14 0.02 260)"; // Matches --background
  customTheme.colors.modalBorder = "oklch(0.28 0.04 260)"; // Matches --border
  customTheme.colors.modalText = "oklch(0.985 0.01 260)"; // Matches --foreground
  customTheme.colors.modalTextSecondary = "oklch(0.7 0.03 260)"; // Matches --muted-foreground

  customTheme.radii.actionButton = "0px";
  customTheme.radii.connectButton = "0px";
  customTheme.radii.menuButton = "0px";
  customTheme.radii.modal = "0px";
  customTheme.radii.modalMobile = "0px";

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={customTheme}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
