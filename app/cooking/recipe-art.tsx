/**
 * Hand-drawn style illustrations for the recipe cards. Plain SVG in the site's
 * colors, so they need no image files and stay sharp at any size.
 */

export type RecipeArtKind =
  | "pancakes"
  | "flatbread"
  | "wrap"
  | "picnic"
  | "pasta"
  | "shakshuka"
  | "potatoes"
  | "skewers"
  | "oatmeal"
  | "jar"
  | "toast"
  | "soup"
  | "dates";

const INK = "#1f3b2d";
const LINE = { stroke: INK, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A cast iron pan seen from the side, with its handle to the left. */
function Pan({ children }: { children?: React.ReactNode }) {
  return (
    <g>
      <rect x="6" y="58" width="34" height="7" rx="3.5" fill="#2d2a26" {...LINE} />
      <ellipse cx="78" cy="62" rx="40" ry="14" fill="#2d2a26" {...LINE} />
      <ellipse cx="78" cy="58" rx="34" ry="10" fill="#45403a" />
      {children}
    </g>
  );
}

/** A camping pot with a lid handle and steam. */
function Pot({ fill }: { fill: string }) {
  return (
    <g>
      <path d="M28 40 h72 v30 a10 10 0 0 1 -10 10 h-52 a10 10 0 0 1 -10 -10 z" fill="#8a9a8e" {...LINE} />
      <ellipse cx="64" cy="40" rx="36" ry="8" fill={fill} {...LINE} />
      <path d="M28 46 h-8 M100 46 h8" {...LINE} fill="none" />
      <path d="M50 26 q-5 -7 0 -14 M64 24 q-5 -7 0 -14 M78 26 q-5 -7 0 -14" {...LINE} fill="none" opacity="0.5" />
    </g>
  );
}

function Art({ kind }: { kind: RecipeArtKind }) {
  switch (kind) {
    case "pancakes":
      return (
        <Pan>
          <ellipse cx="66" cy="56" rx="13" ry="5" fill="#d9a55b" {...LINE} />
          <ellipse cx="91" cy="57" rx="13" ry="5" fill="#c98f45" {...LINE} />
          <ellipse cx="78" cy="51" rx="13" ry="5" fill="#e3b46c" {...LINE} />
          <path d="M72 50 l4 1 M84 51 l-3 1" {...LINE} fill="none" opacity="0.5" />
        </Pan>
      );
    case "flatbread":
      return (
        <Pan>
          <ellipse cx="78" cy="55" rx="26" ry="8" fill="#e0b977" {...LINE} />
          <path d="M64 54 q4 -2 8 0 M80 56 q4 -2 8 0 M72 58 q3 -1 6 0" {...LINE} fill="none" opacity="0.45" />
        </Pan>
      );
    case "shakshuka":
      return (
        <Pan>
          <ellipse cx="78" cy="57" rx="30" ry="8" fill="#c8452f" />
          {[60, 78, 96].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="57" rx="8" ry="4" fill="#fbf6ea" {...LINE} strokeWidth={1.5} />
              <circle cx={x} cy="56.5" r="2.6" fill="#f2b21c" />
            </g>
          ))}
          <path d="M68 53 l2 -2 M88 54 l2 -2" stroke="#3f7a43" strokeWidth="2.5" strokeLinecap="round" />
        </Pan>
      );
    case "pasta":
      return <Pot fill="#d0573a" />;
    case "soup":
      return <Pot fill="#e39a3b" />;
    case "wrap":
      return (
        <g>
          <path d="M22 70 L90 30 L104 48 L36 84 z" fill="#efdcb2" {...LINE} />
          <ellipse cx="97" cy="39" rx="9" ry="11" transform="rotate(-30 97 39)" fill="#f6ead0" {...LINE} />
          <path d="M92 33 q6 4 3 12" stroke="#4f8a3f" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M96 34 q4 3 2 9" stroke="#c8452f" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M40 72 l40 -22 M46 78 l40 -22" {...LINE} fill="none" opacity="0.35" />
        </g>
      );
    case "picnic":
      return (
        <g>
          <path d="M18 44 h84 l-8 36 h-68 z" fill="#c89a5b" {...LINE} />
          <path d="M36 44 q24 -34 48 0" {...LINE} fill="none" strokeWidth={3.5} />
          <path d="M22 56 h76 M24 68 h72" {...LINE} fill="none" opacity="0.4" />
          <rect x="30" y="32" width="18" height="14" rx="3" fill="#7fa37a" {...LINE} />
          <circle cx="70" cy="38" r="7" fill="#fbf6ea" {...LINE} />
          <ellipse cx="86" cy="38" rx="9" ry="6" fill="#e7c06b" {...LINE} />
        </g>
      );
    case "potatoes":
      return (
        <g>
          <path d="M14 80 h92" {...LINE} fill="none" opacity="0.4" />
          <path d="M30 80 l14 -22 M90 80 l-14 -22 M44 58 h32" {...LINE} fill="none" opacity="0.5" />
          {[34, 60, 86].map((x, index) => (
            <g key={x}>
              <path
                d={`M${x - 14} ${62 - (index % 2) * 4} q14 -16 28 0 q-14 12 -28 0 z`}
                fill="#c9cdd1"
                {...LINE}
              />
              <path d={`M${x - 4} ${56 - (index % 2) * 4} l5 4 l4 -5`} {...LINE} fill="none" strokeWidth={1.5} />
            </g>
          ))}
          <path d="M44 76 q4 -10 8 0 M66 76 q4 -12 8 0" stroke="#e0782b" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case "skewers":
      return (
        <g>
          {[42, 64].map((y, row) => (
            <g key={y}>
              <path d={`M10 ${y} h100`} stroke="#9b7a4f" strokeWidth="3" strokeLinecap="round" />
              {["#c8452f", "#fbf6ea", "#4f8a3f", "#f2b21c", "#c8452f", "#fbf6ea"].map((color, index) => (
                <rect
                  key={index}
                  x={22 + index * 14 + row * 4}
                  y={y - 7}
                  width="11"
                  height="14"
                  rx="3"
                  fill={color}
                  {...LINE}
                  strokeWidth={1.8}
                />
              ))}
            </g>
          ))}
        </g>
      );
    case "oatmeal":
      return (
        <g>
          <path d="M26 46 h68 q-2 32 -34 32 q-32 0 -34 -32 z" fill="#fbf6ea" {...LINE} />
          <path d="M28 46 h64" {...LINE} fill="none" />
          <ellipse cx="60" cy="46" rx="32" ry="6" fill="#e9d4a8" {...LINE} />
          <path d="M44 44 q4 -4 8 0 M58 46 q4 -4 8 0" fill="#c8452f" stroke="#c8452f" strokeWidth="2" />
          <path d="M28 52 h64" stroke="#3f7a43" strokeWidth="2.5" opacity="0.6" />
          <path d="M82 40 l18 -24" {...LINE} fill="none" strokeWidth={3} />
        </g>
      );
    case "jar":
      return (
        <g>
          <rect x="40" y="18" width="40" height="10" rx="3" fill="#b8893f" {...LINE} />
          <path d="M38 28 h44 v46 a8 8 0 0 1 -8 8 h-28 a8 8 0 0 1 -8 -8 z" fill="#f4efe2" {...LINE} />
          <path d="M40 72 h40 v2 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 z" fill="#e6c27a" />
          <rect x="40" y="58" width="40" height="13" fill="#c8452f" opacity="0.85" />
          <rect x="40" y="46" width="40" height="12" fill="#7aa86b" />
          <rect x="40" y="36" width="40" height="10" fill="#e4d6a8" />
        </g>
      );
    case "toast":
      return (
        <Pan>
          <path d="M60 58 q-3 -12 8 -14 h14 q11 2 8 14 z" fill="#d9a55b" {...LINE} />
          <path d="M64 54 h22" stroke="#f2b21c" strokeWidth="4" strokeLinecap="round" />
          <path d="M66 50 h18" stroke="#4f8a3f" strokeWidth="2.5" strokeLinecap="round" />
        </Pan>
      );
    case "dates":
      return (
        <g>
          <ellipse cx="60" cy="70" rx="44" ry="12" fill="#fbf6ea" {...LINE} />
          {[
            [40, 62],
            [58, 64],
            [76, 62],
            [49, 52],
            [67, 52],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="9" fill="#7a4a2a" {...LINE} />
              <path d={`M${x - 4} ${y - 3} l2 1 M${x + 2} ${y + 2} l2 1`} stroke="#e9d4a8" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
  }
}

export default function RecipeArt({ kind }: { kind: RecipeArtKind }) {
  return (
    <svg viewBox="0 0 120 90" className="h-24 w-32" aria-hidden="true" focusable="false">
      <Art kind={kind} />
    </svg>
  );
}
