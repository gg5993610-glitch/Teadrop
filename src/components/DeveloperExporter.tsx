/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FLUTTER_PROJECT_CODE, FlutterFile } from '../flutterCode';
import { Customer, Transaction } from '../types';
import { Folder, File, Code, Copy, Check, Download, Upload, Info } from 'lucide-react';

interface DeveloperExporterProps {
  customers: Customer[];
  transactions: Transaction[];
  onImportCustomers: (imported: Customer[]) => void;
}

export default function DeveloperExporter({
  customers,
  transactions,
  onImportCustomers
}: DeveloperExporterProps) {
  const [activeFile, setActiveFile] = useState<FlutterFile>(FLUTTER_PROJECT_CODE[1]); // Default to main.dart
  const [copied, setCopied] = useState<boolean>(false);
  const [showImportToast, setShowImportToast] = useState<string | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (file: FlutterFile) => {
    const element = document.createElement("a");
    const fileBlob = new Blob([file.content], { type: 'text/plain' });
    element.href = URL.createObjectURL(fileBlob);
    element.download = file.path.split('/').pop() || 'file.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ customers, transactions }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `teadrop_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && Array.isArray(parsed.customers)) {
            onImportCustomers(parsed.customers);
            setShowImportToast("Successfully imported tea shop databases!");
            setTimeout(() => setShowImportToast(null), 3000);
          } else {
            alert("Invalid database file format. Ensure it contains a customer array.");
          }
        } catch (err) {
          alert("Failed to parse JSON file.");
        }
      };
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden font-sans" id="developer_exporter_root">
      {/* Exporter Header */}
      <div className="p-5 border-b border-slate-800 bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-amber-400 flex items-center gap-2">
            <Code className="h-5 w-5" />
            Flutter / Dart Source Code Exporter
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Browse and copy the Clean Architecture code utilizing <span className="text-amber-500 font-semibold">Bloc</span> and <span className="text-emerald-400 font-semibold">Hive</span> database.
          </p>
        </div>

        {/* Database backup buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportData}
            title="Download Customer Database Backup"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-medium transition"
            id="export_db_btn"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            Export DB
          </button>
          
          <label
            title="Upload Customer Database Backup"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-medium cursor-pointer transition"
            id="import_db_label"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-400" />
            Import DB
            <input
              type="file"
              accept=".json"
              onChange={handleImportData}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Show import toast */}
      {showImportToast && (
        <div className="bg-emerald-900/90 text-emerald-100 px-4 py-2 text-xs font-medium flex items-center justify-between border-b border-emerald-800/50">
          <span className="flex items-center gap-1.5">
            <Check className="h-4 w-4" />
            {showImportToast}
          </span>
        </div>
      )}

      {/* Side-by-side Explorer */}
      <div className="flex flex-1 flex-col lg:flex-row min-h-0">
        {/* Left Tree Explorer */}
        <div className="w-full lg:w-64 border-r border-slate-800 bg-slate-950/20 p-4 overflow-y-auto shrink-0">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-3">
            Flutter Project Tree
          </span>
          
          <div className="space-y-1">
            {/* Root Folder item */}
            <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-xs font-semibold">
              <Folder className="h-4 w-4 text-amber-500 shrink-0" />
              <span>teadrop_wallet</span>
            </div>

            <div className="pl-4 space-y-1">
              {/* pubspec.yaml */}
              {FLUTTER_PROJECT_CODE.some(f => f.path === 'pubspec.yaml') && (
                <button
                  onClick={() => setActiveFile(FLUTTER_PROJECT_CODE.find(f => f.path === 'pubspec.yaml')!)}
                  className={`w-full text-left flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-xs transition ${
                    activeFile.path === 'pubspec.yaml'
                      ? 'bg-amber-500/15 text-amber-300 font-medium'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <File className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>pubspec.yaml</span>
                </button>
              )}

              {/* lib folder */}
              <div className="flex items-center gap-2 py-1.5 px-2 text-slate-300 text-xs font-semibold mt-2">
                <Folder className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>lib</span>
              </div>

              <div className="pl-3 space-y-1">
                {/* main.dart */}
                {FLUTTER_PROJECT_CODE.some(f => f.path === 'lib/main.dart') && (
                  <button
                    onClick={() => setActiveFile(FLUTTER_PROJECT_CODE.find(f => f.path === 'lib/main.dart')!)}
                    className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                      activeFile.path === 'lib/main.dart'
                        ? 'bg-amber-500/15 text-amber-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`}
                  >
                    <File className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span>main.dart</span>
                  </button>
                )}

                {/* models folder */}
                <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-[11px] font-semibold opacity-70">
                  <Folder className="h-3 w-3 text-amber-500 shrink-0" />
                  <span>data / models</span>
                </div>
                <div className="pl-3 space-y-1">
                  {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('lib/data/models/')).map(f => (
                    <button
                      key={f.path}
                      onClick={() => setActiveFile(f)}
                      className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                        activeFile.path === f.path
                          ? 'bg-amber-500/15 text-amber-300 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <File className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                      <span>{f.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>

                {/* repositories */}
                <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-[11px] font-semibold opacity-70">
                  <Folder className="h-3 w-3 text-amber-500 shrink-0" />
                  <span>data / repos</span>
                </div>
                <div className="pl-3 space-y-1">
                  {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('lib/data/repositories/')).map(f => (
                    <button
                      key={f.path}
                      onClick={() => setActiveFile(f)}
                      className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                        activeFile.path === f.path
                          ? 'bg-amber-500/15 text-amber-300 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <File className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                      <span>{f.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>

                {/* bloc */}
                <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-[11px] font-semibold opacity-70">
                  <Folder className="h-3 w-3 text-amber-500 shrink-0" />
                  <span>bloc</span>
                </div>
                <div className="pl-3 space-y-1">
                  {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('lib/bloc/')).map(f => (
                    <button
                      key={f.path}
                      onClick={() => setActiveFile(f)}
                      className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                        activeFile.path === f.path
                          ? 'bg-amber-500/15 text-amber-300 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <File className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                      <span>{f.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>

                {/* services */}
                <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-[11px] font-semibold opacity-70">
                  <Folder className="h-3 w-3 text-amber-500 shrink-0" />
                  <span>services</span>
                </div>
                <div className="pl-3 space-y-1">
                  {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('lib/services/')).map(f => (
                    <button
                      key={f.path}
                      onClick={() => setActiveFile(f)}
                      className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                        activeFile.path === f.path
                          ? 'bg-amber-500/15 text-amber-300 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <File className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <span>{f.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>

                {/* views */}
                <div className="flex items-center gap-2 py-1 px-2 text-slate-400 text-[11px] font-semibold opacity-70">
                  <Folder className="h-3 w-3 text-amber-500 shrink-0" />
                  <span>views</span>
                </div>
                <div className="pl-3 space-y-1">
                  {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('lib/views/')).map(f => (
                    <button
                      key={f.path}
                      onClick={() => setActiveFile(f)}
                      className={`w-full text-left flex items-center gap-2 py-1 px-2.5 rounded-lg text-xs transition ${
                        activeFile.path === f.path
                          ? 'bg-amber-500/15 text-amber-300 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <File className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      <span>{f.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* android configurations */}
              <div className="flex items-center gap-2 py-1.5 px-2 text-slate-300 text-xs font-semibold mt-3">
                <Folder className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>android</span>
              </div>
              <div className="pl-3 space-y-1">
                {FLUTTER_PROJECT_CODE.filter(f => f.path.startsWith('android/')).map(f => (
                  <button
                    key={f.path}
                    onClick={() => setActiveFile(f)}
                    className={`w-full text-left flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-xs transition ${
                      activeFile.path === f.path
                        ? 'bg-amber-500/15 text-amber-300 font-medium'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`}
                  >
                    <File className="h-3.5 w-3.5 text-orange-400 shrink-0" />
                    <span className="truncate" title={f.path}>{f.path.split('/').slice(-2).join('/')}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-5 border-t border-slate-800 text-slate-500 text-[10px] leading-relaxed flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 text-amber-500/70 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-400 block">Offline Hive DB Box</span>
              This structure maps directly to the active live storage shown in the mobile preview. Modifying shops, placing tea orders, or performing recharges in the mock phone will sync to the state.
            </div>
          </div>
        </div>

        {/* Right Code Viewer */}
        <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
          {/* Code Viewer Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-900 bg-slate-950">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-amber-400 font-semibold">{activeFile.path}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                {activeFile.language}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadFile(activeFile)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white transition"
                title="Download this file"
              >
                <Download className="h-4 w-4" />
              </button>
              
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition text-xs font-medium"
                id="copy_code_btn"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Actual Code View */}
          <div className="flex-1 p-5 overflow-auto font-mono text-[11px] leading-relaxed text-slate-300 select-text select-all">
            <pre className="whitespace-pre">{activeFile.content}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
