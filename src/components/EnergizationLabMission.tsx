import React, { useState } from 'react';
import {
  Zap,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Lock,
  RotateCcw,
  Award,
} from 'lucide-react';
import { soundFX } from '../utils/sound';

export interface EnergizationProgress {
  drill1Complete: boolean;
  drill2Complete: boolean;
  drill3Complete: boolean;
  drill4Complete: boolean;
  safetyViolations: number;
}

interface EnergizationLabMissionProps {
  progress: EnergizationProgress;
  onCompleteDrill: (drillNum: 1 | 2 | 3 | 4, points: number) => void;
  onSafetyViolation: (reason: string) => void;
  onOpenSummary: () => void;
}

interface BreakerState {
  inCb1Tx: boolean;
  inCb2Dg: boolean;
  upsIsolator: boolean;
  bcbBattery: boolean;
  bypassOutCb2: boolean;
  q1Ups: boolean;
  q2Bypass: boolean;
  q3BusCoupler: boolean;
  loadBankCb: boolean;
  pdu1aMain: boolean;
}

const INITIAL_BREAKERS: BreakerState = {
  inCb1Tx: false,
  inCb2Dg: false,
  upsIsolator: false,
  bcbBattery: false,
  bypassOutCb2: false,
  q1Ups: false,
  q2Bypass: false,
  q3BusCoupler: false,
  loadBankCb: false,
  pdu1aMain: false,
};

export const EnergizationLabMission: React.FC<EnergizationLabMissionProps> = ({
  progress,
  onCompleteDrill,
  onSafetyViolation,
  onOpenSummary,
}) => {
  const [lotoCleared, setLotoCleared] = useState<boolean>(progress.drill1Complete);
  const [earthTested, setEarthTested] = useState<boolean>(progress.drill1Complete);
  const [meggerTested, setMeggerTested] = useState<boolean>(progress.drill1Complete);
  const [breakers, setBreakers] = useState<BreakerState>(INITIAL_BREAKERS);
  const [eventLog, setEventLog] = useState<{ type: 'INFO' | 'PASS' | 'FAULT'; msg: string }[]>([
    {
      type: 'INFO',
      msg: 'Commissioning Bay initialized. All Source A switchgear open. Complete Drill 1 safety tests before closing any incomer.',
    },
  ]);
  const [activeFault, setActiveFault] = useState<string | null>(null);

  const preChecksComplete = lotoCleared && earthTested && meggerTested;

  // Electrical propagation model
  const inputBusLive = breakers.inCb1Tx || breakers.inCb2Dg;
  const upsInputLive = inputBusLive && breakers.upsIsolator;
  const upsOnline = upsInputLive && breakers.bcbBattery;
  const bypassFeederLive = inputBusLive && breakers.bypassOutCb2;

  const leftOutBusLive = upsOnline && breakers.q1Ups;
  const rightOutBusLive = bypassFeederLive && breakers.q2Bypass;

  // Bus Coupler Q3 joins Left (Q1 + Load Bank) and Right (Q2 + PDU-1A)
  const loadBankBusLive = leftOutBusLive || (breakers.q3BusCoupler && rightOutBusLive);
  const pduBusLive = rightOutBusLive || (breakers.q3BusCoupler && leftOutBusLive);
  const pduLoadsEnergized = pduBusLive && breakers.pdu1aMain;
  const loadBankEnergized = loadBankBusLive && breakers.loadBankCb;

  const pduSourceMode = !pduBusLive
    ? 'DE-ENERGIZED'
    : rightOutBusLive
    ? 'RAW BYPASS (Q2)'
    : 'CLEAN UPS (Q1→Q3)';

  const pushLog = (type: 'INFO' | 'PASS' | 'FAULT', msg: string) => {
    setEventLog((prev) => [{ type, msg }, ...prev].slice(0, 8));
  };

  const handleRunSafetyStep = (step: 'LOTO' | 'EARTH' | 'MEGGER') => {
    setActiveFault(null);
    if (step === 'LOTO') {
      soundFX.playClick();
      setLotoCleared(true);
      pushLog('INFO', 'LOTO permits cleared. KEY: K2 confirmed trapped at Transformer-1A & ICOG-1A.');
    } else if (step === 'EARTH') {
      soundFX.playMeggerBeep();
      setEarthTested(true);
      pushLog('PASS', 'Earth Continuity Test (IS 3043-1987): Double earth pit loop = 0.42 Ω (< 1.0 Ω PASS).');
    } else if (step === 'MEGGER') {
      soundFX.playMeggerBeep();
      setMeggerTested(true);
      pushLog('PASS', '1000V DC Megger IR Test: Busbar & feeders R-Y/Y-B/B-R/Ph-E > 280 MΩ (PASS).');
    }

    const nextLoto = step === 'LOTO' ? true : lotoCleared;
    const nextEarth = step === 'EARTH' ? true : earthTested;
    const nextMegger = step === 'MEGGER' ? true : meggerTested;

    if (nextLoto && nextEarth && nextMegger && !progress.drill1Complete) {
      soundFX.playPass();
      onCompleteDrill(1, 150);
      pushLog('PASS', 'DRILL 1 COMPLETE (+150 pts): Safe to proceed with live switchgear energization.');
    }
  };

  const toggleBreaker = (key: keyof BreakerState, label: string) => {
    setActiveFault(null);
    const nextVal = !breakers[key];

    // Guard 1: Cannot energize incomers before LOTO + Earth + Megger
    if (nextVal && (key === 'inCb1Tx' || key === 'inCb2Dg') && !preChecksComplete) {
      soundFX.playFaultAlarm();
      const msg =
        'SAFETY VIOLATION: Attempted to close incomer before completing LOTO clearance, Earth Continuity, and 1000V Megger IR test!';
      setActiveFault(msg);
      pushLog('FAULT', msg);
      onSafetyViolation(msg);
      return;
    }

    const candidate: BreakerState = { ...breakers, [key]: nextVal };

    // Guard 2: Source A Incomer Interlock (SLD Note 22: Cannot parallel Tx-1A and DG-1A)
    if (candidate.inCb1Tx && candidate.inCb2Dg) {
      soundFX.playFaultAlarm();
      const msg =
        'INTERLOCK TRIP (SLD Note 22): Paralleling Transformer-1A (IN/CB-1) and DG-1A (IN/CB-2) is strictly prohibited! E/M + PLC interlock tripped both incomers.';
      setActiveFault(msg);
      pushLog('FAULT', msg);
      onSafetyViolation(msg);
      setBreakers((prev) => ({ ...prev, inCb1Tx: false, inCb2Dg: false }));
      return;
    }

    // Guard 3: Output Panel A SKRU Logic — Q1 + Q2 + Q3 simultaneously closed is FORBIDDEN!
    if (candidate.q1Ups && candidate.q2Bypass && candidate.q3BusCoupler) {
      soundFX.playFaultAlarm();
      const msg =
        'CRITICAL ARC-FLASH / SKRU VIOLATION: Closing Q1 (UPS), Q2 (Raw Bypass), and Q3 (Bus Coupler) simultaneously parallels UPS Inverter with Raw Power! Protection tripped Q1/Q2/Q3.';
      setActiveFault(msg);
      pushLog('FAULT', msg);
      onSafetyViolation(msg);
      setBreakers((prev) => ({ ...prev, q1Ups: false, q2Bypass: false, q3BusCoupler: false }));
      return;
    }

    soundFX.playBreakerClunk(nextVal);
    setBreakers(candidate);
    pushLog('INFO', `${label} switched ${nextVal ? 'CLOSED (ON)' : 'OPEN (OFF)'}.`);

    // Check Drill 2: Normal UPS Scenario 1 (Tx-1A -> UPS Online -> Q1 ON, Q2 OFF, Q3 ON -> PDU-1A ON)
    const cInput = candidate.inCb1Tx;
    const cUpsOnline = cInput && candidate.upsIsolator && candidate.bcbBattery;
    const cBypassReady = cInput && candidate.bypassOutCb2;

    if (
      !progress.drill2Complete &&
      preChecksComplete &&
      cUpsOnline &&
      candidate.q1Ups &&
      !candidate.q2Bypass &&
      candidate.q3BusCoupler &&
      candidate.pdu1aMain &&
      !candidate.loadBankCb
    ) {
      soundFX.playPass();
      onCompleteDrill(2, 200);
      pushLog(
        'PASS',
        'DRILL 2 COMPLETE (+200 pts): Normal Scenario 1 verified (Q1 ON · Q2 OFF · Q3 ON · 100% PDU-1A on Clean UPS).'
      );
    }

    // Check Drill 3: Maintenance Bypass Scenario 2 (Q1 OFF, Q2 ON, Q3 ON -> PDU-1A on Raw Bypass)
    if (
      progress.drill2Complete &&
      !progress.drill3Complete &&
      cBypassReady &&
      !candidate.q1Ups &&
      candidate.q2Bypass &&
      candidate.q3BusCoupler &&
      candidate.pdu1aMain
    ) {
      soundFX.playPass();
      onCompleteDrill(3, 200);
      pushLog(
        'PASS',
        'DRILL 3 COMPLETE (+200 pts): Maintenance Bypass Scenario 2 verified (Q1 OFF · Q2 ON · Q3 ON · Safe transfer without paralleling).'
      );
    }

    // Check Drill 4: Load Bank Testing Scenario 3 (Q1 ON, Q2 ON, Q3 OFF -> PDU-1A on Raw Bypass, Load Bank on UPS)
    if (
      progress.drill3Complete &&
      !progress.drill4Complete &&
      cUpsOnline &&
      cBypassReady &&
      candidate.q1Ups &&
      candidate.q2Bypass &&
      !candidate.q3BusCoupler &&
      candidate.pdu1aMain &&
      candidate.loadBankCb
    ) {
      soundFX.playPass();
      onCompleteDrill(4, 250);
      pushLog(
        'PASS',
        'DRILL 4 COMPLETE (+250 pts): Load Bank Scenario 3 verified (Q1 ON · Q2 ON · Q3 OFF · UPS isolated on Load Bank, PDU-1A on Raw Power).'
      );
    }
  };

  const handleResetBreakers = () => {
    soundFX.playClick();
    setBreakers(INITIAL_BREAKERS);
    setActiveFault(null);
    pushLog('INFO', 'All Source A breakers opened to Safe Zero-Energy State.');
  };

  const allDrillsComplete =
    progress.drill1Complete &&
    progress.drill2Complete &&
    progress.drill3Complete &&
    progress.drill4Complete;

  const currentDrillIndex = !progress.drill1Complete
    ? 1
    : !progress.drill2Complete
    ? 2
    : !progress.drill3Complete
    ? 3
    : !progress.drill4Complete
    ? 4
    : 5;

  const renderSwitchSymbol = (x: number, y: number, closed: boolean, label: string) => (
    <g>
      <circle cx={x} cy={y - 12} r="3.5" fill={closed ? '#059669' : '#94A3B8'} />
      <circle cx={x} cy={y + 12} r="3.5" fill={closed ? '#059669' : '#94A3B8'} />
      <line
        x1={x}
        y1={y - 12}
        x2={closed ? x : x + 13}
        y2={closed ? y + 12 : y + 8}
        stroke={closed ? '#059669' : '#DC2626'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <text
        x={x + 18}
        y={y + 3}
        fill="#0F172A"
        fontSize="9"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {label} [{closed ? 'ON' : 'OFF'}]
      </text>
    </g>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left 7 Cols: Live Animated Energization SLD Stage */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Drill Objective Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono text-slate-500">
                SAFE ENERGIZATION & INTERLOCK SIMULATOR · SOURCE A TRAIN
              </div>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                {currentDrillIndex === 1 &&
                  'Drill 1 of 4: Complete LOTO Clearance, Earth Continuity & 1000V Megger Test'}
                {currentDrillIndex === 2 &&
                  'Drill 2 of 4: Energize Normal UPS Scenario 1 (Q1 ON, Q2 OFF, Q3 ON → PDU-1A)'}
                {currentDrillIndex === 3 &&
                  'Drill 3 of 4: Safe Maintenance Bypass Transfer (Scenario 2: Q1 OFF, Q2 ON, Q3 ON)'}
                {currentDrillIndex === 4 &&
                  'Drill 4 of 4: Isolated Load Bank Test (Scenario 3: Q1 ON, Q2 ON, Q3 OFF + Load Bank)'}
                {currentDrillIndex === 5 &&
                  'All 4 Commissioning Energization Drills Verified!'}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetBreakers}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Open All Breakers
            </button>
          </div>

          {/* 4-Drill Checklist Strip */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { n: 1, title: '1. LOTO & Megger', done: progress.drill1Complete },
              { n: 2, title: '2. Normal UPS', done: progress.drill2Complete },
              { n: 3, title: '3. Raw Bypass', done: progress.drill3Complete },
              { n: 4, title: '4. Load Bank Test', done: progress.drill4Complete },
            ].map((d) => (
              <div
                key={d.n}
                className={`px-2.5 py-2 rounded-lg border font-medium flex items-center gap-1.5 ${
                  d.done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : currentDrillIndex === d.n
                    ? 'bg-blue-50 border-blue-300 text-blue-900'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {d.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                ) : (
                  <span className="font-mono text-[11px]">{d.n}.</span>
                )}
                <span className="truncate">{d.title.replace(/^\d+\.\s/, '')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Fault Alert Banner */}
        {activeFault && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-950 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5 fault-pulse" />
            <div className="text-xs leading-relaxed">
              <div className="font-semibold text-red-900">Protection / Interlock Trip Triggered</div>
              <p className="mt-0.5">{activeFault}</p>
            </div>
          </div>
        )}

        {/* Live Power Flow Schematic SVG */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 drafting-grid flex-1">
          <svg
            viewBox="0 0 680 510"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Live Source A Energization Schematic"
          >
            {/* Upstream Sources */}
            <rect x="48" y="14" width="210" height="44" rx="5" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <text x="153" y="33" textAnchor="middle" fill="#1E3A8A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              TRANSFORMER-1A (250kVA)
            </text>
            <text x="153" y="48" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              415V 3Ø LIVE · KEY: K2
            </text>

            <rect x="422" y="14" width="210" height="44" rx="5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
            <text x="527" y="33" textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              DG-1A AMF PANEL (320kVA)
            </text>
            <text x="527" y="48" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              STANDBY READY · KEY: K1
            </text>

            {/* Lines into IN/CB-1 & IN/CB-2 */}
            <line x1="153" y1="58" x2="153" y2="128" stroke={breakers.inCb1Tx ? '#1D4ED8' : '#CBD5E1'} strokeWidth="3.5" className={breakers.inCb1Tx ? 'energized-flow' : ''} />
            <line x1="527" y1="58" x2="527" y2="128" stroke={breakers.inCb2Dg ? '#D97706' : '#CBD5E1'} strokeWidth="3.5" className={breakers.inCb2Dg ? 'energized-flow' : ''} />

            {renderSwitchSymbol(153, 92, breakers.inCb1Tx, 'IN/CB-1')}
            {renderSwitchSymbol(527, 92, breakers.inCb2Dg, 'IN/CB-2')}

            {/* E/M PLC Interlock Indicator */}
            <line x1="230" y1="92" x2="450" y2="92" stroke="#64748B" strokeWidth="1.2" strokeDasharray="4 3" />
            <rect x="275" y="81" width="130" height="22" rx="3" fill="#FFFFFF" stroke="#94A3B8" />
            <text x="340" y="95" textAnchor="middle" fill="#334155" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              E/M + PLC INTERLOCK
            </text>

            {/* IT UPS INPUT PANEL A BUSBAR */}
            <rect
              x="48"
              y="128"
              width="584"
              height="32"
              rx="4"
              fill={inputBusLive ? '#DBEAFE' : '#F1F5F9'}
              stroke={inputBusLive ? '#1D4ED8' : '#94A3B8'}
              strokeWidth="2.2"
            />
            <text x="64" y="148" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              IT UPS INPUT PANEL A — 630A Al. BUSBAR
            </text>
            <text
              x="618"
              y="148"
              textAnchor="end"
              fill={inputBusLive ? '#1D4ED8' : '#64748B'}
              fontSize="9.5"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {inputBusLive ? '415V ENERGIZED' : '0V DEAD'}
            </text>

            {/* Left Branch: UPS-1A Path */}
            <line x1="170" y1="160" x2="170" y2="224" stroke={upsInputLive ? '#1D4ED8' : '#CBD5E1'} strokeWidth="3.5" className={upsInputLive ? 'energized-flow' : ''} />
            {renderSwitchSymbol(170, 192, breakers.upsIsolator, 'UPS ISOLATOR')}

            {/* IT UPS-1A Box */}
            <rect
              x="54"
              y="224"
              width="232"
              height="62"
              rx="6"
              fill={upsOnline ? '#ECFDF5' : '#FFFFFF'}
              stroke={upsOnline ? '#059669' : '#94A3B8'}
              strokeWidth="2"
            />
            <text x="66" y="244" fill="#0F172A" fontSize="10.5" fontWeight="700" fontFamily="Outfit, sans-serif">
              IT UPS-1A (200kVA) + Li-Ion BCB
            </text>
            <text x="66" y="260" fill={upsOnline ? '#065F46' : '#64748B'} fontSize="9" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              {upsOnline
                ? 'ONLINE · CLEAN 415V UPS'
                : upsInputLive
                ? 'RECTIFIER READY · CLOSE BCB'
                : 'STANDBY / OFFLINE'}
            </text>
            <text x="66" y="275" fill="#475569" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              BCB: {breakers.bcbBattery ? 'CLOSED (10m Backup)' : 'OPEN'}
            </text>

            {/* Right Branch: RAW BYPASS Feeder */}
            <line x1="510" y1="160" x2="510" y2="324" stroke={bypassFeederLive ? '#D97706' : '#CBD5E1'} strokeWidth="3.5" className={bypassFeederLive ? 'energized-flow' : ''} />
            {renderSwitchSymbol(510, 210, breakers.bypassOutCb2, 'OUT/CB-2 BYPASS')}

            {/* UPS -> Q1 Line */}
            <line x1="170" y1="286" x2="170" y2="358" stroke={leftOutBusLive ? '#059669' : upsOnline ? '#10B981' : '#CBD5E1'} strokeWidth="3.5" className={leftOutBusLive ? 'energized-flow' : ''} />
            {renderSwitchSymbol(170, 322, breakers.q1Ups, 'Q1 (UPS)')}

            {/* Bypass -> Q2 Line */}
            <line x1="510" y1="300" x2="510" y2="358" stroke={rightOutBusLive ? '#D97706' : '#CBD5E1'} strokeWidth="3.5" className={rightOutBusLive ? 'energized-flow' : ''} />
            {renderSwitchSymbol(510, 322, breakers.q2Bypass, 'Q2 (BYPASS)')}

            {/* IT UPS OUTPUT PANEL A SPLIT BUSBAR WITH Q3 BUSCOUPLER */}
            {/* Left Half Bus (UPS + Load Bank) */}
            <rect
              x="48"
              y="358"
              width="244"
              height="32"
              rx="4"
              fill={loadBankBusLive ? (leftOutBusLive ? '#D1FAE5' : '#FEF3C7') : '#F1F5F9'}
              stroke={loadBankBusLive ? (leftOutBusLive ? '#059669' : '#D97706') : '#94A3B8'}
              strokeWidth="2.2"
            />
            <text x="60" y="378" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              OUT BUS-A1 {loadBankBusLive ? '· 415V' : '· 0V'}
            </text>

            {/* Q3 Bus Coupler Horizontal Switch */}
            <line x1="292" y1="374" x2="388" y2="374" stroke={breakers.q3BusCoupler ? '#059669' : '#CBD5E1'} strokeWidth="3" />
            <rect
              x="304"
              y="358"
              width="72"
              height="32"
              rx="4"
              fill={breakers.q3BusCoupler ? '#ECFDF5' : '#FFF1F2'}
              stroke={breakers.q3BusCoupler ? '#059669' : '#DC2626'}
              strokeWidth="2"
            />
            <text x="340" y="372" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              Q3 TIE
            </text>
            <text
              x="340"
              y="384"
              textAnchor="middle"
              fill={breakers.q3BusCoupler ? '#065F46' : '#991B1B'}
              fontSize="8.5"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {breakers.q3BusCoupler ? 'CLOSED' : 'OPEN'}
            </text>

            {/* Right Half Bus (Bypass + PDU-1A) */}
            <rect
              x="388"
              y="358"
              width="244"
              height="32"
              rx="4"
              fill={pduBusLive ? (rightOutBusLive ? '#FEF3C7' : '#D1FAE5') : '#F1F5F9'}
              stroke={pduBusLive ? (rightOutBusLive ? '#D97706' : '#059669') : '#94A3B8'}
              strokeWidth="2.2"
            />
            <text x="400" y="378" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              OUT BUS-A2 {pduBusLive ? '· 415V' : '· 0V'}
            </text>

            {/* Outgoing Feeders: Load Bank (Left) & PDU-1A (Right) */}
            <line x1="170" y1="390" x2="170" y2="452" stroke={loadBankEnergized ? '#059669' : '#CBD5E1'} strokeWidth="3.5" className={loadBankEnergized ? 'energized-flow' : ''} />
            {renderSwitchSymbol(170, 421, breakers.loadBankCb, 'LOAD BANK CB')}

            <line x1="510" y1="390" x2="510" y2="452" stroke={pduLoadsEnergized ? (rightOutBusLive ? '#D97706' : '#059669') : '#CBD5E1'} strokeWidth="3.5" className={pduLoadsEnergized ? 'energized-flow' : ''} />
            {renderSwitchSymbol(510, 421, breakers.pdu1aMain, 'PDU-1A MAIN')}

            {/* Load Boxes */}
            <rect
              x="66"
              y="452"
              width="208"
              height="44"
              rx="5"
              fill={loadBankEnergized ? '#ECFDF5' : '#F8FAFC'}
              stroke={loadBankEnergized ? '#059669' : '#94A3B8'}
              strokeWidth="1.8"
            />
            <text x="170" y="471" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="700" fontFamily="Outfit, sans-serif">
              200kW TEST LOAD BANK
            </text>
            <text x="170" y="486" textAnchor="middle" fill={loadBankEnergized ? '#065F46' : '#64748B'} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {loadBankEnergized ? 'ACTIVE · TESTING ON UPS' : 'ISOLATED'}
            </text>

            <rect
              x="394"
              y="452"
              width="238"
              height="44"
              rx="5"
              fill={pduLoadsEnergized ? (rightOutBusLive ? '#FEF3C7' : '#ECFDF5') : '#F8FAFC'}
              stroke={pduLoadsEnergized ? (rightOutBusLive ? '#D97706' : '#059669') : '#94A3B8'}
              strokeWidth="1.8"
            />
            <text x="513" y="471" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="700" fontFamily="Outfit, sans-serif">
              PDU-1A (175kVA K13) → QUANTUM LAB
            </text>
            <text x="513" y="486" textAnchor="middle" fill={pduLoadsEnergized ? '#0F172A' : '#64748B'} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {pduLoadsEnergized ? `LIVE · ${pduSourceMode}` : 'DE-ENERGIZED'}
            </text>
          </svg>
        </div>
      </div>

      {/* Right 5 Cols: Pre-Energization Instruments, Breaker Control Bay & SLD Logic Reference */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* Step 1: LOTO & Test Instrument Bench */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-blue-700" />
              Pre-Energization Safety Checks
            </h3>
            <span className="text-xs font-mono text-slate-500">
              {preChecksComplete ? 'CLEARED TO ENERGIZE' : 'LOCKED (TEST REQUIRED)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleRunSafetyStep('LOTO')}
              disabled={lotoCleared}
              className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                lotoCleared
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">1. LOTO & Keys</span>
                <Lock className="w-3.5 h-3.5 opacity-70" />
              </div>
              <div className="mt-1 font-mono text-[11px] opacity-80">
                {lotoCleared ? 'PASS · K2 OK' : 'Clear Permit'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleRunSafetyStep('EARTH')}
              disabled={earthTested}
              className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                earthTested
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="font-semibold">2. Earth Loop</div>
              <div className="mt-1 font-mono text-[11px] opacity-80">
                {earthTested ? '0.42 Ω PASS' : 'Run IS 3043'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleRunSafetyStep('MEGGER')}
              disabled={meggerTested}
              className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                meggerTested
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="font-semibold">3. 1000V Megger</div>
              <div className="mt-1 font-mono text-[11px] opacity-80">
                {meggerTested ? '>280 MΩ PASS' : 'Run IR Test'}
              </div>
            </button>
          </div>
        </div>

        {/* Step 2: Switchgear Breaker Control Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600" />
              Switchgear Breaker Control Bay
            </h3>
            <span className="text-xs font-mono text-slate-500">415V · 10kA/1s</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['inCb1Tx', 'IN/CB-1 · Tx-1A (630A)'],
                ['inCb2Dg', 'IN/CB-2 · DG-1A (630A)'],
                ['upsIsolator', 'UPS-1A Isolator (400A)'],
                ['bcbBattery', 'Li-Ion Battery BCB'],
                ['bypassOutCb2', 'OUT/CB-2 · Raw Bypass'],
                ['q1Ups', 'Q1 · Output UPS Incomer'],
                ['q2Bypass', 'Q2 · Output Bypass Incomer'],
                ['q3BusCoupler', 'Q3 · Output Bus Coupler'],
                ['pdu1aMain', 'OUT/CB-1 · PDU-1A (400A)'],
                ['loadBankCb', 'OUT/CB-3 · Load Bank'],
              ] as [keyof BreakerState, string][]
            ).map(([key, label]) => {
              const isOn = breakers[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleBreaker(key, label)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                    isOn
                      ? 'bg-emerald-700 text-white border-emerald-800 hover:bg-emerald-800'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  <span className="font-mono text-[11px] font-bold shrink-0">
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Official SLD IT UPS Output Panel Logic Table */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-slate-900 mb-2">
            Official SLD Logic Table (IT UPS Output Panel A)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-1.5 pr-2 font-medium">Scenario</th>
                  <th className="py-1.5 px-2 font-medium">Q1</th>
                  <th className="py-1.5 px-2 font-medium">Q2</th>
                  <th className="py-1.5 px-2 font-medium">Q3</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                <tr>
                  <td className="py-1.5 pr-2 font-sans">1. Normal UPS</td>
                  <td className="py-1.5 px-2 text-emerald-700 font-semibold">ON</td>
                  <td className="py-1.5 px-2 text-slate-500">OFF</td>
                  <td className="py-1.5 px-2 text-emerald-700 font-semibold">ON</td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-2 font-sans">2. Failure / Bypass</td>
                  <td className="py-1.5 px-2 text-slate-500">OFF</td>
                  <td className="py-1.5 px-2 text-amber-700 font-semibold">ON</td>
                  <td className="py-1.5 px-2 text-emerald-700 font-semibold">ON</td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-2 font-sans">3. Load Bank Test</td>
                  <td className="py-1.5 px-2 text-emerald-700 font-semibold">ON</td>
                  <td className="py-1.5 px-2 text-amber-700 font-semibold">ON</td>
                  <td className="py-1.5 px-2 text-red-700 font-semibold">OFF</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Commissioning Log & Completion CTA */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              Switching Sequence Log
            </h3>
            <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
              {eventLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={`px-2.5 py-1.5 rounded border ${
                    entry.type === 'PASS'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : entry.type === 'FAULT'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {entry.msg}
                </div>
              ))}
            </div>
          </div>

          {allDrillsComplete && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Award className="w-4 h-4" />
              View Final QA/QC Commissioning Report
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
