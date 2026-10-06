export type Service = {
  slug: string;
  name: string;
  contactValue: string;
  summary: string;
  description: string;
  comingSoon?: boolean;
};

export const services: Service[] = [
  {
    slug: "custom-software-development",
    name: "Custom Software Development",
    contactValue: "Web App",
    summary: "Web and mobile applications tailored to your business, not templates, not guesswork.",
    description:
      "We design and build custom web and mobile applications shaped around how your business actually works. Every project starts with understanding your real workflow, not fitting you into a template.",
  },
  {
    slug: "saas-products",
    name: "SaaS Products",
    contactValue: "SaaS Product",
    summary: "User accounts, billing, and everything your customers need to sign up and stay.",
    description:
      "Have an idea for a subscription product? We build the full package: user accounts, billing, onboarding, and the infrastructure your customers need to sign up, stay, and grow with you.",
  },
  {
    slug: "mvps-for-startups",
    name: "MVPs for Startups",
    contactValue: "Web App",
    summary: "Lean, functional first versions that help you validate your idea and move quickly.",
    description:
      "Test your idea in the real world before investing everything into it. We build lean, functional first versions that help you validate fast and move quicker, without overbuilding before you have users.",
  },
  {
    slug: "ecommerce-platforms",
    name: "Ecommerce Platforms",
    contactValue: "Ecommerce",
    summary: "From Shopify builds to fully custom stores that convert visitors into customers.",
    description:
      "From Shopify builds to fully custom stores, we create online shopping experiences designed to convert visitors into customers, not just look good.",
  },
  {
    slug: "websites-wordpress",
    name: "Websites & WordPress",
    contactValue: "Website",
    summary: "A professional, fast, mobile ready website, built and launched in weeks, not months.",
    description:
      "A professional, fast, mobile ready website built and launched in weeks, not months. Includes WordPress builds for clients who want to manage their own content going forward.",
  },
  {
    slug: "hosting-maintenance",
    name: "Hosting & Maintenance",
    contactValue: "Website",
    summary: "We keep your site secure, updated, and backed up, so you never have to think about it.",
    description:
      "Ongoing hosting setup, security updates, and backups for sites we've built or sites you already have. You focus on your business, we keep the technical side running.",
  },
  {
    slug: "strategy-tech-consultations",
    name: "Strategy & Tech Consultations",
    contactValue: "Strategy / Tech Consultation",
    summary:
      "Need a second opinion before you spend real money? Book a paid session to talk through architecture, tech stack, or wherever your project's stuck.",
    description:
      "Paid 1:1 advisory sessions for founders and businesses who need direction, not a full build. Architecture decisions, tech stack choices, or a second opinion before committing budget. Flat fee per session, extra time billed hourly.",
  },
  {
    slug: "automation-workflow-integrations",
    name: "Automation Workflow & Integrations",
    contactValue: "Not sure yet",
    summary: "Connect the tools your business already uses and automate repetitive work across your workflow.",
    description:
      "Workflow automation and system integrations that connect the tools your business already uses, reduce repetitive work, and keep information moving between systems. Coming soon as we build out this capability.",
    comingSoon: true,
  },
  {
    slug: "3d-websites",
    name: "3D Websites",
    contactValue: "Not sure yet",
    summary:
      "Immersive, interactive 3D experiences for brands that want to stand out: product showcases, portfolio pages, and more.",
    description:
      "Immersive, interactive 3D web experiences for brands that want to stand out. Coming soon as we build out this capability.",
    comingSoon: true,
  },
];

export const contactServiceOptions = [
  "Website",
  "Web App",
  "Mobile App",
  "SaaS Product",
  "Ecommerce",
  "Strategy / Tech Consultation",
  "Not sure yet",
];

export const budgetOptions = [
  "Under $1,000",
  "$1,000 – $5,000",
  "$5,000 – $15,000",
  "$15,000 – $50,000",
  "$50,000 – $90,000",
  "$90,000 – $100,000",
  "$100,000+",
];

export const timelineOptions = ["ASAP", "1–3 months", "3–6 months", "Flexible"];
