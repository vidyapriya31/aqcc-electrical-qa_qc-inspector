import React from 'react';

interface CableCrossSectionSVGProps {
  cores: number;
  sizeSqmm: number;
  material: 'Cu' | 'Al';
  runs: number;
  feeders: number;
  category: 'POWER' | 'CONTROL';
  from: string;
  to: string;
}

export const CableCrossSectionSVG: React.FC<CableCrossSectionSVGProps> = ({
  cores,
  sizeSqmm,
  material,
  runs,
  feeders,
  category,
  from,
  to,
}) => {
  const conductorFill = material === 'Cu' ? '#D97706' : '#CBD5E1';
  const conductorStroke = material === 'Cu' ? '#92400E' : '#64748B';

  const getCorePalette = (count: number): { color: string; label: string }[] => {
    if (count === 1) return [{ color: '#DC2626', label: 'PH' }];
    if (count === 3) {
      return category === 'CONTROL'
        ? [
            { color: '#64748B', label: '1' },
            { color: '#475569', label: '2' },
            { color: '#334155', label: '3' },
          ]
        : [
            { color: '#DC2626', label: 'L' },
            { color: '#1E293B', label: 'N' },
            { color: '#16A34A', label: 'E' },
          ];
    }
    if (count === 4) {
      return category === 'CONTROL'
        ? [
            { color: '#64748B', label: '1' },
            { color: '#475569', label: '2' },
            { color: '#334155', label: '3' },
            { color: '#1E293B', label: '4' },
          ]
        : [
            { color: '#DC2626', label: 'R' },
            { color: '#EAB308', label: 'Y' },
            { color: '#2563EB', label: 'B' },
            { color: '#1E293B', label: 'N' },
          ];
    }
    if (count === 5) {
      return [
        { color: '#DC2626', label: 'R' },
        { color: '#EAB308', label: 'Y' },
        { color: '#2563EB', label: 'B' },
        { color: '#1E293B', label: 'N' },
        { color: '#16A34A', label: 'E' },
      ];
    }
    // Multi-core control cable (12C or 19C)
    return Array.from({ length: count }, (_, idx) => ({
      color: idx % 2 === 0 ? '#64748B' : '#475569',
      label: `${idx + 1}`,
    }));
  };

  const coreList = getCorePalette(cores);

  const renderCores = () => {
    const cx = 115;
    const cy = 115;

    if (cores === 1) {
      return (
        <g>
          <circle cx={cx} cy={cy} r={42} fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
          <circle cx={cx} cy={cy} r={30} fill={conductorFill} stroke={conductorStroke} strokeWidth="2" />
          <text x={cx} y={cy + 4} textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {sizeSqmm}mm²
          </text>
        </g>
      );
    }

    if (cores <= 5) {
      const orbit = cores === 3 ? 27 : cores === 4 ? 29 : 33;
      const insR = cores === 3 ? 24 : cores === 4 ? 21 : 18;
      const condR = insR - 6;

      return coreList.map((c, idx) => {
        const angle = (idx * 2 * Math.PI) / cores - Math.PI / 2;
        const x = cx + orbit * Math.cos(angle);
        const y = cy + orbit * Math.sin(angle);
        return (
          <g key={idx}>
            <circle cx={x} cy={y} r={insR} fill={c.color} stroke="#0F172A" strokeWidth="1" />
            <circle cx={x} cy={y} r={condR} fill={conductorFill} stroke={conductorStroke} strokeWidth="1.2" />
            <text
              x={x}
              y={y + 3.5}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="9"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {c.label}
            </text>
          </g>
        );
      });
    }

    // 12C or 19C concentric control cable bundle
    const coords: { x: number; y: number }[] = [];
    if (cores === 12) {
      // 3 inner + 9 outer
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        coords.push({ x: cx + 14 * Math.cos(a), y: cy + 14 * Math.sin(a) });
      }
      for (let i = 0; i < 9; i++) {
        const a = (i * 2 * Math.PI) / 9 - Math.PI / 2;
        coords.push({ x: cx + 38 * Math.cos(a), y: cy + 38 * Math.sin(a) });
      }
    } else {
      // 1 center + 6 middle + 12 outer = 19 cores
      coords.push({ x: cx, y: cy });
      for (let i = 0; i < 6; i++) {
        const a = (i * 2 * Math.PI) / 6;
        coords.push({ x: cx + 21 * Math.cos(a), y: cy + 21 * Math.sin(a) });
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * 2 * Math.PI) / 12;
        coords.push({ x: cx + 42 * Math.cos(a), y: cy + 42 * Math.sin(a) });
      }
    }

    return coords.map((pt, idx) => (
      <g key={idx}>
        <circle cx={pt.x} cy={pt.y} r={9.2} fill="#64748B" stroke="#1E293B" strokeWidth="1" />
        <circle cx={pt.x} cy={pt.y} r={5.4} fill={conductorFill} stroke={conductorStroke} strokeWidth="0.9" />
      </g>
    ));
  };

  const totalParallelCables = Math.max(1, runs * feeders);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Cross-Section SVG */}
        <div className="shrink-0">
          <svg
            viewBox="0 0 230 230"
            className="w-44 h-44"
            role="img"
            aria-label={`Cable cross section showing ${cores} cores of ${sizeSqmm} sqmm ${material}`}
          >
            {/* Outer PVC Sheath */}
            <circle cx="115" cy="115" r="96" fill="#0F172A" />
            {/* Galvanized Steel Wire Armour Ring */}
            <circle
              cx="115"
              cy="115"
              r="82"
              fill="none"
              stroke="#94A3B8"
              strokeWidth="8"
              strokeDasharray="6 4"
            />
            {/* Inner Bedding */}
            <circle cx="115" cy="115" r="71" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
            {/* Cores */}
            {renderCores()}

            {/* Callout Label */}
            <text
              x="115"
              y="224"
              textAnchor="middle"
              fill="#334155"
              fontSize="10"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              INSTALLED: {runs}R × {cores}C × {sizeSqmm}mm² {material.toUpperCase()}
            </text>
          </svg>
        </div>

        {/* Route & Parallel Run Schematic */}
        <div className="flex-1 w-full space-y-3">
          <div className="text-xs font-medium text-slate-500">
            Field Termination & Parallel Run Diagram
          </div>

          <svg viewBox="0 0 420 118" className="w-full h-auto bg-white border border-slate-200 rounded-lg">
            {/* Source Panel Box */}
            <rect x="12" y="18" width="124" height="82" rx="5" fill="#F8FAFC" stroke="#334155" strokeWidth="1.5" />
            <text x="74" y="42" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              ORIGIN PANEL
            </text>
            <text x="74" y="61" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              {from.length > 20 ? `${from.slice(0, 20)}…` : from}
            </text>
            <text x="74" y="82" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              GLANDS: {totalParallelCables}
            </text>

            {/* Parallel Cable Runs */}
            {Array.from({ length: Math.min(totalParallelCables, 4) }).map((_, i) => {
              const count = Math.min(totalParallelCables, 4);
              const spacing = 52 / (count + 1);
              const y = 32 + spacing * (i + 1);
              return (
                <g key={i}>
                  <line
                    x1="136"
                    y1={y}
                    x2="284"
                    y2={y}
                    stroke={material === 'Cu' ? '#B45309' : '#475569'}
                    strokeWidth={category === 'POWER' ? 3.5 : 2.2}
                  />
                  {/* Brass Gland Indicators */}
                  <rect x="134" y={y - 4} width="8" height="8" rx="1" fill="#D97706" />
                  <rect x="278" y={y - 4} width="8" height="8" rx="1" fill="#D97706" />
                </g>
              );
            })}

            <text
              x="210"
              y="22"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="9"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              {runs} Run(s) · {feeders} Feeder(s)
            </text>
            <text
              x="210"
              y="104"
              textAnchor="middle"
              fill="#64748B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {material === 'Cu' ? 'Copper Conductor' : 'Aluminium Conductor'} · {cores} Core(s)
            </text>

            {/* Destination Panel Box */}
            <rect x="284" y="18" width="124" height="82" rx="5" fill="#F8FAFC" stroke="#334155" strokeWidth="1.5" />
            <text x="346" y="42" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              DESTINATION
            </text>
            <text x="346" y="61" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              {to.length > 20 ? `${to.slice(0, 20)}…` : to}
            </text>
            <text x="346" y="82" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              GLANDS: {totalParallelCables}
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono">
            <span>Material: <strong className="text-slate-900">{material === 'Cu' ? 'Copper (Cu)' : 'Aluminium (Al)'}</strong></span>
            <span>Cross-Section: <strong className="text-slate-900">{sizeSqmm} sqmm</strong></span>
            <span>Cores: <strong className="text-slate-900">{cores}C</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
