import React from 'react';
import { CONTACTS } from '../data/contacts';
import { COOKIES_UPDATED, OUTSIDE_SERVICES, STORED_GROUPS } from '../data/cookies';

const H2 = 'font-serif font-bold text-2xl text-white';
const TEXT = 'mt-3 text-white/65 leading-relaxed';

/** Page « Politique de cookies » (#cookies). Le contenu des listes est dans src/data/cookies.ts. */
export const CookiesPage: React.FC = () => (
  <section className="py-10 sm:py-20 bg-ink-900 text-bone min-h-[70vh]">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="font-display text-[32px] sm:text-5xl text-white">
        Politique <span className="text-outline">de cookies</span>
      </h1>
      <p className="mt-5 max-w-2xl text-white/65 leading-relaxed">
        Ce site utilise seulement les cookies nécessaires à la connexion et à la sécurité. Il n’a ni publicité ni mesure
        d’audience. Vous pouvez consulter le catalogue sans recevoir aucun cookie de notre part.
      </p>
      <p className="mt-3 text-sm text-white/60">Mise à jour : {COOKIES_UPDATED}</p>

      <div className="mt-12 space-y-12">
        <div>
          <h2 className={H2}>Qu’est-ce qu’un cookie ?</h2>
          <p className={TEXT}>
            Un petit fichier qu’un site enregistre dans votre navigateur, puis relit à vos visites suivantes. Il sert par
            exemple à ne pas vous redemander de vous connecter à chaque page.
          </p>
        </div>

        {STORED_GROUPS.map((group) => (
          <div key={group.title}>
            <h2 className={H2}>{group.title}</h2>
            <p className={TEXT}>{group.intro}</p>
            <ul className="mt-5 rounded-lg border border-white/10 bg-ink-950 divide-y divide-white/10">
              {group.items.map((item) => (
                <li key={item.name} className="p-5 sm:p-6">
                  <h3 className="font-mono text-sm text-ember-400 break-all">{item.name}</h3>
                  <p className="mt-2 text-white/80 leading-relaxed">{item.purpose}</p>
                  <p className="mt-2 text-sm text-white/60">Durée : {item.duration}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h2 className={H2}>Pourquoi le site ne demande pas votre accord</h2>
          <p className={TEXT}>
            L’accord du visiteur est requis pour les cookies facultatifs, comme ceux de la publicité. Ce site n’en a pas.
            Si nous en ajoutions un jour, nous vous demanderions votre accord avant de les utiliser.
          </p>
        </div>

        <div>
          <h2 className={H2}>Services extérieurs</h2>
          <p className={TEXT}>
            Pour afficher certains contenus, votre navigateur contacte directement d’autres services. Ils reçoivent alors
            votre adresse IP et appliquent leurs propres règles :
          </p>
          <ul className="mt-4 space-y-2 list-disc pl-5 text-white/65 leading-relaxed marker:text-ember-500">
            {OUTSIDE_SERVICES.map((service) => (
              <li key={service.name}>
                <strong className="text-white/85">{service.name}</strong> : {service.use}.
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={H2}>Effacer ou bloquer les cookies</h2>
          <p className={TEXT}>
            Pour effacer le cookie de connexion, ouvrez « Mes réservations » et cliquez sur « Se déconnecter ». Vous pouvez
            aussi effacer ou bloquer tous les cookies dans les réglages de votre navigateur. Si vous les bloquez, le catalogue
            reste accessible, mais la connexion Discord et la réservation ne fonctionnent plus.
          </p>
        </div>

        <div>
          <h2 className={H2}>Une question ?</h2>
          <p className={TEXT}>Appelez-nous en jeu au {CONTACTS.map((c) => `${c.phone} (${c.name})`).join(' ou au ')}.</p>
        </div>
      </div>
    </div>
  </section>
);
