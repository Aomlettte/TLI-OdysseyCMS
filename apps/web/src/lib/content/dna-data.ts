import type { DnaPage } from "./types";

/*
 * Our DNA page — static content from Figma node 140:11130.
 * Text only lives here; the layout is in src/components/dna/.
 */
export const dnaPage: DnaPage = {
  hero: {
    title: ["Odyssey DNA", "Define how we explore, create and grow together"],
    description: "It’s the mindset that drives innovation and shapes how we work every day.",
    image: { src: "/images/dna/hero-bg.webp", alt: "", width: 2400, height: 1350 },
  },
  vision: {
    label: "VISION",
    statement: [
      { text: "To lead a " },
      { text: "continuous journey of innovation", highlight: true },
      { text: " where every step forward is made together." },
    ],
  },
  mission: {
    label: "MISSION",
    items: [
      {
        title: "Explore and Experiment",
        description:
          "We actively pursue innovative solutions that address both today's challenges and the need for sustainability in the future",
        image: { src: "/images/dna/mission-1.webp", alt: "Explore and experiment", width: 590, height: 590 },
      },
      {
        title: "Cultivate Innovation Culture",
        description:
          "We inspire others and foster a culture of continuous learning through training, sharing knowledge, and encouraging creativity within the organization",
        image: { src: "/images/dna/mission-2.webp", alt: "Cultivate innovation culture", width: 590, height: 590 },
      },
      {
        title: "Simplify Complexity",
        description:
          "We simplify intricate processes by taking small, steady steps, ensuring progress and accessibility for all. Create Impact Beyond Boundaries",
        image: { src: "/images/dna/mission-3.webp", alt: "Simplify complexity", width: 590, height: 590 },
      },
    ],
  },
  brand: {
    title: "OUR DNA",
    paragraphs: [
      "is the spirit that fuels who we are — creative, curious, bold, and human.",
      "It shapes how we think, how we work, and how we show up for each other every day. These are the attitudes that make our journey dynamic, fun, and full of possibility.",
    ],
    image: { src: "/images/dna/dna-photo.webp", alt: "Odyssey DNA artwork", width: 960, height: 1200 },
  },
  team: {
    headline: ["FEEL THE SHIFT", "LIVE THE CHANGE"],
    image: { src: "/images/dna/team-photo.webp", alt: "Odyssey team", width: 1462, height: 974 },
    intro:
      "At Odyssey, we design experiences, programs, and platforms that make innovation accessible to everyone—whether you’re learning something new, co-creating with others, or turning ideas into real projects.",
    listTitle: "Our work spans across:",
    list: [
      "Innovation strategy & facilitation",
      "Culture activation & learning experiences",
      "AI enablement & digital tools",
      "Cross-functional workshops, sprints, and labs",
    ],
    outro: "Every activity is designed with one belief: when people grow, the organization grows.",
    traits: [
      { title: "CREATIVE", description: "Innovation and out-of-the-box thinking drive our approach to every challenge." },
      {
        title: "Play full Spirit",
        description:
          "We embrace a fun, energetic, and light-hearted approach, making the journey as enjoyable as the destination",
      },
      { title: "Possible Attitude", description: "We believe that anything is achievable with the right mindset and effort." },
      { title: "BRAVE", description: "We take bold steps, challenging the status quo and pushing boundaries." },
      {
        title: "HUMAN Centric Mindset",
        description: "Everything we do revolves around understanding and meeting customer needs.",
      },
      {
        title: "Supportive",
        description: "We are always there for our customers and team members, offering help and guidance.",
      },
    ],
  },
};
