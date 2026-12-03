/**
 * How-to pages for the built-in exercises: Dutch step-by-step instructions,
 * the muscles worked and a start/end photo pair.
 *
 * Photos come from the free-exercise-db (github.com/yuhonas/free-exercise-db),
 * released into the public domain (Unlicense). Each exercise has two: 0 is the
 * start position, 1 the end position. Every step names which one fits it.
 */

export interface HowToStep {
  /** 0 = start position photo, 1 = end position photo. */
  pose: 0 | 1;
  text: string;
}

export interface HowTo {
  primary: string[];
  secondary: string[];
  steps: HowToStep[];
  tip: string;
  /** Shown under the photos when they show a variant of the exercise. */
  photoNote?: string;
}

export const exerciseSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const exercisePhoto = (name: string, pose: 0 | 1 | "t") => `/exercises/${exerciseSlug(name)}/${pose}.jpg`;

/** Steps are written as "0|text" or "1|text": the digit picks the photo. */
const h = (primary: string, secondary: string, steps: string[], tip: string, photoNote?: string): HowTo => ({
  primary: primary.split(", "),
  secondary: secondary ? secondary.split(", ") : [],
  steps: steps.map((s) => ({ pose: s[0] === "1" ? 1 : 0, text: s.slice(2) })),
  tip,
  photoNote,
});

const HOWTO: Record<string, HowTo> = {
  // Borst
  "Bench press": h("Borst", "Triceps, Voorkant schouders", [
    "0|Ga op de bank liggen met je ogen onder de stang. Zet je voeten plat op de grond en trek je schouderbladen naar achteren en omlaag.",
    "0|Pak de stang iets breder dan schouderbreedte en til hem uit het rek. Houd hem met gestrekte armen boven je borst.",
    "1|Laat de stang gecontroleerd zakken tot hij je borst net raakt, ter hoogte van je tepels. Ellebogen ongeveer 45° van je lichaam.",
    "0|Duw de stang krachtig terug omhoog tot je armen gestrekt zijn. Adem uit tijdens het duwen.",
  ], "Houd je billen op de bank en je polsen recht boven je ellebogen."),
  "Incline bench press": h("Bovenkant borst", "Voorkant schouders, Triceps", [
    "0|Zet de bank op 30 tot 45 graden. Ga liggen, voeten plat, schouderbladen naar achteren.",
    "0|Pak de stang iets breder dan schouderbreedte en til hem uit het rek tot boven je bovenborst.",
    "1|Laat de stang zakken tot net onder je sleutelbeenderen.",
    "0|Duw hem terug omhoog tot je armen gestrekt zijn.",
  ], "Een te steile bank maakt er een schouderoefening van; 30° is meestal genoeg."),
  "Decline bench press": h("Onderkant borst", "Triceps, Voorkant schouders", [
    "0|Haak je benen onder de steunen van de decline bank en ga liggen.",
    "0|Pak de stang iets breder dan schouderbreedte en til hem uit met gestrekte armen.",
    "1|Laat hem gecontroleerd zakken naar je onderborst.",
    "0|Duw terug omhoog tot je armen gestrekt zijn.",
  ], "Laat iemand meekijken bij het uitnemen en terugleggen; vanuit deze hoek is dat lastig."),
  "Bench press (dumbbell)": h("Borst", "Triceps, Voorkant schouders", [
    "0|Ga zitten met de dumbbells op je knieën, ga liggen en breng ze naar je schouders.",
    "0|Duw ze omhoog tot boven je borst, handpalmen naar je voeten.",
    "1|Laat ze zakken tot je ellebogen net onder de bank komen en je een rek in je borst voelt.",
    "0|Duw ze terug omhoog en een beetje naar elkaar toe.",
  ], "Dumbbells geven meer bewegingsuitslag dan een stang; gebruik die, maar blijf gecontroleerd."),
  "Incline bench press (dumbbell)": h("Bovenkant borst", "Voorkant schouders, Triceps", [
    "0|Zet de bank op 30 tot 45 graden en ga zitten met de dumbbells op je knieën.",
    "0|Leun achterover en duw de dumbbells omhoog boven je bovenborst.",
    "1|Laat ze gecontroleerd zakken naast je borst.",
    "0|Duw ze terug omhoog tot je armen bijna gestrekt zijn.",
  ], "Houd je schouderbladen tegen de bank gedrukt tijdens de hele set."),
  "Chest fly (dumbbell)": h("Borst", "Voorkant schouders", [
    "0|Ga op een vlakke bank liggen met de dumbbells boven je borst, handpalmen naar elkaar.",
    "0|Buig je ellebogen een klein beetje en houd die hoek vast.",
    "1|Laat de dumbbells in een wijde boog naar buiten zakken tot je een rek in je borst voelt.",
    "0|Breng ze in dezelfde boog terug naar boven, alsof je een boom omhelst.",
  ], "Licht gewicht is genoeg; zwaar maakt er een press van en belast je schouders."),
  "Chest fly (machine)": h("Borst", "Voorkant schouders", [
    "0|Stel de stoel zo in dat de handvatten op borsthoogte zitten. Ga zitten met je rug tegen het kussen.",
    "1|Pak de handvatten met licht gebogen armen; ze staan nu wijd.",
    "0|Breng de handvatten voor je borst naar elkaar toe en knijp je borst aan.",
    "1|Laat ze langzaam terug naar buiten gaan tot je een rek voelt.",
  ], "Houd je borst omhoog en je schouders laag."),
  "Chest press (machine)": h("Borst", "Triceps, Voorkant schouders", [
    "0|Stel de stoel zo in dat de handvatten op borsthoogte zitten.",
    "0|Ga zitten met je rug tegen het kussen en pak de handvatten.",
    "1|Duw de handvatten naar voren tot je armen bijna gestrekt zijn.",
    "0|Laat ze gecontroleerd terugkomen tot je een rek in je borst voelt.",
  ], "Zet je ellebogen niet op slot aan het eind."),
  "Cable crossover": h("Borst", "Voorkant schouders", [
    "0|Zet beide katrollen hoog. Pak de handvatten en zet een stap naar voren, één voet voor de ander.",
    "0|Leun iets voorover, armen wijd en licht gebogen.",
    "1|Trek de handvatten in een boog naar beneden tot ze voor je heupen of borst bij elkaar komen.",
    "0|Laat ze langzaam terug naar buiten gaan.",
  ], "Hoe hoger de katrol, hoe meer je de onderkant van je borst traint."),
  "Bench press (smith)": h("Borst", "Triceps, Voorkant schouders", [
    "0|Leg de bank onder de stang, zodat hij boven je borst hangt.",
    "0|Pak de stang iets breder dan schouderbreedte en draai hem los uit de haken.",
    "1|Laat hem zakken tot hij net je borst raakt.",
    "0|Duw terug omhoog en draai de stang na je laatste herhaling terug in de haken.",
  ], "De stang volgt een vaste baan; leg de bank zo dat die baan op je onderborst eindigt."),
  "Push-up": h("Borst", "Triceps, Voorkant schouders, Core", [
    "0|Zet je handen iets breder dan je schouders op de grond en strek je benen naar achteren.",
    "0|Span je buik en billen aan zodat je lichaam één rechte lijn vormt.",
    "1|Buig je armen en zak tot je borst bijna de grond raakt.",
    "0|Duw jezelf terug omhoog tot je armen gestrekt zijn.",
  ], "Te zwaar? Doe ze op je knieën of met je handen op een bank."),
  "Dips": h("Borst", "Triceps, Voorkant schouders", [
    "0|Zet je handen op de brug en duw jezelf omhoog met gestrekte armen.",
    "0|Leun iets voorover en kruis eventueel je voeten achter je.",
    "1|Buig je armen en zak tot je bovenarmen ongeveer horizontaal zijn.",
    "0|Duw jezelf terug omhoog.",
  ], "Meer voorover leunen = meer borst, rechtop = meer triceps."),
  // Rug
  "Deadlift": h("Onderrug, Hamstrings, Billen", "Bovenbenen, Rug, Onderarmen", [
    "0|Ga met je voeten op heupbreedte staan, de stang boven het midden van je voeten.",
    "0|Buig door je heupen en knieën en pak de stang net buiten je benen. Rug recht, borst omhoog.",
    "1|Duw de grond van je af en kom omhoog tot je rechtop staat; de stang blijft dicht langs je benen.",
    "0|Breng hem gecontroleerd terug naar de grond: eerst je heupen naar achteren, dan je knieën buigen.",
  ], "Je rug blijft de hele tijd recht. Rond hij, dan is het gewicht te zwaar."),
  "Barbell row": h("Rug", "Biceps, Achterkant schouders", [
    "0|Pak de stang op schouderbreedte en sta rechtop met licht gebogen knieën.",
    "0|Buig voorover vanuit je heupen tot je bovenlichaam bijna horizontaal is. Rug recht.",
    "1|Trek de stang naar je buik en knijp je schouderbladen samen.",
    "0|Laat hem gecontroleerd zakken tot je armen gestrekt zijn.",
  ], "Zwaai niet met je bovenlichaam om het gewicht omhoog te krijgen."),
  "T-bar row": h("Rug", "Biceps, Achterkant schouders", [
    "0|Ga over de stang staan en pak het handvat met beide handen.",
    "0|Buig voorover met een rechte rug en licht gebogen knieën.",
    "1|Trek het gewicht naar je borst en knijp je schouderbladen samen.",
    "0|Laat het gecontroleerd zakken tot je armen gestrekt zijn.",
  ], "Houd je borst omhoog; zo blijft je rug recht."),
  "Dumbbell row": h("Rug", "Biceps, Achterkant schouders", [
    "0|Zet één knie en dezelfde hand op een bank. Pak met je andere hand een dumbbell.",
    "0|Houd je rug recht en laat de dumbbell hangen met een gestrekte arm.",
    "1|Trek de dumbbell naar je heup, elleboog dicht langs je lichaam.",
    "0|Laat hem langzaam terug zakken. Doe daarna je andere kant.",
  ], "Denk aan je elleboog naar je broekzak trekken."),
  "Pull-up": h("Rug", "Biceps, Onderarmen", [
    "0|Pak de stang iets breder dan schouderbreedte, handpalmen van je af.",
    "0|Hang met gestrekte armen en span je buik aan.",
    "1|Trek jezelf omhoog tot je kin boven de stang komt.",
    "0|Laat jezelf gecontroleerd zakken tot je armen weer gestrekt zijn.",
  ], "Lukt het nog niet? Gebruik een elastiek of de machine met ondersteuning."),
  "Chin-up": h("Rug, Biceps", "Onderarmen", [
    "0|Pak de stang op schouderbreedte met je handpalmen naar je toe.",
    "0|Hang met gestrekte armen.",
    "1|Trek jezelf omhoog tot je kin boven de stang komt.",
    "0|Laat jezelf gecontroleerd zakken.",
  ], "Door de ondergreep werken je biceps meer mee dan bij een pull-up."),
  "Lat pulldown": h("Rug", "Biceps, Achterkant schouders", [
    "0|Stel het kniekussen in zodat je benen vast zitten. Pak de stang breed vast.",
    "0|Ga zitten met gestrekte armen en leun een klein beetje achterover.",
    "1|Trek de stang naar je bovenborst en breng je ellebogen naar beneden en achteren.",
    "0|Laat de stang gecontroleerd terug omhoog gaan tot je armen gestrekt zijn.",
  ], "Trek de stang voor je hoofd langs, niet erachter."),
  "Seated cable row": h("Rug", "Biceps, Achterkant schouders", [
    "0|Ga zitten met je voeten tegen de steunen en pak het handvat.",
    "0|Zit rechtop met licht gebogen knieën en gestrekte armen.",
    "1|Trek het handvat naar je buik en knijp je schouderbladen samen.",
    "0|Laat het gecontroleerd terug naar voren gaan.",
  ], "Je bovenlichaam blijft stil; alleen je armen en schouderbladen bewegen."),
  "Straight-arm pulldown": h("Rug", "Triceps, Core", [
    "0|Zet de katrol hoog en pak de stang op schouderbreedte.",
    "0|Stap naar achteren, buig iets voorover en houd je armen bijna gestrekt.",
    "1|Duw de stang in een boog naar beneden tot tegen je bovenbenen.",
    "0|Laat hem gecontroleerd terug omhoog gaan.",
  ], "Houd je ellebogen op dezelfde hoek; buig ze niet om meer kracht te zetten."),
  "Row (machine)": h("Rug", "Biceps, Achterkant schouders", [
    "0|Stel de stoel zo in dat de handvatten op borsthoogte zitten.",
    "0|Ga zitten met je borst tegen het kussen en pak de handvatten.",
    "1|Trek de handvatten naar je toe en knijp je schouderbladen samen.",
    "0|Laat ze gecontroleerd terug naar voren gaan.",
  ], "Houd je borst tegen het kussen; dan werkt alleen je rug."),
  "Back extension": h("Onderrug", "Billen, Hamstrings", [
    "0|Stel het kussen zo in dat je heupen er net overheen kunnen buigen. Haak je voeten vast.",
    "1|Laat je bovenlichaam met een rechte rug naar beneden zakken.",
    "0|Kom omhoog tot je lichaam een rechte lijn vormt.",
    "0|Houd even vast en zak opnieuw.",
  ], "Kom niet verder omhoog dan een rechte lijn; overstrekken belast je onderrug."),
  "Shrug (dumbbell)": h("Trapezius", "Onderarmen", [
    "0|Sta rechtop met een dumbbell in elke hand, armen langs je lichaam.",
    "1|Trek je schouders recht omhoog naar je oren.",
    "1|Houd ze een seconde boven.",
    "0|Laat ze langzaam zakken.",
  ], "Rol niet met je schouders; recht omhoog en recht omlaag."),
  // Schouders
  "Overhead press": h("Schouders", "Triceps, Bovenkant borst, Core", [
    "0|Pak de stang iets breder dan schouderbreedte en houd hem op je bovenborst.",
    "0|Span je buik en billen aan, voeten op heupbreedte.",
    "1|Duw de stang recht omhoog boven je hoofd. Beweeg je hoofd even naar achteren om de stang langs te laten.",
    "0|Laat hem gecontroleerd terug zakken naar je bovenborst.",
  ], "Leun niet achterover; houd je ribben omlaag."),
  "Shoulder press (dumbbell)": h("Schouders", "Triceps", [
    "0|Ga zitten op een bank met rugleuning en houd de dumbbells op schouderhoogte.",
    "0|Handpalmen naar voren, ellebogen onder je polsen.",
    "1|Duw de dumbbells omhoog tot je armen bijna gestrekt zijn.",
    "0|Laat ze gecontroleerd terug zakken tot oorhoogte.",
  ], "Houd je rug tegen de leuning."),
  "Shoulder press (machine)": h("Schouders", "Triceps", [
    "0|Stel de stoel zo in dat de handvatten op schouderhoogte zitten.",
    "0|Ga zitten met je rug tegen het kussen en pak de handvatten.",
    "1|Duw de handvatten omhoog tot je armen bijna gestrekt zijn.",
    "0|Laat ze gecontroleerd terug zakken.",
  ], "Zet je ellebogen niet op slot boven."),
  "Arnold press": h("Schouders", "Triceps", [
    "0|Ga zitten met de dumbbells voor je schouders, handpalmen naar je toe.",
    "1|Duw de dumbbells omhoog en draai ondertussen je handen naar voren.",
    "1|Boven zijn je armen bijna gestrekt en wijzen je handpalmen naar voren.",
    "0|Draai bij het zakken terug tot je handpalmen weer naar je toe wijzen.",
  ], "Neem de draai rustig; het is geen wedstrijd."),
  "Lateral raise": h("Zijkant schouders", "Trapezius", [
    "0|Sta rechtop met een dumbbell in elke hand naast je lichaam.",
    "0|Buig je ellebogen een klein beetje.",
    "1|Til de dumbbells zijwaarts op tot schouderhoogte.",
    "0|Laat ze langzaam terug zakken.",
  ], "Leid met je ellebogen en houd je schouders laag, weg van je oren."),
  "Lateral raise (cable)": h("Zijkant schouders", "Trapezius", [
    "0|Zet de katrol laag en ga er zijwaarts naast staan. Pak het handvat met je verste hand.",
    "0|Je arm hangt schuin voor je lichaam, elleboog licht gebogen.",
    "1|Til je arm zijwaarts op tot schouderhoogte.",
    "0|Laat hem langzaam terug zakken. Doe daarna je andere kant.",
  ], "De kabel houdt spanning onderin, waar een dumbbell dat niet doet."),
  "Lateral raise (machine)": h("Zijkant schouders", "Trapezius", [
    "0|Stel de stoel zo in dat je schouders gelijk staan met het draaipunt.",
    "0|Leg je armen tegen de kussens.",
    "1|Duw de kussens zijwaarts omhoog tot schouderhoogte.",
    "0|Laat ze langzaam terug zakken.",
  ], "Duw met je ellebogen, niet met je handen.", "Foto: de beweging met dumbbells; met de machine is hij hetzelfde."),
  "Front raise": h("Voorkant schouders", "Bovenkant borst", [
    "0|Sta rechtop met de dumbbells voor je bovenbenen.",
    "0|Buig je ellebogen een klein beetje.",
    "1|Til de dumbbells voor je op tot schouderhoogte.",
    "0|Laat ze langzaam terug zakken.",
  ], "Niet zwaaien; je lichaam blijft stil."),
  "Rear delt fly": h("Achterkant schouders", "Rug, Trapezius", [
    "0|Ga op het puntje van een bank zitten en buig voorover tot je borst bijna je benen raakt.",
    "0|Laat de dumbbells onder je benen hangen, ellebogen licht gebogen.",
    "1|Til ze zijwaarts op tot je armen in lijn met je schouders zijn.",
    "0|Laat ze langzaam terug zakken.",
  ], "Licht gewicht; de achterkant van je schouder is een kleine spier."),
  "Reverse fly (machine)": h("Achterkant schouders", "Rug, Trapezius", [
    "0|Ga met je borst tegen het kussen zitten en pak de handvatten op schouderhoogte.",
    "0|Je armen zijn gestrekt voor je, ellebogen licht gebogen.",
    "1|Trek de handvatten in een boog naar achteren tot je armen in lijn met je schouders zijn.",
    "0|Laat ze gecontroleerd terug naar voren gaan.",
  ], "Knijp je schouderbladen niet te hard samen; laat je schouders het werk doen."),
  "Face pull": h("Achterkant schouders", "Trapezius, Rug", [
    "0|Zet de katrol op ooghoogte met een touw eraan. Pak de uiteinden met je duimen naar achteren.",
    "0|Stap naar achteren tot je armen gestrekt zijn.",
    "1|Trek het touw naar je gezicht en trek de uiteinden uit elkaar, ellebogen hoog.",
    "0|Laat het gecontroleerd terug naar voren gaan.",
  ], "Goed voor je schoudergezondheid; doe hem gerust bij elke trainingsdag."),
  "Upright row": h("Zijkant schouders, Trapezius", "Biceps", [
    "0|Sta rechtop en pak de stang op schouderbreedte, handpalmen naar je toe.",
    "0|Laat hem hangen voor je bovenbenen.",
    "1|Trek de stang langs je lichaam omhoog tot onder je kin; je ellebogen gaan hoger dan je handen.",
    "0|Laat hem gecontroleerd zakken.",
  ], "Doet je schouder pijn, pak de stang dan breder en ga minder hoog."),
  // Biceps
  "Bicep curl": h("Biceps", "Onderarmen", [
    "0|Sta rechtop met een dumbbell in elke hand, handpalmen naar voren.",
    "0|Houd je ellebogen dicht tegen je lichaam.",
    "1|Buig je armen en til de dumbbells naar je schouders.",
    "0|Laat ze langzaam zakken tot je armen gestrekt zijn.",
  ], "Je ellebogen blijven stil; alleen je onderarmen bewegen."),
  "Barbell curl": h("Biceps", "Onderarmen", [
    "0|Sta rechtop en pak de stang op schouderbreedte, handpalmen naar voren.",
    "0|Ellebogen dicht tegen je lichaam.",
    "1|Buig je armen en til de stang naar je schouders.",
    "0|Laat hem langzaam zakken.",
  ], "Zwaai niet met je rug; dan is het gewicht te zwaar."),
  "EZ-bar curl": h("Biceps", "Onderarmen", [
    "0|Pak de EZ-stang op de schuine stukken, handpalmen schuin naar voren.",
    "0|Sta rechtop met je ellebogen tegen je lichaam.",
    "1|Buig je armen en til de stang naar je schouders.",
    "0|Laat hem langzaam zakken.",
  ], "De schuine greep is prettiger voor je polsen dan een rechte stang."),
  "Hammer curl": h("Biceps, Onderarmen", "", [
    "0|Sta rechtop met een dumbbell in elke hand, handpalmen naar je toe.",
    "0|Houd je ellebogen tegen je lichaam.",
    "1|Buig je armen en til de dumbbells naar je schouders; je handpalmen blijven naar elkaar wijzen.",
    "0|Laat ze langzaam zakken.",
  ], "Traint ook de spier tussen je biceps en onderarm; je arm wordt er breder van."),
  "Incline curl": h("Biceps", "Onderarmen", [
    "0|Zet de bank op ongeveer 45 graden en ga achterover zitten.",
    "0|Laat de dumbbells recht naar beneden hangen, handpalmen naar voren.",
    "1|Buig je armen en til de dumbbells naar je schouders.",
    "0|Laat ze langzaam zakken tot je armen helemaal gestrekt zijn.",
  ], "Door de hoek rekt je biceps verder uit; neem wat minder gewicht."),
  "Preacher curl": h("Biceps", "Onderarmen", [
    "0|Ga zitten en leg de achterkant van je bovenarmen plat op het kussen.",
    "0|Pak de handvatten met je armen bijna gestrekt.",
    "1|Buig je armen tot je handen bij je schouders zijn.",
    "0|Laat ze langzaam zakken, maar zet je ellebogen onderin niet op slot.",
  ], "Je bovenarmen blijven plat op het kussen liggen."),
  "Cable curl": h("Biceps", "Onderarmen", [
    "0|Zet de katrol laag met een stang eraan. Pak hem op schouderbreedte, handpalmen naar boven.",
    "0|Sta rechtop met je ellebogen tegen je lichaam.",
    "1|Buig je armen en trek de stang naar je schouders.",
    "0|Laat hem langzaam zakken.",
  ], "De kabel houdt de spanning op je biceps over de hele beweging."),
  "Concentration curl": h("Biceps", "", [
    "0|Ga op een bank zitten met je benen wijd. Leg je elleboog tegen de binnenkant van je bovenbeen.",
    "0|Laat de dumbbell hangen met een gestrekte arm.",
    "1|Buig je arm en til de dumbbell naar je schouder.",
    "0|Laat hem langzaam zakken. Doe daarna je andere arm.",
  ], "Knijp je biceps boven even extra aan."),
  // Triceps
  "Triceps pushdown": h("Triceps", "", [
    "0|Zet de katrol hoog met een stang eraan. Pak hem op schouderbreedte, handpalmen naar beneden.",
    "0|Houd je ellebogen tegen je lichaam, onderarmen ongeveer horizontaal.",
    "1|Duw de stang naar beneden tot je armen gestrekt zijn.",
    "0|Laat hem gecontroleerd terug omhoog komen tot je onderarmen weer horizontaal zijn.",
  ], "Je ellebogen blijven op dezelfde plek."),
  "Triceps rope pushdown": h("Triceps", "", [
    "0|Zet de katrol hoog met een touw eraan. Pak de uiteinden met je duimen naar boven.",
    "0|Ellebogen tegen je lichaam.",
    "1|Duw het touw naar beneden en trek de uiteinden onderin uit elkaar.",
    "0|Laat het gecontroleerd terug omhoog komen.",
  ], "Het uit elkaar trekken onderin geeft je triceps een extra knijp."),
  "Overhead triceps extension": h("Triceps", "", [
    "0|Zet de katrol laag met een touw eraan. Draai je om en houd het touw achter je hoofd.",
    "0|Stap naar voren, één voet voor de ander, ellebogen naast je hoofd.",
    "1|Strek je armen naar voren en omhoog.",
    "0|Laat het touw gecontroleerd terug achter je hoofd zakken.",
  ], "Deze hoek rekt de lange kop van je triceps; die groeit er goed van."),
  "Skull crusher": h("Triceps", "", [
    "0|Ga op een bank liggen en houd de stang met gestrekte armen boven je borst.",
    "0|Handen op ongeveer schouderbreedte.",
    "1|Buig alleen je ellebogen en laat de stang zakken tot net boven je voorhoofd.",
    "0|Strek je armen terug naar de startpositie.",
  ], "Je bovenarmen blijven stil. Begin licht, de naam zegt genoeg."),
  "Close-grip bench press": h("Triceps", "Borst, Voorkant schouders", [
    "0|Ga op de bank liggen en pak de stang op schouderbreedte.",
    "0|Til hem uit en houd hem boven je borst.",
    "1|Laat hem zakken naar je onderborst, ellebogen dicht langs je lichaam.",
    "0|Duw terug omhoog tot je armen gestrekt zijn.",
  ], "Niet te smal pakken; schouderbreedte is genoeg en spaart je polsen."),
  "Triceps dip (machine)": h("Triceps", "Borst, Voorkant schouders", [
    "0|Ga zitten en pak de handvatten naast je lichaam.",
    "0|Houd je rug rechtop tegen het kussen.",
    "1|Duw de handvatten naar beneden tot je armen gestrekt zijn.",
    "0|Laat ze gecontroleerd terug omhoog gaan.",
  ], "Houd je ellebogen dicht bij je lichaam."),
  "Triceps kickback": h("Triceps", "", [
    "0|Zet één knie en hand op een bank. Pak met je andere hand een dumbbell.",
    "0|Breng je bovenarm langs je lichaam, elleboog 90 graden gebogen.",
    "1|Strek je arm naar achteren tot hij helemaal recht is.",
    "0|Buig hem langzaam terug naar 90 graden.",
  ], "Je bovenarm blijft stil; alleen je onderarm beweegt."),
  // Benen
  "Squat": h("Bovenbenen, Billen", "Hamstrings, Onderrug, Core", [
    "0|Leg de stang op je bovenrug, niet op je nek. Stap uit het rek, voeten op schouderbreedte.",
    "0|Haal diep adem en span je buik aan.",
    "1|Zak door je knieën en heupen tot je bovenbenen minstens horizontaal zijn. Knieën in de richting van je tenen.",
    "0|Duw jezelf terug omhoog tot je rechtop staat.",
  ], "Je hielen blijven op de grond en je borst omhoog."),
  "Front squat": h("Bovenbenen", "Billen, Core", [
    "0|Leg de stang voor op je schouders, ellebogen hoog naar voren.",
    "0|Stap uit het rek, voeten op schouderbreedte.",
    "1|Zak recht naar beneden tot je bovenbenen minstens horizontaal zijn.",
    "0|Duw jezelf terug omhoog, ellebogen hoog.",
  ], "Zakken je ellebogen, dan rolt de stang van je schouders."),
  "Hack squat": h("Bovenbenen", "Billen", [
    "0|Ga met je rug tegen het kussen staan, schouders onder de steunen.",
    "0|Zet je voeten op schouderbreedte op het plateau en ontgrendel de machine.",
    "1|Zak door je knieën tot je bovenbenen horizontaal zijn.",
    "0|Duw jezelf terug omhoog zonder je knieën op slot te zetten.",
  ], "Voeten lager op het plateau = meer bovenbenen."),
  "Leg press": h("Bovenbenen, Billen", "Hamstrings", [
    "0|Ga zitten met je rug plat tegen het kussen en zet je voeten op schouderbreedte op het plateau.",
    "0|Duw het plateau iets omhoog en ontgrendel de beveiliging.",
    "1|Laat het plateau zakken tot je knieën ongeveer 90 graden gebogen zijn.",
    "0|Duw het terug omhoog zonder je knieën op slot te zetten.",
  ], "Laat je onderrug niet van het kussen loskomen onderin."),
  "Goblet squat": h("Bovenbenen, Billen", "Core", [
    "0|Houd een dumbbell of kettlebell rechtop voor je borst.",
    "0|Voeten iets breder dan schouderbreedte, tenen licht naar buiten.",
    "1|Zak diep door je knieën, ellebogen tussen je knieën.",
    "0|Duw jezelf terug omhoog.",
  ], "Fijne oefening om de squat te leren."),
  "Bulgarian split squat": h("Bovenbenen, Billen", "Hamstrings", [
    "0|Leg je achterste voet op een bank en zet je voorste voet een grote stap naar voren.",
    "0|Houd een dumbbell in elke hand.",
    "1|Zak recht naar beneden tot je voorste bovenbeen horizontaal is.",
    "0|Duw jezelf terug omhoog via je voorste hiel. Doe daarna je andere been.",
  ], "Leun iets voorover voor meer billen, rechtop voor meer bovenbenen."),
  "Lunges": h("Bovenbenen, Billen", "Hamstrings", [
    "0|Sta rechtop met een dumbbell in elke hand.",
    "1|Zet een grote stap naar voren en zak tot je achterste knie bijna de grond raakt.",
    "1|Je voorste knie blijft boven je voet.",
    "0|Duw jezelf terug naar de startpositie. Wissel van been.",
  ], "Houd je bovenlichaam rechtop."),
  "Romanian deadlift": h("Hamstrings, Billen", "Onderrug", [
    "0|Sta rechtop met de stang voor je bovenbenen, handen op schouderbreedte.",
    "0|Buig je knieën een klein beetje en houd die hoek vast.",
    "1|Duw je heupen naar achteren en laat de stang langs je benen zakken tot je een rek in je hamstrings voelt.",
    "0|Duw je heupen naar voren en kom terug omhoog.",
  ], "Je rug blijft recht; het buigen komt uit je heupen."),
  "Leg curl": h("Hamstrings", "Kuiten", [
    "0|Ga op je buik liggen met het kussen net boven je enkels.",
    "0|Houd de handvatten vast en druk je heupen tegen de bank.",
    "1|Buig je knieën en trek het kussen naar je billen.",
    "0|Laat het langzaam terug zakken.",
  ], "Laat je heupen niet omhoog komen."),
  "Seated leg curl": h("Hamstrings", "Kuiten", [
    "0|Ga zitten met het kussen achter je enkels en klap het bovenkussen op je bovenbenen.",
    "0|Pak de handvatten vast.",
    "1|Buig je knieën en duw het kussen naar beneden en onder je.",
    "0|Laat het langzaam terugkomen.",
  ], "Zittend rek je je hamstrings meer dan liggend."),
  "Leg extension": h("Bovenbenen", "", [
    "0|Ga zitten met het kussen voor je enkels en je knieën bij het draaipunt.",
    "0|Pak de handvatten vast.",
    "1|Strek je benen tot ze bijna recht zijn.",
    "0|Laat ze langzaam terug zakken.",
  ], "Knijp boven even in je bovenbenen."),
  "Squat (smith)": h("Bovenbenen, Billen", "Hamstrings", [
    "0|Ga onder de stang staan, stang op je bovenrug. Voeten iets voor de stang.",
    "0|Draai de stang los uit de haken.",
    "1|Zak door je knieën tot je bovenbenen horizontaal zijn.",
    "0|Duw jezelf terug omhoog.",
  ], "Met je voeten iets naar voren train je meer je billen."),
  // Billen
  "Hip thrust": h("Billen", "Hamstrings", [
    "0|Ga met je bovenrug tegen een bank zitten, stang over je heupen (gebruik een kussen).",
    "0|Zet je voeten plat op de grond op heupbreedte.",
    "1|Duw je heupen omhoog tot je lichaam van schouders tot knieën een rechte lijn vormt.",
    "0|Laat je heupen gecontroleerd zakken.",
  ], "Knijp je billen boven twee tellen hard aan."),
  "Glute bridge": h("Billen", "Hamstrings", [
    "0|Ga op je rug liggen met je knieën gebogen en je voeten plat op de grond.",
    "0|Armen langs je lichaam.",
    "1|Duw je heupen omhoog tot je lichaam een rechte lijn vormt.",
    "0|Laat je heupen langzaam zakken.",
  ], "Duw door je hielen."),
  "Hip abduction (machine)": h("Billen", "Buitenkant bovenbenen", [
    "0|Ga zitten met de kussens aan de buitenkant van je knieën.",
    "0|Pak de handvatten en zit rechtop.",
    "1|Duw je knieën naar buiten zo ver als je kunt.",
    "0|Laat ze langzaam terug naar binnen gaan.",
  ], "Iets voorover leunen traint je billen meer."),
  "Cable kickback": h("Billen", "Hamstrings", [
    "0|Bevestig een enkelband aan een lage katrol en doe hem om je enkel.",
    "0|Ga voor de katrol staan en houd je vast aan het rek.",
    "1|Duw je been naar achteren tot je bil helemaal is aangespannen.",
    "0|Breng hem langzaam terug. Doe daarna je andere been.",
  ], "Houd je rug recht; je been doet het werk."),
  "Kettlebell swing": h("Billen, Hamstrings", "Onderrug, Schouders, Core", [
    "0|Sta met je voeten iets breder dan schouderbreedte en pak de kettlebell.",
    "0|Duw je heupen naar achteren en zwaai de kettlebell tussen je benen.",
    "1|Duw je heupen krachtig naar voren; de kettlebell zwaait vanzelf omhoog tot borsthoogte.",
    "0|Laat hem terugzwaaien tussen je benen en herhaal.",
  ], "De kracht komt uit je heupen, niet uit je armen."),
  // Kuiten
  "Calf raise": h("Kuiten", "", [
    "0|Ga met je schouders onder de kussens staan en zet de bal van je voeten op de rand.",
    "0|Laat je hielen zakken tot je een rek in je kuiten voelt.",
    "1|Kom zo hoog mogelijk op je tenen.",
    "0|Laat je hielen langzaam weer zakken.",
  ], "Houd boven en onder even stil; niet veren."),
  "Seated calf raise": h("Kuiten", "", [
    "0|Ga zitten met het kussen op je bovenbenen en de bal van je voeten op de rand.",
    "0|Laat je hielen zakken tot je een rek voelt.",
    "1|Duw jezelf zo hoog mogelijk op je tenen.",
    "0|Laat langzaam weer zakken.",
  ], "Zittend train je vooral de diepere kuitspier."),
  // Core
  "Plank": h("Core", "Schouders", [
    "0|Leg je onderarmen op de grond, ellebogen onder je schouders.",
    "0|Strek je benen naar achteren en steun op je tenen.",
    "0|Span je buik en billen aan zodat je lichaam één rechte lijn vormt.",
    "1|Houd deze positie vast en blijf rustig ademen.",
  ], "Hangen je heupen, stop dan de set."),
  "Hanging leg raise": h("Core", "Heupbuigers", [
    "0|Hang aan een stang met gestrekte armen.",
    "0|Houd je benen bij elkaar en span je buik aan.",
    "1|Til je benen omhoog tot je bovenbenen minstens horizontaal zijn.",
    "0|Laat ze langzaam zakken zonder te zwaaien.",
  ], "Te zwaar? Til je knieën in plaats van gestrekte benen."),
  "Cable crunch": h("Core", "", [
    "0|Zet de katrol hoog met een touw eraan. Kniel ervoor en houd het touw naast je hoofd.",
    "0|Buig je heupen iets.",
    "1|Krul je bovenlichaam naar beneden, ellebogen naar je knieën.",
    "0|Kom langzaam terug omhoog.",
  ], "Je heupen blijven stil; je buik rolt je naar beneden."),
  "Crunch": h("Core", "", [
    "0|Ga op je rug liggen met je knieën gebogen en voeten plat.",
    "0|Leg je handen naast je hoofd zonder aan je nek te trekken.",
    "1|Krul je schouders van de grond en span je buik aan.",
    "0|Zak langzaam terug.",
  ], "Klein bewegen is genoeg; je hoeft niet helemaal rechtop."),
  "Russian twist": h("Core", "Schuine buikspieren", [
    "0|Ga zitten met gebogen knieën en leun iets achterover.",
    "0|Houd je handen of een gewicht voor je borst.",
    "1|Draai je bovenlichaam naar links en raak de grond naast je heup.",
    "0|Draai naar rechts en raak daar de grond. Wissel af.",
  ], "Moeilijker: til je voeten van de grond."),
  "Ab wheel": h("Core", "Schouders, Rug", [
    "0|Kniel en pak de handvatten van het wieltje onder je schouders.",
    "0|Span je buik aan.",
    "1|Rol langzaam naar voren tot je lichaam bijna gestrekt is.",
    "0|Trek jezelf met je buik terug naar je knieën.",
  ], "Ga niet verder dan je met een rechte rug kunt."),
  // Onderarmen
  "Farmer's walk": h("Onderarmen, Trapezius", "Core, Benen", [
    "0|Pak een zware dumbbell in elke hand en sta rechtop.",
    "0|Schouders naar achteren, buik aangespannen.",
    "1|Loop met korte, rustige passen vooruit.",
    "0|Zet de dumbbells na je afstand of tijd gecontroleerd neer.",
  ], "Log je afstand of tijd in de notitie van je oefening."),
  "Wrist curl": h("Onderarmen", "", [
    "0|Ga op een bank zitten en leg je onderarmen op je bovenbenen, handpalmen omhoog.",
    "0|Laat de dumbbells met je polsen naar beneden zakken.",
    "1|Krul je polsen omhoog zo ver als je kunt.",
    "0|Laat ze langzaam terug zakken.",
  ], "Licht gewicht en veel herhalingen werkt hier het best."),
};

export const howTo = (name: string): HowTo | undefined => HOWTO[name];
