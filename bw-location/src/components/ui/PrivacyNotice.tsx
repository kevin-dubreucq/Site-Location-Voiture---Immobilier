import React from 'react';
import { RETENTION } from '../../data/privacy';

/** Information à donner au moment où un formulaire demande des données (RGPD, article 13). Ouvre la page dans un autre onglet. */
export const PrivacyNotice: React.FC<{ purpose: string; keptAfter: string }> = ({ purpose, keptAfter }) => (
  <p className="text-xs text-stone-600 leading-relaxed">
    Donnez seulement les informations de votre personnage, jamais vos vraies coordonnées. Avec votre compte Discord, elles
    servent à l’équipe B&W pour {purpose}. Elles sont effacées {RETENTION} après {keptAfter}. Vous pouvez en demander la copie, la
    correction ou l’effacement :{' '}
    <a href="#confidentialite" target="_blank" className="underline font-semibold text-petrol-950">
      données personnelles
    </a>
    .
  </p>
);
