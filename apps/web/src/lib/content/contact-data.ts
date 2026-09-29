import type { ContactPage } from "./types";

/*
 * Let's Talk page — static content from Figma node 279:6862.
 */
export const contactPage: ContactPage = {
  headline: [
    { text: "Let’s create what’s next. " },
    { text: "Share your ideas", small: true },
    { text: ", explore possibilities, and build meaningful innovation together." },
  ],
  lead: {
    title: "For collaboration, ideas, or new possibilities",
    body: "Got a question, an idea, or something you want to explore with us? Send us a message and the Odyssey team will get back to you soon. We’re here to connect, co-create, and help turn your ideas into meaningful impact.",
  },
  details: [
    { label: "Email", value: "odyssey@thailfie.com", href: "mailto:odyssey@thailfie.com" },
    { label: "Address", value: "Thai Life Insurance, 123 Ratchadaphisek Rd, Din Daeng, Bangkok 10400" },
    { label: "Phone", value: "+66 800 000 000", href: "tel:+66800000000" },
  ],
  social: { label: "Get connect" },
  join: { label: "Interested\nin joining us?", cta: { label: "Join the Journey", href: "/employee" } },
};
