const cache = new Map();
const TTL_MS = 2000; // Cache OS queries for 2 seconds to avoid UI lag

export const getCached = async (key, fetchFn) => {
  const now = Date.now();
  if (cache.has(key)) {
    const { timestamp, data } = cache.get(key);
    if (now - timestamp < TTL_MS) {
      return data;
    }
  }
  
  const data = await fetchFn();
  cache.set(key, { timestamp: now, data });
  return data;
};

export const clearCache = (key) => {
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
};
