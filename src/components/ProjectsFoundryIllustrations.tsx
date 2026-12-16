import { motion } from 'motion/react';
import type { ProjectFoundryEntry } from '../data/projectsFoundryData';

const EASE_APPLE: [number, number, number, number] = [0.32, 0.72, 0, 1];

/**
 * Miniature monochrome/accent geometric mark for each Foundry system in the sidebar roster.
 */
export function ProjectSystemEmblem({
  entry,
  selected,
}: {
  entry: ProjectFoundryEntry;
  selected: boolean;
}) {
  const stroke = selected ? entry.accent : '#94a3b8';

  return (
    <span
      className="w-7 h-7 rounded-md border border-white/[0.08] bg-white/[0.03] flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
        {entry.id === 'foundry-hub' && (
          <>
            <circle cx="12" cy="12" r="7.5" stroke={stroke} strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.2" fill={stroke} />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {entry.id === 'aniflow' && (
          <>
            <circle cx="8" cy="8" r="3" stroke={stroke} strokeWidth="1.5" />
            <circle cx="16" cy="8" r="3" stroke={stroke} strokeWidth="1.5" />
            <rect x="6" y="12" width="10" height="6.5" rx="1.2" stroke={stroke} strokeWidth="1.5" />
            <path d="M16 14l4-1.5v5L16 16" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          </>
        )}
        {entry.id === 'agentvault' && (
          <>
            <path
              d="M12 3.5l6.5 2.8v5.2c0 4.2-2.7 7.6-6.5 9-3.8-1.4-6.5-4.8-6.5-9V6.3L12 3.5z"
              stroke={stroke}
              strokeWidth="1.5"
            />
            <circle cx="12" cy="11.5" r="2.2" stroke={stroke} strokeWidth="1.5" />
          </>
        )}
        {entry.id === 'limen' && (
          <>
            <path d="M5 19V9a7 7 0 0114 0v10" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M8.5 13h7" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="12" cy="9" r="1.8" fill={stroke} />
          </>
        )}
        {entry.id === 'burn' && (
          <>
            <circle cx="12" cy="12" r="7.5" stroke={stroke} strokeWidth="1.5" />
            <path d="M12 7.5v4.5l3.2 2" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {entry.id === 'originlayer' && (
          <>
            <path d="M12 3.5L19 9l-7 11.5L5 9l7-5.5z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M5 9h14" stroke={stroke} strokeWidth="1.3" />
          </>
        )}
        {entry.id === 'myna' && (
          <>
            <path d="M4 15c3.5-5 6.5-7 8-7s4.5 2 8 7" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M6.5 17.5h11" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="12" cy="12" r="1.6" fill={stroke} />
          </>
        )}
        {entry.id === 'spillover' && (
          <>
            <rect x="4.5" y="7" width="5.5" height="11" rx="1" stroke={stroke} strokeWidth="1.5" />
            <rect x="14" y="9" width="5.5" height="9" rx="1" stroke={stroke} strokeWidth="1.5" />
            <path d="M7.2 7c2.2-3 7.4-3 9.6 2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
        {entry.id === 'stratmate' && (
          <>
            <polygon points="12,3.5 19,7.5 19,16.5 12,20.5 5,16.5 5,7.5" stroke={stroke} strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.3" stroke={stroke} strokeWidth="1.5" />
          </>
        )}
      </svg>
    </span>
  );
}

/**
 * Orthographic technical schematic rendered on an engineering blueprint plate for the selected Foundry build.
 */
export function ProjectSchematicIllustration({ entry }: { entry: ProjectFoundryEntry }) {
  const accent = entry.accent;

  return (
    <div
      className="relative rounded-xl border border-white/[0.08] bg-[#0e131e] p-4 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 156"
        className="w-full h-auto block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`proj-glow-${entry.id}`} cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
            <stop offset="70%" stopColor={accent} stopOpacity="0.03" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Precision blueprint hairline grid */}
        <g stroke="rgba(255,255,255,0.045)" strokeWidth="0.75">
          {[45, 90, 135, 180, 225, 270, 315].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="156" />
          ))}
          {[36, 78, 120].map((y) => (
            <line key={`hy-${y}`} x1="0" y1={y} x2="360" y2={y} />
          ))}
        </g>

        <ellipse cx="180" cy="78" rx="140" ry="66" fill={`url(#proj-glow-${entry.id})`} />

        {/* Corner framing crop marks */}
        <g stroke={accent} strokeOpacity="0.45" strokeWidth="1">
          <path d="M12 20V12h8M348 20V12h-8M12 136v8h8M348 136v8h-8" />
        </g>

        {entry.id === 'foundry-hub' ? (
          /* 8-System Hub Star Topology */
          <g>
            <circle cx="180" cy="78" r="54" stroke="rgba(255,255,255,0.09)" strokeDasharray="2 3" />
            <circle cx="180" cy="78" r="28" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
            {Array.from({ length: 8 }, (_, idx) => {
              const a = (idx / 8) * Math.PI * 2 - Math.PI / 2;
              const nx = 180 + Math.cos(a) * 54;
              const ny = 78 + Math.sin(a) * 54;
              return (
                <g key={`hub-node-${idx}`}>
                  <motion.line
                    x1="180"
                    y1="78"
                    x2={nx}
                    y2={ny}
                    stroke={accent}
                    strokeOpacity="0.38"
                    strokeWidth="1.1"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, delay: idx * 0.03, ease: EASE_APPLE }}
                  />
                  <circle cx={nx} cy={ny} r="4.2" fill="#0b0f17" stroke={accent} strokeWidth="1.5" />
                </g>
              );
            })}
            <circle cx="180" cy="78" r="7" fill={accent} />
          </g>
        ) : (
          /* Multi-Stage Engineering Pipeline Flow matching real entry.pipeline nodes */
          <g>
            {entry.pipeline.map((stage, idx) => {
              const count = entry.pipeline.length;
              const spacing = count <= 3 ? 104 : 80;
              const startX = 180 - ((count - 1) * spacing) / 2;
              const cx = startX + idx * spacing;
              const cy = 78;
              const nextCx = startX + (idx + 1) * spacing;
              const shortTitle = stage.module.split(/[·+&]/)[0]?.trim() || stage.stage;

              return (
                <g key={stage.stage}>
                  {idx < count - 1 && (
                    <motion.line
                      x1={cx + 22}
                      y1={cy}
                      x2={nextCx - 22}
                      y2={cy}
                      stroke={accent}
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.36, delay: 0.06 + idx * 0.06, ease: EASE_APPLE }}
                    />
                  )}
                  <motion.g
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, delay: idx * 0.05, ease: EASE_APPLE }}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r="20"
                      fill="#0b0f17"
                      stroke={idx === count - 1 ? accent : 'rgba(255,255,255,0.22)'}
                      strokeWidth="1.5"
                    />
                    <circle cx={cx} cy={cy} r="5" fill={accent} />
                    <text
                      x={cx}
                      y={cy + 34}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      {shortTitle.slice(0, 14)}
                    </text>
                  </motion.g>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
}
