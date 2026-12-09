const DRIVE_STORAGE_KEY = 'fisto_gdrive_auth';
const SCOPES =
  'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';

export const FISTO_FOLDER_STRUCTURE = [
  'Internship Offer Letters',
  'Internship Certificates',
  'On-Role Offer Letters',
  'Relieving Letters',
  'Experience Letters',
  'Payslips',
  'Appraisal Letters',
];

export const TEMPLATE_TO_FOLDER_MAP = {
  'internship-offer': 'Internship Offer Letters',
  'internship-certificate': 'Internship Certificates',
  'on-role-offer': 'On-Role Offer Letters',
  'relieving-letter': 'Relieving Letters',
  'experience-letter': 'Experience Letters',
  payslip: 'Payslips',
  'appraisal-letter': 'Appraisal Letters',
};

export function getSavedDriveAuth() {
  try {
    const raw = localStorage.getItem(DRIVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      return { ...parsed, expired: true };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearDriveAuth() {
  localStorage.removeItem(DRIVE_STORAGE_KEY);
}

export function connectGoogleDrive(clientId) {
  return new Promise((resolve, reject) => {
    if (!clientId || !clientId.trim()) {
      reject(new Error('Google OAuth Client ID is required. Please configure it in Settings or Google Drive page.'));
      return;
    }
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      reject(new Error('Google Identity Services script is not loaded yet. Please check your internet connection and refresh.'));
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPES,
      callback: async (tokenResponse) => {
        if (tokenResponse.error) {
          reject(new Error(tokenResponse.error_description || tokenResponse.error));
          return;
        }
        try {
          const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          });
          const userInfo = await userRes.json();
          const authData = {
            accessToken: tokenResponse.access_token,
            email: userInfo.email || 'Connected Account',
            name: userInfo.name || 'HR Admin',
            picture: userInfo.picture || '',
            expiresAt: Date.now() + (Number(tokenResponse.expires_in) || 3600) * 1000,
            expired: false,
          };
          localStorage.setItem(DRIVE_STORAGE_KEY, JSON.stringify(authData));
          resolve(authData);
        } catch (err) {
          reject(err);
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

const FISTO_DRIVE_UPLOAD_URL =
  'https://fist-o.com/fisto_drive_manager/backend/api/upload_endpoint.php?token=6b0616eb8b844c08c090a5de9c3a7587';
const FISTO_DRIVE_PASSWORD = 'fisto@2026';

export async function uploadToFistoDrive({ blob, fileName, onProgress }) {
  if (onProgress) onProgress(30);
  const fd = new FormData();
  fd.append('file', blob, fileName);
  fd.append('password', FISTO_DRIVE_PASSWORD);

  const res = await fetch(FISTO_DRIVE_UPLOAD_URL, {
    method: 'POST',
    body: fd,
  });

  if (onProgress) onProgress(85);
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || data.error || 'Failed to upload to Fisto Drive');
  }
  if (onProgress) onProgress(100);
  return data.file;
}

export function disconnectGoogleDrive(accessToken) {
  if (accessToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(accessToken);
    } catch {
      // ignore revoke errors
    }
  }
  clearDriveAuth();
}

export async function listDriveFolders(accessToken, parentId = 'root') {
  const q = `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&orderBy=name`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Failed to list Google Drive folders');
  }
  const data = await res.json();
  return data.files || [];
}

export async function findFolderByName(accessToken, name, parentId = 'root') {
  const q = `name = '${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.files?.[0] || null;
}

export async function createDriveFolder(accessToken, name, parentId = 'root') {
  const existing = await findFolderByName(accessToken, name, parentId);
  if (existing) return existing;

  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Failed to create folder "${name}"`);
  }
  return res.json();
}

export async function ensureFistoFolderStructure(accessToken) {
  const rootFolder = await createDriveFolder(accessToken, 'FIST-O HR Documents', 'root');
  const subFolders = {};
  for (const folderName of FISTO_FOLDER_STRUCTURE) {
    const sub = await createDriveFolder(accessToken, folderName, rootFolder.id);
    subFolders[folderName] = sub;
  }
  return { rootFolder, subFolders };
}

export function uploadFileToDrive(accessToken, { blob, fileName, mimeType, folderId, onProgress }) {
  return new Promise((resolve, reject) => {
    const metadata = {
      name: fileName,
      mimeType,
      ...(folderId ? { parents: [folderId] } : {}),
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob, fileName);

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink'
    );
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Invalid response from Google Drive'));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error?.message || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error during Google Drive upload'));
    xhr.send(form);
  });
}

