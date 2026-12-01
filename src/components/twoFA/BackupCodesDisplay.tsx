import React, { useState } from 'react';
import { ArrowDownTrayIcon, ClipboardDocumentIcon, CheckIcon } from '@heroicons/react/24/solid';

interface BackupCodesDisplayProps {
  codes: string[];
  onConfirmed: () => void;
}

export default function BackupCodesDisplay({ codes, onConfirmed }: BackupCodesDisplayProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownload = () => {
    const content = [
      'Off-Road Champion — Two-Factor Authentication Backup Codes',
      '============================================================',
      'Each code can only be used once. Store these somewhere safe.',
      '',
      ...codes,
      '',
      `Generated: ${new Date().toUTCString()}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orc-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text — handled by user
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-amber-900/20 border border-amber-500/30 rounded-lg p-4">
        <p className="text-sm text-amber-200 font-medium">Save these backup codes</p>
        <p className="text-xs text-amber-200/70 mt-1">
          Each code can be used once to access your account if you lose your primary 2FA method.
          Store them somewhere secure — they will not be shown again.
        </p>
      </div>

      {/* 2×4 grid */}
      <div className="grid grid-cols-2 gap-2">
        {codes.map((code, i) => (
          <div
            key={i}
            className="font-mono text-sm text-green-400 bg-[#0E0A1B] border border-purple-900/30 rounded-lg px-3 py-2 text-center tracking-widest select-all"
          >
            {code}
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-purple-900/30 border border-purple-700/50 hover:bg-purple-900/50 text-purple-300 rounded-lg transition-colors"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          Download
        </button>
        <button
          type="button"
          onClick={handleCopyAll}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-purple-900/30 border border-purple-700/50 hover:bg-purple-900/50 text-purple-300 rounded-lg transition-colors"
        >
          {copied ? (
            <>
              <CheckIcon className="h-4 w-4 text-green-400" />
              <span className="text-green-400">Copied!</span>
            </>
          ) : (
            <>
              <ClipboardDocumentIcon className="h-4 w-4" />
              Copy All
            </>
          )}
        </button>
      </div>

      {/* Confirmation checkbox */}
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-purple-700 bg-[#0E0A1B] text-purple-600 focus:ring-purple-500"
        />
        <span className="text-sm text-gray-300">
          I have saved these backup codes in a secure location
        </span>
      </label>

      <button
        type="button"
        disabled={!confirmed}
        onClick={onConfirmed}
        className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        Continue
      </button>
    </div>
  );
}
