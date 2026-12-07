import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  Files,
  FolderArchive,
  HardDrive,
  Settings,
  LogOut,
  Building2,
} from 'lucide-react';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'create', label: 'Create Document', icon: FilePlus2 },
  { id: 'templates', label: 'Document Templates', icon: Files },
  { id: 'saved', label: 'Saved Documents', icon: FolderArchive },
  { id: 'drive', label: 'Google Drive', icon: HardDrive },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, onClearWorkspace }) {
  return (
    <aside
      style={{
        width: '15.5vw',
        height: '100vh',
        padding: '1.1vw 0.9vw',
        gap: '1vw',
      }}
      className="bg-slate-900 text-slate-100 flex flex-col justify-between shrink-0 select-none border-r border-slate-800"
    >
      <div style={{ gap: '1.2vw' }} className="flex flex-col">
        {/* Brand */}
        <div
          style={{ padding: '0.5vw 0.6vw', gap: '0.65vw', borderRadius: '0.6vw' }}
          className="flex items-center bg-slate-800/70 border border-slate-700/60"
        >
          <div
            style={{ width: '2.2vw', height: '2.2vw', borderRadius: '0.45vw' }}
            className="bg-blue-600 flex items-center justify-center shrink-0"
          >
            <Building2 style={{ width: '1.2vw', height: '1.2vw' }} className="text-white" />
          </div>
          <div className="min-w-0">
            <div style={{ fontSize: '0.85vw', lineHeight: '1.1vw' }} className="font-bold tracking-tight text-white truncate">
              FIST-O HR STUDIO
            </div>
            <div style={{ fontSize: '0.62vw', lineHeight: '0.9vw' }} className="text-slate-400 truncate">
              FIST-O TECH PVT LTD
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ gap: '0.3vw' }} className="flex flex-col">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                style={{
                  padding: '0.6vw 0.8vw',
                  gap: '0.65vw',
                  borderRadius: '0.5vw',
                  fontSize: '0.82vw',
                }}
                className={`flex items-center w-full text-left font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon style={{ width: '1.05vw', height: '1.05vw' }} className="shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      <div style={{ gap: '0.7vw' }} className="flex flex-col border-t border-slate-800 pt-[0.8vw]">
        <div
          style={{ padding: '0.55vw 0.7vw', borderRadius: '0.5vw', gap: '0.55vw' }}
          className="flex items-center bg-slate-800/50"
        >
          <div
            style={{ width: '1.9vw', height: '1.9vw', fontSize: '0.75vw' }}
            className="rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white shrink-0"
          >
            HR
          </div>
          <div className="min-w-0">
            <div style={{ fontSize: '0.78vw' }} className="font-semibold text-white truncate">
              HR Admin
            </div>
            <div style={{ fontSize: '0.62vw' }} className="text-slate-400 truncate">
              Frontend Studio v1.0
            </div>
          </div>
        </div>

        <button
          onClick={onClearWorkspace}
          style={{
            padding: '0.55vw 0.75vw',
            gap: '0.55vw',
            borderRadius: '0.5vw',
            fontSize: '0.78vw',
          }}
          className="flex items-center w-full text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut style={{ width: '1vw', height: '1vw' }} className="shrink-0" />
          <span>Clear Workspace</span>
        </button>
      </div>
    </aside>
  );
}

