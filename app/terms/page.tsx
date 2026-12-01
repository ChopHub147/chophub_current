import PolicyPage, { type PolicySection } from "@/components/policy-page";

const sections: PolicySection[] = [
  {
    title: "1. About ChopHub",
    paragraphs: [
      "ChopHub connects customers with cooked food, groceries, fresh food, and participating vendors for delivery in and around Calabar. ChopHub is a platform. Most food and products are prepared or supplied by independent vendors. We do not cook, manufacture, or control the preparation of vendor products unless expressly stated.",
    ],
  },
  {
    title: "2. Eligibility and Accounts",
    paragraphs: [
      "You must be at least 18 years old and capable of entering a binding contract. You are responsible for the accuracy of your contact, delivery, and payment information and for keeping your account credentials secure. We may contact you by phone, email, or WhatsApp regarding orders, delivery, payments, or account matters.",
    ],
  },
  {
    title: "3. Products, Prices, and Availability",
    paragraphs: [
      "Product descriptions, photos, prices, portions, and availability are provided in good faith and may change. Photos are illustrative only. Delivered items may vary reasonably by season, supplier, preparation method, or packaging. An order is subject to vendor acceptance, product availability, and successful payment confirmation. If an item is unavailable or its price changes before confirmation, we will contact you with options.",
    ],
  },
  {
    title: "4. Orders and Delivery",
    paragraphs: [
      "You must provide a complete and accurate delivery address, area, phone number, and useful landmark. Delivery charges are calculated based on distance, route, and any applicable fees shown at checkout. Delivery times are estimates only. Delays may occur due to preparation time, vendor availability, traffic, weather, security conditions, incorrect details, or driver availability. You should be available to receive your order. We may charge for a second delivery attempt where appropriate.",
    ],
  },
  {
    title: "5. Payment",
    paragraphs: [
      "Online payments are processed by Paystack. ChopHub does not receive or store your full card number. Bank-transfer orders are not complete until we confirm receipt. Failed, duplicate, or mismatched payments may require verification before an order is released.",
    ],
  },
  {
    title: "6. Refunds and Cancellations",
    paragraphs: [
      "If an item is missing, damaged, materially different, or unsafe, contact us promptly (ideally within 2 hours of delivery). Do not consume a product you believe is unsafe; preserve packaging where possible.",
    ],
    bullets: [
      "You may cancel an order before the vendor has accepted or begun preparation.",
      "Once preparation has started, cancellation may not be possible or may incur a fee.",
      "Approved refunds are processed to the original payment method, subject to Paystack’s timelines and any applicable fees.",
      "We are not obligated to refund for issues caused by incorrect delivery details, customer unavailability, or preference-based dissatisfaction.",
    ],
  },
  {
    title: "7. Food Safety, Quality, and Allergies",
    paragraphs: [
      "Vendors are responsible for the preparation, quality, and safety of their food and products. Recipes, descriptions, and photos are for information only. You are solely responsible for checking ingredients for allergies, dietary restrictions, and suitability. Cooking outcomes and product quality can vary. ChopHub is not liable for foodborne illness, allergic reactions, undercooked items, or dissatisfaction arising from vendor products, except where required by law.",
    ],
  },
  {
    title: "8. Acceptable Use",
    paragraphs: [
      "You must not submit fraudulent orders or payment claims; misuse the platform; interfere with other users’ accounts; scrape or copy the service; or use ChopHub for any illegal purpose. We may suspend or terminate accounts that violate these Terms.",
    ],
  },
  {
    title: "9. Intellectual Property",
    paragraphs: [
      "All ChopHub branding, logos, website design, and original content are owned by or licensed to ChopHub. You may not use them without written permission.",
    ],
  },
  {
    title: "10. Limitation of Liability",
    paragraphs: [
      "To the fullest extent permitted by Nigerian law, ChopHub’s total liability for any claim arising from your use of the service shall not exceed the amount you paid for the affected order. We are not liable for indirect, incidental, special, consequential, or punitive damages, including lost profits, food-related illness or injury caused by vendor products, delivery delays outside our reasonable control, or force majeure events (weather, traffic, power outages, security issues, etc.).",
    ],
  },
  {
    title: "11. Changes to Terms",
    paragraphs: [
      "We may update these Terms. The version published on this page applies to future use after the update date. Continued use constitutes acceptance.",
    ],
  },
  {
    title: "12. Governing Law",
    paragraphs: [
      "These Terms are governed by the laws of the Federal Republic of Nigeria. Any disputes shall be subject to the courts of Cross River State (or Lagos State if preferred for operational convenience).",
    ],
  },
  {
    title: "13. Contact",
    paragraphs: [
      "Questions about these Terms: support@chophub.ng",
    ],
  },
];

export default function TermsPage() {
  return <PolicyPage title="Terms of Service" summary="These Terms govern your use of the ChopHub website, mobile experience, and related services operated by ChopHub. By creating an account, placing an order, or using the service, you agree to these Terms." sections={sections} />;
}
