import { GOOD_DEEDS, IMPROVE, SENDERS, type Child, type DeedId, type LetterData } from "./model";

/**
 * Redacta la carta, el diploma y la etiqueta del sobre a partir de los datos.
 * Es la única fuente del texto: la vista previa y el PDF muestran exactamente lo mismo.
 *
 * Mini lenguaje de las plantillas (solo se aplica a texto nuestro, nunca al del cliente):
 * - {a|b}: forma para un niño o niña | para varios.
 * - {a|b|c|d}: niño | niña | niños | niñas (varios con algún niño → masculino plural).
 * - [a|b]: quien escribe es una sola persona (un Rey o Papá Noel) | son los tres Reyes.
 */

export interface Certificate {
  title: string;
  subtitle: string;
  lead: string;
  name: string;
  body: string;
  badges: string[];
  dateLine: string;
}

export interface ComposedLetter {
  world: "reyes" | "noel";
  heading: string;
  dateLine: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  signatures: string[];
  ps: string;
  /** Cuerpo en puntos para que la carta quepa en un A4 (la vista previa lo escala igual). */
  fontSize: number;
  certificates: Certificate[];
  envelope: { to: string; city: string; from: string; badge: string };
  instructions: string[];
  /** Título del archivo («carta-reyes-magos-lucia»). */
  fileTitle: string;
}

type Ctx = { c: 0 | 1 | 2 | 3; s: 0 | 1 };

export function fill(tpl: string, ctx: Ctx): string {
  return tpl
    .replace(/\{([^{}]*)\}/g, (_, body: string) => {
      const o = body.split("|");
      if (o.length === 4) return o[ctx.c];
      if (o.length === 2) return o[ctx.c >= 2 ? 1 : 0];
      return body;
    })
    .replace(/\[([^[\]]*)\]/g, (_, body: string) => {
      const o = body.split("|");
      return o.length === 2 ? o[ctx.s] : body;
    });
}

/** Quita llaves y corchetes del texto del cliente y espacios sobrantes. */
export function cleanUser(v: string): string {
  return v.replace(/[{}[\]<>]/g, "").replace(/\s+/g, " ").trim();
}

/** Nombre con mayúscula inicial («lucía» → «Lucía», «maría de la o» → «María de la O»). */
export function properName(v: string): string {
  return cleanUser(v)
    .split(" ")
    .map((w, i) => (i > 0 && /^(de|del|la|las|los|y|e)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Texto del cliente que va dentro de una frase: sin punto final (lo pone la plantilla). */
function inner(v: string) {
  return cleanUser(v).replace(/[.;,:\s]+$/, "");
}

/** «a, b y c», con «e» delante de palabras que empiezan por «i» o «hi» (Lucía e Iván). */
export function joinList(items: string[]): string {
  const xs = items.map((x) => x.trim()).filter(Boolean);
  if (xs.length <= 1) return xs[0] ?? "";
  const last = xs[xs.length - 1];
  const y = /^(h?i)(?![aeiouáéó])/i.test(last.normalize("NFD").replace(/[̀-ͯ]/g, "")) ? "e" : "y";
  return `${xs.slice(0, -1).join(", ")} ${y} ${last}`;
}

const NUM = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho"];
export const ageWords = (age: string) => {
  const n = Number(age);
  return Number.isInteger(n) && n > 0 && n < NUM.length ? NUM[n] : age;
};

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Año de la próxima noche de Reyes (enero) y de la próxima Navidad, según la fecha de creación. */
export function seasonYears(now: Date) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const reyes = m === 0 && d <= 6 ? y : y + 1;
  const navidad = m === 11 && d > 25 ? y + 1 : y;
  return { reyes, navidad };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function childCtx(children: Child[], plural: boolean): Ctx {
  const kids = children.length ? children : [{ name: "", gender: "nino", age: "" } as Child];
  const sender: 0 | 1 = plural ? 1 : 0;
  if (kids.length === 1) return { c: kids[0].gender === "nina" ? 1 : 0, s: sender };
  return { c: kids.every((k) => k.gender === "nina") ? 3 : 2, s: sender };
}

/** Insignias del diploma (en tercera persona y sin género). */
const BADGES: Record<DeedId, string> = {
  casa: "Ayuda en casa",
  cole: "Esfuerzo en el cole",
  aprender: "Ganas de aprender",
  compartir: "Generosidad",
  hermanos: "Cariño con sus hermanos",
  amigo: "Amistad",
  valiente: "Valentía",
  ordenar: "Orden",
  comer: "Buen apetito",
  dormir: "Dulces sueños",
  educado: "Buenos modales",
  carino: "Abrazos",
  animales: "Cuidado de su mascota",
  paciencia: "Paciencia",
  deporte: "Esfuerzo en el deporte",
  generoso: "Ayuda a los demás",
};

function pick<T>(list: T[], variant: number): T {
  return list[((variant % list.length) + list.length) % list.length];
}

export function composeLetter(d: LetterData, now: Date = new Date()): ComposedLetter {
  const sender = SENDERS[d.sender];
  const reyes = sender.world === "reyes";
  const kids = d.children.map((k) => ({ ...k, name: properName(k.name), age: Number(k.age) > 0 ? String(Number(k.age)) : "" })).filter((k) => k.name);
  const names = kids.length ? kids.map((k) => k.name) : ["peque"];
  const ctx = childCtx(kids, sender.plural);
  const f = (t: string) => fill(t, ctx);
  const single = names.length === 1;
  const v = d.variant;
  const city = inner(d.city);
  const { reyes: reyesYear, navidad } = seasonYears(now);
  const others = reyes && !sender.plural ? SENDERS.reyes.signatures.filter((s) => s !== sender.signatures[0]) : [];

  const heading = reyes ? (sender.plural ? "Palacio Real de Oriente" : `Palacio Real de Oriente · Despacho de ${sender.short}`) : "Taller de Papá Noel · Polo Norte";
  let dateLine: string;
  if (d.kind === "verdad") dateLine = `${reyes ? "Oriente" : "Polo Norte"}, ${MONTHS[now.getMonth()]} de ${now.getFullYear()}`;
  else if (reyes) dateLine = `Oriente, ${d.moment === "despues" ? "6" : "5"} de enero de ${reyesYear}`;
  else dateLine = `Polo Norte, ${d.moment === "despues" ? "25" : "24"} de diciembre de ${navidad}`;

  const greeting = `${f(pick(["{Querido|Querida|Queridos|Queridas}", "{Queridísimo|Queridísima|Queridísimos|Queridísimas}"], v))} ${joinList(names)}:`;
  const paragraphs: string[] = [];
  let closing: string;
  let psDefault: string;

  if (d.kind === "ilusion") {
    // 1. Saludo: cómo ha llegado su carta o que ya han pasado por casa.
    let open: string;
    if (d.moment === "despues") {
      open = reyes
        ? pick([
            "Si {estás|estáis} leyendo esta carta, es que esta noche [he pasado|hemos pasado] por {tu|vuestra} casa. [He entrado|Hemos entrado] sin hacer ruido mientras {dormías|dormíais}, y no [he querido irme|hemos querido irnos] sin dejar{te|os} unas palabras.",
            "Ya [he pasado|hemos pasado] por {tu|vuestra} casa. Mientras {dormías|dormíais}, [he dejado|hemos dejado] los regalos con muchísimo cuidado, y antes de seguir el viaje [he querido|hemos querido] escribir{te|os} esta carta.",
          ], v)
        : pick([
            "Si {estás|estáis} leyendo esta carta, es que anoche pasé por {tu|vuestra} casa con mi trineo. Entré sin hacer ruido mientras {dormías|dormíais}, y no quise irme sin dejar{te|os} unas palabras.",
            "¡Ya he pasado por {tu|vuestra} casa! Mientras {dormías|dormíais}, dejé los regalos junto al árbol con muchísimo cuidado, y antes de volver al Polo Norte quise escribir{te|os} esta carta.",
          ], v);
    } else {
      open = reyes
        ? pick([
            "Hace unos días llegó a [mi|nuestro] palacio de Oriente {tu carta|vuestra carta}, y la [he leído|hemos leído] despacito, a la luz de la estrella que [me guía|nos guía] cada año.",
            "Un paje real [me ha traído|nos ha traído] {tu carta|vuestra carta} en mano, y [no he podido|no hemos podido] esperar ni un día para contestar{te|os}.",
            "En pleno viaje, mientras los camellos descansaban junto a un oasis, [he leído|hemos leído] {tu carta|vuestra carta} una y otra vez.",
          ], v)
        : pick([
            "Hace unos días llegó al Polo Norte {tu carta|vuestra carta}, y la he leído junto a la chimenea del taller mientras los elfos terminaban de envolver regalos.",
            "Un elfo cartero ha llegado corriendo a mi despacho con {tu carta|vuestra carta}, ¡y no he podido esperar ni un día para contestar{te|os}!",
            "Aquí en el Polo Norte no para de nevar, pero {tu carta|vuestra carta} ha llegado sana y salva, y la he leído con una taza de chocolate caliente.",
          ], v);
    }
    let p1 = f(open);
    const ages = kids.map((k) => k.age).filter(Boolean);
    if (single && kids[0]?.age) p1 += " " + f(`¡${cap(ageWords(kids[0].age))} ${kids[0].age === "1" ? "año" : "años"} ya! Qué mayor {estás|estáis}.`);
    else if (!single && ages.length === kids.length)
      p1 += " " + joinList(kids.map((k, i) => `${k.name} con ${ageWords(k.age)}${i === 0 ? (k.age === "1" ? " año" : " años") : ""}`)) + ": ¡qué mayores estáis!";
    if (city) {
      const ride = reyes ? (sender.plural ? "Nuestros camellos ya se saben" : "Mi camello ya se sabe") : "Mis renos ya se saben";
      p1 += d.moment === "despues" ? ` El camino hasta ${city} ha sido largo, pero ha merecido la pena.` : ` ${ride} de memoria el camino hasta ${city}.`;
    }
    paragraphs.push(p1);

    // 2. Lo que ha hecho bien este año.
    const deeds = d.deeds.map((id) => f(GOOD_DEEDS[id].text));
    const informants = reyes
      ? pick(["[Mis pajes reales me han contado|Nuestros pajes reales nos han contado] que este año", "Desde Oriente lo [he visto|hemos visto] todo, y [sé|sabemos] que este año"], v)
      : pick(["Mis elfos, que lo apuntan todo en su gran libro, me han contado que este año", "Desde el Polo Norte lo he visto todo, y sé que este año"], v);
    let p2 = f(informants) + " " + (deeds.length ? joinList(deeds) : f("{has sido un niño estupendo|has sido una niña estupenda|habéis sido unos niños estupendos|habéis sido unas niñas estupendas}")) + ".";
    const hl = inner(d.highlight);
    if (hl) p2 += " " + f("Y hay algo que [me ha hecho|nos ha hecho] especialmente [feliz|felices]: ") + hl + ".";
    p2 += " " + f("[Estoy muy orgulloso|Estamos muy orgullosos] de {ti|ti|vosotros|vosotras}.");
    paragraphs.push(p2);

    // 3. Lo que ha pedido (sin prometer nada concreto: eso lo deciden los padres).
    const gifts = d.gifts.map(inner).filter(Boolean);
    let p3 = "";
    if (gifts.length) p3 = f("[He leído|Hemos leído] con mucha atención lo que [me|nos] {pides|pedís}: ") + joinList(gifts) + ". ";
    if (d.moment === "despues") p3 += f(reyes ? "Ojalá, al abrir los paquetes, {notes|notéis} todo el cariño con el que [los he preparado|los hemos preparado]." : "Ojalá, al abrir los paquetes, {notes|notéis} todo el cariño con el que los elfos y yo los hemos preparado.");
    else p3 += f(reyes ? "[Mis pajes ya están|Nuestros pajes ya están] preparando los paquetes con muchísimo cuidado, y [haré|haremos] todo lo posible para que la noche de Reyes sea muy especial." : "Los elfos ya trabajan en el taller a toda máquina, y haré todo lo posible para que la Nochebuena sea muy especial.");
    paragraphs.push(p3.trim());

    // 4. Un pequeño reto para el año que viene.
    const improve = [...d.improve.map((id) => f(IMPROVE[id].text)), inner(d.improveCustom)].filter(Boolean);
    if (improve.length)
      paragraphs.push(f("{Te|Os} [pido|pedimos] solo un pequeño favor para el año que viene: ") + joinList(improve) + ". " + f("[Sé|Sabemos] que lo {vas a conseguir|vais a conseguir}, porque {eres capaz|eres capaz|sois capaces|sois capaces} de cosas increíbles."));

    // 5. La noche mágica y saludos a la familia.
    let p5 = f(
      d.moment === "despues"
        ? reyes
          ? "Ahora [tengo|tenemos] que seguir el viaje, porque aún quedan muchas casas por visitar antes de que salga el sol."
          : "Ahora tengo que volver al Polo Norte antes de que amanezca, que los renos están deseando descansar."
        : reyes
          ? "Cuando llegue la noche del 5 de enero y todo esté en silencio, [pasaré|pasaremos] por {tu|vuestra} casa. {Recuerda|Recordad} dejar un poco de agua para [mi camello|los camellos] y acostar{te|os} prontito: la magia solo funciona cuando los niños duermen."
          : "La noche del 24, cuando todo esté en silencio, pasaré por {tu|vuestra} casa. {Recuerda|Recordad} dejarme unas galletas y un vaso de leche, una zanahoria para los renos, y acostar{te|os} prontito: la magia solo funciona cuando los niños duermen.",
    );
    const family = inner(d.family);
    if (family) p5 += " " + f("{Dale|Dadle} un abrazo muy fuerte de [mi|nuestra] parte a ") + family + ".";
    paragraphs.push(p5);

    closing = f(pick([reyes ? "Con todo [mi|nuestro] cariño desde Oriente," : "Con todo mi cariño desde el Polo Norte,", "Un abrazo enorme,"], v));
    psDefault = reyes
      ? sender.plural
        ? pick([
            `Baltasar dice que ${f("{tienes la sonrisa más bonita|tenéis las sonrisas más bonitas}")} de ${city || "todo el reino"}.`,
            f("Los camellos también {te|os} mandan saludos, y dicen que no se olvidan de {ti|ti|vosotros|vosotras}."),
            f("Gaspar ha guardado {tu carta|vuestra carta} en el cofre de las cartas más bonitas del año."),
          ], v)
        : f(`Mis compañeros ${joinList(others)} también {te|os} mandan un abrazo enorme.`)
      : pick([
          f("Los renos también {te|os} mandan saludos. ¡El más pequeño dice que {eres su favorito|eres su favorita|sois sus favoritos|sois sus favoritas}!"),
          f("Los elfos han colgado {tu carta|vuestra carta} en la pared del taller, junto a las más bonitas del año."),
        ], v);
  } else {
    // Carta del secreto.
    const age = single && kids[0]?.age ? `Con ${ageWords(kids[0].age)} ${kids[0].age === "1" ? "año" : "años"} ya {haces|hacéis}` : "Ya {haces|hacéis}";
    paragraphs.push(
      f(`Esta es la carta más especial que {te|os} [he|hemos] escrito nunca. ${age} preguntas muy listas, y eso significa que {estás listo|estás lista|estáis listos|estáis listas} para conocer uno de los secretos mejor guardados del mundo.`),
    );
    paragraphs.push(
      f(
        reyes
          ? "Hace muchísimo tiempo, tres sabios de Oriente siguieron una estrella para llevar regalos a un niño recién nacido. Desde entonces, cada noche del 5 de enero, la ilusión de aquel viaje entra en millones de casas. Pero hay tantos niños en el mundo que [ni mis compañeros ni yo podríamos|nosotros solos no podríamos] llegar a todos. Por eso, en cada casa, [elijo|elegimos] a [mis|nuestros] mejores ayudantes: las personas que más quieren a cada niño."
          : "Hace muchísimo tiempo empecé a repartir regalos en Nochebuena, y desde entonces la ilusión de esa noche entra en millones de casas. Pero hay tantos niños en el mundo que ni con todos mis elfos podría llegar a todos. Por eso, en cada casa, elijo a mis mejores ayudantes: las personas que más quieren a cada niño.",
      ),
    );
    const helpers = inner(d.helpers) || f("{tu familia|vuestra familia}");
    let p3 = f("En {tu|vuestra} casa, [mis|nuestros] ayudantes secretos han sido siempre ") + helpers + ". " + f("Cada año leían {tu carta|vuestras cartas}, guardaban el secreto y elegían cada regalo pensando en {ti|ti|vosotros|vosotras}.");
    const memory = inner(d.memory);
    if (memory) p3 += " " + f("¿{Te acuerdas|Os acordáis} de ") + memory + "? Eso también fue cosa suya.";
    p3 += " " + f(`Y aun así, todo era de verdad: la magia de ${reyes ? "los Reyes Magos" : "Papá Noel"} es exactamente eso, el cariño de quienes {te|os} quieren convertido en sorpresa.`);
    paragraphs.push(p3);
    const title = reyes ? f("{Paje Real|Paje Real|Pajes Reales|Pajes Reales} de Oriente") : f("{Elfo Honorario|Elfa Honoraria|Elfos Honorarios|Elfas Honorarias} de Papá Noel");
    const siblings = inner(d.siblings);
    paragraphs.push(
      f(`¿Significa esto que la magia se acaba? ¡Todo lo contrario! Ahora que {conoces|conocéis} el secreto, {pasas|pasáis} a formar parte de él. Desde hoy {eres|sois} ${title}, y {te|os} [encargo|encargamos] una misión muy importante: guardar el secreto para que `) +
        (siblings ? `${siblings} y todos los niños que todavía creen sigan viviendo la ilusión.` : f("los más pequeños sigan viviendo la ilusión igual que la {viviste tú|viviste tú|vivisteis vosotros|vivisteis vosotras}.")),
    );
    paragraphs.push(
      f("Y {recuerda|recordad}: mientras {sigas|sigáis} disfrutando de sorprender a los demás, de compartir y de hacer feliz a quien {quieres|queréis}, [seguiré|seguiremos] viviendo en {tu corazón|vuestros corazones}. Esa es la verdadera magia, y ya nunca se acaba."),
    );
    closing = f("Con todo [mi|nuestro] cariño y [mi|nuestra] confianza,");
    psDefault = f("Ahora este secreto también es {tuyo|vuestro}. [Sé|Sabemos] que lo {cuidarás|cuidaréis} muy bien.");
  }

  const psUser = cleanUser(d.ps).replace(/^p\.?\s*d\.?\s*:?\s*/i, "");
  const ps = "P. D.: " + (psUser || psDefault);

  // Texto escrito a mano: sustituye a los párrafos generados (el saludo, la firma y la P. D. se mantienen).
  const own = d.body
    .split(/\n\s*\n/)
    .map(cleanUser)
    .filter(Boolean);
  const finalParagraphs = own.length ? own : paragraphs.filter(Boolean);

  // Diplomas: uno por niño o niña.
  const certYear = reyes ? reyesYear : navidad;
  const badges = d.kind === "ilusion" ? d.deeds.map((id) => BADGES[id]).slice(0, 4) : [];
  const certificates: Certificate[] = (kids.length ? kids : [{ name: "peque", gender: "nino" as const, age: "" }]).map((k) => {
    const g = (t: string) => fill(t, { c: k.gender === "nina" ? 1 : 0, s: sender.plural ? 1 : 0 });
    const certDate = reyes ? `Oriente, 6 de enero de ${certYear}` : `Polo Norte, 25 de diciembre de ${certYear}`;
    if (d.kind === "verdad")
      return {
        title: "Nombramiento",
        subtitle: reyes ? "Paje Real de Oriente" : g("{Elfo Honorario|Elfa Honoraria|Elfos Honorarios|Elfas Honorarias}"),
        lead: reyes ? (sender.plural ? "Sus Majestades los Reyes Magos de Oriente nombran a" : `Su Majestad el Rey ${sender.short} nombra a`) : "Papá Noel nombra a",
        name: k.name,
        body: reyes
          ? g("Paje Real, {guardián|guardiana|guardianes|guardianas} del gran secreto y ayudante oficial de la magia de los Reyes, con todos los honores y una única misión: mantener viva la ilusión.")
          : g("{Elfo Honorario|Elfa Honoraria|Elfos Honorarios|Elfas Honorarias} del Polo Norte, {guardián|guardiana|guardianes|guardianas} del gran secreto y ayudante oficial de la magia de la Navidad, con una única misión: mantener viva la ilusión."),
        badges: [],
        dateLine: `${reyes ? "Oriente" : "Polo Norte"}, ${MONTHS[now.getMonth()]} de ${now.getFullYear()}`,
      };
    return reyes
      ? {
          title: "Diploma Real",
          subtitle: "de Buen Comportamiento",
          lead: sender.plural ? "Sus Majestades los Reyes Magos de Oriente conceden este diploma a" : `Su Majestad el Rey ${sender.short} concede este diploma a`,
          name: k.name,
          body: g(`por su buen corazón, su esfuerzo y todo lo que ha hecho bien durante el año. Con este diploma queda ${"{inscrito|inscrita|inscritos|inscritas}"} en el Libro Real de ${certYear}.`),
          badges,
          dateLine: certDate,
        }
      : {
          title: "Certificado Oficial",
          subtitle: "Lista de Niños Buenos",
          lead: "Papá Noel certifica que",
          name: k.name,
          body: `está en la Lista de Niños Buenos de la Navidad de ${certYear}, por su buen corazón y por todo lo que ha hecho bien durante el año.`,
          badges,
          dateLine: certDate,
        };
  });

  const instructions = [
    "Imprime en A4, a ser posible en papel algo grueso (de 120 a 160 g), sin márgenes o con «ajustar a la página».",
    "Dobla la carta en tres o enróllala como un pergamino y átala con una cinta.",
    "Recorta la etiqueta y pégala en un sobre. Cierra con uno de los sellos de lacre.",
    d.kind === "verdad"
      ? "Elige un momento tranquilo, dale la carta y quédate a su lado mientras la lee: seguro que tiene preguntas. El nombramiento es su recuerdo."
      : reyes
        ? d.moment === "despues"
          ? "Déjala encima de los regalos la mañana del 6 de enero, con el diploma dentro del sobre."
          : "Déjala en el buzón o junto a sus zapatos unos días antes del 5 de enero, con el diploma dentro del sobre."
        : d.moment === "despues"
          ? "Déjala junto al árbol la mañana del 25 de diciembre, con el certificado dentro del sobre."
          : "Déjala en el buzón unos días antes de Nochebuena, con el certificado dentro del sobre.",
  ];

  return {
    world: reyes ? "reyes" : "noel",
    heading,
    dateLine,
    greeting,
    paragraphs: finalParagraphs,
    closing,
    signatures: [...sender.signatures],
    ps,
    fontSize: fitFontSize(finalParagraphs, greeting.length + ps.length),
    certificates,
    envelope: {
      to: `Para ${joinList(names)}`,
      city,
      from: reyes ? "Correo Real de Oriente" : "Correo del Polo Norte",
      badge: d.kind === "verdad" ? "Muy secreto" : reyes ? "Entrega en mano · Paje real" : "Entrega especial · Trineo",
    },
    instructions,
    fileTitle: `${d.kind === "verdad" ? "carta-secreto" : reyes ? "carta-reyes-magos" : "carta-papa-noel"}-${names[0]}`,
  };
}

/**
 * Tamaño del cuerpo para que todo quepa en el hueco de la carta (A4, 455 × 470 pt aprox.).
 * Estimación por párrafo con la anchura media de la letra Cormorant (~0,37 em, medida en PDF reales).
 */
export const LETTER_BOX = { width: 440, height: 465 };
export function fitFontSize(paragraphs: string[], extraChars: number): number {
  for (let size = 16; size >= 9; size -= 0.25) {
    const perLine = LETTER_BOX.width / (size * 0.37);
    const lines = paragraphs.reduce((a, p) => a + Math.ceil(p.length / perLine), 0) + Math.ceil(extraChars / perLine) + 2;
    const height = lines * size * 1.42 + paragraphs.length * size * 0.55;
    if (height <= LETTER_BOX.height) return size;
  }
  return 9;
}
