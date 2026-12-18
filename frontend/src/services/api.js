const API_BASE = '/api';

export function getToken() {
  return sessionStorage.getItem('rif_token');
}

export function setToken(token) {
  if (token) {
    sessionStorage.setItem('rif_token', token);
  } else {
    sessionStorage.removeItem('rif_token');
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (response.status === 401 && path !== '/auth/login') {
    setToken(null);
    throw new Error('Authentication required.');
  }

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    if (contentType.includes('application/json')) {
      const errJson = await response.json();
      const detailsMsg = Array.isArray(errJson.details)
        ? errJson.details.map((d) => d.message).join(', ')
        : '';
      throw new Error(detailsMsg || errJson.error || 'Request failed');
    }
    throw new Error(`Request failed with status ${response.status}`);
  }

  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) =>
    request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body)
    }),
  put: (path, body) =>
    request(path, {
      method: 'PUT',
      body: JSON.stringify(body)
    }),
  patch: (path, body) =>
    request(path, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }),
  delete: (path) => request(path, { method: 'DELETE' }),
  download: async (path, filename) => {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) {
      throw new Error('Download failed');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }
};
