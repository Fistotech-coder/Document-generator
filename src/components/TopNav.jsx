import React from 'react';
import { Search, Cloud, CloudOff, Clock, User } from 'lucide-react';

export default function TopNav({
  title,
  searchQuery,
  onSearchChange,
  driveAuth,
  recentDoc,
  onOpenRecent,
  onNavigateDrive,
}) {
  const isDriveConnected = Boolean(driveAuth && driveAuth.accessToken && !driveAuth.expired);

  return (
    <header
      style={{
        height: '3.6vw',
        padding: '0 1.4vw',
        gap: '1vw',
      }}
      className="bg-white border-b border-slate-200 flex items-center justify-between shrink-0"
    >
      {/* Left: Page Title */}
      <div className="flex items-center" style={{ gap: '0.8vw' }}>
        <h1 style={{ fontSize: '1.05vw' }} className="font-bold text-slate-900 tracking-tight">
          {title}
        </h1>
      </div>

      {/* Center: Search */}
      <div
        style={{ width: '22vw', padding: '0.38vw 0.75vw', gap: '0.5vw', borderRadius: '0.5vw' }}
        className="flex items-center bg-slate-100 border border-slate-200 focus-within:border-blue-500 focus-within:bg-white transition-colors"
      >
        <Search style={{ width: '0.95vw', height: '0.95vw' }} className="text-slate-400 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search templates, employees, drafts..."
          style={{ fontSize: '0.78vw' }}
          className="bg-transparent outline-none w-full text-slate-800 placeholder:text-slate-400"
        />
      </div>

      {/* Right: Recent, Drive Status, Profile */}
      <div className="flex items-center" style={{ gap: '0.8vw' }}>
        {recentDoc && (
          <button
            onClick={() => onOpenRecent(recentDoc)}
            style={{
              padding: '0.35vw 0.7vw',
              gap: '0.4vw',
              borderRadius: '0.45vw',
              fontSize: '0.72vw',
            }}
            className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer max-w-[14vw]"
            title={`Open recent: ${recentDoc.title}`}
          >
            <Clock style={{ width: '0.85vw', height: '0.85vw' }} className="text-blue-600 shrink-0" />
            <span className="truncate">{recentDoc.title}</span>
          </button>
        )}

        <button
          onClick={onNavigateDrive}
          style={{
            padding: '0.35vw 0.75vw',
            gap: '0.4vw',
            borderRadius: '0.45vw',
            fontSize: '0.72vw',
          }}
          className={`flex items-center font-medium border transition-colors cursor-pointer ${
            isDriveConnected
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
          }`}
        >
          {isDriveConnected ? (
            <>
              <Cloud style={{ width: '0.88vw', height: '0.88vw' }} className="shrink-0" />
              <span className="truncate max-w-[10vw]">{driveAuth.email}</span>
            </>
          ) : (
            <>
              <CloudOff style={{ width: '0.88vw', height: '0.88vw' }} className="shrink-0" />
              <span>Drive Disconnected</span>
            </>
          )}
        </button>

        <div
          style={{
            width: '2vw',
            height: '2vw',
            borderRadius: '9999px',
          }}
          className="bg-slate-900 text-white flex items-center justify-center shrink-0"
          title="HR Admin"
        >
          <User style={{ width: '1vw', height: '1vw' }} />
        </div>
      </div>
    </header>
  );
}

