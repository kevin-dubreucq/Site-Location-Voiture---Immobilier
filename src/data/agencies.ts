// B & W n'a plus d'agences : le lieu de retrait se fixe au téléphone avec le client.
// Les champs pickupAgency / returnAgency des réservations restent pour la compatibilité
// des données, avec la valeur 'a-definir'.
export const LOCATION_TBD_ID = 'a-definir';
export const LOCATION_TBD_LABEL = 'Lieu à définir lors de l’appel';
export const locationLabel = (_id?: string) => LOCATION_TBD_LABEL;
