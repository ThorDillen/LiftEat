/** Product photos from Open Food Facts and food icons for everything else. */

/** Open Food Facts stores images under the barcode split into folders (871/047/730/0160). */
const codePath = (code: string) => (code.length > 8 ? code.replace(/^(\d{3})(\d{3})(\d{3})(\d+)$/, "$1/$2/$3/$4") : code);

/**
 * The small front photo of a product, from the "selected front image" info
 * in search results ({ nl: { rev }, fr: { rev } }). Dutch first.
 */
export function offFrontImage(code: string, front: unknown): string | undefined {
  if (!front || typeof front !== "object") return undefined;
  const byLang = front as Record<string, { rev?: number }>;
  const lang = ["nl", "en", "fr", "de"].find((l) => byLang[l]?.rev) ?? Object.keys(byLang).find((l) => byLang[l]?.rev);
  if (!lang) return undefined;
  return `https://images.openfoodfacts.org/images/products/${codePath(code)}/front_${lang}.${byLang[lang].rev}.200.jpg`;
}

/** Only images from these sources are shown (data URLs are our own thumbnails). */
export const safeImage = (src?: string) =>
  src && (src.startsWith("https://images.openfoodfacts.org/") || src.startsWith("data:image/jpeg;base64,")) ? src : undefined;

const ICONS: [RegExp, string][] = [
  [/\bei(eren)?\b|omelet/i, "🥚"],
  [/banaan/i, "🍌"], [/appel/i, "🍎"], [/aardbei/i, "🍓"], [/druif|druiven/i, "🍇"], [/sinaasappel|mandarijn/i, "🍊"],
  [/blauwe bes|bessen/i, "🫐"], [/peer\b/i, "🍐"], [/ananas/i, "🍍"], [/mango/i, "🥭"], [/avocado/i, "🥑"],
  [/broccoli|spinazie|sla\b|groente|bonen|erwt/i, "🥦"], [/wortel/i, "🥕"], [/tomaat/i, "🍅"], [/komkommer/i, "🥒"], [/paprika/i, "🫑"],
  [/aardappel|friet|patat/i, "🥔"], [/rijst/i, "🍚"], [/pasta|spaghetti|macaroni|penne|noodle/i, "🍝"],
  [/havermout|muesli|granola|cornflakes|ontbijtgranen/i, "🥣"], [/kwark|yoghurt|skyr/i, "🥣"],
  [/brood|boterham|beschuit|cracker|wrap|bagel|croissant/i, "🍞"], [/pizza/i, "🍕"], [/burger|hamburger/i, "🍔"],
  [/kip|chicken|kalkoen/i, "🍗"], [/gehakt|rund|biefstuk|steak|varken|vlees|worst|ham\b|spek/i, "🥩"],
  [/zalm|tonijn|vis\b|kabeljauw|garnaal|haring|makreel/i, "🐟"],
  [/kaas/i, "🧀"], [/melk|milk|karnemelk/i, "🥛"], [/whey|eiwitshake|proteïne|protein|shake/i, "🥤"],
  [/pinda|noot|noten|amandel|cashew|walnoot/i, "🥜"], [/chocola|reep|bar\b/i, "🍫"], [/koek|biscuit|cookie/i, "🍪"],
  [/taart|cake|gebak/i, "🍰"], [/ijs\b/i, "🍨"], [/chips/i, "🥔"], [/koffie/i, "☕"], [/thee\b/i, "🍵"],
  [/sap|juice|frisdrank|cola|limonade/i, "🧃"], [/bier|wijn/i, "🍷"], [/soep|saus|stoof|curry/i, "🍲"], [/salade/i, "🥗"],
  [/sushi/i, "🍣"], [/taco|burrito/i, "🌮"], [/honing|jam\b|pindakaas/i, "🍯"], [/olie|boter/i, "🧈"],
];

/** A recognizable icon from the food's name, with a plate as fallback. */
export function foodIcon(name: string): string {
  for (const [re, icon] of ICONS) if (re.test(name)) return icon;
  return "🍽️";
}
