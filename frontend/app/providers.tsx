"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { useCarePilotStore } from "@/store/useCarePilotStore";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  const [showSplash, setShowSplash] = React.useState(false);
  const [fadeSplash, setFadeSplash] = React.useState(false);

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem("carepilot_splash_seen")) {
        return;
      }
      sessionStorage.setItem("carepilot_splash_seen", "1");
    } catch {
      // Ignore storage access errors
    }

    setShowSplash(true);
    const fadeTimer = setTimeout(() => setFadeSplash(true), 1400);
    const hideTimer = setTimeout(() => setShowSplash(false), 1750);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const accessibility = useCarePilotStore((s) => s.accessibility);

  React.useEffect(() => {
    const html = document.documentElement;
    html.dataset.contrast = accessibility.highContrast ? "high" : "normal";
    html.dataset.textSize = accessibility.largeText ? "large" : "normal";
  }, [accessibility.highContrast, accessibility.largeText]);

  return (
    <QueryClientProvider client={queryClient}>
      {showSplash && (
        <div
          onClick={() => {
            setFadeSplash(true);
            setShowSplash(false);
          }}
          className={`fixed inset-0 z-50 cursor-pointer transition-opacity duration-300 ${
            fadeSplash ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <LoadingScreen />
        </div>
      )}
      {children}
    </QueryClientProvider>
  );
}
