import React from 'react';
import { CONTROLLER, DATA_USES, PRIVACY_CONTACT, PRIVACY_UPDATED, RECIPIENTS, RETENTION } from '../data/privacy';

const H2 = 'font-serif font-bold text-2xl text-white';
const TEXT = 'mt-3 text-white/65 leading-relaxed';
const LIST = 'mt-4 space-y-2 list-disc pl-5 text-white/65 leading-relaxed marker:text-ember-500';
const LINK = 'text-ember-400 hover:text-ember-300 underline';

/** Page « Données personnelles » (#confidentialite). Le contenu des listes est dans src/data/privacy.ts. */
export const PrivacyPage: React.FC<{ onOpenCookies: () => void }> = ({ onOpenCookies }) => (
  <section className="py-10 sm:py-20 bg-ink-900 text-bone min-h-[70vh]">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="font-display text-[32px] sm:text-5xl text-white">
        Données <span className="text-outline">personnelles</span>
      </h1>
      <p className="mt-5 max-w-2xl text-white/65 leading-relaxed">
        B&W est une entreprise de jeu de rôle. Dans les formulaires, donnez seulement les informations de votre personnage,
        jamais votre vrai nom, votre vrai numéro ni un vrai document. Votre compte Discord, lui, est réel : cette page
        explique ce que nous en faisons.
      </p>
      <p className="mt-3 text-sm text-white/60">Mise à jour : {PRIVACY_UPDATED}</p>

      <div className="mt-12 space-y-12">
        <div>
          <h2 className={H2}>Qui répond de vos données</h2>
          <p className={TEXT}>{CONTROLLER}.</p>
          <p className={TEXT}>{PRIVACY_CONTACT}.</p>
        </div>

        <div>
          <h2 className={H2}>Ce que nous gardons, et pourquoi</h2>
          <p className={TEXT}>
            Dans les formulaires, les champs marqués d’une étoile sont obligatoires : sans eux, nous ne pouvons pas traiter
            la demande. Nous ne vendons aucune donnée et n’envoyons pas de publicité.
          </p>
          <ul className="mt-5 rounded-lg border border-white/10 bg-ink-950 divide-y divide-white/10">
            {DATA_USES.map((use) => (
              <li key={use.title} className="p-5 sm:p-6">
                <h3 className="font-serif font-bold text-lg text-white">{use.title}</h3>
                <dl className="mt-3 grid sm:grid-cols-[9rem_1fr] gap-x-4 sm:gap-y-2 leading-relaxed">
                  {[
                    ['Données', use.data],
                    ['Utilité', use.why],
                    ['Base légale', use.basis],
                    ['Durée', use.kept],
                  ].map(([label, value]) => (
                    <React.Fragment key={label}>
                      <dt className="text-sm text-white/60 max-sm:mt-2">{label}</dt>
                      <dd className="text-white/80">{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={H2}>Qui peut les voir</h2>
          <ul className={LIST}>
            {RECIPIENTS.map((r) => (
              <li key={r.name}>
                <strong className="text-white/85">{r.name}</strong> : {r.use}.
              </li>
            ))}
          </ul>
          <p className={TEXT}>
            Render, Neon, Google et Discord sont des sociétés américaines : vos données peuvent être traitées hors de l’Union
            européenne. Ces transferts sont encadrés par leur adhésion au cadre de protection des données UE–États-Unis (Data
            Privacy Framework) ou par des clauses contractuelles types.
          </p>
        </div>

        <div>
          <h2 className={H2}>Vos droits</h2>
          <p className={TEXT}>
            Vous pouvez demander à consulter, corriger, effacer ou récupérer vos données, limiter leur utilisation ou vous y
            opposer. Nous répondons en un mois au plus.
          </p>
          <ul className={LIST}>
            <li>
              <strong className="text-white/85">Obtenir une copie</strong> : connectez-vous, ouvrez « Mes réservations » puis
              cliquez sur « Télécharger mes données ».
            </li>
            <li>
              <strong className="text-white/85">Corriger ou effacer</strong> : contactez-nous avec votre pseudo Discord. Une
              réservation en cours doit d’abord être terminée ou annulée.
            </li>
          </ul>
          <p className={TEXT}>
            Sans demande de votre part, tout est effacé automatiquement après {RETENTION}, comme indiqué plus haut. Si notre
            réponse ne vous convient pas, vous pouvez{' '}
            <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer" className={LINK}>
              adresser une plainte à la CNIL
            </a>
            .
          </p>
        </div>

        <div>
          <h2 className={H2}>Cookies</h2>
          <p className={TEXT}>
            Le site n’utilise que des cookies nécessaires à la connexion et à la sécurité.{' '}
            <button onClick={onOpenCookies} className={`${LINK} cursor-pointer`}>
              Voir la politique de cookies
            </button>
          </p>
        </div>
      </div>
    </div>
  </section>
);
