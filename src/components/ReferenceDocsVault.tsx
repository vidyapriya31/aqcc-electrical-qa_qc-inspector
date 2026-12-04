import React, { useState } from 'react';
import { FileText, Search, ExternalLink } from 'lucide-react';
import {
  DOCUMENT_ASSETS,
  OFFICIAL_POWER_CABLES,
  OFFICIAL_CONTROL_CABLES,
  SLD_GENERAL_NOTES,
  ANSI_RELAY_CODES,
} from '../data/aqccEngineeringData';
import { soundFX } from '../utils/sound';

type DocTab = 'PDF_VIEWER' | 'SLD_NOTES' | 'POWER_TABLE' | 'CONTROL_TABLE' | 'ANSI_RELAYS';

export const ReferenceDocsVault: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DocTab>('PDF_VIEWER');
  const [selectedPdfId, setSelectedPdfId] = useState<string>(DOCUMENT_ASSETS[0].id);
  const [search, setSearch] = useState<string>('');

  const selectedPdf =
    DOCUMENT_ASSETS.find((d) => d.id === selectedPdfId) || DOCUMENT_ASSETS[0];

  const q = search.trim().toLowerCase();

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              ['PDF_VIEWER', 'Original Project PDFs (3)'],
              ['SLD_NOTES', 'SLD General Notes'],
              ['POWER_TABLE', 'IT Power Schedule'],
              ['CONTROL_TABLE', 'Control Cable Schedule'],
              ['ANSI_RELAYS', 'ANSI Relay Legend'],
            ] as [DocTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundFX.playClick();
                setActiveTab(id);
                setSearch('');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab !== 'PDF_VIEWER' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference data..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div className="p-5">
        {activeTab === 'PDF_VIEWER' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900">
                AQCC Controlled Engineering Documents
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Inspect the official Rev A drawings issued for Amaravati Quantum Computing Centre (Job No. O25163).
              </p>

              <div className="space-y-2 pt-1">
                {DOCUMENT_ASSETS.map((doc) => {
                  const active = doc.id === selectedPdfId;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        soundFX.playClick();
                        setSelectedPdfId(doc.id);
                      }}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>{doc.docNo}</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold">{doc.title}</div>
                      <div className={`mt-1 text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {doc.rev}
                      </div>
                      <p className={`mt-1.5 text-xs leading-relaxed ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                        {doc.scope}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-slate-100 min-h-[620px]">
              <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 text-xs">
                <span className="font-mono font-semibold text-slate-900">
                  {selectedPdf.docNo} — {selectedPdf.title}
                </span>
                <a
                  href={selectedPdf.pdfPath}
                  download
                  className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 font-medium whitespace-nowrap"
                >
                  Download PDF
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={selectedPdf.pdfPath}
                title={selectedPdf.title}
                className="w-full flex-1 min-h-[580px] bg-white"
              />
            </div>
          </div>
        )}

        {activeTab === 'SLD_NOTES' && (
          <div className="space-y-3">
            <div className="text-xs text-slate-600">
              Extracted from Drawing <strong className="font-mono text-slate-900">O25163-E-SP-00-1L-0006</strong> — General Notes 1–30
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SLD_GENERAL_NOTES.filter(
                (n) =>
                  !q ||
                  n.text.toLowerCase().includes(q) ||
                  n.category.toLowerCase().includes(q) ||
                  `${n.number}`.includes(q)
              ).map((note) => (
                <div key={note.number} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">Note {note.number}</span>
                    <span>{note.category}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{note.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'POWER_TABLE' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2.5 pr-3 font-medium">Train</th>
                  <th className="py-2.5 px-3 font-medium">From</th>
                  <th className="py-2.5 px-3 font-medium">To</th>
                  <th className="py-2.5 px-3 font-medium">Runs × Feeders</th>
                  <th className="py-2.5 px-3 font-medium">Cable Size</th>
                  <th className="py-2.5 px-3 font-medium text-right">Length (m)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Derated (A)</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Vd (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {OFFICIAL_POWER_CABLES.filter(
                  (r) =>
                    !q ||
                    r.from.toLowerCase().includes(q) ||
                    r.to.toLowerCase().includes(q) ||
                    r.sizeSpec.toLowerCase().includes(q)
                ).map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{row.train}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{row.from}</td>
                    <td className="py-2.5 px-3 text-slate-800">{row.to}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">
                      {row.runs}R × {row.feeders}F
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-blue-800 whitespace-nowrap">
                      {row.sizeSpec}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right text-slate-700">{row.lengthM}</td>
                    <td className="py-2.5 px-3 font-mono text-right text-slate-700">{row.deratedA}</td>
                    <td className="py-2.5 pl-3 font-mono text-right text-slate-700">{row.vdPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'CONTROL_TABLE' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2.5 pr-3 font-medium">Block</th>
                  <th className="py-2.5 px-3 font-medium">From</th>
                  <th className="py-2.5 px-3 font-medium">To</th>
                  <th className="py-2.5 px-3 font-medium text-center">Runs</th>
                  <th className="py-2.5 px-3 font-medium">Cable Size</th>
                  <th className="py-2.5 pl-3 font-medium">Control Signal / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {OFFICIAL_CONTROL_CABLES.filter(
                  (r) =>
                    !q ||
                    r.from.toLowerCase().includes(q) ||
                    r.to.toLowerCase().includes(q) ||
                    r.cableSize.toLowerCase().includes(q) ||
                    r.remarks.toLowerCase().includes(q)
                ).map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{row.section}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{row.from}</td>
                    <td className="py-2.5 px-3 text-slate-800">{row.to}</td>
                    <td className="py-2.5 px-3 font-mono text-center text-slate-900">{row.runs}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-blue-800 whitespace-nowrap">
                      {row.cableSize}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-700">{row.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'ANSI_RELAYS' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ANSI_RELAY_CODES.filter(
              (r) =>
                !q ||
                r.code.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.appliedAt.toLowerCase().includes(q)
            ).map((relay) => (
              <div key={relay.code} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                <div className="font-mono text-sm font-bold text-blue-800">ANSI {relay.code}</div>
                <div className="mt-1 text-xs font-semibold text-slate-900">{relay.name}</div>
                <div className="mt-1 text-xs text-slate-500">Applied at: {relay.appliedAt}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
