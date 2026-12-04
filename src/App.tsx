import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowRight,
  ClipboardList,
  Cable,
  Zap,
  FileText,
} from 'lucide-react';
import {
  SLD_CHECKPOINTS,
  CABLE_AUDIT_ITEMS,
  DOCUMENT_ASSETS,
} from './data/aqccEngineeringData';
import { CheckpointResult } from './components/SLDCanvas';
import { SLDInspectionMission } from './components/SLDInspectionMission';
import { CableAuditMission, CableAuditResult } from './components/CableAuditMission';
import {
  EnergizationLabMission,
  EnergizationProgress,
} from './components/EnergizationLabMission';
import { ReferenceDocsVault } from './components/ReferenceDocsVault';
import { CommissioningSummaryModal } from './components/CommissioningSummaryModal';
import { soundFX } from './utils/sound';

type AppPhase = 'BRIEFING' | 'WORKSPACE';
type ActiveModule = 'SLD' | 'CABLES' | 'ENERGIZATION' | 'DOCS';

const INITIAL_ENERGIZATION: EnergizationProgress = {
  drill1Complete: false,
  drill2Complete: false,
  drill3Complete: false,
  drill4Complete: false,
  safetyViolations: 0,
};

export default function App() {
  const [phase, setPhase] = useState<AppPhase>('BRIEFING');
  const [activeModule, setActiveModule] = useState<ActiveModule>('SLD');
  const [score, setScore] = useState<number>(0);
  const [safetyIntegrity, setSafetyIntegrity] = useState<number>(100);
  const [muted, setMuted] = useState<boolean>(false);
  const [summaryOpen, setSummaryOpen] = useState<boolean>(false);

  const [sldResults, setSldResults] = useState<Record<string, CheckpointResult>>({});
  const [cableResults, setCableResults] = useState<Record<string, CableAuditResult>>({});
  const [energizationProgress, setEnergizationProgress] =
    useState<EnergizationProgress>(INITIAL_ENERGIZATION);

  const sldCompleted = SLD_CHECKPOINTS.filter(
    (c) => sldResults[c.id] && sldResults[c.id].status !== 'PENDING'
  ).length;
  const cableCompleted = CABLE_AUDIT_ITEMS.filter(
    (c) => cableResults[c.id] && cableResults[c.id].status !== 'PENDING'
  ).length;
  const drillsCompleted = [
    energizationProgress.drill1Complete,
    energizationProgress.drill2Complete,
    energizationProgress.drill3Complete,
    energizationProgress.drill4Complete,
  ].filter(Boolean).length;

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.muted = next;
    if (!next) soundFX.playClick();
  };

  const handleStartModule = (mod: ActiveModule) => {
    soundFX.playClick();
    setActiveModule(mod);
    setPhase('WORKSPACE');
  };

  const handleRecordSldResult = (
    checkpointId: string,
    result: CheckpointResult,
    pointsDelta: number,
    safetyDelta: number
  ) => {
    setSldResults((prev) => ({ ...prev, [checkpointId]: result }));
    setScore((prev) => Math.max(0, prev + pointsDelta));
    if (safetyDelta !== 0) {
      setSafetyIntegrity((prev) => Math.max(0, Math.min(100, prev + safetyDelta)));
    }
  };

  const handleRecordCableResult = (
    cableId: string,
    result: CableAuditResult,
    pointsDelta: number,
    safetyDelta: number
  ) => {
    setCableResults((prev) => ({ ...prev, [cableId]: result }));
    setScore((prev) => Math.max(0, prev + pointsDelta));
    if (safetyDelta !== 0) {
      setSafetyIntegrity((prev) => Math.max(0, Math.min(100, prev + safetyDelta)));
    }
  };

  const handleCompleteDrill = (drillNum: 1 | 2 | 3 | 4, points: number) => {
    setEnergizationProgress((prev) => ({
      ...prev,
      drill1Complete: drillNum === 1 ? true : prev.drill1Complete,
      drill2Complete: drillNum === 2 ? true : prev.drill2Complete,
      drill3Complete: drillNum === 3 ? true : prev.drill3Complete,
      drill4Complete: drillNum === 4 ? true : prev.drill4Complete,
    }));
    setScore((prev) => prev + points);
  };

  const handleSafetyViolation = () => {
    setEnergizationProgress((prev) => ({
      ...prev,
      safetyViolations: prev.safetyViolations + 1,
    }));
    setSafetyIntegrity((prev) => Math.max(0, prev - 15));
    setScore((prev) => Math.max(0, prev - 75));
  };

  const handleRestartShift = () => {
    soundFX.playClick();
    setScore(0);
    setSafetyIntegrity(100);
    setSldResults({});
    setCableResults({});
    setEnergizationProgress(INITIAL_ENERGIZATION);
    setSummaryOpen(false);
    setActiveModule('SLD');
    setPhase('WORKSPACE');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              soundFX.playClick();
              setPhase('BRIEFING');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            AQCC IT Line - QA/QC
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleStartModule('SLD')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                phase === 'WORKSPACE' && activeModule === 'SLD'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              SLD Inspection
            </button>
            <button
              type="button"
              onClick={() => handleStartModule('CABLES')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                phase === 'WORKSPACE' && activeModule === 'CABLES'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Cable Audit
            </button>
            <button
              type="button"
              onClick={() => handleStartModule('ENERGIZATION')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                phase === 'WORKSPACE' && activeModule === 'ENERGIZATION'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Energization Lab
            </button>
            <button
              type="button"
              onClick={() => handleStartModule('DOCS')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                phase === 'WORKSPACE' && activeModule === 'DOCS'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Reference Docs
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            {phase === 'BRIEFING' ? (
              <button
                type="button"
                onClick={() => handleStartModule('SLD')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Start Inspection
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setSummaryOpen(true);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Shift Report
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {phase === 'BRIEFING' ? (
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 space-y-10">
          {/* Hero Briefing Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <div className="text-xs font-mono text-slate-500">
                Amaravati Quantum Computing Centre (AQCC) · Job No. O25163 · Rev A
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight max-w-2xl">
                Electrical Panel, Cable Verification & Safe Energization Simulator
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Conduct a pre-commissioning QA/QC inspection of the dual-redundant IT power distribution system defined in LV Single Line Diagram{' '}
                <span className="font-mono font-medium text-slate-900">O25163-E-SP-00-1L-0006</span>. Cross-audit installed power and control cabling against{' '}
                <span className="font-mono font-medium text-slate-900">DC-0019</span> and{' '}
                <span className="font-mono font-medium text-slate-900">DC-0020</span>, then execute LOTO, 1000V Megger testing, and Q1/Q2/Q3 interlock switching drills without triggering a paralleling fault.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleStartModule('SLD')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  Start QA/QC Walkdown
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStartModule('DOCS')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  Inspect Reference PDFs
                </button>
              </div>
            </div>

            {/* Right Spec Card: Project Control Block */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Controlled Reference Package
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  APCRDA · L&T Construction (B&F EDRC) · Nippon Koei India Pvt Ltd
                </p>
              </div>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {DOCUMENT_ASSETS.map((doc) => (
                  <div key={doc.id} className="py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-800">{doc.docNo}</span>
                      <span className="text-slate-500">{doc.rev}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-slate-900">{doc.title}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div>
                  <div className="text-slate-500 font-sans">System Rating</div>
                  <div className="mt-0.5 font-semibold text-slate-900">415V · 10kA/1s</div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">IT UPS Capacity</div>
                  <div className="mt-0.5 font-semibold text-slate-900">2 × 200kVA</div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">PDUs Covered</div>
                  <div className="mt-0.5 font-semibold text-slate-900">1A · 1B · 3</div>
                </div>
              </div>
            </div>
          </section>

          {/* 3-Stage Commissioning Scope Strip */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={() => handleStartModule('SLD')}
              className="text-left p-6 bg-white border border-slate-200 hover:border-blue-600 rounded-xl transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>01. SLD WALKDOWN</span>
                  <ClipboardList className="w-4 h-4 text-blue-700" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Panel & SLD Compliance Audit
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Inspect 8 critical Source A, Source B, and STS-1/PDU-3 nodes on drawing O25163-E-SP-00-1L-0006. Catch Class PS CT errors, K13 transformer mismatches, E/M interlock gaps, clearance violations, and Note 27 wiring defects.
                </p>
              </div>
              <div className="text-xs font-semibold text-blue-700 flex items-center gap-1">
                Launch SLD Walkdown <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleStartModule('CABLES')}
              className="text-left p-6 bg-white border border-slate-200 hover:border-blue-600 rounded-xl transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>02. CABLE CROSS-AUDIT</span>
                  <Cable className="w-4 h-4 text-blue-700" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Power & Control Cable Verification
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Verify 10 installed IT power and control cable runs against DC-0019 & DC-0020. Inspect cross-sections, conductor metals (Cu vs Al), 19-core AMF PLC trunks, REF CT leads, and series Galaxy LIB auxiliary loops.
                </p>
              </div>
              <div className="text-xs font-semibold text-blue-700 flex items-center gap-1">
                Launch Cable Audit <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleStartModule('ENERGIZATION')}
              className="text-left p-6 bg-white border border-slate-200 hover:border-blue-600 rounded-xl transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>03. LIVE ENERGIZATION</span>
                  <Zap className="w-4 h-4 text-blue-700" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Safe Energization & Interlock Lab
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Run IS 3043 earth loop and 1000V Megger IR tests before closing IN/CB-1, then execute Normal UPS (Scenario 1), Raw Bypass (Scenario 2), and Isolated Load Bank (Scenario 3) switching via Q1, Q2, and Q3.
                </p>
              </div>
              <div className="text-xs font-semibold text-blue-700 flex items-center gap-1">
                Launch Energization Lab <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </section>
        </main>
      ) : (
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
          {/* Unobtrusive Workspace HUD Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-white border border-slate-200 rounded-xl">
            {/* Mobile Module Switcher + Desktop Tabular Metrics */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-slate-500">Score:</span>
                <strong className="text-slate-900 text-sm">{score}</strong>
              </div>
              <span className="text-slate-300" aria-hidden="true">|</span>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-slate-500">Safety:</span>
                <strong
                  className={`text-sm ${
                    safetyIntegrity >= 80
                      ? 'text-emerald-700'
                      : safetyIntegrity >= 50
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {safetyIntegrity}%
                </strong>
              </div>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
              <div className="hidden sm:flex items-center gap-4 text-slate-600 font-mono">
                <span>
                  SLD: <strong className="text-slate-900">{sldCompleted}/{SLD_CHECKPOINTS.length}</strong>
                </span>
                <span>
                  Cables: <strong className="text-slate-900">{cableCompleted}/{CABLE_AUDIT_ITEMS.length}</strong>
                </span>
                <span>
                  Drills: <strong className="text-slate-900">{drillsCompleted}/4</strong>
                </span>
              </div>
            </div>

            {/* Mobile Module Tabs + Audio & Reset Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex md:hidden items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                {(
                  [
                    ['SLD', 'SLD'],
                    ['CABLES', 'Cables'],
                    ['ENERGIZATION', 'Lab'],
                    ['DOCS', 'Docs'],
                  ] as [ActiveModule, string][]
                ).map(([mod, label]) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => handleStartModule(mod)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      activeModule === mod
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleToggleMute}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
                aria-label={muted ? 'Unmute audio feedback' : 'Mute audio feedback'}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{muted ? 'Muted' : 'Audio On'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestartShift}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Shift</span>
              </button>
            </div>
          </div>

          {/* Active Commissioning Module */}
          {activeModule === 'SLD' && (
            <SLDInspectionMission
              results={sldResults}
              onRecordResult={handleRecordSldResult}
              onProceedToCables={() => handleStartModule('CABLES')}
            />
          )}

          {activeModule === 'CABLES' && (
            <CableAuditMission
              results={cableResults}
              onRecordResult={handleRecordCableResult}
              onProceedToEnergization={() => handleStartModule('ENERGIZATION')}
            />
          )}

          {activeModule === 'ENERGIZATION' && (
            <EnergizationLabMission
              progress={energizationProgress}
              onCompleteDrill={handleCompleteDrill}
              onSafetyViolation={handleSafetyViolation}
              onOpenSummary={() => setSummaryOpen(true)}
            />
          )}

          {activeModule === 'DOCS' && <ReferenceDocsVault />}
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Amaravati Quantum Computing Centre (AQCC) · Electrical QA/QC Commissioning Trainer
          </span>
          <span className="font-mono flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            Ref: O25163-E-SP-00-1L-0006 · DC-0019 · DC-0020
          </span>
        </div>
      </footer>

      <CommissioningSummaryModal
        isOpen={summaryOpen}
        score={score}
        safetyIntegrity={safetyIntegrity}
        sldResults={sldResults}
        cableResults={cableResults}
        energizationProgress={energizationProgress}
        onClose={() => setSummaryOpen(false)}
        onRestartShift={handleRestartShift}
      />
    </div>
  );
}
