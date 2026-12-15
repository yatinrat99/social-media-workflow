import { clearStoredAuth, getStoredToken } from "../utils/auth.js";

const requestInterceptors = [];
const responseInterceptors = [];

class ApiError extends Error {
  constructor(message, config, response, cause) {
    super(message);
    this.name = "ApiError";
    this.config = config;
    this.response = response;
    this.isAxiosError = true;
    if (cause) this.cause = cause;
  }
}

const interceptors = {
  request: {
    use(onFulfilled, onRejected) {
      requestInterceptors.push({ onFulfilled, onRejected });
    }
  },
  response: {
    use(onFulfilled, onRejected) {
      responseInterceptors.push({ onFulfilled, onRejected });
    }
  }
};

const isFormData = value =>
  typeof FormData !== "undefined" && value instanceof FormData;

const buildUrl = config => {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost";
  const requestUrl = /^([a-z][a-z\d+\-.]*:)?\/\//i.test(config.url)
    ? config.url
    : `${config.baseURL.replace(/\/+$/, "")}/${config.url.replace(/^\/+/, "")}`;
  const url = new URL(requestUrl, origin);

  if (config.params instanceof URLSearchParams) {
    config.params.forEach((value, key) => url.searchParams.append(key, value));
  } else if (config.params && typeof config.params === "object") {
    Object.entries(config.params).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      const values = Array.isArray(value) ? value : [value];
      values.forEach(item => {
        url.searchParams.append(
          key,
          item instanceof Date ? item.toISOString() : String(item)
        );
      });
    });
  }

  return url;
};

const makeHeaders = (config, data) => {
  const headers = new Headers(config.headers || {});

  if (isFormData(data)) {
    headers.delete("Content-Type");
  } else if (
    data !== undefined &&
    (typeof data === "object" || typeof data === "number" || typeof data === "boolean") &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  return headers;
};

const makeBody = (data, headers) => {
  if (data === undefined) return undefined;
  if (
    isFormData(data) ||
    (typeof Blob !== "undefined" && data instanceof Blob) ||
    (typeof URLSearchParams !== "undefined" && data instanceof URLSearchParams) ||
    data instanceof ArrayBuffer ||
    ArrayBuffer.isView(data) ||
    typeof data === "string"
  ) {
    return data;
  }

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return JSON.stringify(data);
};

const parseData = (text, contentType) => {
  if (!text) return null;
  if (contentType?.includes("json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
};

const makeResponse = ({ data, status, statusText, headers, config, request }) => ({
  data,
  status,
  statusText,
  headers,
  config,
  request
});

const parseXhrHeaders = rawHeaders => {
  const entries = rawHeaders
    .trim()
    .split(/[\r\n]+/)
    .filter(Boolean)
    .map(line => {
      const separator = line.indexOf(":");
      return [
        line.slice(0, separator).trim(),
        line.slice(separator + 1).trim()
      ];
    })
    .filter(([name]) => name);

  return Object.fromEntries(new Headers(entries).entries());
};

const throwForHttpError = response => {
  if (response.status < 200 || response.status >= 300) {
    const message = response.data?.message;
    throw new ApiError(
      typeof message === "string" && message
        ? message
        : `Request failed with status code ${response.status}`,
      response.config,
      response
    );
  }
  return response;
};

const sendWithFetch = async (config, url, headers, body) => {
  try {
    const response = await fetch(url, {
      method: config.method,
      headers,
      body,
      credentials: config.withCredentials ? "include" : "same-origin",
      signal: config.signal
    });
    const text = await response.text();
    const result = makeResponse({
      data: parseData(text, response.headers.get("content-type")),
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      config,
      request: response
    });

    return throwForHttpError(result);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message || "Network Error", config, undefined, error);
  }
};

const sendWithUploadProgress = (config, url, headers, body) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(config.method, url.toString(), true);
    xhr.withCredentials = Boolean(config.withCredentials);
    if (config.timeout) xhr.timeout = config.timeout;
    headers.forEach((value, key) => xhr.setRequestHeader(key, value));

    xhr.upload.addEventListener("progress", event => {
      config.onUploadProgress({
        loaded: event.loaded,
        total: event.lengthComputable ? event.total : undefined,
        lengthComputable: event.lengthComputable,
        progress: event.lengthComputable
          ? event.loaded / event.total
          : undefined
      });
    });

    xhr.onload = () => {
      const response = makeResponse({
        data: parseData(
          xhr.responseText,
          xhr.getResponseHeader("content-type") || ""
        ),
        status: xhr.status,
        statusText: xhr.statusText,
        headers: parseXhrHeaders(xhr.getAllResponseHeaders()),
        config,
        request: xhr
      });

      try {
        resolve(throwForHttpError(response));
      } catch (error) {
        reject(error);
      }
    };

    xhr.onerror = () =>
      reject(new ApiError("Network Error", config, undefined));
    xhr.ontimeout = () =>
      reject(new ApiError("Request timed out", config, undefined));
    xhr.onabort = () =>
      reject(new ApiError("Request aborted", config, undefined));
    xhr.send(body);
  });

const sendRequest = async config => {
  const url = buildUrl(config);
  const headers = makeHeaders(config, config.data);
  const body = makeBody(config.data, headers);

  if (
    typeof config.onUploadProgress === "function" &&
    typeof XMLHttpRequest !== "undefined"
  ) {
    return sendWithUploadProgress(config, url, headers, body);
  }

  return sendWithFetch(config, url, headers, body);
};

const request = (method, url, data, config = {}) => {
  let chain = Promise.resolve({
    ...config,
    method: method.toUpperCase(),
    url,
    data,
    baseURL: config.baseURL || "/api",
    headers: { ...(config.headers || {}) }
  });

  requestInterceptors.forEach(({ onFulfilled, onRejected }) => {
    chain = chain.then(onFulfilled, onRejected);
  });
  chain = chain.then(sendRequest);
  responseInterceptors.forEach(({ onFulfilled, onRejected }) => {
    chain = chain.then(onFulfilled, onRejected);
  });

  return chain;
};

const API = {
  interceptors,
  request(config) {
    return request(config.method || "GET", config.url, config.data, config);
  },
  get(url, config) {
    return request("GET", url, undefined, config);
  },
  post(url, data, config) {
    return request("POST", url, data, config);
  },
  patch(url, data, config) {
    return request("PATCH", url, data, config);
  }
};

API.interceptors.request.use(config => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  response => response,
  error => {
    const isLoginRequest = error.config?.url?.includes("/auth/login");

    if (error.response?.status === 401 && !isLoginRequest) {
      clearStoredAuth();

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:expired"));
      }
    }

    return Promise.reject(error);
  }
);

export default API;
