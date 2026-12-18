import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getApiBaseUrl, performTokenRefresh } from '../api/apiClient';
import { getAccessToken } from './tokenStorage';

function sanitizeFilename(name) {
  return String(name || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function downloadAndSharePdf({
  endpointPath,
  filename = 'RMS_Statement.pdf',
  dialogTitle = 'Share PDF Document',
}) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error('Backend API URL is not configured in mobile/.env.');
  }

  const normalizedPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const url = `${baseUrl}${normalizedPath}`;
  const safeName = sanitizeFilename(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  const targetFile = new File(Paths.cache, safeName);

  const attemptDownload = async (token) => {
    return File.downloadFileAsync(url, targetFile, {
      idempotent: true,
      headers: {
        'x-client-type': 'mobile',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  };

  let token = await getAccessToken();
  if (!token) {
    const refreshed = await performTokenRefresh();
    token = refreshed?.accessToken;
  }

  let downloadedFile;
  try {
    downloadedFile = await attemptDownload(token);
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('401')) {
      const refreshed = await performTokenRefresh();
      downloadedFile = await attemptDownload(refreshed?.accessToken);
    } else {
      throw err;
    }
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Native file sharing is unavailable on this device.');
  }

  await Sharing.shareAsync(downloadedFile.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle,
  });

  return downloadedFile.uri;
}

export async function printAndShareHtmlPdf({
  html,
  dialogTitle = 'Share Fee Receipt',
}) {
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle,
    });
  } else {
    await Print.printAsync({ uri });
  }
  return uri;
}
