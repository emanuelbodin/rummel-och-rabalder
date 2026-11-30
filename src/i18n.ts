import type { SceneCopy } from "./game/draw.ts"
import type { LevelId } from "./game/rules.ts"

export type Lang = "sv" | "en"

export type Copy = {
  scene: SceneCopy
  eyebrow: string
  title: string
  subtitle: string
  blurb: string
  play: string
  howto: string
  back: string
  again: string
  resume: string
  quit: string
  pause: string
  paused: string
  best: string
  newBest: string
  score: string
  cheese: string
  lives: string
  lifeBonus: string
  spare: string
  total: string
  footer: string
  soundOn: string
  soundOff: string
  langLabel: string
  coach: string
  keys: string
  left: string
  right: string
  canvas: string
  goStory: string
  levels: Record<LevelId, string>
  howTitle: string
  howSteps: { title: string; body: string }[]
  stories: { title: string; body: string; action: string }[]
  wonTitle: string
  wonBody: string
  lostTitle: string
  lostBody: string
}

const storiesSv = [
  {
    title: "Ett guldkorn försvinner",
    body: "Kapten Hanssons guld skulle bara ligga still i Dr. Franks laboratorium. Så blev det inte. Rabalder råkade välta kistan — den var fortfarande varm — och den rullade rakt ner i bråddisarnas tassar. Rummel borstar ostsmulor från västen. Rabalder sparkar ut den flygande mattan. Vägen går genom ventilerna, över stan och ner i ravinen.",
    action: "Ut med mattan",
  },
  {
    title: "Ute över taken",
    body: "Ventilerna spottar ut er i kvällsluften. Någonstans där nere skramlar bråddisarna med guld, och en helikopter som inte tittar åt sitt håll. Håll i fransen.",
    action: "Över stan",
  },
  {
    title: "Ravinen öppnar sig",
    body: "Staden tar slut tvärt. Kvar är en ravin som slingrar sig som en osthyvel, och längst in ett sken som bara guld kan ge. Sista biten.",
    action: "Ner i ravinen",
  },
]

const storiesEn = [
  {
    title: "A gold coin goes missing",
    body: "Captain Hansson's gold was supposed to sit quietly in Dr. Frank's laboratory. It did not. Rabalder tipped the chest — it was still warm — and it rolled straight into the rascals' paws. Rummel brushes cheese dust off his vest. Rabalder kicks out the flying carpet. The way out is through the vents, over the city, and down into the ravine.",
    action: "Unroll the carpet",
  },
  {
    title: "Out above the roofs",
    body: "The vents spit you into the evening air. Somewhere below, the rascals are rattling the gold, and a helicopter is looking the wrong way. Hold the fringe.",
    action: "Over the city",
  },
  {
    title: "The ravine opens",
    body: "The city ends all at once. What remains is a ravine that twists like a cheese slicer, and at the far end a glow only gold can make. Last stretch.",
    action: "Down into the ravine",
  },
]

export const COPY: Record<Lang, Copy> = {
  sv: {
    scene: {
      left: "VÄNSTER",
      right: "HÖGER",
      center: "MITT",
      hold: "HÅLL",
      good: "BRA",
      release: "SLÄPP",
      go: "KÖR!",
      crash: ["KRASCH!", "OJ DÅ!", "PUFF!", "AJ!"],
    },
    eyebrow: "Ett mattäventyr",
    title: "Rummel & Rabalder",
    subtitle: "Jakten på Kapten Hanssons guld",
    blurb:
      "Flyg mattan genom ventilerna, över stan och ner i ravinen. Följ varningslinjen, fånga ostbågarna och ta tillbaka guldet.",
    play: "Spela",
    howto: "Hur man spelar",
    back: "Till start",
    again: "En gång till",
    resume: "Fortsätt",
    quit: "Avsluta",
    pause: "Pausa",
    paused: "Paus",
    best: "Rekord",
    newBest: "Nytt rekord!",
    score: "Poäng",
    cheese: "Ostbågar",
    lives: "Liv",
    lifeBonus: "Livbonus",
    spare: "Extra",
    total: "Totalt",
    footer: "Egen kod, egna bilder och egen musik. En hyllning — inte det officiella spelet.",
    soundOn: "Ljud på",
    soundOff: "Ljud av",
    langLabel: "Språk",
    coach: "Håll inne den sida linjen och pilarna pekar på. Släpp för att glida till mitten.",
    keys: "Piltangenter eller A och D",
    left: "Vänster",
    right: "Höger",
    canvas: "Flygande matta. Styren finns som knappar och piltangenter.",
    goStory: "Vidare",
    levels: { vents: "Ventilerna", city: "Staden", ravine: "Ravinen" },
    howTitle: "Så kör du mattan",
    howSteps: [
      {
        title: "Mattan flyger själv",
        body: "Ni styr bara åt sidorna. Mitten är hemma — släpp knappen så glider ni tillbaka.",
      },
      {
        title: "Följ varningslinjen",
        body: "Den gula linjen och pilarna i körfältet visar åt vilket håll ni ska. Håll inne den sidan tills hindret är passerat. Blir rutan grön och det står BRA kan ni hålla kvar.",
      },
      {
        title: "Ostbågar och mattpiskor",
        body: "Varje ostbåge ger 100 poäng. Mattpiskor är liv: tre från start, och fler går att fånga på vägen. Varje liv ni har kvar när guldet är hemma ger 200 poäng.",
      },
    ],
    stories: storiesSv,
    wonTitle: "Guldet är hemma",
    wonBody:
      "Rabalder dyker. Rummel fångar kistan i farten, och mattan vänder innan bråddisarna hinner säga ost. Kapten Hansson får tillbaka sitt guld. Ni får behålla ostbågarna.",
    lostTitle: "I matttrasorna",
    lostBody:
      "En krasch för mycket. Mattan hänger i trasor, och bråddisarna kacklar någonstans längre fram. Ostbågarna ni hann nappa är i alla fall era. Mattan går att laga.",
  },
  en: {
    scene: {
      left: "LEFT",
      right: "RIGHT",
      center: "CENTER",
      hold: "HOLD",
      good: "GOOD",
      release: "LET GO",
      go: "GO!",
      crash: ["CRASH!", "OOPS!", "POOF!", "OW!"],
    },
    eyebrow: "A carpet adventure",
    title: "Rummel & Rabalder",
    subtitle: "The hunt for Captain Hansson's gold",
    blurb:
      "Fly the carpet through the vents, over the city and down the ravine. Follow the warning line, catch the cheese puffs, and bring the gold home.",
    play: "Play",
    howto: "How to fly",
    back: "Start",
    again: "Fly again",
    resume: "Continue",
    quit: "Quit",
    pause: "Pause",
    paused: "Paused",
    best: "Best",
    newBest: "New record!",
    score: "Score",
    cheese: "Cheese puffs",
    lives: "Lives",
    lifeBonus: "Lives bonus",
    spare: "Extra",
    total: "Total",
    footer: "Original code, art, and music. A homage — not the official game.",
    soundOn: "Sound on",
    soundOff: "Sound off",
    langLabel: "Language",
    coach: "Hold the side the line and the arrows point to. Release to drift back to the middle.",
    keys: "Arrow keys or A and D",
    left: "Left",
    right: "Right",
    canvas: "Flying carpet. Steer with the buttons or the arrow keys.",
    goStory: "Onward",
    levels: { vents: "The vents", city: "The city", ravine: "The ravine" },
    howTitle: "How to fly the carpet",
    howSteps: [
      {
        title: "The carpet flies itself",
        body: "You only steer sideways. The middle is home — let go and you drift back.",
      },
      {
        title: "Follow the warning line",
        body: "The yellow line and the arrows in the lane show which way to swerve. Hold that side until the obstacle has passed. When the sign turns green and says GOOD, keep holding.",
      },
      {
        title: "Cheese puffs and carpet beaters",
        body: "Each cheese puff is worth 100 points. Carpet beaters are lives: you start with three, and more are waiting on the way. Each life you still have when the gold is home is worth 200 points.",
      },
    ],
    stories: storiesEn,
    wonTitle: "The gold is home",
    wonBody:
      "Rabalder dives. Rummel catches the chest on the way past, and the carpet turns before the rascals can say cheese. Captain Hansson gets his gold back. You get to keep the puffs.",
    lostTitle: "In the carpet scraps",
    lostBody:
      "One crash too many. The carpet is in tatters, and the rascals are cackling somewhere ahead. The cheese puffs you managed to grab are still yours. The carpet can be mended.",
  },
}

export function readLang(): Lang {
  try {
    return localStorage.getItem("rummel-rabalder-lang") === "en" ? "en" : "sv"
  } catch {
    return "sv"
  }
}

export function storeLang(lang: Lang): void {
  try {
    localStorage.setItem("rummel-rabalder-lang", lang)
  } catch {
    // The game still runs if storage is blocked.
  }
}
