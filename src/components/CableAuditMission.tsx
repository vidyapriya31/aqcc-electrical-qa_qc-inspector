import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Search,
  ChevronRight,
  FileSpreadsheet,
  AlertOctagon,
} from 'lucide-react';
import {
  CABLE_AUDIT_ITEMS,
  CableAuditItem,
  OFFICIAL_POWER_CABLES,
  OFFICIAL_CONTROL_CABLES,
} from '../data/aqccEngineeringData';
import { CableCrossSectionSVG } from './CableCrossSectionSVG';
import { soundFX } from '../utils/sound';

export type CableAuditResult = {
  status: 'PENDING' | 'CORRECT' | 'INCORRECT';
  verdict?: 'COMPLIANT' | 'REJECT';
  defectCategory?: CableAuditItem['defectCategory'];
};

interface CableAuditMissionProps {
  results: Record<string, CableAuditResult>;
  onRecordResult: (
    cableId: string,
    result: CableAuditResult,
    pointsDelta: number,
    safetyDelta: number
  ) => void;
  onProceedToEnergization: () => void;
}

const DEFECT_OPTIONS: {
  id: NonNullable<CableAuditItem['defectCategory']>;
  label: string;
  desc: string;
}[] = [
  {
    id: 'CONDUCTOR_OR_SIZE',
    label: 'Wrong Conductor Material or Size (sqmm)',
    desc: 'e.g. Aluminium used instead of Copper, or undersized cross-section.',
  },
  {
    id: 'CORE_COUNT',
    label: 'Core Count Mismatch',
    desc: 'e.g. 3-core pulled for 3-phase 5-core load, or 12C pulled instead of 19C.',
  },
  {
    id: 'RUNS_OR_FEEDERS',
    label: 'Insufficient Number of Runs / Feeders',
    desc: 'Installed parallel runs or auxiliary feedback runs do not match schedule.',
  },
  {
    id: 'TERMINATION_LOGIC',
    label: 'Incorrect Termination / Interlock Wiring Logic',
    desc: 'e.g. Parallel instead of mandatory series auxiliary loop.',
  },
];

export const CableAuditMission: React.FC<CableAuditMissionProps> = ({
  results,
  onRecordResult,
  onProceedToEnergization,
}) => {
  const [selectedId, setSelectedId] = useState<string>(CABLE_AUDIT_ITEMS[0].id);
  const [rejectMode, setRejectMode] = useState<boolean>(false);
  const [chosenDefect, setChosenDefect] = useState<CableAuditItem['defectCategory'] | undefined>(undefined);
  const [refTab, setRefTab] = useState<'POWER' | 'CONTROL'>('POWER');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeItem =
    CABLE_AUDIT_ITEMS.find((c) => c.id === selectedId) || CABLE_AUDIT_ITEMS[0];
  const activeResult = results[activeItem.id];
  const isResolved = activeResult && activeResult.status !== 'PENDING';

  const completedCount = CABLE_AUDIT_ITEMS.filter(
    (c) => results[c.id] && results[c.id].status !== 'PENDING'
  ).length;
  const accurateCount = CABLE_AUDIT_ITEMS.filter(
    (c) => results[c.id]?.status === 'CORRECT'
  ).length;

  const filteredPower = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OFFICIAL_POWER_CABLES;
    return OFFICIAL_POWER_CABLES.filter(
      (r) =>
        r.from.toLowerCase().includes(q) ||
        r.to.toLowerCase().includes(q) ||
        r.sizeSpec.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredControl = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OFFICIAL_CONTROL_CABLES;
    return OFFICIAL_CONTROL_CABLES.filter(
      (r) =>
        r.from.toLowerCase().includes(q) ||
        r.to.toLowerCase().includes(q) ||
        r.cableSize.toLowerCase().includes(q) ||
        r.remarks.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSelectCable = (item: CableAuditItem) => {
    soundFX.playClick();
    setSelectedId(item.id);
    setRejectMode(false);
    setChosenDefect(undefined);
    setRefTab(item.category);
  };

  const handleApproveRun = () => {
    if (isResolved) return;
    if (activeItem.isCompliant) {
      soundFX.playPass();
      onRecordResult(activeItem.id, { status: 'CORRECT', verdict: 'COMPLIANT' }, 100, 0);
    } else {
      soundFX.playFaultAlarm();
      onRecordResult(activeItem.id, { status: 'INCORRECT', verdict: 'COMPLIANT' }, -60, -10);
    }
  };

  const handleConfirmReject = () => {
    if (isResolved || !chosenDefect) return;
    const isRight = !activeItem.isCompliant && chosenDefect === activeItem.defectCategory;
    if (isRight) {
      soundFX.playPass();
      onRecordResult(
        activeItem.id,
        { status: 'CORRECT', verdict: 'REJECT', defectCategory: chosenDefect },
        140,
        0
      );
    } else {
      soundFX.playFaultAlarm();
      onRecordResult(
        activeItem.id,
        { status: 'INCORRECT', verdict: 'REJECT', defectCategory: chosenDefect },
        -50,
        activeItem.isCompliant ? -5 : -10
      );
    }
    setRejectMode(false);
  };

  const handleNextPending = () => {
    soundFX.playClick();
    const next = CABLE_AUDIT_ITEMS.find(
      (c) => !results[c.id] || results[c.id].status === 'PENDING'
    );
    if (next) handleSelectCable(next);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left Column: Cable Inspection Workbench (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Queue Selector Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Installed Cable Drum & Termination Queue (DC-0019 & DC-0020)
            </h2>
            <span className="text-xs font-mono text-slate-600">
              Audited: <strong className="text-slate-900">{completedCount}/{CABLE_AUDIT_ITEMS.length}</strong> · Accurate: <strong className="text-emerald-700">{accurateCount}</strong>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CABLE_AUDIT_ITEMS.map((item, idx) => {
              const res = results[item.id];
              const isCurrent = item.id === selectedId;
              const prefix =
                res?.status === 'CORRECT'
                  ? '✓'
                  : res?.status === 'INCORRECT'
                  ? '✕'
                  : `#${idx + 1}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectCable(item)}
                  className={`px-2.5 py-2 text-left rounded-lg border text-xs transition-colors ${
                    isCurrent
                      ? 'bg-slate-900 text-white border-slate-900'
                      : res?.status === 'CORRECT'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                      : res?.status === 'INCORRECT'
                      ? 'bg-red-50 text-red-900 border-red-200 hover:bg-red-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-mono font-semibold flex items-center justify-between">
                    <span>{prefix}</span>
                    <span className="text-[10px] opacity-80">{item.category}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] opacity-90">
                    {item.to}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Cable Inspection Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex-1 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <div className="text-xs text-slate-500 font-mono">
                {activeItem.scheduleDoc} · {activeItem.train}
              </div>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">
                {activeItem.from} → {activeItem.to}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">{activeItem.purpose}</p>
            </div>
          </div>

          {/* Dynamic Cross-Section & Termination SVG */}
          <CableCrossSectionSVG
            cores={activeItem.installedSpec.cores}
            sizeSqmm={activeItem.installedSpec.sizeSqmm}
            material={activeItem.installedSpec.material}
            runs={activeItem.installedSpec.runs}
            feeders={activeItem.installedSpec.feeders}
            category={activeItem.category}
            from={activeItem.from}
            to={activeItem.to}
          />

          {/* Installed Site Record Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
            <div>
              <div className="text-slate-500">Runs / Feeders</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {activeItem.installedSpec.runs}R × {activeItem.installedSpec.feeders}F
              </div>
            </div>
            <div>
              <div className="text-slate-500">Cable Size</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {activeItem.installedSpec.cores}C × {activeItem.installedSpec.sizeSqmm} sqmm {activeItem.installedSpec.material}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Insulation</div>
              <div className="mt-0.5 font-mono text-slate-900">
                {activeItem.installedSpec.insulation}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Route / Method</div>
              <div className="mt-0.5 font-mono text-slate-900">
                {activeItem.installedSpec.lengthMeters ? `${activeItem.installedSpec.lengthMeters}m · ` : ''}
                {activeItem.installedSpec.installationMethod}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200">
              <span className="text-slate-500">Field Termination Note: </span>
              <span className="font-mono text-slate-900">{activeItem.installedSpec.terminationNote}</span>
            </div>
          </div>

          {/* Action / Resolution Area */}
          {!isResolved ? (
            !rejectMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleApproveRun}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Sign Off Cable Run
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setRejectMode(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Reject & Tag Non-Conformance
                </button>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    Classify Cable Non-Conformance Root Cause
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectMode(false);
                      setChosenDefect(undefined);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEFECT_OPTIONS.map((opt) => {
                    const active = chosenDefect === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          setChosenDefect(opt.id);
                        }}
                        className={`p-2.5 text-left rounded-md border text-xs transition-colors ${
                          active
                            ? 'bg-red-50 border-red-600 text-slate-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-semibold">{opt.label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={!chosenDefect}
                  onClick={handleConfirmReject}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  Confirm Rejection & Log NCR
                </button>
              </div>
            )
          ) : (
            <div
              className={`p-4 rounded-lg border space-y-2 ${
                activeResult.status === 'CORRECT'
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/80 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {activeResult.status === 'CORRECT' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertOctagon className="w-4 h-4 text-red-700 shrink-0" />
                )}
                <span>
                  {activeResult.status === 'CORRECT'
                    ? activeItem.isCompliant
                      ? 'Cable Run Signed Off (+100 pts)'
                      : 'Defect Caught & Tagged (+140 pts)'
                    : 'Audit Discrepancy — Review Schedule Reference'}
                </span>
              </div>
              <p className="text-xs leading-relaxed">{activeItem.explanation}</p>
              <div className="text-xs font-mono bg-white/80 border border-slate-200/80 rounded p-2 text-slate-800">
                Design Spec: {activeItem.designSpec.runs}R × {activeItem.designSpec.feeders}F · {activeItem.designSpec.cores}C × {activeItem.designSpec.sizeSqmm} sqmm {activeItem.designSpec.material} ({activeItem.designSpec.terminationNote})
              </div>
              <div className="pt-1">
                {completedCount < CABLE_AUDIT_ITEMS.length ? (
                  <button
                    type="button"
                    onClick={handleNextPending}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
                  >
                    Next Cable Run
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onProceedToEnergization}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                  >
                    Proceed to Energization Lab
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Live Official Schedule Reference Lookup (5 cols) */}
      <div className="lg:col-span-5 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[760px]">
        <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileSpreadsheet className="w-4 h-4 text-blue-700" />
              <span>Approved Schedule Reference</span>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setRefTab('POWER');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  refTab === 'POWER'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                DC-0019 Power
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setRefTab('CONTROL');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  refTab === 'CONTROL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                DC-0020 Control
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by panel, equipment, cable size, or remark..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {refTab === 'POWER' ? (
            filteredPower.length > 0 ? (
              filteredPower.map((row, idx) => (
                <div key={idx} className="p-3.5 hover:bg-slate-50 transition-colors text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {row.from} → {row.to}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                      {row.train}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-700">
                    <span className="font-semibold text-blue-800">
                      {row.runs}R × {row.feeders}F · {row.sizeSpec}
                    </span>
                    <span>·</span>
                    <span>{row.lengthM}m</span>
                    <span>·</span>
                    <span>{row.deratedA}A</span>
                    <span>·</span>
                    <span>Vd {row.vdPct}%</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                No power cable entries match "{searchQuery}".
              </div>
            )
          ) : filteredControl.length > 0 ? (
            filteredControl.map((row, idx) => (
              <div key={idx} className="p-3.5 hover:bg-slate-50 transition-colors text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {row.from} → {row.to}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {row.section}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] font-semibold text-blue-800">
                  {row.runs} Run(s) · {row.cableSize}
                </div>
                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                  {row.remarks}
                </p>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-slate-500">
              No control cable entries match "{searchQuery}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
