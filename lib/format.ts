import {
  BaseError,
  ContractFunctionRevertedError,
  formatEther,
  parseEther,
  UserRejectedRequestError,
  zeroAddress,
  type Address,
} from "viem";

export function shortAddress(a: Address) {
  return a.slice(0, 6) + "…" + a.slice(-4);
}

export function sameAddress(a?: string, b?: string) {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

export function displayAddress(a: Address | undefined, me: Address | undefined) {
  if (!a || a === zeroAddress) return "—";
  if (sameAddress(a, me)) return "You";
  return shortAddress(a);
}

export function formatPrice(wei: bigint) {
  return Number(formatEther(wei)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function parsePrice(input: string): bigint | null {
  try {
    const wei = parseEther(input.trim() as `${number}`);
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

export function timeAgo(ts: number | undefined, now: number) {
  if (!ts || !now) return "—";
  const s = Math.max(0, now - ts);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  const w = Math.floor(d / 7);
  if (d < 30) return w === 1 ? "1 week ago" : `${w} weeks ago`;
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function errorMessage(err: unknown) {
  if (err instanceof BaseError) {
    if (err.walk((e) => e instanceof UserRejectedRequestError)) {
      return "You rejected the request in your wallet.";
    }
    const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
    const reason =
      revert instanceof ContractFunctionRevertedError ? revert.data?.errorName : undefined;
    if (reason && REVERT_MESSAGES[reason]) return REVERT_MESSAGES[reason];
    return err.shortMessage;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

const REVERT_MESSAGES: Record<string, string> = {
  SoldOut: "Every artwork in the collection has been minted. The collection is sold out.",
  NotTokenOwner: "Only the owner of this NFT can do that.",
  NotListed: "This NFT is no longer for sale. Someone may have just bought it.",
  ZeroPrice: "Enter a price above 0.",
  WrongPayment: "The amount sent doesn't match the price. Reload the page and try again.",
  CannotBuyOwnToken: "You already own this NFT.",
  PaymentFailed: "The seller's wallet couldn't receive the payment, so the sale was cancelled.",
};
