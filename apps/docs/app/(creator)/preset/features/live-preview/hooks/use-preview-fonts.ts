"use client";

import { useEffect, useState } from "react";

/** Load inside the preview document, including when it is opened in its own tab. */
export function usePreviewFonts(urls: string[]) {
  const key = JSON.stringify(urls);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    const links = (JSON.parse(key) as string[]).map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.previewFont = "";
      link.onerror = () => setFailed(true);
      document.head.append(link);
      return link;
    });
    return () => {
      for (const link of links) {
        link.onerror = null;
        link.remove();
      }
    };
  }, [key]);
  return failed;
}
