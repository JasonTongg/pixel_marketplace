"use client";

import { useState } from "react";
import { artFor } from "@/lib/art";
import type { Nft } from "@/lib/types";

type Props = {
  nft: Pick<Nft, "id" | "name" | "image" | "loading">;
  className?: string;
  scale?: string;
  labelled?: boolean;
};

const RETRIES = 3;

export function NftArt({ nft, className = "", scale = "70%", labelled = false }: Props) {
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

  const a = artFor(nft.id);
  return (
    <div
      className={`flex aspect-square w-full items-center justify-center ${className}`}
      style={{ background: a.bg }}
    >
      <svg
        viewBox="0 0 100 100"
        style={{ width: scale, height: scale }}
        {...(labelled ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      >
        <rect x={a.rx} y={a.ry} width="44" height="44" rx="6" fill={a.c1} />
        <circle cx={a.cx} cy={a.cy} r="24" fill={a.c2} />
      </svg>
    </div>
  );
}

function RemoteImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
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
