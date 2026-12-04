import React, { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { SLDCheckpoint } from '../data/aqccEngineeringData';

export type CheckpointResult = {
  status: 'PENDING' | 'CORRECT' | 'INCORRECT';
  verdict?: 'COMPLIANT' | 'NCR';
  selectedNcrId?: string;
};

interface SLDCanvasProps {
  checkpoints: SLDCheckpoint[];
  selectedId: string;
  results: Record<string, CheckpointResult>;
  onSelect: (id: string) => void;
}

export const SLDCanvas: React.FC<SLDCanvasProps> = ({
  checkpoints,
  selectedId,
  results,
  onSelect,
}) => {
  const [zoom, setZoom] = useState<number>(1);

  const getStatusVisual = (id: string) => {
    const res = results[id];
    const cp = checkpoints.find((c) => c.id === id);
    if (!res || res.status === 'PENDING') {
      return {
        stroke: '#64748B',
        fill: '#FFFFFF',
        badgeText: 'INSPECT',
        badgeFill: '#F1F5F9',
        badgeInk: '#334155',
      };
    }
    if (res.status === 'CORRECT') {
      return {
        stroke: '#059669',
        fill: '#ECFDF5',
        badgeText: cp?.hasDefect ? 'NCR LOGGED' : 'VERIFIED OK',
        badgeFill: '#D1FAE5',
        badgeInk: '#065F46',
      };
    }
    return {
      stroke: '#DC2626',
      fill: '#FEF2F2',
      badgeText: 'MISSED / ERR',
      badgeFill: '#FEE2E2',
      badgeInk: '#991B1B',
    };
  };

  const renderNode = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    sub1: string,
    sub2: string,
    trainColor: string
  ) => {
    const isSelected = selectedId === id;
    const vis = getStatusVisual(id);

    return (
      <g
        key={id}
        onClick={() => onSelect(id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(id);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${title}`}
        className="cursor-pointer outline-none group"
      >
        {/* Selection halo */}
        {isSelected && (
          <rect
            x={x - 5}
            y={y - 5}
            width={w + 10}
            height={h + 10}
            rx={10}
            fill="none"
            stroke={trainColor}
            strokeWidth={2.5}
            strokeDasharray="6 3"
          />
        )}

        {/* Main equipment box */}
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={6}
          fill={vis.fill}
          stroke={isSelected ? trainColor : vis.stroke}
          strokeWidth={isSelected ? 2.5 : 1.75}
        />

        {/* Top color strip identifying Source A / Source B / Shared */}
        <rect x={x + 1} y={y + 1} width={w - 2} height={6} rx={3} fill={trainColor} />

        {/* Equipment title */}
        <text
          x={x + 12}
          y={y + 24}
          fill="#0F172A"
          fontSize="11.5"
          fontWeight="700"
          fontFamily="Outfit, sans-serif"
        >
          {title}
        </text>

        {/* Sub-specs */}
        <text
          x={x + 12}
          y={y + 39}
          fill="#334155"
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          {sub1}
        </text>
        <text
          x={x + 12}
          y={y + 52}
          fill="#64748B"
          fontSize="9"
          fontFamily="IBM Plex Mono, monospace"
        >
          {sub2}
        </text>

        {/* Status label bottom right */}
        <rect
          x={x + w - 84}
          y={y + h - 22}
          width={76}
          height={16}
          rx={3}
          fill={vis.badgeFill}
        />
        <text
          x={x + w - 46}
          y={y + h - 11}
          textAnchor="middle"
          fill={vis.badgeInk}
          fontSize="8.5"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          {vis.badgeText}
        </text>
      </g>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-mono font-semibold text-slate-900">DWG: O25163-E-SP-00-1L-0006</span>
          <span aria-hidden="true">·</span>
          <span>LV Single Line Diagram (IT) Sheet 1</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline text-blue-700 font-medium">Blue: Source A</span>
          <span aria-hidden="true" className="hidden sm:inline">/</span>
          <span className="hidden sm:inline text-red-700 font-medium">Red: Source B</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            title="Zoom Out"
            aria-label="Zoom out diagram"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs text-slate-600 w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, +(z + 0.15).toFixed(2)))}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            title="Zoom In"
            aria-label="Zoom in diagram"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            title="Reset Zoom"
            aria-label="Reset diagram zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Drafting Sheet */}
      <div className="flex-1 overflow-auto drafting-grid p-4">
        <div
          style={{
            width: `${zoom * 100}%`,
            minWidth: '820px',
            transition: 'width 180ms ease-out',
          }}
          className="mx-auto"
        >
          <svg
            viewBox="0 0 1040 700"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Interactive LV Single Line Diagram O25163-E-SP-00-1L-0006"
          >
            {/* Title Block Banner */}
            <rect x="14" y="10" width="1012" height="32" rx="4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
            <text x="26" y="30" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="Outfit, sans-serif">
              AMARAVATI QUANTUM COMPUTING CENTRE (AQCC) — IT LV DISTRIBUTION SCHEMATIC
            </text>
            <text x="1014" y="30" textAnchor="end" fill="#475569" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              415V · 3Ø · 50Hz · 10kA/1s · REV A
            </text>

            {/* ================= SOURCE A (BLUE TRAIN) WIRING ================= */}
            {/* MV ICOG-1A -> Tx-1A */}
            <text x="112" y="64" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
              FROM MV ICOG PANEL-1A (33kV)
            </text>
            <line x1="112" y1="69" x2="112" y2="86" stroke="#1D4ED8" strokeWidth="2.5" />

            {/* Tx-1A -> Input Panel A */}
            <line x1="112" y1="168" x2="112" y2="232" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="120" y="202" fill="#1E40AF" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              2R×4C×300 Al.
            </text>
            <text x="120" y="214" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              IN/CB-1 · 630A 4P
            </text>

            {/* DG-1A AMF -> Input Panel A */}
            <line x1="342" y1="168" x2="342" y2="232" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="350" y="202" fill="#1E40AF" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              2R×4C×300 Al.
            </text>
            <text x="350" y="214" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              IN/CB-2 · 630A 4P
            </text>

            {/* Input Panel A -> IT UPS-1A */}
            <line x1="128" y1="316" x2="128" y2="364" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="136" y="344" fill="#1E40AF" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              2R×4C×150 Al. → 1C×240 Cu.
            </text>

            {/* Input Panel A -> Output Panel A (BY-PASS Feeder) */}
            <path
              d="M 358 316 L 358 474"
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <text x="366" y="400" fill="#1E40AF" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              RAW BYPASS
            </text>
            <text x="366" y="412" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              2R×4C×150 Al.
            </text>
            <text x="366" y="424" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              → Q2 (SOURCE-2)
            </text>

            {/* UPS-1A -> Output Panel A (Q1) */}
            <line x1="128" y1="446" x2="128" y2="474" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="136" y="464" fill="#1E40AF" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              1C×240 Cu. → Q1
            </text>

            {/* Output Panel A -> PDU-1A */}
            <line x1="128" y1="560" x2="128" y2="594" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="136" y="581" fill="#1E40AF" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              2R×4C×150 Al. (400A)
            </text>

            {/* Output Panel A -> STS-1 */}
            <path
              d="M 332 560 L 332 612 L 420 612"
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.2"
            />
            <text x="342" y="605" fill="#1E40AF" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              4C×25 Al. (100A)
            </text>

            {/* ================= TIE FEEDER (SOURCE A <-> SOURCE B) ================= */}
            <line x1="416" y1="274" x2="624" y2="274" stroke="#475569" strokeWidth="3" strokeDasharray="8 4" />
            <rect x="448" y="256" width="144" height="36" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="520" y="271" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              BUS TIE · E/M + PLC
            </text>
            <text x="520" y="284" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              2R×4C×300 Al. (40m)
            </text>

            {/* ================= SOURCE B (RED TRAIN) WIRING ================= */}
            {/* MV ICOG-1B -> Tx-1B (Reference Display Box) */}
            <text x="720" y="64" textAnchor="middle" fill="#DC2626" fontSize="9" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
              FROM MV ICOG PANEL-1B (33kV)
            </text>
            <line x1="720" y1="69" x2="720" y2="86" stroke="#DC2626" strokeWidth="2.5" />

            {/* Passive reference boxes for Tx-1B and DG-1B */}
            <rect x="626" y="86" width="188" height="72" rx="6" fill="#FFFBFB" stroke="#FCA5A5" strokeWidth="1.5" />
            <rect x="627" y="87" width="186" height="5" rx="2" fill="#DC2626" />
            <text x="638" y="109" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              TRANSFORMER-1B (REF)
            </text>
            <text x="638" y="124" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              250kVA · 33/0.433kV · 4% Z
            </text>
            <text x="638" y="138" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Dry-Type · Class F · 64R/51G
            </text>

            <rect x="836" y="86" width="188" height="72" rx="6" fill="#FFFBFB" stroke="#FCA5A5" strokeWidth="1.5" />
            <rect x="837" y="87" width="186" height="5" rx="2" fill="#DC2626" />
            <text x="848" y="109" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              DG-1B + AMF PANEL B
            </text>
            <text x="848" y="124" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              320kVA / 256kW · 630A MCCB
            </text>
            <text x="848" y="138" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              DG Space-2 · IP42 · PM 8000
            </text>

            {/* Tx-1B & DG-1B -> Input Panel B */}
            <line x1="720" y1="158" x2="720" y2="232" stroke="#DC2626" strokeWidth="2.5" />
            <line x1="930" y1="158" x2="930" y2="232" stroke="#DC2626" strokeWidth="2.5" />
            <text x="728" y="200" fill="#B91C1C" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              2R×4C×300 Al. (15m)
            </text>
            <text x="938" y="200" fill="#B91C1C" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              30m
            </text>

            {/* Input Panel B -> UPS-1B & Bypass */}
            <line x1="714" y1="316" x2="714" y2="364" stroke="#DC2626" strokeWidth="2.5" />
            <path d="M 944 316 L 944 474" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeDasharray="6 4" />
            <text x="952" y="405" fill="#B91C1C" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              BYPASS
            </text>

            {/* Passive reference UPS-1B, Output Panel B, PDU-1B */}
            <rect x="626" y="364" width="276" height="72" rx="6" fill="#FFFBFB" stroke="#FCA5A5" strokeWidth="1.5" />
            <rect x="627" y="365" width="274" height="5" rx="2" fill="#DC2626" />
            <text x="638" y="388" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              IT UPS-1B (200kVA) + Li-Ion BATTERY BANK
            </text>
            <text x="638" y="403" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              400A 4P Isolator · 1C×240 Cu. · 10 Min Backup
            </text>
            <text x="638" y="418" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              GF Elec. Room-B · Audited in Cable Schedule
            </text>

            <line x1="714" y1="436" x2="714" y2="474" stroke="#DC2626" strokeWidth="2.5" />

            <rect x="626" y="474" width="398" height="76" rx="6" fill="#FFFBFB" stroke="#FCA5A5" strokeWidth="1.5" />
            <rect x="627" y="475" width="396" height="5" rx="2" fill="#DC2626" />
            <text x="638" y="498" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              IT UPS OUTPUT PANEL B (400A Al. BUSBAR)
            </text>
            <text x="638" y="514" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Q1 (UPS) · Q2 (BYPASS) · Q3 (BUSCOUPLER) · SKRU INTERLOCK
            </text>
            <text x="638" y="529" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              GF Elec. Room-B · IP42 · Feeds PDU-1B, STS-1 & Load Bank
            </text>

            {/* Output Panel B -> PDU-1B & STS-1 */}
            <line x1="884" y1="550" x2="884" y2="594" stroke="#DC2626" strokeWidth="2.5" />
            <path d="M 708 550 L 708 612 L 620 612" fill="none" stroke="#DC2626" strokeWidth="2.2" />
            <text x="626" y="605" fill="#B91C1C" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              4C×25 Al. (18m)
            </text>

            <rect x="742" y="594" width="282" height="84" rx="6" fill="#FFFBFB" stroke="#FCA5A5" strokeWidth="1.5" />
            <rect x="743" y="595" width="280" height="5" rx="2" fill="#DC2626" />
            <text x="754" y="618" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              PDU-1B (175kVA K13 ISOLATION TX)
            </text>
            <text x="754" y="633" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              400A TP+2N Cu. Busbar · CL: 139 kW · EM 6400NG
            </text>
            <text x="754" y="649" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Feeds: Qubit RF 1B–1L (5C×4 Cu), Cryostats 12A–13B
            </text>

            {/* ================= 8 INTERACTIVE AUDIT CHECKPOINT NODES ================= */}
            {renderNode(
              'tx-1a',
              18,
              86,
              204,
              82,
              'TRANSFORMER-1A',
              '250kVA · 33/0.433kV · 4% Z',
              'CT ES 630/1A · 64R · KEY:K2',
              '#1D4ED8'
            )}

            {renderNode(
              'dg-amf-a',
              238,
              86,
              204,
              82,
              'DG-1A + AMF PANEL A',
              '320kVA/256kW · 630A MCCB',
              'PM8000 · SPD Type-1 · KEY:K1',
              '#1D4ED8'
            )}

            {renderNode(
              'ups-in-a',
              18,
              232,
              398,
              84,
              'IT UPS INPUT PANEL A (1F ELEC. ROOM-A)',
              '630A 415V 10kA/1s Al. Busbar · IN/CB-1, IN/CB-2, TIE',
              'E/M + PLC Interlock · PM8000 · CL: 196 kW · IP-42',
              '#1D4ED8'
            )}

            {renderNode(
              'ups-1a',
              18,
              364,
              312,
              82,
              'IT UPS-1A (200kVA) + Li-Ion BATTERY',
              '400A 4P Isolator · Galaxy LIB 10 Min Backup',
              'Door Interlock · Anodised Al. Nameplate',
              '#1D4ED8'
            )}

            {renderNode(
              'ups-out-a',
              18,
              474,
              398,
              86,
              'IT UPS OUTPUT PANEL A (GF ELEC. ROOM-A)',
              '400A 10kA Al. Busbar · Q1 (UPS), Q2 (BYPASS), Q3 (TIE)',
              'SKRU Interlock · EM 6400NG · Front Clearance Check',
              '#1D4ED8'
            )}

            {renderNode(
              'pdu-1a',
              18,
              594,
              286,
              84,
              'PDU-1A (175kVA ISOLATION TX)',
              '400A TP+2N Cu. Busbar · CL: 139 kW',
              'Feeds Qubit Control RF 1A–1K & Cryostats',
              '#1D4ED8'
            )}

            {renderNode(
              'sts-pdu3',
              420,
              584,
              200,
              94,
              'STS-1 (100A) → PDU-3',
              'Dual-Source STS · 45kVA K13',
              '100A TP+2N Cu · Runtime/GHS',
              '#0F766E'
            )}

            {renderNode(
              'ups-in-b',
              624,
              232,
              400,
              84,
              'IT UPS INPUT PANEL B (1F ELEC. ROOM-B)',
              '630A 415V 10kA/1s Al. Busbar · Aux Wiring Check',
              'Tx-1B + DG-1B + Tie · 400A 35kA Outgoings · IP-42',
              '#DC2626'
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
