"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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

  const accessibility = useCarePilotStore((s) => s.accessibility);

  React.useEffect(() => {
    const html = document.documentElement;
    html.dataset.contrast = accessibility.highContrast ? "high" : "normal";
    html.dataset.textSize = accessibility.largeText ? "large" : "normal";
  }, [accessibility.highContrast, accessibility.largeText]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
