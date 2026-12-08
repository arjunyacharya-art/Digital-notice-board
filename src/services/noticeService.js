import { apiRequest, apiUpload, apiUrl, emitDataChange, getToken, subscribe } from '../api/client';
import { isNoticeExpired, parseDateValue } from '../utils/dateUtils';

function sortNoticesDescending(items) {
  return [...items].sort((a, b) => {
    const aTime = (parseDateValue(a.publishedDate) || parseDateValue(a.createdAt) || new Date(0)).getTime();
    const bTime = (parseDateValue(b.publishedDate) || parseDateValue(b.createdAt) || new Date(0)).getTime();
    if (bTime !== aTime) return bTime - aTime;
    const aCreated = (parseDateValue(a.createdAt) || new Date(0)).getTime();
    const bCreated = (parseDateValue(b.createdAt) || new Date(0)).getTime();
    return bCreated - aCreated;
  });
}

export function getEffectiveNoticeStatus(notice) {
  if (!notice) return 'Expired';
  if (notice.status === 'Expired') return 'Expired';
  if (isNoticeExpired(notice.expiryDate)) return 'Expired';
  return 'Active';
}

export function subscribeToNotices({ includeAll = false, onData, onError }) {
  return subscribe({
    topic: 'notices',
    load: async () => {
      const { notices } = await apiRequest(includeAll ? '/api/notices?all=1' : '/api/notices');
      return sortNoticesDescending(notices);
    },
    onData,
    onError: (error) => {
      if (import.meta.env.DEV) {
        console.error('[notices] Loading failed.', error?.message);
      }
      if (onError) onError(error);
    },
  });
}

function noticeBody(noticeData) {
  return {
    title: noticeData.title.trim(),
    description: noticeData.description.trim(),
    category: noticeData.category,
    priority: noticeData.priority,
    publishedDate: noticeData.publishedDate,
    expiryDate: noticeData.expiryDate,
    status: noticeData.status || 'Active',
    attachmentURL: (noticeData.attachmentURL || noticeData.attachmentUrl || '').trim(),
    attachmentName: noticeData.attachmentName?.trim() || '',
    attachmentType: noticeData.attachmentType?.trim() || '',
  };
}

// The server records the logged-in admin as the author; adminUser is kept for compatibility.
// eslint-disable-next-line no-unused-vars
export async function createNotice(noticeData, adminUser) {
  const { notice } = await apiRequest('/api/notices', {
    method: 'POST',
    body: noticeBody(noticeData),
  });
  emitDataChange('notices');
  return notice.id;
}

export async function updateNotice(noticeId, noticeData) {
  await apiRequest(`/api/notices/${encodeURIComponent(noticeId)}`, {
    method: 'PUT',
    body: noticeBody(noticeData),
  });
  emitDataChange('notices');
}

export async function toggleNoticeStatus(noticeId, currentStatus) {
  const nextStatus = currentStatus === 'Active' ? 'Expired' : 'Active';
  await apiRequest(`/api/notices/${encodeURIComponent(noticeId)}/status`, {
    method: 'PATCH',
    body: { status: nextStatus },
  });
  emitDataChange('notices');
  return nextStatus;
}

/** Deletes an uploaded file that no saved notice uses (e.g. an upload discarded in the form). */
export async function deleteNoticeAttachmentByURL(fileUrl) {
  if (!fileUrl) return;
  try {
    await apiRequest(`/api/uploads?url=${encodeURIComponent(fileUrl)}`, { method: 'DELETE' });
  } catch {
    // Ignore: the file may already be gone.
  }
}

export async function deleteNotice(notice) {
  const id = typeof notice === 'string' ? notice : notice?.id;
  // The server also removes the notice's uploaded attachment.
  await apiRequest(`/api/notices/${encodeURIComponent(id)}`, { method: 'DELETE' });
  emitDataChange('notices');
}

const CONTENT_TYPES = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

let uploadConfigPromise = null;
function getUploadConfig() {
  if (!uploadConfigPromise) {
    uploadConfigPromise = apiRequest('/api/uploads/config').catch((err) => {
      uploadConfigPromise = null;
      throw err;
    });
  }
  return uploadConfigPromise;
}

export async function uploadNoticeAttachment(file, onProgress) {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    throw new Error('Unsupported file type. Upload PDF, PNG, JPG, WEBP, GIF, DOC, or DOCX.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File size exceeds the 10 MB limit.');
  }

  const { storage } = await getUploadConfig();

  if (storage === 'blob') {
    // Deployed on Vercel: the browser uploads straight to Vercel Blob after the server approves it.
    const { upload } = await import('@vercel/blob/client');
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    try {
      const blob = await upload(`notices/${safeName}`, file, {
        access: 'public',
        contentType,
        handleUploadUrl: apiUrl('/api/uploads/blob'),
        headers: { Authorization: `Bearer ${getToken()}` },
        onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
      });
      return { url: blob.url, name: file.name, type: contentType };
    } catch (err) {
      throw new Error(err?.message || 'Failed to upload the attachment.');
    }
  }

  const result = await apiUpload('/api/uploads', file, onProgress);
  return { url: result.url, name: result.name, type: result.type || contentType };
}
