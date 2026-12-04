import React from 'react';
import { Award, CheckCircle2, AlertTriangle, RotateCcw, X } from 'lucide-react';
import { SLD_CHECKPOINTS, CABLE_AUDIT_ITEMS } from '../data/aqccEngineeringData';
import { CheckpointResult } from './SLDCanvas';
import { CableAuditResult } from './CableAuditMission';
import { EnergizationProgress } from './EnergizationLabMission';

interface CommissioningSummaryModalProps {
  isOpen: boolean;
  score: number;
  safetyIntegrity: number;
  sldResults: Record<string, CheckpointResult>;
  cableResults: Record<string, CableAuditResult>;
  energizationProgress: EnergizationProgress;
  onClose: () => void;
  onRestartShift: () => void;
}

export const CommissioningSummaryModal: React.FC<CommissioningSummaryModalProps> = ({
  isOpen,
  score,
  safetyIntegrity,
  sldResults,
  cableResults,
  energizationProgress,
  onClose,
  onRestartShift,
}) => {
  if (!isOpen) return null;

  const sldCorrect = SLD_CHECKPOINTS.filter((c) => sldResults[c.id]?.status === 'CORRECT').length;
  const cableCorrect = CABLE_AUDIT_ITEMS.filter((c) => cableResults[c.id]?.status === 'CORRECT').length;
  const drillsDone = [
    energizationProgress.drill1Complete,
    energizationProgress.drill2Complete,
    energizationProgress.drill3Complete,
    energizationProgress.drill4Complete,
  ].filter(Boolean).length;

  const totalAccuracy = Math.round(
    ((sldCorrect + cableCorrect + drillsDone) /
      (SLD_CHECKPOINTS.length + CABLE_AUDIT_ITEMS.length + 4)) *
      100
  );

  const grade =
    totalAccuracy >= 90 && safetyIntegrity >= 85
      ? 'Lead Commissioning Engineer — Approved for Energization'
      : totalAccuracy >= 70 && safetyIntegrity >= 70
      ? 'Qualified QA/QC Inspector — Minor Punchlist Review'
      : 'Trainee Engineer — Re-Audit Recommended Before Energization';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Commissioning Shift Summary Report"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-blue-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                AQCC Pre-Commissioning QA/QC Sign-Off Report
              </h2>
              <div className="text-xs font-mono text-slate-500">
                DWG O25163-E-SP-00-1L-0006 · DC-0019 · DC-0020
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
            aria-label="Close report"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Top Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">Total Score</div>
              <div className="mt-1 text-xl font-mono font-bold text-slate-900">{score}</div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">Safety Integrity</div>
              <div className="mt-1 text-xl font-mono font-bold text-emerald-700">
                {safetyIntegrity}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">Overall Accuracy</div>
              <div className="mt-1 text-xl font-mono font-bold text-blue-700">
                {totalAccuracy}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">Interlock Trips</div>
              <div className="mt-1 text-xl font-mono font-bold text-slate-900">
                {energizationProgress.safetyViolations}
              </div>
            </div>
          </div>

          {/* Qualification Verdict */}
          <div className="p-4 rounded-lg border border-blue-200 bg-blue-50/70">
            <div className="text-xs font-medium text-blue-800">Commissioning Assessment</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">{grade}</div>
          </div>

          {/* Breakdown List */}
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            <div className="p-3.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Mission 1: SLD & Panel Compliance Walkdown</span>
              </div>
              <span className="font-mono font-semibold text-slate-800">
                {sldCorrect} / {SLD_CHECKPOINTS.length} verified
              </span>
            </div>
            <div className="p-3.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Mission 2: Power (DC-0019) & Control (DC-0020) Cable Audit</span>
              </div>
              <span className="font-mono font-semibold text-slate-800">
                {cableCorrect} / {CABLE_AUDIT_ITEMS.length} verified
              </span>
            </div>
            <div className="p-3.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-900">
                {drillsDone === 4 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                <span>Mission 3: Safe Energization & Interlock Drills</span>
              </div>
              <span className="font-mono font-semibold text-slate-800">
                {drillsDone} / 4 drills completed
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            Continue Inspecting
          </button>
          <button
            type="button"
            onClick={onRestartShift}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
