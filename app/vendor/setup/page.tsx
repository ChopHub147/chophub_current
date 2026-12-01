import VendorSetupForm from "../setup-form";

export default async function VendorSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; status?: string }>;
}) {
  const { token } = await searchParams;
  return <VendorSetupForm token={token ?? ""} />;
}
