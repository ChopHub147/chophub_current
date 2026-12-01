import PolicyPage, { type PolicySection } from "@/components/policy-page";

const sections: PolicySection[] = [
  {
    title: "1. When you can cancel",
    paragraphs: [
      "You may cancel an order before the vendor has accepted it or started preparation.",
      "Once the vendor has accepted the order or begun preparing it, cancellation is generally not possible.",
      "If we are unable to fulfil an order (item unavailable, vendor issue, etc.), we will contact you and offer a full refund or suitable alternative.",
    ],
  },
  {
    title: "2. Issues with your order",
    paragraphs: [
      "Contact us as soon as possible (ideally within 2 hours of delivery) if an item is missing, damaged or spoiled on arrival, materially different from what you ordered, or you believe a product is unsafe.",
      "Please do not consume any item you believe is unsafe. Keep the packaging and take photos where possible so we can investigate with the vendor.",
    ],
  },
  {
    title: "3. What we may refund",
    paragraphs: [
      "We may issue full or partial refunds for missing, damaged, or incorrect items after verification; a full refund if we cannot deliver the order for reasons within our or the vendor’s control; or a refund of the delivery fee if the order was never delivered due to our error.",
      "We do not normally refund for customer unavailability or incorrect address details provided by you; preference-based dissatisfaction (taste, portion size preference, etc.) after the food has been delivered in good condition; or issues caused by delay once the order has left the vendor, unless the delay was extreme and caused the food to spoil.",
    ],
  },
  {
    title: "4. How refunds are processed",
    paragraphs: [
      "Approved refunds are returned to the original payment method (Paystack card or bank transfer). Processing time is typically 3–10 business days, depending on your bank or Paystack.",
      "We may request photos or additional information before approving a refund.",
    ],
  },
  {
    title: "5. How to request a refund or report an issue",
    paragraphs: [
      "Contact us via WhatsApp at +234 808 168 8937, by phone at +234 903 694 2667, or by email at support@chophub.ng.",
      "Please include your order number, a description of the issue, and photos if available.",
    ],
  },
  {
    title: "6. Changes",
    paragraphs: [
      "We may update this policy. The version published on this page applies from the effective date shown above.",
    ],
  },
];

export default function RefundsPage() {
  return (
    <PolicyPage
      title="Refund Policy"
      summary="This Refund Policy explains how cancellations, issues with orders, and refunds are handled on ChopHub. It forms part of our Terms of Service."
      sections={sections}
    />
  );
}
