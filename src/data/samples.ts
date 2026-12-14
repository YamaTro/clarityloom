export interface SamplePassage {
  id: string
  title: string
  subject: 'Biology' | 'Physics' | 'History' | 'Literature'
  rawText: string
}

export const SAMPLE_PASSAGES: readonly Readonly<SamplePassage>[] = [
  {
    id: 'cellular-respiration',
    title: 'AP Biology — Cellular Respiration',
    subject: 'Biology',
    rawText: [
      'Although glycolysis can proceed when oxygen is scarce, the mitochondrial electron transport chain slows because the electrons that are carried by NADH cannot be passed to oxygen, which normally accepts them at the end of the chain.',
      'In a cell with enough oxygen, glycolysis splits glucose into two pyruvate molecules and yields a net gain of two ATP molecules.',
      'As electrons are transferred between carriers, energy is used to pump protons out of the mitochondrial matrix, which means that the proton concentration in the narrow space between the membranes can rise even though protons are continually returning through ATP synthase.',
      'If the inner membrane becomes leaky, some protons return to the matrix without passing through ATP synthase, so less ATP is made per oxygen molecule consumed.',
      'During intense exercise, some muscle cells convert pyruvate to lactate because this reaction regenerates the NAD⁺ that glycolysis needs to keep running.',
    ].join(' '),
  },
  {
    id: 'thermodynamics',
    title: 'Physics — Thermodynamics',
    subject: 'Physics',
    rawText: [
      'Imagine an insulated cylinder with a movable piston and a small electric heater inside.',
      'Although the insulation prevents heat from crossing the cylinder wall, the gas can still gain internal energy because electrical work is done by a power supply that moves charge through the heater while the piston is held in place.',
      'If the piston is released while the heater is off, the gas can expand and push it outward, so some of the internal energy is transferred to the surroundings as mechanical work.',
      'A pressure reading alone cannot tell you how much work the gas has done because the pressure can change throughout the expansion.',
      'When a thermodynamic cycle brings the gas back to its original temperature and volume, the internal energy returns to its starting value, but that restoration does not erase the transfers of energy that were made during the individual stages of compression and expansion.',
    ].join(' '),
  },
  {
    id: 'industrialization',
    title: 'World History — Industrialization',
    subject: 'History',
    rawText: [
      'Before steam engines became widespread in British textile production, many mills depended on waterwheels and were built where rivers could provide a steady current.',
      'Although steam power relaxed that geographic constraint, factory owners often chose towns near canals or coalfields because fuel deliveries that were inexpensive enough to sustain continuous production mattered more than the mere availability of a site on which a mill could be constructed.',
      'If a factory offered regular wages, a household might move to town even when the rent there was higher, but the move could leave the household dependent on a single employer.',
      'Industrialization also reorganized time because attendance was recorded by the clock and because penalties that were imposed for lateness made it costly for workers to interrupt a shift to deal with an illness at home or another household emergency.',
      'A town could therefore produce more cloth even as some of its residents lost control over the pace of their working day.',
    ].join(' '),
  },
  {
    id: 'literary-analysis',
    title: 'Literary Analysis — A Light in the Window',
    subject: 'Literature',
    rawText: [
      'In the opening of an imagined short story, Mara returns to her childhood street and counts the dark windows between the corner and her old home.',
      'Although Mara insists that she has returned only to collect a suitcase, the narration lingers on a lamp that her brother used to leave in the window because the light makes it possible for her to imagine that someone still expects her.',
      'The lamp first appears as a narrow stripe on the pavement, but it later appears as a reflection in the glass of the locked door.',
      'If the stripe is read as an invitation and the reflection is understood as a barrier, the repetition creates a contrast that complicates Mara’s explanation of why she has come back, especially because the scene ends before the person who lit the lamp is identified.',
      'That uncertainty keeps the reader close to Mara’s point of view because both Mara and the reader must interpret the light before they know who is inside.',
    ].join(' '),
  },
]
