/**
 * L'app si comporta come un'app, non come una pagina: niente zoom del browser.
 * I pizzichi dentro le sale (superfici, curve, mappa standard) restano, perché li gestisce ogni vista.
 */
export function lockPageZoom(doc = document) {
  const stop = (e) => e.preventDefault();
  // Safari (iPhone e Mac): il pizzico arriva come «gesture», e il viewport da solo non basta.
  for (const type of ['gesturestart', 'gesturechange']) doc.addEventListener(type, stop, { passive: false });
  // Trackpad del Mac negli altri browser: il pizzico è una rotella con Ctrl.
  doc.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
}
