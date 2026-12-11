// client/src/hooks/useSlowHint.js
// Request kuch der (default 6 sec) se zyada chale toh true deta hai.
// Free hosting pe server so jaata hai, tab pehli request mein ~1 minute lagta hai.
// Tab user ko batana zaroori hai ki kuch atka nahi hai, server jag raha hai.
import { useEffect, useState } from "react";

export function useSlowHint(active, delayMs = 6000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    // Request khatam (ya component hata) toh timer band aur hint reset
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delayMs]);

  return active && slow;
}
