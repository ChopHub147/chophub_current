import PolicyPage, { type PolicySection } from "@/components/policy-page";

const sections: PolicySection[] = [
  {
    title: "1. Information We Collect",
    paragraphs: [
      "We collect information you provide when you create an account, submit a vendor, rider, or agent application, place an order, contact us, or request support.",
    ],
    bullets: [
      "Account and contact details: name, phone number, email, username.",
      "Delivery information: address, area, landmarks, and optional location coordinates.",
      "Order details: items, vendor selections, payment status, and support messages.",
      "Agent applications: phone and WhatsApp numbers, service area, date of birth, emergency contact, bank payout details, and an optional profile photo.",
      "Technical data: browser type, device information, and basic usage data necessary to operate the site.",
      "Vendor/rider application data (if you apply).",
    ],
  },
  {
    title: "2. How We Use Information",
    paragraphs: [
      "We use your information to provide and improve the ChopHub service, process orders, calculate delivery fees, coordinate with vendors and riders, prevent fraud and maintain security, respond to support requests, keep business and accounting records, and communicate about your orders.",
      "Agent application details are used to review and administer staff accounts, coordinate operations, contact an emergency contact when reasonably necessary, and process staff payouts.",
      "Lawful bases under the NDPA include performance of a contract, legitimate interests, and consent where required.",
    ],
  },
  {
    title: "3. Sharing",
    paragraphs: [
      "We share only the information needed to fulfil orders and operate the service with participating vendors and delivery personnel; payment processors such as Paystack; hosting and database providers such as Supabase; and communication providers such as Resend.",
      "Agent profile and payout details are available to the relevant agent and authorized ChopHub administrators. They are not shown to customers, vendors, riders, or other agents. Agent profile photos are stored privately and served only through authenticated agent or administrator access.",
      "We do not sell your personal information. We may disclose information where required by law or to protect ChopHub and our users.",
    ],
  },
  {
    title: "4. Payments and Security",
    paragraphs: [
      "Card details are handled by Paystack and are not stored by ChopHub. We use reasonable technical and organisational safeguards. No online service can guarantee absolute security.",
    ],
  },
  {
    title: "5. Cookies and Local Storage",
    paragraphs: [
      "We use necessary local storage to remember your cart and support the ordering experience. Third-party providers may use their own cookies.",
    ],
  },
  {
    title: "6. Retention",
    paragraphs: [
      "We retain information for as long as needed to provide services, resolve disputes, meet legal and accounting obligations, and protect the platform. Order and financial records are typically kept for the period required by Nigerian tax and company laws.",
    ],
  },
  {
    title: "7. Your Rights (NDPA)",
    paragraphs: [
      "You have the right to access the personal data we hold about you; request correction of inaccurate data; request deletion subject to legal retention requirements; object to or restrict certain processing; withdraw consent where processing is based on consent; and lodge a complaint with the Nigeria Data Protection Commission (NDPC).",
      "To exercise these rights, contact support@chophub.ng. We may need to verify your identity.",
    ],
  },
  {
    title: "8. Children",
    paragraphs: [
      "ChopHub is not directed at children under 18.",
    ],
  },
  {
    title: "9. Changes",
    paragraphs: [
      "We may update this policy. The current version will be posted on this page with the effective date.",
    ],
  },
  {
    title: "10. Contact",
    paragraphs: [
      "Privacy questions: support@chophub.ng. You may also contact the Nigeria Data Protection Commission if you are unsatisfied with our response.",
    ],
  },
];

export default function PrivacyPage() {
  return <PolicyPage title="Privacy Policy" summary="This Privacy Policy explains how ChopHub collects, uses, shares, and protects personal information when you use our website and services. We process personal data in accordance with the Nigeria Data Protection Act 2023 (NDPA) and applicable regulations." effectiveDate="1 December 2026" sections={sections} />;
}
