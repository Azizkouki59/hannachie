export type DeviceItem = {
  name: string;
  description: string;
  iconName:
    | "WashingMachine"
    | "Wind"
    | "Layers"
    | "UtensilsCrossed"
    | "Zap"
    | "Refrigerator"
    | "Snowflake"
    | "Flame"
    | "Fan"
    | "Microwave"
    | "Coffee"
    | "Sparkles"
    | "Cpu";
  faults: string[];
};

export type ServiceCategory = {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  devices: DeviceItem[];
};

export const mainServiceCategories: ServiceCategory[] = [
  {
    id: "waesche",
    title: "Wäsche waschen und trocknen",
    shortTitle: "Waschen & Trocknen",
    description:
      "Vom einzelnen Verschleißteil nach Typenschild bis zur passenden Maschine. Ich berate Sie gern persönlich.",
    devices: [
      {
        name: "Waschmaschinen",
        description: "Pumpen, Dichtungen, Stoßdämpfer und weitere Originalteile für Front- und Toplader aller Marken.",
        iconName: "WashingMachine",
        faults: [
          "Laugenpumpe / Ablaufpumpe (nach E-Nr.)",
          "Türmanschette / Bullaugendichtung",
          "Heizstab, NTC-Fühler & Motorkohlen",
          "Stoßdämpfer, Türschloss & Keilriemen",
          "Passende Waschmaschine auf Anfrage",
        ],
      },
      {
        name: "Wäschetrockner",
        description: "Für Wärmepumpen- und Kondenstrockner: Siebe, Sensoren, Riemen und ausgewählte Geräte.",
        iconName: "Wind",
        faults: [
          "Kondensatpumpe & Schwimmerschalter",
          "Temperatursensor (NTC) & Heizelement",
          "Antriebsriemen, Spannrolle & Flusensieb",
          "Türschloss & Anlaufkondensator",
          "Passenden Trockner auf Anfrage",
        ],
      },
      {
        name: "Waschtrockner (2-in-1)",
        description: "Wenn in Bad oder Küche wenig Platz ist: passende Originalteile und Beratung zu Kombigeräten.",
        iconName: "Layers",
        faults: [
          "Passendes Teil nach Typenschild (E-Nr.) suchen",
          "Ablaufpumpe & Magnetventil",
          "Stoßdämpfer & Türverriegelung",
          "Passenden Waschtrockner auf Anfrage",
        ],
      },
    ],
  },
  {
    id: "geschirr",
    title: "Geschirr spülen",
    shortTitle: "Geschirr spülen",
    description:
      "Damit Gläser und Teller wieder richtig sauber werden: Originalteile nach E-Nummer und Spüler in 45 oder 60 cm.",
    devices: [
      {
        name: "Geschirrspüler",
        description: "Für Unterbau-, Einbau- und Standgeräte: Pumpen, Aquastop, Körbe und ausgewählte Markengeräte.",
        iconName: "UtensilsCrossed",
        faults: [
          "Heizpumpe / Umwälzpumpe (nach E-Nr.)",
          "Aquastop-Zulaufschlauch & Ablaufpumpe",
          "Geschirrkorb-Rollen, Sprüharme & Türdichtung",
          "Dosierkammer & Sieb-Einheit",
          "Passenden Geschirrspüler (45/60 cm) anfragen",
        ],
      },
      {
        name: "Büro- & Kleingewerbespüler",
        description: "Für Teeküchen, Büros und Praxen rund um Osnabrück: kurze Wege, klare Ansagen.",
        iconName: "Zap",
        faults: [
          "Ersatzteil nach Typenschild (E-Nr.) anfragen",
          "Dosierkammer, Dichtungen & Ablaufpumpe",
          "Passendes Gerät auf Anfrage",
        ],
      },
    ],
  },
  {
    id: "kuehlen",
    title: "Kühlen und Gefrieren",
    shortTitle: "Kühlen & Gefrieren",
    description:
      "Dichtungen, Thermostate, Innenfächer und zuverlässige Kühlgeräte, schnell über das Typenschild geklärt.",
    devices: [
      {
        name: "Kühlschränke",
        description: "Von der Magnetdichtung bis zur neuen Gemüseschale, plus ausgewählte Stand- und Einbaugeräte.",
        iconName: "Refrigerator",
        faults: [
          "Thermostat & NTC-Temperaturfühler",
          "Magnet-Türdichtung & Schleppscharnier",
          "Glasplatten, Gemüseschubladen & Türfächer",
          "Passenden Kühlschrank auf Anfrage",
        ],
      },
      {
        name: "Gefrierschränke & Gefriertruhen",
        description: "Schubladen, Klappen, Lüfter und Ersatzteile für NoFrost- und klassische Gefriergeräte.",
        iconName: "Snowflake",
        faults: [
          "Umluftventilator & Abtauheizung",
          "Startrelais & Klixon",
          "Gefrierschubladen & Gefrierfachklappen",
          "Passenden Gefrierschrank auf Anfrage",
        ],
      },
      {
        name: "Side-by-Side & Kühl-Gefrierkombis",
        description: "Original-Wasserfilter, Türdichtungen und passendes Zubehör für große Kühl-Gefrierkombis.",
        iconName: "Layers",
        faults: [
          "Wasserfilter, Magnetventil & Lüfter",
          "Türdichtungen & Innenausstattung",
          "Passende Kühl-Gefrierkombi anfragen",
        ],
      },
    ],
  },
  {
    id: "kochen",
    title: "Kochen, Backen und Lüften",
    shortTitle: "Kochen & Backen",
    description:
      "Heizelemente, Schalter, Filter und ausgewählte Backöfen, Herde oder Kochfelder auf persönliche Anfrage.",
    devices: [
      {
        name: "Backöfen & Herde",
        description: "Wenn Umluft oder Grill kalt bleiben: Original-Heizkörper, Dichtungen, Schalter und Backbleche.",
        iconName: "Flame",
        faults: [
          "Heißluft-Ringheizkörper",
          "Ober-/Unterhitze-Heizkörper & Thermostat",
          "Backofentürdichtung & Türscharniere",
          "Backbleche, Kombiroste & Drehknöpfe",
          "Passenden Backofen auf Anfrage",
        ],
      },
      {
        name: "Elektroherde & Standherde",
        description: "Energieregler, Backofenschalter, Dichtungen und auf Anfrage auch passende Herd-Sets.",
        iconName: "Flame",
        faults: [
          "Ersatzteil nach Typenschild (E-Nr.) suchen",
          "Energieregler & Backofenschalter",
          "Passendes Herd-Set auf Anfrage",
        ],
      },
      {
        name: "Ceran- & Induktionskochfelder",
        description: "Mit der E-Nummer vom Typenschild kläre ich schnell das passende Teil oder ein neues Kochfeld.",
        iconName: "Zap",
        faults: [
          "Strahlungsheizkörper & Sensormodul",
          "Passendes Teil per E-Nr. bestimmen",
          "Passendes Kochfeld auf Anfrage",
        ],
      },
      {
        name: "Dunstabzugshauben",
        description: "Metallfettfilter, Aktivkohlefilter und Gebläseteile für Wand-, Insel- und Flachschirmhauben.",
        iconName: "Fan",
        faults: [
          "Metallfettfilter & Aktivkohlefilter",
          "Gebläsemotor, Kondensator & Tastenfeld",
        ],
      },
      {
        name: "Mikrowellen",
        description: "Neuer Glasteller, Rollenring, Glimmerplatte oder ein praktisches Standgerät.",
        iconName: "Microwave",
        faults: [
          "Glasteller, Rollenring & Glimmerplatte",
          "Passendes Standgerät auf Anfrage",
        ],
      },
    ],
  },
  {
    id: "kaffee",
    title: "Kaffee und Kleingeräte",
    shortTitle: "Kaffee & Zubehör",
    description:
      "Dichtungssätze, Brühgruppen und Originalteile nach Modellnummer, damit der Kaffee morgens wieder läuft.",
    devices: [
      {
        name: "Kaffeevollautomaten",
        description: "Brühgruppen, Dichtungen und Pumpen für Jura, DeLonghi, Siemens, Miele, Philips und viele mehr.",
        iconName: "Coffee",
        faults: [
          "Komplette Brühgruppe & O-Ring-Dichtungssatz",
          "Drainageventil, Wasserpumpe & Flowmeter",
          "Mahlwerkringe & Milchaufschäumer-Teile",
        ],
      },
      {
        name: "Siebträgermaschinen",
        description: "Passende Siebträgerdichtungen, Duschsiebe, Pumpen und Zubehör nach Modellnummer.",
        iconName: "Coffee",
        faults: [
          "Siebträgerdichtung & Duschsieb",
          "Vibrationspumpe & Magnetventil",
        ],
      },
      {
        name: "Weitere Kleingeräte",
        description: "Einfach kurz das Typenschild schicken, ich prüfe, ob das passende Teil lieferbar ist.",
        iconName: "Sparkles",
        faults: [
          "Ersatzteil per Foto vom Typenschild anfragen",
          "Garantiefrage zu einem bei Hannachi gekauften Gerät",
        ],
      },
    ],
  },
];

export const electronicsWorkshopCategory: ServiceCategory = {
  id: "elektronik",
  title: "Ersatzmodule & Verkäufergarantie",
  shortTitle: "Module & Garantie",
  description:
    "Original-Ersatzmodule nach Typenschild sowie direkte Abwicklung bei Garantiefragen zu Geräten, die Sie bei Hannachi gekauft haben.",
  devices: [
    {
      name: "Steuerungs- & Leistungsmodule",
      description: "Passende Original-Steuermodule und elektronische Bauteile nach Abgleich mit dem Typenschild.",
      iconName: "Cpu",
      faults: [
        "Original-Ersatzmodul nach Typenschild anfragen",
        "Relais & elektronische Ersatzbauteile",
        "Garantiefrage zu einem bei Hannachi gekauften Gerät",
      ],
    },
    {
      name: "Inverter- & Motorsteuerungen",
      description: "Original-Steuereinheiten für Motoren und Wärmepumpengeräte nach Modellnummer.",
      iconName: "Zap",
      faults: [
        "Passendes Inverter-Modul per Typenschild anfragen",
        "Kabelbaum, Stecker & Sensoreinheiten",
      ],
    },
    {
      name: "Display- & Bedienblenden",
      description: "Original-Tastenfelder, Programmwähler und Anzeigemodule passend zu Ihrem Gerät.",
      iconName: "Layers",
      faults: [
        "Original-Bedieneinheit / Programmschalter anfragen",
        "Garantiefrage zu einem bei Hannachi gekauften Gerät",
      ],
    },
  ],
};
