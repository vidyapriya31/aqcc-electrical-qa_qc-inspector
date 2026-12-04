import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ClipboardCheck,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import { SLD_CHECKPOINTS, SLDCheckpoint } from '../data/aqccEngineeringData';
import { SLDCanvas, CheckpointResult } from './SLDCanvas';
import { soundFX } from '../utils/sound';

interface SLDInspectionMissionProps {
  results: Record<string, CheckpointResult>;
  onRecordResult: (
    checkpointId: string,
    result: CheckpointResult,
    pointsDelta: number,
    safetyDelta: number
  ) => void;
  onProceedToCables: () => void;
}

export const SLDInspectionMission: React.FC<SLDInspectionMissionProps> = ({
  results,
  onRecordResult,
  onProceedToCables,
}) => {
  const [selectedId, setSelectedId] = useState<string>(SLD_CHECKPOINTS[0].id);
  const [verdictMode, setVerdictMode] = useState<'NONE' | 'NCR'>('NONE');
  const [selectedNcrId, setSelectedNcrId] = useState<string>('');
  const [showDesignRef, setShowDesignRef] = useState<boolean>(false);

  const activeCheckpoint: SLDCheckpoint =
    SLD_CHECKPOINTS.find((c) => c.id === selectedId) || SLD_CHECKPOINTS[0];
  const activeResult = results[activeCheckpoint.id];
  const isResolved = activeResult && activeResult.status !== 'PENDING';

  const completedCount = SLD_CHECKPOINTS.filter(
    (c) => results[c.id] && results[c.id].status !== 'PENDING'
  ).length;
  const correctCount = SLD_CHECKPOINTS.filter(
    (c) => results[c.id]?.status === 'CORRECT'
  ).length;

  const handleSelectNode = (id: string) => {
    soundFX.playClick();
    setSelectedId(id);
    setVerdictMode('NONE');
    setSelectedNcrId('');
    setShowDesignRef(false);
  };

  const handleApproveCompliant = () => {
    if (isResolved) return;
    if (!activeCheckpoint.hasDefect) {
      soundFX.playPass();
      onRecordResult(
        activeCheckpoint.id,
        { status: 'CORRECT', verdict: 'COMPLIANT' },
        125,
        0
      );
    } else {
      soundFX.playFaultAlarm();
      onRecordResult(
        activeCheckpoint.id,
        { status: 'INCORRECT', verdict: 'COMPLIANT' },
        -60,
        -15
      );
    }
  };

  const handleSubmitNcr = () => {
    if (isResolved || !selectedNcrId) return;
    const isRight =
      activeCheckpoint.hasDefect && selectedNcrId === activeCheckpoint.correctNcrId;
    if (isRight) {
      soundFX.playPass();
      onRecordResult(
        activeCheckpoint.id,
        { status: 'CORRECT', verdict: 'NCR', selectedNcrId },
        150,
        0
      );
    } else {
      soundFX.playFaultAlarm();
      onRecordResult(
        activeCheckpoint.id,
        { status: 'INCORRECT', verdict: 'NCR', selectedNcrId },
        -50,
        activeCheckpoint.hasDefect ? -10 : -5
      );
    }
    setVerdictMode('NONE');
  };

  const handleNextUninspected = () => {
    soundFX.playClick();
    const next = SLD_CHECKPOINTS.find(
      (c) => !results[c.id] || results[c.id].status === 'PENDING'
    );
    if (next) {
      handleSelectNode(next.id);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left 65% Interactive SLD Stage */}
      <div className="lg:col-span-8 flex flex-col min-h-[600px]">
        <SLDCanvas
          checkpoints={SLD_CHECKPOINTS}
          selectedId={selectedId}
          results={results}
          onSelect={handleSelectNode}
        />

        {/* Quick Checkpoint Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl">
          <div className="flex flex-wrap items-center gap-1.5">
            {SLD_CHECKPOINTS.map((cp, idx) => {
              const res = results[cp.id];
              const isCurrent = cp.id === selectedId;
              const statusMarker =
                res?.status === 'CORRECT'
                  ? '✓'
                  : res?.status === 'INCORRECT'
                  ? '✕'
                  : `${idx + 1}`;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => handleSelectNode(cp.id)}
                  className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-slate-900 text-white border-slate-900'
                      : res?.status === 'CORRECT'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : res?.status === 'INCORRECT'
                      ? 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {statusMarker} · {cp.equipmentTag.split(' ')[0]}
                </button>
              );
            })}
          </div>
          <div className="text-xs font-mono text-slate-600 whitespace-nowrap">
            Inspected: <strong className="text-slate-900">{completedCount}/{SLD_CHECKPOINTS.length}</strong> · Accurate: <strong className="text-emerald-700">{correctCount}</strong>
          </div>
        </div>
      </div>

      {/* Right 35% Field Inspection Sheet & QA/QC Decision Deck */}
      <div className="lg:col-span-4 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Equipment Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-slate-800">
              {activeCheckpoint.equipmentTag}
            </span>
            <span>
              {activeCheckpoint.train} · {activeCheckpoint.ipRating}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold text-slate-900 leading-snug">
            {activeCheckpoint.name}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {activeCheckpoint.location} · {activeCheckpoint.dimensions}
          </p>
        </div>

        {/* Field Observations Table */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Site Walkdown Observations
            </h3>
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setShowDesignRef((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {showDesignRef ? 'Hide SLD Reference' : 'Compare SLD Spec'}
            </button>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            {activeCheckpoint.observations.map((obs) => (
              <div key={obs.label} className="p-3 bg-white">
                <div className="text-xs font-medium text-slate-500">
                  {obs.label}
                </div>
                <div className="mt-1 text-xs font-mono text-slate-900 leading-relaxed">
                  {obs.observedValue}
                </div>
                {showDesignRef && (
                  <div className="mt-1.5 pt-1.5 border-t border-slate-100 text-xs text-blue-800 bg-blue-50/70 -mx-3 -mb-3 px-3 py-1.5">
                    <span className="font-semibold">SLD Spec: </span>
                    <span className="font-mono">{obs.designReference}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Decision Controls or Resolution Debrief */}
          {!isResolved ? (
            <div className="space-y-3 pt-1">
              {verdictMode === 'NONE' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleApproveCompliant}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Approve Compliant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      setVerdictMode('NCR');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Flag Non-Conformance
                  </button>
                </div>
              ) : (
                <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      Select Exact Root-Cause Defect (NCR)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVerdictMode('NONE');
                        setSelectedNcrId('');
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="space-y-2">
                    {activeCheckpoint.ncrChoices.map((choice) => {
                      const active = selectedNcrId === choice.id;
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          onClick={() => {
                            soundFX.playClick();
                            setSelectedNcrId(choice.id);
                          }}
                          className={`w-full text-left p-2.5 rounded-md border text-xs transition-colors ${
                            active
                              ? 'bg-red-50 border-red-600 text-slate-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="font-medium leading-snug">{choice.label}</div>
                          <div className="mt-1 font-mono text-[11px] text-slate-500">
                            Ref: {choice.reference}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!selectedNcrId}
                    onClick={handleSubmitNcr}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    Submit Non-Conformance Report
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border space-y-2.5 ${
                activeResult.status === 'CORRECT'
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/80 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {activeResult.status === 'CORRECT' ? (
                  <>
                    <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      {activeCheckpoint.hasDefect
                        ? 'NCR Logged Accurately (+150 pts)'
                        : 'Compliance Verified (+125 pts)'}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />
                    <span>
                      {activeCheckpoint.hasDefect
                        ? 'Inspection Miss — Critical Defect Overlooked'
                        : 'False NCR — Equipment Was Compliant'}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {activeCheckpoint.explanation}
              </p>
              <div className="text-[11px] font-mono opacity-75">
                {activeCheckpoint.sldReference}
              </div>

              <div className="pt-1 flex items-center gap-2">
                {completedCount < SLD_CHECKPOINTS.length ? (
                  <button
                    type="button"
                    onClick={handleNextUninspected}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    Next Checkpoint
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onProceedToCables}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    Continue to Cable Audit
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
