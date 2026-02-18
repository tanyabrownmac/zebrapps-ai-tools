"use client";

import { useEffect } from "react";

export function TrackView({ toolId }: { toolId: string }) {
  useEffect(() => {
    void fetch("/api/analytics/view", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ toolId }),
    });
  }, [toolId]);

  return null;
}

