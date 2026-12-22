/**
 * All interface text. To add German, copy this file to de.ts, type it as
 * `typeof import("./en")`, and translate.
 *
 * Grouped into separate exports so that each page only ships what it uses.
 */

export const site = {
  name: "modulo-cognitive",
  title: "modulo-cognitive: short practice for attention, memory and speed",
  description:
    "Short activities for practising attention, memory, speed and focused writing. No account, nothing leaves your device, and each one says plainly what it trains.",
  skipLink: "Skip to content",
  nav: { label: "Main", science: "Science", settings: "Settings" },
  notFound: {
    title: "This page doesn’t exist",
    body: "The address may be mistyped, or the page may have moved.",
    action: "Go to all activities",
  },
};

export const categories = {
  memory: "Working memory",
  speed: "Speed",
  attention: "Attention and control",
  reasoning: "Flexibility and reasoning",
  search: "Visual search",
  writing: "Writing",
  calm: "Calm",
};

export const evidenceLabels = {
  practice: {
    name: "Practice effect",
    meaning: "You get better at the task itself. Expect little or nothing beyond it.",
  },
  transfer: {
    name: "Some transfer evidence",
    meaning:
      "Studies have found gains on other, usually similar, tasks. The findings are limited or disputed.",
  },
  wellbeing: {
    name: "Wellbeing",
    meaning: "Done for how it feels or for the habit, not to raise a test score.",
  },
};

export const home = {
  title: "Activities",
  start: "Start",
  minutes: (n: number) => `${n} min`,
  last: "Last",
};

export const trainsPanel = {
  open: "What this trains",
  close: "Close",
  skill: "Skill",
  dailyLife: "In daily life",
  evidence: "Evidence",
  howToUse: "How to use it",
  sources: "Sources",
  definitions: "What the evidence labels mean",
};

export const shell = {
  start: "Start",
  startRun: "Start the run",
  practise: "Practise first",
  practiceNote: "Starts with a short practice that isn’t scored.",
  adjust: "Adjust",
  loading: "Loading",
  loadFailed: "This activity didn’t load. Check your connection, then reload the page.",
  practiceDone: "Practice done",
  practiceDoneBody: "The next part is scored.",
  again: "Practise again",
  pause: "Pause",
  paused: "Paused",
  pausedBody: "The trial you were on doesn’t count and will be repeated.",
  resume: "Resume",
  quit: "Quit",
  quitNote: "Quitting saves nothing.",
  stopped: "Run stopped",
  stoppedBody:
    "This tab was hidden, and browsers don’t keep exact time in hidden tabs. Nothing was saved.",
  startAgain: "Start again",
  back: "Back to the introduction",
  runAgain: "Run again",
  allActivities: "All activities",
  saved: "Saved on this device.",
  saving: "Saving",
  notSaved: "This result couldn’t be saved. Your browser may be blocking storage, as some private windows do.",
  countdownLabel: "Starting in",
  practiceLabel: "Practice",
  lagNote:
    "Your screen, keyboard or touchscreen adds a delay to every time shown here. Compare results only on the same device.",
};

export const keyNames = {
  Space: "Space",
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Semicolon: ";",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Minus: "-",
  Equal: "=",
  Backslash: "\\",
  Backquote: "`",
  Backspace: "Backspace",
};

export const inputNames = {
  keyboard: "the keyboard",
  touch: "touch",
  mouse: "the mouse",
  pen: "a pen",
  mixed: "mixed input",
};

export const charts = {
  earlierMedian: (value: string) => `Earlier median ${value}`,
  trendLabel: (n: number, first: string, last: string) =>
    `Your last ${n} runs, from ${first} to ${last}`,
};

export const simpleReaction = {
  meta: {
    name: "Simple reaction time",
    description: "Respond the moment a square fills.",
    instructions: [
      "Watch the centre square. After a wait of 1.5 to 4 seconds, it fills.",
      "Press {respond} or tap anywhere as soon as it does.",
      "If you go too early, that trial is repeated.",
    ],
    trains: {
      skill: "Noticing that something has happened and starting a movement, with no decision in between.",
      dailyLife: "Braking when the lights of the car ahead come on.",
      evidence:
        "In a small study, three weeks of practice shortened reaction times, and the gain was still there three weeks later. Reviews of brain training find little evidence that gains on a trained task improve everyday performance.",
      howToUse:
        "One run of 10 takes about a minute. One run says little on its own, so look at several.",
    },
  },
  measure: "Median reaction time",
  actions: { respond: "Respond" },
  stage: "Wait for the centre square to fill, then respond",
  ms: (n: number) => `${Math.round(n)} ms`,
  early: "Too early",
  miss: "No response",
  progress: (done: number, total: number) => `${done} of ${total}`,
  trials: "Trials",
  trialOption: (n: number) => `${n}`,
  medianOf: (n: number) => `Median of ${n}`,
  spread: "Middle half",
  range: (low: number, high: number) => `${Math.round(low)}–${Math.round(high)} ms`,
  falseStarts: "False starts",
  misses: "No response",
  usual: (input: string) => `Earlier median with ${input}`,
  chartTitle: "Each square is one trial. The band is the middle half.",
  chartSummary: (list: string) => `Times in order: ${list} ms`,
  trendTitle: (input: string) => `Your runs with ${input}`,
};

export const settingsCopy = {
  title: "Settings",
  description: "Theme, motion, keys and the data stored on this device.",
  theme: "Theme",
  themes: { system: "Match device", light: "Light", dark: "Dark" },
  motion: "Motion",
  motions: { system: "Match device", reduce: "Reduced" },
  keys: "Keys",
  keysBody: "Choose a key, then press the one you want instead. Escape cancels.",
  pressKey: "Press a key",
  keyRejected: "That key is needed elsewhere. Try another.",
  changeKey: (activity: string, action: string, key: string) =>
    `${activity}, ${action}: ${key}. Change key`,
  resetKeys: "Use the original keys",
  data: "Your data",
  dataBody:
    "Results and settings are stored only in this browser. Clearing your browser data removes them too.",
  delete: "Delete everything",
  deleteConfirm: "This deletes every result and setting on this device. It can’t be undone.",
  deleteYes: "Delete everything now",
  deleteNo: "Keep my data",
  deleted: "Everything was deleted.",
  deleteFailed: "Your results couldn’t be deleted. Close other tabs with this site open, then try again.",
};

export const science = {
  title: "The science",
  description: "What practice on tasks like these can and can’t do, and what our evidence labels mean.",
  intro:
    "People reliably get better at the tasks they practise. Whether that carries over to general intelligence or everyday life is another matter: the evidence is weak and researchers dispute it.",
  sections: [
    {
      title: "What the reviews found",
      paragraphs: [
        {
          text: "In 2016, Simons and colleagues examined the studies that brain-training companies cite in their favour. They found extensive evidence that people improve on the trained tasks, less evidence of improvement on closely related tasks, and little evidence of improvement on distant tasks or in everyday thinking.",
          source: "simons2016",
        },
        {
          text: "The same year, Melby-Lervåg, Redick and Hulme combined 87 publications on working-memory training. Scores on similar memory tests rose straight after training. Compared with groups who did some other training, there was no convincing gain in reasoning, reading or arithmetic.",
          source: "melby2016",
        },
      ],
    },
    {
      title: "What that means here",
      paragraphs: [
        {
          text: "Use this site if you like practising something exact and seeing how you change. Don’t use it expecting to become more intelligent. There is no overall score, because adding up unrelated tasks would suggest something nobody has measured.",
          source: null,
        },
      ],
    },
  ],
  labels: "Evidence labels",
  labelsBody: "Every activity carries one of these.",
  timing: "How exact the timing is",
  timingBody:
    "Reaction times are measured from the screen frame in which something appears to the moment your browser registers your response. The delay of your screen and your keyboard, mouse or touchscreen is included, and a web page can’t measure it. That makes results comparable with your own on the same device, and with little else.",
  notDiagnostic: "Not a diagnostic tool",
  notDiagnosticBody:
    "Nothing here can detect, treat or rule out a medical condition. If your memory or attention worries you, talk to a doctor.",
  sources: "Sources",
  trainsLink: "What each activity trains",
} as const;

export const whatItTrains = {
  title: "What each activity trains",
  description: "The skill, an everyday example, the evidence and a sensible session length for every activity.",
};
