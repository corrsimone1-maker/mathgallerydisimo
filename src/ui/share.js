/**
 * «Condividi»: apre il foglio di condivisione di sistema (iPhone, Safari); dove non c’è,
 * copia il link negli appunti.
 */
export function bindShare(button) {
  const label = button.textContent;
  let timer = 0;
  const say = (text) => {
    button.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = label; }, 2200);
  };
  button.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: 'Mathgallery di Simo', url });
      else {
        await navigator.clipboard.writeText(url);
        say('Link copiato');
      }
    } catch (error) {
      if (error.name !== 'AbortError') window.prompt('Il link del museo:', url);
    }
  });
}
