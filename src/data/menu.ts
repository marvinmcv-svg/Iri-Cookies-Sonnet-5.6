/**
 * Single source of truth for the shop: used by the website AND the receptionist.
 * Taken from the Iri Cookies menu (canva.link/iricookies-menu) and Instagram bio.
 * Change a price here and everything (totals, chat answers) follows.
 */
export type Lang = "es" | "en";
export type Text = Record<Lang, string>;
export type Category = "classic" | "premium" | "fit";

export const SHOP = {
  whatsapp: "59169078820",
  phoneLabel: "+591 690 78820",
  instagram: "https://www.instagram.com/iri_cookies/",
  menuUrl: "https://www.canva.link/iricookies-menu",
  city: "Santa Cruz, Bolivia",
  timeZone: "America/La_Paz",
  /** Orders are booked at least one day ahead. */
  leadDays: 1,
  /** Set to false to hide the December box. */
  showChristmas: true,
};

export interface Flavor {
  id: string;
  name: string;
  category: Category;
  price: number;
  desc: Text;
  /** Background of the flavor's plate. */
  tint: string;
}

export const FLAVORS: Flavor[] = [
  { id: "chocolate-chip", name: "Chocolate Chip", category: "classic", price: 15, tint: "#f1dcc0",
    desc: { es: "La clásica con chispas de chocolate.", en: "The classic, loaded with chocolate chips." } },
  { id: "red-velvet", name: "Red Velvet", category: "classic", price: 15, tint: "#efc9c6",
    desc: { es: "Masa roja y un centro suave y cremoso.", en: "Red dough with a soft, creamy centre." } },
  { id: "cookies-cream", name: "Cookies & Cream", category: "classic", price: 15, tint: "#e6dcd6",
    desc: { es: "Con trocitos de galletas de cacao y crema.", en: "With cocoa-and-cream cookie pieces." } },
  { id: "smores", name: "S’mores", category: "classic", price: 15, tint: "#f4e2c8",
    desc: { es: "Chocolate y mini marshmallows tostados.", en: "Chocolate and toasted mini marshmallows." } },
  { id: "double-chocolate", name: "Double Chocolate", category: "classic", price: 15, tint: "#e2c9bb",
    desc: { es: "Un favorito para amantes del chocolate.", en: "For people who mean it about chocolate." } },
  { id: "nido", name: "Nido", category: "classic", price: 15, tint: "#f6e8bd",
    desc: { es: "Sabor a leche Nido y cobertura en polvo.", en: "Nido milk flavour under a milk-powder snow." } },
  { id: "salted-caramel", name: "Salted Caramel", category: "classic", price: 15, tint: "#f0d3a4",
    desc: { es: "Caramelo con un toque salado.", en: "Caramel with a pinch of salt." } },
  { id: "biscoff", name: "Lotus Biscoff", category: "premium", price: 20, tint: "#eec89c",
    desc: { es: "Biscoff caramelizado, trozos de galleta y chips de chocolate blanco.", en: "Caramelised Biscoff, biscuit pieces and white chocolate chips." } },
  { id: "nutella", name: "Nutella", category: "premium", price: 20, tint: "#e8c6ae",
    desc: { es: "Para quienes aman el sabor de Nutella y el chocolate.", en: "For the Nutella-and-chocolate devoted." } },
  { id: "fit-double", name: "Double Chocolate Fit", category: "fit", price: 22, tint: "#ddd3c2",
    desc: { es: "Doble chocolate, a tu manera. Consulta ingredientes.", en: "Double chocolate, the fit way. Ask for ingredients." } },
  { id: "fit-chip", name: "Chocolate Chip Fit", category: "fit", price: 20, tint: "#e8ddc4",
    desc: { es: "La versión fit de la clásica. Consulta ingredientes.", en: "The fit take on the classic. Ask for ingredients." } },
];

/** On the menu but without a photo of its own. */
export const NUTELLA_CHURRO = {
  id: "nutella-churro", name: "Nutella Churro", category: "premium" as Category, price: 20, tint: "#efd2a8",
  desc: { es: "Azúcar y canela con un toque de Nutella.", en: "Cinnamon sugar with a touch of Nutella." },
} satisfies Flavor;

export const ALL_FLAVORS: Flavor[] = [...FLAVORS.slice(0, 9), NUTELLA_CHURRO, ...FLAVORS.slice(9)];

/** Flavor photo. Nutella Churro borrows none: the UI draws the brand mark instead. */
export const flavorImage = (id: string): string | null =>
  id === NUTELLA_CHURRO.id ? null : `/cookies/${id}.webp`;

export const BOXES = [
  { size: 6, price: 87 },
  { size: 12, price: 168 },
] as const;
export type BoxSize = (typeof BOXES)[number]["size"];
export const PREMIUM_SURCHARGE = 5;

export interface Extra {
  id: string;
  name: Text;
  price: number;
  desc: Text;
}

export const EXTRAS: Extra[] = [
  { id: "bake-your-own", price: 95, name: { es: "Bake Your Own", en: "Bake Your Own" },
    desc: { es: "Choco-chips para hornear en casa y comer recién hechas.", en: "Choco-chip dough to bake at home and eat warm." } },
  { id: "cookie-pie", price: 65, name: { es: "Cookie Pie S’mores & Nutella", en: "S’mores & Nutella Cookie Pie" },
    desc: { es: "Cookie, Nutella y mini marshmallows tostados para comer a cucharadas.", en: "Cookie, Nutella and toasted mini marshmallows, eaten by the spoonful." } },
  { id: "christmas-box", price: 165, name: { es: "Christmas Cookie Box", en: "Christmas Cookie Box" },
    desc: { es: "8 galletas, 8 sabores. Edición de diciembre.", en: "8 cookies, 8 flavours. December edition." } },
];

export const availableExtras = () => EXTRAS.filter((e) => SHOP.showChristmas || e.id !== "christmas-box");

export const CHRISTMAS_FLAVORS = [
  "Hot Cocoa", "Ginger Bread", "Grinch", "Funfetti", "Santa Claus", "Red Rudolf", "Snowflake", "Frosty the Snowman",
];
