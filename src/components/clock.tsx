"use client";

import { useEffect, useState } from "react";

export function Clock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      setTime(new Intl.DateTimeFormat("es-VE", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(new Date()));
    };

    updateTime();
    const intervalId = window.setInterval(updateTime, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return <time className="hidden text-sm font-semibold tabular-nums text-slate-500 sm:block">{time}</time>;
}
