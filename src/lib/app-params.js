const isNode = typeof window === "undefined";
const nodeStorage = new Map();

/** @type {Pick<Storage, "setItem" | "getItem" | "removeItem">} */
const storage = isNode
  ? {
      setItem: (key, value) => nodeStorage.set(key, value),
      getItem: (key) => nodeStorage.get(key) ?? null,
      removeItem: (key) => { nodeStorage.delete(key); },
    }
  : window.localStorage;

/**
 * Build-time Vite environment values used by the Base44 SDK.
 * Keeping the app's three supported variables explicit avoids treating
 * ImportMeta.env as an untyped global.
 * @type {{env: {
 *   VITE_BASE44_APP_ID?: string,
 *   VITE_BASE44_FUNCTIONS_VERSION?: string,
 *   VITE_BASE44_APP_BASE_URL?: string
 * }}}
 */
const viteMeta = /** @type {any} */ (import.meta);
const currentHref = isNode ? undefined : window.location.href;

const toSnakeCase = (str) => {
  return str.replace(/([A-Z])/g, "_$1").toLowerCase();
};

/**
 * @param {string} paramName
 * @param {{defaultValue?: string, removeFromUrl?: boolean}} [options]
 * @returns {string | null | undefined}
 */
const getAppParamValue = (paramName, { defaultValue = undefined, removeFromUrl = false } = {}) => {
  if (isNode) {
    return defaultValue;
  }
  const storageKey = `base44_${toSnakeCase(paramName)}`;
  const urlParams = new URLSearchParams(window.location.search);
  const searchParam = urlParams.get(paramName);
  if (removeFromUrl) {
    urlParams.delete(paramName);
    const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""
      }${window.location.hash}`;
    window.history.replaceState({}, document.title, newUrl);
  }
  if (searchParam) {
    storage.setItem(storageKey, searchParam);
    return searchParam;
  }
  if (defaultValue) {
    storage.setItem(storageKey, defaultValue);
    return defaultValue;
  }
  const storedValue = storage.getItem(storageKey);
  if (storedValue) {
    return storedValue;
  }
  return null;
};

/**
 * @returns {{
 *   appId: string | null | undefined,
 *   token: string | null | undefined,
 *   fromUrl: string | null | undefined,
 *   functionsVersion: string | null | undefined,
 *   appBaseUrl: string | null | undefined
 * }}
 */
const getAppParams = () => {
  if (getAppParamValue("clear_access_token") === "true") {
    storage.removeItem("base44_access_token");
    storage.removeItem("token");
  }
  return {
    appId: getAppParamValue("app_id", { defaultValue: viteMeta.env.VITE_BASE44_APP_ID }),
    token: getAppParamValue("access_token", { removeFromUrl: true }),
    fromUrl: getAppParamValue("from_url", { defaultValue: currentHref }),
    functionsVersion: getAppParamValue("functions_version", { defaultValue: viteMeta.env.VITE_BASE44_FUNCTIONS_VERSION }),
    appBaseUrl: getAppParamValue("app_base_url", { defaultValue: viteMeta.env.VITE_BASE44_APP_BASE_URL }),
  };
};

export const appParams = {
  ...getAppParams(),
};
