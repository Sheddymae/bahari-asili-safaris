/**
 * Pricing copy for every public language.
 *
 * Kept in its own module (like `home-landing-i18n.ts` and
 * `excursion-content-i18n.ts`) so the large shared `lib/i18n.ts` dictionary
 * stays untouched and the pricing surface is reviewed in one place.
 *
 * Money itself is formatted by `lib/pricing-2027.ts`; these strings only carry
 * labels and sentences. `{price}`, `{resident}` and `{citizen}` are replaced at
 * render time.
 */

import type { Locale } from '@/lib/i18n';

export interface PricingCopy {
  fromPrice: string;
  perPersonSharing: string;
  perPerson: string;
  priceOnRequest: string;
  notApplicable: string;

  safariPricingTitle: string;
  safariPricingLead: string;
  season: string;
  lowSeason: string;
  highSeason: string;
  guests: string;
  guests2: string;
  guests4: string;
  guests6: string;
  lowSeasonRange: string;
  highSeasonRange: string;
  additionalInfo: string;
  singleSupplement: string;
  eurFourGuestsHigh: string;
  residentCitizensLine: string;
  residentOnRequest: string;

  excursionPricingTitle: string;
  excursionPricingLead: string;
  pricePerPerson: string;
  eurFourGuests: string;
  residentFourGuests: string;
  citizenFourGuests: string;
  pickupIncluded: string;
  duration: string;

  transferPricingTitle: string;
  transferPricingLead: string;
  vehicle: string;
  capacity: string;
  saloon: string;
  minivan: string;
  landCruiser: string;
  saloonCapacity: string;
  minivanCapacity: string;
  landCruiserCapacity: string;
  returnMinivan: string;
  perVehicleNote: string;
  oneWayNote: string;
  privateTransportNote: string;
  meetGreetNote: string;
  jkiaTitle: string;
  jkiaBadge: string;
  jkiaTwoGuests: string;
  jkiaFourGuests: string;
  jkiaIncludes: string;
  jkiaReconfirm: string;

  policiesTitle: string;
  policyLow: string;
  policyHigh: string;
  policyFestive: string;
  policyChildren: string;
  policyUnder3: string;
  policyReturn: string;
  policyUsd: string;
  policyValidity: string;

  noteRoadFromWatamu: string;
  noteFlightsIncluded: string;
  noteLandOnlyNairobi: string;
  noteLandOnlyArusha: string;
  noteStoneTown: string;
  noteLandOnlyEntebbe: string;
  noteLandOnlyUganda: string;
  noteLandOnlyKigali: string;
  noteGorillaPermit: string;
  noteGorillaPermitAndCanoe: string;
}

const en: PricingCopy = {
  fromPrice: 'From {price} per person',
  perPersonSharing: 'per person sharing',
  perPerson: 'per person',
  priceOnRequest: 'On request',
  notApplicable: '—',

  safariPricingTitle: 'Safari Pricing',
  safariPricingLead: 'Prices per person sharing, in USD.',
  season: 'Season',
  lowSeason: 'Low season',
  highSeason: 'High season',
  guests: 'Guests',
  guests2: '2 guests',
  guests4: '4 guests',
  guests6: '6 guests',
  lowSeasonRange: 'January – June',
  highSeasonRange: 'July – December',
  additionalInfo: 'Additional pricing information',
  singleSupplement: 'Single supplement (high season)',
  eurFourGuestsHigh: 'Approx. EUR per person · 4 guests · high season',
  residentCitizensLine:
    'Kenya residents: {resident} · East African citizens: {citizen} per person (4 guests, high season).',
  residentOnRequest: 'Resident rates on request.',

  excursionPricingTitle: 'Excursion Pricing',
  excursionPricingLead: 'Price per person, in USD.',
  pricePerPerson: 'Price per person',
  eurFourGuests: 'Approx. EUR per person · 4 guests',
  residentFourGuests: 'Kenya resident · 4 guests',
  citizenFourGuests: 'East African citizen · 4 guests',
  pickupIncluded: 'Watamu hotel pickup included',
  duration: 'Duration',

  transferPricingTitle: 'Transfer Pricing',
  transferPricingLead: 'Private airport and station transfers, priced per vehicle.',
  vehicle: 'Vehicle',
  capacity: 'Capacity',
  saloon: 'Saloon',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: '1–3 guests',
  minivanCapacity: '4–6 guests',
  landCruiserCapacity: '1–6 guests',
  returnMinivan: 'Return trip · Minivan',
  perVehicleNote: 'Prices are per vehicle, not per person.',
  oneWayNote: 'Prices are one way unless marked as a return.',
  privateTransportNote: 'Private air-conditioned transport.',
  meetGreetNote: 'Meet-and-greet where applicable.',
  jkiaTitle: 'JKIA Fly + Drive',
  jkiaBadge: 'Per person · flight included',
  jkiaTwoGuests: '2 guests',
  jkiaFourGuests: '4 guests',
  jkiaIncludes: 'Nairobi–Malindi domestic flight included, with a private minivan connection.',
  jkiaReconfirm: 'Airline fares must be reconfirmed when quoting — flight prices can change.',

  policiesTitle: 'Prices & Policies',
  policyLow: 'Low season: 1 January – 30 June.',
  policyHigh: 'High season: 1 July – 31 December.',
  policyFestive: 'A festive supplement may apply from 20 December – 5 January.',
  policyChildren: 'Children aged 3–11 sharing with two adults pay 75% of the adult price.',
  policyUnder3: 'Children under 3 travel free.',
  policyReturn: 'Return transfer prices follow the listed return rates.',
  policyUsd: 'Prices are in USD per person sharing unless otherwise specified.',
  policyValidity: 'Prices are for 2027 and subject to change if park fees or supplier rates change.',

  noteRoadFromWatamu: 'Departs from Watamu or Malindi by private 4×4.',
  noteFlightsIncluded: 'Domestic flights named in the itinerary are included in the package price.',
  noteLandOnlyNairobi: 'Land-only departure from Nairobi — international flights are not included.',
  noteLandOnlyArusha: 'Land-only departure from Arusha — international flights are not included.',
  noteStoneTown: 'Land-only from Stone Town, Zanzibar — flights are not included.',
  noteLandOnlyEntebbe: 'Land-only from Entebbe — international flights are not included.',
  noteLandOnlyUganda: 'Land-only package — international flights to Uganda are not included.',
  noteLandOnlyKigali: 'Land-only from Kigali — international flights are not included.',
  noteGorillaPermit: 'Includes one gorilla trekking permit ($800; $600 in April, May and November).',
  noteGorillaPermitAndCanoe: 'Includes the gorilla permit and the Lake Bunyonyi canoe experience.',
};

const it: PricingCopy = {
  fromPrice: 'A partire da {price} a persona',
  perPersonSharing: 'a persona in camera condivisa',
  perPerson: 'a persona',
  priceOnRequest: 'Su richiesta',
  notApplicable: '—',

  safariPricingTitle: 'Prezzi Safari',
  safariPricingLead: 'Prezzi a persona in camera condivisa, in USD.',
  season: 'Stagione',
  lowSeason: 'Bassa stagione',
  highSeason: 'Alta stagione',
  guests: 'Ospiti',
  guests2: '2 ospiti',
  guests4: '4 ospiti',
  guests6: '6 ospiti',
  lowSeasonRange: 'Gennaio – Giugno',
  highSeasonRange: 'Luglio – Dicembre',
  additionalInfo: 'Informazioni aggiuntive sui prezzi',
  singleSupplement: 'Supplemento singola (alta stagione)',
  eurFourGuestsHigh: 'Prezzo indicativo in EUR a persona · 4 ospiti · alta stagione',
  residentCitizensLine:
    'Residenti in Kenya: {resident} · Cittadini dell’Africa Orientale: {citizen} a persona (4 ospiti, alta stagione).',
  residentOnRequest: 'Tariffe residenti su richiesta.',

  excursionPricingTitle: 'Prezzi Escursioni',
  excursionPricingLead: 'Prezzo a persona, in USD.',
  pricePerPerson: 'Prezzo a persona',
  eurFourGuests: 'Prezzo indicativo in EUR a persona · 4 ospiti',
  residentFourGuests: 'Residenti in Kenya · 4 ospiti',
  citizenFourGuests: 'Cittadini dell’Africa Orientale · 4 ospiti',
  pickupIncluded: 'Prelievo dall’hotel a Watamu incluso',
  duration: 'Durata',

  transferPricingTitle: 'Prezzi Trasferimenti',
  transferPricingLead: 'Trasferimenti privati da aeroporto e stazione, con prezzo per veicolo.',
  vehicle: 'Veicolo',
  capacity: 'Capienza',
  saloon: 'Berlina',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: '1–3 ospiti',
  minivanCapacity: '4–6 ospiti',
  landCruiserCapacity: '1–6 ospiti',
  returnMinivan: 'Andata e ritorno · Minivan',
  perVehicleNote: 'I prezzi sono per veicolo, non a persona.',
  oneWayNote: 'I prezzi sono per tratta singola, salvo diversa indicazione.',
  privateTransportNote: 'Trasporto privato con aria condizionata.',
  meetGreetNote: 'Accoglienza con cartello dove previsto.',
  jkiaTitle: 'JKIA Fly + Drive',
  jkiaBadge: 'A persona · volo incluso',
  jkiaTwoGuests: '2 ospiti',
  jkiaFourGuests: '4 ospiti',
  jkiaIncludes: 'Volo interno Nairobi–Malindi incluso, con collegamento privato in minivan.',
  jkiaReconfirm:
    'Le tariffe aeree vanno riconfermate al momento del preventivo: i prezzi dei voli possono cambiare.',

  policiesTitle: 'Prezzi e Politiche',
  policyLow: 'Bassa stagione: 1 gennaio – 30 giugno.',
  policyHigh: 'Alta stagione: 1 luglio – 31 dicembre.',
  policyFestive: 'Un supplemento festivo può essere applicato dal 20 dicembre al 5 gennaio.',
  policyChildren:
    'I bambini da 3 a 11 anni che condividono la camera con due adulti pagano il 75% del prezzo adulto.',
  policyUnder3: 'I bambini sotto i 3 anni viaggiano gratis.',
  policyReturn: 'I prezzi dei trasferimenti di ritorno seguono le tariffe di ritorno indicate.',
  policyUsd: 'I prezzi sono in USD a persona in camera condivisa, salvo diversa indicazione.',
  policyValidity:
    'I prezzi sono validi per il 2027 e possono variare se cambiano le tariffe dei parchi o dei fornitori.',

  noteRoadFromWatamu: 'Partenza da Watamu o Malindi con 4×4 privato.',
  noteFlightsIncluded: 'I voli interni indicati nell’itinerario sono inclusi nel prezzo del pacchetto.',
  noteLandOnlyNairobi: 'Partenza solo terra da Nairobi — i voli internazionali non sono inclusi.',
  noteLandOnlyArusha: 'Partenza solo terra da Arusha — i voli internazionali non sono inclusi.',
  noteStoneTown: 'Solo terra da Stone Town, Zanzibar — i voli non sono inclusi.',
  noteLandOnlyEntebbe: 'Solo terra da Entebbe — i voli internazionali non sono inclusi.',
  noteLandOnlyUganda: 'Pacchetto solo terra — i voli internazionali per l’Uganda non sono inclusi.',
  noteLandOnlyKigali: 'Solo terra da Kigali — i voli internazionali non sono inclusi.',
  noteGorillaPermit: 'Include un permesso per il trekking dei gorilla ($800; $600 ad aprile, maggio e novembre).',
  noteGorillaPermitAndCanoe: 'Include il permesso per i gorilla e l’escursione in canoa sul Lago Bunyonyi.',
};

const fr: PricingCopy = {
  fromPrice: 'À partir de {price} par personne',
  perPersonSharing: 'par personne en chambre partagée',
  perPerson: 'par personne',
  priceOnRequest: 'Sur demande',
  notApplicable: '—',

  safariPricingTitle: 'Tarifs Safari',
  safariPricingLead: 'Prix par personne en chambre partagée, en USD.',
  season: 'Saison',
  lowSeason: 'Basse saison',
  highSeason: 'Haute saison',
  guests: 'Voyageurs',
  guests2: '2 voyageurs',
  guests4: '4 voyageurs',
  guests6: '6 voyageurs',
  lowSeasonRange: 'Janvier – Juin',
  highSeasonRange: 'Juillet – Décembre',
  additionalInfo: 'Informations tarifaires complémentaires',
  singleSupplement: 'Supplément single (haute saison)',
  eurFourGuestsHigh: 'Prix indicatif en EUR par personne · 4 voyageurs · haute saison',
  residentCitizensLine:
    'Résidents du Kenya : {resident} · Citoyens d’Afrique de l’Est : {citizen} par personne (4 voyageurs, haute saison).',
  residentOnRequest: 'Tarifs résidents sur demande.',

  excursionPricingTitle: 'Tarifs Excursions',
  excursionPricingLead: 'Prix par personne, en USD.',
  pricePerPerson: 'Prix par personne',
  eurFourGuests: 'Prix indicatif en EUR par personne · 4 voyageurs',
  residentFourGuests: 'Résidents du Kenya · 4 voyageurs',
  citizenFourGuests: 'Citoyens d’Afrique de l’Est · 4 voyageurs',
  pickupIncluded: 'Prise en charge à l’hôtel à Watamu incluse',
  duration: 'Durée',

  transferPricingTitle: 'Tarifs Transferts',
  transferPricingLead: 'Transferts privés depuis l’aéroport et la gare, prix par véhicule.',
  vehicle: 'Véhicule',
  capacity: 'Capacité',
  saloon: 'Berline',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: '1–3 voyageurs',
  minivanCapacity: '4–6 voyageurs',
  landCruiserCapacity: '1–6 voyageurs',
  returnMinivan: 'Aller-retour · Minivan',
  perVehicleNote: 'Les prix sont par véhicule, non par personne.',
  oneWayNote: 'Les prix sont pour un trajet simple, sauf mention aller-retour.',
  privateTransportNote: 'Transport privé climatisé.',
  meetGreetNote: 'Accueil personnalisé lorsque applicable.',
  jkiaTitle: 'JKIA Fly + Drive',
  jkiaBadge: 'Par personne · vol inclus',
  jkiaTwoGuests: '2 voyageurs',
  jkiaFourGuests: '4 voyageurs',
  jkiaIncludes: 'Vol intérieur Nairobi–Malindi inclus, avec correspondance privée en minivan.',
  jkiaReconfirm:
    'Les tarifs aériens doivent être reconfirmés lors du devis : les prix des vols peuvent changer.',

  policiesTitle: 'Prix et Conditions',
  policyLow: 'Basse saison : 1er janvier – 30 juin.',
  policyHigh: 'Haute saison : 1er juillet – 31 décembre.',
  policyFestive: 'Un supplément festif peut s’appliquer du 20 décembre au 5 janvier.',
  policyChildren:
    'Les enfants de 3 à 11 ans partageant la chambre avec deux adultes paient 75 % du tarif adulte.',
  policyUnder3: 'Les enfants de moins de 3 ans voyagent gratuitement.',
  policyReturn: 'Les prix des transferts retour suivent les tarifs retour indiqués.',
  policyUsd: 'Les prix sont en USD par personne en chambre partagée, sauf indication contraire.',
  policyValidity:
    'Les prix sont valables pour 2027 et peuvent changer si les frais de parc ou les tarifs des fournisseurs évoluent.',

  noteRoadFromWatamu: 'Départ de Watamu ou Malindi en 4×4 privé.',
  noteFlightsIncluded: 'Les vols intérieurs mentionnés dans l’itinéraire sont inclus dans le prix du forfait.',
  noteLandOnlyNairobi: 'Départ terrestre uniquement depuis Nairobi — vols internationaux non inclus.',
  noteLandOnlyArusha: 'Départ terrestre uniquement depuis Arusha — vols internationaux non inclus.',
  noteStoneTown: 'Terrestre uniquement depuis Stone Town, Zanzibar — vols non inclus.',
  noteLandOnlyEntebbe: 'Terrestre uniquement depuis Entebbe — vols internationaux non inclus.',
  noteLandOnlyUganda: 'Forfait terrestre uniquement — vols internationaux vers l’Ouganda non inclus.',
  noteLandOnlyKigali: 'Terrestre uniquement depuis Kigali — vols internationaux non inclus.',
  noteGorillaPermit:
    'Comprend un permis de trekking des gorilles ($800 ; $600 en avril, mai et novembre).',
  noteGorillaPermitAndCanoe:
    'Comprend le permis gorilles et l’expérience en canoë sur le lac Bunyonyi.',
};

const es: PricingCopy = {
  fromPrice: 'Desde {price} por persona',
  perPersonSharing: 'por persona en habitación compartida',
  perPerson: 'por persona',
  priceOnRequest: 'A consultar',
  notApplicable: '—',

  safariPricingTitle: 'Precios de Safari',
  safariPricingLead: 'Precios por persona en habitación compartida, en USD.',
  season: 'Temporada',
  lowSeason: 'Temporada baja',
  highSeason: 'Temporada alta',
  guests: 'Huéspedes',
  guests2: '2 huéspedes',
  guests4: '4 huéspedes',
  guests6: '6 huéspedes',
  lowSeasonRange: 'Enero – Junio',
  highSeasonRange: 'Julio – Diciembre',
  additionalInfo: 'Información adicional sobre precios',
  singleSupplement: 'Suplemento individual (temporada alta)',
  eurFourGuestsHigh: 'Precio aproximado en EUR por persona · 4 huéspedes · temporada alta',
  residentCitizensLine:
    'Residentes en Kenia: {resident} · Ciudadanos de África Oriental: {citizen} por persona (4 huéspedes, temporada alta).',
  residentOnRequest: 'Tarifas para residentes a consultar.',

  excursionPricingTitle: 'Precios de Excursiones',
  excursionPricingLead: 'Precio por persona, en USD.',
  pricePerPerson: 'Precio por persona',
  eurFourGuests: 'Precio aproximado en EUR por persona · 4 huéspedes',
  residentFourGuests: 'Residentes en Kenia · 4 huéspedes',
  citizenFourGuests: 'Ciudadanos de África Oriental · 4 huéspedes',
  pickupIncluded: 'Recogida en el hotel de Watamu incluida',
  duration: 'Duración',

  transferPricingTitle: 'Precios de Traslados',
  transferPricingLead: 'Traslados privados de aeropuerto y estación, con precio por vehículo.',
  vehicle: 'Vehículo',
  capacity: 'Capacidad',
  saloon: 'Berlina',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: '1–3 huéspedes',
  minivanCapacity: '4–6 huéspedes',
  landCruiserCapacity: '1–6 huéspedes',
  returnMinivan: 'Ida y vuelta · Minivan',
  perVehicleNote: 'Los precios son por vehículo, no por persona.',
  oneWayNote: 'Los precios son por trayecto sencillo, salvo que se indique ida y vuelta.',
  privateTransportNote: 'Transporte privado con aire acondicionado.',
  meetGreetNote: 'Recepción personalizada cuando corresponda.',
  jkiaTitle: 'JKIA Fly + Drive',
  jkiaBadge: 'Por persona · vuelo incluido',
  jkiaTwoGuests: '2 huéspedes',
  jkiaFourGuests: '4 huéspedes',
  jkiaIncludes: 'Vuelo interno Nairobi–Malindi incluido, con conexión privada en minivan.',
  jkiaReconfirm:
    'Las tarifas aéreas deben reconfirmarse al cotizar: los precios de los vuelos pueden cambiar.',

  policiesTitle: 'Precios y Condiciones',
  policyLow: 'Temporada baja: 1 de enero – 30 de junio.',
  policyHigh: 'Temporada alta: 1 de julio – 31 de diciembre.',
  policyFestive: 'Puede aplicarse un suplemento festivo del 20 de diciembre al 5 de enero.',
  policyChildren:
    'Los niños de 3 a 11 años que compartan habitación con dos adultos pagan el 75% de la tarifa de adulto.',
  policyUnder3: 'Los menores de 3 años viajan gratis.',
  policyReturn: 'Los precios de los traslados de vuelta siguen las tarifas de vuelta indicadas.',
  policyUsd: 'Los precios son en USD por persona en habitación compartida, salvo indicación contraria.',
  policyValidity:
    'Los precios son para 2027 y pueden cambiar si cambian las tarifas de los parques o de los proveedores.',

  noteRoadFromWatamu: 'Salida desde Watamu o Malindi en 4×4 privado.',
  noteFlightsIncluded: 'Los vuelos internos indicados en el itinerario están incluidos en el precio del paquete.',
  noteLandOnlyNairobi: 'Salida solo terrestre desde Nairobi — vuelos internacionales no incluidos.',
  noteLandOnlyArusha: 'Salida solo terrestre desde Arusha — vuelos internacionales no incluidos.',
  noteStoneTown: 'Solo terrestre desde Stone Town, Zanzíbar — vuelos no incluidos.',
  noteLandOnlyEntebbe: 'Solo terrestre desde Entebbe — vuelos internacionales no incluidos.',
  noteLandOnlyUganda: 'Paquete solo terrestre — vuelos internacionales a Uganda no incluidos.',
  noteLandOnlyKigali: 'Solo terrestre desde Kigali — vuelos internacionales no incluidos.',
  noteGorillaPermit:
    'Incluye un permiso de trekking de gorilas ($800; $600 en abril, mayo y noviembre).',
  noteGorillaPermitAndCanoe: 'Incluye el permiso de gorilas y la experiencia en canoa en el lago Bunyonyi.',
};

const de: PricingCopy = {
  fromPrice: 'Ab {price} pro Person',
  perPersonSharing: 'pro Person im geteilten Zimmer',
  perPerson: 'pro Person',
  priceOnRequest: 'Auf Anfrage',
  notApplicable: '—',

  safariPricingTitle: 'Safari-Preise',
  safariPricingLead: 'Preise pro Person im geteilten Zimmer, in USD.',
  season: 'Saison',
  lowSeason: 'Nebensaison',
  highSeason: 'Hochsaison',
  guests: 'Gäste',
  guests2: '2 Gäste',
  guests4: '4 Gäste',
  guests6: '6 Gäste',
  lowSeasonRange: 'Januar – Juni',
  highSeasonRange: 'Juli – Dezember',
  additionalInfo: 'Zusätzliche Preisinformationen',
  singleSupplement: 'Einzelzimmerzuschlag (Hochsaison)',
  eurFourGuestsHigh: 'Ungefährer EUR-Preis pro Person · 4 Gäste · Hochsaison',
  residentCitizensLine:
    'Einwohner Kenias: {resident} · Bürger Ostafrikas: {citizen} pro Person (4 Gäste, Hochsaison).',
  residentOnRequest: 'Einwohnertarife auf Anfrage.',

  excursionPricingTitle: 'Ausflug-Preise',
  excursionPricingLead: 'Preis pro Person, in USD.',
  pricePerPerson: 'Preis pro Person',
  eurFourGuests: 'Ungefährer EUR-Preis pro Person · 4 Gäste',
  residentFourGuests: 'Einwohner Kenias · 4 Gäste',
  citizenFourGuests: 'Bürger Ostafrikas · 4 Gäste',
  pickupIncluded: 'Hotelabholung in Watamu inklusive',
  duration: 'Dauer',

  transferPricingTitle: 'Transfer-Preise',
  transferPricingLead: 'Private Flughafen- und Bahnhofstransfers, Preis pro Fahrzeug.',
  vehicle: 'Fahrzeug',
  capacity: 'Kapazität',
  saloon: 'Limousine',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: '1–3 Gäste',
  minivanCapacity: '4–6 Gäste',
  landCruiserCapacity: '1–6 Gäste',
  returnMinivan: 'Hin- und Rückfahrt · Minivan',
  perVehicleNote: 'Die Preise gelten pro Fahrzeug, nicht pro Person.',
  oneWayNote: 'Die Preise gelten für eine einfache Fahrt, sofern nicht als Rückfahrt gekennzeichnet.',
  privateTransportNote: 'Privater Transport mit Klimaanlage.',
  meetGreetNote: 'Persönlicher Empfang, wo verfügbar.',
  jkiaTitle: 'JKIA Fly + Drive',
  jkiaBadge: 'Pro Person · Flug inklusive',
  jkiaTwoGuests: '2 Gäste',
  jkiaFourGuests: '4 Gäste',
  jkiaIncludes: 'Inlandsflug Nairobi–Malindi inklusive, mit privater Minivan-Verbindung.',
  jkiaReconfirm:
    'Flugpreise müssen bei der Angebotserstellung erneut bestätigt werden — sie können sich ändern.',

  policiesTitle: 'Preise & Bedingungen',
  policyLow: 'Nebensaison: 1. Januar – 30. Juni.',
  policyHigh: 'Hochsaison: 1. Juli – 31. Dezember.',
  policyFestive: 'Vom 20. Dezember bis 5. Januar kann ein Feiertagszuschlag anfallen.',
  policyChildren:
    'Kinder von 3 bis 11 Jahren im Zimmer mit zwei Erwachsenen zahlen 75 % des Erwachsenenpreises.',
  policyUnder3: 'Kinder unter 3 Jahren reisen kostenlos.',
  policyReturn: 'Preise für Rücktransfers entsprechen den angegebenen Rückfahrtarifen.',
  policyUsd: 'Preise in USD pro Person im geteilten Zimmer, sofern nicht anders angegeben.',
  policyValidity:
    'Die Preise gelten für 2027 und können sich ändern, wenn sich Parkgebühren oder Anbietertarife ändern.',

  noteRoadFromWatamu: 'Abfahrt von Watamu oder Malindi im privaten 4×4.',
  noteFlightsIncluded: 'Die im Reiseverlauf genannten Inlandsflüge sind im Paketpreis enthalten.',
  noteLandOnlyNairobi: 'Nur Landweg ab Nairobi — internationale Flüge nicht inklusive.',
  noteLandOnlyArusha: 'Nur Landweg ab Arusha — internationale Flüge nicht inklusive.',
  noteStoneTown: 'Nur Landweg ab Stone Town, Sansibar — Flüge nicht inklusive.',
  noteLandOnlyEntebbe: 'Nur Landweg ab Entebbe — internationale Flüge nicht inklusive.',
  noteLandOnlyUganda: 'Nur-Land-Paket — internationale Flüge nach Uganda nicht inklusive.',
  noteLandOnlyKigali: 'Nur Landweg ab Kigali — internationale Flüge nicht inklusive.',
  noteGorillaPermit:
    'Enthält eine Gorilla-Trekking-Genehmigung ($800; $600 im April, Mai und November).',
  noteGorillaPermitAndCanoe:
    'Enthält die Gorilla-Genehmigung und die Kanutour auf dem Lake Bunyonyi.',
};

const ar: PricingCopy = {
  fromPrice: 'ابتداءً من {price} للشخص',
  perPersonSharing: 'للشخص في غرفة مشتركة',
  perPerson: 'للشخص',
  priceOnRequest: 'حسب الطلب',
  notApplicable: '—',

  safariPricingTitle: 'أسعار الرحلات',
  safariPricingLead: 'الأسعار للشخص في غرفة مشتركة، بالدولار الأمريكي.',
  season: 'الموسم',
  lowSeason: 'الموسم المنخفض',
  highSeason: 'الموسم المرتفع',
  guests: 'الضيوف',
  guests2: 'ضيفان',
  guests4: '4 ضيوف',
  guests6: '6 ضيوف',
  lowSeasonRange: 'يناير – يونيو',
  highSeasonRange: 'يوليو – ديسمبر',
  additionalInfo: 'معلومات إضافية عن الأسعار',
  singleSupplement: 'ملحق الغرفة الفردية (الموسم المرتفع)',
  eurFourGuestsHigh: 'سعر تقريبي باليورو للشخص · 4 ضيوف · الموسم المرتفع',
  residentCitizensLine:
    'المقيمون في كينيا: {resident} · مواطنو شرق أفريقيا: {citizen} للشخص (4 ضيوف، الموسم المرتفع).',
  residentOnRequest: 'أسعار المقيمين حسب الطلب.',

  excursionPricingTitle: 'أسعار الرحلات القصيرة',
  excursionPricingLead: 'السعر للشخص، بالدولار الأمريكي.',
  pricePerPerson: 'السعر للشخص',
  eurFourGuests: 'سعر تقريبي باليورو للشخص · 4 ضيوف',
  residentFourGuests: 'المقيمون في كينيا · 4 ضيوف',
  citizenFourGuests: 'مواطنو شرق أفريقيا · 4 ضيوف',
  pickupIncluded: 'يشمل النقل من الفندق في واتامو',
  duration: 'المدة',

  transferPricingTitle: 'أسعار النقل',
  transferPricingLead: 'نقل خاص من المطار والمحطة، بسعر لكل مركبة.',
  vehicle: 'المركبة',
  capacity: 'السعة',
  saloon: 'سيدان',
  minivan: 'ميني فان',
  landCruiser: 'لاند كروزر',
  saloonCapacity: '1–3 ضيوف',
  minivanCapacity: '4–6 ضيوف',
  landCruiserCapacity: '1–6 ضيوف',
  returnMinivan: 'ذهاب وإياب · ميني فان',
  perVehicleNote: 'الأسعار لكل مركبة، وليست للشخص.',
  oneWayNote: 'الأسعار لاتجاه واحد ما لم تُحدد كذهاب وإياب.',
  privateTransportNote: 'نقل خاص مكيّف.',
  meetGreetNote: 'استقبال شخصي حيث يتوفر.',
  jkiaTitle: 'JKIA الطيران + القيادة',
  jkiaBadge: 'للشخص · يشمل الطيران',
  jkiaTwoGuests: 'ضيفان',
  jkiaFourGuests: '4 ضيوف',
  jkiaIncludes: 'يشمل رحلة داخلية من نيروبي إلى ماليندي، مع نقل خاص بميني فان.',
  jkiaReconfirm: 'يجب إعادة تأكيد أسعار الطيران عند إعداد العرض — قد تتغير أسعار الرحلات.',

  policiesTitle: 'الأسعار والسياسات',
  policyLow: 'الموسم المنخفض: 1 يناير – 30 يونيو.',
  policyHigh: 'الموسم المرتفع: 1 يوليو – 31 ديسمبر.',
  policyFestive: 'قد يُطبق ملحق الأعياد من 20 ديسمبر إلى 5 يناير.',
  policyChildren: 'الأطفال من 3 إلى 11 عامًا في غرفة مع بالغين اثنين يدفعون 75% من سعر البالغ.',
  policyUnder3: 'الأطفال دون 3 سنوات يسافرون مجانًا.',
  policyReturn: 'تتبع أسعار نقل العودة الأسعار المعلنة للعودة.',
  policyUsd: 'الأسعار بالدولار الأمريكي للشخص في غرفة مشتركة ما لم يُذكر خلاف ذلك.',
  policyValidity: 'الأسعار لعام 2027 وقد تتغير إذا تغيرت رسوم المتنزهات أو أسعار الموردين.',

  noteRoadFromWatamu: 'الانطلاق من واتامو أو ماليندي بسيارة دفع رباعي خاصة.',
  noteFlightsIncluded: 'الرحلات الداخلية المذكورة في البرنامج مشمولة في سعر الباقة.',
  noteLandOnlyNairobi: 'انطلاق بري فقط من نيروبي — الرحلات الدولية غير مشمولة.',
  noteLandOnlyArusha: 'انطلاق بري فقط من أروشا — الرحلات الدولية غير مشمولة.',
  noteStoneTown: 'بري فقط من ستون تاون، زنجبار — الرحلات غير مشمولة.',
  noteLandOnlyEntebbe: 'بري فقط من عنتيبي — الرحلات الدولية غير مشمولة.',
  noteLandOnlyUganda: 'باقة برية فقط — الرحلات الدولية إلى أوغندا غير مشمولة.',
  noteLandOnlyKigali: 'بري فقط من كيغالي — الرحلات الدولية غير مشمولة.',
  noteGorillaPermit: 'يشمل تصريحًا واحدًا لرحلة الغوريلا ($800؛ $600 في أبريل ومايو ونوفمبر).',
  noteGorillaPermitAndCanoe: 'يشمل تصريح الغوريلا وتجربة التجديف في بحيرة بونيوني.',
};

const zh: PricingCopy = {
  fromPrice: '每人 {price} 起',
  perPersonSharing: '每人（双人共享）',
  perPerson: '每人',
  priceOnRequest: '请咨询',
  notApplicable: '—',

  safariPricingTitle: '游猎价格',
  safariPricingLead: '价格为每人共享房价，以美元计。',
  season: '季节',
  lowSeason: '淡季',
  highSeason: '旺季',
  guests: '客人',
  guests2: '2 位客人',
  guests4: '4 位客人',
  guests6: '6 位客人',
  lowSeasonRange: '1 月 – 6 月',
  highSeasonRange: '7 月 – 12 月',
  additionalInfo: '其他价格信息',
  singleSupplement: '单房差（旺季）',
  eurFourGuestsHigh: '每人约合欧元 · 4 位客人 · 旺季',
  residentCitizensLine:
    '肯尼亚居民：{resident} · 东非公民：{citizen} 每人（4 位客人，旺季）。',
  residentOnRequest: '居民价格请咨询。',

  excursionPricingTitle: '短途游价格',
  excursionPricingLead: '每人价格，以美元计。',
  pricePerPerson: '每人价格',
  eurFourGuests: '每人约合欧元 · 4 位客人',
  residentFourGuests: '肯尼亚居民 · 4 位客人',
  citizenFourGuests: '东非公民 · 4 位客人',
  pickupIncluded: '含瓦塔穆酒店接送',
  duration: '时长',

  transferPricingTitle: '接送价格',
  transferPricingLead: '机场与车站私人接送，按车辆计价。',
  vehicle: '车型',
  capacity: '载客量',
  saloon: '轿车',
  minivan: '商务车',
  landCruiser: '兰德酷路泽',
  saloonCapacity: '1–3 位客人',
  minivanCapacity: '4–6 位客人',
  landCruiserCapacity: '1–6 位客人',
  returnMinivan: '往返 · 商务车',
  perVehicleNote: '价格为每辆车，而非每人。',
  oneWayNote: '除标注往返外，价格均为单程。',
  privateTransportNote: '私人空调交通。',
  meetGreetNote: '适用时提供接机迎接服务。',
  jkiaTitle: 'JKIA 飞行 + 接送',
  jkiaBadge: '每人 · 含机票',
  jkiaTwoGuests: '2 位客人',
  jkiaFourGuests: '4 位客人',
  jkiaIncludes: '含内罗毕至马林迪国内航班，并提供私人商务车接驳。',
  jkiaReconfirm: '报价时须再次确认机票价格——航班价格可能变动。',

  policiesTitle: '价格与条款',
  policyLow: '淡季：1 月 1 日 – 6 月 30 日。',
  policyHigh: '旺季：7 月 1 日 – 12 月 31 日。',
  policyFestive: '12 月 20 日至 1 月 5 日可能收取节日附加费。',
  policyChildren: '3–11 岁儿童与两位成人同住，按成人价格的 75% 收费。',
  policyUnder3: '3 岁以下儿童免费。',
  policyReturn: '回程接送价格按所列回程价格执行。',
  policyUsd: '除另有说明外，价格为每人共享房价，以美元计。',
  policyValidity: '价格为 2027 年价格，如园区费用或供应商价格变动则可能调整。',

  noteRoadFromWatamu: '从瓦塔穆或马林迪乘私人四驱车出发。',
  noteFlightsIncluded: '行程中列明的国内航班已包含在套餐价格内。',
  noteLandOnlyNairobi: '内罗毕陆地出发——不含国际航班。',
  noteLandOnlyArusha: '阿鲁沙陆地出发——不含国际航班。',
  noteStoneTown: '桑给巴尔石头城陆地出发——不含航班。',
  noteLandOnlyEntebbe: '恩德培陆地出发——不含国际航班。',
  noteLandOnlyUganda: '陆地套餐——不含前往乌干达的国际航班。',
  noteLandOnlyKigali: '基加利陆地出发——不含国际航班。',
  noteGorillaPermit: '含一份大猩猩徒步许可证（$800；4 月、5 月和 11 月为 $600）。',
  noteGorillaPermitAndCanoe: '含大猩猩许可证以及布尼奥尼湖独木舟体验。',
};

const sw: PricingCopy = {
  fromPrice: 'Kuanzia {price} kwa mtu',
  perPersonSharing: 'kwa mtu kwa chumba kilichoshirikiwa',
  perPerson: 'kwa mtu',
  priceOnRequest: 'Kwa ombi',
  notApplicable: '—',

  safariPricingTitle: 'Bei za Safari',
  safariPricingLead: 'Bei kwa mtu kwa chumba kilichoshirikiwa, kwa USD.',
  season: 'Msimu',
  lowSeason: 'Msimu wa chini',
  highSeason: 'Msimu wa juu',
  guests: 'Wageni',
  guests2: 'Wageni 2',
  guests4: 'Wageni 4',
  guests6: 'Wageni 6',
  lowSeasonRange: 'Januari – Juni',
  highSeasonRange: 'Julai – Desemba',
  additionalInfo: 'Taarifa za ziada za bei',
  singleSupplement: 'Ongezeko la chumba kimoja (msimu wa juu)',
  eurFourGuestsHigh: 'Bei takriban ya EUR kwa mtu · wageni 4 · msimu wa juu',
  residentCitizensLine:
    'Wakazi wa Kenya: {resident} · Raia wa Afrika Mashariki: {citizen} kwa mtu (wageni 4, msimu wa juu).',
  residentOnRequest: 'Bei za wakazi kwa ombi.',

  excursionPricingTitle: 'Bei za Matembezi',
  excursionPricingLead: 'Bei kwa mtu, kwa USD.',
  pricePerPerson: 'Bei kwa mtu',
  eurFourGuests: 'Bei takriban ya EUR kwa mtu · wageni 4',
  residentFourGuests: 'Wakazi wa Kenya · wageni 4',
  citizenFourGuests: 'Raia wa Afrika Mashariki · wageni 4',
  pickupIncluded: 'Unachukuliwa hotelini Watamu',
  duration: 'Muda',

  transferPricingTitle: 'Bei za Usafiri',
  transferPricingLead: 'Usafiri wa kibinafsi kutoka uwanja wa ndege na stesheni, bei kwa gari.',
  vehicle: 'Gari',
  capacity: 'Uwezo',
  saloon: 'Saloon',
  minivan: 'Minivan',
  landCruiser: 'Land Cruiser',
  saloonCapacity: 'Wageni 1–3',
  minivanCapacity: 'Wageni 4–6',
  landCruiserCapacity: 'Wageni 1–6',
  returnMinivan: 'Kwenda na kurudi · Minivan',
  perVehicleNote: 'Bei ni kwa gari, si kwa mtu.',
  oneWayNote: 'Bei ni kwa safari moja isipokuwa imeelezwa kwenda na kurudi.',
  privateTransportNote: 'Usafiri wa kibinafsi wenye kiyoyozi.',
  meetGreetNote: 'Mapokezi ya kibinafsi inapowezekana.',
  jkiaTitle: 'JKIA Ndege + Gari',
  jkiaBadge: 'Kwa mtu · ndege imejumuishwa',
  jkiaTwoGuests: 'Wageni 2',
  jkiaFourGuests: 'Wageni 4',
  jkiaIncludes: 'Ndege ya ndani Nairobi–Malindi imejumuishwa, pamoja na minivan ya kibinafsi.',
  jkiaReconfirm: 'Nauli za ndege zinapaswa kuthibitishwa tena wakati wa kutolea bei — zinaweza kubadilika.',

  policiesTitle: 'Bei na Masharti',
  policyLow: 'Msimu wa chini: 1 Januari – 30 Juni.',
  policyHigh: 'Msimu wa juu: 1 Julai – 31 Desemba.',
  policyFestive: 'Ongezeko la sikukuu linaweza kutumika kuanzia 20 Desemba – 5 Januari.',
  policyChildren:
    'Watoto wenye umri wa miaka 3–11 wanaoshiriki chumba na watu wazima wawili wanalipa 75% ya bei ya mtu mzima.',
  policyUnder3: 'Watoto chini ya miaka 3 wanasafiri bure.',
  policyReturn: 'Bei za usafiri wa kurudi zinafuata viwango vilivyoorodheshwa.',
  policyUsd: 'Bei ni kwa USD kwa mtu kwa chumba kilichoshirikiwa isipokuwa imeelezwa vinginevyo.',
  policyValidity: 'Bei ni za 2027 na zinaweza kubadilika ikiwa ada za mbuga au bei za wasambazaji zitabadilika.',

  noteRoadFromWatamu: 'Inaondoka Watamu au Malindi kwa 4×4 ya kibinafsi.',
  noteFlightsIncluded: 'Ndege za ndani zilizotajwa kwenye ratiba zimejumuishwa kwenye bei ya kifurushi.',
  noteLandOnlyNairobi: 'Safari ya ardhini kutoka Nairobi — ndege za kimataifa hazijumuishwa.',
  noteLandOnlyArusha: 'Safari ya ardhini kutoka Arusha — ndege za kimataifa hazijumuishwa.',
  noteStoneTown: 'Ardhini kutoka Stone Town, Zanzibar — ndege hazijumuishwa.',
  noteLandOnlyEntebbe: 'Ardhini kutoka Entebbe — ndege za kimataifa hazijumuishwa.',
  noteLandOnlyUganda: 'Kifurushi cha ardhini — ndege za kimataifa kuelekea Uganda hazijumuishwa.',
  noteLandOnlyKigali: 'Ardhini kutoka Kigali — ndege za kimataifa hazijumuishwa.',
  noteGorillaPermit: 'Inajumuisha kibali kimoja cha kumtembelea gorila ($800; $600 Aprili, Mei na Novemba).',
  noteGorillaPermitAndCanoe: 'Inajumuisha kibali cha gorila na uzoefu wa mtumbwi ziwa Bunyonyi.',
};

export const pricingCopy: Record<Locale, PricingCopy> = { en, it, fr, es, de, ar, zh, sw };

export function getPricingCopy(locale: string): PricingCopy {
  return pricingCopy[(locale as Locale) in pricingCopy ? (locale as Locale) : 'en'];
}

/** Replace `{token}` placeholders. */
export function withTokens(template: string, tokens: Record<string, string>): string {
  return Object.entries(tokens).reduce(
    (out, [key, value]) => out.split(`{${key}}`).join(value),
    template,
  );
}

export const PACKAGE_NOTE_COPY: Record<string, keyof PricingCopy> = {
  roadFromWatamu: 'noteRoadFromWatamu',
  flightsIncluded: 'noteFlightsIncluded',
  landOnlyNairobi: 'noteLandOnlyNairobi',
  landOnlyArusha: 'noteLandOnlyArusha',
  stoneTown: 'noteStoneTown',
  landOnlyEntebbe: 'noteLandOnlyEntebbe',
  landOnlyUganda: 'noteLandOnlyUganda',
  landOnlyKigali: 'noteLandOnlyKigali',
  gorillaPermit: 'noteGorillaPermit',
  gorillaPermitAndCanoe: 'noteGorillaPermitAndCanoe',
};
