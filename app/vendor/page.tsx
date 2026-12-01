import { cookies } from "next/headers";
import { getAuthenticatedVendor, vendorCookieName } from "@/lib/vendor-auth";
import VendorLogin from "./login";
import VendorPortal from "./portal";

export default async function VendorPage() {
  const vendor = await getAuthenticatedVendor((await cookies()).get(vendorCookieName)?.value);
  if (!vendor) return <VendorLogin />;
  return <VendorPortal vendor={vendor} />;
}
