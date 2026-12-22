/**
 * Every paper the site cites. Only add one after opening it and confirming the
 * DOI; say in DECISIONS.md how much of it was read.
 */
export const sources = {
  simons2016: {
    authors: "Simons, Boot, Charness, Gathercole, Chabris, Hambrick and Stine-Morrow",
    year: 2016,
    title: "Do “Brain-Training” Programs Work?",
    journal: "Psychological Science in the Public Interest",
    doi: "10.1177/1529100616661983",
  },
  melby2016: {
    authors: "Melby-Lervåg, Redick and Hulme",
    year: 2016,
    title:
      "Working Memory Training Does Not Improve Performance on Measures of Intelligence or Other Measures of “Far Transfer”",
    journal: "Perspectives on Psychological Science",
    doi: "10.1177/1745691616635612",
  },
  woods2015: {
    authors: "Woods, Wyma, Yund, Herron and Reed",
    year: 2015,
    title: "Factors influencing the latency of simple reaction time",
    journal: "Frontiers in Human Neuroscience",
    doi: "10.3389/fnhum.2015.00131",
  },
  ando2004: {
    authors: "Ando, Kida and Oda",
    year: 2004,
    title: "Retention of practice effects on simple reaction time for peripheral and central visual fields",
    journal: "Perceptual and Motor Skills",
    doi: "10.2466/pms.98.3.897-900",
  },
  soveri2017: {
    authors: "Soveri, Antfolk, Karlsson, Salo and Laine",
    year: 2017,
    title: "Working memory training revisited: A multi-level meta-analysis of n-back training studies",
    journal: "Psychonomic Bulletin & Review",
    doi: "10.3758/s13423-016-1217-0",
  },
  enge2014: {
    authors: "Enge, Behnke, Fleischhauer, Küttler, Kliegel and Strobel",
    year: 2014,
    title: "No evidence for true training and transfer effects after inhibitory control training in young healthy adults",
    journal: "Journal of Experimental Psychology: Learning, Memory, and Cognition",
    doi: "10.1037/a0036165",
  },
  davidson2003: {
    authors: "Davidson, Zacks and Williams",
    year: 2003,
    title: "Stroop interference, practice, and aging",
    journal: "Aging, Neuropsychology, and Cognition",
    doi: "10.1076/anec.10.2.85.14463",
  },
  goyal2014: {
    authors: "Goyal and colleagues",
    year: 2014,
    title: "Meditation programs for psychological stress and well-being: a systematic review and meta-analysis",
    journal: "JAMA Internal Medicine",
    doi: "10.1001/jamainternmed.2013.13018",
  },
} as const;

export type SourceId = keyof typeof sources;
