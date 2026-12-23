"use client";

import { useEffect, useState } from "react";

const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";

// ipfs://<cid>/0.json → https://gateway.pinata.cloud/ipfs/<cid>/0.json
export function ipfsToHttp(uri) {
  return uri.startsWith("ipfs://") ? IPFS_GATEWAY + uri.slice("ipfs://".length) : uri;
}

async function fetchMetadata(uri) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(ipfsToHttp(uri));
      if (!response.ok) throw new Error(`Metadata request failed with ${response.status}`);
      return await response.json();
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt)); // IPFS gateways are sometimes slow
    }
  }
}

// Each metadata file is downloaded once. null = failed.
const cache = new Map();
function loadMetadata(uri) {
  if (!cache.has(uri)) cache.set(uri, fetchMetadata(uri).catch(() => null));
  return cache.get(uri);
}

// Metadata (name, description, image, attributes) for each tokenURI, as { [uri]: metadata }.
export function useMetadata(uris) {
  const [result, setResult] = useState({});
  const key = uris.join(" ");

  useEffect(() => {
    let active = true;
    for (const uri of key.split(" ").filter(Boolean)) {
      loadMetadata(uri).then((data) => {
        if (active) setResult((old) => ({ ...old, [uri]: data }));
      });
    }
    return () => {
      active = false;
    };
  }, [key]);

  return result;
}
