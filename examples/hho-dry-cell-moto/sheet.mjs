const piece = (id) => `[data-piece="${id}"]`;

export default {
  page: "hho-dry-cell-moto-light.html",
  out: "hho-dry-cell-moto",
  reduced: true,
  views: {
    off: { actions: [["eval", "window.hhoSetValue(0); true"], ["wait", 400]], reset: [["eval", "window.hhoSetValue(24); true"], ["wait", 400]] },
    on: { actions: [["eval", "window.hhoSetValue(24); true"], ["wait", 400]] },
  },

  name: "Sistema HHO",
  title: "Sistema HHO para moto: de la bateria al carburador",
  number: "AN-HHO1",
  tagline: "Electrolisis bajo demanda, sin tanque de gas",
  question: "Como alimenta un electrolizador de celda seca el motor de una moto?",
  lead: "Dos baterias de 12V, en paralelo, alimentan a traves de un fusible y un controlador PWM un electrolizador de celda seca: siete placas de acero inoxidable 316L separadas por juntas de neopreno, sumergidas en agua destilada con 20% de KOH. La corriente separa el agua en hidrogeno y oxigeno, que suben por un burbujero de vidrio y una valvula anti-retorno antes de llegar, por una manguera de 6mm, al carburador de un motor monocilindrico.",
  quote: "Sin tanque de gas: produce solo mientras hay bateria",
  numbers: [
    ["7", "placas", "acero 316L, 10x10cm, +NNNNN-"],
    ["20", "%", "KOH en agua destilada"],
  ],
  spec: [
    ["Electrolito", "Agua destilada + 20% KOH"],
    ["Placas", "7x acero 316L, +NNNNN-"],
    ["Control", "PWM, 10 a 30 A"],
    ["Bateria", "2x 12V 35Ah AGM, en paralelo"],
    ["Seguridad", "Burbujero de agua + valvula anti-retorno"],
    ["Autonomia", "1 a 2 horas; no autosuficiente"],
  ],
  why: {
    title: "Por que un burbujero?",
    text: "El hidrogeno es explosivo entre 4% y 75% en aire. El burbujero obliga al gas a entrar por abajo del agua y salir por arriba: si una llama intentara volver desde el motor, el agua la apaga antes de que llegue al electrolizador.",
  },

  parts: [
    { id: "battery", name: "Baterias AGM", say: "2x 12V 35Ah en paralelo; alimentan todo el sistema.", select: piece("battery") },
    { id: "pwm", name: "Controlador PWM", say: "Dosifica la corriente de 10 a 30 A hacia la celda.", select: piece("pwm") },
    { id: "cell", name: "Celda seca", say: "7 placas 316L +NNNNN-, separan agua en H2 y O2.", select: piece("cell") },
    { id: "container", name: "Contenedor y electrolito", say: "Agua destilada con 20% de KOH; bulones pasantes.", select: piece("container") },
    { id: "bubbler", name: "Burbujero", say: "El gas entra por abajo del agua, sale por arriba.", select: piece("bubbler") },
    { id: "valve", name: "Valvula anti-retorno", say: "Deja pasar el gas en un solo sentido.", select: piece("valve") },
    { id: "engine", name: "Motor y carburador", say: "Cilindro aleteado, carburador, escape y encendido CDI.", select: piece("engine") },
    { id: "hoses", name: "Mangueras de gas", say: "6mm, de la celda al burbujero, la valvula y el motor.", select: piece("hoses") },
    { id: "cables", name: "Cableado y fusible", say: "Lleva la corriente de la bateria al PWM y a la celda.", select: piece("cables") },
  ],

  main: { view: "on" },
  inset: { label: "En reposo", view: "off" },
  steps: [
    { view: "off", title: "Dos baterias, un fusible", text: "Dos AGM de 12V en paralelo dan 12V 70Ah. Un fusible de 40A protege el circuito antes del PWM.", focus: ["battery", "cables"] },
    { view: "on", title: "El PWM dosifica la corriente", text: "El controlador limita la corriente a la celda entre 10 y 30 A, controlando cuanto gas se produce.", focus: ["pwm", "cables"] },
    { view: "on", title: "La celda separa el agua", text: "7 placas 316L en +NNNNN-, en agua destilada con 20% de KOH, separan la molecula en hidrogeno y oxigeno.", focus: ["cell", "container"] },
    { view: "on", title: "El burbujero frena la llama", text: "El gas entra por abajo del agua y sale por arriba: si hay retroceso de llama, el agua lo detiene antes de la celda.", focus: ["bubbler", "valve"] },
    { view: "on", title: "El gas entra al motor", text: "Una manguera de 6mm lleva el H2 y O2 hasta el carburador del motor monocilindrico, junto al aire de admision.", focus: ["engine", "hoses"] },
  ],
  details: [
    { view: "on", title: "Celda seca", text: "Placas, juntas de neopreno y bulones pasantes, dentro del contenedor con electrolito.", around: ["cell"], focus: ["cell", "container"] },
    { view: "on", title: "Burbujero y valvula", text: "Seguridad antes de que el gas llegue al motor.", around: ["bubbler", "valve"], focus: ["bubbler", "valve"] },
    { view: "on", title: "Motor monocilindrico", text: "Cilindro y culata aleteados, carburador, escape propio y encendido CDI.", around: ["engine"], focus: ["engine"] },
  ],
};
