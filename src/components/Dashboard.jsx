import React from 'react';
import {
  FileText,
  Award,
  Briefcase,
  UserCheck,
  History,
  Receipt,
  TrendingUp,
  Plus,
  HardDrive,
  FolderOpen,
  ArrowRight,
} from 'lucide-react';
import { TEMPLATES } from '../data/templates';

const ICON_MAP = {
  'internship-offer': FileText,
  'internship-certificate': Award,
  'on-role-offer': Briefcase,
  'relieving-letter': UserCheck,
  'experience-letter': History,
  payslip: Receipt,
  'appraisal-letter': TrendingUp,
};

export default function Dashboard({
  drafts,
  driveAuth,
  onSelectTemplate,
  onOpenDraft,
  onNavigate,
}) {
  const isDriveConnected = Boolean(driveAuth && driveAuth.accessToken && !driveAuth.expired);

  return (
    <div style={{ padding: '1.4vw', gap: '1.3vw' }} className="flex flex-col h-full overflow-y-auto">
      {/* Hero Banner */}
      <div
        style={{ padding: '1.5vw 1.8vw', borderRadius: '0.8vw' }}
        className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white flex items-center justify-between shadow-sm"
      >
        <div style={{ gap: '0.4vw' }} className="flex flex-col">
          <span style={{ fontSize: '0.72vw' }} className="uppercase tracking-wider text-blue-300 font-semibold">
            FIST-O TECH PRIVATE LIMITED • HR WORKSPACE
          </span>
          <h2 style={{ fontSize: '1.45vw' }} className="font-bold tracking-tight">
            HR Document Generator &amp; Live A4 Studio
          </h2>
          <p style={{ fontSize: '0.82vw', maxWidth: '42vw' }} className="text-slate-300">
            Create, customize, export (PDF, DOCX, PNG, JPG), and upload official HR documents directly to Google Drive — 100% client-side.
          </p>
        </div>
        <button
          onClick={() => onNavigate('create')}
          style={{ padding: '0.7vw 1.2vw', gap: '0.5vw', borderRadius: '0.5vw', fontSize: '0.85vw' }}
          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center transition-colors cursor-pointer shrink-0"
        >
          <Plus style={{ width: '1.05vw', height: '1.05vw' }} />
          <span>Create New Document</span>
        </button>
      </div>

      {/* Stats Row */}
      <div style={{ gap: '1vw' }} className="grid grid-cols-3">
        <div
          style={{ padding: '1.1vw 1.3vw', borderRadius: '0.7vw', gap: '0.4vw' }}
          className="bg-white border border-slate-200 flex flex-col"
        >
          <span style={{ fontSize: '0.75vw' }} className="text-slate-500 font-medium">
            Official HR Templates
          </span>
          <span style={{ fontSize: '1.6vw' }} className="font-bold text-slate-900">
            {TEMPLATES.length}
          </span>
          <span style={{ fontSize: '0.72vw' }} className="text-blue-600 font-medium">
            Ready-to-use A4 layouts
          </span>
        </div>

        <div
          style={{ padding: '1.1vw 1.3vw', borderRadius: '0.7vw', gap: '0.4vw' }}
          className="bg-white border border-slate-200 flex flex-col"
        >
          <span style={{ fontSize: '0.75vw' }} className="text-slate-500 font-medium">
            Saved Local Drafts (IndexedDB)
          </span>
          <span style={{ fontSize: '1.6vw' }} className="font-bold text-slate-900">
            {drafts.length}
          </span>
          <button
            onClick={() => onNavigate('saved')}
            style={{ fontSize: '0.72vw', gap: '0.25vw' }}
            className="text-blue-600 hover:underline font-medium flex items-center w-fit cursor-pointer"
          >
            <span>Manage drafts</span>
            <ArrowRight style={{ width: '0.75vw', height: '0.75vw' }} />
          </button>
        </div>

        <div
          style={{ padding: '1.1vw 1.3vw', borderRadius: '0.7vw', gap: '0.4vw' }}
          className="bg-white border border-slate-200 flex flex-col"
        >
          <span style={{ fontSize: '0.75vw' }} className="text-slate-500 font-medium">
            Google Drive Integration
          </span>
          <div className="flex items-center" style={{ gap: '0.5vw' }}>
            <HardDrive
              style={{ width: '1.3vw', height: '1.3vw' }}
              className={isDriveConnected ? 'text-emerald-600' : 'text-amber-500'}
            />
            <span style={{ fontSize: '1.1vw' }} className="font-bold text-slate-900 truncate">
              {isDriveConnected ? 'Connected' : 'Not Connected'}
            </span>
          </div>
          <button
            onClick={() => onNavigate('drive')}
            style={{ fontSize: '0.72vw', gap: '0.25vw' }}
            className="text-blue-600 hover:underline font-medium flex items-center w-fit cursor-pointer"
          >
            <span>{isDriveConnected ? driveAuth.email : 'Connect Google Drive'}</span>
            <ArrowRight style={{ width: '0.75vw', height: '0.75vw' }} />
          </button>
        </div>
      </div>

      {/* Quick Create Templates */}
      <div style={{ gap: '0.8vw' }} className="flex flex-col">
        <div className="flex items-center justify-between">
          <h3 style={{ fontSize: '0.98vw' }} className="font-bold text-slate-900">
            Quick Create from Template
          </h3>
          <button
            onClick={() => onNavigate('templates')}
            style={{ fontSize: '0.75vw' }}
            className="text-blue-600 hover:underline font-medium cursor-pointer"
          >
            View all 7 templates
          </button>
        </div>

        <div style={{ gap: '0.9vw' }} className="grid grid-cols-4">
          {TEMPLATES.map((tpl) => {
            const Icon = ICON_MAP[tpl.id] || FileText;
            return (
              <button
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl.id)}
                style={{ padding: '1vw', borderRadius: '0.65vw', gap: '0.6vw' }}
                className="bg-white border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    style={{
                      width: '2.2vw',
                      height: '2.2vw',
                      borderRadius: '0.5vw',
                      backgroundColor: `${tpl.accentColor}15`,
                      color: tpl.accentColor,
                    }}
                    className="flex items-center justify-center"
                  >
                    <Icon style={{ width: '1.15vw', height: '1.15vw' }} />
                  </div>
                  <span
                    style={{ fontSize: '0.65vw', padding: '0.15vw 0.45vw', borderRadius: '0.3vw' }}
                    className="bg-slate-100 text-slate-600 font-medium"
                  >
                    {tpl.category}
                  </span>
                </div>
                <div>
                  <div
                    style={{ fontSize: '0.85vw' }}
                    className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors"
                  >
                    {tpl.name}
                  </div>
                  <div style={{ fontSize: '0.72vw', marginTop: '0.2vw' }} className="text-slate-500 line-clamp-2">
                    {tpl.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Drafts */}
      {drafts.length > 0 && (
        <div style={{ gap: '0.7vw' }} className="flex flex-col">
          <h3 style={{ fontSize: '0.98vw' }} className="font-bold text-slate-900">
            Recently Edited Documents
          </h3>
          <div style={{ borderRadius: '0.65vw' }} className="bg-white border border-slate-200 divide-y divide-slate-100">
            {drafts.slice(0, 5).map((d) => (
              <div
                key={d.id}
                style={{ padding: '0.75vw 1.1vw' }}
                className="flex items-center justify-between hover:bg-slate-50"
              >
                <div className="flex items-center" style={{ gap: '0.7vw' }}>
                  <FolderOpen style={{ width: '1.05vw', height: '1.05vw' }} className="text-blue-600" />
                  <div>
                    <div style={{ fontSize: '0.82vw' }} className="font-semibold text-slate-800">
                      {d.title}
                    </div>
                    <div style={{ fontSize: '0.7vw' }} className="text-slate-400">
                      Updated {new Date(d.updatedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onOpenDraft(d)}
                  style={{ padding: '0.35vw 0.8vw', borderRadius: '0.4vw', fontSize: '0.75vw' }}
                  className="bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  Open in Editor
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

