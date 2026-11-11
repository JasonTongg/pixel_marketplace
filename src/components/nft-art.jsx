"use client";

import { useState } from "react";

const RETRIES = 3;

export function NftArt({ nft, className = "", labelled = false }) {
  const label = labelled ? `${nft.name} artwork` : "";

  if (nft.loading) {
    return (
      <div className={`flex aspect-square w-full items-center justify-center bg-track ${className}`}>
        <Loading />
      </div>
    );
  }

  if (nft.image) {
    return <RemoteImage key={nft.image} src={nft.image} alt={label} className={className} />;
  }

  return (
    <div
      className={`flex aspect-square w-full items-center justify-center bg-track p-3 text-center text-xs font-medium text-muted ${className}`}
    >
      Image unavailable
    </div>
  );
}

function RemoteImage({ src, alt, className }) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("loading");
  const url = attempt > 0 && /^https?:/.test(src) ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;

  return (
    <div className={`relative aspect-square w-full overflow-hidden bg-track ${className}`}>
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loading />
        </div>
      )}
      {status === "failed" ? (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-xs font-medium text-muted">
          Image unavailable
        </div>
      ) : (
        <img
          key={url}
          src={url}
          alt={alt}
          onLoad={() => setStatus("loaded")}
          onError={() => {
            if (attempt < RETRIES) setTimeout(() => setAttempt((n) => n + 1), 1500 * 2 ** attempt);
            else setStatus("failed");
          }}
          className={`aspect-square w-full object-cover transition-opacity duration-300 ${
            status === "loaded" ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}

function Loading() {
  return (
    <span role="status" aria-label="Loading artwork" className="flex">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-7 text-muted motion-safe:animate-spin">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
