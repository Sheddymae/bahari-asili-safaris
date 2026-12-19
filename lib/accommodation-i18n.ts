/**
 * Copy for the "Where You'll Stay" accommodation section on safari detail
 * pages. Kept in a satellite module (same pattern as `tour-card-i18n.ts`) so
 * the shared `lib/i18n.ts` dictionary stays untouched. Lodge names are proper
 * nouns and are never translated.
 */

export interface AccommodationI18n {
  title: string;
  roleIncluded: string;
  roleAlternative: string;
  rolePremiumUpgrade: string;
  otherLodges: string;
  galleryLabel: string;
  openPhoto: string;
  closeGallery: string;
  previousPhoto: string;
  nextPhoto: string;
  photoCredit: string;
}

const en: AccommodationI18n = {
  title: "Where You'll Stay",
  roleIncluded: 'On this itinerary',
  roleAlternative: 'Alternative option',
  rolePremiumUpgrade: 'Premium upgrade',
  otherLodges: 'Other accommodation options',
  galleryLabel: '{name} photo gallery',
  openPhoto: 'Enlarge photo of {name}',
  closeGallery: 'Close photo viewer',
  previousPhoto: 'Previous photo',
  nextPhoto: 'Next photo',
  photoCredit: 'Photo: {credit}',
};

const overrides: Record<string, Partial<AccommodationI18n>> = {
  it: {
    title: 'Dove alloggerai',
    roleIncluded: 'In questo itinerario',
    roleAlternative: 'Opzione alternativa',
    rolePremiumUpgrade: 'Upgrade premium',
    otherLodges: 'Altre opzioni di alloggio',
    galleryLabel: 'Galleria fotografica di {name}',
    openPhoto: 'Ingrandisci la foto di {name}',
    closeGallery: 'Chiudi visualizzatore foto',
    previousPhoto: 'Foto precedente',
    nextPhoto: 'Foto successiva',
    photoCredit: 'Foto: {credit}',
  },
  fr: {
    title: 'Où vous séjournerez',
    roleIncluded: 'À cet itinéraire',
    roleAlternative: 'Option alternative',
    rolePremiumUpgrade: 'Surclassement premium',
    otherLodges: "Autres options d'hébergement",
    galleryLabel: 'Galerie photo de {name}',
    openPhoto: 'Agrandir la photo de {name}',
    closeGallery: 'Fermer la visionneuse',
    previousPhoto: 'Photo précédente',
    nextPhoto: 'Photo suivante',
    photoCredit: 'Photo : {credit}',
  },
  es: {
    title: 'Dónde te alojarás',
    roleIncluded: 'En este itinerario',
    roleAlternative: 'Opción alternativa',
    rolePremiumUpgrade: 'Mejora premium',
    otherLodges: 'Otras opciones de alojamiento',
    galleryLabel: 'Galería de fotos de {name}',
    openPhoto: 'Ampliar foto de {name}',
    closeGallery: 'Cerrar visor de fotos',
    previousPhoto: 'Foto anterior',
    nextPhoto: 'Foto siguiente',
    photoCredit: 'Foto: {credit}',
  },
  de: {
    title: 'Wo Sie übernachten',
    roleIncluded: 'Auf dieser Reiseroute',
    roleAlternative: 'Alternative Option',
    rolePremiumUpgrade: 'Premium-Upgrade',
    otherLodges: 'Weitere Unterkunftsoptionen',
    galleryLabel: 'Fotogalerie von {name}',
    openPhoto: 'Foto von {name} vergrößern',
    closeGallery: 'Fotovorschau schließen',
    previousPhoto: 'Vorheriges Foto',
    nextPhoto: 'Nächstes Foto',
    photoCredit: 'Foto: {credit}',
  },
  ar: {
    title: 'أين ستقيم',
    roleIncluded: 'ضمن هذا البرنامج',
    roleAlternative: 'خيار بديل',
    rolePremiumUpgrade: 'ترقية مميزة',
    otherLodges: 'خيارات إقامة أخرى',
    galleryLabel: 'معرض صور {name}',
    openPhoto: 'تكبير صورة {name}',
    closeGallery: 'إغلاق عارض الصور',
    previousPhoto: 'الصورة السابقة',
    nextPhoto: 'الصورة التالية',
    photoCredit: 'الصورة: {credit}',
  },
  zh: {
    title: '您将入住的地方',
    roleIncluded: '行程所列',
    roleAlternative: '备选住宿',
    rolePremiumUpgrade: '尊享升级',
    otherLodges: '其他住宿选择',
    galleryLabel: '{name} 图片集',
    openPhoto: '放大查看 {name} 照片',
    closeGallery: '关闭图片查看器',
    previousPhoto: '上一张照片',
    nextPhoto: '下一张照片',
    photoCredit: '图片来源：{credit}',
  },
  sw: {
    title: 'Mahali Utakapokaa',
    roleIncluded: 'Kwenye safari hii',
    roleAlternative: 'Chaguo mbadala',
    rolePremiumUpgrade: 'Uboreshaji wa kiwango cha juu',
    otherLodges: 'Chaguo zingine za malazi',
    galleryLabel: 'Picha za {name}',
    openPhoto: 'Kukuza picha ya {name}',
    closeGallery: 'Funga kionyeshi cha picha',
    previousPhoto: 'Picha iliyopita',
    nextPhoto: 'Picha inayofuata',
    photoCredit: 'Picha: {credit}',
  },
};

export function getAccommodationI18n(locale: string): AccommodationI18n {
  const extra = overrides[locale];
  return extra ? { ...en, ...extra } : en;
}

/** Replaces `{placeholder}` tokens in a translated template. */
export function formatAccommodationLabel(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
