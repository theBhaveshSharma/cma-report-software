import { round2 } from "./money";
import type { AssetBlock } from "./types";

export interface YearDepreciation {
  depreciation: number;
  closingWdv: number;
  closingGross: number;
  additions: number;
}

export function openingNetBlock(assets: AssetBlock[]): number {
  return round2(assets.reduce((sum, asset) => sum + asset.openingWdv, 0));
}

export function depreciateYear(assets: AssetBlock[], yearOffset: number, opening: YearDepreciation[] | null): YearDepreciation[] {
  return assets.map((asset, index) => {
    const prior = opening?.[index];
    const openingWdv = prior ? prior.closingWdv : asset.openingWdv;
    const openingGross = prior ? prior.closingGross : asset.openingGross || asset.openingWdv;
    const addition = asset.additions
      .filter((item) => item.yearOffset === yearOffset)
      .reduce((sum, item) => sum + item.amount, 0);
    const halfAddition = asset.additions
      .filter((item) => item.yearOffset === yearOffset && item.usedUnder180Days)
      .reduce((sum, item) => sum + item.amount, 0);
    const fullAddition = addition - halfAddition;
    const rate = asset.ratePct / 100;

    let depreciation = 0;
    if (asset.method === "slm") {
      depreciation = (openingGross + fullAddition) * rate + halfAddition * rate * 0.5;
    } else {
      depreciation = (openingWdv + fullAddition) * rate + halfAddition * rate * 0.5;
    }
    depreciation = Math.min(depreciation, openingWdv + addition);
    const closingWdv = Math.max(0, openingWdv + addition - depreciation);
    return {
      depreciation: round2(depreciation),
      closingWdv: round2(closingWdv),
      closingGross: round2(openingGross + addition),
      additions: round2(addition),
    };
  });
}
