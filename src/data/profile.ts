export const profile = {
  name: "Quert Alfonso M. Villafuerte",
  born: 2004,
  tagline: "AI tools, automation & web apps",
  status: "open to remote AI work & internships",
  email: "quertvillafuerte10@gmail.com",
  location: "San Pablo City, Laguna, Philippines · remote, or onsite outside Laguna",
  aboutTitle: "building, experimenting, learning",
  about:
    "i'm a fourth-year BSIT student at LSPU San Pablo, specializing in web and mobile application development. i build AI tools that do real work: a studio that turns my voice into animated videos, a document screening app for my university, and pipelines that run on my own gpu. right now i am looking for remote AI or automation work, and a 400-hour internship.",
  experiments:
    "most of my work is getting a model to do a job reliably: clear instructions, checks it has to pass, and a person approving the result. i've also experimented with training LoRA adapters for local LLMs.",
  // contact page rows (only when href is filled in); youtube ones also show on the homepage
  socials: [
    { label: "github", href: "https://github.com/VillAlfonso" },
    { label: "youtube @Kyuuwei", href: "https://www.youtube.com/@Kyuuwei" },
    { label: "youtube @Kyuweiii", href: "https://www.youtube.com/@Kyuweiii" },
    {
      label: "credly",
      href: "https://www.credly.com/users/quert-alfonso-villafuerte.55a8c95e",
    },
  ] as { label: string; href: string }[],
};
