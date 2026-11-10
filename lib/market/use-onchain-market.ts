"use client";

import { useQueries, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  parseEventLogs,
  zeroAddress,
  type Address,
  type PublicClient,
} from "viem";
import {
  useAccount,
  useConfig,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import {
  CONTRACT_ADDRESS,
  DEPLOY_BLOCK,
  IPFS_GATEWAY,
  LOG_CHUNK,
  pixelMarketAbi,
} from "@/lib/contract";
import { targetChain } from "@/lib/wagmi";
import type { Market, MarketEvent, Nft } from "@/lib/types";

const REFRESH_MS = 20_000;
const chainId = targetChain.id;

type Metadata = {
  name?: string;
  description?: string;
  image?: string;
  attributes?: { trait_type?: string; value?: unknown }[];
};

function resolveUri(uri: string) {
  if (uri.startsWith("ipfs://")) {
    return IPFS_GATEWAY + uri.slice("ipfs://".length).replace(/^ipfs\//, "");
  }
  return uri;
}

function decodeDataUri(uri: string) {
  const comma = uri.indexOf(",");
  const header = uri.slice(0, comma);
  const body = uri.slice(comma + 1);
  if (header.endsWith(";base64")) {
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return decodeURIComponent(body);
}

async function loadMetadata(uri: string): Promise<Metadata> {
  if (uri.startsWith("data:")) return JSON.parse(decodeDataUri(uri));
  const res = await fetch(resolveUri(uri));
  if (!res.ok) throw new Error(`Metadata request failed with ${res.status}`);
  return res.json();
}

function combineMetadata(results: UseQueryResult<Metadata>[]) {
  return results.map((r) => ({ data: r.data, pending: r.isPending && r.fetchStatus !== "idle" }));
}

const blockTimes = new Map<bigint, number>();

async function loadHistory(client: PublicClient): Promise<MarketEvent[]> {
  const address = CONTRACT_ADDRESS!;
  const latest = await client.getBlockNumber();

  const logs = [];
  for (let from = DEPLOY_BLOCK; from <= latest; from += LOG_CHUNK) {
    const to = from + LOG_CHUNK - 1n < latest ? from + LOG_CHUNK - 1n : latest;
    logs.push(
      ...(await client.getContractEvents({
        address,
        abi: pixelMarketAbi,
        fromBlock: from,
        toBlock: to,
      })),
    );
  }

  const saleTxs = new Set(
    logs.filter((l) => l.eventName === "Sold").map((l) => l.transactionHash),
  );

  const events: (MarketEvent & { block: bigint; index: number })[] = [];
  for (const l of logs) {
    const base = {
      key: `${l.transactionHash}-${l.logIndex}`,
      block: l.blockNumber,
      index: l.logIndex,
    };
    switch (l.eventName) {
      case "Transfer":
        if (saleTxs.has(l.transactionHash)) break;
        events.push({
          ...base,
          type: l.args.from === zeroAddress ? "Minted" : "Transfer",
          tokenId: l.args.tokenId!,
          from: l.args.from,
          to: l.args.to,
        });
        break;
      case "Listed":
        events.push({ ...base, type: "Listed", tokenId: l.args.tokenId!, from: l.args.seller, price: l.args.price });
        break;
      case "ListingCancelled":
        events.push({ ...base, type: "Cancelled", tokenId: l.args.tokenId!, from: l.args.seller });
        break;
      case "Sold":
        events.push({ ...base, type: "Sale", tokenId: l.args.tokenId!, from: l.args.seller, to: l.args.buyer, price: l.args.price });
        break;
    }
  }

  events.sort((a, b) =>
    a.block === b.block ? b.index - a.index : a.block > b.block ? -1 : 1,
  );

  const blocks = [...new Set(events.map((e) => e.block))]
    .filter((b) => !blockTimes.has(b))
    .slice(0, 300);
  await Promise.all(
    blocks.map(async (n) => {
      const b = await client.getBlock({ blockNumber: n });
      blockTimes.set(n, Number(b.timestamp));
    }),
  );

  return events.map(({ block, index, ...e }) => {
    void index;
    return { ...e, timestamp: blockTimes.get(block) };
  });
}

export function useOnchainMarket(): Market {
  const address = CONTRACT_ADDRESS!;
  const contract = { address, abi: pixelMarketAbi, chainId } as const;
  const config = useConfig();
  const queryClient = useQueryClient();
  const client = usePublicClient({ chainId });
  const { address: account, chainId: walletChainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();

  const supply = useReadContract({
    ...contract,
    functionName: "totalSupply",
    query: { refetchInterval: REFRESH_MS },
  });
  const total = supply.data ?? 0n;
  const cap = useReadContract({ ...contract, functionName: "maxSupply" });
  const fee = useReadContract({ ...contract, functionName: "MINT_PRICE" });

  const ids = useMemo(
    () => Array.from({ length: Number(total) }, (_, i) => total - 1n - BigInt(i)),
    [total],
  );

  const tokens = useReadContracts({
    contracts: ids.flatMap((id) => [
      { ...contract, functionName: "ownerOf", args: [id] } as const,
      { ...contract, functionName: "priceOf", args: [id] } as const,
      { ...contract, functionName: "tokenURI", args: [id] } as const,
    ]),
    query: { enabled: ids.length > 0, refetchInterval: REFRESH_MS },
  });

  const uris = useMemo(
    () =>
      ids.map((_, i) => {
        const r = tokens.data?.[i * 3 + 2];
        return r?.status === "success" ? (r.result as string) : "";
      }),
    [ids, tokens.data],
  );

  const metadata = useQueries({
    queries: uris.map((uri) => ({
      queryKey: ["pixel-market", "metadata", uri],
      queryFn: () => loadMetadata(uri),
      enabled: !!uri,
      staleTime: Infinity,
      retry: 4,
      retryDelay: (n: number) => 1000 * 2 ** n,
    })),
    combine: combineMetadata,
  });

  const history = useQuery({
    queryKey: ["pixel-market", "history", chainId, address],
    queryFn: () => loadHistory(client!),
    enabled: !!client,
    refetchInterval: REFRESH_MS,
  });

  const items = useMemo(() => {
    const creators = new Map<bigint, Address>();
    for (const e of history.data ?? []) {
      if (e.type === "Minted" && e.to) creators.set(e.tokenId, e.to);
    }
    const out: Nft[] = [];
    ids.forEach((id, i) => {
      const owner = tokens.data?.[i * 3];
      const price = tokens.data?.[i * 3 + 1];
      if (owner?.status !== "success") return;
      const meta = metadata[i]?.data ?? {};
      const category = meta.attributes?.find(
        (a) => a.trait_type?.toLowerCase() === "category",
      )?.value;
      const wei = price?.status === "success" ? (price.result as bigint) : 0n;
      out.push({
        id,
        name: meta.name || `Pixel #${id}`,
        description: meta.description ?? "",
        category: typeof category === "string" ? category : "",
        image: meta.image ? resolveUri(meta.image) : undefined,
        loading: !!metadata[i]?.pending,
        owner: owner.result as Address,
        creator: creators.get(id),
        price: wei > 0n ? wei : null,
      });
    });
    return out;
  }, [ids, tokens.data, metadata, history.data]);

  async function send(write: () => Promise<`0x${string}`>) {
    if (!account) throw new Error("Connect your wallet first.");
    if (walletChainId !== chainId) await switchChainAsync({ chainId });
    const hash = await write();
    const receipt = await waitForTransactionReceipt(config, { hash, chainId });
    if (receipt.status !== "success") {
      throw new Error("The transaction failed on-chain.");
    }
    await queryClient.invalidateQueries();
    return receipt;
  }

  const firstError = supply.error ?? tokens.error ?? history.error;

  return {
    mode: "onchain",
    loading: supply.isLoading || (ids.length > 0 && tokens.isLoading),
    error: firstError
      ? "Couldn't read the Pixel Market contract. Check the network and contract address."
      : undefined,
    items,
    history: history.data ?? [],
    nextTokenId: total,
    maxSupply: cap.data ?? null,
    mintPrice: fee.data ?? null,

    async mint(listPrice) {
      const value = fee.data;
      if (value === undefined) throw new Error("Still loading the mint price. Try again in a moment.");
      const receipt = await send(() =>
        writeContractAsync({ ...contract, functionName: "mint", args: [listPrice ?? 0n], value }),
      );
      const minted = parseEventLogs({
        abi: pixelMarketAbi,
        eventName: "Transfer",
        logs: receipt.logs,
      }).find((l) => l.args.from === zeroAddress);
      return minted?.args.tokenId ?? total;
    },

    async buy(nft) {
      if (nft.price === null) throw new Error("This NFT is not for sale.");
      const value = nft.price;
      await send(() =>
        writeContractAsync({ ...contract, functionName: "buy", args: [nft.id], value }),
      );
    },

    async list(nft, price) {
      await send(() =>
        writeContractAsync({ ...contract, functionName: "list", args: [nft.id, price] }),
      );
    },

    async cancel(nft) {
      await send(() =>
        writeContractAsync({ ...contract, functionName: "cancelListing", args: [nft.id] }),
      );
    },
  };
}
