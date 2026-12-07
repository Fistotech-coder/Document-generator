import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  Cloud,
  CloudOff,
  RefreshCw,
  FolderPlus,
  Folder,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  connectGoogleDrive,
  disconnectGoogleDrive,
  listDriveFolders,
  ensureFistoFolderStructure,
} from '../utils/googleDrive';

export default function GoogleDrivePage({ driveAuth, setDriveAuth, clientId, onSaveClientId }) {
  const [localClientId, setLocalClientId] = useState(clientId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [folders, setFolders] = useState([]);
  const [folderStatus, setFolderStatus] = useState('');

  const isConnected = Boolean(driveAuth && driveAuth.accessToken && !driveAuth.expired);

  useEffect(() => {
    setLocalClientId(clientId || '');
  }, [clientId]);

  useEffect(() => {
    if (isConnected) {
      listDriveFolders(driveAuth.accessToken, 'root')
        .then(setFolders)
        .catch(() => {});
    } else {
      setFolders([]);
    }
  }, [isConnected, driveAuth]);

  const handleConnect = async () => {
    setError('');
    setLoading(true);
    try {
      if (localClientId.trim() !== clientId) {
        onSaveClientId(localClientId.trim());
      }
      const auth = await connectGoogleDrive(localClientId.trim());
      setDriveAuth(auth);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    disconnectGoogleDrive(driveAuth?.accessToken);
    setDriveAuth(null);
    setFolders([]);
  };

  const handleSetupFistoFolders = async () => {
    if (!isConnected) return;
    setLoading(true);
    setError('');
    setFolderStatus('');
    try {
      await ensureFistoFolderStructure(driveAuth.accessToken);
      const updated = await listDriveFolders(driveAuth.accessToken, 'root');
      setFolders(updated);
      setFolderStatus('Created FIST-O HR Documents/ with all 7 document type subfolders!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '1.5vw', gap: '1.3vw' }} className="flex flex-col h-full overflow-y-auto">
      <div>
        <h2 style={{ fontSize: '1.2vw' }} className="font-bold text-slate-900">
          Google Drive Integration
        </h2>
        <p style={{ fontSize: '0.8vw', marginTop: '0.2vw' }} className="text-slate-500">
          Connect your Google account via OAuth 2.0 (Google Identity Services) to upload HR documents directly to Drive.
        </p>
      </div>

      {/* Connection Card */}
      <div
        style={{ padding: '1.4vw', borderRadius: '0.75vw', gap: '1vw' }}
        className="bg-white border border-slate-200 flex flex-col"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center" style={{ gap: '0.8vw' }}>
            <div
              style={{ width: '2.6vw', height: '2.6vw', borderRadius: '0.6vw' }}
              className={`flex items-center justify-center ${
                isConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {isConnected ? (
                <Cloud style={{ width: '1.3vw', height: '1.3vw' }} />
              ) : (
                <CloudOff style={{ width: '1.3vw', height: '1.3vw' }} />
              )}
            </div>
            <div>
              <div style={{ fontSize: '0.95vw' }} className="font-bold text-slate-900">
                {isConnected ? 'Connected to Google Drive' : 'Not Connected'}
              </div>
              <div style={{ fontSize: '0.78vw' }} className="text-slate-500">
                {isConnected ? `Signed in as ${driveAuth.email}` : 'Authorize access to upload generated HR documents'}
              </div>
            </div>
          </div>

          <div className="flex items-center" style={{ gap: '0.6vw' }}>
            {isConnected ? (
              <>
                <button
                  onClick={handleConnect}
                  disabled={loading}
                  style={{ padding: '0.45vw 0.85vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.78vw' }}
                  className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  <RefreshCw style={{ width: '0.85vw', height: '0.85vw' }} />
                  <span>Reconnect</span>
                </button>
                <button
                  onClick={handleDisconnect}
                  style={{ padding: '0.45vw 0.85vw', borderRadius: '0.4vw', fontSize: '0.78vw' }}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                onClick={handleConnect}
                disabled={loading}
                style={{ padding: '0.5vw 1.1vw', gap: '0.45vw', borderRadius: '0.45vw', fontSize: '0.82vw' }}
                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <HardDrive style={{ width: '0.95vw', height: '0.95vw' }} />
                <span>{loading ? 'Connecting...' : 'Connect Google Drive'}</span>
              </button>
            )}
          </div>
        </div>

        {/* OAuth Client ID */}
        <div style={{ gap: '0.35vw' }} className="flex flex-col pt-[0.8vw] border-t border-slate-100">
          <label style={{ fontSize: '0.76vw' }} className="font-semibold text-slate-700">
            Google OAuth 2.0 Client ID (Web Application)
          </label>
          <input
            type="text"
            value={localClientId}
            onChange={(e) => setLocalClientId(e.target.value)}
            placeholder="e.g. 1234567890-abcdef.apps.googleusercontent.com"
            style={{ fontSize: '0.78vw', padding: '0.45vw 0.65vw', borderRadius: '0.4vw' }}
            className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
          />
          <span style={{ fontSize: '0.7vw' }} className="text-slate-400">
            Never uses passwords or client secrets. Only requests <code>drive.file</code> scope.
          </span>
        </div>

        {error && (
          <div style={{ fontSize: '0.78vw', padding: '0.6vw' }} className="bg-rose-50 text-rose-700 rounded">
            {error}
          </div>
        )}
      </div>

      {/* Folder Management */}
      {isConnected && (
        <div
          style={{ padding: '1.4vw', borderRadius: '0.75vw', gap: '1vw' }}
          className="bg-white border border-slate-200 flex flex-col"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 style={{ fontSize: '0.98vw' }} className="font-bold text-slate-900">
                Drive Folder Management
              </h3>
              <p style={{ fontSize: '0.76vw' }} className="text-slate-500">
                Create the dedicated FIST-O HR Documents folder hierarchy in your Google Drive.
              </p>
            </div>
            <button
              onClick={handleSetupFistoFolders}
              disabled={loading}
              style={{ padding: '0.45vw 0.9vw', gap: '0.4vw', borderRadius: '0.45vw', fontSize: '0.78vw' }}
              className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <FolderPlus style={{ width: '0.9vw', height: '0.9vw' }} />
              <span>Setup FIST-O HR Folders</span>
            </button>
          </div>

          {folderStatus && (
            <div
              style={{ padding: '0.6vw 0.8vw', borderRadius: '0.4vw', fontSize: '0.78vw', gap: '0.4vw' }}
              className="bg-emerald-50 text-emerald-800 flex items-center"
            >
              <CheckCircle2 style={{ width: '0.95vw', height: '0.95vw' }} />
              <span>{folderStatus}</span>
            </div>
          )}

          <div style={{ gap: '0.6vw' }} className="grid grid-cols-3">
            {folders.map((f) => (
              <div
                key={f.id}
                style={{ padding: '0.7vw 0.9vw', borderRadius: '0.5vw', gap: '0.5vw' }}
                className="bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <div className="flex items-center min-w-0" style={{ gap: '0.5vw' }}>
                  <Folder style={{ width: '1vw', height: '1vw' }} className="text-amber-500 shrink-0" />
                  <span style={{ fontSize: '0.78vw' }} className="font-medium text-slate-800 truncate">
                    {f.name}
                  </span>
                </div>
                {f.webViewLink && (
                  <a
                    href={f.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:text-blue-800 shrink-0"
                  >
                    <ExternalLink style={{ width: '0.85vw', height: '0.85vw' }} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

