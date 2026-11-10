import { artFor } from "@/lib/art";
import type { Nft } from "@/lib/types";

type Props = {
  nft: Pick<Nft, "id" | "name" | "image">;
  className?: string;
  scale?: string;
  labelled?: boolean;
};

export function NftArt({ nft, className = "", scale = "70%", labelled = false }: Props) {
  if (nft.image) {
    return (
      <img
        src={nft.image}
        alt={labelled ? `${nft.name} artwork` : ""}
        className={`aspect-square w-full object-cover ${className}`}
      />
    );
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
        {...(labelled
          ? { role: "img", "aria-label": `${nft.name} artwork` }
          : { "aria-hidden": true })}
      >
        <rect x={a.rx} y={a.ry} width="44" height="44" rx="6" fill={a.c1} />
        <circle cx={a.cx} cy={a.cy} r="24" fill={a.c2} />
      </svg>
    </div>
  );
}
