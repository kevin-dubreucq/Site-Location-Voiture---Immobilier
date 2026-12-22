import { useEffect, useRef } from 'react';

/*
 * Sur téléphone, le bouton ou le geste Retour ferme la fenêtre ouverte au lieu de quitter la page.
 * Chaque fenêtre ouverte a son entrée dans l'historique ; `sync` garde les deux au même nombre.
 */
type Layer = { back: () => void };
const layers: Layer[] = [];
let entries = 0;
let rewinding = false;
let listening = false;

const onOverlayEntry = () => Boolean((window.history.state as { bwOverlay?: boolean } | null)?.bwOverlay);

const sync = () => {
  if (rewinding) return;
  // Une navigation a eu lieu par-dessus : nos entrées ne sont plus au sommet de l'historique
  if (entries > 0 && !onOverlayEntry()) entries = 0;
  while (entries < layers.length) {
    window.history.pushState({ bwOverlay: true }, '');
    entries += 1;
  }
  if (entries > layers.length) {
    rewinding = true;
    const extra = entries - layers.length;
    entries = layers.length;
    window.history.go(-extra);
  }
};

const onPop = () => {
  if (rewinding) {
    rewinding = false;
    sync();
    return;
  }
  if (entries === 0) return;
  entries -= 1;
  layers[layers.length - 1]?.back();
  setTimeout(sync, 50);
};

export const useBackToClose = (open: boolean, onBack: () => void) => {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });

  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 639px)').matches) return;
    if (!listening) {
      window.addEventListener('popstate', onPop);
      listening = true;
    }
    const layer: Layer = { back: () => latest.current() };
    layers.push(layer);
    const timer = setTimeout(sync, 0);
    return () => {
      clearTimeout(timer);
      layers.splice(layers.indexOf(layer), 1);
      setTimeout(sync, 0);
    };
  }, [open]);
};
