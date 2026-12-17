import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive } from 'lucide-react';
import { PHP_SOURCE_FILES } from '../data/phpSourceFiles';
import { buildZipBlob, triggerDownload } from '../utils/zipExport';

export const PhpSourceView: React.FC = () => {
  const [selectedFilename, setSelectedFilename] = useState<string>(
    PHP_SOURCE_FILES[0].filename
  );
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const activeFile = useMemo(
    () =>
      PHP_SOURCE_FILES.find((f) => f.filename === selectedFilename) ??
      PHP_SOURCE_FILES[0],
    [selectedFilename]
  );

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(activeFile.filename);
      window.setTimeout(() => setCopiedFile(null), 1800);
    } catch {
      // Clipboard blocked in restricted frames; fallback via textarea selection
      const textarea = document.createElement('textarea');
      textarea.value = activeFile.content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedFile(activeFile.filename);
      window.setTimeout(() => setCopiedFile(null), 1800);
    }
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, activeFile.filename);
  };

  const handleDownloadZip = () => {
    const blob = buildZipBlob(
      PHP_SOURCE_FILES.map((file) => ({
        filename: `capitaledger-php/${file.filename}`,
        content: file.content,
      }))
    );
    triggerDownload(blob, 'capitaledger-php-source.zip');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            PHP 8 + MySQL Source Code Bundle
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Includes PDO prepared statements, CSRF protection, row-locked wallet transactions, User Panel, and Admin Panel.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderArchive className="w-4 h-4" />
          Download Full Project (.zip)
        </button>
      </div>

      {/* Split IDE Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* File Navigator */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold text-slate-600">
            Project Files ({PHP_SOURCE_FILES.length})
          </div>
          <nav className="divide-y divide-slate-200/70">
            {PHP_SOURCE_FILES.map((file) => {
              const isSelected = file.filename === activeFile.filename;
              return (
                <button
                  key={file.filename}
                  type="button"
                  onClick={() => setSelectedFilename(file.filename)}
                  className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-mono truncate">{file.filename}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {file.category}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
            <div className="min-w-0">
              <div className="text-sm font-mono font-semibold text-slate-900">
                {activeFile.filename}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{activeFile.summary}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedFile === activeFile.filename ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>

          <div className="bg-slate-950 text-slate-100 overflow-x-auto max-h-[620px] overflow-y-auto">
            <table className="w-full border-collapse font-mono text-xs leading-6">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-slate-900/70">
                    <td className="select-none text-right pr-4 pl-4 text-slate-500 w-12 align-top tabular-nums border-r border-slate-800/80">
                      {index + 1}
                    </td>
                    <td className="pl-4 pr-6 whitespace-pre text-slate-100">
                      {line.length > 0 ? line : ' '}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
