/**
 * All interface text.
 *
 * A client component that imports this file ships all of it. That is fine on
 * activity pages, but on the home page client components take text as props.
 */

export const site = {
  name: "modulo-cognitive",
  title: "modulo-cognitive: short practice for attention, memory and speed",
  description:
    "Short activities for practising attention, memory, speed and focused writing. No account, nothing leaves your device, and each one says plainly what it trains.",
  skipLink: "Skip to content",
  nav: { label: "Main", progress: "Progress", science: "Science", settings: "Settings" },
  notFound: {
    title: "This page doesn’t exist",
    body: "The address may be mistyped, or the page may have moved.",
    action: "Go to all activities",
  },
};

export const categories = {
  memory: "Working memory",
  learning: "Learning and recall",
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

export const daily = {
  home: {
    title: "Today",
    minutes: "min",
    done: "Done",
    start: "Start today’s session",
    carryOn: "Continue today’s session",
    allDone: "That was all for today. Tomorrow’s set is different.",
  },
  place: (n: number, count: number) => `Today’s session, ${n} of ${count}`,
  skipTo: (name: string) => `Skip to ${name}`,
  skipLast: "Skip and finish",
  next: (name: string) => `Next: ${name}`,
  finish: "Finish",
};

export const commandMenu = {
  all: "All activities",
  trains: "What each activity trains",
  pages: "Page",
  text: { open: "Go to", label: "Go to an activity or page", none: "Nothing matches." },
};

export const progress = {
  title: "Progress",
  description: "Your own results over time, one chart for each activity.",
  intro:
    "Each activity has its own chart and its own measure. There is no overall score, because these tasks don’t add up to one thing.",
  loading: "Loading",
  failed: "Your results couldn’t be read. Your browser may be blocking storage, as some private windows do.",
  empty: "Your results will appear here after your first run.",
  emptyAction: "Choose an activity",
  better: { lower: "Lower is better", higher: "Higher is better" },
  show: (name: string) => `${name}: which runs to show`,
  median: "Your median",
  medianLine: (value: string) => `Median ${value}`,
  range: (n: number) => (n === 1 ? "Latest run" : `Range of the last ${n}`),
  between: (low: string, high: string) => `${low} to ${high}`,
  chartTitle: (n: number) => `Your last ${n} runs`,
  oneRun: "A chart appears after the next run.",
  group(field: string, value: unknown): string {
    const known: Record<string, Record<string, string>> = {
      mode: { position: "Position", letter: "Letter", dual: "Dual" },
      backward: { true: "Backward", false: "Forward" },
      options: { 2: "Two options", 4: "Four options" },
      clutter: { true: "With other squares", false: "Without other squares" },
      input: { keyboard: "Keyboard", touch: "Touch", mouse: "Mouse", pen: "Pen", mixed: "Mixed input" },
    };
    if (field === "size") return `${String(value)} by ${String(value)}`;
    if (field === "operations" && Array.isArray(value)) {
      return value.map((o) => arithmetic.names[o as keyof typeof arithmetic.names]).join(" and ");
    }
    if (field === "pairs") return `${String(value)} pairs`;
    return known[field]?.[String(value)] ?? String(value);
  },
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
  newSession: "New session",
  allActivities: "All activities",
  saved: "Saved on this device.",
  saving: "Saving",
  untracked: "Don’t track is on, so this wasn’t saved.",
  willNotSave: "Don’t track is on, so nothing will be saved.",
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

export const nBack = {
  meta: {
    name: "N-back",
    description: "Spot when something repeats from a few steps earlier.",
    instructions: ["Watch a series of squares and respond when one repeats from a set number of steps earlier."],
    trains: {
      skill: "Holding the last few items in mind, in order, and replacing the oldest each time a new one arrives.",
      dailyLife: "Following a spoken list of directions while still remembering the previous turn.",
      evidence:
        "A 2017 analysis of 33 controlled trials found medium gains on other n-back tasks. Gains on other memory tasks and on reasoning were very small. A 2016 analysis found that the apparent effect on reasoning became negligible once one problematic study was removed.",
      howToUse: "Two or three blocks, about five minutes. Stop when you notice yourself guessing.",
    },
  },
  measure: "Level",
  unit: "-back",
  level: (n: number) => `${n}-back`,
  modes: { position: "Position", letter: "Letter", dual: "Dual" },
  streams: { position: "Position", letter: "Letter" },
  match: { position: "Position match", letter: "Letter match" },
  instructions: (mode: "position" | "letter" | "dual", n: number) => {
    const back = n === 1 ? "one step earlier" : `${n} steps earlier`;
    return [
      mode === "position"
        ? "Squares fill one at a time, every 3 seconds."
        : mode === "letter"
          ? "You hear a letter every 3 seconds."
          : "Every 3 seconds a square fills and you hear a letter.",
      ...(mode !== "letter" ? [`Press {position} or tap the button when the position is the same as ${back}.`] : []),
      ...(mode !== "position" ? [`Press {letter} or tap the button when the letter is the same as ${back}.`] : []),
      "Do nothing when it isn’t.",
      ...(mode === "dual" ? ["Judge the two separately. Sometimes both match."] : []),
    ];
  },
  grid: "Squares fill one at a time around the centre",
  soundFailed: "The spoken letters didn’t load. Pause, quit, and check your connection.",
  verdicts: {
    hit: (stream: string) => `${stream}: matched, and you responded`,
    miss: (stream: string) => `${stream}: matched, no response`,
    falseAlarm: (stream: string) => `${stream}: didn’t match, but you responded`,
    rejection: () => "",
  },
  pausedNote: "A pause clears what you were holding in mind, so the block starts again from the beginning.",
  hits: "Hits",
  misses: "Misses",
  falseAlarms: "False alarms",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  next: (level: number, next: number) =>
    next > level
      ? `Next block: ${next}-back. You made fewer than 3 errors.`
      : next < level
        ? `Next block: ${next}-back. You made more than 5 errors.`
        : `Next block: ${next}-back again.`,
  trendTitle: "Level in each of your runs in this mode",
  mode: "Mode",
  soundNote: "Letters are spoken. On an iPad or iPhone, turn silent mode off.",
  testSound: "Play a letter",
  difficulty: "Level",
  adaptive: "Follows your results",
  fixed: "Fixed",
  steps: "Steps back",
};

export const keepWriting = {
  meta: {
    name: "Keep Writing",
    description: "Write without stopping. Stop for too long and the text is erased.",
    instructions: ["Write without stopping. If you stop for too long, the text is erased."],
    trains: {
      skill: "Getting a first draft down without stopping to edit it.",
      dailyLife: "Starting a letter or report you have been putting off.",
      evidence:
        "This is practice in drafting without self-editing, not a proven cognitive exercise. We found no study of writing under threat of erasure that we could check, so we make no claim beyond that.",
      howToUse:
        "Five minutes on one subject. Treat what comes out as raw material, and edit it later somewhere else.",
    },
  },
  measure: "Words",
  instructions: (idle: number, gentle: boolean) => [
    "The clock starts with your first keystroke.",
    ...(gentle
      ? [`If you stop typing for ${idle} seconds, the text is locked for 60 seconds. Nothing is lost.`]
      : [
          `If you stop typing for ${idle} seconds, everything you wrote is erased. It can’t be undone or recovered, by you or by us.`,
        ]),
    "Deleting doesn’t count as typing. Pasting and undo are off until you reach the goal.",
    "The clock keeps running if you switch tabs or apps.",
    "Once you reach the goal, the text is safe and you can copy or download it. We never store or send it.",
  ],
  goal: "Goal",
  goalKinds: { time: "Time", words: "Words" },
  amount: { time: "Minutes", words: "Number of words" },
  idle: "Longest pause",
  seconds: (n: number) => `${n} s`,
  stopping: "When you stop",
  erase: "Erase the text",
  lock: "Lock it for 60 seconds",
  sight: "While writing",
  open: "Show everything",
  blind: "Blur all but the current line",
  prompt: "Starting prompt",
  promptOn: "Suggest one",
  promptOff: "None",
  anotherPrompt: "Another prompt",
  field: "Your text",
  placeholder: "The clock starts when you type.",
  timeLeft: (clock: string) => `${clock} to go`,
  wordsLeft: (n: number, goal: number) => `${n} of ${goal} words`,
  warning: "Keep typing",
  locked: (s: number) => `Locked. Opens in ${s} s.`,
  safe: "Goal reached. Your text is safe while this page is open.",
  leave: "Leave",
  quit: "Quit and erase",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Copying was blocked. Select the text and copy it yourself.",
  download: (kind: string) => `Download .${kind}`,
  fileName: "keep-writing",
  finish: "Finish",
  discard: "Finish without keeping the text",
  resultWords: "Words",
  erased: "You stopped for too long, so the text was erased.",
  reached: "Goal reached.",
  time: "Writing time",
  pace: "Words a minute",
  trendTitle: "Words in each of your sessions",
};

export const bells = {
  options: { bowl: "Bowl", bell: "Bell", chime: "Chime", none: "None" },
  play: "Play",
};

export const meditation = {
  meta: {
    name: "Meditation timer",
    description: "A quiet timer with bells.",
    instructions: [
      "Sit comfortably and let the timer keep the time.",
      "Keep this page open. If you lock the screen, your device may silence the bells and stop the timer until you return.",
      "On an iPad or iPhone, turn silent mode off to hear the bells.",
    ],
    trains: {
      skill: "Sitting still and returning your attention to one thing, such as the breath, whenever it wanders.",
      dailyLife: "Noticing that you are rehearsing an argument, and letting it go.",
      evidence:
        "A 2014 review of 47 trials found small to moderate improvements in anxiety and low mood after mindfulness programmes, but no evidence that they beat other active treatments. Evidence on attention was insufficient or showed no effect. Those programmes were taught over weeks, which a timer is not.",
      howToUse: "Start with 5 or 10 minutes, whenever it suits you.",
    },
  },
  measure: "Minutes",
  length: "Minutes",
  custom: "Other",
  customLabel: "Minutes, 1 to 180",
  warmup: "Time to settle first",
  none: "None",
  seconds: (n: number) => `${n} s`,
  interval: "Bell every",
  minutes: (n: number) => `${n} min`,
  startBell: "Start bell",
  endBell: "End bell",
  ring: "Progress ring",
  show: "Show",
  hide: "Hide",
  hideRing: "Hide the ring",
  showRing: "Show the ring",
  settling: "Settle in",
  progress: "Progress",
  end: "End now",
  noLock: "This browser can’t keep the screen on. Set your device not to sleep.",
  resultLabel: "Time meditated",
  early: (planned: string) => `Ended early. You had planned ${planned}.`,
  note: "Note",
  noteHint: "One line, if you like. It stays on this device.",
  saveNote: "Save note",
  earlierNotes: "Earlier notes",
};

export const trialStage = {
  progress: (done: number, total: number) => `${done} of ${total}`,
  correct: "Correct",
  noResponse: "No response in time",
  wrong: (answer: string) => `It was ${answer}`,
};

export const costResults = {
  ms: (n: number) => `${Math.round(n)} ms`,
  signed: (n: number) => `${Math.round(n)}`.replace("-", "−"),
  outOf: (n: number, total: number) => `${n} of ${total}`,
  none: "Too few",
  tooFew: "There were too few correct answers to work out a difference. The run is saved without one.",
  negative: "Zero or below means the harder kind wasn’t slower this time. In a short run that happens by chance.",
  median: "Median time",
  correct: "Correct",
  early: "Too early",
  misses: "No response",
  usual: "Earlier median",
  trendTitle: "The difference in each of your runs",
};

const span = {
  measure: "Longest",
  watch: "Watch",
  recall: { forward: "Now the same order", backward: "Now the reverse order" },
  correct: "Correct",
  wrong: (sequence: string) => `It was ${sequence}`,
  erase: "Delete",
  direction: "Order",
  directions: { forward: "Forward", backward: "Backward" },
  best: { forward: "Longest repeated", backward: "Longest repeated backward" },
  usual: "Earlier median",
  right: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  chartTitle: "Each column is one sequence, as tall as it was long. Filled means correct.",
  chartSummary: (list: string) => `In order: ${list}`,
  chartItem: (length: number, correct: boolean) => `${length} ${correct ? "correct" : "wrong"}`,
  trendTitle: { forward: "Your forward runs", backward: "Your backward runs" },
  pausedNote: "The sequence you were on doesn’t count. You will get a new one.",
};

export const digitSpan = {
  ...span,
  meta: {
    name: "Digit span",
    description: "Repeat a series of digits.",
    instructions: ["Digits appear one at a time. Then enter them in the same order."],
    trains: {
      skill: "Keeping a short series in mind and in order. Backward also asks you to rearrange it.",
      dailyLife: "Holding a phone number in your head until you have dialled it.",
      evidence:
        "A 2016 analysis of 87 publications found that memory training raises scores on similar memory tests straight after training. It found no convincing gain in reasoning, reading or arithmetic compared with other training. Part of any gain may be better strategy, such as grouping digits.",
      howToUse: "One run of 10 sequences, about two minutes. Mix forward and backward.",
    },
  },
  instructions: (backward: boolean) => [
    "Digits appear one at a time.",
    backward
      ? "Then enter them in reverse order, with the number keys or by tapping."
      : "Then enter them in the same order, with the number keys or by tapping.",
    "The series gets longer when you are right and shorter after two mistakes in a row.",
  ],
  unit: "digits",
  entry: "Your answer",
};

export const blockSpan = {
  ...span,
  meta: {
    name: "Block span",
    description: "Repeat a path of squares.",
    instructions: ["Squares fill one at a time. Then tap them in the same order."],
    trains: {
      skill: "Keeping a series of places in mind and in order, without words to lean on.",
      dailyLife: "Remembering which drawers you just saw someone open.",
      evidence:
        "A 2016 analysis of 87 publications found that memory training raises scores on similar memory tests straight after training. It found no convincing gain in reasoning, reading or arithmetic compared with other training.",
      howToUse: "One run of 10 sequences, about two minutes. Mix forward and backward.",
    },
  },
  instructions: (backward: boolean) => [
    "Squares fill one at a time.",
    backward
      ? "Then tap them in reverse order, or use keys 1 to 9."
      : "Then tap them in the same order, or use keys 1 to 9.",
    "The path gets longer when you are right and shorter after two mistakes in a row.",
  ],
  unit: "squares",
  cell: (n: number) => `Square ${n}`,
};

export const choiceReaction = {
  meta: {
    name: "Choice reaction time",
    description: "Press the key that belongs to the square that fills.",
    instructions: [
      "One of the squares fills after a short wait.",
      "Press its key, or tap the zone below it, as quickly as you can without mistakes.",
    ],
    trains: {
      skill: "Choosing the right response quickly once you have seen which one is needed.",
      dailyLife: "Steering left or right around something that rolls into the road.",
      evidence:
        "Expect faster, steadier responses on this task. We found no good evidence about practice on this task alone, and reviews of brain training find little evidence that gains on a trained task improve everyday performance.",
      howToUse: "One run of 24 takes about a minute. If you make more than a few mistakes, slow down.",
    },
  },
  measure: "Median reaction time",
  zone: (n: number) => `${n}`,
  zoneLabel: (n: number) => `Square ${n}`,
  stage: "Squares in a row, one of which fills",
  options: "Squares",
  medianOf: "Median of correct responses",
  accuracy: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  spread: "Middle half",
  range: (low: number, high: number) => `${Math.round(low)}–${Math.round(high)} ms`,
  early: "Too early",
  misses: "No response",
  usual: "Earlier median",
  ms: (n: number) => `${Math.round(n)} ms`,
  none: "None of the responses was correct, so there is no time to report.",
  trendTitle: (options: number, input: string) => `Your runs with ${options} squares and ${input}`,
};

export const goNoGo = {
  meta: {
    name: "Go / No-go",
    description: "Respond to most squares and hold back on the rare one.",
    instructions: [
      "When a filled square appears, press {go} or tap the button as quickly as you can.",
      "When a hollow square with a cross appears, do nothing.",
      "Four out of five are filled.",
    ],
    trains: {
      skill: "Stopping a response you were already preparing.",
      dailyLife: "Keeping your hand off a hot pan you were about to grab.",
      evidence:
        "In a 2014 trial with 122 adults, three weeks of adaptive practice improved scores on tasks like this one, but no more than an easier version did. The authors found no conclusive evidence that self-control itself had improved.",
      howToUse: "One run of 50 takes about a minute and a half. Aim for quick, not perfect.",
    },
  },
  measure: "Responses to the hollow square",
  actions: { go: "Respond" },
  go: "Filled",
  noGo: "Hollow",
  verdicts: {
    hit: "Correct",
    held: "Correct, you held back",
    miss: "That one needed a response",
    slip: "That one needed no response",
  },
  slips: "Responses when you should have held back",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  of: (total: number) => `of ${total}`,
  omissions: "Filled squares missed",
  median: "Median time",
  early: "Too early",
  ms: (n: number) => `${Math.round(n)} ms`,
  length: "Squares in a run",
  usual: "Earlier median",
  percent: (n: number) => `${Math.round(n)}%`,
  trendTitle: "Share of hollow squares you responded to",
};

export const stroop = {
  meta: {
    name: "Stroop",
    description: "Name the ink colour, not the word.",
    instructions: [
      "A colour word appears, often printed in a different colour.",
      "Choose the colour of the ink and ignore what the word says.",
      "This task depends on seeing colour. If some colours look alike to you, choose the other palette under Adjust.",
    ],
    trains: {
      skill: "Acting on what you decided to look at while a stronger habit, reading, gets in the way.",
      dailyLife: "Finding the word Exit in a language you read, while looking only for the green sign.",
      evidence:
        "In a 2003 study, hundreds of practice trials made the interference smaller, in younger and older adults. That shows people improve at the Stroop task. It doesn’t show that they become less distractible elsewhere.",
      howToUse: "One run of 48 takes about two minutes. Compare the cost across several runs.",
    },
  },
  measure: "Interference cost",
  colours: {
    red: "Red",
    green: "Green",
    blue: "Blue",
    yellow: "Yellow",
    orange: "Orange",
    white: "White",
  },
  cost: "Interference cost",
  easy: "Word and ink agree",
  hard: "Word and ink differ",
};

export const flanker = {
  meta: {
    name: "Flanker",
    description: "Follow the middle arrow and ignore its neighbours.",
    instructions: [
      "Five arrows appear in a row. Only the middle one counts.",
      "Press {left} or {right}, or tap the matching side, for the way it points.",
      "The others may point the opposite way. Ignore them.",
    ],
    trains: {
      skill: "Picking out one thing and keeping its surroundings from steering your response.",
      dailyLife: "Following one voice in a noisy café.",
      evidence:
        "Expect to get faster at this task. We found no good study of flanker practice alone. In a 2014 trial, practising related stopping tasks for three weeks gave no conclusive evidence of better control in general.",
      howToUse: "One run of 48 takes about a minute and a half. Compare the cost across several runs.",
    },
  },
  measure: "Flanker cost",
  actions: { left: "Left", right: "Right" },
  answers: { left: "left", right: "right" },
  stage: "Five arrows in a row",
  cost: "Flanker cost",
  easy: "Neighbours agree",
  hard: "Neighbours differ",
};

export const taskSwitching = {
  meta: {
    name: "Task switching",
    description: "Judge a digit by a rule that keeps changing.",
    instructions: [
      "A digit appears with one of two questions above it.",
      "Odd or even: press {left} for odd, {right} for even.",
      "Smaller or larger than 5: press {left} for smaller, {right} for larger. Or tap a side.",
      "The question changes without warning. Read it every time.",
    ],
    trains: {
      skill: "Dropping one rule and picking up another.",
      dailyLife: "Answering a question in the middle of doing your accounts, then finding your place again.",
      evidence:
        "A 2009 study found that practice in switching improved performance on similar switching tasks, and reported gains on more distant tests too. Reviews of brain training as a whole find far less, so treat the wider gains as unsettled.",
      howToUse: "One run of 49 takes about two minutes. Compare the cost across several runs.",
    },
  },
  measure: "Switch cost",
  sides: { left: "Left", right: "Right" },
  questions: { parity: "Odd or even?", size: "Smaller or larger than 5?" },
  answers: { parity: { left: "Odd", right: "Even" }, size: { left: "Smaller", right: "Larger" } },
  cost: "Switch cost",
  easy: "Same question again",
  hard: "Question changed",
};

export const mentalRotation = {
  meta: {
    name: "Mental rotation",
    description: "Decide whether a turned shape is the same or mirrored.",
    instructions: [
      "Two shapes appear. The right one may be turned.",
      "If turning alone would make them match, press {same}. If it is a mirror image, press {mirrored}. Or tap the answer.",
      "Take the time you need to be right, but no more.",
    ],
    trains: {
      skill: "Turning a picture in your mind without moving anything.",
      dailyLife: "Seeing whether a sofa will go round the corner of the stairs.",
      evidence:
        "A 2013 analysis of 217 studies found that spatial skills improve with training, that gains last, and that they carry over to other spatial tasks. Whether they carry over to work or study is much less certain.",
      howToUse: "One run of 40 takes two to three minutes.",
    },
  },
  measure: "Median time",
  actions: { same: "Same", mirrored: "Mirrored" },
  answers: { same: "the same", mirrored: "mirrored" },
  stage: "Two shapes made of five squares",
  medianOf: "Median of correct answers",
  accuracy: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  early: "Too early",
  misses: "No answer",
  usual: "Earlier median",
  seconds: (ms: number) => `${(ms / 1000).toFixed(1)} s`,
  value: (ms: number) => (ms / 1000).toFixed(2),
  none: "None of the answers was correct, so there is no time to report.",
  chartTitle: "Median time by how far the shape was turned. Most people take longer for larger turns.",
  angle: (n: number) => `${n}°`,
  chartItem: (angle: number, time: string | null) => `${angle} degrees: ${time ?? "too few correct answers"}`,
  trendTitle: "Median time in each of your runs",
};

export const arithmetic = {
  meta: {
    name: "Mental arithmetic",
    description: "Solve sums that adjust to you, against the clock.",
    instructions: [
      "Work out each problem in your head and type the answer. Press Enter to submit it.",
      "Two right answers in a row make the next problem harder. A wrong one makes it easier.",
      "The clock stops while a correction is shown.",
    ],
    trains: {
      skill: "Calculating in steps while keeping the parts in mind.",
      dailyLife: "Splitting a bill, or checking your change.",
      evidence:
        "Practised problems move from calculation to memory. In a 2009 brain-imaging study, some people could use multiplications they had practised to solve the related divisions, and others couldn’t. Expect better arithmetic, not better thinking in general.",
      howToUse: "Two minutes. Choose the operations you avoid.",
    },
  },
  measure: "Level",
  operations: "Operations",
  names: { add: "Add", subtract: "Subtract", multiply: "Multiply", divide: "Divide" },
  signs: { add: "+", subtract: "−", multiply: "×", divide: "÷" },
  spoken: { add: "plus", subtract: "minus", multiply: "times", divide: "divided by" },
  length: "Minutes",
  submit: "Enter",
  erase: "Delete",
  answer: "Your answer",
  wrong: (answer: number) => `It was ${answer.toLocaleString("en")}`,
  pausedNote: "The problem you were on doesn’t count, and its time is given back.",
  levelLabel: "Level, 1 to 12",
  example: "A problem at this level:",
  correct: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  median: "Median time",
  seconds: (ms: number) => `${(ms / 1000).toFixed(1)} s`,
  usual: "Earlier median",
  trendTitle: "Level in each of your runs with these operations",
};

export const schulte = {
  meta: {
    name: "Schulte grid",
    description: "Find the numbers in order.",
    instructions: [
      "A grid of numbers appears in random order.",
      "Tap 1, then 2, then 3, up to the last. With a keyboard, move with the arrow keys and press Enter.",
      "Found numbers stay as they are, so you have to keep your place.",
    ],
    trains: {
      skill: "Searching a crowded area quickly while keeping count.",
      dailyLife: "Finding your gate on a departures board.",
      evidence:
        "We found no good study of Schulte grids, although they are often sold as speed-reading practice. In a 2013 study of a different search task, spotting camouflaged shapes, practice carried over to new displays of the same kind.",
      howToUse: "Two or three grids of 5 by 5, about two minutes.",
    },
  },
  measure: "Time",
  size: "Grid",
  sizeOption: (n: number) => `${n} by ${n}`,
  next: (n: number) => `Find ${n}`,
  grid: "Numbers in random order",
  pausedNote: "The grid was hidden, so you will get a new one and the time starts again.",
  total: (n: number) => `Time for ${n} by ${n}`,
  step: "Median per number",
  mistakes: "Wrong choices",
  usual: "Earlier median",
  value: (ms: number) => (ms / 1000).toFixed(1),
  seconds: (s: number) => `${s.toFixed(1)} s`,
  trendTitle: (n: number, input: string) => `Your ${n} by ${n} grids with ${input}`,
};

export const quickGlance = {
  meta: {
    name: "Quick glance",
    description: "Take in two things at once, shown for a moment.",
    instructions: [
      "Look at the dot in the middle. A shape appears there and, at the same moment, a small square appears somewhere around it.",
      "Both vanish within half a second. First say what was in the middle: press {square} or {diamond}, or tap the shape.",
      "Then say where the small square was, with keys 1 to 8 or by tapping.",
      "The picture gets shorter when you have both right, and longer when you don’t.",
    ],
    trains: {
      skill: "Taking in the centre and the edge of your view in a single look.",
      dailyLife: "Watching the car ahead and still noticing the cyclist at the side.",
      evidence:
        "Similar training, called useful field of view, is among the better studied. A 2018 review of 17 randomised trials reported faster processing and some gains in everyday tasks, but none on other mental tests. Only half the trials were run by people with no financial interest in it. Our version is simpler and hasn’t been studied.",
      howToUse: "One run of 24 takes about two minutes. Sit at the same distance each time.",
    },
  },
  measure: "Time needed",
  actions: { square: "Square", diamond: "Diamond" },
  progress: (done: number, total: number) => `${done} of ${total}`,
  look: "Look at the dot",
  askCentre: "What was in the middle?",
  askPlace: "Where was the small square?",
  place: (n: number) => `Place ${n}`,
  field: "A shape in the middle and a small square around it",
  right: "Both right",
  wrong: (centre: "square" | "diamond", place: number) => `It was a ${centre}, and the small square was at ${place}`,
  clutter: "Around the edge",
  clutterOff: "One square",
  clutterOn: "Hollow squares too",
  figure: "Time you needed to see both",
  centre: "Middle right",
  around: "Place right",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  usual: "Earlier median",
  ms: (n: number) => `${Math.round(n)} ms`,
  screenNote:
    "This is how long the picture was really on screen, counted in whole frames. Most screens can’t go below 17 ms, and an iPad in Low Power Mode can’t go below 33 ms.",
  trendTitle: (clutter: boolean) => (clutter ? "Your runs with hollow squares" : "Your runs with one square"),
};

export const wordPairs = {
  meta: {
    name: "Word pairs",
    description: "Learn pairs of words, then recall them.",
    instructions: ["Learn pairs of words, then type the second word when you see the first."],
    trains: {
      skill: "Linking two things in memory, and fetching one when you meet the other.",
      dailyLife: "Putting a name to a face you met last week.",
      evidence:
        "Recalling something makes it last longer than reading it again. A 2014 analysis found this, more so when people had to produce the answer than recognise it. Spreading practice over days helps too. This is a way of learning that works on whatever you use it for. It doesn’t show that memory itself grows stronger.",
      howToUse: "One list a day, about three minutes. The next day starts with the pairs from the day before.",
    },
  },
  measure: "Recalled first time",
  instructions: (pairs: number, review: number) => [
    ...(review > 0 ? [`First, recall the ${review} pairs from last time.`] : []),
    `${review > 0 ? "Then you see" : "You see"} ${pairs} new pairs, five seconds each. Picture the two things together.`,
    "Then the first word of each pair comes back and you type the second. A small spelling slip is fine.",
    "Pairs you miss come back until you have them, three times at most.",
  ],
  parts: { review: "From last time", study: "Learn this pair", recall: "What went with it?" },
  left: (n: number) => (n === 1 ? "1 left" : `${n} left`),
  studied: (n: number, total: number) => `${n} of ${total}`,
  answer: "The second word",
  check: "Check",
  dontKnow: "I don’t know",
  next: "Next",
  right: "Right",
  wrong: "It was",
  count: "Pairs",
  pausedNote: "You carry on with the pair you were on.",
  first: "Recalled at the first try",
  of: (n: number) => ` of ${n}`,
  learned: "Recalled by the end",
  review: "Still known from last time",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  usual: "Earlier median",
  list: "Today’s pairs. If you come back another day, you will be asked for them first.",
  trendTitle: (n: number) => `Recalled first time in your runs of ${n} pairs`,
};

export const visualSearch = {
  meta: {
    name: "Visual search",
    description: "Find the one filled circle, if it is there.",
    instructions: [
      "Shapes appear: filled squares and hollow circles. Half the time there is also one filled circle.",
      "Press {there} if you see it and {absent} if it isn’t there. Or tap the answer.",
      "Be sure before you say it isn’t there.",
    ],
    trains: {
      skill: "Searching for something that shares its looks with everything around it.",
      dailyLife: "Finding your own black suitcase on the baggage belt.",
      evidence:
        "Search for one particular target gets much faster within a few hundred tries. In a 2018 study the gain depended on the shapes and colours people had practised, and swapping target and distractors made them worse. Expect to get better at finding this circle, not at finding your keys.",
      howToUse: "One run of 48 takes about two minutes.",
    },
  },
  measure: "Median time",
  actions: { there: "There", absent: "Not there" },
  answers: { there: "there", absent: "not there" },
  stage: "Filled squares and hollow circles, perhaps with one filled circle",
  medianOf: "Median of correct answers",
  accuracy: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  perItem: "Extra time per shape",
  early: "Too early",
  misses: "No answer",
  usual: "Earlier median",
  ms: (n: number) => `${Math.round(n)} ms`,
  seconds: (ms: number) => `${(ms / 1000).toFixed(1)} s`,
  value: (ms: number) => (ms / 1000).toFixed(2),
  none: "None of the answers was correct, so there is no time to report.",
  chartTitle: "Median time to find the circle, by the number of shapes. The steeper the line, the more you search one by one.",
  chartItem: (size: number, time: string | null) => `${size} shapes: ${time ?? "too few correct answers"}`,
  trendTitle: (input: string) => `Median time in your runs with ${input}`,
};

export const numberSeries = {
  meta: {
    name: "Number series",
    description: "Work out the rule and give the next number.",
    instructions: [
      "Six numbers follow a rule. Type the one that comes next and press Enter.",
      "Two right answers in a row bring a harder kind of rule. A wrong one brings an easier kind.",
      "If you are stuck, press {skip} or tap I don’t know. You then see the rule.",
      "There is no time limit.",
    ],
    trains: {
      skill: "Finding a pattern, and testing your idea against every number.",
      dailyLife: "Noticing that a bill rises by more each year, and seeing why.",
      evidence:
        "In a trial with about 2,800 older adults, one group learned strategies for problems with a serial pattern. Ten years later they were still a little better at such problems than people without training. That was taught in groups over ten sessions, so don’t expect the same from a few minutes here.",
      howToUse: "One run of 12, three to four minutes. Read the rule when you miss one.",
    },
  },
  measure: "Level",
  actions: { skip: "I don’t know" },
  progress: (done: number, total: number) => `${done} of ${total}`,
  spoken: (terms: readonly number[]) => `${terms.join(", ")}, then what?`,
  answer: "Your answer",
  submit: "Enter",
  erase: "Delete",
  next: "Next",
  wrong: (answer: number) => `It was ${answer}.`,
  rules: {
    add: (by: number) => `Add ${by} each time.`,
    subtract: (by: number) => `Take away ${by} each time.`,
    times: (by: number) => `Multiply by ${by} each time.`,
    growing: (by: number) => `Each step is ${by} larger than the one before.`,
    alternate: (up: number, down: number) => `Add ${up}, then take away ${down}, by turns.`,
    timesPlus: (by: number, plus: number) => `Multiply by ${by}, then add ${plus}.`,
    woven: (first: number, second: number) =>
      `Two series take turns. One goes up by ${first}, the other down by ${second}.`,
    sum: "Each number is the sum of the two before it.",
    doubling: "The steps double each time.",
    timesMinus: (by: number, minus: number) => `Multiply by ${by}, then take away ${minus}, by turns.`,
  },
  pausedNote: "You carry on with the same series.",
  levelLabel: "Level, 1 to 10",
  correct: "Correct",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  median: "Median time",
  seconds: (ms: number) => `${(ms / 1000).toFixed(1)} s`,
  usual: "Earlier median",
  trendTitle: "Level in each of your runs",
};

export const objectTracking = {
  meta: {
    name: "Object tracking",
    description: "Follow a few dots among others that look the same.",
    instructions: [
      "Ten dots appear and some are marked for two seconds.",
      "The marks vanish and all the dots move. Keep track of the ones that were marked.",
      "When they stop, tap those dots, or press the numbers shown on them.",
      "The next round has one more if you got them all, and one fewer if you didn’t.",
    ],
    trains: {
      skill: "Dividing attention between several moving things at once.",
      dailyLife: "Keeping an eye on two children at a busy playground.",
      evidence:
        "People get better at tracking with practice. Two randomised studies with soccer players, from 2022 and 2025, found no carry-over to related tests or to their decisions and play in games.",
      howToUse: "One run of eight rounds, about two minutes.",
    },
  },
  measure: "Most dots",
  watch: (n: number) => (n === 1 ? "Follow the marked dot" : `Follow the ${n} marked dots`),
  moving: "Keep following",
  pick: (n: number) => (n === 0 ? "" : n === 1 ? "Pick 1 more" : `Pick ${n} more`),
  found: (n: number, total: number) => `You found ${n} of ${total}. Filled dots were the marked ones.`,
  field: "Ten moving dots",
  pausedNote: "The round you were on doesn’t count. You will get a new one.",
  best: "Most followed without losing one",
  units: "dots",
  unit: (n: number) => (n === 1 ? "dot" : "dots"),
  perfect: "Rounds without a loss",
  outOf: (n: number, total: number) => `${n} of ${total}`,
  usual: "Earlier median",
  chartTitle: "Each column is one round, as tall as the number of marked dots. Filled means found.",
  chartItem: (found: number, targets: number) => `${found} of ${targets}`,
  trendTitle: "Most dots in each of your runs",
};

export const breathing = {
  meta: {
    name: "Breathing pacer",
    description: "Breathe in time with a square.",
    instructions: [
      "Breathe in while the square grows and out while it shrinks. Hold when it holds.",
      "Breathe gently, without filling your lungs completely.",
      "If you feel dizzy, stop and breathe normally.",
    ],
    trains: {
      skill: "Slowing your breathing to a steady rhythm.",
      dailyLife: "Settling before a difficult phone call.",
      evidence:
        "A 2023 analysis of 12 randomised trials with 785 adults found that breathing exercises lowered reported stress, by a small to medium amount. Many of the trials risked bias, and the authors warn against expecting more than the evidence shows.",
      howToUse: "Three to five minutes. Longer isn’t known to be better.",
    },
  },
  measure: "Minutes",
  pattern: "Pattern",
  patterns: { even: "Even, 5.5 s in and out", box: "Box, 4 s each", custom: "Your own" },
  parts: ["Breathe in, seconds", "Hold, seconds", "Breathe out, seconds", "Hold, seconds"],
  length: "Minutes",
  sound: "Sound",
  on: "A soft tone",
  off: "Silent",
  phases: { in: "Breathe in", holdIn: "Hold", out: "Breathe out", holdOut: "Hold" },
  end: "End now",
  resultLabel: "Time",
  breaths: "Breaths",
  early: (planned: string) => `Ended early. You had planned ${planned}.`,
};

export const settingsCopy = {
  title: "Settings",
  description: "Theme, motion, keys, the daily session and what is stored on this device.",
  theme: "Theme",
  themes: { system: "Match device", light: "Light", dark: "Dark" },
  motion: "Motion",
  motions: { system: "Match device", reduce: "Reduced" },
  sound: "Bells and breathing sounds",
  sounds: { on: "On", off: "Off" },
  soundBody: "Spoken letters in n-back always play, because the task needs them.",
  palette: "Colours in colour tasks",
  palettes: { standard: "Red, green, blue, yellow", safe: "Blue, orange, yellow, white" },
  paletteBody:
    "The second set differs in brightness too, so it is easier to tell apart with a colour vision deficiency. Stroop uses it.",
  keys: "Keys",
  keysBody: "Choose a key, then press the one you want instead. Escape cancels.",
  pressKey: "Press a key",
  keyRejected: "That key is needed elsewhere. Try another.",
  changeKey: (activity: string, action: string, key: string) =>
    `${activity}, ${action}: ${key}. Change key`,
  resetKeys: "Use the original keys",
  daily: "In the daily session",
  dailyBody: "Each day’s session picks three or four of the activities you leave on here.",
  untracked: "Don’t track",
  untrackedOff: "Off",
  untrackedOn: "On",
  untrackedBody:
    "While this is on, no results, notes or Adjust choices are saved, and they are gone when you close the page. Results you saved earlier stay until you delete them. Your choices on this settings page are still remembered.",
  data: "Your data",
  dataBody:
    "Results and settings are stored only in this browser. Clearing your browser data removes them too.",
  export: "Export to a file",
  import: "Import from a file",
  importBody: "Importing adds the results in the file to those here and replaces your settings.",
  exportFailed: "Your results couldn’t be read, so no file was made.",
  imported: (n: number) =>
    n === 0
      ? "Settings replaced. Every result in the file was already here."
      : `Settings replaced and ${n} ${n === 1 ? "result" : "results"} added.`,
  importRefused: "That file isn’t a complete modulo-cognitive export. Nothing was changed.",
  importFailed: "The results couldn’t be saved. Nothing was changed.",
  delete: "Delete everything",
  deleteConfirm: "This deletes every result and setting on this device. It can’t be undone.",
  deleteYes: "Delete everything now",
  deleteNo: "Keep my data",
  deleted: "Everything was deleted.",
  deletedUntracked: "Everything was deleted. Don’t track is still on.",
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
      title: "Where the evidence is stronger",
      paragraphs: [
        {
          text: "The ACTIVE trial followed about 2,800 older adults in the United States. After ten sessions of training in memory, in reasoning or in visual speed, the reasoning and speed groups were still better at what they had practised ten years later. The memory group wasn’t.",
          source: "rebok2014",
        },
        {
          text: "In 2026, a follow-up over 20 years reported fewer dementia diagnoses in one part of that trial: people who had speed training and also came back for booster sessions. Speed training as a whole made no clear difference. A reanalysis the same year found that no single result held once it was corrected for the number of comparisons made. We treat this as an open question. Nothing here is a way to prevent dementia.",
          source: "coe2026",
        },
        {
          text: "One finding is about learning, not about the mind in general. Recalling something helps you keep it better than reading it again, and spreading practice over several days helps you keep it longer. This works for whatever you want to learn. Word pairs is built on it.",
          source: "rowland2014",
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
