import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  htmlLink?: string;
  hangoutLink?: string;
  location?: string;
  attendees?: { email?: string; displayName?: string }[];
  start?: {
    dateTime?: string;
    date?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
  };
}

export const useGoogleEvents = (enabled = true, refreshKey = 0) => {
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = useCallback(async () => {
    if (!enabled) {
      setEvents([]);
      setError("");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await api.get("/integrations/google/events");
      setEvents(response.data.data || []);
    } catch (err) {
      console.error("Failed to fetch Google events:", err);
      setError("Failed to fetch Google events");
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents, refreshKey]);

  return {
    events,
    loading,
    error,
    refetch: fetchEvents,
  };
};
