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
} as const;

export type SourceId = keyof typeof sources;
