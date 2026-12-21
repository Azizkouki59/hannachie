// Ratgeber (Blog): Artikeltexte. Kopfdaten (Titel, Beschreibung, Datum,
// Bild) stehen in src/data/ratgeberIndex.ts.
//
// Eine Quelle für alles: Artikelseiten (src/app/ratgeber), vorab gerendertes
// HTML für Suchmaschinen/KI (scripts/prerender.ts), sitemap.xml, llms.txt und
// strukturierte Daten (BlogPosting). Neue Artikel einfach hier anhängen.
//
// Wichtig (siehe src/lib/ratgeber.test.ts): keine Wörter, die nach Reparatur-
// oder Handwerksleistung klingen, und keine "geprüft"-Aussagen. Hannachi ist
// Fachhandel (§ 14 GewO), kein Handwerksbetrieb.

import { RATGEBER_PATH, ratgeberIndex, type RatgeberMeta } from "./ratgeberIndex.ts";

export { RATGEBER_PATH };

export type RatgeberSection = {
  heading: string;
  paragraphs: string[];
  list?: string[];
};

type RatgeberContent = {
  intro: string;
  sections: RatgeberSection[];
  faq?: { question: string; answer: string }[];
};

export type RatgeberArticle = RatgeberMeta & RatgeberContent;

const content: Record<string, RatgeberContent> = {
  "typenschild-e-nummer-finden": {
    intro:
      "Ohne die richtige Nummer ist die Suche nach einem Ersatzteil Glückssache. Mit einem Foto vom Typenschild lässt sich das passende Original-Teil dagegen meist in wenigen Minuten bestimmen. Hier steht, wo Sie das Schild finden und welche Angaben wichtig sind.",
    sections: [
      {
        heading: "Warum der Gerätename allein nicht reicht",
        paragraphs: [
          "Hersteller bauen dasselbe Modell oft über Jahre in mehreren Varianten: andere Pumpe, andere Dichtung, anderes Steuerteil. Von außen sehen die Geräte gleich aus. Welches Teil passt, verrät nur die genaue Nummer auf dem Typenschild.",
          "Deshalb ist ein scharfes Foto vom Typenschild die beste Grundlage für jede Ersatzteil-Anfrage. Es erspart Rückfragen und Fehlbestellungen.",
        ],
      },
      {
        heading: "Wo sitzt das Typenschild?",
        paragraphs: ["Die Position hängt vom Gerät ab. Ziehen Sie vor dem Suchen am besten den Netzstecker."],
        list: [
          "Waschmaschine: am Rand der Türöffnung (Bullauge öffnen und rundherum schauen), manchmal hinter der kleinen Klappe unten vorn oder auf der Rückseite.",
          "Wäschetrockner: meist ebenfalls am Rand der Türöffnung.",
          "Geschirrspüler: seitlich an der Innenkante der Tür, gut sichtbar bei geöffneter Tür. Bei Einbaugeräten genauso.",
          "Kühl- und Gefriergerät: innen an der Seitenwand, oft unten neben oder hinter dem Gemüsefach.",
          "Backofen und Herd: am Rahmen, wenn die Backofentür offen ist (seitlich oder unten), bei manchen Geräten auf der Rückseite.",
          "Kaffeevollautomat: auf der Unterseite oder hinter dem Wassertank bzw. Tresterbehälter.",
        ],
      },
      {
        heading: "Welche Nummer ist die richtige?",
        paragraphs: [
          "Je nach Hersteller heißt die entscheidende Angabe anders. Diese Nummern sind für die Ersatzteilsuche wichtig:",
        ],
        list: [
          "Bosch, Siemens, Neff, Constructa, Gaggenau: die „E-Nr.“ (z. B. mit Schrägstrich und zwei Ziffern am Ende) und die „FD“-Nummer.",
          "Miele: die Typenbezeichnung und die Fabrikationsnummer.",
          "AEG, Electrolux, Zanussi: die „Prod.-Nr.“ bzw. PNC, eine neunstellige Nummer.",
          "Bauknecht, Whirlpool, Privileg: die zwölfstellige Servicenummer.",
          "Liebherr: Modellbezeichnung, Index und Service-Nummer.",
        ],
      },
      {
        heading: "So machen Sie ein brauchbares Foto",
        paragraphs: [
          "Fotografieren Sie das ganze Schild gerade von vorn, ohne Blitz-Spiegelung. Bei abgeriebenen Schildern hilft es, das Licht schräg einfallen zu lassen. Wenn das Schild kaum noch lesbar ist, schicken Sie zusätzlich ein Foto des ganzen Geräts und, falls vorhanden, der Bedienungsanleitung oder des Kaufbelegs.",
        ],
      },
    ],
    faq: [
      {
        question: "Was mache ich, wenn das Typenschild fehlt oder unleserlich ist?",
        answer:
          "Schauen Sie in der Bedienungsanleitung, auf dem Kaufbeleg oder auf der Rückseite des Geräts nach. Oft hilft auch ein Foto der Blende mit dem Modellnamen; damit lässt sich die Auswahl zumindest stark eingrenzen.",
      },
      {
        question: "Reicht die Modellbezeichnung auf der Blende?",
        answer:
          "Meist nicht. Die Bezeichnung auf der Blende steht oft für eine ganze Gerätereihe. Für das passende Teil zählt die Nummer auf dem Typenschild.",
      },
    ],
  },
  "waschmaschine-tuerdichtung": {
    intro:
      "Eine Pfütze vorn unter der Waschmaschine hat oft eine einfache Ursache: die Türmanschette, also der Gummibalg zwischen Tür und Trommel. Sie ist eines der Teile, die sich mit der Zeit abnutzen. So erkennen Sie, ob sie es ist, und bekommen die richtige.",
    sections: [
      {
        heading: "Typische Anzeichen",
        paragraphs: ["Prüfen Sie die Manschette bei offener Tür und ausgeschaltetem Gerät. Hinweise auf eine verschlissene Dichtung sind:"],
        list: [
          "Wasser tritt vorn unten aus, vor allem beim Schleudern.",
          "Risse, Löcher oder spröde Stellen im Gummi, oft unten in der Falte.",
          "Fremdkörper wie Münzen, Büroklammern oder BH-Bügel haben die Manschette eingeschnitten.",
          "Schwarzer Belag, der sich nicht mehr entfernen lässt und den Gummi angreift.",
        ],
      },
      {
        heading: "Erst die einfachen Ursachen ausschließen",
        paragraphs: [
          "Nicht jede Pfütze kommt von der Manschette. Schauen Sie auch, ob das Waschmittelfach richtig eingesetzt und nicht verstopft ist, ob die Flusensieb-Klappe vorn dicht verschlossen ist und ob die Schläuche hinten fest sitzen. Zu viel Waschmittel kann ebenfalls Schaum und Wasser nach vorn drücken.",
        ],
      },
      {
        heading: "Die passende Manschette finden",
        paragraphs: [
          "Türmanschetten gibt es für fast jedes Modell in eigener Form: mit oder ohne Spülkanal, mit unterschiedlichen Haltebändern und Öffnungen. Eine „ungefähr passende“ Dichtung wird meist nicht dicht. Entscheidend ist deshalb die Nummer auf dem Typenschild, das bei Waschmaschinen meist am Rand der Türöffnung sitzt.",
          "Mit einem Foto vom Typenschild lässt sich die richtige Original-Manschette in der Regel schnell bestimmen. In Osnabrück können Sie das Teil nach Absprache abholen, sonst geht es per Paket zu Ihnen.",
        ],
      },
      {
        heading: "Damit die neue Dichtung lange hält",
        paragraphs: ["Ein paar Gewohnheiten verlängern die Lebensdauer deutlich:"],
        list: [
          "Taschen vor dem Waschen leeren.",
          "Nach dem Waschen die Tür einen Spalt offen lassen, damit die Manschette trocknen kann.",
          "Die Falte gelegentlich mit einem Tuch auswischen.",
          "Ab und zu mit 60 °C waschen, damit sich weniger Belag bildet.",
        ],
      },
      {
        heading: "Sicherheit geht vor",
        paragraphs: [
          "Vor jedem Blick ins Gerät gilt: Netzstecker ziehen und Wasserhahn zudrehen. Arbeiten an elektrischen Bauteilen gehören in die Hände einer Elektrofachkraft.",
        ],
      },
    ],
  },
  "kuehlschrank-tuerdichtung": {
    intro:
      "Eine undichte Kühlschranktür kostet jeden Tag Strom und lässt Lebensmittel schneller verderben. Die gute Nachricht: Die Türdichtung ist ein Ersatzteil, das es für die meisten Geräte gibt. So finden Sie heraus, ob Ihre Dichtung noch schließt.",
    sections: [
      {
        heading: "Anzeichen für eine undichte Tür",
        paragraphs: ["Diese Hinweise sprechen dafür, dass die Dichtung nicht mehr richtig anliegt:"],
        list: [
          "Viel Eis im Gefrierfach oder an der Rückwand, obwohl Sie regelmäßig abtauen.",
          "Kondenswasser oder Tropfen innen an der Tür.",
          "Das Gerät läuft auffällig oft oder ständig.",
          "Die Dichtung ist rissig, verhärtet, eingerissen oder steht an den Ecken ab.",
        ],
      },
      {
        heading: "Der Papier-Test",
        paragraphs: [
          "Klemmen Sie ein Blatt Papier oder einen Geldschein in die geschlossene Tür und ziehen Sie ihn langsam heraus. Spüren Sie dabei deutlichen Widerstand, schließt die Dichtung an dieser Stelle. Lässt sich das Papier ohne Widerstand herausziehen, ist die Dichtung dort undicht. Wiederholen Sie den Test an mehreren Stellen rundherum, besonders an den Ecken.",
        ],
      },
      {
        heading: "Manchmal reicht Reinigen oder Ausrichten",
        paragraphs: [
          "Bevor Sie eine neue Dichtung bestellen: Reinigen Sie die Dichtung mit warmem Wasser und etwas Spülmittel und trocknen Sie sie gut ab. Klebrige Rückstände verhindern, dass sie sauber anliegt. Prüfen Sie auch, ob das Gerät gerade steht; viele Kühlschränke sollen leicht nach hinten geneigt stehen, damit die Tür von selbst zufällt.",
        ],
      },
      {
        heading: "Die richtige Dichtung bestellen",
        paragraphs: [
          "Kühlschrankdichtungen unterscheiden sich in Maß, Profil und Befestigung: eingesteckt, eingeklipst oder geschraubt. Deshalb zählt auch hier die Nummer auf dem Typenschild, das meist innen an der Seitenwand neben dem Gemüsefach sitzt. Mit einem Foto davon lässt sich die passende Original-Dichtung bestimmen.",
        ],
      },
    ],
    faq: [
      {
        question: "Lohnt sich eine neue Dichtung bei einem älteren Kühlschrank?",
        answer:
          "Das hängt vom Gerät ab. Eine Dichtung ist meist deutlich günstiger als ein neues Gerät. Bei sehr alten Geräten mit hohem Stromverbrauch kann sich aber ein neues Gerät lohnen. Fragen Sie gern nach einer ehrlichen Einschätzung.",
      },
    ],
  },
  "geschirrspueler-korbrollen-kleinteile": {
    intro:
      "Ein Geschirrspüler ist oft noch lange gut, auch wenn kleine Teile nachgeben. Ein klemmender Unterkorb oder ein gebrochener Besteckkorb ist ärgerlich, aber meist schnell gelöst: Viele dieser Teile werden einfach eingeklipst.",
    sections: [
      {
        heading: "Diese Teile lassen sich meist ohne Werkzeug tauschen",
        paragraphs: ["Bei den meisten Geräten werden diese Teile nur eingesteckt oder eingeklipst:"],
        list: [
          "Korbrollen für Ober- und Unterkorb",
          "Besteckkorb und Besteckschublade",
          "Klappbare Tellerhalter und Tassenablagen",
          "Sprüharme (oben, mitte, unten)",
          "Siebe und Filter im Boden des Geräts",
          "Deckel der Salz- und Klarspülerdosierung",
        ],
      },
      {
        heading: "Woran Sie verschlissene Korbrollen erkennen",
        paragraphs: [
          "Der Korb läuft schwer, ruckelt oder springt aus der Schiene. Oft sind die Rollen abgeflacht, gerissen oder fehlen ganz. Schauen Sie sich die Rollen bei herausgezogenem Korb an: Achsen und Laufflächen sollten glatt und rund sein.",
        ],
      },
      {
        heading: "Das passende Teil finden",
        paragraphs: [
          "Auch scheinbar einfache Teile wie Rollen und Körbe gibt es in vielen Varianten. Am sichersten ist die Nummer vom Typenschild, das bei Geschirrspülern seitlich an der Innenkante der Tür sitzt. Hilfreich ist zusätzlich ein Foto des alten Teils.",
        ],
      },
      {
        heading: "Wann Sie besser nicht selbst Hand anlegen",
        paragraphs: [
          "Teile im Inneren des Geräts wie Pumpen, Heizung oder Elektronik sind nichts für Laien. Ziehen Sie bei jeder Arbeit am Gerät den Netzstecker und drehen Sie das Wasser ab. Elektrische Bauteile gehören in die Hände einer Elektrofachkraft.",
        ],
      },
    ],
  },
  "original-ersatzteil-oder-nachbau": {
    intro:
      "Für viele Hausgeräte gibt es neben dem Original-Ersatzteil auch Nachbauteile anderer Hersteller. Sie sind oft günstiger. Ob sich das lohnt, hängt vom Teil ab. Ein Überblick, der bei der Entscheidung hilft.",
    sections: [
      {
        heading: "Was ist der Unterschied?",
        paragraphs: [
          "Original-Ersatzteile kommen vom Gerätehersteller oder seinem Zulieferer und entsprechen dem Teil, das ab Werk verbaut war. Nachbauteile, oft auch Qualitäts- oder Zubehörteile genannt, stellt ein anderer Hersteller passend für bestimmte Geräte her. Die Qualität reicht von sehr gut bis mangelhaft.",
        ],
      },
      {
        heading: "Hier ist ein gutes Qualitätsteil oft eine faire Wahl",
        paragraphs: ["Bei einfachen mechanischen Teilen und Verbrauchsteilen sind gute Nachbauteile häufig eine sinnvolle Alternative:"],
        list: [
          "Korbrollen, Besteckkörbe und Halterungen",
          "Zulauf- und Ablaufschläuche",
          "Filter, Siebe und Kohlebürsten",
          "Glühlampen für Backofen und Kühlschrank",
        ],
      },
      {
        heading: "Hier lohnt sich meist das Original",
        paragraphs: ["Bei Teilen, die genau passen oder dicht schließen müssen, oder die mit der Elektronik zusammenarbeiten, ist das Original oft die sicherere Wahl:"],
        list: [
          "Türdichtungen und Türmanschetten",
          "Steuerteile, Elektronik und Bedienteile",
          "Heizelemente und Temperaturfühler",
          "Pumpen und Motoren",
        ],
      },
      {
        heading: "Worauf es in jedem Fall ankommt",
        paragraphs: [
          "Egal ob Original oder Nachbau: Das Teil muss zu Ihrem Gerät passen. Grundlage ist immer die Nummer auf dem Typenschild. Bei Hannachi bekommen Sie eine ehrliche Einschätzung, ob für Ihr Gerät ein Originalteil sinnvoll ist oder ein gutes Qualitätsteil reicht, und ob sich der Kauf bei einem älteren Gerät überhaupt noch lohnt.",
        ],
      },
    ],
  },
  "ersatzteile-osnabrueck": {
    intro:
      "Seit 1990 gibt es in der Iburger Straße in Osnabrück Ersatzteile für Hausgeräte aller Marken, persönlich bei Kamal Hannachi. So läuft eine Anfrage ab, vom Foto bis zum passenden Teil.",
    sections: [
      {
        heading: "In drei Schritten zum passenden Teil",
        paragraphs: [],
        list: [
          "Foto vom Typenschild machen. Wo das Schild sitzt, steht in unserem Ratgeber zum Typenschild.",
          "Foto per WhatsApp an 0170 3493494 schicken oder das Anfrageformular nutzen. Schreiben Sie kurz dazu, welches Teil Sie suchen oder was das Gerät macht.",
          "Sie bekommen Rückmeldung, welches Teil passt und ob es verfügbar ist. Abholen können Sie es nach Absprache in Osnabrück, sonst kommt es per Paket.",
        ],
      },
      {
        heading: "Für welche Geräte und Marken?",
        paragraphs: [
          "Ersatzteile gibt es für Waschmaschinen, Wäschetrockner, Geschirrspüler, Kühl- und Gefriergeräte, Backöfen und Herde sowie Kaffeevollautomaten. Dazu gehören gängige Marken wie Miele, Bosch, Siemens, AEG, Bauknecht, Liebherr, Neff und Constructa und viele weitere Fabrikate.",
        ],
      },
      {
        heading: "Aus Osnabrück und Umgebung",
        paragraphs: [
          "Kundinnen und Kunden kommen aus allen Stadtteilen von Osnabrück und aus der Umgebung, etwa aus Georgsmarienhütte, Wallenhorst, Belm, Hasbergen, Bissendorf und Melle. Termine gibt es nach kurzer Absprache, Montag bis Samstag von 8 bis 18 Uhr.",
          "Wer nicht vorbeikommen kann oder weiter weg wohnt: Ersatzteile werden auch in ganz Deutschland per Paket verschickt.",
        ],
      },
      {
        heading: "Ehrliche Beratung vorab",
        paragraphs: [
          "Nicht jedes Ersatzteil lohnt sich für jedes Gerät. Sie bekommen vorab eine offene Einschätzung, ob sich der Kauf für Ihr Gerät rechnet, und auf Wunsch auch Hinweise zu ausgewählten Markengeräten.",
        ],
      },
    ],
    faq: [
      {
        question: "Muss ich vorher einen Termin ausmachen?",
        answer:
          "Ja, bitte kurz vorher per Telefon oder WhatsApp absprechen. Kamal Hannachi führt das Geschäft allein und nimmt sich nach Absprache gern Zeit für Sie.",
      },
      {
        question: "Werden Ersatzteile auch verschickt?",
        answer: "Ja, Ersatzteile werden in ganz Deutschland per Paket verschickt.",
      },
    ],
  },
  "bosch-waschmaschine-pumpt-nicht-ab": {
    intro:
      "Das Programm bleibt stehen und in der Trommel steht noch Wasser? Bevor Sie ein Ersatzteil bestellen, lohnt sich ein Blick auf ein paar einfache Ursachen. Und wenn doch ein Teil fehlt: Welches es ist, entscheidet die Nummer auf dem Typenschild, nicht die Vermutung.",
    sections: [
      {
        heading: "Erst die einfachen Ursachen prüfen",
        paragraphs: ["Sehr oft liegt es gar nicht an einem defekten Bauteil. Prüfen Sie zuerst:"],
        list: [
          "Das Flusensieb vorn unten hinter der kleinen Klappe: Münzen, Haarnadeln, Knöpfe oder Flusen blockieren hier häufig den Ablauf.",
          "Den Ablaufschlauch hinter der Maschine: Ist er geknickt, eingeklemmt oder innen zugesetzt?",
          "Den Abfluss bzw. Siphon, an dem der Schlauch hängt: Ist er verstopft, kann das Wasser nicht ablaufen.",
          "Die Programmwahl: Bei Spülstopp oder ähnlichen Optionen bleibt das Wasser absichtlich in der Trommel.",
        ],
      },
      {
        heading: "Flusensieb sicher reinigen",
        paragraphs: [
          "Ziehen Sie zuerst den Netzstecker. Hat die Maschine heiß gewaschen, lassen Sie das Wasser abkühlen. Legen Sie Handtücher aus und stellen Sie ein flaches Gefäß bereit, denn es kann mehr Wasser kommen, als man erwartet.",
          "Viele Bosch-Modelle haben hinter der Klappe einen kleinen Notentleerungsschlauch. Darüber lassen Sie das Wasser zuerst ab. Danach drehen Sie das Flusensieb langsam heraus, entfernen Fremdkörper und setzen es wieder fest ein. Dahinter sitzt das Flügelrad der Pumpe: Bei gezogenem Netzstecker sollte es sich frei drehen lassen, meist etwas ruckelig.",
        ],
      },
      {
        heading: "Auf den Fehlercode achten",
        paragraphs: [
          "Viele Bosch-Waschmaschinen zeigen bei einem Abpump-Problem einen Fehlercode an, häufig E18 oder F18. Was der Code bei Ihrem Modell genau bedeutet, steht in der Bedienungsanleitung. Notieren Sie ihn, er hilft bei der Suche nach dem richtigen Teil.",
        ],
      },
      {
        heading: "Welches Ersatzteil? Nicht nach Symptomen raten",
        paragraphs: [
          "Läuft das Wasser trotz sauberem Sieb und freiem Schlauch nicht ab, kommen verschiedene Teile in Frage, zum Beispiel:",
        ],
        list: [
          "die Laugenpumpe (Ablaufpumpe),",
          "der Pumpendeckel bzw. Flusensieb-Einsatz,",
          "der Ablaufschlauch oder das Pumpengehäuse.",
        ],
      },
      {
        heading: "Die Nummer entscheidet",
        paragraphs: [
          "Ob wirklich ein Teil defekt ist und welches, lässt sich aus den Anzeichen allein nicht sicher sagen. Die Ursache kann auch in der Elektronik oder im Druckwächter liegen. Bestellen Sie deshalb nicht auf Verdacht.",
          "Bei Bosch-Waschmaschinen sitzt das Typenschild meist am Rand der Türöffnung. Wichtig sind die E-Nr. (zum Beispiel WAN28160) und die FD-Nummer. Schicken Sie ein Foto davon per WhatsApp an 0170 3493494 und beschreiben Sie kurz, was passiert und welcher Fehlercode angezeigt wird. Dann bekommen Sie die Teile, die zu genau Ihrem Modell passen. In Osnabrück können Sie nach Absprache abholen, sonst kommt das Teil per Paket in ganz Deutschland zu Ihnen.",
        ],
      },
      {
        heading: "Sicherheit geht vor",
        paragraphs: [
          "Vor jedem Blick ins Gerät: Netzstecker ziehen und Wasserhahn zudrehen. Die Pumpe ist ein elektrisches Bauteil. Arbeiten an elektrischen Bauteilen gehören in die Hände einer Elektrofachkraft.",
        ],
      },
    ],
    faq: [
      {
        question: "Passt auch eine Laugenpumpe von einem anderen Hersteller?",
        answer:
          "Für viele Modelle gibt es Qualitäts-Alternativen. Anschluss, Befestigung und Stecker müssen aber genau passen. Anhand der E-Nummer lässt sich klären, welche Pumpe für Ihr Gerät in Frage kommt.",
      },
      {
        question: "Muss ich die Waschmaschine nach Osnabrück bringen?",
        answer:
          "Nein. Ein Foto vom Typenschild per WhatsApp genügt. Das passende Teil wird per Paket in ganz Deutschland verschickt oder kann in Osnabrück nach Absprache abgeholt werden.",
      },
    ],
  },
  "miele-tuerdichtung-geraetenummer": {
    intro:
      "Ob Waschmaschine, Geschirrspüler oder Kühlschrank: Miele-Türdichtungen sehen sich oft ähnlich, passen aber nur zu bestimmten Modellen und Baujahren. Mit den Nummern vom Typenschild finden Sie die richtige Dichtung, ohne zu raten.",
    sections: [
      {
        heading: "Welche Nummern auf dem Miele-Typenschild zählen",
        paragraphs: [
          "Auf dem Typenschild eines Miele-Geräts stehen vor allem zwei wichtige Angaben: die Typ- bzw. Modellbezeichnung und die Fabrikationsnummer. Beide zusammen sind wichtig, denn innerhalb eines Modells kann sich die Ausführung je nach Baujahr ändern.",
          "Am einfachsten ist ein scharfes Foto vom ganzen Schild. So geht keine Angabe verloren.",
        ],
      },
      {
        heading: "Wo das Typenschild sitzt",
        paragraphs: ["Die genaue Position hängt vom Gerät ab. Meist finden Sie es hier:"],
        list: [
          "Waschmaschine: rund um die Türöffnung, sichtbar bei geöffneter Tür.",
          "Geschirrspüler: seitlich an der Türkante, sichtbar bei geöffneter Tür.",
          "Kühl- und Gefriergeräte: innen an der Seitenwand, oft in Höhe des Gemüsefachs.",
          "Finden Sie es nicht, hilft die Bedienungsanleitung: Dort ist die Position meist abgebildet.",
        ],
      },
      {
        heading: "Welche Dichtung brauchen Sie?",
        paragraphs: [
          "Bei der Waschmaschine ist es die Türmanschette, der Gummibalg zwischen Tür und Trommel. Beim Geschirrspüler gibt es je nach Modell eine umlaufende Dichtung und eine eigene Dichtung unten an der Tür. Bei Kühl- und Gefriergeräten ist es die Magnetdichtung an der Tür. Bei manchen Geräten ist sie fest mit der Tür verbunden. Ob sie einzeln lieferbar ist, lässt sich anhand der Nummern klären.",
        ],
      },
      {
        heading: "Erst die Ursache klären",
        paragraphs: [
          "Wasser vor dem Gerät oder Eis im Gefrierfach muss nicht an der Dichtung liegen. Bei der Waschmaschine können auch Schläuche, Waschmittelfach oder Flusensieb-Klappe die Ursache sein, beim Kühlschrank eine nicht richtig schließende Tür. Schauen Sie sich die Dichtung genau an: Risse, Löcher, verhärtete oder verformte Stellen sind klare Hinweise.",
        ],
      },
      {
        heading: "So kommen Sie zur passenden Dichtung",
        paragraphs: [
          "Schicken Sie ein Foto vom Typenschild und, wenn möglich, ein Foto der alten Dichtung per WhatsApp an 0170 3493494. Sie bekommen Rückmeldung, welche Original-Dichtung zu Ihrem Gerät passt und ob sie verfügbar ist. In Osnabrück können Sie nach Absprache abholen, sonst kommt das Teil per Paket in ganz Deutschland zu Ihnen.",
        ],
      },
      {
        heading: "Sicherheit geht vor",
        paragraphs: [
          "Vor jedem Blick ins Gerät: Netzstecker ziehen und bei Waschmaschine oder Geschirrspüler den Wasserhahn zudrehen. Arbeiten an elektrischen Bauteilen gehören in die Hände einer Elektrofachkraft.",
        ],
      },
    ],
    faq: [
      {
        question: "Reicht die Modellbezeichnung allein?",
        answer:
          "Oft nicht. Innerhalb eines Modells kann sich die Dichtung je nach Baujahr unterscheiden. Mit Modellbezeichnung und Fabrikationsnummer zusammen lässt sich das passende Teil sicher bestimmen.",
      },
      {
        question: "Gibt es für Miele-Geräte auch Alternativen zum Original?",
        answer:
          "Für manche Modelle ja. Ob eine Alternative genau passt, hängt von Modell und Baujahr ab. Bei Dichtungen ist das Original-Teil meist die sichere Wahl.",
      },
    ],
  },
};

export const ratgeberArticles: RatgeberArticle[] = ratgeberIndex.map((meta) => {
  const text = content[meta.slug];
  if (!text) throw new Error(`Ratgeber: kein Text für "${meta.slug}"`);
  return { ...meta, ...text };
});

export function findRatgeberArticle(slug: string): RatgeberArticle | undefined {
  return ratgeberArticles.find((a) => a.slug === slug);
}

/** Alle Texte eines Artikels (für die Wortprüfung im Test und llms-full.txt). */
export function ratgeberArticleText(article: RatgeberArticle): string {
  return [
    article.title,
    article.seoTitle,
    article.description,
    article.intro,
    article.image.alt,
    ...article.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.list ?? [])]),
    ...(article.faq ?? []).flatMap((f) => [f.question, f.answer]),
  ].join("\n");
}
