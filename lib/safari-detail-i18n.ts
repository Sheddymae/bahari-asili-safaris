import type { Locale } from './i18n';

export interface SafariDetailTranslation {
  quoteTitle: string;
  whatsappTitle: string;
  reassurance: string[];
  home: string;
  safaris: string;
  youMightAlsoLike: string;
  shareTitle: string;
  shareCopied: string;
  shareError: string;
  whoItSuits: string;
  faqs: string;
  drivingDisclaimer: string;
}

export const safariDetailTranslations: Record<Locale, SafariDetailTranslation> = {
  en: {
    quoteTitle: 'Get a Free Quote',
    whatsappTitle: 'WhatsApp us about this safari',
    reassurance: ['No payment required to request a quote', 'We usually reply within a few hours', 'Free changes before your booking is confirmed'],
    home: 'Home',
    safaris: 'Safaris',
    youMightAlsoLike: 'You Might Also Like',
    shareTitle: 'Share itinerary',
    shareCopied: 'Safari link copied.',
    shareError: 'Could not share this safari link.',
    whoItSuits: 'Who it suits',
    faqs: 'FAQs',
    drivingDisclaimer: 'Approximate daily driving hours have not yet been verified for this programme. Please confirm the driving schedule with our team before booking.',
  },
  it: {
    quoteTitle: 'Richiedi un preventivo gratuito',
    whatsappTitle: 'Scrivici su WhatsApp per questo safari',
    reassurance: ['Nessun pagamento richiesto per richiedere un preventivo', 'Di solito rispondiamo entro poche ore', 'Modifiche gratuite prima della conferma della prenotazione'],
    home: 'Home',
    safaris: 'Safari',
    youMightAlsoLike: 'Potrebbe piacerti anche',
    shareTitle: 'Condividi itinerario',
    shareCopied: 'Link del safari copiato.',
    shareError: 'Impossibile condividere il link del safari.',
    whoItSuits: 'A chi è adatto',
    faqs: 'Domande frequenti',
    drivingDisclaimer: 'I tempi di percorrenza giornalieri non sono ancora stati verificati per questo programma. Ti preghiamo di confermare gli orari di viaggio con il nostro team prima di prenotare.',
  },
  fr: {
    quoteTitle: 'Demander un devis gratuit',
    whatsappTitle: 'Écrivez-nous sur WhatsApp pour ce safari',
    reassurance: ['Aucun paiement requis pour demander un devis', 'Nous répondons généralement en quelques heures', 'Modifications gratuites avant la confirmation de votre réservation'],
    home: 'Accueil',
    safaris: 'Safaris',
    youMightAlsoLike: 'Vous aimerez peut-être aussi',
    shareTitle: 'Partager l’itinéraire',
    shareCopied: 'Lien du safari copié.',
    shareError: 'Impossible de partager ce lien de safari.',
    whoItSuits: 'À qui s’adresse ce safari',
    faqs: 'Questions fréquentes',
    drivingDisclaimer: 'Les temps de trajet quotidiens n’ont pas encore été vérifiés pour ce programme. Merci de confirmer le programme de route avec notre équipe avant de réserver.',
  },
  es: {
    quoteTitle: 'Solicita un presupuesto gratuito',
    whatsappTitle: 'Escríbenos por WhatsApp sobre este safari',
    reassurance: ['No se requiere pago para solicitar un presupuesto', 'Normalmente respondemos en unas horas', 'Cambios gratuitos antes de confirmar tu reserva'],
    home: 'Inicio',
    safaris: 'Safaris',
    youMightAlsoLike: 'También te puede gustar',
    shareTitle: 'Compartir itinerario',
    shareCopied: 'Enlace del safari copiado.',
    shareError: 'No se pudo compartir el enlace del safari.',
    whoItSuits: 'Para quién es',
    faqs: 'Preguntas frecuentes',
    drivingDisclaimer: 'Los tiempos de viaje diarios aún no se han verificado para este programa. Confirma el itinerario de ruta con nuestro equipo antes de reservar.',
  },
  de: {
    quoteTitle: 'Kostenloses Angebot anfragen',
    whatsappTitle: 'Schreiben Sie uns auf WhatsApp zu dieser Safari',
    reassurance: ['Für eine Angebotsanfrage ist keine Zahlung erforderlich', 'Wir antworten normalerweise innerhalb weniger Stunden', 'Kostenlose Änderungen vor der Bestätigung Ihrer Buchung'],
    home: 'Startseite',
    safaris: 'Safaris',
    youMightAlsoLike: 'Das könnte Ihnen auch gefallen',
    shareTitle: 'Reiseplan teilen',
    shareCopied: 'Safari-Link kopiert.',
    shareError: 'Der Safari-Link konnte nicht geteilt werden.',
    whoItSuits: 'Für wen geeignet',
    faqs: 'Häufige Fragen',
    drivingDisclaimer: 'Die ungefähren täglichen Fahrzeiten für dieses Programm wurden noch nicht geprüft. Bitte bestätigen Sie den Fahrplan vor der Buchung mit unserem Team.',
  },
  ar: {
    quoteTitle: 'احصل على عرض مجاني',
    whatsappTitle: 'تواصل معنا عبر واتساب حول هذه الرحلة',
    reassurance: ['لا يلزم الدفع لطلب عرض سعر', 'نرد عادة خلال بضع ساعات', 'تعديلات مجانية قبل تأكيد الحجز'],
    home: 'الرئيسية',
    safaris: 'رحلات السفاري',
    youMightAlsoLike: 'قد يعجبك أيضًا',
    shareTitle: 'مشاركة خط الرحلة',
    shareCopied: 'تم نسخ رابط الرحلة.',
    shareError: 'تعذرت مشاركة رابط الرحلة.',
    whoItSuits: 'لمن تناسب هذه الرحلة',
    faqs: 'الأسئلة الشائعة',
    drivingDisclaimer: 'لم يتم التحقق بعد من أوقات القيادة اليومية التقريبية لهذا البرنامج. يرجى تأكيد جدول التنقل مع فريقنا قبل الحجز.',
  },
  zh: {
    quoteTitle: '获取免费报价',
    whatsappTitle: '通过 WhatsApp 咨询此 Safari',
    reassurance: ['申请报价无需付款', '我们通常会在几小时内回复', '确认预订前可免费修改'],
    home: '首页',
    safaris: '野生动物之旅',
    youMightAlsoLike: '你可能也喜欢',
    shareTitle: '分享行程',
    shareCopied: '已复制 Safari 链接。',
    shareError: '无法分享此 Safari 链接。',
    whoItSuits: '适合人群',
    faqs: '常见问题',
    drivingDisclaimer: '此行程的每日大致行车时间尚未核实。预订前请与我们的团队确认行车安排。',
  },
  sw: {
    quoteTitle: 'Pata Nukuu ya Bure',
    whatsappTitle: 'Wasiliana nasi WhatsApp kuhusu safari hii',
    reassurance: ['Hakuna malipo yanayohitajika kuomba nukuu', 'Kwa kawaida tunajibu ndani ya saa chache', 'Mabadiliko ni bure kabla ya kuhakikishwa kwa nafasi yako'],
    home: 'Nyumbani',
    safaris: 'Safari',
    youMightAlsoLike: 'Unaweza pia kupenda',
    shareTitle: 'Shiriki ratiba',
    shareCopied: 'Kiungo cha safari kimenakiliwa.',
    shareError: 'Imeshindikana kushiriki kiungo cha safari.',
    whoItSuits: 'Inafaa kwa nani',
    faqs: 'Maswali yanayoulizwa mara kwa mara',
    drivingDisclaimer: 'Muda wa kuendesha gari kila siku kwa programu hii bado haujathibitishwa. Tafadhali thibitisha ratiba ya safari na timu yetu kabla ya kuweka nafasi.',
  },
};