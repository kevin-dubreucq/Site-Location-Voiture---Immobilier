import { Agency } from '../types';

export const AGENCIES: Agency[] = [
  {
    id: 'lsia-airport',
    name: 'Los Santos - Aéroport International (LSIA)',
    city: 'Los Santos',
    type: 'Aéroport LSIA',
    address: 'Terminal Principal VIP - Exceptionalists Way, LSIA',
    phone: '555-0142 (Radio / Dispatcheur)',
    hours: '24h/24 - 7j/7 avec voiturier LS Customs',
    availableVehicles: 32,
    badge: 'Hub Principal LS'
  },
  {
    id: 'legion-square',
    name: 'Los Santos - Legion Square & Maze Bank',
    city: 'Los Santos',
    type: 'Centre-ville',
    address: 'Esplanade Sud, Pillbox Hill / San Andreas Ave',
    phone: '555-0199 (Garage Central)',
    hours: '08:00 - 02:00 (7j/7)',
    availableVehicles: 24,
    badge: 'Zone VIP Finance'
  },
  {
    id: 'vinewood-hills',
    name: 'Vinewood Hills - Boulevard & Casino',
    city: 'Los Santos',
    type: 'Vinewood',
    address: 'Vinewood Park Drive, face au Diamond Casino',
    phone: '555-0184 (Conciergerie Prestige)',
    hours: '24h/24 (Accès Valet)',
    availableVehicles: 18,
    badge: 'Showroom Supercars'
  },
  {
    id: 'del-perro-pier',
    name: 'Del Perro - Marina & Bord de Mer',
    city: 'Los Santos',
    type: 'Centre-ville',
    address: 'Red Desert Ave & Del Perro Boulevard',
    phone: '555-0128 (Comptoir Plage)',
    hours: '08:00 - 23:00 (7j/7)',
    availableVehicles: 16
  },
  {
    id: 'sandy-shores',
    name: 'Sandy Shores - Aérodrome & Désert',
    city: 'Blaine County',
    type: 'Désert / Comté',
    address: 'Marina Drive, hangar ouest de l’Aérodrome',
    phone: '555-0163 (Garage Tout-Terrain)',
    hours: '07:00 - 21:00 (7j/7)',
    availableVehicles: 12,
    badge: 'Spécial 4x4 & Buggies'
  },
  {
    id: 'paleto-bay',
    name: 'Paleto Bay - Grand Concessionnaire Nord',
    city: 'Blaine County',
    type: 'Désert / Comté',
    address: 'Route 68 & Paleto Boulevard, 98224 Paleto',
    phone: '555-0177 (Dépôt Nord)',
    hours: '08:00 - 20:00 (7j/7)',
    availableVehicles: 10
  }
];
