import { 
  GoogleAuthProvider, 
  signInWithPopup 
} from 'firebase/auth';
import { auth } from '../lib/firebase';

const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly'
];

let cachedAccessToken: string | null = localStorage.getItem('google_drive_token');

export const googleDriveService = {
  async connect() {
    const provider = new GoogleAuthProvider();
    DRIVE_SCOPES.forEach(scope => provider.addScope(scope));
    
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        localStorage.setItem('google_drive_token', credential.accessToken);
        return cachedAccessToken;
      }
      throw new Error('No access token received');
    } catch (error) {
      console.error('Error connecting to Google Drive:', error);
      throw error;
    }
  },

  getAccessToken() {
    return cachedAccessToken || localStorage.getItem('google_drive_token');
  },

  async listFiles(folderId: string = 'root') {
    const token = this.getAccessToken();
    if (!token) throw new Error('Not connected to Google Drive');

    const q = `'${folderId}' in parents and (mimeType = 'application/vnd.google-apps.folder' or mimeType = 'application/pdf' or mimeType contains 'image/') and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id, name, mimeType, thumbnailLink, webViewLink)&pageSize=100`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (response.status === 401) {
      localStorage.removeItem('google_drive_token');
      cachedAccessToken = null;
      throw new Error('Session expired. Please reconnect Google Drive.');
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to list files');
    }

    const data = await response.json();
    return data.files;
  },

  async searchFiles(query: string) {
    const token = this.getAccessToken();
    if (!token) throw new Error('Not connected to Google Drive');

    const q = `name contains '${query.replace(/'/g, "\\'")}' and (mimeType = 'application/vnd.google-apps.folder' or mimeType = 'application/pdf' or mimeType contains 'image/') and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id, name, mimeType, thumbnailLink, webViewLink)&pageSize=50`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to search files');
    }

    const data = await response.json();
    return data.files;
  },

  async createFolder(name: string, parentId: string = 'root') {
    const token = this.getAccessToken();
    const url = 'https://www.googleapis.com/drive/v3/files';
    
    const metadata = {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId]
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(metadata)
    });

    if (!response.ok) throw new Error('Failed to create folder');
    return await response.json();
  },

  async uploadFile(file: File, parentId: string = 'root') {
    const token = this.getAccessToken();
    const metadata = {
      name: file.name,
      parents: [parentId]
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', file);

    const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,thumbnailLink';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to upload file');
    }
    
    return await response.json();
  },

  async getFileMetadata(fileId: string) {
    const token = this.getAccessToken();
    const url = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,mimeType,thumbnailLink,webViewLink,webContentLink`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    return await response.json();
  }
};
