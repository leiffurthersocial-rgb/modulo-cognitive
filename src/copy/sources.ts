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
  karbach2009: {
    authors: "Karbach and Kray",
    year: 2009,
    title: "How useful is executive control training? Age differences in near and far transfer of task-switching training",
    journal: "Developmental Science",
    doi: "10.1111/j.1467-7687.2009.00846.x",
  },
  uttal2013: {
    authors: "Uttal and colleagues",
    year: 2013,
    title: "The malleability of spatial skills: a meta-analysis of training studies",
    journal: "Psychological Bulletin",
    doi: "10.1037/a0028446",
  },
  ischebeck2009: {
    authors: "Ischebeck, Zamarian, Schocke and Delazer",
    year: 2009,
    title: "Flexible transfer of knowledge in mental arithmetic: an fMRI study",
    journal: "NeuroImage",
    doi: "10.1016/j.neuroimage.2008.10.025",
  },
  neider2013: {
    authors: "Neider, Ang, Voss, Carbonari and Kramer",
    year: 2013,
    title: "Training and transfer of training in rapid visual search for camouflaged targets",
    journal: "PLoS ONE",
    doi: "10.1371/journal.pone.0083885",
  },
  harenberg2022: {
    authors: "Harenberg and colleagues",
    year: 2022,
    title: "The effectiveness of 3D multiple object tracking training on decision-making in soccer",
    journal: "Science and Medicine in Football",
    doi: "10.1080/24733938.2021.1965201",
  },
  romeas2025: {
    authors: "Romeas and colleagues",
    year: 2025,
    title: "No transfer of 3D-Multiple Object Tracking training on game performance in soccer: A follow-up study",
    journal: "Psychology of Sport and Exercise",
    doi: "10.1016/j.psychsport.2024.102770",
  },
  fincham2023: {
    authors: "Fincham, Strauss, Montero-Marin and Cavanagh",
    year: 2023,
    title: "Effect of breathwork on stress and mental health: A meta-analysis of randomised-controlled trials",
    journal: "Scientific Reports",
    doi: "10.1038/s41598-022-27247-y",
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
