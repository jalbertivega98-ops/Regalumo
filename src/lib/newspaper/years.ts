/**
 * «Ese año también fue noticia»: hechos reales y conocidos de cada año, para la sección
 * opcional del periódico. Es lo que más busca la gente («periódico del día que naciste»).
 *
 * Reglas editoriales:
 * - Solo hechos ampliamente documentados y fáciles de comprobar (España, mundo, cultura, ciencia, deporte).
 * - Tono de regalo: se evitan tragedias y temas que dividen, salvo hechos que marcaron a todo el mundo.
 * - Frases cortas (caben en la columna lateral del A3).
 */
export const YEAR_FACTS: Record<number, [string, string, string]> = {
  1940: ["Chaplin estrena «El gran dictador»", "Disney estrena «Pinocho» y «Fantasía»", "Se descubren las pinturas de la cueva de Lascaux"],
  1941: ["Se crea RENFE", "Orson Welles estrena «Ciudadano Kane»", "Estados Unidos entra en la Segunda Guerra Mundial"],
  1942: ["Se estrena «Casablanca»", "Cela publica «La familia de Pascual Duarte»", "Fermi logra la primera reacción nuclear en cadena controlada"],
  1943: ["Se publica «El principito»", "Cousteau y Gagnan crean la escafandra autónoma", "Se termina el Pentágono"],
  1944: ["Desembarco de Normandía", "Borges publica «Ficciones»", "La conferencia de Bretton Woods ordena la economía mundial"],
  1945: ["Termina la Segunda Guerra Mundial", "Nace la ONU", "Carmen Laforet gana el primer Premio Nadal con «Nada»"],
  1946: ["Se presenta ENIAC, uno de los primeros ordenadores", "Se celebra el primer Festival de Cannes", "El bikini se presenta en París"],
  1947: ["Se inventa el transistor", "Chuck Yeager rompe la barrera del sonido", "Se publica «El diario de Ana Frank»"],
  1948: ["Se proclama la Declaración Universal de los Derechos Humanos", "Nace la Organización Mundial de la Salud", "Juegos Olímpicos de Londres"],
  1949: ["Nace la OTAN", "Orwell publica «1984»", "Simone de Beauvoir publica «El segundo sexo»"],
  1950: ["Gol de Zarra a Inglaterra: España, cuarta en el Mundial de Brasil", "Se disputa el primer Mundial de Fórmula 1", "Disney estrena «La Cenicienta»"],
  1951: ["Cela publica «La colmena»", "Disney estrena «Alicia en el país de las maravillas»", "Sale a la venta el UNIVAC I, primer ordenador comercial"],
  1952: ["España suprime las cartillas de racionamiento", "Isabel II se convierte en reina del Reino Unido", "Juegos Olímpicos de Helsinki"],
  1953: ["Hillary y Tenzing llegan a la cima del Everest", "Watson y Crick describen la doble hélice del ADN", "Se estrena «¡Bienvenido, Mister Marshall!»"],
  1954: ["Roger Bannister corre la milla en menos de 4 minutos", "Comienza la prueba a gran escala de la vacuna de la polio", "Alemania Occidental gana el Mundial de Suiza"],
  1955: ["España ingresa en la ONU", "Abre Disneyland en California", "Se estrena «La dama y el vagabundo»"],
  1956: ["Empiezan las emisiones de TVE", "El Real Madrid gana la primera Copa de Europa", "Elvis Presley publica «Heartbreak Hotel»"],
  1957: ["Se presenta el SEAT 600", "La URSS lanza el Sputnik, primer satélite artificial", "Se firma el Tratado de Roma"],
  1958: ["Brasil gana el Mundial con un Pelé de 17 años", "Nace la NASA", "Exposición Universal de Bruselas con el Atomium"],
  1959: ["Mattel lanza la muñeca Barbie", "Aparece la primera aventura de Astérix", "España aprueba el Plan de Estabilización"],
  1960: ["El Real Madrid gana su quinta Copa de Europa seguida", "Juegos Olímpicos de Roma", "Se aprueba la primera píldora anticonceptiva en EE. UU."],
  1961: ["Yuri Gagarin, primer ser humano en el espacio", "Se estrena «Desayuno con diamantes»", "Se levanta el Muro de Berlín"],
  1962: ["Los Beatles publican «Love Me Do»", "Se estrena la primera película de James Bond", "Comienza el Concilio Vaticano II"],
  1963: ["Valentina Tereshkova, primera mujer en el espacio", "Martin Luther King pronuncia «I have a dream»", "Philips presenta la cinta de casete"],
  1964: ["España gana su primera Eurocopa con el gol de Marcelino", "Los Beatles conquistan Estados Unidos", "Juegos Olímpicos de Tokio"],
  1965: ["Alexéi Leónov da el primer paseo espacial", "Se estrena «Sonrisas y lágrimas»", "Frank Herbert publica «Dune»"],
  1966: ["Manolo Santana gana Wimbledon", "El Real Madrid «ye-yé» gana su sexta Copa de Europa", "Inglaterra gana su Mundial"],
  1967: ["García Márquez publica «Cien años de soledad»", "Los Beatles publican «Sgt. Pepper's»", "Primer trasplante de corazón, en Sudáfrica"],
  1968: ["Massiel gana Eurovisión con «La, la, la»", "Juegos Olímpicos de México", "El Apolo 8 da la vuelta a la Luna"],
  1969: ["Neil Armstrong pisa la Luna", "Salomé gana Eurovisión con «Vivo cantando»", "Primer vuelo del Concorde"],
  1970: ["Brasil de Pelé gana el Mundial de México", "Los Beatles se separan", "El Apolo 13 vuelve a la Tierra sano y salvo"],
  1971: ["Intel lanza el primer microprocesador", "Abre Walt Disney World en Florida", "Pablo Neruda gana el Nobel de Literatura"],
  1972: ["Mark Spitz gana siete oros en Múnich", "Atari lanza el videojuego «Pong»", "Se estrena «El padrino»"],
  1973: ["Johan Cruyff ficha por el F. C. Barcelona", "Se inaugura la Ópera de Sídney", "Crisis del petróleo"],
  1974: ["ABBA gana Eurovisión con «Waterloo»", "Ernő Rubik inventa su famoso cubo", "Revolución de los Claveles en Portugal"],
  1975: ["Juan Carlos I es proclamado rey de España", "Bill Gates y Paul Allen fundan Microsoft", "Se estrena «Tiburón»"],
  1976: ["Sale a la calle el primer número de El País", "Nace Apple", "Nadia Comăneci logra el primer 10 de la gimnasia olímpica"],
  1977: ["Primeras elecciones democráticas en España desde 1936", "Se estrena «La guerra de las galaxias»", "Vicente Aleixandre gana el Nobel de Literatura"],
  1978: ["Los españoles aprueban la Constitución", "Nace Louise Brown, primer bebé probeta", "Argentina gana su Mundial"],
  1979: ["Primeras elecciones municipales democráticas en España", "Sony lanza el walkman", "Se estrena «Alien»"],
  1980: ["Se estrena «El imperio contraataca»", "Llega a los salones recreativos el Pac-Man", "Juegos Olímpicos de Moscú"],
  1981: ["IBM lanza su ordenador personal", "Primer vuelo del transbordador espacial Columbia", "Boda de Carlos de Inglaterra y Diana Spencer"],
  1982: ["España organiza el Mundial con Naranjito de mascota", "García Márquez gana el Nobel de Literatura", "Se estrena «E.T., el extraterrestre»"],
  1983: ["Seve Ballesteros gana su segundo Masters de Augusta", "Michael Jackson estrena el «moonwalk»", "Se estrena «El retorno del Jedi»"],
  1984: ["España, subcampeona de la Eurocopa de Francia", "Plata para la selección española de baloncesto en Los Ángeles", "Apple presenta el Macintosh"],
  1985: ["Concierto Live Aid en Londres y Filadelfia", "Se estrena «Regreso al futuro»", "Nintendo lanza «Super Mario Bros.»"],
  1986: ["España y Portugal entran en la Comunidad Europea", "Barcelona es elegida sede de los Juegos de 1992", "El cometa Halley vuelve a acercarse a la Tierra"],
  1987: ["Los Simpson aparecen por primera vez en televisión", "Se estrena «Dirty Dancing»", "Los «Lirios» de Van Gogh baten el récord en una subasta"],
  1988: ["Perico Delgado gana el Tour de Francia", "Almodóvar estrena «Mujeres al borde de un ataque de nervios»", "Juegos Olímpicos de Seúl"],
  1989: ["Cae el Muro de Berlín", "Tim Berners-Lee propone la World Wide Web", "Camilo José Cela gana el Nobel de Literatura"],
  1990: ["Nelson Mandela sale de prisión", "Se lanza el telescopio espacial Hubble", "Alemania se reunifica"],
  1991: ["Miguel Induráin gana su primer Tour de Francia", "Se publica la primera página web", "Se estrena «La bella y la bestia»"],
  1992: ["Juegos Olímpicos de Barcelona", "Expo de Sevilla", "Primer AVE entre Madrid y Sevilla"],
  1993: ["Induráin gana su tercer Tour seguido", "Nace oficialmente la Unión Europea", "Se estrena «Parque Jurásico»"],
  1994: ["Conchita Martínez gana Wimbledon", "Se inaugura el túnel del Canal de la Mancha", "Se estrena «El rey león»"],
  1995: ["Induráin gana su quinto Tour de Francia seguido", "Se estrena «Toy Story»", "Microsoft lanza Windows 95"],
  1996: ["Nace la oveja Dolly, primer mamífero clonado", "El Atlético de Madrid gana Liga y Copa", "Juegos Olímpicos de Atlanta"],
  1997: ["Se inaugura el Museo Guggenheim de Bilbao", "Se publica el primer libro de Harry Potter", "Se estrena «Titanic»"],
  1998: ["El Real Madrid gana la Séptima", "Pedro Duque, primer astronauta español en el espacio", "Nace Google"],
  1999: ["Nace el euro como moneda de los mercados", "Àlex Crivillé, campeón del mundo de 500 cc", "Se estrena «Matrix»"],
  2000: ["El Real Madrid gana la Octava ante el Valencia", "Se presenta el primer borrador del genoma humano", "Juegos Olímpicos de Sídney"],
  2001: ["Nace Wikipedia", "Apple presenta el iPod", "Se estrena «El señor de los anillos: la comunidad del anillo»"],
  2002: ["Llegan las monedas y billetes de euro", "Rosa, de «Operación Triunfo», canta en Eurovisión", "Brasil gana su quinto Mundial"],
  2003: ["Fernando Alonso gana su primer Gran Premio", "Se completa el Proyecto Genoma Humano", "Último vuelo comercial del Concorde"],
  2004: ["Boda de los príncipes Felipe y Letizia", "Nace Facebook", "Juegos Olímpicos de Atenas"],
  2005: ["Fernando Alonso, campeón del mundo de Fórmula 1", "Rafa Nadal gana su primer Roland Garros", "Nace YouTube"],
  2006: ["España gana el Mundial de baloncesto", "Alonso gana su segundo título de Fórmula 1", "Plutón deja de considerarse planeta"],
  2007: ["Apple presenta el iPhone", "Se publica el último libro de Harry Potter", "Se eligen las nuevas siete maravillas del mundo"],
  2008: ["España gana la Eurocopa", "Rafa Nadal gana Wimbledon", "Expo de Zaragoza"],
  2009: ["El F. C. Barcelona gana seis títulos en un año", "Usain Bolt corre los 100 metros en 9,58 segundos", "Se estrena «Avatar»"],
  2010: ["España gana el Mundial de Sudáfrica", "Apple presenta el iPad", "Nace Instagram"],
  2011: ["España gana la Copa Davis", "Boda de Guillermo de Inglaterra y Kate Middleton", "Se estrena «Juego de tronos»"],
  2012: ["España gana su segunda Eurocopa seguida", "El róver Curiosity llega a Marte", "Juegos Olímpicos de Londres"],
  2013: ["Francisco es elegido papa", "Se estrena «Frozen»", "Nadal vuelve y gana Roland Garros y el US Open"],
  2014: ["Felipe VI es proclamado rey de España", "La sonda Philae aterriza en un cometa", "Alemania gana el Mundial de Brasil"],
  2015: ["La sonda New Horizons fotografía Plutón de cerca", "Se firma el Acuerdo de París sobre el clima", "El F. C. Barcelona gana el triplete"],
  2016: ["Carolina Marín gana el oro olímpico en bádminton", "Se anuncia la detección de ondas gravitacionales", "Furor por «Pokémon GO»"],
  2017: ["Garbiñe Muguruza gana Wimbledon", "«Despacito» bate récords en todo el mundo", "Un eclipse total de sol cruza Estados Unidos"],
  2018: ["El Real Madrid gana su tercera Champions seguida", "Rescate de los niños atrapados en una cueva de Tailandia", "Francia gana el Mundial de Rusia"],
  2019: ["España gana el Mundial de baloncesto", "Primera fotografía de un agujero negro", "Rafa Nadal gana su cuarto US Open"],
  2020: ["Aplausos a las ocho desde los balcones durante el confinamiento", "Primer vuelo tripulado de una nave de SpaceX", "Se aprueban las primeras vacunas contra la COVID-19"],
  2021: ["La borrasca Filomena cubre Madrid de nieve", "Juegos Olímpicos de Tokio", "Despega el telescopio espacial James Webb"],
  2022: ["Carlos Alcaraz, número 1 del mundo más joven de la historia", "Primeras imágenes del telescopio James Webb", "Argentina de Messi gana el Mundial de Catar"],
  2023: ["España gana el Mundial femenino de fútbol", "Carlos Alcaraz gana Wimbledon", "La India llega al polo sur de la Luna"],
  2024: ["España gana su cuarta Eurocopa", "Juegos Olímpicos de París", "Alcaraz gana Roland Garros y Wimbledon"],
  2025: ["León XIV es elegido papa", "Gran apagón eléctrico en la península ibérica", "Alcaraz gana Roland Garros tras una final de más de cinco horas"],
};

export const FIRST_FACT_YEAR = 1940;
export const LAST_FACT_YEAR = 2025;

export function yearFacts(year: string | number) {
  const y = Number(year);
  return YEAR_FACTS[y] ?? null;
}

/** Año que tiene sentido recordar según la ocasión (el de nacimiento o el de la boda). */
export function suggestedFactYear(d: { occasion: string; age: string; editionDate: string }, now = new Date()) {
  const base = /^\d{4}/.test(d.editionDate) ? Number(d.editionDate.slice(0, 4)) : now.getFullYear();
  const age = d.age ? Number(d.age) : 0;
  let y = 0;
  if (d.occasion === "cumpleanos" || d.occasion === "aniversario") y = age ? base - age : 0;
  else if (d.occasion === "boda" || d.occasion === "nacimiento" || d.occasion === "graduacion") y = base;
  if (!y || !YEAR_FACTS[y]) return "";
  return String(y);
}

/** Título de la sección según la ocasión. */
export function yearTitle(year: string, occasion: string) {
  if (occasion === "cumpleanos") return `${year}, el año en que nació`;
  if (occasion === "aniversario") return `${year}, el año en que empezó todo`;
  return `${year} también fue noticia`;
}
