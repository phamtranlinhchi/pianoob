export async function requestLandscape(page, orientation) {
  if (orientation?.type?.startsWith('landscape')) return 'landscape';
  if (!orientation?.lock || !page.fullscreenEnabled || !page.documentElement.requestFullscreen) return 'manual';
  const wasFullscreen = Boolean(page.fullscreenElement);
  try {
    if (!wasFullscreen) await page.documentElement.requestFullscreen();
    await orientation.lock('landscape');
    return 'landscape';
  } catch {
    if (!wasFullscreen && page.fullscreenElement) await page.exitFullscreen().catch(() => {});
    return 'manual';
  }
}
