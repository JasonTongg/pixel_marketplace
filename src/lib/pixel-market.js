"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { PIXEL_MARKET_ADDRESS, PIXEL_MARKET_DEPLOY_BLOCK, pixelMarketAbi } from "@/abi";

const contract = { address: PIXEL_MARKET_ADDRESS, abi: pixelMarketAbi, chainId: sepolia.id };
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const BLOCKS_PER_REQUEST = 10_000n;
const HISTORY_EVENTS = ["Minted", "Listed", "Cancelled", "Sold"];

export const REVERT_MESSAGES = {
  SoldOut: "Every artwork in the collection has been minted. The collection is sold out.",
  NotTokenOwner: "Only the owner of this NFT can do that.",
  NotListed: "This NFT is no longer for sale. Someone may have just bought it.",
  ZeroPrice: "Enter a price above 0.",
  WrongPayment: "The amount sent doesn't match the price. Reload the page and try again.",
  CannotBuyOwnToken: "You already own this NFT.",
  PaymentFailed: "The seller's wallet couldn't receive the payment, so the sale was cancelled.",
};

function ipfsToHttp(uri) {
  return uri.startsWith("ipfs://") ? IPFS_GATEWAY + uri.slice("ipfs://".length) : uri;
}

async function loadMetadata(uri) {
  const response = await fetch(ipfsToHttp(uri));
  if (!response.ok) throw new Error(`Metadata request failed with ${response.status}`);
  return response.json();
}

async function loadHistory(publicClient) {
  const latestBlock = await publicClient.getBlockNumber();
  const requests = [];

  for (let fromBlock = PIXEL_MARKET_DEPLOY_BLOCK; fromBlock <= latestBlock; fromBlock += BLOCKS_PER_REQUEST) {
    let toBlock = fromBlock + BLOCKS_PER_REQUEST - 1n;
    if (toBlock > latestBlock) toBlock = latestBlock;

    requests.push(publicClient.getContractEvents({ ...contract, fromBlock, toBlock }));
  }

  const pages = await Promise.all(requests);
  return pages
    .flat()
    .filter((log) => HISTORY_EVENTS.includes(log.eventName))
    .map(toHistoryRow)
    .reverse();
}

function toHistoryRow(log) {
  const { eventName, args } = log;
  const row = {
    key: `${log.transactionHash}-${log.logIndex}`,
    tokenId: args.id,
    timestamp: Number(log.blockTimestamp),
  };

  if (eventName === "Minted") return { ...row, type: "Minted", to: args.ke };
  if (eventName === "Listed") return { ...row, type: "Listed", price: args.harga };
  if (eventName === "Cancelled") return { ...row, type: "Cancelled" };
  return { ...row, type: "Sale", from: args.dari, to: args.ke, price: args.harga };
}

export function usePixelMarket() {
  const { address, chainId } = useAccount();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();

  const totalSupply = useReadContract({ ...contract, functionName: "totalSupply" });
  const maxSupply = useReadContract({ ...contract, functionName: "maxSupply" });
  const mintPrice = useReadContract({ ...contract, functionName: "MINT_PRICE" });

  const ids = [];
  for (let id = (totalSupply.data ?? 0n) - 1n; id >= 0n; id--) {
    ids.push(id);
  }

  const owners = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "ownerOf", args: [id] })),
  });
  const prices = useReadContracts({ contracts: ids.map((id) => ({ ...contract, functionName: "harga", args: [id] })) });
  const uris = useReadContracts({
    contracts: ids.map((id) => ({ ...contract, functionName: "tokenURI", args: [id] })),
  });

  const metadata = useQueries({
    queries: ids.map((id, i) => {
      const uri = uris.data?.[i]?.result;
      return {
        queryKey: ["metadata", uri],
        queryFn: () => loadMetadata(uri),
        enabled: !!uri,
        staleTime: Infinity,
        retry: 4,
      };
    }),
  });

  const history = useQuery({
    queryKey: ["history"],
    queryFn: () => loadHistory(publicClient),
    enabled: !!publicClient,
  });
  const historyRows = history.data ?? [];

  const items = [];
  ids.forEach((id, i) => {
    const owner = owners.data?.[i]?.result;
    if (!owner) return;

    const harga = prices.data?.[i]?.result ?? 0n;
    const info = metadata[i].data ?? {};
    const minted = historyRows.find((row) => row.type === "Minted" && row.tokenId === id);

    items.push({
      id,
      owner,
      price: harga > 0n ? harga : null,
      creator: minted?.to,
      name: info.name ?? `Pixel #${id}`,
      description: info.description ?? "",
      category: info.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
      image: info.image ? ipfsToHttp(info.image) : undefined,
      loading: metadata[i].isPending,
    });
  });

  function refetchAll() {
    totalSupply.refetch();
    owners.refetch();
    prices.refetch();
    uris.refetch();
    history.refetch();
  }

  async function send(request) {
    if (!address) throw new Error("Connect your wallet first.");
    if (chainId !== sepolia.id) await switchChainAsync({ chainId: sepolia.id });

    const hash = await writeContractAsync({ ...contract, ...request });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction failed on-chain.");

    refetchAll();
  }

  async function mint(listPrice) {
    const id = totalSupply.data;
    await send({ functionName: "mint", value: mintPrice.data });
    if (listPrice) await send({ functionName: "list", args: [id, listPrice] });
    return id;
  }

  return {
    loading: totalSupply.isLoading,
    error: totalSupply.error || history.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
    items,
    history: historyRows,
    nextTokenId: totalSupply.data ?? 0n,
    maxSupply: maxSupply.data ?? null,
    mintPrice: mintPrice.data ?? null,
    mint,
    buy: (nft) => send({ functionName: "buy", args: [nft.id], value: nft.price }),
    list: (nft, harga) => send({ functionName: "list", args: [nft.id, harga] }),
    cancel: (nft) => send({ functionName: "cancelListing", args: [nft.id] }),
  };
}
