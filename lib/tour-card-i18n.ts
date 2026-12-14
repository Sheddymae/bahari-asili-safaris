/**
 * Copy that belongs to the package cards and the new home sections only.
 *
 * Kept in its own module (like `pricing-i18n.ts` and `home-landing-i18n.ts`) so
 * the shared `lib/i18n.ts` dictionary stays untouched. English is the base;
 * each locale overrides only the strings it needs, and anything missing falls
 * back to English rather than rendering a blank label.
 */

export interface TourCardI18n {
  /** Card badge for packages flagged as popular in the catalogue. */
  popular: string;
  featured: string;
  /** Accessible labels for the save (wishlist) button. `{title}` is replaced. */
  save: string;
  saved: string;
  explore: string;
  easy: string;
  moderate: string;
  active: string;
  privateTour: string;
  /** Minimum age chip. `{age}` is replaced with the catalogue value. */
  minimumAge: string;
  travelTo: string;
  destinationsKicker: string;
  destinationsTitle: string;
  destinationsBody: string;
  allDestinations: string;
  /** Country filter above the safari catalogue. */
  allCountries: string;
  countryFilterLabel: string;
  countries: Record<'Kenya' | 'Tanzania' | 'Uganda' | 'Rwanda', string>;
  otherCountry: string;
  readyTitle: string;
  readyBody: string;
  exploreKicker: string;
  exploreTitle: string;
  railPrev: string;
  railNext: string;
}

const en: TourCardI18n = {
  popular: 'Popular',
  featured: 'Featured',
  save: 'Save {title} to your wishlist',
  saved: 'Remove {title} from your wishlist',
  explore: 'Explore',
  easy: 'Easy',
  moderate: 'Moderate',
  active: 'Active',
  privateTour: 'Private',
  minimumAge: '{age}+',
  travelTo: 'Travel to',
  destinationsKicker: 'Destinations',
  destinationsTitle: 'Where will you go next?',
  destinationsBody:
    'Six regions we know intimately, from the red dust of Tsavo to the high forests of Mount Kenya.',
  allDestinations: 'All destinations',
  allCountries: 'All',
  countryFilterLabel: 'Filter safaris by country',
  countries: { Kenya: 'Kenya', Tanzania: 'Tanzania', Uganda: 'Uganda', Rwanda: 'Rwanda' },
  otherCountry: 'More safaris',
  readyTitle: 'Ready for more?',
  readyBody: 'Compare every region, season and park before you choose.',
  exploreKicker: 'Explore',
  exploreTitle: 'Start with the pages that matter',
  railPrev: 'Previous cards',
  railNext: 'Next cards',
};

const overrides: Record<string, Partial<TourCardI18n>> = {
  it: {
    popular: 'Popolare',
    featured: 'In evidenza',
    save: 'Salva {title} nei preferiti',
    saved: 'Rimuovi {title} dai preferiti',
    explore: 'Esplora',
    easy: 'Facile',
    moderate: 'Moderato',
    active: 'Attivo',
    privateTour: 'Privato',
    travelTo: 'Viaggia verso',
    destinationsKicker: 'Destinazioni',
    destinationsTitle: 'Dove andrai adesso?',
    destinationsBody:
      'Sei regioni che conosciamo bene, dalla polvere rossa dello Tsavo alle foreste del Monte Kenya.',
    allDestinations: 'Tutte le destinazioni',
    allCountries: 'Tutti',
    countryFilterLabel: 'Filtra i safari per paese',
    countries: { Kenya: 'Kenya', Tanzania: 'Tanzania', Uganda: 'Uganda', Rwanda: 'Ruanda' },
    otherCountry: 'Altri safari',
    readyTitle: 'Vuoi di più?',
    readyBody: 'Confronta regioni, stagioni e parchi prima di scegliere.',
    exploreKicker: 'Esplora',
    exploreTitle: 'Inizia dalle pagine che contano',
    railPrev: 'Schede precedenti',
    railNext: 'Schede successive',
  },
  fr: {
    popular: 'Populaire',
    featured: 'À la une',
    save: 'Enregistrer {title} dans vos favoris',
    saved: 'Retirer {title} de vos favoris',
    explore: 'Explorer',
    easy: 'Facile',
    moderate: 'Modéré',
    active: 'Actif',
    privateTour: 'Privé',
    travelTo: 'Voyagez vers',
    destinationsKicker: 'Destinations',
    destinationsTitle: 'Où irez-vous ensuite ?',
    destinationsBody:
      'Six régions que nous connaissons bien, de la poussière rouge du Tsavo aux forêts du mont Kenya.',
    allDestinations: 'Toutes les destinations',
    allCountries: 'Tous',
    countryFilterLabel: 'Filtrer les safaris par pays',
    countries: { Kenya: 'Kenya', Tanzania: 'Tanzanie', Uganda: 'Ouganda', Rwanda: 'Rwanda' },
    otherCountry: 'Autres safaris',
    readyTitle: 'Envie de plus ?',
    readyBody: 'Comparez régions, saisons et parcs avant de choisir.',
    exploreKicker: 'Explorer',
    exploreTitle: 'Commencez par les pages essentielles',
    railPrev: 'Cartes précédentes',
    railNext: 'Cartes suivantes',
  },
  es: {
    popular: 'Popular',
    featured: 'Destacado',
    save: 'Guardar {title} en tus favoritos',
    saved: 'Quitar {title} de tus favoritos',
    explore: 'Explorar',
    easy: 'Fácil',
    moderate: 'Moderado',
    active: 'Activo',
    privateTour: 'Privado',
    travelTo: 'Viaja a',
    destinationsKicker: 'Destinos',
    destinationsTitle: '¿Adónde irás ahora?',
    destinationsBody:
      'Seis regiones que conocemos bien, del polvo rojo de Tsavo a los bosques del Monte Kenia.',
    allDestinations: 'Todos los destinos',
    allCountries: 'Todos',
    countryFilterLabel: 'Filtrar safaris por país',
    countries: { Kenya: 'Kenia', Tanzania: 'Tanzania', Uganda: 'Uganda', Rwanda: 'Ruanda' },
    otherCountry: 'Más safaris',
    readyTitle: '¿Quieres más?',
    readyBody: 'Compara regiones, estaciones y parques antes de elegir.',
    exploreKicker: 'Explora',
    exploreTitle: 'Empieza por las páginas clave',
    railPrev: 'Tarjetas anteriores',
    railNext: 'Tarjetas siguientes',
  },
  de: {
    popular: 'Beliebt',
    featured: 'Empfohlen',
    save: '{title} merken',
    saved: '{title} entfernen',
    explore: 'Entdecken',
    easy: 'Leicht',
    moderate: 'Mittel',
    active: 'Aktiv',
    privateTour: 'Privat',
    travelTo: 'Reise nach',
    destinationsKicker: 'Reiseziele',
    destinationsTitle: 'Wohin geht es als Nächstes?',
    destinationsBody:
      'Sechs Regionen, die wir gut kennen, vom roten Staub des Tsavo bis zu den Wäldern des Mount Kenya.',
    allDestinations: 'Alle Reiseziele',
    allCountries: 'Alle',
    countryFilterLabel: 'Safaris nach Land filtern',
    countries: { Kenya: 'Kenia', Tanzania: 'Tansania', Uganda: 'Uganda', Rwanda: 'Ruanda' },
    otherCountry: 'Weitere Safaris',
    readyTitle: 'Lust auf mehr?',
    readyBody: 'Vergleiche Regionen, Jahreszeiten und Parks, bevor du wählst.',
    exploreKicker: 'Entdecken',
    exploreTitle: 'Starte mit den wichtigsten Seiten',
    railPrev: 'Vorherige Karten',
    railNext: 'Nächste Karten',
  },
  ar: {
    popular: 'شائع',
    featured: 'مميز',
    save: 'احفظ {title} في قائمتك',
    saved: 'أزل {title} من قائمتك',
    explore: 'استكشف',
    easy: 'سهل',
    moderate: 'متوسط',
    active: 'نشط',
    privateTour: 'خاص',
    travelTo: 'سافر إلى',
    destinationsKicker: 'الوجهات',
    destinationsTitle: 'إلى أين ستذهب بعد ذلك؟',
    destinationsBody: 'ست مناطق نعرفها جيدًا، من غبار تسافو الأحمر إلى غابات جبل كينيا.',
    allDestinations: 'كل الوجهات',
    allCountries: 'الكل',
    countryFilterLabel: 'تصفية رحلات السفاري حسب الدولة',
    countries: { Kenya: 'كينيا', Tanzania: 'تنزانيا', Uganda: 'أوغندا', Rwanda: 'رواندا' },
    otherCountry: 'رحلات سفاري أخرى',
    readyTitle: 'تريد المزيد؟',
    readyBody: 'قارن بين المناطق والمواسم والحدائق قبل الاختيار.',
    exploreKicker: 'استكشف',
    exploreTitle: 'ابدأ بالصفحات المهمة',
    railPrev: 'البطاقات السابقة',
    railNext: 'البطاقات التالية',
  },
  zh: {
    popular: '热门',
    featured: '精选',
    save: '收藏 {title}',
    saved: '取消收藏 {title}',
    explore: '探索',
    easy: '轻松',
    moderate: '适中',
    active: '活跃',
    privateTour: '私人',
    travelTo: '前往',
    destinationsKicker: '目的地',
    destinationsTitle: '下一站去哪里？',
    destinationsBody: '六个我们非常熟悉的地区，从察沃的红土到肯尼亚山的高山森林。',
    allDestinations: '全部目的地',
    allCountries: '全部',
    countryFilterLabel: '按国家筛选狩猎行程',
    countries: { Kenya: '肯尼亚', Tanzania: '坦桑尼亚', Uganda: '乌干达', Rwanda: '卢旺达' },
    otherCountry: '其他狩猎行程',
    readyTitle: '想要更多？',
    readyBody: '在选择前比较地区、季节和国家公园。',
    exploreKicker: '探索',
    exploreTitle: '从重要的页面开始',
    railPrev: '上一组卡片',
    railNext: '下一组卡片',
  },
  sw: {
    popular: 'Maarufu',
    featured: 'Iliyoangaziwa',
    save: 'Hifadhi {title} kwenye orodha yako',
    saved: 'Ondoa {title} kwenye orodha yako',
    explore: 'Gundua',
    easy: 'Rahisi',
    moderate: 'Wastani',
    active: 'Hai',
    privateTour: 'Binafsi',
    travelTo: 'Safiri kwenda',
    destinationsKicker: 'Maeneo',
    destinationsTitle: 'Utaenda wapi baadaye?',
    destinationsBody:
      'Maeneo sita tunayoyafahamu vyema, kutoka vumbi jekundu la Tsavo hadi misitu ya Mount Kenya.',
    allDestinations: 'Maeneo yote',
    allCountries: 'Yote',
    countryFilterLabel: 'Chuja safari kwa nchi',
    countries: { Kenya: 'Kenya', Tanzania: 'Tanzania', Uganda: 'Uganda', Rwanda: 'Rwanda' },
    otherCountry: 'Safari zaidi',
    readyTitle: 'Unataka zaidi?',
    readyBody: 'Linganisha maeneo, misimu na mbuga kabla ya kuchagua.',
    exploreKicker: 'Gundua',
    exploreTitle: 'Anza na kurasa muhimu',
    railPrev: 'Kadi zilizopita',
    railNext: 'Kadi zinazofuata',
  },
};

export function getTourCardI18n(locale: string): TourCardI18n {
  const extra = overrides[locale];
  return extra ? { ...en, ...extra } : en;
}
