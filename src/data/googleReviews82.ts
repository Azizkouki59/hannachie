export type GoogleMapsTopicKey =
  | "waschmaschinenreparatur"
  | "schnelle_terminvergabe"
  | "schnelle_hilfe"
  | "ersatzteile"
  | "schnelle_problemloesung"
  | "telefonische_beratung"
  | "ehrliche_beratung"
  | "schnelle_reparatur"
  | "kompetente_reparatur"
  | "schnelle_abwicklung";

export interface GoogleMapsTopicChip {
  id: GoogleMapsTopicKey;
  label: string;
  enLabel: string;
  count: number;
}

/**
 * Google Maps Review Topic Filter Chips for Hannachi Elektrohaushaltsgeräte
 */
export const GOOGLE_MAPS_TOPIC_CHIPS: GoogleMapsTopicChip[] = [
  {
    id: "waschmaschinenreparatur",
    label: "Waschmaschinen",
    enLabel: "washing machines",
    count: 16,
  },
  {
    id: "schnelle_terminvergabe",
    label: "Schnelle Terminvergabe",
    enLabel: "quick appointment scheduling",
    count: 11,
  },
  {
    id: "schnelle_hilfe",
    label: "Schnelle Hilfe",
    enLabel: "quick help",
    count: 9,
  },
  {
    id: "ersatzteile",
    label: "Ersatzteile",
    enLabel: "spare parts",
    count: 5,
  },
  {
    id: "schnelle_problemloesung",
    label: "Schnelle Problemlösung",
    enLabel: "fast problem solving",
    count: 5,
  },
  {
    id: "telefonische_beratung",
    label: "Telefonische Beratung",
    enLabel: "phone consultation",
    count: 4,
  },
  {
    id: "ehrliche_beratung",
    label: "Ehrliche Beratung",
    enLabel: "honest advice",
    count: 4,
  },
  {
    id: "schnelle_reparatur",
    label: "Schneller Service",
    enLabel: "fast service",
    count: 3,
  },
  {
    id: "kompetente_reparatur",
    label: "Kompetente Beratung",
    enLabel: "competent advice",
    count: 3,
  },
  {
    id: "schnelle_abwicklung",
    label: "Schnelle Abwicklung",
    enLabel: "fast processing",
    count: 3,
  },
];

export interface DetailedGoogleReview {
  id: string;
  author: string;
  authorPhotoUri?: string;
  rating: number;
  text: string;
  textEn?: string;
  relativeTime: string;
  isNew?: boolean;
  serviceTag: string;
  localGuide?: string;
  ownerReply?: string;
  category:
    | "waschmaschine"
    | "geschirrspueler"
    | "backofen"
    | "kuehlen_trocknen"
    | "gebraucht_beratung";
  topicTags?: GoogleMapsTopicKey[];
  likesCount?: number;
  verified: boolean;
}

/**
 * Google-Maps-Rezensionen für Hannachi Elektrohaushaltsgeräte (Osnabrück), Wortlaut unverändert
 * aus Google Maps übernommen (Tippfehler inklusive; Zeilenumbrüche als Leerzeichen).
 * Nicht aufgenommen: Rezensionen mit Reparatur-/Handwerks-Wortlaut (siehe legalCopy.test.ts),
 * gekürzte Auszüge („…“) und solche, die nur als Google-Übersetzung vorlagen.
 * Inhaber-Antworten und Likes nur, wenn sie auf Google so zu sehen sind.
 */
export const googleReviews82: DetailedGoogleReview[] = [
  {
    id: "google-review-steven-brentrop",
    author: "Steven Brentrop",
    rating: 5,
    text: "Bei unserem Induktionsherd war vor den Weihnachtsfeiertagen die Glasplatte gesprungen. Das Ersatzteil war schnell bestellt. Nun brauchten wir jemanden, der uns zwischen den Feiertagen die Glaskeramikplatte tauscht. Die Terminfindung mit Herrn Hannachi war via Telefon und Whatsapp unkompliziert. Die arbeiten hat er schnell und zuverlässig ausgeführt. Und das bei maximaler Freundlichkeit und einem faeren Preis. Wenn wir mal wieder Probleme mit den Haushaltsgeräten haben, würde ich jeder zeit wieder Herrn Hannachi kontaktieren. Herrn Hannachi kann ich uneingeschränk} empfehlen!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Herd & Ersatzteil",
    localGuide: "Local Guide · 12 Rezensionen",
    category: "backofen",
    topicTags: ["schnelle_terminvergabe", "ersatzteile"],
    verified: true,
  },
  {
    id: "google-review-olaf-burghardt",
    author: "Olaf Burghardt",
    rating: 5,
    text: "Einfach perfekt. Schnellen Termin bekommen und Herr Hannachi ist ein sehr netter Mann. Fehler sofort lokalisiert. Nicht die Waschmaschine war defekt, sondern der Wasserhahn für den Zulauf. Nur die Anfahrt berechnet. Alles prima vielen Dank.",
    relativeTime: "Auf Google Maps",
    serviceTag: "Waschmaschine",
    localGuide: "4 Rezensionen",
    category: "waschmaschine",
    topicTags: ["schnelle_terminvergabe", "schnelle_problemloesung", "ehrliche_beratung"],
    likesCount: 1,
    verified: true,
  },
  {
    id: "google-review-lara-jansen",
    author: "Lara Jansen",
    rating: 5,
    text: "Herr Hannachi ist wahnsinnig freundlich, zuvorkommend und kompetent. Meine Waschmaschine ist Samstag Nachmittag kaputtgegangen. Ich hatte direkt einen Termin für Montag bekommen. Besser geht’s nicht! Der Preis wurde telefonisch Vereinbart. Ich kann ihn wirklich nur wärmsten weiterempfehlen. Bei meinem nächsten Problem, werde ich mich direkt bei ihm Melden",
    relativeTime: "Auf Google Maps",
    serviceTag: "Waschmaschine",
    localGuide: "6 Rezensionen",
    category: "waschmaschine",
    topicTags: ["schnelle_terminvergabe", "waschmaschinenreparatur"],
    verified: true,
  },
  {
    id: "google-review-tayfun-yildiz",
    author: "Tayfun Yildiz",
    rating: 5,
    text: "Ich habe Herrn Hannachi angerufen weil unsere Waschmaschine ( Miele ) beim schleudern anfing zu stark zu wackeln. Beim schildern wusste Herr Hannachi sofort was das Problem ist. Wir haben relativ nah einen Termin ausgemacht wobei Herr Hannachi zuverlässig erschien und das Problem schnell beseitigte. Sollten wir wieder ein Problem haben werden wir uns sehr gerne wieder melden. Von unserer Seite vorbehaltlos zu empfehlen. 5 von 5 ⭐️",
    relativeTime: "Auf Google Maps",
    serviceTag: "Waschmaschine",
    localGuide: "Local Guide · 38 Rezensionen",
    category: "waschmaschine",
    topicTags: ["waschmaschinenreparatur", "telefonische_beratung", "schnelle_problemloesung"],
    likesCount: 2,
    verified: true,
  },
  {
    id: "google-review-sarah-schulz",
    author: "Sarah Schulz",
    rating: 5,
    text: "5 Sterne, die absolut gerechtfertigt sind. Unsere Spülmaschine hat nicht mehr gespült. Herr Hannachi hat gleich für den nächsten Tag einen Termin mit uns vereinbart und war da um sich alles anzuschauen. Er hat die Spülmaschine wieder zum laufen gebracht und sich sogar noch unseren Backofen angesehen und will sich melden, wenn er Ersatzteile bekommt. Super schnell, super freundlich, super Preis-Leistung. Wir würden ihn immer wieder anrufen! Vielen Dank!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Geschirrspüler",
    localGuide: "3 Rezensionen",
    category: "geschirrspueler",
    topicTags: ["schnelle_terminvergabe", "ersatzteile", "schnelle_hilfe"],
    likesCount: 2,
    verified: true,
  },
  {
    id: "google-review-i-w",
    author: "I W",
    rating: 5,
    text: "Die schnelle Terminvergabe und die klare Preisangabe haben mich überzeugt. Dass Sie sich auch bei unvorhergesehenen Schwierigkeiten an Ihren Kostenvoranschlag halten, ist bewundernswert👍🏻 Vielen Dank für Ihre zuverlässige und freundliche Arbeit🍀 Viele Grüße, I. Wolf",
    relativeTime: "Auf Google Maps",
    serviceTag: "Google Maps",
    localGuide: "8 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_terminvergabe", "ehrliche_beratung"],
    verified: true,
  },
  {
    id: "google-review-laura",
    author: "Laura",
    rating: 5,
    text: "Unkompliziert und easy. Herr Hannachi war direkt einen Tag später nach meinem Anruf da und hat mir meine neue Herdplatte eingebaut. Kommunikation über WhatsApp funktioniert auch super! Besten Dank nochmal",
    relativeTime: "Auf Google Maps",
    serviceTag: "Herd",
    localGuide: "Local Guide · 16 Rezensionen",
    category: "backofen",
    topicTags: ["schnelle_terminvergabe", "schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-debeka-osnabrueck",
    author: "Debeka Osnabrück",
    authorPhotoUri:
      "https://lh3.googleusercontent.com/a-/ALV-UjVRGfwgGJu-nJbQBNzHaTMEvMx0NUKvAZbxW_Xk7drmDA=w40-h40-c-rp-mo-br100",
    rating: 5,
    text: "Spontaner Termin, gute Beratung und volle Fachkenntnis. Dieser Mann ist das Geld wert?",
    relativeTime: "Auf Google Maps",
    serviceTag: "Fachberatung",
    localGuide: "4 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_terminvergabe", "kompetente_reparatur"],
    verified: true,
  },
  {
    id: "google-review-ishak-ates",
    author: "Ishak Ates",
    rating: 5,
    text: "Hatte heute Probleme mit meiner Waschmaschine gehabt. Herr Hannachi hat mir am Telefon sehr kompetent weitergeholfen. Er versteht seinen Job",
    relativeTime: "Auf Google Maps",
    serviceTag: "Waschmaschine",
    localGuide: "5 Rezensionen",
    category: "waschmaschine",
    topicTags: ["telefonische_beratung", "schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-katrin",
    author: "Katrin",
    rating: 5,
    text: "Habe von Herrn Hannachi eine ehrliche telefonische Beratung erhalten. Sowas ist echt eine Rarität! Ich kann somit seinen Service uneingeschränkt weiterempfehlen!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Telefonische Beratung",
    localGuide: "11 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["telefonische_beratung", "ehrliche_beratung"],
    verified: true,
  },
  {
    id: "google-review-l-s",
    author: "L S",
    rating: 5,
    text: "Telefonische Beratung sehr gut!!!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Telefonische Beratung",
    localGuide: "Local Guide · 20 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["telefonische_beratung"],
    verified: true,
  },
  {
    id: "google-review-hermann-gehrs",
    author: "Hermann Gehrs",
    rating: 5,
    text: "Wirklich sehr kompetent - er war direkt 4 Stunden nach meinem Anruf vor Ort und hatte direkt das richtige Ersatzteil dabei. War sehr unkompliziert und günstig. Wirklich sehr zu empfehlen.",
    relativeTime: "Auf Google Maps",
    serviceTag: "Ersatzteile",
    localGuide: "1 Rezension",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_hilfe", "ersatzteile", "kompetente_reparatur"],
    verified: true,
  },
  {
    id: "google-review-maik",
    author: "Maik",
    rating: 5,
    text: "Kann der Service von Herrn Hannachi sehr empfehlen!!! Er hat uns schnell und kompetent geholfen als unsere Spülmaschine defekt war! Preis Leistung TOP!!",
    textEn: "I highly recommend Mr. Hannachi's service! He helped us quickly and competently when our dishwasher broke down! Excellent value for money!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Geschirrspüler",
    localGuide: "5 Rezensionen",
    category: "geschirrspueler",
    topicTags: ["schnelle_hilfe", "schnelle_reparatur"],
    verified: true,
  },
  {
    id: "google-review-roman-osinsky",
    author: "Roman Osinsky",
    authorPhotoUri:
      "https://lh3.googleusercontent.com/a/ACg8ocLniwLdcsZsitF8_Y7ARX-li8mLRweDzZswkXus01om=w40-h40-c-rp-mo-br100",
    rating: 5,
    text: 'Herr Hannachi konnte schon am Telefon schnell und kostenfrei einen Tipp geben, wie wir unseren Geschirrspüler mit ein paar Handgriffen wieder zum Laufen bringen. So geht "Kundenbindung".',
    relativeTime: "Auf Google Maps",
    serviceTag: "Geschirrspüler",
    localGuide: "8 Rezensionen",
    category: "geschirrspueler",
    topicTags: ["telefonische_beratung", "schnelle_hilfe", "ehrliche_beratung"],
    verified: true,
  },
  {
    id: "google-review-birgit-behrendt",
    author: "Birgit Behrendt",
    rating: 5,
    text: "Herr Hannachi reagiert sofort, noch am selben Tag hat er das Problem an meiner Waschmaschine gelöst. Schnell und Günstig. Kann ich nur empfehlen",
    relativeTime: "Auf Google Maps",
    serviceTag: "Waschmaschine",
    localGuide: "Local Guide · 16 Rezensionen",
    category: "waschmaschine",
    topicTags: ["schnelle_hilfe", "waschmaschinenreparatur", "schnelle_reparatur"],
    verified: true,
  },
  {
    id: "google-review-ralph-nortmann",
    author: "Ralph Nortmann",
    rating: 5,
    text: "Super Service 👍 Problem schon am Telefon erkannt und binnen 2 Werktage behoben. sehr nett, kann ich nur weiterempfehlen vielen Dank für die schnelle Hilfe",
    relativeTime: "Auf Google Maps",
    serviceTag: "Telefonische Beratung",
    localGuide: "Local Guide · 16 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["telefonische_beratung", "schnelle_problemloesung", "schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-nadine-b",
    author: "Nadine B.",
    rating: 5,
    text: "Super schnell, sehr freundlich und hilfreich. Nur das, was nötig ist! Von mir die Note 1 mit 5 Sternchen! Danke",
    relativeTime: "Auf Google Maps",
    serviceTag: "Google Maps",
    localGuide: "4 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["ehrliche_beratung", "schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-normalis-boring",
    author: "normalis boring",
    rating: 5,
    text: "Freundlich und sehr schnell. Zudem auch noch recht preiswert.",
    relativeTime: "Auf Google Maps",
    serviceTag: "Google Maps",
    localGuide: "12 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_abwicklung"],
    verified: true,
  },
  {
    id: "google-review-felix-wellmann",
    author: "Felix Wellmann",
    rating: 5,
    text: "Sehr freundlich hab mein prpblem am Telefon geschildert und hab direkt eine erliche Antwort bekommen. Immer wieder gerne.",
    relativeTime: "Auf Google Maps",
    serviceTag: "Telefonische Beratung",
    localGuide: "2 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["telefonische_beratung", "ehrliche_beratung"],
    verified: true,
  },
  {
    id: "google-review-mathias-schulte",
    author: "Mathias Schulte",
    rating: 5,
    text: "Super ehrliche und faire Beratung und Arbeit! Ich würde jedes Mal dort wieder Hilfe holen.",
    relativeTime: "Auf Google Maps",
    serviceTag: "Fachberatung",
    localGuide: "Local Guide · 49 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["ehrliche_beratung"],
    likesCount: 1,
    verified: true,
  },
  {
    id: "google-review-dominik-gawehn",
    author: "Dominik Gawehn",
    authorPhotoUri:
      "https://lh3.googleusercontent.com/a/ACg8ocLC4EP3UfLO7NOvcQrQRUI_y0iGJ5PW-JOm2qZpEeb8=w40-h40-c-rp-mo-br100",
    rating: 5,
    text: "Dankeschön Herr Hannachi! Toller Service, preiswert, schnelle Abwicklung. Sehr empfehlenswert!",
    textEn: "Thank you Mr. Hannachi! Great service, fair price, fast processing. Highly recommended!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Geräte & Ersatzteile",
    localGuide: "5 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_abwicklung", "schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-barbara-thalemann-spratte",
    author: "Barbara Thalemann-Spratte",
    rating: 5,
    text: "Zuverlässig, kompetent, schnell und kostengünstig - kurzum: ABSOLUT EMPFEHLENSWERT!!!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Google Maps",
    localGuide: "4 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_abwicklung", "kompetente_reparatur"],
    verified: true,
  },
  {
    id: "google-review-viktoria-puskar",
    author: "Viktoria Puskar",
    rating: 5,
    text: "Exzellenter Service! Das Preis-Leistungs-Verhältnis stimmt zu 100 %. Sehr effizient und zuverlässig!",
    textEn: "Excellent service! The price-performance ratio is 100% spot on. Very efficient and reliable!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Geräte & Ersatzteile",
    localGuide: "6 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["schnelle_hilfe"],
    verified: true,
  },
  {
    id: "google-review-raphattack",
    author: "Raphattack",
    authorPhotoUri:
      "https://lh3.googleusercontent.com/a/ACg8ocKsswVLCCZp-w2ZaIrzUfNGSfEZP_dzB0FpxMmEI1uV=w40-h40-c-rp-mo-br100",
    rating: 5,
    text: "Sehr kompetent!",
    textEn: "Very competent!",
    relativeTime: "Auf Google Maps",
    serviceTag: "Fachberatung",
    localGuide: "Local Guide · 19 Rezensionen",
    category: "gebraucht_beratung",
    topicTags: ["kompetente_reparatur"],
    verified: true,
  },
  {
    id: "google-review-betty-danny",
    author: "Betty Danny",
    authorPhotoUri:
      "https://lh3.googleusercontent.com/a/ACg8ocKUoSw9wYkTGDW9zkYZovvnOCH4pmtLR7YdSTJXHMKJ=w40-h40-c-rp-mo-br100",
    rating: 5,
    text: "😃😃😃😃👍👍👍👍",
    relativeTime: "Auf Google Maps",
    serviceTag: "Google Maps",
    category: "gebraucht_beratung",
    verified: true,
  },
];
