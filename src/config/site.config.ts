import type { CloudinarySubfolder } from '../utils/uploadLimits';

export interface GovPortalLink {
  name: string;
  nameMr: string;
  url: string;
  description: string;
  descriptionMr: string;
}

/**
 * Single configuration file for customizing this Gram Panchayat template.
 * When cloning this project for a new village:
 *   1. Update values below (`name`, `region`, `cloudinary.defaultProjectFolder`, `govLinks`, etc.)
 *   2. Update initial sample records in `src/data/defaultState.ts`
 *   3. Set `MONGODB_URI`, `MONGODB_DB_NAME`, and `CLOUDINARY_FOLDER=<new-village-slug>` in `.env`
 */
export const SITE_CONFIG = {
  projectSlug: 'katai-gp',
  backupFilePrefix: 'katai-gp-backup',
  cloudinary: {
    defaultProjectFolder: 'katai-gp',
    subfolders: {
      gallery: 'gallery' as CloudinarySubfolder,
      works: 'development-works' as CloudinarySubfolder,
    },
  },
  name: {
    en: 'Katai Gram Panchayat',
    mr: 'ग्रामपंचायत कटाई',
  },
  shortName: {
    en: 'Katai GP',
    mr: 'ग्रामपंचायत कटाई',
  },
  shortRegion: {
    en: 'Tal. Bhiwandi, Dist. Thane',
    mr: 'ता. भिवंडी, जि. ठाणे',
  },
  fullRegion: {
    en: 'Taluka Bhiwandi, District Thane',
    mr: 'तालुका भिवंडी, जिल्हा ठाणे',
  },
  officeBuildingLabel: {
    en: 'Katai Gram Panchayat Office',
    mr: 'ग्रामपंचायत कार्यालय, कटाई',
  },
  blockOffice: {
    en: 'Panchayat Samiti, Bhiwandi',
    mr: 'पंचायत समिती, भिवंडी',
  },
  districtState: {
    en: 'District Thane, Maharashtra',
    mr: 'जिल्हा ठाणे, महाराष्ट्र',
  },
  coordinates: '19.3055° N, 73.0519° E',
  copyright: {
    en: '© 2026 Katai Gram Panchayat, Taluka Bhiwandi, District Thane.',
    mr: '© २०२६ ग्रामपंचायत कटाई, तालुका भिवंडी, जिल्हा ठाणे.',
  },
  officialRecordsNote: {
    en: 'Census 2011 demographics and LGD/UDISE codes are verified public records. Staff rosters, works, and notices are updated by authorized Katai GP administrators.',
    mr: 'जनगणना २०११ ची आकडेवारी व LGD/UDISE सांकेतांक अधिकृत नोंदींवर आधारित आहेत. कर्मचारी, निधी आणि सूचना अधिकृत ग्रामपंचायत प्रशासकांकडून अद्ययावत केल्या जातात.',
  },
  schoolFootnote: {
    en: 'Verified Public School: Z. P. School, Katai (Est. 1954, UDISE 27210107601).',
    mr: 'अधिकृत शासकीय शाळा: जिल्हा परिषद शाळा, कटाई (स्थापना १९५४, UDISE 27210107601).',
  },
  rtiAuthority: {
    officeEn: 'Office: Katai Gram Panchayat · Contact: ',
    officeMr: 'कार्यालय: ग्रामपंचायत कटाई · संपर्क: ',
    fallbackPioEn: 'Gramsevak, Katai GP',
    fallbackPioMr: 'ग्रामसेवक, ग्रामपंचायत कटाई',
    appellateOfficeEn: 'Panchayat Samiti Bhiwandi · District Thane',
    appellateOfficeMr: 'पंचायत समिती भिवंडी · जिल्हा ठाणे',
  },
  admin: {
    title: 'Katai GP Admin',
    subtitleMr: 'प्रशासन कक्ष',
    emailPlaceholder: 'gramsevak@kataigp.gov.in',
  },
  govLinks: [
    {
      name: 'Aaple Sarkar',
      nameMr: 'आपले सरकार',
      url: 'https://aaplesarkar.mahaonline.gov.in',
      description: 'Maharashtra State online citizen services, income, caste, and residence certificates.',
      descriptionMr: 'महाराष्ट्र शासनाच्या ऑनलाइन नागरी सेवा, उत्पन्न, जात व रहिवासी दाखले.',
    },
    {
      name: 'eGramSwaraj',
      nameMr: 'ई-ग्रामस्वराज',
      url: 'https://egramswaraj.gov.in',
      description: 'Ministry of Panchayati Raj portal for Gram Panchayat development plans and work accounting.',
      descriptionMr: 'ग्रामपंचायत विकास आराखडा व कामांचा हिशोब पाहण्यासाठी पंचायती राज पोर्टल.',
    },
    {
      name: 'Mahabhulekh 7/12',
      nameMr: 'महाभूलेख ७/१२',
      url: 'https://bhulekh.mahabhumi.gov.in',
      description: 'View digital 7/12 land extracts, 8A records, and property cards across Thane District.',
      descriptionMr: 'ठाणे जिल्ह्यातील डिजिटल ७/१२ उतारे, ८अ नोंदी व मालमत्ता पत्रक पहा.',
    },
    {
      name: 'Thane ZP Portal',
      nameMr: 'ठाणे जिल्हा परिषद पोर्टल',
      url: 'https://zpthane.gov.in',
      description: 'Zilla Parishad Thane circulars, rural health schemes, primary school and Gramsevak updates.',
      descriptionMr: 'जिल्हा परिषद ठाणे परिपत्रके, ग्रामीण आरोग्य योजना, प्राथमिक शाळा व ग्रामसेवक अद्यतने.',
    },
  ] as GovPortalLink[],
} as const;
