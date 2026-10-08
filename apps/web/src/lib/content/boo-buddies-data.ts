import type { BooBuddiesChrome } from "./types";

/*
 * The Boo Buddies page — the parts of Figma 834:28665 with no table behind
 * them: the six characters (their avatar crops, cards and profile from the
 * "character detail" component set 686:102086) and the page copy. Episodes and
 * the series' links come from the BFF.
 *
 * `chatHref` makes a character's Chat tile a link (its AI Companion chat, for
 * example). Leave it out and the tile is a plain picture.
 *
 * `avatar.box` is Figma's placement of the full-body drawing inside the 80px
 * avatar tile (px, left measured from the tile's centre), so each face lands
 * where the design has it.
 */
const P = "/images/boo-buddies";

export const booBuddies: BooBuddiesChrome = {
  chat: {
    title: "The Boo Buddies Chat",
    description:
      "Chat with your favorite Boo Buddy, ask questions, exchange ideas, and discover new perspectives through engaging conversations.",
  },
  about: {
    name: "The Boo Buddies",
    text: "is a learning platform that combines Webtoon storytelling, an AI Companion, and Employee Insights to transform complex topics into engaging, easy-to-understand experiences that employees can apply in their everyday work.",
    cta: "Join the Boo buddies Community",
    // The community chat in Microsoft Teams; a phone hands the link to the app.
    ctaHref:
      "https://teams.microsoft.com/l/message/19:eac80f58-95a9-4153-9d46-990e703947c4_f72ba367-6892-4d8b-b39f-59333a33502f@unq.gbl.spaces/1791425268713?context=%7B%22contextType%22%3A%22chat%22%7D",
    qrAlt: "The Boo Buddies บนมือถือ — อ่านบนมือถือ ง่ายกว่านะ สแกน QR Code เล้ยยย!",
  },
  whoTitle: "Who's in The Boo Buddies",
  // Chat row order (Figma 834:28683).
  chatOrder: ["tawan", "pp", "eye", "sun", "group", "ou"],
  // "Who's in" order (Figma 834:28833).
  characters: [
    {
      id: "pp",
      name: "พีพี",
      avatar: { src: `${P}/characters/pp.svg`, bg: "#ffd3af", box: { width: 90, height: 288, dx: 4, top: 9 } },
      card: `${P}/cards/pp.svg`,
      banner: `${P}/banners/pp.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3FtemplateInstanceId%3D9aea777f-5484-4465-9aa7-62afef1520a6%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=f82668d3-91bf-407d-99d1-a889ebb96351&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#fcd9bc",
      profile: [
        { label: "อายุ", value: "28 ปี" },
        { label: "ตำแหน่ง", value: "BA (Business Analyst) ฝ่าย Innovation" },
        { label: "Background", value: "จบสายสถาปัตย์และสนใจเทคโนโลยี และงานสร้างสรรค์มาตลอด ทำให้มองโลกใหม่ ๆ ด้วยความตื่นเต้น" },
        { label: "บุคลิก", value: "ร่าเริง เสียงดัง ชอบแซวเพื่อน บางครั้งกวนโอ๊ยจนทีมปวดหัว" },
      ],
    },
    {
      id: "tawan",
      name: "ตะวัน",
      avatar: { src: `${P}/characters/tawan.svg`, bg: "#c3efff", box: { width: 75, height: 259, dx: 1.5, top: 8 } },
      card: `${P}/cards/tawan.svg`,
      banner: `${P}/banners/tawan.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3Fsource%3Dapp-details-dialog%26templateInstanceId%3Da9b66619-1270-438e-96d5-9452739e1a1f%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=3b63b573-ff71-45f2-9006-25f8b8679295&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#ccebf8",
      profile: [
        { label: "อายุ", value: "28 ปี (ตอนยังมีชีวิต)" },
        { label: "ตำแหน่ง", value: "?" },
        { label: "Background", value: "อดีตพนักงานดาวรุ่งของบริษัท เสียชีวิตเมื่อหลายสิบปีก่อน กลายเป็นวิญญาณเฝ้าออฟฟิศ" },
        { label: "บุคลิก", value: "สุภาพ จริงจัง มีความเป็นทางการสูง \n(คนรุ่นก่อน)" },
      ],
    },
    {
      id: "eye",
      name: "อาย",
      avatar: { src: `${P}/characters/eye.svg`, bg: "#e9d3ff", box: { width: 117, height: 299, dx: 7.5, top: 9 } },
      card: `${P}/cards/eye.svg`,
      banner: `${P}/banners/eye.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3Fsource%3Dapp-details-dialog%26templateInstanceId%3D93fd5c55-7d1d-4101-aed8-96bdd0e01d69%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=331d49c6-9d37-40cb-94b8-bb37c04dfb4d&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#ebd8e2",
      profile: [
        { label: "อายุ", value: "28 ปี" },
        { label: "ตำแหน่ง", value: "UX/UI Designer" },
        { label: "Background", value: "รุ่นใหม่ไฟแรง เต็มไปด้วย ความกระตือรือร้น อยากลอง อยากเรียนรู้ และพร้อม ช่วยเหลือเพื่อนร่วมทีมเสมอ" },
        { label: "บุคลิก", value: "อ่อนโยน เอาใจใส่ ยิ้มง่าย ใครอยู่ใกล้ก็รู้สึกสบายใจ มีพลังบวกสูง" },
      ],
    },
    {
      id: "sun",
      name: "ซัน",
      avatar: { src: `${P}/characters/sun.svg`, bg: "#ffebb0", box: { width: 89, height: 290, dx: 2.5, top: 8 } },
      card: `${P}/cards/sun.svg`,
      banner: `${P}/banners/sun.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3Fsource%3Dapp-details-dialog%26templateInstanceId%3D673a80c6-7316-447e-a118-33f5b61e06ef%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=52638074-f445-4e0f-b5d6-44ef9bd81bbd&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#ffedb5",
      profile: [
        { label: "อายุ", value: "34 ปี" },
        { label: "ตำแหน่ง", value: "System Analyst" },
        { label: "Background", value: "เป็นคนที่ผ่านประสบการณ์ มาหลากหลาย มีภาพใหญ่ในหัวเสมอ และชอบมองไปข้างหน้า มากกว่าจมอยู่กับปัจจุบัน" },
        { label: "บุคลิก", value: "จริงจัง มั่นใจ พูดเก่ง เวลาพูดมักอธิบาย เป็นระบบชัดเจน ชอบคิดเชิงวิเคราะห์" },
      ],
    },
    {
      id: "group",
      name: "กรุ๊ป",
      avatar: { src: `${P}/characters/group.svg`, bg: "#c6ffc7", box: { width: 98.62, height: 333, dx: 4.31, top: 7 } },
      card: `${P}/cards/group.svg`,
      banner: `${P}/banners/group.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3Fsource%3Dapp-details-dialog%26templateInstanceId%3Dad1e19d9-9d64-4e4a-992c-729d4b9c96ba%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=8d6151d5-a523-468e-8401-0fddc05f0cbb&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#d1e5db",
      profile: [
        { label: "อายุ", value: "31 ปี" },
        { label: "ตำแหน่ง", value: "Project Manager" },
        { label: "Background", value: "ทำงานในบริษัทมาก่อนพีพี 1–2 ปี ผ่านช่วง “เด็กใหม่” มาแล้วจึงปรับตัว แบบ Slow life ไม่เครียดกับงาน" },
        { label: "บุคลิก", value: "ชิล ๆ รักอิสระ ใช้ชีวิตง่าย ๆ ไม่ชอบเครียด กับเรื่องเล็กน้อย เวลาอยู่วงเพื่อนคือสาย “ฟังมากกว่าเล่า”" },
      ],
    },
    {
      id: "ou",
      name: "อู๋",
      avatar: { src: `${P}/characters/ou.svg`, bg: "#cbcbcb", box: { width: 89, height: 262, dx: 6.5, top: 9 } },
      card: `${P}/cards/ou.svg`,
      banner: `${P}/banners/ou.svg`,
      chatHref:
        "https://teams.microsoft.com/dl/launcher/launcher.html?url=%2F_%23%2Fl%2Fapp%2Ff6405520-7907-4464-8f6e-9889e2fb7d8f%3Fsource%3Dapp-details-dialog%26templateInstanceId%3Dfde54168-3d1d-42c3-83c0-229ec50c25cf%26environment%3DDefault-d614f0f3-83bb-47a9-896b-7464a2fa52fe&type=app&deeplinkId=aa4e9e3d-5ea7-487a-a02e-e43c383cbbb4&directDl=true&msLaunch=true&enableMobilePage=true&suppressPrompt=true",
      tint: "#ece4d1",
      profile: [
        { label: "อายุ", value: "29 ปี" },
        { label: "ตำแหน่ง", value: "Developer / Tech Specialist" },
        { label: "Background", value: "สาย Tech เต็มตัว เก่งงานเบื้องหลัง ชอบทำงานเงียบ ๆ ไม่ชอบ spotlight แต่ทีมไว้ใจได้เสมอ" },
        { label: "บุคลิก", value: "เงียบขรึม สุขุม ดูจริงจัง พูดน้อย \nแต่เวลาพูดจะสั้น ๆ ตรงประเด็น มีน้ำหนัก" },
      ],
    },
  ],
};
