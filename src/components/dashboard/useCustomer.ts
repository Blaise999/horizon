"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getCustomerData, type CustomerData } from "@/libs/horizon";
import { useWorkspaceProfile } from "./useWorkspaceProfile";
export function useCustomer() {
  const { profile } = useWorkspaceProfile();
  // Fetch as soon as approval arrives, even if the pending page is still open.
  const id = profile?.role === "admin" || profile?.application_status === "approved"
    ? profile.id : undefined;
  const [data, setData] = useState<CustomerData | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const version = useRef(0);
  const refresh = useCallback(
    async (background = false) => {
      if (!id) return;
      const n = ++version.current;
      setError("");
      if (!background) setLoading(true);
      try {
        const value = await getCustomerData();
        if (n === version.current && value.profile.id === id) setData(value);
      } catch (e) {
        if (n === version.current)
          setError(
            e instanceof Error ? e.message : "Could not fetch account data.",
          );
      } finally {
        if (n === version.current) setLoading(false);
      }
    },
    [id],
  );
  useEffect(() => {
    setData(null);
    setError("");
    if (id) void refresh();
    return () => {
      version.current++;
    };
  }, [id, refresh]);
  useEffect(() => {
    if (!id || location.pathname.endsWith("/settings")) return;
    const sync = () => {
      if (!document.hidden) void refresh(true);
    };
    const timer = setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
  }, [id, refresh]);
  const manualRefresh = useCallback(() => refresh(), [refresh]);
  return {
    data: data?.profile.id === id ? data : null,
    loading: !id || loading,
    error,
    refresh: manualRefresh,
  };
}
