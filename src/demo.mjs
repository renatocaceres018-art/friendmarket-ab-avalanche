// Read-only illustrations. These are not markets deployed on Fuji.
export const demoMarkets = [
  {
    id: 1,
    question: "¿Ganará Chile su próximo partido?",
    criteria:
      "Ejemplo: el árbitro confirma el marcador oficial al finalizar el tiempo reglamentario.",
    category: 0,
    yesPool: "680",
    noPool: "320",
    label: "La conversación del grupo",
    icon: "football",
  },
  {
    id: 2,
    question: "¿Entregaremos el proyecto antes del viernes?",
    criteria:
      "Ejemplo: Sí si el equipo comparte el enlace de entrega antes del plazo acordado.",
    category: 2,
    yesPool: "840",
    noPool: "360",
    label: "Equipo Beauchef",
    icon: "university",
  },
  {
    id: 3,
    question: "¿Cerrará el dólar bajo $950 el lunes?",
    criteria:
      "Ejemplo académico: usar una fuente y hora de observación acordadas antes de participar.",
    category: 1,
    yesPool: "225",
    noPool: "275",
    label: "Economía en la mesa",
    icon: "economy",
  },
  {
    id: 4,
    question: "¿Llegará el grupo completo al asado?",
    criteria: "Ejemplo: todos los invitados deben llegar antes de las 15:00.",
    category: 4,
    yesPool: "180",
    noPool: "420",
    label: "El plan del sábado",
    icon: "friends",
  },
  {
    id: 5,
    question: "¿Habrá segunda temporada de nuestra serie?",
    criteria:
      "Ejemplo: un anuncio oficial debe publicarse antes de la fecha establecida.",
    category: 3,
    yesPool: "510",
    noPool: "90",
    label: "Sin spoilers, por favor",
    icon: "tv",
  },
  {
    id: 6,
    question: "¿Jugaremos la final del torneo de la U?",
    criteria:
      "Ejemplo: el equipo debe clasificar a la final según el cuadro oficial del torneo.",
    category: 0,
    yesPool: "350",
    noPool: "350",
    label: "La hinchada opina",
    icon: "trophy",
  },
].map((m) => ({
  ...m,
  demo: true,
  state: 0,
  closed: false,
  closesAt: 0,
  remaining: "0",
  resolutionNote: "",
}));
