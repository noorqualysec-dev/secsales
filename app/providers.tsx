"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ToastProvider } from "@/app/core/toast/ToastContext";
import { ModalProvider } from "@/app/core/modal/ModalContext";
import { LoadingProvider } from "@/app/core/loading/LoadingContext";

export function Providers({ children }: { children: React.ReactNode }) {
  // Creating a new QueryClient per session to avoid state leaking between users on server side
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LoadingProvider>
        <ToastProvider>
          <ModalProvider>{children}</ModalProvider>
        </ToastProvider>
      </LoadingProvider>
    </QueryClientProvider>
  );
}
