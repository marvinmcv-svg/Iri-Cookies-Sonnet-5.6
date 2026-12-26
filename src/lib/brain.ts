/**
 * Offline receptionist: answers from the menu when the AI service is unavailable.
 * Deliberately small; anything it can't answer goes to a human on WhatsApp.
 */
import { ALL_FLAVORS, BOXES, EXTRAS, PREMIUM_SURCHARGE, SHOP, type Lang } from "../data/menu.ts";

export interface Reply {
  text: string;
  /** Show a "continue on WhatsApp" button prefilled with this message. */
  handoff?: string;
  /** Jump to a section of the page. */
  goto?: { href: string; label: string };
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "");
const has = (s: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(s));

export function answer(input: string, lang: Lang): Reply {
  const s = norm(input);
  const es = lang === "es";
  const names = (c: string) => ALL_FLAVORS.filter((f) => f.category === c).map((f) => f.name).join(", ");
  const extra = (id: string) => EXTRAS.find((e) => e.id === id)!;

  if (has(s, "evento", "carrito", "cumple", "boda", "event", "cart", "party", "wedding"))
    return { text: es ? "Alquilamos el carrito de IriCookies para cumpleaños, celebraciones y eventos. Deja la fecha, el lugar y el tipo de evento y te cotizamos." : "You can rent the IriCookies cart for birthdays, celebrations and events. Leave the date, place and event type for a quote.", goto: { href: "#carrito", label: es ? "Ver el carrito" : "See the cart" } };
  if (has(s, "alerg", "gluten", "lactosa", "azucar", "ingredient", "allerg", "sugar", "vegan", "nuez", "mani", "nut\\b"))
    return { text: es ? "Para ingredientes y alergias prefiero que te responda una persona, así no hay errores." : "For ingredients and allergies a person should answer you, so there are no mistakes.", handoff: es ? "Hola IriCookies, tengo una consulta sobre ingredientes/alergias: " : "Hi IriCookies, I have a question about ingredients/allergies: " };
  if (has(s, "navidad", "christmas") && SHOP.showChristmas)
    return { text: es ? `La Christmas Cookie Box trae 8 sabores por ${extra("christmas-box").price} Bs. Es edición de diciembre, así que confirma disponibilidad por WhatsApp.` : `The Christmas Cookie Box has 8 flavours for ${extra("christmas-box").price} Bs. It’s a December edition, so check availability on WhatsApp.`, handoff: es ? "Hola IriCookies, ¿todavía tienen la Christmas Cookie Box?" : "Hi IriCookies, is the Christmas Cookie Box still available?" };
  if (has(s, "delivery", "envio", "entrega", "recoj", "pickup", "pick up", "donde", "direccion", "where", "ubic"))
    return { text: es ? `Estamos en ${SHOP.city} y hacemos delivery o pickup. La dirección y el costo de envío se coordinan por WhatsApp.` : `We’re in ${SHOP.city}, with delivery or pickup. Address and delivery fee are arranged on WhatsApp.`, handoff: es ? "Hola IriCookies, quiero consultar sobre delivery a: " : "Hi IriCookies, I’d like to ask about delivery to: " };
  if (has(s, "cuando", "anticip", "horario", "hoy", "manana", "when", "today", "tomorrow", "hours"))
    return { text: es ? "Agenda tu pedido con un día de anticipación. Para algo urgente, pregunta por WhatsApp." : "Book your order one day ahead. For anything urgent, ask on WhatsApp.", handoff: es ? "Hola IriCookies, ¿tienen disponibilidad para: " : "Hi IriCookies, do you have availability for: " };
  if (has(s, "fit"))
    return { text: es ? `Fit: Double Chocolate Fit 22 Bs y Chocolate Chip Fit 20 Bs.` : `Fit range: Double Chocolate Fit 22 Bs and Chocolate Chip Fit 20 Bs.`, goto: { href: "#sabores", label: es ? "Ver sabores" : "See flavours" } };
  if (has(s, "pie"))
    return { text: `${extra("cookie-pie").name[lang]}: ${extra("cookie-pie").price} Bs. ${extra("cookie-pie").desc[lang]}`, goto: { href: "#mas", label: es ? "Verlo" : "See it" } };
  if (has(s, "bake", "hornear"))
    return { text: `Bake Your Own: ${extra("bake-your-own").price} Bs. ${extra("bake-your-own").desc[lang]}`, goto: { href: "#mas", label: es ? "Verlo" : "See it" } };
  if (has(s, "precio", "cuesta", "cuanto", "vale", "price", "cost", "how much", "caja", "box", "pack"))
    return { text: es ? `Clásicas 15 Bs, premium 20 Bs. Caja de 6: ${BOXES[0].price} Bs. Caja de 12: ${BOXES[1].price} Bs. En cajas, cada premium suma ${PREMIUM_SURCHARGE} Bs.` : `Classics 15 Bs, premium 20 Bs. Box of 6: ${BOXES[0].price} Bs. Box of 12: ${BOXES[1].price} Bs. In boxes each premium cookie adds ${PREMIUM_SURCHARGE} Bs.`, goto: { href: "#caja", label: es ? "Armar mi caja" : "Build my box" } };
  if (has(s, "sabor", "menu", "tienen", "flavo", "what do you"))
    return { text: es ? `Clásicas: ${names("classic")}. Premium: ${names("premium")}. Fit: ${names("fit")}.` : `Classics: ${names("classic")}. Premium: ${names("premium")}. Fit: ${names("fit")}.`, goto: { href: "#sabores", label: es ? "Ver sabores" : "See flavours" } };
  if (has(s, "pedi", "order", "comprar", "quiero", "buy"))
    return { text: es ? "¡Vamos! Arma tu caja, o escríbenos directo y lo vemos juntos." : "Let’s do it. Build your box, or message us and we’ll sort it out together.", goto: { href: "#caja", label: es ? "Armar mi caja" : "Build my box" }, handoff: es ? "Hola IriCookies, quiero hacer un pedido." : "Hi IriCookies, I’d like to order." };
  if (has(s, "hola", "buenas", "hello", "hi\\b", "hey"))
    return { text: es ? "¡Hola! Puedo contarte sabores, precios, delivery o ayudarte a pedir. ¿Qué se te antoja?" : "Hi! I can tell you about flavours, prices and delivery, or help you order. What are you craving?" };
  return { text: es ? "Eso mejor te lo responde una persona del equipo." : "Someone from the team is better placed to answer that.", handoff: input.slice(0, 300) };
}
