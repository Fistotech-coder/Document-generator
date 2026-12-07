import React, { useState } from 'react';
import { Save, Trash2 } from 'lucide-react';

export default function SettingsPage({ clientId, onSaveClientId, onClearWorkspace }) {
  const [localClientId, setLocalClientId] = useState(clientId || '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onSaveClientId(localClientId.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div style={{ padding: '1.5vw', gap: '1.3vw' }} className="flex flex-col h-full overflow-y-auto">
      <div>
        <h2 style={{ fontSize: '1.2vw' }} className="font-bold text-slate-900">
          Workspace Settings
        </h2>
        <p style={{ fontSize: '0.8vw', marginTop: '0.2vw' }} className="text-slate-500">
          Configure Google OAuth Client ID and manage local IndexedDB storage.
        </p>
      </div>

      <div
        style={{ padding: '1.4vw', borderRadius: '0.75vw', gap: '1vw', maxWidth: '46vw' }}
        className="bg-white border border-slate-200 flex flex-col"
      >
        <div style={{ gap: '0.35vw' }} className="flex flex-col">
          <label style={{ fontSize: '0.8vw' }} className="font-semibold text-slate-800">
            Google OAuth 2.0 Client ID
          </label>
          <input
            type="text"
            value={localClientId}
            onChange={(e) => setLocalClientId(e.target.value)}
            placeholder="1234567890-abcdef.apps.googleusercontent.com"
            style={{ fontSize: '0.8vw', padding: '0.5vw 0.7vw', borderRadius: '0.4vw' }}
            className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
          />
        </div>

        <div className="flex items-center" style={{ gap: '0.8vw' }}>
          <button
            onClick={handleSave}
            style={{ padding: '0.5vw 1vw', gap: '0.4vw', borderRadius: '0.45vw', fontSize: '0.8vw' }}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center cursor-pointer"
          >
            <Save style={{ width: '0.9vw', height: '0.9vw' }} />
            <span>Save Settings</span>
          </button>
          {saved && (
            <span style={{ fontSize: '0.78vw' }} className="text-emerald-600 font-medium">
              Settings saved!
            </span>
          )}
        </div>
      </div>

      <div
        style={{ padding: '1.4vw', borderRadius: '0.75vw', gap: '0.8vw', maxWidth: '46vw' }}
        className="bg-white border border-rose-200 flex flex-col"
      >
        <h3 style={{ fontSize: '0.95vw' }} className="font-bold text-rose-700">
          Danger Zone
        </h3>
        <p style={{ fontSize: '0.78vw' }} className="text-slate-600">
          Clear all saved drafts from IndexedDB and disconnect Google Drive from this browser.
        </p>
        <button
          onClick={onClearWorkspace}
          style={{ padding: '0.5vw 1vw', gap: '0.4vw', borderRadius: '0.45vw', fontSize: '0.8vw' }}
          className="bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center w-fit cursor-pointer"
        >
          <Trash2 style={{ width: '0.9vw', height: '0.9vw' }} />
          <span>Clear Entire Workspace</span>
        </button>
      </div>
    </div>
  );
}

