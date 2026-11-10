const BGS = ["#E7ECFF", "#FFEBDD", "#1B1B1F", "#FFF4D6", "#EDEDE8", "#DCE3FF"];
const INKS = ["#2541E6", "#F26B1D", "#1B1B1F", "#F5F5F2", "#CFCFC8"];

export type Art = {
  bg: string;
  c1: string;
  c2: string;
  rx: number;
  ry: number;
  cx: number;
  cy: number;
};

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function artFor(tokenId: bigint): Art {
  const rand = mulberry32(Number(tokenId % BigInt(2 ** 31)) * 2654435761);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const rnd = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const bg = pick(BGS);
  const dark = bg === "#1B1B1F";
  const inks = INKS.filter((c) => c !== bg && (dark || (c !== "#F5F5F2" && c !== "#CFCFC8")));
  const c1 = pick(inks);
  const c2 = pick(inks.filter((c) => c !== c1));
  return { bg, c1, c2, rx: rnd(10, 46), ry: rnd(10, 46), cx: rnd(26, 74), cy: rnd(26, 74) };
}
