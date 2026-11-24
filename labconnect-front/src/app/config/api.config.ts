
export function getApiBaseUrl(): string {
  const hostname =
    typeof window !== 'undefined'
      ? window.location.hostname
      : 'localhost';

  return `https://${hostname}:8084/api`;
}
