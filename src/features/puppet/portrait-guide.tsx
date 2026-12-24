import type { RegionName } from "./rig";

const outlines = {
  jaw: "73,105 90,107 107,105 102,122 90,128 77,122",
  rightEye: "98,79 107,75 116,79 107,82",
  leftEye: "64,79 73,75 82,79 73,82",
  rightBrow: "98,69 109,64 118,68 109,68",
  leftBrow: "62,68 71,64 82,69 71,68",
};

// Schematic of the frontal photograph and the outline to trace, in image coordinates.
export function PortraitGuide({ region }: { region?: RegionName }) {
  const outline = region && outlines[region];
  return (
    <svg aria-hidden="true" className="portrait-guide" viewBox="0 0 180 160" fill="none">
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path opacity=".5" d="M26 46V18h28m72 0h28v28M26 117v26h28m72 0h28v-26" />
        <path opacity=".25" strokeDasharray="2 5" d="M24 79h132M90 16v123" />
        <path d="M57 75c-3-31 7-49 33-49s36 18 33 49m-65-5c-7-6-9 5-4 16l5 4c2 18 11 30 23 38 4 3 12 3 16 0 14-9 22-24 23-38l5-4c5-11 3-22-4-16" />
        <path d="M61 64c1-10 4-16 11-21 10 3 21 1 29-7 2 8 12 13 18 15l2 13M62 68q9-7 20 1m16 0q12-8 20-1M64 79q9-8 18 0-9 6-18 0Zm34 0q9-8 18 0-9 6-18 0ZM90 78l-4 15q3 3 8 0M74 105q10-2 16 1 6-3 16-1m-25 5q9 5 18 0M74 122l-2 12-31 14m65-26 2 12 31 14" />
      </g>
      {outline && <g stroke="#ffe0a1" fill="#ddba75" strokeWidth="1">
        <polygon points={outline} fillOpacity=".24" />
        {outline.split(" ").map(pair => {
          const [x, y] = pair.split(",");
          return <circle key={pair} cx={x} cy={y} r="2.1" />;
        })}
      </g>}
    </svg>
  );
}
