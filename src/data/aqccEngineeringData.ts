export interface InspectionObservation {
  label: string;
  observedValue: string;
  designReference: string;
}

export interface NCRChoice {
  id: string;
  label: string;
  reference: string;
}

export interface SLDCheckpoint {
  id: string;
  equipmentTag: string;
  name: string;
  train: 'SOURCE A' | 'SOURCE B' | 'SHARED';
  location: string;
  dimensions: string;
  ipRating: string;
  summarySpec: string;
  observations: InspectionObservation[];
  hasDefect: boolean;
  correctNcrId?: string;
  ncrChoices: NCRChoice[];
  explanation: string;
  sldReference: string;
}

export interface CableAuditItem {
  id: string;
  scheduleDoc: 'DC-0019 (IT Power)' | 'DC-0020 (Control)';
  category: 'POWER' | 'CONTROL';
  train: 'SOURCE A' | 'SOURCE B' | 'SHARED';
  from: string;
  to: string;
  purpose: string;
  // What is actually installed on site (what the inspector sees)
  installedSpec: {
    runs: number;
    feeders: number;
    cores: number;
    sizeSqmm: number;
    material: 'Cu' | 'Al';
    insulation: string;
    lengthMeters?: number;
    installationMethod: string;
    terminationNote: string;
  };
  // Official design specification from DC-0019 / DC-0020
  designSpec: {
    runs: number;
    feeders: number;
    cores: number;
    sizeSqmm: number;
    material: 'Cu' | 'Al';
    insulation: string;
    lengthMeters?: number;
    voltageDropPct?: string;
    deratedAmp?: string;
    terminationNote: string;
  };
  isCompliant: boolean;
  defectCategory?: 'CONDUCTOR_OR_SIZE' | 'CORE_COUNT' | 'RUNS_OR_FEEDERS' | 'TERMINATION_LOGIC';
  explanation: string;
}

export interface PowerCableRow {
  train: 'Source A' | 'Source B' | 'PDU-3 (Shared)';
  from: string;
  to: string;
  lengthM: number;
  runs: number;
  feeders: number;
  loadKw: number;
  sizeSpec: string;
  deratedA: number;
  vdPct: number;
  cumVdPct: number;
  phase: 'DAY-1' | 'DAY-N';
}

export interface ControlCableRow {
  section: 'Transformer' | 'Generator AMF' | 'LIB Block' | 'UPS Block';
  from: string;
  to: string;
  runs: number;
  blocks: number;
  cableSize: string;
  remarks: string;
}

export interface SLDGeneralNote {
  number: number;
  category: 'Protection' | 'Clearance & IP' | 'Busbar & Wiring' | 'Metering & EPMS' | 'Interlock & Safety';
  text: string;
}

export interface AnsiRelayCode {
  code: string;
  name: string;
  appliedAt: string;
}

export const DOCUMENT_ASSETS = [
  {
    id: 'sld',
    docNo: 'O25163-E-SP-00-1L-0006',
    title: 'LV Single Line Diagram (IT) — Sheet 1',
    rev: 'Rev A · 03.04.2026',
    scope: 'Source A & B IT Power Trains, Transformers, DG AMF, UPS Input/Output, STS-1, PDU-1A/1B/3',
    pdfPath: '/assets/aistudio/6_O25163-E__SP-00-1L-0006_LV_SINGLE_LINE_DIAGRAM__IT__SHEET_1_4566a1c7.pdf',
  },
  {
    id: 'power-schedule',
    docNo: 'O25163-E-SP-00-DC-0019',
    title: 'Power Cable Schedule (MV, IT & Mechanical)',
    rev: 'Rev A · 03.04.2026',
    scope: 'IT Power Cable Sizing, Runs, Voltage Drop, Derated Current Capacity (Pages 3–4)',
    pdfPath: '/assets/aistudio/44_O25163-E-SP-00-DC-0019_CABLE_SCHEDULE_5256d0b0.pdf',
  },
  {
    id: 'control-schedule',
    docNo: 'O21563-E-SP-00-DC-0020',
    title: 'Control Cable Schedule',
    rev: 'Rev A · 03.04.2026',
    scope: 'Transformer WTI/REF, DG AMF-PLC Transfer, Galaxy LIB Shunt Trip, UPS SKRU & Bypass Signals',
    pdfPath: '/assets/aistudio/45_O21563-E-SP-00-DC-0020_CONTROL_CABLE_SCHEDULE_737fde26.pdf',
  },
];

// ============================================================================
// MISSION 1: SLD & PANEL COMPLIANCE WALKDOWN (8 CHECKPOINTS)
// ============================================================================
export const SLD_CHECKPOINTS: SLDCheckpoint[] = [
  {
    id: 'tx-1a',
    equipmentTag: 'TRANSFORMER-1A',
    name: '250kVA Dry-Type Distribution Transformer 1A',
    train: 'SOURCE A',
    location: 'Transformer Bay A (Fed from MV ICOG Panel-1A)',
    dimensions: 'Dry-Type Indoor Enclosure',
    ipRating: 'IP-42 (Indoor)',
    summarySpec: '250 kVA, 33kV/0.433kV, 4% Z, OLTC +10% to -10% (2.5% steps), Class F Al. Winding',
    observations: [
      { label: 'Rating & Voltage Ratio', observedValue: '250 kVA, 33kV / 0.433kV, Z = 4.0%', designReference: '250 kVA, 33kV/0.433kV, 4% Impedance' },
      { label: 'Neutral Earth CT (CT ES)', observedValue: '630/1A, Accuracy Class 0.5S (5VA)', designReference: '630/1A, CL: PS dedicated to 64R REF Relay' },
      { label: 'Mechanical Key Interlock', observedValue: 'KEY: K2 installed and trapped with ICOG-1A', designReference: 'KEY: K2 Mechanical Interlock' },
      { label: 'Earthing Connection', observedValue: 'Double earthed with GI flats per IS 3043-1987', designReference: 'Note 3 & 4: Double earthed per IS 3043-1987' },
    ],
    hasDefect: true,
    correctNcrId: 'ncr-ct-class',
    ncrChoices: [
      { id: 'ncr-ct-class', label: 'Wrong Neutral CT Class — 0.5S metering core installed instead of Class PS for 64R REF protection', reference: 'SLD Transformer-1A CT ES: 630/1A CL: PS' },
      { id: 'ncr-tx-impedance', label: 'Impedance mismatch — 4% impedance violates 5% K13 requirement', reference: 'SLD PDU Isolation Tx Spec' },
      { id: 'ncr-key-k1', label: 'Incorrect Castell Key code — Transformer requires KEY: K1 instead of K2', reference: 'SLD Interlock Key Schedule' },
      { id: 'ncr-winding', label: 'Aluminium winding not permitted — must be Copper winding', reference: 'SLD Transformer-1A Spec' },
    ],
    explanation:
      'Restricted Earth Fault (64R) protection requires a Class PS (Protection Special / knee-point matched) neutral CT (630/1A, CL: PS) so the relay does not saturate and mal-operate during external through-faults. A 0.5S metering CT will saturate prematurely.',
    sldReference: 'O25163-E-SP-00-1L-0006 · Transformer-1A Neutral CT ES',
  },
  {
    id: 'dg-amf-a',
    equipmentTag: 'DG-1A AMF PANEL',
    name: '320kVA Generator AMF Panel A',
    train: 'SOURCE A',
    location: 'Ground Floor DG Space-1',
    dimensions: '1360(L) × 660(W) × 2100(H) mm',
    ipRating: 'IP-42',
    summarySpec: '320kVA / 256kW Prime DG, 630A 4P MCCB (10kA/1Sec), PM 8000 PQM, SPD Type-1, 12-Way Annunciator',
    observations: [
      { label: 'Incomer & Outgoing Breakers', observedValue: '630A, 4P MCCB, 10kA/1Sec + Load Bank Feeder', designReference: '630A, 4P MCCB, 10kA/1Sec' },
      { label: 'Power Quality Meter & Surge', observedValue: 'PM 8000 Series + Type-1 SPD with 3P MPCB', designReference: 'PM 8000 + Type-1 SPD' },
      { label: 'Relay Protection Suite', observedValue: 'Relays 27, 37, 40, 49, 50, 59, 59G, 64G, 74, 80, 81, 86, 95 verified', designReference: 'SLD DG-1A AMF Relay Suite' },
      { label: 'Cable Entry & Key Interlock', observedValue: 'Entry: Top / Exit: Top · KEY: K1 fitted · Front clearance 1250mm', designReference: 'Entry/Exit Top, KEY: K1, Note 13 (>1000mm)' },
    ],
    hasDefect: false,
    ncrChoices: [
      { id: 'ncr-spd', label: 'Type-1 SPD should be replaced with Type-2 SPD at AMF incomer', reference: 'SLD DG-1A AMF Panel' },
      { id: 'ncr-ip55', label: 'Panel ingress protection must be IP-55 instead of IP-42', reference: 'SLD DG-1A AMF Panel Spec' },
      { id: 'ncr-mccb', label: 'Breaker rating is undersized for 320kVA DG (requires 800A ACB)', reference: 'SLD DG-1A AMF Panel' },
      { id: 'ncr-clearance', label: 'Front clearance of 1250mm violates Note 13 minimum clearance', reference: 'SLD Note 13' },
    ],
    explanation:
      'DG-1A AMF Panel is fully compliant with O25163-E-SP-00-1L-0006: 630A 4P 10kA/1s MCCBs, Type-1 SPD, PM 8000 PQM, KEY: K1 interlock, Top/Top entry, IP-42 enclosure, and 1250mm front clearance (>1000mm minimum per Note 13).',
    sldReference: 'O25163-E-SP-00-1L-0006 · DG-1A AMF Panel & Note 13',
  },
  {
    id: 'ups-in-a',
    equipmentTag: 'IT UPS INPUT PANEL A',
    name: 'IT UPS Input Panel A (630A Al. Busbar)',
    train: 'SOURCE A',
    location: 'First Floor Electrical Room-A',
    dimensions: '4050(L) × 700(D) × 2100(H) mm',
    ipRating: 'IP-42',
    summarySpec: '630A 415V 3Ø 4W 10kA/1s Al. Busbar, IN/CB-1 (Tx), IN/CB-2 (DG), TIE with E/M + PLC Interlock',
    observations: [
      { label: 'Main Busbar & Sleeving', observedValue: '630A Aluminium Busbar · R/Y/B + Black Neutral PVC sleeves', designReference: '630A Al. Busbar, Note 29 R/Y/B + Black' },
      { label: 'Incomer Interlock Test', observedValue: 'IN/CB-1 (Tx) and IN/CB-2 (DG) can both close simultaneously when PLC is in Manual', designReference: 'E/M + PLC Interlock & Note 22 (No source paralleling)' },
      { label: 'Metering & Communications', observedValue: 'PM 8000 Level-1 PQM with Modbus TCP/IP port wired', designReference: 'PM 8000, Note 14 Modbus TCP/IP' },
      { label: 'Auxiliary Control Wiring', observedValue: '1.5 sqmm Grey (Voltage), 2.5 sqmm Grey (CT/LT), 2.5 sqmm Green (Earth)', designReference: 'Note 27 PVC FRLS Flexible Cu 1100V' },
    ],
    hasDefect: true,
    correctNcrId: 'ncr-interlock-parallel',
    ncrChoices: [
      { id: 'ncr-interlock-parallel', label: 'Defective Electro-Mechanical Interlock — allows paralleling Transformer and DG sources in Manual mode', reference: 'SLD Note 22 & E/M PLC Interlock' },
      { id: 'ncr-busbar-cu', label: 'Aluminium busbar installed — IT UPS Input Panel requires Copper busbar', reference: 'SLD Input Panel A Busbar Spec' },
      { id: 'ncr-wire-color', label: 'Auxiliary voltage & CT wiring must be Red/Yellow/Blue instead of Grey', reference: 'SLD Note 27' },
      { id: 'ncr-meter-rs485', label: 'PM 8000 meter wired on Modbus TCP/IP instead of RS-485 only', reference: 'SLD Note 14' },
    ],
    explanation:
      'SLD Note 22 strictly mandates that wherever two or more incomers are available, paralleling of two sources MUST be prevented. Even in Manual mode, the physical Electro-Mechanical (E/M) interlock must mechanically prevent simultaneous closure of IN/CB-1 (Transformer) and IN/CB-2 (DG).',
    sldReference: 'O25163-E-SP-00-1L-0006 · IT UPS Input Panel A & Note 22',
  },
  {
    id: 'ups-1a',
    equipmentTag: 'IT UPS-1A + LIB',
    name: '200kVA IT UPS-1A & Li-Ion Battery Bank',
    train: 'SOURCE A',
    location: 'Ground Floor Electrical Room-A / Battery Room A',
    dimensions: 'Isolator: 250(L) × 600(D) × 800(H) mm',
    ipRating: 'IP-42 (Isolator)',
    summarySpec: '200kVA 3-Phase 50Hz 415V UPS, 400A 4P Isolator MCCB, Galaxy Li-Ion Battery Bank (10 Min Backup)',
    observations: [
      { label: 'UPS Capacity & Isolator', observedValue: '200kVA 3Ø 415V 50Hz · 400A 4P MCCB Isolator Panel', designReference: '200kVA IT UPS-1A · 400A 4P MCCB' },
      { label: 'Battery Backup & Breaker', observedValue: 'Galaxy Li-Ion Battery Bank rated 10 min backup with BCB', designReference: 'Li-Ion Battery Bank with 10 min backup + BCB' },
      { label: 'Isolator Door Interlock', observedValue: 'Mechanical door interlock prevents opening while 400A MCCB is ON', designReference: 'Note 21: Door interlock active when ON' },
      { label: 'Panel Nameplate', observedValue: '3mm anodised Aluminium plate, white lettering on blue background', designReference: 'Note 28: 3mm Anodised Al. White on Blue' },
    ],
    hasDefect: false,
    ncrChoices: [
      { id: 'ncr-batt-time', label: 'Battery backup is 10 minutes — SLD requires 30 minutes backup', reference: 'SLD IT UPS-1A Spec' },
      { id: 'ncr-nameplate', label: 'Nameplate must be black letters on yellow background', reference: 'SLD Note 28' },
      { id: 'ncr-isolator-3p', label: '400A Isolator must be 3-Pole instead of 4-Pole MCCB', reference: 'SLD UPS Isolator Spec' },
      { id: 'ncr-door-il', label: 'Door interlock should allow live thermography opening', reference: 'SLD Note 21' },
    ],
    explanation:
      'IT UPS-1A, its 400A 4P Isolator Panel, Galaxy Li-Ion 10-minute Battery Bank, door interlock (Note 21), and 3mm anodised Al. white-on-blue nameplate (Note 28) all pass verification.',
    sldReference: 'O25163-E-SP-00-1L-0006 · IT UPS-1A, Note 21 & Note 28',
  },
  {
    id: 'ups-out-a',
    equipmentTag: 'IT UPS OUTPUT PANEL A',
    name: 'IT UPS Output Panel A (Q1 / Q2 / Q3 + SKRU)',
    train: 'SOURCE A',
    location: 'Ground Floor Electrical Room-A',
    dimensions: '4050(L) × 700(D) × 2100(H) mm',
    ipRating: 'IP-42',
    summarySpec: '400A 415V 10kA/1s Al. Busbar, Q1 (UPS), Q2 (Bypass), Q3 (Bus Coupler) with SKRU Solenoid Interlock',
    observations: [
      { label: 'Incomers & Bus Coupler', observedValue: 'Q1, Q2, Q3 all 400A 4P MCCB (10kA/1Sec) with EM 6400NG Level-2 meters', designReference: '400A 4P MCCB 10kA/1s + EM 6400NG' },
      { label: 'Outgoing STS-1 Feeder', observedValue: 'OUT/CB-2 fitted with 100A 4P MCCB (10kA/1Sec) to STS-1', designReference: '100A 4P MCCB 10kA/1s to STS-1' },
      { label: 'Panel Erection Clearance', observedValue: 'Front clearance: 720mm (obstructed by temporary cable tray support); Rear: 150mm (Top entry)', designReference: 'Note 13A: Front clearance MUST be > 1000mm' },
      { label: 'SKRU & Solenoid Logic', observedValue: 'SKRU solenoid interlocked to UPS Bypass status preventing Q1+Q2+Q3 closed', designReference: 'SLD Switching Logic Table & DC-0020' },
    ],
    hasDefect: true,
    correctNcrId: 'ncr-front-clearance',
    ncrChoices: [
      { id: 'ncr-front-clearance', label: 'Panel erection clearance violation — 720mm front clearance is below the mandatory >1000mm safe working space', reference: 'SLD Note 13(A): Front > 1000mm' },
      { id: 'ncr-rear-clearance', label: 'Rear clearance of 150mm fails minimum 750mm requirement', reference: 'SLD Note 13(C): < 200mm if Top entry' },
      { id: 'ncr-sts-breaker', label: 'STS-1 outgoing feeder must be 400A 4P MCCB instead of 100A', reference: 'SLD Output Panel A Outgoing' },
      { id: 'ncr-em6400', label: 'Level-2 EM 6400NG meter not approved for Output Panel', reference: 'SLD Output Panel A Metering' },
    ],
    explanation:
      'SLD Note 13(A) requires front panel clearance to be strictly MORE than 1000mm for safe arc-flash egress and breaker racking. (Note that 150mm rear clearance IS compliant under Note 13(C) because Output Panel A has Top cable entry/exit with no rear cable entries.)',
    sldReference: 'O25163-E-SP-00-1L-0006 · Note 13(A) & Output Panel A',
  },
  {
    id: 'pdu-1a',
    equipmentTag: 'PDU-1A',
    name: '175kVA Power Distribution Unit — PDU-1A',
    train: 'SOURCE A',
    location: 'Ground Floor Electrical Room-A',
    dimensions: '960(L) × 1260(W) × 2000(H) mm',
    ipRating: 'IP-42',
    summarySpec: '400A TP LSIG Incomer -> 175kVA 415/415V Z=5% K13 Isolation Tx -> 400A TP+2N Cu. Busbar (10kA)',
    observations: [
      { label: 'Isolation Transformer', observedValue: '175 kVA, 415/415V, Z = 5%, K-4 Rated Isolation Transformer', designReference: '175 kVA, 415/415V, Z = 5%, K-13 Rated Isolation Tx' },
      { label: 'Secondary Busbar & Breaker', observedValue: '400A TP+2N MCCB (LSI) feeding 400A TP+2N Copper Busbar (10kA)', designReference: '400A TP+2N MCCB LSI + 400A TP+2N Cu. Busbar' },
      { label: 'Metering & Branch Monitoring', observedValue: 'EM 6400 NG (400/5A CL-0.5) with Neutral Current sensing + RS-485 BCM', designReference: 'Note 23 (Neutral Current) & Note 24 (BCM EPMS)' },
      { label: 'Outgoing MCBs (Day-1)', observedValue: '32A 4P MCB (Qubit Control RF 1A) · 20A/32A DP MCB (Utility & Cryostat)', designReference: 'SLD PDU-1A Outgoing Schedule' },
    ],
    hasDefect: true,
    correctNcrId: 'ncr-k13-factor',
    ncrChoices: [
      { id: 'ncr-k13-factor', label: 'Under-rated harmonic transformer — K-4 rated unit supplied instead of K-13 rated Isolation Transformer', reference: 'SLD PDU-1A: 175kVA K13 Rated' },
      { id: 'ncr-tp2n', label: '200% Neutral (TP+2N) busbar is non-standard and must be replaced with 100% TPN', reference: 'SLD PDU-1A Busbar Spec' },
      { id: 'ncr-ct-5a', label: 'CT secondary should be 400/1A instead of 400/5A in PDU-1A', reference: 'SLD PDU-1A Metering' },
      { id: 'ncr-pdu-cu', label: 'Copper busbar must be Aluminium to match UPS Output Panel', reference: 'SLD PDU-1A Busbar Spec' },
    ],
    explanation:
      'Quantum computing RF control racks and cryostat power supplies generate heavy triplen harmonic currents. PDU-1A strictly requires a K-13 rated 175kVA isolation transformer and TP+2N (double-rated neutral) copper busbar; a K-4 transformer will overheat under non-linear IT harmonic load.',
    sldReference: 'O25163-E-SP-00-1L-0006 · PDU-1A Isolation Transformer Spec',
  },
  {
    id: 'sts-pdu3',
    equipmentTag: 'STS-1 & PDU-3',
    name: '100A Static Transfer Switch & 45kVA PDU-3',
    train: 'SHARED',
    location: 'Ground Floor Electrical Room-A',
    dimensions: 'STS-1: 800×600×1750 · PDU-3: 960×1260×2000 mm',
    ipRating: 'STS-1: IP-20 · PDU-3: IP-42',
    summarySpec: '100A 415V Dual-Source STS-1 -> 45kVA K13 Isolation Tx -> 100A TP+2N Cu. Busbar -> Runtime Racks & GHS',
    observations: [
      { label: 'STS-1 Dual Input Feeders', observedValue: 'Source A from IT UPS Output Panel A · Source B from IT UPS Output Panel B', designReference: 'Dual-fed 100A 415V STS-1' },
      { label: 'PDU-3 Isolation Transformer', observedValue: '45 kVA, 415/415V, Z = 5%, K-13 Rated · 100A TP LSIG Primary / 100A TP+2N LSI Secondary', designReference: '45 kVA K13, 100A TP+2N Cu. Busbar' },
      { label: 'PDU-3 Metering & CT', observedValue: 'EM 6400 NG with 100/5A CL-0.5 CT + Neutral Current & Branch Circuit Monitoring', designReference: '100/5A CL-0.5, Note 23 & 24' },
      { label: 'Enclosure Ratings', observedValue: 'STS-1 IP-20 indoor enclosure · PDU-3 IP-42 indoor enclosure', designReference: 'SLD STS-1 (IP20) & PDU-3 (IP42)' },
    ],
    hasDefect: false,
    ncrChoices: [
      { id: 'ncr-sts-ip', label: 'STS-1 IP-20 enclosure violates IP-42 panel specification', reference: 'SLD STS-1 Spec Box explicitly shows IP-20' },
      { id: 'ncr-pdu3-size', label: 'PDU-3 transformer must be 175kVA like PDU-1A and PDU-1B', reference: 'SLD PDU-3 Spec (45kVA)' },
      { id: 'ncr-sts-single', label: 'STS-1 should be fed from Utility Raw Bypass only', reference: 'SLD STS-1 Dual UPS Feed' },
      { id: 'ncr-pdu3-ct', label: 'PDU-3 CT ratio must be 400/5A instead of 100/5A', reference: 'SLD PDU-3 Metering' },
    ],
    explanation:
      'Both STS-1 and PDU-3 match drawing O25163-E-SP-00-1L-0006 completely. Notably, the SLD explicitly specifies IP-20 for the STS-1 cabinet (800×600×1750mm) inside Electrical Room-A and a 45kVA K-13 isolation transformer with 100/5A CL-0.5 metering for PDU-3.',
    sldReference: 'O25163-E-SP-00-1L-0006 · STS-1 & PDU-3',
  },
  {
    id: 'ups-in-b',
    equipmentTag: 'IT UPS INPUT PANEL B',
    name: 'IT UPS Input Panel B & Source B Auxiliary Wiring',
    train: 'SOURCE B',
    location: 'First Floor Electrical Room-B',
    dimensions: '4050(L) × 700(D) × 2100(H) mm',
    ipRating: 'IP-42',
    summarySpec: '630A 415V 3Ø 4W 10kA/1s Al. Busbar, Fed by Transformer-1B & DG-1B AMF, Tie to Panel A',
    observations: [
      { label: 'Busbar & Current Density', observedValue: '630A Al. Busbar sized at 0.8 A/sqmm (R/Y/B + Black Neutral sleeves)', designReference: 'Note 18 (0.8 A/sqmm Al.) & Note 29' },
      { label: 'CT & Earth Aux Wiring', observedValue: 'CT secondary wired in 1.5 sqmm Grey; Panel door earth wired in 1.5 sqmm Green', designReference: 'Note 27: CT/LT circuit = 2.5 sqmm (Grey), Earthing = 2.5 sqmm (Green)' },
      { label: 'Outgoing UPS & Bypass MCCBs', observedValue: '400A 4P MCCB (35kA/1Sec) with microprocessor LSIG release', designReference: 'SLD Input Panel B Outgoing & Note 6' },
      { label: 'E/M + PLC Tie Interlock', observedValue: 'TIE breaker mechanically & PLC interlocked against Tx-1B and DG-1B', designReference: 'E/M + PLC Interlock & Note 22' },
    ],
    hasDefect: true,
    correctNcrId: 'ncr-aux-wire-gauge',
    ncrChoices: [
      { id: 'ncr-aux-wire-gauge', label: 'Undersized auxiliary CT & earthing wiring — 1.5 sqmm used instead of mandatory 2.5 sqmm FRLS Cu.', reference: 'SLD Note 27: CT/LT 2.5sqmm, Earth 2.5sqmm' },
      { id: 'ncr-al-density', label: 'Aluminium busbar current density must be 1.25 A/sqmm instead of 0.8 A/sqmm', reference: 'SLD Note 18 (1.25 is Cu, 0.8 is Al)' },
      { id: 'ncr-35ka-high', label: 'Outgoing 35kA MCCBs exceed 10kA busbar rating and must be downgraded', reference: 'SLD Input Panel B Outgoings' },
      { id: 'ncr-tie-remove', label: 'Tie feeder between Panel A and Panel B is not permitted in Tier-III design', reference: 'SLD Tie Feeder Spec' },
    ],
    explanation:
      'SLD Note 27 explicitly distinguishes auxiliary wire cross-sections: Voltage circuits use 1.5 sqmm (Grey), whereas CT/LT circuits MUST use 2.5 sqmm (Grey) to avoid excess CT burden, and internal earthing MUST use 2.5 sqmm (Green) PVC FRLS flexible copper (1100V grade).',
    sldReference: 'O25163-E-SP-00-1L-0006 · Note 27 & IT UPS Input Panel B',
  },
];

// ============================================================================
// MISSION 2: POWER & CONTROL CABLE SCHEDULE CROSS-AUDIT (10 RUNS)
// ============================================================================
export const CABLE_AUDIT_ITEMS: CableAuditItem[] = [
  {
    id: 'cab-1',
    scheduleDoc: 'DC-0019 (IT Power)',
    category: 'POWER',
    train: 'SOURCE A',
    from: '250kVA TRANSFORMER-1A',
    to: 'IT UPS INPUT PANEL-1A',
    purpose: 'Primary LV Incomer Feeder (250 kW, Day-1)',
    installedSpec: {
      runs: 2,
      feeders: 1,
      cores: 4,
      sizeSqmm: 300,
      material: 'Al',
      insulation: 'XLPE Al. Armoured',
      lengthMeters: 58,
      installationMethod: 'In Air (Perforated Cable Tray)',
      terminationNote: '4 brass double-compression glands · Total cable 116m',
    },
    designSpec: {
      runs: 2,
      feeders: 1,
      cores: 4,
      sizeSqmm: 300,
      material: 'Al',
      insulation: 'XLPE Al. Armoured',
      lengthMeters: 58,
      voltageDropPct: '0.59% (Cum. 1.59%)',
      deratedAmp: '732.2 A',
      terminationNote: '4 terminations · Total 116m',
    },
    isCompliant: true,
    explanation:
      'Verified compliant against DC-0019 Page 3: 2 runs of 4C × 300 sqmm XLPE Al. Armoured cable laid in air (58m route / 116m total) yields 732.2A derated capacity and 0.59% voltage drop.',
  },
  {
    id: 'cab-2',
    scheduleDoc: 'DC-0019 (IT Power)',
    category: 'POWER',
    train: 'SOURCE A',
    from: 'IT UPS-1A 200kW ISOLATOR',
    to: 'IT UPS-1A 200kW',
    purpose: 'UPS Rectifier Input Feeder (200 kW, Day-1)',
    installedSpec: {
      runs: 2,
      feeders: 1,
      cores: 4,
      sizeSqmm: 150,
      material: 'Al',
      insulation: 'XLPE Al. Armoured',
      lengthMeters: 12,
      installationMethod: 'In Air',
      terminationNote: '4 terminations · Contractor reused upstream 4C×150 Al. cable',
    },
    designSpec: {
      runs: 1,
      feeders: 4,
      cores: 1,
      sizeSqmm: 240,
      material: 'Cu',
      insulation: 'XLPE Cu. Single-Core (R, Y, B, N)',
      lengthMeters: 12,
      voltageDropPct: '0.15% (Cum. 1.15%)',
      deratedAmp: '504.6 A',
      terminationNote: '8 terminations (1R×1C×240 Cu. Phase + Neutral · 48m total)',
    },
    isCompliant: false,
    defectCategory: 'CONDUCTOR_OR_SIZE',
    explanation:
      'Critical SLD & DC-0019 violation! While the upstream feeder to the Isolator is 2R×4C×150 sqmm Al., the tight bending radius & terminal lug space inside the 200kVA UPS explicitly requires 1R×1C×240 sqmm Copper single-core cables (4 feeders: R, Y, B, N = 8 terminations, 504.6A derated).',
  },
  {
    id: 'cab-3',
    scheduleDoc: 'DC-0020 (Control)',
    category: 'CONTROL',
    train: 'SOURCE A',
    from: 'GENERATOR AMF PANEL A',
    to: 'IT UPS INPUT PANEL A',
    purpose: 'AMF to LT Panel PLC for EB to DG Auto-Transfer',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 12,
      sizeSqmm: 1.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      installationMethod: 'Dedicated Control Tray',
      terminationNote: 'Terminated at PLC I/O strip — 7 spare/interlock signals left unwired',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 19,
      sizeSqmm: 1.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      terminationNote: '19C × 1.5 sqmm Cu. (1 run per block)',
    },
    isCompliant: false,
    defectCategory: 'CORE_COUNT',
    explanation:
      'Control Cable Schedule DC-0020 (Page 4, GEN S.No 1) specifies 19C × 1.5 sqmm Cu. between Generator AMF Panel and IT UPS Input Panel A & B for full EB-to-DG PLC transfer & interlocking handshakes. Installing a 12-core cable omits essential interlock and status signals.',
  },
  {
    id: 'cab-4',
    scheduleDoc: 'DC-0020 (Control)',
    category: 'CONTROL',
    train: 'SOURCE A',
    from: 'IT UPS INPUT PANEL A',
    to: 'ICOG-1A (MV PANEL)',
    purpose: 'CT Reference for Restricted Earth Fault (64R REF)',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 1.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Armoured',
      installationMethod: 'Control Trench',
      terminationNote: 'Connected from IN/CB-1 Class PS CT to MV ICOG-1A 64R relay',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 2.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Armoured',
      terminationNote: '4C × 2.5 sqmm Cu. (DC-0020 Page 2, S.No 5 & SLD Note 27)',
    },
    isCompliant: false,
    defectCategory: 'CONDUCTOR_OR_SIZE',
    explanation:
      'CT reference circuits for 64R Restricted Earth Fault MUST use 4C × 2.5 sqmm Cu. (DC-0020 Page 2, S.No 5 & SLD Note 27). Using 1.5 sqmm increases lead resistance and CT burden, risking REF stability failure.',
  },
  {
    id: 'cab-5',
    scheduleDoc: 'DC-0019 (IT Power)',
    category: 'POWER',
    train: 'SOURCE A',
    from: 'IT UPS OUTPUT PANEL-1A',
    to: 'STS-1 (100A, 3Phase, 415V)',
    purpose: 'Source A Dual-Feed Input to Static Transfer Switch (40 kW)',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 25,
      material: 'Al',
      insulation: 'XLPE Al. Armoured',
      lengthMeters: 28,
      installationMethod: 'In Air',
      terminationNote: '2 terminations · 28m run · Fed from OUT/CB-2 (100A 4P MCCB)',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 25,
      material: 'Al',
      insulation: 'XLPE Al. Armoured',
      lengthMeters: 28,
      voltageDropPct: '1.10% (Cum. 2.10%)',
      deratedAmp: '75.3 A',
      terminationNote: '2 terminations · 28m total',
    },
    isCompliant: true,
    explanation:
      'Compliant with DC-0019 Page 3: 1R × 4C × 25 sqmm XLPE Al. Armoured (28m, 75.3A derated, 1.10% Vd) matches the SLD and IT Cable Schedule for STS-1 Source A.',
  },
  {
    id: 'cab-6',
    scheduleDoc: 'DC-0019 (IT Power)',
    category: 'POWER',
    train: 'SOURCE A',
    from: 'PDU-1A',
    to: '1A - QUBIT CONTROL RF 1A',
    purpose: '3-Phase Quantum RF Rack Supply (4.8 kW, Day-1)',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 3,
      sizeSqmm: 4,
      material: 'Cu',
      insulation: 'XLPE Cu. Armoured',
      lengthMeters: 49,
      installationMethod: 'In Air (Underfloor Tray)',
      terminationNote: 'Terminated at 32A 4P MCB outgoing feeder #1',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 5,
      sizeSqmm: 4,
      material: 'Cu',
      insulation: 'XLPE Cu. Armoured (3P + N + E)',
      lengthMeters: 49,
      voltageDropPct: '0.59% (Cum. 1.59%)',
      deratedAmp: '41.3 A',
      terminationNote: '1R × 5C × 4 sqmm Cu. (2 terminations · 49m)',
    },
    isCompliant: false,
    defectCategory: 'CORE_COUNT',
    explanation:
      'Qubit Control RF 1A is a 3-phase 4.8kW load fed from a 32A 4P MCB on PDU-1A and requires 5C × 4 sqmm XLPE Cu. Armoured (R, Y, B, N, E) per DC-0019 Page 3. A 3C × 4 sqmm cable is only for single-phase Utility/Cryostat outlets!',
  },
  {
    id: 'cab-7',
    scheduleDoc: 'DC-0020 (Control)',
    category: 'CONTROL',
    train: 'SOURCE B',
    from: '200kVA UPS-1B',
    to: 'IT UPS OUTPUT PANEL B (INPUT BREAKER STATUS)',
    purpose: 'UPS Output Panel Input Breaker Auxiliary Status Feedback',
    installedSpec: {
      runs: 2,
      feeders: 1,
      cores: 3,
      sizeSqmm: 2.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      installationMethod: 'Control Raceway',
      terminationNote: 'Only 2 runs pulled between UPS-1B and Output Panel B',
    },
    designSpec: {
      runs: 4,
      feeders: 1,
      cores: 3,
      sizeSqmm: 2.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      terminationNote: '4 runs per UPS block × 3C × 2.5 sqmm Cu. (DC-0020 Page 6, S.No 4)',
    },
    isCompliant: false,
    defectCategory: 'RUNS_OR_FEEDERS',
    explanation:
      'DC-0020 Page 6 (UPS BLOCK S.No 4) explicitly requires 4 runs of 3C × 2.5 sqmm Cu. per UPS block for Output Panel Input Breaker status feedback. Only 2 runs were installed on site.',
  },
  {
    id: 'cab-8',
    scheduleDoc: 'DC-0020 (Control)',
    category: 'CONTROL',
    train: 'SOURCE B',
    from: 'LIB CABINET (BATTERY ROOM B)',
    to: '200kVA UPS-1B',
    purpose: 'Galaxy LIB Shunt Trip & Battery Breaker Auxiliary Sensing',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 1.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      installationMethod: 'Battery Room Conduit',
      terminationNote: 'Rack 1 wired to UPS-1B; Rack 2 auxiliary contact wired in parallel instead of series',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 4,
      sizeSqmm: 1.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      terminationNote: 'Rack 1 to Rack 2 internal cable MUST be connected in SERIES for all LIB breakers',
    },
    isCompliant: false,
    defectCategory: 'TERMINATION_LOGIC',
    explanation:
      'DC-0020 Page 5 (LIB BLOCK S.No 2) mandates that from Galaxy LIB Rack 1 to Rack 2, the internal auxiliary sensing cable MUST be connected in SERIES so opening ANY battery breaker immediately signals the UPS. Parallel wiring masks a single-rack trip!',
  },
  {
    id: 'cab-9',
    scheduleDoc: 'DC-0019 (IT Power)',
    category: 'POWER',
    train: 'SHARED',
    from: 'PDU-3',
    to: '3A - RUNTIME RACK 1A',
    purpose: 'Quantum Runtime Rack 1A Feeder (2.0 kW, Day-1)',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 5,
      sizeSqmm: 4,
      material: 'Cu',
      insulation: 'XLPE Cu. Armoured',
      lengthMeters: 50,
      installationMethod: 'In Air',
      terminationNote: '2 terminations · 50m run · 32A 4P MCB on PDU-3',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 5,
      sizeSqmm: 4,
      material: 'Cu',
      insulation: 'XLPE Cu. Armoured',
      lengthMeters: 50,
      voltageDropPct: '0.25% (Cum. 1.62%)',
      deratedAmp: '41.3 A',
      terminationNote: '2 terminations · 50m total',
    },
    isCompliant: true,
    explanation:
      'Verified compliant against DC-0019 Page 4: PDU-3 to Runtime Rack 1A (3A) uses 1R × 5C × 4 sqmm XLPE Cu. Armoured (50m, 41.3A derated, 0.25% Vd, Day-1 scope).',
  },
  {
    id: 'cab-10',
    scheduleDoc: 'DC-0020 (Control)',
    category: 'CONTROL',
    train: 'SOURCE A',
    from: '200kVA UPS-1A',
    to: 'GENERATOR AMF PANEL A',
    purpose: 'DG Running Cut-Off Signal to Battery Charging',
    installedSpec: {
      runs: 1,
      feeders: 1,
      cores: 3,
      sizeSqmm: 2.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      installationMethod: 'Control Tray',
      terminationNote: '1 run terminated · Inhibits battery recharge draw when DG-1A is active',
    },
    designSpec: {
      runs: 1,
      feeders: 1,
      cores: 3,
      sizeSqmm: 2.5,
      material: 'Cu',
      insulation: 'PVC FRLS Cu. Control Cable',
      terminationNote: '3C × 2.5 sqmm Cu. (DC-0020 Page 6, S.No 5)',
    },
    isCompliant: true,
    explanation:
      'Verified compliant against DC-0020 Page 6 (UPS BLOCK S.No 5): 1 run of 3C × 2.5 sqmm Cu. links 200kVA UPS-1A to Generator AMF Panel to cut off battery charging when running on DG power.',
  },
];

// ============================================================================
// OFFICIAL REFERENCE TABLES (FROM DC-0019, DC-0020 & O25163-E-SP-00-1L-0006)
// ============================================================================
export const OFFICIAL_POWER_CABLES: PowerCableRow[] = [
  { train: 'Source A', from: '250kVA TRANSFORMER-1A', to: 'IT UPS INPUT PANEL-1A', lengthM: 58, runs: 2, feeders: 1, loadKw: 250, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.59, cumVdPct: 1.59, phase: 'DAY-1' },
  { train: 'Source A', from: '320kVA GENERATOR (DG-1A)', to: '320kVA GENERATOR AMF PANEL', lengthM: 20, runs: 2, feeders: 1, loadKw: 304, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.25, cumVdPct: 1.25, phase: 'DAY-1' },
  { train: 'Source A', from: '320kVA GENERATOR AMF PANEL', to: 'IT UPS INPUT PANEL-1A', lengthM: 35, runs: 2, feeders: 1, loadKw: 304, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.43, cumVdPct: 1.43, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS INPUT PANEL-1A', to: 'IT UPS INPUT PANEL-1B (TIE)', lengthM: 40, runs: 2, feeders: 1, loadKw: 250, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.41, cumVdPct: 1.41, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS INPUT PANEL A', to: 'IT UPS-1A 200kW ISOLATOR', lengthM: 54, runs: 2, feeders: 1, loadKw: 200, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 0.91, cumVdPct: 1.91, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS-1A 200kW ISOLATOR', to: 'IT UPS-1A 200kW', lengthM: 12, runs: 1, feeders: 4, loadKw: 200, sizeSpec: '1C×240 sqmm-Cu', deratedA: 504.6, vdPct: 0.15, cumVdPct: 1.15, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS-1A 200kW', to: 'IT UPS OUTPUT PANEL-1A', lengthM: 16, runs: 1, feeders: 4, loadKw: 200, sizeSpec: '1C×240 sqmm-Cu', deratedA: 504.6, vdPct: 0.20, cumVdPct: 1.20, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS INPUT PANEL-1A', to: 'IT UPS OUTPUT PANEL-1A (BYPASS)', lengthM: 64, runs: 2, feeders: 1, loadKw: 200, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 1.08, cumVdPct: 2.08, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS OUTPUT PANEL-1A', to: 'PDU-1A', lengthM: 16, runs: 2, feeders: 1, loadKw: 175, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 0.24, cumVdPct: 1.24, phase: 'DAY-1' },
  { train: 'Source A', from: 'IT UPS OUTPUT PANEL-1A', to: 'STS-1 (100A, 3Ph, 415V)', lengthM: 28, runs: 1, feeders: 1, loadKw: 40, sizeSpec: '4C×25 sqmm-Al', deratedA: 75.3, vdPct: 1.10, cumVdPct: 2.10, phase: 'DAY-1' },
  { train: 'Source A', from: 'STS-1 (100A, 3Ph, 415V)', to: 'PDU-3', lengthM: 20, runs: 1, feeders: 1, loadKw: 40, sizeSpec: '4C×25 sqmm-Al', deratedA: 75.3, vdPct: 0.79, cumVdPct: 1.79, phase: 'DAY-1' },
  { train: 'Source A', from: 'PDU-1A', to: '1A–1K Qubit Control RF (6 feeders)', lengthM: 49, runs: 1, feeders: 1, loadKw: 4.8, sizeSpec: '5C×4 sqmm-Cu', deratedA: 41.3, vdPct: 0.59, cumVdPct: 1.59, phase: 'DAY-1' },
  { train: 'Source A', from: 'PDU-1A', to: '6A/07 Utility & 12A–13B Cryostat', lengthM: 49, runs: 1, feeders: 1, loadKw: 2.0, sizeSpec: '3C×4 sqmm-Cu', deratedA: 30.8, vdPct: 0.37, cumVdPct: 1.37, phase: 'DAY-1' },
  { train: 'Source B', from: '250kVA TRANSFORMER-1B', to: 'IT UPS INPUT PANEL-1B', lengthM: 15, runs: 2, feeders: 1, loadKw: 250, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.15, cumVdPct: 1.15, phase: 'DAY-1' },
  { train: 'Source B', from: '320kVA GENERATOR (DG-1B)', to: '320kVA GENERATOR AMF PANEL', lengthM: 19, runs: 2, feeders: 1, loadKw: 304, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.24, cumVdPct: 1.24, phase: 'DAY-1' },
  { train: 'Source B', from: '320kVA GENERATOR AMF PANEL', to: 'IT UPS INPUT PANEL-1B', lengthM: 30, runs: 2, feeders: 1, loadKw: 304, sizeSpec: '4C×300 sqmm-Al', deratedA: 732.2, vdPct: 0.37, cumVdPct: 1.37, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS INPUT PANEL-1B', to: 'IT UPS-1B 200kW ISOLATOR', lengthM: 74, runs: 2, feeders: 1, loadKw: 200, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 1.25, cumVdPct: 2.25, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS-1B 200kW ISOLATOR', to: 'IT UPS-1B 200kW', lengthM: 12, runs: 1, feeders: 4, loadKw: 200, sizeSpec: '1C×240 sqmm-Cu', deratedA: 504.6, vdPct: 0.15, cumVdPct: 1.15, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS-1B 200kW', to: 'IT UPS OUTPUT PANEL-1B', lengthM: 16, runs: 1, feeders: 4, loadKw: 200, sizeSpec: '1C×240 sqmm-Cu', deratedA: 504.6, vdPct: 0.20, cumVdPct: 1.20, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS INPUT PANEL-1B', to: 'IT UPS OUTPUT PANEL-1B (BYPASS)', lengthM: 69, runs: 2, feeders: 1, loadKw: 200, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 1.16, cumVdPct: 2.16, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS OUTPUT PANEL-1B', to: 'PDU-1B', lengthM: 15, runs: 2, feeders: 1, loadKw: 175, sizeSpec: '4C×150 sqmm-Al', deratedA: 460.1, vdPct: 0.22, cumVdPct: 1.22, phase: 'DAY-1' },
  { train: 'Source B', from: 'IT UPS OUTPUT PANEL-1B', to: 'STS-1 (100A, 3Ph, 415V)', lengthM: 18, runs: 1, feeders: 1, loadKw: 40, sizeSpec: '4C×25 sqmm-Al', deratedA: 75.3, vdPct: 0.71, cumVdPct: 1.71, phase: 'DAY-1' },
  { train: 'Source B', from: 'PDU-1B', to: '1B–1L Qubit Control RF (6 feeders)', lengthM: 40, runs: 1, feeders: 1, loadKw: 4.8, sizeSpec: '5C×4 sqmm-Cu', deratedA: 41.3, vdPct: 0.48, cumVdPct: 1.48, phase: 'DAY-1' },
  { train: 'PDU-3 (Shared)', from: 'PDU-3', to: '3A–5B Runtime Racks (6 feeders)', lengthM: 50, runs: 1, feeders: 1, loadKw: 2.0, sizeSpec: '5C×4 sqmm-Cu', deratedA: 41.3, vdPct: 0.25, cumVdPct: 1.62, phase: 'DAY-1' },
  { train: 'PDU-3 (Shared)', from: 'PDU-3', to: '2A–2L Qubit Command & 9A–10C GHS', lengthM: 50, runs: 1, feeders: 1, loadKw: 2.5, sizeSpec: '3C×4 sqmm-Cu', deratedA: 30.8, vdPct: 0.47, cumVdPct: 1.84, phase: 'DAY-1' },
];

export const OFFICIAL_CONTROL_CABLES: ControlCableRow[] = [
  { section: 'Transformer', from: 'CONTROL SUPPLY DB', to: 'TRANSFORMER-1A / 1B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: '230V AC supply for transformer winding temperature indicator (WTI)' },
  { section: 'Transformer', from: 'TRANSFORMER-1A / 1B', to: 'IT UPS INPUT PANEL A / B', runs: 2, blocks: 2, cableSize: '4C×1.5 sqmm Cu.', remarks: 'Transformer WTI trip and alarm (2 separate runs per transformer)' },
  { section: 'Transformer', from: 'IT UPS INPUT PANEL A / B', to: 'ICOG-1A / 1B', runs: 1, blocks: 2, cableSize: '4C×2.5 sqmm Cu.', remarks: 'Intertrip between IT UPS Input Panel and MV ICOG' },
  { section: 'Transformer', from: 'IT UPS INPUT PANEL A / B', to: 'ICOG-1A / 1B', runs: 1, blocks: 2, cableSize: '4C×2.5 sqmm Cu.', remarks: 'CT Reference for Restricted Earth Fault (64R REF)' },
  { section: 'Transformer', from: 'TRANSFORMER-1A / 1B', to: 'ICOG-1A / 1B', runs: 1, blocks: 2, cableSize: '4C×2.5 sqmm Cu.', remarks: 'Transformer neutral CT Reference for 64R REF' },
  { section: 'Generator AMF', from: 'GENERATOR AMF PANEL', to: 'IT UPS INPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '19C×1.5 sqmm Cu.', remarks: 'AMF to LT Panel PLC for EB to DG transfer' },
  { section: 'Generator AMF', from: 'GENERATOR AMF PANEL', to: 'Remote Annunciator Panel', runs: 1, blocks: 4, cableSize: '3C×2.5 sqmm Cu. Belden TP', remarks: 'Twisted pair communication cable' },
  { section: 'Generator AMF', from: 'GENERATOR AMF PANEL', to: 'Remote Annunciator Panel', runs: 1, blocks: 4, cableSize: '2C×2.5 sqmm Cu.', remarks: '24V DC supply for Remote Annunciator' },
  { section: 'LIB Block', from: 'LIB Cabinet', to: '200kVA UPS-1A / 1B', runs: 1, blocks: 2, cableSize: '4C×1.5 sqmm Cu.', remarks: 'Galaxy LIB Rack 1 to UPS shunt trip / aux sensing; Rack 1 to Rack 2 wired in SERIES' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS INPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'Maintenance bypass breaker status' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS OUTPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'UPS Output Panel Load Bank Breaker status' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS OUTPUT PANEL A & B', runs: 4, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'UPS Output Panel Input Breaker status (4 runs per block)' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'GENERATOR AMF PANEL', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'Cut-off signal to Battery when Generator is running' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS INPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'Status & alarm interface to PLC Card' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS OUTPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'Solenoid Logic: UPS on Bypass status' },
  { section: 'UPS Block', from: '200kVA UPS-1A & 1B', to: 'IT UPS OUTPUT PANEL A & B', runs: 1, blocks: 2, cableSize: '3C×2.5 sqmm Cu.', remarks: 'SKRU return signal interface' },
];

export const SLD_GENERAL_NOTES: SLDGeneralNote[] = [
  { number: 1, category: 'Busbar & Wiring', text: 'Control circuit voltage shall be 240V AC unless specified.' },
  { number: 3, category: 'Interlock & Safety', text: 'Earthing shall be carried out as per IS 3043-1987.' },
  { number: 4, category: 'Interlock & Safety', text: 'All equipment and panels are double earthed with adequate size of GI/Cu.' },
  { number: 6, category: 'Protection', text: 'All MCCBs shall have microprocessor-based releases with overload & short-circuit protection (Note 7).' },
  { number: 8, category: 'Metering & EPMS', text: 'All incoming MCCBs of floor panels and MFMs shall have RS-485 communication port.' },
  { number: 11, category: 'Metering & EPMS', text: 'Earth fault (instantaneous & IDMT) release with Modbus TCP/IP communication protocol for EPMS integration.' },
  { number: 13, category: 'Clearance & IP', text: 'Panel erection clearances: (A) Front > 1000mm; (B) Rear > 750mm if rear/side cable entries; (C) Rear < 200mm if no rear/side entries; (D) Wall boards top/bottom only.' },
  { number: 14, category: 'Metering & EPMS', text: 'Level-1 & Level-2 meters communicable over Modbus TCP/IP; Level-3 meters over RS-485 to EPMS.' },
  { number: 16, category: 'Clearance & IP', text: 'Indoor panels shall be IP-42 category; Outdoor panels shall be IP-55 category (Note 17).' },
  { number: 18, category: 'Busbar & Wiring', text: 'Busbar current density: 1.25 A/sqmm for Copper busbars and 0.8 A/sqmm for Aluminium busbars.' },
  { number: 21, category: 'Interlock & Safety', text: 'Door interlock shall prevent panel door from being opened when the breaker is in ON position.' },
  { number: 22, category: 'Interlock & Safety', text: 'Interlocking shall ensure that wherever two or more incomers are available, paralleling of two sources is strictly avoided.' },
  { number: 23, category: 'Metering & EPMS', text: 'MFM installed in PDU shall be capable of Neutral Current measurement.' },
  { number: 24, category: 'Metering & EPMS', text: 'All PDUs shall have Branch Circuit Monitoring (BCM) with display in outgoing feeders, compatible with EPMS.' },
  { number: 27, category: 'Busbar & Wiring', text: 'Auxiliary wiring: PVC FRLS flexible Cu. 1100V grade — Voltage circuit 1.5 sqmm (Grey), CT/LT circuit 2.5 sqmm (Grey), Earthing 2.5 sqmm (Green).' },
  { number: 28, category: 'Busbar & Wiring', text: 'Nameplates shall be 3mm anodised Aluminium with white lettering on blue background.' },
  { number: 29, category: 'Busbar & Wiring', text: 'Busbars sleeved in heat-shrinkable PVC: Red, Yellow, Blue for phases and Black for Neutral.' },
  { number: 30, category: 'Interlock & Safety', text: 'Supply voltage of 33kV, 11kV, 415V to be displayed per IS standard on Danger Notice Plate.' },
];

export const ANSI_RELAY_CODES: AnsiRelayCode[] = [
  { code: '27', name: 'Under Voltage Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '37', name: 'Under Power / Reverse Power Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '40', name: 'Loss of Excitation Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '49', name: 'Thermal Overload Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '50 / 51', name: 'Instantaneous / IDMT Over Current Relay', appliedAt: 'DG AMF & Incomers' },
  { code: '51G', name: 'IDMT Earth Fault Relay (Neutral CT 630/1A CL:PS)', appliedAt: 'Transformer-1A / 1B' },
  { code: '59 / 59G', name: 'Over Voltage / Stator Earth Fault Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '64G / 64R', name: 'Generator / Restricted Earth Fault Relay (REF)', appliedAt: 'Tx-1A/1B, DG-1A/1B, Input Panel' },
  { code: '74 / 80', name: 'Alarm Relay / DC Healthy Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '81', name: 'Frequency Relay (50Hz)', appliedAt: 'DG-1A / 1B AMF Panel' },
  { code: '86', name: 'Master Trip Lockout Relay', appliedAt: 'DG AMF & MV Intertrip' },
  { code: '95', name: 'Trip Circuit Supervision Relay', appliedAt: 'DG-1A / 1B AMF Panel' },
];
