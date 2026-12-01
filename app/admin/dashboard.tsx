"use client";

import { useRouter } from "next/navigation";
import { freshFoodCatalogProducts, groceryCatalogProducts, mergeCatalogProducts } from "@/lib/catalog-defaults";
import { canDeleteReviewedOrder, getOrderReviewReasons } from "@/lib/order-review";
import { useCallback, useEffect, useState } from "react";

type Meal = {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  available: boolean;
};

type Order = {
  id: number;
  customer_name: string;
  customer_email?: string | null;
  customer_phone: string;
  delivery_address?: string;
  delivery_area: string;
  subtotal: number;
  food_subtotal?: number;
  total_amount?: number;
  delivery_distance_km?: number;
  delivery_fee?: number;
  extra_pickup_fee?: number;
  evening_driver_fee?: number;
  payment_method?: string | null;
  payment_status?: string | null;
  payment_reference?: string | null;
  amount_received?: number | string | null;
  amount_received_at?: string | null;
  pickup_vendors?: Array<{ id: number; name: string; address?: string; itemIds?: string[] }>;
  status: OrderStatus;
  rider_id?: number;
  rider_name?: string;
  rider_phone?: string;
  assigned_agent_id?: number | null;
  assigned_agent_name?: string | null;
  attention_reason?: string;
  events?: OrderEvent[];
  created_at: string;
};

type OrderEvent = {
  id: number;
  event_type: string;
  note: string;
  created_at: string;
  actor_type?: "admin" | "agent" | "rider" | "system" | null;
  actor_id?: number | null;
  actor_name?: string | null;
  from_status?: string | null;
  to_status?: string | null;
  reason?: string | null;
};

const orderStatuses = [
  ["new", "New"],
  ["vendor_confirmation", "Vendor confirmation"],
  ["vendors_confirmed", "Vendors confirmed"],
  ["rider_assigned", "Rider assigned"],
  ["pickup_in_progress", "Pickup in progress"],
  ["items_collected", "Items collected"],
  ["out_for_delivery", "Out for delivery"],
  ["delivered", "Delivered"],
  ["exception", "Needs attention"],
  ["cancelled", "Cancelled"],
] as const;

type OrderStatus = (typeof orderStatuses)[number][0];

function getOrderStatusLabel(status: string) {
  return orderStatuses.find(([value]) => value === status)?.[1] ?? status;
}

type ProductVariant = { name: string; price: number };

type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  section: "foodstuff" | "fresh-food";
  unit: string;
  price: number;
  image: string;
  stock_status: "in_stock" | "limited" | "unavailable";
  variant_options: ProductVariant[];
  is_deleted?: boolean;
};

type VendorOnboarding = {
  ownerName: string;
  email: string;
  whatsapp: string;
  yearsInBusiness: string;
  area: string;
  landmark: string;
  businessTypes: string[];
  primaryContact: string;
  backupContact: string;
  preferredContact: string[];
  description: string;
  supplyItems: Array<{ name: string; unit: string; price: string; notes: string }>;
  schedule: Record<string, { opening: string; closing: string; available: boolean }>;
  fulfilmentTime: string;
  largeOrderNotice: string;
  minimumOrder: string;
  urgentOrders: string;
  orderConfirmation: string[];
  restrictions: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  paymentContact: string;
  documents: Record<string, boolean>;
  noDocuments: boolean;
  declarationName: string;
  declarationDate: string;
  verificationStatus: "pending" | "verified" | "rejected";
  dateReceived: string;
  approvedBy: string;
  assignedCategory: string;
  approvalDate: string;
  internalNotes: string;
};

const onboardingDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const onboardingDocumentNames = ["Government-issued ID", "CAC / business registration", "Food / health permit", "Proof of business address", "Other supporting document"];

function createEmptyVendorOnboarding(): VendorOnboarding {
  return {
    ownerName: "", email: "", whatsapp: "", yearsInBusiness: "", area: "", landmark: "",
    businessTypes: [], primaryContact: "", backupContact: "", preferredContact: [], description: "",
    supplyItems: [],
    schedule: Object.fromEntries(onboardingDays.map((day) => [day, { opening: "", closing: "", available: false }])),
    fulfilmentTime: "", largeOrderNotice: "", minimumOrder: "", urgentOrders: "", orderConfirmation: [], restrictions: "",
    accountName: "", bankName: "", accountNumber: "", paymentContact: "",
    documents: {}, noDocuments: false, declarationName: "", declarationDate: "", verificationStatus: "pending",
    dateReceived: "", approvedBy: "", assignedCategory: "", approvalDate: "", internalNotes: "",
  };
}

function normalizeVendorOnboarding(value: unknown): VendorOnboarding {
  const defaults = createEmptyVendorOnboarding();
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;
  const saved = value as Partial<VendorOnboarding>;
  return {
    ...defaults,
    ...saved,
    businessTypes: Array.isArray(saved.businessTypes) ? saved.businessTypes.filter((item): item is string => typeof item === "string") : [],
    preferredContact: Array.isArray(saved.preferredContact) ? saved.preferredContact.filter((item): item is string => typeof item === "string") : [],
    orderConfirmation: Array.isArray(saved.orderConfirmation) ? saved.orderConfirmation.filter((item): item is string => typeof item === "string") : [],
    supplyItems: Array.isArray(saved.supplyItems) ? saved.supplyItems.filter((item): item is NonNullable<typeof item> => Boolean(item && typeof item === "object")).map((item) => ({ name: item.name || "", unit: item.unit || "", price: item.price || "", notes: item.notes || "" })) : [],
    schedule: saved.schedule && typeof saved.schedule === "object" && !Array.isArray(saved.schedule) ? { ...defaults.schedule, ...saved.schedule } : defaults.schedule,
    documents: saved.documents && typeof saved.documents === "object" && !Array.isArray(saved.documents) ? saved.documents : {},
    verificationStatus: saved.verificationStatus === "verified" || saved.verificationStatus === "rejected" ? saved.verificationStatus : "pending",
  };
}

type Vendor = { id: number; name: string; phone: string; address: string; latitude: number | null; longitude: number | null; notes: string; active: boolean; productIds: string[]; mealIds: number[]; mealPrices: Record<number, number | null>; mealAddonPrices: Record<number, Record<string, number>>; mealDays: Record<number, string[]>; onboardingData?: VendorOnboarding };
type VendorApplication = {
  id: number;
  business_name: string;
  owner_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  business_type: string;
  address: string;
  area: string;
  landmark: string;
  years_in_business: string;
  description: string;
  supply_items: Array<{ name: string; unit: string; price: string; notes: string }>;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  approved_vendor_id: number | null;
  onboarding_data: Record<string, unknown>;
};

function vendorApplicationOpeningHours(application: VendorApplication) {
  const schedule = application.onboarding_data?.schedule;
  if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) return "Not provided";
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return days.flatMap((day) => {
    const hours = (schedule as Record<string, unknown>)[day];
    if (!hours || typeof hours !== "object" || Array.isArray(hours)) return [];
    const entry = hours as { available?: unknown; opening?: unknown; closing?: unknown };
    return entry.available === true && typeof entry.opening === "string" && typeof entry.closing === "string"
      ? [`${day.slice(0, 3)} ${entry.opening}-${entry.closing}`]
      : [];
  }).join(", ") || "Not provided";
}

function vendorApplicationPayoutDetails(application: VendorApplication) {
  const data = application.onboarding_data;
  const values = [data.bankName, data.accountName, data.accountNumber ? `Account ${data.accountNumber}` : "", data.paymentContact ? `Contact ${data.paymentContact}` : ""];
  return values.filter((value): value is string => typeof value === "string" && value !== "").join(" · ") || "Not provided";
}

type Rider = { id: number; name: string; phone: string; base_area: string; availability: "available" | "busy" | "offline"; account_status: "pending" | "approved" | "suspended"; last_location_at?: string | null };
type AgentAccount = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  service_area: string | null;
  date_of_birth: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  profile_photo_url: string | null;
  email_verified_at: string | null;
  account_status: "pending" | "approved" | "suspended";
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
  commission_per_delivery: number;
};

type AdminLedger = {
  agents: Array<{ id: number; name: string; email: string; account_status: string; commission_per_delivery: number }>;
  riders: Array<{ id: number; name: string; phone: string; account_status: string }>;
  vendors: Array<{ id: number; name: string; active: boolean; email: string; portalAccountStatus: string | null; portalSetupComplete: boolean; bankName: string; accountName: string; accountNumber: string }>;
  balances: Array<{ recipientType: "vendor" | "rider" | "agent"; recipientId: number; totalEarned: number; totalPaid: number; available: number }>;
  entries: Array<{ id: number; recipient_type: string; recipient_id: number; recipient_name: string; entry_type: string; amount: number | string; description: string; metadata?: { legacy_customer_price_model?: boolean }; created_at: string }>;
  payouts: Array<{ id: number; recipient_type: string; recipient_id: number; recipient_name: string; amount: number | string; payment_reference: string; paid_at: string; recorded_by: string }>;
};

type VendorCharge = {
  id: number;
  recipient_id: number;
  recipient_name: string;
  amount: number | string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export default function AdminDashboard({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const router = useRouter();

  const [activeSection, setActiveSection] = useState<
    "menu" | "availability" | "products" | "vendors" | "riders" | "agents" | "ledger" | "orders"
  >("menu");

  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoadingMeals, setIsLoadingMeals] = useState(true);
  const [mealError, setMealError] = useState("");
  const [savingMealId, setSavingMealId] = useState<number | null>(null);
  const [isCreatingMeal, setIsCreatingMeal] = useState(false);
  const [newMeal, setNewMeal] = useState<Omit<Meal, "id">>({ name: "", description: "", price: 0, category: "", image: "", available: true });

  const [pendingAvailability, setPendingAvailability] = useState<
    Record<number, boolean>
  >({});

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderView, setOrderView] = useState<"active" | "history" | "review">("active");
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderPaymentFilter, setOrderPaymentFilter] = useState("all");
  const flaggedOrders = orders.filter((order) => getOrderReviewReasons(order).length > 0);
  const visibleOrders = orderView === "review"
    ? flaggedOrders
    : orders.filter((order) =>
        orderView === "history"
          ? order.status === "delivered" || order.status === "cancelled"
          : order.status !== "delivered" && order.status !== "cancelled"
      );
  const normalizedOrderSearch = orderSearchQuery.trim().toLowerCase();
  const filteredVisibleOrders = visibleOrders.filter((order) => {
    const paymentStatus = order.payment_status?.trim().toLowerCase() || "legacy";
    const searchableText = [
      order.id,
      order.customer_name,
      order.customer_email,
      order.customer_phone,
      order.delivery_address,
      order.delivery_area,
      order.rider_name,
      order.assigned_agent_name,
      order.pickup_vendors?.map((vendor) => vendor.name).join(" "),
    ].filter(Boolean).join(" ").toLowerCase();
    return (
      (!normalizedOrderSearch || searchableText.includes(normalizedOrderSearch)) &&
      (orderStatusFilter === "all" || order.status === orderStatusFilter) &&
      (orderPaymentFilter === "all" ||
        (orderPaymentFilter === "unpaid" ? paymentStatus !== "paid" : paymentStatus === orderPaymentFilter))
    );
  });
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);
  const [orderOperationError, setOrderOperationError] = useState("");
  const [receivedAmountDrafts, setReceivedAmountDrafts] = useState<Record<number, string>>({});
  const [vendorListsByOrder, setVendorListsByOrder] = useState<Record<number, Array<{ id: number; name: string }>>>({});
  const [vendorChargesByOrder, setVendorChargesByOrder] = useState<Record<number, VendorCharge[]>>({});
  const [vendorChargeDrafts, setVendorChargeDrafts] = useState<Record<string, string>>({});
  const [vendorChargesLoadingOrder, setVendorChargesLoadingOrder] = useState<number | null>(null);
  const [savingVendorChargeKey, setSavingVendorChargeKey] = useState<string | null>(null);
  const [vendorChargeError, setVendorChargeError] = useState("");
  const [orderDeleteError, setOrderDeleteError] = useState("");
  const [orderDeleteConfirmation, setOrderDeleteConfirmation] = useState<{
    orderId: number;
    text: string;
  } | null>(null);
  const [riderDrafts, setRiderDrafts] = useState<Record<number, { name: string; phone: string }>>({});
  const [attentionDrafts, setAttentionDrafts] = useState<Record<number, string>>({});

  const [products, setProducts] = useState<Product[]>([]);
  const [productSectionView, setProductSectionView] = useState<Product["section"]>("foodstuff");
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productError, setProductError] = useState("");
  const [productSavedMessage, setProductSavedMessage] = useState("");
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [savingAllProducts, setSavingAllProducts] = useState(false);
  const [deletingProductCategory, setDeletingProductCategory] = useState<string | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorError, setVendorError] = useState("");
  const [vendorSavedMessage, setVendorSavedMessage] = useState("");
  const [savingVendorId, setSavingVendorId] = useState<number | "new" | null>(null);
  const [vendorApplications, setVendorApplications] = useState<VendorApplication[]>([]);
  const [vendorApplicationError, setVendorApplicationError] = useState("");
  const [reviewingVendorApplicationId, setReviewingVendorApplicationId] = useState<number | null>(null);
  const [newVendor, setNewVendor] = useState<Omit<Vendor, "id">>({ name: "", phone: "", address: "", latitude: null, longitude: null, notes: "", active: false, productIds: [], mealIds: [], mealPrices: {}, mealAddonPrices: {}, mealDays: {}, onboardingData: createEmptyVendorOnboarding() });
  const [riders, setRiders] = useState<Rider[]>([]);
  const [riderError, setRiderError] = useState("");
  const [savingRiderId, setSavingRiderId] = useState<number | "new" | null>(null);
  const [newRider, setNewRider] = useState<Omit<Rider, "id" | "last_location_at">>({ name: "", phone: "", base_area: "", availability: "offline", account_status: "pending" });
  const [agentAccounts, setAgentAccounts] = useState<AgentAccount[]>([]);
  const [agentAccountError, setAgentAccountError] = useState("");
  const [savingAgentId, setSavingAgentId] = useState<number | null>(null);
  const [ledger, setLedger] = useState<AdminLedger | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState("");
  const [ledgerNotice, setLedgerNotice] = useState("");
  const [savingPayout, setSavingPayout] = useState(false);
  const [payoutDraft, setPayoutDraft] = useState({ recipient: "", amount: "", reference: "", note: "" });
  const [vendorPortalEmails, setVendorPortalEmails] = useState<Record<number, string>>({});
  const [invitingVendorId, setInvitingVendorId] = useState<number | null>(null);
  const [vendorInviteNotice, setVendorInviteNotice] = useState("");
  const [vendorInviteError, setVendorInviteError] = useState("");

  const [newProduct, setNewProduct] = useState<Product>({
    id: "",
    name: "",
    description: "",
    category: "",
    subcategory: "",
    section: "foodstuff",
    unit: "",
    price: 0,
    image: "",
    stock_status: "in_stock",
    variant_options: [],
  });
  const visibleProducts = products.filter((product) => product.section === productSectionView);
  const normalizedProductSearchQuery = productSearchQuery.trim().toLowerCase();
  const filteredVisibleProducts = visibleProducts.filter((product) =>
    (productCategoryFilter === "All" || product.category.trim() === productCategoryFilter) &&
    (!normalizedProductSearchQuery ||
      [product.name, product.id, product.category, product.subcategory, product.unit, product.description]
        .join(" ")
        .toLowerCase()
        .includes(normalizedProductSearchQuery))
  );
  const visibleProductCategories = [...new Set(visibleProducts.map((product) => product.category.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const loadAdminLedger = useCallback(async () => {
    setLedgerLoading(true);
    setLedgerError("");
    try {
      const response = await fetch("/api/admin/ledger", { cache: "no-store" });
      const result = await response.json() as AdminLedger & { error?: string };
      if (!response.ok) throw new Error(result.error || "Earnings ledger could not be loaded.");
      setLedger(result);
    } catch (error) {
      setLedgerError(error instanceof Error ? error.message : "Earnings ledger could not be loaded.");
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  /* =========================
     LOAD MEALS
  ========================= */

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      fetch("/api/admin/meals")
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Could not load meals");
          }

          return response.json() as Promise<Meal[]>;
        })
        .then(setMeals)
        .catch(() =>
          setMealError(
            "Meals could not be loaded. Check that Supabase has been seeded."
          )
        )
        .finally(() => setIsLoadingMeals(false));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    fetch("/api/admin/riders").then(async (response) => {
      if (!response.ok) throw new Error("Could not load riders");
      return response.json() as Promise<Rider[]>;
    }).then(setRiders).catch(() => setRiderError("Riders could not be loaded. Run the delivery SQL in Supabase first."));
  }, []);

  useEffect(() => {
    fetch("/api/admin/agents", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Agent accounts could not be loaded.");
      return response.json() as Promise<AgentAccount[]>;
    }).then(setAgentAccounts).catch((error: unknown) => {
      setAgentAccountError(error instanceof Error ? error.message : "Agent accounts could not be loaded.");
    });
  }, []);

  /* =========================
     LOAD PRODUCTS
  ========================= */

  useEffect(() => {
    const builtInProducts: Product[] = [
      ...groceryCatalogProducts.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        subcategory: product.subcategory,
        section: "foodstuff" as const,
        unit: product.pack,
        price: product.price,
        image: product.icon,
        stock_status: product.available ? "in_stock" as const : "unavailable" as const,
        variant_options: product.variant_options,
      })),
      ...freshFoodCatalogProducts.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        subcategory: product.subcategory || "",
        section: "fresh-food" as const,
        unit: product.unit,
        price: product.price,
        image: product.icon,
        stock_status: product.stock === "Limited" ? "limited" as const : product.stock === "Unavailable" ? "unavailable" as const : "in_stock" as const,
        variant_options: product.variant_options || [],
      })),
    ];

    setProducts(builtInProducts);
    fetch("/api/admin/products")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load products");
        }

        return response.json() as Promise<Product[]>;
      })
      .then((loadedProducts) => {
        const removedProducts = loadedProducts.filter((product) => product.is_deleted);
        const normalizedProducts = loadedProducts.filter((product) => !product.is_deleted).map((product) => ({
            ...product,
            subcategory: product.subcategory || "",
            variant_options: Array.isArray(product.variant_options) ? product.variant_options : [],
          }));
        setProducts([
          ...mergeCatalogProducts(builtInProducts.filter((product) => product.section === "foodstuff"), normalizedProducts.filter((product) => product.section === "foodstuff"), removedProducts.filter((product) => product.section === "foodstuff")),
          ...mergeCatalogProducts(builtInProducts.filter((product) => product.section === "fresh-food"), normalizedProducts.filter((product) => product.section === "fresh-food"), removedProducts.filter((product) => product.section === "fresh-food")),
        ]);
      })
      .catch(() =>
        setProductError(
          "Products could not be loaded. Run the catalog SQL in Supabase first."
        )
      )
      .finally(() => setIsLoadingProducts(false));
  }, []);

  useEffect(() => {
    fetch("/api/admin/vendors")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load vendors");
        return response.json() as Promise<Vendor[]>;
      })
      .then(setVendors)
      .catch(() => setVendorError("Vendors could not be loaded. Check Supabase setup and apply supabase/vendor-onboarding.sql."));
  }, []);

  useEffect(() => {
    fetch("/api/admin/vendor-applications")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load vendor applications");
        return response.json() as Promise<VendorApplication[]>;
      })
      .then(setVendorApplications)
      .catch(() => setVendorApplicationError("Vendor applications could not be loaded. Apply supabase/vendor-self-signup.sql."));
  }, []);

  /* =========================
     LOAD ORDERS
  ========================= */

  useEffect(() => {
    fetch("/api/orders")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load orders");
        }

        return response.json() as Promise<Order[]>;
      })
      .then(setOrders)
      .catch(() => undefined);
  }, []);

  /* =========================
     MEAL AVAILABILITY
  ========================= */

  const saveAvailability = async (meal: Meal) => {
    const available =
      pendingAvailability[meal.id] ?? meal.available;

    setSavingMealId(meal.id);
    setMealError("");

    const response = await fetch("/api/admin/meals", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: meal.id,
        available,
      }),
    });

    if (!response.ok) {
      setMealError(
        "That availability change could not be saved."
      );
    } else {
      setMeals((current) =>
        current.map((item) =>
          item.id === meal.id
            ? {
                ...item,
                available,
              }
            : item
        )
      );

      setPendingAvailability((current) => {
        const next = {
          ...current,
        };

        delete next[meal.id];

        return next;
      });
    }

    setSavingMealId(null);
  };

  /* =========================
     UPDATE MEAL
  ========================= */

  const updateMeal = async (meal: Meal) => {
    setSavingMealId(meal.id);
    setMealError("");

    const response = await fetch("/api/admin/meals", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(meal),
    });

    if (!response.ok) {
      setMealError("That meal update could not be saved.");
    }

    setSavingMealId(null);
  };

  const addMeal = async () => {
    setMealError("");
    setIsCreatingMeal(true);
    try {
      const response = await fetch("/api/admin/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMeal),
      });
      const result = await response.json() as Meal | { error?: string };
      if (!response.ok) throw new Error("error" in result ? result.error : "That meal could not be added.");
      setMeals((current) => [...current, result as Meal].sort((left, right) => left.id - right.id));
      setNewMeal({ name: "", description: "", price: 0, category: "", image: "", available: true });
    } catch (error) {
      setMealError(error instanceof Error ? error.message : "That meal could not be added.");
    } finally {
      setIsCreatingMeal(false);
    }
  };

  /* =========================
     IMAGE UPLOAD
  ========================= */

  const uploadImage = async (
    file: File,
    onError: (message: string) => void = setProductError
  ): Promise<string | null> => {
    const formData = new FormData();

    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
        let errorMessage = "Image upload failed. Please try again.";

        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) errorMessage = data.error;
        } catch {
          // Keep the generic message when the server does not return JSON.
        }

        onError(errorMessage);

      return null;
    }

    const data = await response.json();

    return data.url as string;
  };

  const uploadProductImage = async (product: Product, file: File) => {
    setProductError("");
    const url = await uploadImage(file);
    if (!url) return;

    try {
      const response = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...product, image: url }),
      });
      if (!response.ok) throw new Error("The image uploaded, but could not be saved to this product. Please try Save changes.");
      setProducts((current) => current.map((item) => item.id === product.id ? { ...item, image: url } : item));
      setProductSavedMessage(`${product.name} image saved.`);
    } catch (error) {
      setProductError(error instanceof Error ? error.message : "The uploaded image could not be saved to this product.");
    }
  };

  /* =========================
     SAVE PRODUCT
  ========================= */

  const saveProduct = async (product: Product) => {
    setSavingProductId(product.id);
    setProductError("");

    const response = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(product),
    });

    if (!response.ok) {
      setProductError(
        "That product could not be saved."
      );
    } else {
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? product
            : item
        )
      );
    }

    setSavingProductId(null);
  };

  const saveAllProducts = async () => {
    setSavingAllProducts(true);
    setProductError("");
    setProductSavedMessage("");

    const results = await Promise.all(
      products.map(async (product) => {
        try {
          const response = await fetch("/api/admin/products", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(product),
          });
          return { id: product.id, ok: response.ok };
        } catch {
          return { id: product.id, ok: false };
        }
      })
    );

    const failedIds = results.filter((result) => !result.ok).map((result) => result.id);
    if (failedIds.length > 0) {
      setProductError(`Could not save ${failedIds.length} product${failedIds.length === 1 ? "" : "s"}: ${failedIds.join(", ")}. Try again.`);
    } else {
      setProductSavedMessage(`All ${products.length} products saved.`);
    }
    setSavingAllProducts(false);
  };

  /* =========================
     ADD PRODUCT
  ========================= */

  const addProduct = async () => {
    if (!newProduct.id.trim()) {
      setProductError(
        "Give the new product a unique ID before saving."
      );

      return;
    }

    setSavingProductId("new");
    setProductError("");

    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...newProduct,
        id: newProduct.id.trim(),
      }),
    });

    if (!response.ok) {
      setProductError(
        "That product could not be added. Check that its ID is unique."
      );
    } else {
      const created = (await response.json()) as Product[];

      setProducts((current) => [
        ...current,
        created[0] || {
          ...newProduct,
          id: newProduct.id.trim(),
        },
      ]);

      setNewProduct({
        id: "",
        name: "",
        description: "",
        category: "",
        subcategory: "",
        section: "foodstuff",
        unit: "",
        price: 0,
        image: "",
        stock_status: "in_stock",
        variant_options: [],
      });
    }

    setSavingProductId(null);
  };

  /* =========================
     DELETE PRODUCT
  ========================= */

  const deleteProduct = async (product: Product) => {
    if (
      !window.confirm(
        "Remove this product from the catalog?"
      )
    ) {
      return;
    }

    const response = await fetch(
      `/api/admin/products?id=${encodeURIComponent(product.id)}`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      }
    );

    if (!response.ok) {
      setProductError(
        "That product could not be removed."
      );
    } else {
      setProducts((current) =>
        current.filter(
          (item) => item.id !== product.id
        )
      );
      setProductSavedMessage(`${product.name} removed from the catalog.`);
    }
  };

  const deleteProductCategory = async (category: string) => {
    const affectedCount = visibleProducts.filter((product) => product.category.trim() === category).length;
    const sectionLabel = productSectionView === "foodstuff" ? "Groceries" : "Fresh Food";
    if (!affectedCount || category.toLowerCase() === "uncategorized") return;
    if (!window.confirm(`Delete “${category}” from ${sectionLabel}? Its ${affectedCount} product${affectedCount === 1 ? "" : "s"} will be moved to Uncategorized.`)) return;

    setDeletingProductCategory(category);
    setProductError("");
    setProductSavedMessage("");
    try {
      const params = new URLSearchParams({ section: productSectionView, category });
      const response = await fetch(`/api/admin/product-categories?${params}`, { method: "DELETE" });
      const result = await response.json() as { error?: string; productIds?: string[] };
      if (!response.ok) throw new Error(result.error || "That category could not be removed.");

      const movedIds = new Set(result.productIds || []);
      setProducts((current) => current.map((product) => movedIds.has(product.id) ? { ...product, category: "Uncategorized" } : product));
      setProductSavedMessage(`“${category}” was removed. Its ${movedIds.size} product${movedIds.size === 1 ? "" : "s"} moved to Uncategorized.`);
    } catch (error) {
      setProductError(error instanceof Error ? error.message : "That category could not be removed.");
    } finally {
      setDeletingProductCategory(null);
    }
  };

  const saveVendor = async (vendor: Vendor | Omit<Vendor, "id">) => {
    const isNew = !("id" in vendor);
    setSavingVendorId(isNew ? "new" : vendor.id);
    setVendorError("");
    setVendorSavedMessage("");
    try {
      const response = await fetch("/api/admin/vendors", { method: isNew ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vendor) });
      const result = await response.json().catch(() => ({})) as Vendor & { error?: string; welcomeEmailSent?: boolean };
      if (!response.ok) {
        setVendorError(result.error || "Vendor details could not be saved. Check that the vendor tables and onboarding migration are installed in Supabase.");
      } else {
        const saved = result as Vendor;
        if (isNew) {
          setVendors((current) => [...current, saved]);
          setNewVendor({ name: "", phone: "", address: "", latitude: null, longitude: null, notes: "", active: false, productIds: [], mealIds: [], mealPrices: {}, mealAddonPrices: {}, mealDays: {}, onboardingData: createEmptyVendorOnboarding() });
        } else {
          setVendors((current) => current.map((item) => item.id === saved.id ? { ...item, ...saved, productIds: saved.productIds || item.productIds, mealIds: saved.mealIds || item.mealIds, mealAddonPrices: saved.mealAddonPrices || item.mealAddonPrices, onboardingData: saved.onboardingData || item.onboardingData } : item));
        }
        const emailStatus = isNew ? (result.welcomeEmailSent ? " A vendor welcome email was sent." : " No welcome email was sent; check the vendor email and Resend configuration.") : "";
        setVendorSavedMessage(`${saved.name || vendor.name} saved with ${saved.productIds?.length ?? vendor.productIds.length} grocery/fresh food items and ${saved.mealIds?.length ?? vendor.mealIds.length} cooked meals assigned.${emailStatus}`);
      }
    } catch {
      setVendorError("ChopHub could not reach the server. Check that the local app is running, then try again.");
    } finally {
      setSavingVendorId(null);
    }
  };

  const reviewVendorApplication = async (application: VendorApplication, status: "approved" | "rejected") => {
    setReviewingVendorApplicationId(application.id);
    setVendorApplicationError("");
    try {
      const response = await fetch("/api/admin/vendor-applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: application.id, status }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string; application?: VendorApplication };
      if (!response.ok) throw new Error(result.error || "The application could not be reviewed.");
      if (result.application) setVendorApplications((current) => current.map((item) => item.id === application.id ? result.application! : item));
      if (status === "approved") {
        const vendorsResponse = await fetch("/api/admin/vendors");
        if (!vendorsResponse.ok) throw new Error("Application approved, but the vendor list could not be refreshed.");
        setVendors(await vendorsResponse.json() as Vendor[]);
        setVendorSavedMessage(`${application.business_name} approved and added as inactive. Complete setup before making it available.`);
      } else {
        setVendorSavedMessage(`${application.business_name} application rejected.`);
      }
    } catch (error) {
      setVendorApplicationError(error instanceof Error ? error.message : "The application could not be reviewed.");
    } finally {
      setReviewingVendorApplicationId(null);
    }
  };

  const saveRider = async (rider: Rider | Omit<Rider, "id" | "last_location_at">) => {
    const isNew = !("id" in rider);
    setSavingRiderId(isNew ? "new" : rider.id);
    const response = await fetch("/api/admin/riders", { method: isNew ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...rider, baseArea: rider.base_area, accountStatus: rider.account_status }) });
    if (!response.ok) {
      setRiderError("Rider details could not be saved.");
    } else {
      const saved = (await response.json()) as Rider[];
      const savedRider = saved[0];
      if (isNew) {
        setRiders((current) => [...current, savedRider]);
        setNewRider({ name: "", phone: "", base_area: "", availability: "offline", account_status: "pending" });
      } else {
        setRiders((current) => current.map((item) => item.id === savedRider.id ? savedRider : item));
      }
    }
    setSavingRiderId(null);
  };

  const updateAgentAccountStatus = async (
    agent: AgentAccount,
    accountStatus: "approved" | "suspended"
  ) => {
    setSavingAgentId(agent.id);
    setAgentAccountError("");
    try {
      const response = await fetch("/api/admin/agents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: agent.id, accountStatus }),
      });
      const result = await response.json() as { error?: string; agent?: AgentAccount };
      if (!response.ok || !result.agent) {
        throw new Error(result.error || "Agent access could not be updated.");
      }
      setAgentAccounts((current) => current.map((item) => item.id === agent.id ? result.agent! : item));
    } catch (error) {
      setAgentAccountError(error instanceof Error ? error.message : "Agent access could not be updated.");
    } finally {
      setSavingAgentId(null);
    }
  };

  const saveAgentCommission = async (agent: AgentAccount) => {
    setSavingAgentId(agent.id);
    setAgentAccountError("");
    try {
      const response = await fetch("/api/admin/agents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: agent.id, commissionPerDelivery: agent.commission_per_delivery }),
      });
      const result = await response.json() as { error?: string; agent?: AgentAccount };
      if (!response.ok || !result.agent) throw new Error(result.error || "Agent commission could not be saved.");
      setAgentAccounts((current) => current.map((item) => item.id === agent.id ? result.agent! : item));
      setLedger((current) => current ? { ...current, agents: current.agents.map((item) => item.id === agent.id ? { ...item, commission_per_delivery: result.agent!.commission_per_delivery } : item) } : current);
    } catch (error) {
      setAgentAccountError(error instanceof Error ? error.message : "Agent commission could not be saved.");
    } finally {
      setSavingAgentId(null);
    }
  };

  const loadVendorCharges = async (orderId: number) => {
    if (Object.prototype.hasOwnProperty.call(vendorChargesByOrder, orderId)) return;
    setVendorChargesLoadingOrder(orderId);
    setVendorChargeError("");
    try {
      const response = await fetch(`/api/admin/vendor-charges?orderId=${orderId}`, { cache: "no-store" });
      const result = await response.json() as {
        vendors?: Array<{ id: number; name: string }>;
        charges?: VendorCharge[];
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "Vendor charges could not be loaded.");
      const charges = result.charges ?? [];
      setVendorListsByOrder((current) => ({ ...current, [orderId]: result.vendors ?? [] }));
      setVendorChargesByOrder((current) => ({ ...current, [orderId]: charges }));
      setVendorChargeDrafts((current) => ({
        ...current,
        ...Object.fromEntries(charges.map((charge) => [`${orderId}:${charge.recipient_id}`, String(charge.amount)])),
      }));
    } catch (error) {
      setVendorChargeError(error instanceof Error ? error.message : "Vendor charges could not be loaded.");
    } finally {
      setVendorChargesLoadingOrder(null);
    }
  };

  const saveVendorCharge = async (orderId: number, vendorId: number) => {
    const key = `${orderId}:${vendorId}`;
    const amount = Number(vendorChargeDrafts[key]);
    if (!Number.isFinite(amount) || amount <= 0) {
      setVendorChargeError("Enter a positive vendor-confirmed amount.");
      return;
    }
    setSavingVendorChargeKey(key);
    setVendorChargeError("");
    try {
      const response = await fetch("/api/admin/vendor-charges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, vendorId, amount }),
      });
      const result = await response.json() as { entry?: VendorCharge; error?: string };
      if (!response.ok || !result.entry) throw new Error(result.error || "Vendor charge could not be saved.");
      setVendorChargesByOrder((current) => ({
        ...current,
        [orderId]: [
          ...(current[orderId] ?? []).filter((entry) => entry.recipient_id !== vendorId),
          result.entry!,
        ],
      }));
      setVendorChargeDrafts((current) => ({ ...current, [key]: String(result.entry!.amount) }));
      setLedgerNotice("Vendor charge saved from the confirmed vendor amount.");
      await loadAdminLedger();
    } catch (error) {
      setVendorChargeError(error instanceof Error ? error.message : "Vendor charge could not be saved.");
    } finally {
      setSavingVendorChargeKey(null);
    }
  };

  const recordLedgerPayout = async () => {
    const [recipientType, recipientIdValue] = payoutDraft.recipient.split(":");
    setSavingPayout(true);
    setLedgerError("");
    setLedgerNotice("");
    try {
      const response = await fetch("/api/admin/ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientType,
          recipientId: Number(recipientIdValue),
          amount: Number(payoutDraft.amount),
          paymentReference: payoutDraft.reference,
          note: payoutDraft.note,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Payout could not be recorded.");
      setLedgerNotice("Manual bank-transfer payout recorded.");
      setPayoutDraft((current) => ({ ...current, amount: "", reference: "", note: "" }));
      await loadAdminLedger();
    } catch (error) {
      setLedgerError(error instanceof Error ? error.message : "Payout could not be recorded.");
    } finally {
      setSavingPayout(false);
    }
  };

  const inviteVendorPortal = async (vendorId: number) => {
    setInvitingVendorId(vendorId);
    setVendorInviteError("");
    setVendorInviteNotice("");
    try {
      const response = await fetch("/api/admin/vendors/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, email: vendorPortalEmails[vendorId] }),
      });
      const result = await response.json() as { error?: string; email?: string };
      if (!response.ok) throw new Error(result.error || "Vendor portal invitation could not be sent.");
      setVendorInviteNotice(`Portal setup link sent to ${result.email}.`);
    } catch (error) {
      setVendorInviteError(error instanceof Error ? error.message : "Vendor portal invitation could not be sent.");
    } finally {
      setInvitingVendorId(null);
    }
  };

  /* =========================
     UPDATE ORDER STATUS
  ========================= */

  const updateOrderStatus = async (
    order: Order,
    status: OrderStatus,
    eventType = "status_updated",
    note = ""
  ) => {
    setSavingOrderId(order.id);
    const response = await fetch("/api/orders", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: order.id,
        status,
        eventType,
        note,
      }),
    });

    if (!response.ok) {
      setSavingOrderId(null);
      return;
    }

    const result = (await response.json()) as { event?: OrderEvent };

    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? {
              ...item,
              status,
              events: result.event ? [result.event, ...(item.events || [])] : item.events,
            }
          : item
      )
    );
    setSavingOrderId(null);
  };

const saveOrderOperation = async (
  order: Order,
  fields: Record<string, string | number | null>,
  eventType: string,
  note: string
) => {
    setSavingOrderId(order.id);
    setOrderOperationError("");
    try {
      const response = await fetch("/api/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: order.id, ...fields, eventType, note }) });
      const result = await response.json() as { error?: string; order?: Order; event?: OrderEvent };
      if (!response.ok) throw new Error(result.error || "Order update could not be saved.");
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...(result.order || fields), events: result.event ? [result.event, ...(item.events || [])] : item.events } : item));
    } catch (error) {
      setOrderOperationError(error instanceof Error ? error.message : "Order update could not be saved.");
    } finally {
      setSavingOrderId(null);
    }
  };

  const deleteReviewedOrder = async (order: Order) => {
    const confirmation = orderDeleteConfirmation?.orderId === order.id
      ? orderDeleteConfirmation.text.trim()
      : "";
    if (confirmation !== String(order.id)) return;

    setSavingOrderId(order.id);
    setOrderDeleteError("");
    try {
      const response = await fetch("/api/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, confirmation: confirmation.trim() }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Order could not be deleted.");
      }

      setOrders((current) => current.filter((item) => item.id !== order.id));
      setOrderDeleteConfirmation(null);
    } catch (error) {
      setOrderDeleteError(
        error instanceof Error ? error.message : "Order could not be deleted."
      );
    } finally {
      setSavingOrderId(null);
    }
  };

  /* =========================
     SIGN OUT
  ========================= */

  const signOut = async () => {
    await fetch("/api/admin/logout", {
      method: "POST",
    });

    router.refresh();
  };

  return (
    <main className="admin-dashboard min-h-screen bg-[#f5f8f2] text-slate-900">
      {/* HEADER */}

      <header className="border-b border-emerald-100/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-xl text-white shadow-lg shadow-emerald-900/15" aria-hidden="true">✳</div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">ChopHub</p>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 md:text-xl">Admin workspace</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-7 md:px-8 md:py-10">
        {/* ADMIN INFO */}

        <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 p-6 text-white shadow-xl shadow-emerald-950/10 md:p-8">
          <div className="pointer-events-none absolute -right-8 -top-16 h-64 w-64 rounded-full border-[28px] border-white/10" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <p className="text-sm font-medium text-emerald-100">Good to see you · {adminEmail}</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">Your ChopHub, at a glance</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50 md:text-base">
              Keep meals, fresh food, groceries, and deliveries running smoothly from one place.
            </p>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [String(meals.length), "Menu items"],
            [String(products.filter((product) => product.section === "foodstuff").length), "Grocery products"],
            [String(products.filter((product) => product.section === "fresh-food").length), "Fresh food products"],
            ["1", "Owner account"],
          ].map(([value, label]) => (
            <div
              key={label}
              className="admin-stat-card rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-3xl font-bold tracking-tight text-emerald-800">
                {value}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                {label}
              </p>
            </div>
          ))}
        </div>

        {/* DASHBOARD */}

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-emerald-100/80 bg-white p-4 shadow-sm md:p-6">
          {/* NAVIGATION */}

          <div className="flex gap-2 overflow-x-auto rounded-2xl border border-emerald-100 bg-[#f8faf6] p-2 pb-2">
            {[
              ["menu", "Meals & prices"],
              ["availability", "Availability"],
              ["products", "Product Catalog"],
              ["vendors", "Vendors"],
              ["riders", "Riders"],
              ["agents", "Agents"],
              ["ledger", "Earnings ledger"],
              ["orders", "Operations"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setActiveSection(
                    value as typeof activeSection
                  );
                  if (value === "ledger") void loadAdminLedger();
                }}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeSection === value
                    ? "bg-emerald-700 text-white shadow-md shadow-emerald-900/15"
                    : "text-slate-600 hover:bg-white hover:text-emerald-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* =========================
              MEALS
          ========================= */}

          {activeSection === "menu" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">
                Meals & prices
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Edit the customer-facing meal details here.
                Changes are saved in Supabase.
              </p>

              <div className="mt-4 rounded-xl border border-green-100 bg-green-50/50 p-4">
                <h3 className="font-semibold text-green-900">Add a meal</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input value={newMeal.name} onChange={(event) => setNewMeal((current) => ({ ...current, name: event.target.value }))} placeholder="Meal name" className="rounded-lg border border-green-200 px-3 py-2" />
                  <input value={newMeal.category} onChange={(event) => setNewMeal((current) => ({ ...current, category: event.target.value }))} placeholder="Category (e.g. rice, meat, soup-swallow)" className="rounded-lg border border-green-200 px-3 py-2" />
                  <label className="text-xs font-semibold text-gray-600 sm:col-span-2">Price (₦)<input type="number" min="0" step="0.01" value={newMeal.price} onChange={(event) => setNewMeal((current) => ({ ...current, price: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-green-200 px-3 py-2 text-sm" /></label>
                  <textarea value={newMeal.description} onChange={(event) => setNewMeal((current) => ({ ...current, description: event.target.value }))} placeholder="Description" className="rounded-lg border border-green-200 px-3 py-2 sm:col-span-2" />
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-gray-600">Meal image</label>
                    <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                      <input value={newMeal.image} onChange={(event) => setNewMeal((current) => ({ ...current, image: event.target.value }))} placeholder="Public image URL or emoji" className="flex-1 rounded-lg border border-green-200 px-3 py-2" />
                      <label className="cursor-pointer rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-200">Upload image<input type="file" accept="image/*" className="hidden" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; const url = await uploadImage(file, setMealError); if (url) setNewMeal((current) => ({ ...current, image: url })); event.target.value = ""; }} /></label>
                    </div>
                  </div>
                </div>
                <button type="button" onClick={addMeal} disabled={isCreatingMeal || !newMeal.name.trim() || !newMeal.category.trim()} className="mt-3 rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{isCreatingMeal ? "Adding meal..." : "Add meal"}</button>
              </div>

              {isLoadingMeals && (
                <p className="mt-4 text-sm text-gray-500">
                  Loading meals...
                </p>
              )}

              {mealError && (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {mealError}
                </p>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="rounded-xl border border-green-100 p-4"
                  >
                    <div className="grid gap-2">
                      <input
                        className="rounded-lg border border-green-200 px-3 py-2 font-medium"
                        value={meal.name}
                        onChange={(event) =>
                          setMeals((current) =>
                            current.map((item) =>
                              item.id === meal.id
                                ? {
                                    ...item,
                                    name: event.target.value,
                                  }
                                : item
                            )
                          )
                        }
                      />

                      <textarea
                        className="rounded-lg border border-green-200 px-3 py-2 text-sm"
                        value={meal.description}
                        onChange={(event) =>
                          setMeals((current) =>
                            current.map((item) =>
                              item.id === meal.id
                                ? {
                                    ...item,
                                    description:
                                      event.target.value,
                                  }
                                : item
                            )
                          )
                        }
                      />

                      <div>
                        <label className="text-xs font-semibold text-gray-600">Meal image</label>
                        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                          <input
                            className="flex-1 rounded-lg border border-green-200 px-3 py-2"
                            value={meal.image}
                            placeholder="Public image URL or emoji"
                            onChange={(event) => setMeals((current) => current.map((item) => item.id === meal.id ? { ...item, image: event.target.value } : item))}
                          />
                          <label className="cursor-pointer rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-200">
                            Upload Image
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                setMealError("");
                                const url = await uploadImage(file, setMealError);
                                if (url) setMeals((current) => current.map((item) => item.id === meal.id ? { ...item, image: url } : item));
                                event.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                        {meal.image && (
                          <div className="mt-2">
                            {/^(https?:\/\/|\/)/i.test(meal.image)
                              ? <img src={meal.image} alt={`${meal.name} preview`} className="h-20 w-20 rounded-lg object-cover" />
                              : <span className="text-3xl">{meal.image}</span>}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-semibold text-gray-600">
                          Price (₦)

                          <input
                            type="number"
                            min="0"
                            className="mt-1 w-full rounded-lg border border-green-200 px-3 py-2"
                            value={meal.price}
                            onChange={(event) =>
                              setMeals((current) =>
                                current.map((item) =>
                                  item.id === meal.id
                                    ? {
                                        ...item,
                                        price: Number(
                                          event.target.value
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                          />
                        </label>

                        <input
                          aria-label="Meal category"
                          placeholder="Meal category"
                          className="rounded-lg border border-green-200 px-3 py-2"
                          value={meal.category}
                          onChange={(event) =>
                            setMeals((current) =>
                              current.map((item) =>
                                item.id === meal.id
                                  ? {
                                      ...item,
                                      category:
                                        event.target.value,
                                    }
                                  : item
                              )
                            )
                          }
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => updateMeal(meal)}
                        disabled={
                          savingMealId === meal.id
                        }
                        className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {savingMealId === meal.id
                          ? "Saving..."
                          : "Save changes"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =========================
              PRODUCTS
          ========================= */}

          {activeSection === "products" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">
                Product Catalog
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Manage grocery and fresh food products separately. Changes are saved in Supabase.
              </p>

              <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Product section">
                {(["foodstuff", "fresh-food"] as const).map((section) => {
                  const label = section === "foodstuff" ? "Groceries" : "Fresh Food";
                  const count = products.filter((product) => product.section === section).length;
                  return (
                    <button
                      key={section}
                      type="button"
                      role="tab"
                      aria-selected={productSectionView === section}
                      onClick={() => {
                        setProductSectionView(section);
                        setProductCategoryFilter("All");
                        setNewProduct((current) => ({ ...current, section }));
                      }}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${productSectionView === section ? "bg-green-600 text-white" : "bg-green-50 text-green-800 hover:bg-green-100"}`}
                    >
                      {label} <span className="ml-1 opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid max-w-3xl gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
                <div>
                  <label htmlFor="admin-product-search" className="sr-only">Search products</label>
                  <input
                    id="admin-product-search"
                    type="search"
                    value={productSearchQuery}
                    onChange={(event) => setProductSearchQuery(event.target.value)}
                    placeholder="Search products by name, ID, or details"
                    className="w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="admin-product-category-filter" className="sr-only">Filter products by category</label>
                  <select
                    id="admin-product-category-filter"
                    value={productCategoryFilter}
                    onChange={(event) => setProductCategoryFilter(event.target.value)}
                    className="w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="All">All categories</option>
                    {visibleProductCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </div>
                <p aria-live="polite" className="text-xs text-gray-500 sm:col-span-2">
                  {`${filteredVisibleProducts.length} of ${visibleProducts.length} products`}
                </p>
              </div>

              <section className="mt-4 rounded-xl border border-green-100 p-4" aria-label={`Manage ${productSectionView === "foodstuff" ? "grocery" : "fresh food"} categories`}>
                <h3 className="font-semibold text-green-900">Manage categories</h3>
                <p className="mt-1 text-sm text-gray-600">Deleting a category moves its products to Uncategorized; it never deletes the products.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setProductCategoryFilter("All")}
                    aria-pressed={productCategoryFilter === "All"}
                    className={`rounded-full border px-3 py-1 text-sm font-semibold ${productCategoryFilter === "All" ? "border-green-600 bg-green-600 text-white" : "border-green-100 bg-white text-green-950 hover:bg-green-50"}`}
                  >
                    All categories
                  </button>
                  {visibleProductCategories.map((category) => (
                    <div key={category} className="flex items-center gap-2 rounded-full border border-green-100 bg-white py-1 pl-3 pr-1">
                      <button
                        type="button"
                        onClick={() => setProductCategoryFilter(category)}
                        aria-pressed={productCategoryFilter === category}
                        className={`rounded-full px-2 py-1 text-sm font-semibold ${productCategoryFilter === category ? "bg-green-600 text-white" : "text-green-950 hover:bg-green-50"}`}
                      >
                        {category}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProductCategory(category)}
                        disabled={category.toLowerCase() === "uncategorized" || deletingProductCategory !== null || savingAllProducts || savingProductId !== null}
                        aria-label={`Delete ${category} category`}
                        className="rounded-full px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingProductCategory === category ? "Moving..." : "Delete"}
                      </button>
                    </div>
                  ))}
                  {visibleProductCategories.length === 0 && <p className="text-sm text-gray-500">No categories yet.</p>}
                </div>
              </section>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={saveAllProducts}
                  disabled={savingAllProducts || deletingProductCategory !== null || savingProductId !== null || products.length === 0}
                  className="rounded-full bg-green-700 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingAllProducts ? "Saving all products..." : `Save all products (${products.length})`}
                </button>
                <span className="text-sm text-gray-600">Saves edits across Groceries and Fresh Food.</span>
              </div>

              {productError && (
                <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {productError}
                </p>
              )}
              {productSavedMessage && (
                <p role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                  {productSavedMessage}
                </p>
              )}

              {/* ADD PRODUCT */}

              <div className="mt-4 rounded-xl border border-green-100 bg-green-50/50 p-4">
                <h3 className="font-semibold text-green-900">
                  Add a product
                </h3>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(
                    ["id", "name", "category", "subcategory", "unit"] as const
                  ).map((field) => (
                    <input
                      key={field}
                      placeholder={
                        field === "id"
                          ? "Unique ID (e.g. fresh-mango)"
                          : field === "subcategory"
                            ? "Subcategory (optional)"
                          : field === "category"
                            ? "Category (choose or type new)"
                          : field[0].toUpperCase() +
                            field.slice(1)
                      }
                      list={field === "category" ? "admin-product-category-options" : undefined}
                      className="rounded-lg border border-green-200 px-3 py-2"
                      value={newProduct[field]}
                      onChange={(event) =>
                        setNewProduct({
                          ...newProduct,
                          [field]: event.target.value,
                        })
                      }
                    />
                  ))}
                  <datalist id="admin-product-category-options">
                    {visibleProductCategories.map((category) => <option key={category} value={category} />)}
                  </datalist>

                  {/* NEW PRODUCT IMAGE */}

                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-gray-600">
                      Product Image
                    </label>

                    <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                      <input
                        className="flex-1 rounded-lg border border-green-200 px-3 py-2"
                        value={newProduct.image}
                        placeholder="Public image URL or emoji"
                        onChange={(event) =>
                          setNewProduct((prev) => ({
                            ...prev,
                            image: event.target.value,
                          }))
                        }
                      />

                      <label className="cursor-pointer rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-200">
                        Upload Image

                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (event) => {
                            const file =
                              event.target.files?.[0];

                            if (!file) return;

                            const url =
                              await uploadImage(file);

                            if (url) {
                              setNewProduct((prev) => ({
                                ...prev,
                                image: url,
                              }));
                            }
                          }}
                        />
                      </label>
                    </div>

                    {newProduct.image && (
                      <div className="mt-2">
                        {newProduct.image.startsWith(
                          "http"
                        ) ? (
                          <img
                            src={newProduct.image}
                            alt="Product preview"
                            className="h-20 w-20 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="text-3xl">
                            {newProduct.image}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* PRICE */}

                  <input
                    placeholder="Price (₦)"
                    type="number"
                    min="0"
                    className="rounded-lg border border-green-200 px-3 py-2"
                    value={newProduct.price}
                    onChange={(event) =>
                      setNewProduct({
                        ...newProduct,
                        price: Number(
                          event.target.value
                        ),
                      })
                    }
                  />

                  {/* SECTION */}

                  <select
                    className="rounded-lg border border-green-200 px-3 py-2"
                    value={newProduct.section}
                    onChange={(event) => {
                      const section = event.target.value as Product["section"];
                      setNewProduct((current) => ({ ...current, section }));
                      setProductSectionView(section);
                      setProductCategoryFilter("All");
                    }}
                  >
                    <option value="foodstuff">Groceries</option>

                    <option value="fresh-food">
                      Fresh Food
                    </option>
                  </select>

                  {/* STOCK */}

                  <select
                    className="rounded-lg border border-green-200 px-3 py-2"
                    value={newProduct.stock_status}
                    onChange={(event) =>
                      setNewProduct({
                        ...newProduct,
                        stock_status:
                          event.target.value as Product["stock_status"],
                      })
                    }
                  >
                    <option value="in_stock">
                      In stock
                    </option>

                    <option value="limited">
                      Limited
                    </option>

                    <option value="unavailable">
                      Unavailable
                    </option>
                  </select>

                  {/* DESCRIPTION */}

                  <textarea
                    placeholder="Description"
                    className="rounded-lg border border-green-200 px-3 py-2 sm:col-span-2"
                    value={newProduct.description}
                    onChange={(event) =>
                      setNewProduct({
                        ...newProduct,
                        description:
                          event.target.value,
                      })
                    }
                  />

                </div>
                <ProductVariantEditor
                  variants={newProduct.variant_options}
                  onChange={(variant_options) => setNewProduct((current) => ({ ...current, variant_options }))}
                />

                <button
                  type="button"
                  onClick={addProduct}
                  disabled={
                    savingProductId === "new"
                  }
                  className="mt-3 rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {savingProductId === "new"
                    ? "Adding..."
                    : "Add product"}
                </button>
              </div>

              {/* EXISTING PRODUCTS */}

              {isLoadingProducts ? (
                <p className="mt-4 text-sm text-gray-500">
                  Loading products...
                </p>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {filteredVisibleProducts.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-xl border border-green-100 p-4"
                    >
                      <div className="grid gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {product.id}
                        </p>

                        {/* NAME */}

                        <input
                          className="rounded-lg border border-green-200 px-3 py-2 font-medium"
                          value={product.name}
                          onChange={(event) =>
                            setProducts((current) =>
                              current.map((item) =>
                                item.id === product.id
                                  ? {
                                      ...item,
                                      name: event.target.value,
                                    }
                                  : item
                              )
                            )
                          }
                        />

                        {/* DESCRIPTION */}

                        <textarea
                          className="rounded-lg border border-green-200 px-3 py-2 text-sm"
                          value={product.description}
                          onChange={(event) =>
                            setProducts((current) =>
                              current.map((item) =>
                                item.id === product.id
                                  ? {
                                      ...item,
                                      description:
                                        event.target.value,
                                    }
                                  : item
                              )
                            )
                          }
                        />

                        <div className="grid grid-cols-2 gap-2">
                          {/* CATEGORY */}

                          <input
                            className="rounded-lg border border-green-200 px-3 py-2"
                            value={product.category}
                            placeholder="Category"
                            onChange={(event) =>
                              setProducts((current) =>
                                current.map((item) =>
                                  item.id === product.id
                                    ? {
                                        ...item,
                                        category:
                                          event.target.value,
                                      }
                                    : item
                                )
                              )
                            }
                          />

                          <input
                            className="rounded-lg border border-green-200 px-3 py-2"
                            value={product.subcategory}
                            placeholder="Subcategory (optional)"
                            onChange={(event) =>
                              setProducts((current) =>
                                current.map((item) => item.id === product.id
                                  ? { ...item, subcategory: event.target.value }
                                  : item)
                              )
                            }
                          />

                          {/* UNIT */}

                          <input
                            className="rounded-lg border border-green-200 px-3 py-2"
                            value={product.unit}
                            placeholder="Unit / pack size"
                            onChange={(event) =>
                              setProducts((current) =>
                                current.map((item) =>
                                  item.id === product.id
                                    ? {
                                        ...item,
                                        unit:
                                          event.target.value,
                                      }
                                    : item
                                )
                              )
                            }
                          />

                          {/* PRICE */}

                          <input
                            type="number"
                            min="0"
                            className="rounded-lg border border-green-200 px-3 py-2"
                            value={product.price}
                            onChange={(event) =>
                              setProducts((current) =>
                                current.map((item) =>
                                  item.id === product.id
                                    ? {
                                        ...item,
                                        price: Number(
                                          event.target.value
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                          />

                          {/* STOCK STATUS */}

                          <select
                            className="rounded-lg border border-green-200 px-3 py-2"
                            value={
                              product.stock_status
                            }
                            onChange={(event) =>
                              setProducts((current) =>
                                current.map((item) =>
                                  item.id === product.id
                                    ? {
                                        ...item,
                                        stock_status:
                                          event.target
                                            .value as Product["stock_status"],
                                      }
                                    : item
                                )
                              )
                            }
                          >
                            <option value="in_stock">
                              In stock
                            </option>

                            <option value="limited">
                              Limited
                            </option>

                            <option value="unavailable">
                              Unavailable
                            </option>
                          </select>
                        </div>

                        <ProductVariantEditor
                          variants={product.variant_options}
                          onChange={(variant_options) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, variant_options } : item))}
                        />

                        {/* EXISTING PRODUCT IMAGE */}

                        <div>
                          <label className="text-xs font-semibold text-gray-600">
                            Product Image
                          </label>

                          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                            <input
                              className="flex-1 rounded-lg border border-green-200 px-3 py-2"
                              value={product.image}
                              placeholder="Public image URL or emoji"
                              onChange={(event) =>
                                setProducts((current) =>
                                  current.map((item) =>
                                    item.id ===
                                    product.id
                                      ? {
                                          ...item,
                                          image:
                                            event.target
                                              .value,
                                        }
                                      : item
                                  )
                                )
                              }
                            />

                            <label className="cursor-pointer rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-200">
                              Upload Image

                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (
                                  event
                                ) => {
                                  const file =
                                    event.target.files?.[0];

                                  if (!file) return;

                                  await uploadProductImage(product, file);
                                }}
                              />
                            </label>
                          </div>

                          {product.image && (
                            <div className="mt-2">
                              {product.image.startsWith(
                                "http"
                              ) ? (
                                <img
                                  src={product.image}
                                  alt={`${product.name} preview`}
                                  className="h-20 w-20 rounded-lg object-cover"
                                />
                              ) : (
                                <span className="text-3xl">
                                  {product.image}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* SAVE / REMOVE */}

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              saveProduct(product)
                            }
                            disabled={savingAllProducts || deletingProductCategory !== null || savingProductId === product.id}
                            className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            {savingProductId ===
                            product.id
                              ? "Saving..."
                              : "Save changes"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              deleteProduct(
                                product
                              )
                            }
                            disabled={deletingProductCategory !== null || savingAllProducts}
                            className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredVisibleProducts.length === 0 && (
                    <p className="rounded-xl border border-dashed border-green-200 p-6 text-sm text-gray-600 sm:col-span-2">
                      {visibleProducts.length === 0
                        ? `No ${productSectionView === "foodstuff" ? "grocery" : "fresh food"} products yet. Add the first one above.`
                        : `No products match "${productSearchQuery.trim()}".`}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeSection === "vendors" && (
            <div className="pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-green-900">Vendor Onboarding &amp; Directory</h2>
                  <p className="mt-1 max-w-3xl text-sm text-gray-600">Capture the vendor&apos;s business, contacts, operating hours, supply list, payment details, and verification status using the ChopHub onboarding form.</p>
                </div>
                <a href="/api/admin/vendor-onboarding-form" className="inline-flex w-fit items-center gap-2 rounded-full border border-green-200 bg-white px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50">↓ Download paper form</a>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  [String(vendors.filter((vendor) => (vendor.onboardingData?.verificationStatus ?? "pending") === "pending").length), "Pending review", "border-amber-200 bg-amber-50 text-amber-900"],
                  [String(vendors.filter((vendor) => vendor.onboardingData?.verificationStatus === "verified").length), "Verified vendors", "border-green-200 bg-green-50 text-green-900"],
                  [String(vendors.filter((vendor) => vendor.onboardingData?.verificationStatus === "rejected").length), "Needs follow-up", "border-rose-200 bg-rose-50 text-rose-900"],
                ].map(([value, label, tone]) => <div key={label} className={`rounded-xl border p-3 ${tone}`}><p className="text-2xl font-bold">{value}</p><p className="text-xs font-medium">{label}</p></div>)}
              </div>
              {vendorError && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{vendorError}</p>}
              {vendorSavedMessage && <p role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{vendorSavedMessage}</p>}
              {vendorApplicationError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{vendorApplicationError}</p>}
              <section className="mt-5 border-y border-green-100 py-5" aria-label="Vendor applications awaiting review">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-green-900">Applications awaiting review</h3>
                  <span className="text-xs text-gray-500">{vendorApplications.filter((application) => application.status === "pending").length} pending</span>
                </div>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  {vendorApplications.filter((application) => application.status === "pending").map((application) => (
                    <article key={application.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-green-950">{application.business_name}</h4>
                          <p className="mt-0.5 text-xs text-gray-600">{application.business_type} · {application.area}</p>
                        </div>
                        <time className="text-xs text-gray-500" dateTime={application.submitted_at}>{new Date(application.submitted_at).toLocaleDateString()}</time>
                      </div>
                      <p className="mt-3 text-sm text-gray-700">{application.owner_name} · {application.phone} · {application.email}</p>
                      <p className="mt-1 text-sm text-gray-600">{application.address}{application.landmark ? ` · ${application.landmark}` : ""}</p>
                      {application.description && <p className="mt-2 text-sm text-gray-700">{application.description}</p>}
                      {application.supply_items?.length > 0 && <p className="mt-2 text-xs text-gray-600">Supplies: {application.supply_items.map((item) => item.name).filter(Boolean).join(", ")}</p>}
                      <p className="mt-2 text-xs text-gray-600"><span className="font-semibold">Hours:</span> {vendorApplicationOpeningHours(application)}</p>
                      <p className="mt-1 text-xs text-gray-600"><span className="font-semibold">Payout:</span> {vendorApplicationPayoutDetails(application)}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" onClick={() => reviewVendorApplication(application, "approved")} disabled={reviewingVendorApplicationId !== null} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60">
                          {reviewingVendorApplicationId === application.id ? "Approving..." : "Approve for setup"}
                        </button>
                        <button type="button" onClick={() => reviewVendorApplication(application, "rejected")} disabled={reviewingVendorApplicationId !== null} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60">
                          Reject
                        </button>
                      </div>
                    </article>
                  ))}
                  {vendorApplications.filter((application) => application.status === "pending").length === 0 && <p className="text-sm text-gray-500">No applications are waiting for review.</p>}
                </div>
              </section>
              <div className="mt-4 rounded-xl border border-green-100 bg-green-50/50 p-4">
                <h3 className="font-semibold text-green-900">Start a vendor application</h3>
                <VendorFields vendor={newVendor} products={products} meals={meals} onChange={setNewVendor} />
                <button type="button" onClick={() => saveVendor(newVendor)} disabled={savingVendorId === "new"} className="mt-3 rounded-full bg-green-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{savingVendorId === "new" ? "Saving application..." : "Save vendor application"}</button>
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {vendors.map((vendor) => <details key={vendor.id} className="group rounded-xl border border-green-100 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 marker:content-none">
                    <div><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Vendor #{vendor.id}</p><p className="font-semibold text-green-900">{vendor.name || "New vendor"}</p></div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${(vendor.onboardingData?.verificationStatus ?? "pending") === "verified" ? "bg-green-100 text-green-800" : vendor.onboardingData?.verificationStatus === "rejected" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900"}`}>{vendor.onboardingData?.verificationStatus ?? "pending"}</span>
                  </summary>
                  <div className="border-t border-green-100 p-4">
                    <VendorFields vendor={vendor} products={products} meals={meals} onChange={(next) => setVendors((current) => current.map((item) => item.id === vendor.id ? { ...next, id: vendor.id } : item))} />
                    <button type="button" onClick={() => saveVendor(vendor)} disabled={savingVendorId === vendor.id} className="mt-3 rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingVendorId === vendor.id ? "Saving..." : "Save vendor record"}</button>
                  </div>
                </details>)}
              </div>
            </div>
          )}

          {activeSection === "riders" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">Rider Directory</h2>
              <p className="mt-1 text-sm text-gray-600">Manage delivery riders, their base area, and whether they are ready for a new delivery.</p>
              {riders.some((rider) => rider.account_status === "pending") && <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">{riders.filter((rider) => rider.account_status === "pending").length} rider account(s) are waiting for approval. Review the account access setting below each rider before approving.</p>}
              {riderError && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{riderError}</p>}
              <div className="mt-4 rounded-xl border border-green-100 bg-green-50/50 p-4"><h3 className="font-semibold text-green-900">Add rider</h3><RiderFields rider={newRider} onChange={setNewRider} /><button type="button" onClick={() => saveRider(newRider)} disabled={savingRiderId === "new"} className="mt-3 rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingRiderId === "new" ? "Adding..." : "Add rider"}</button></div>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">{riders.map((rider) => <div key={rider.id} className="rounded-xl border border-green-100 p-4"><RiderFields rider={rider} onChange={(next) => setRiders((current) => current.map((item) => item.id === rider.id ? { ...next, id: rider.id } : item))} /><p className="mt-2 text-xs text-gray-500">{rider.last_location_at ? `Last location: ${new Date(rider.last_location_at).toLocaleString()}` : "No live location reported yet"}</p><button type="button" onClick={() => saveRider(rider)} disabled={savingRiderId === rider.id} className="mt-3 rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingRiderId === rider.id ? "Saving..." : "Save rider"}</button></div>)}</div>
            </div>
          )}

          {activeSection === "agents" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">Operations agent access</h2>
              <p className="mt-1 text-sm text-gray-600">Agents sign up with their own email and password. Verify the email and approve access before they can use the citywide dispatch dashboard.</p>
              {agentAccountError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{agentAccountError} If this is a database setup issue, apply supabase/agent-profile-kyc.sql after supabase/agent-accounts-order-audit.sql.</p>}
              <div className="mt-4 space-y-3">
                {agentAccounts.length === 0 && !agentAccountError && <p className="text-sm text-gray-500">No agent applications yet.</p>}
                {agentAccounts.map((agent) => (
                  <article key={agent.id} className="rounded-xl border border-green-100 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-green-900">{agent.name}</h3>
                        <p className="mt-1 text-sm text-gray-600">{agent.email}</p>
                        <p className="mt-1 text-sm text-gray-600">{agent.phone || "Phone not provided"}{agent.whatsapp ? ` · WhatsApp ${agent.whatsapp}` : ""}</p>
                        <p className="mt-1 text-sm text-gray-600">Service area: {agent.service_area || "Not provided"}</p>
                        <p className="mt-1 text-xs text-gray-500">Applied {new Date(agent.created_at).toLocaleString()}</p>
                        {agent.email_verified_at
                          ? <p className="mt-1 text-xs font-semibold text-emerald-700">Email verified {new Date(agent.email_verified_at).toLocaleString()}</p>
                          : <p className="mt-1 text-xs font-semibold text-amber-800">Email not verified</p>}
                        {agent.approved_by && <p className="mt-1 text-xs text-gray-500">Last approved by {agent.approved_by}</p>}
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${agent.account_status === "approved" ? "bg-green-100 text-green-800" : agent.account_status === "suspended" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>
                        {agent.account_status === "approved" ? "Approved" : agent.account_status === "suspended" ? "Suspended" : "Pending approval"}
                      </span>
                    </div>
                    <details className="mt-3 border border-green-100 bg-green-50/40 p-3">
                      <summary className="cursor-pointer text-sm font-semibold text-green-900">Private agent KYC details (admin only)</summary>
                      <div className="mt-3 flex flex-wrap items-start gap-4">
                        {agent.profile_photo_url
                          ? <img src={agent.profile_photo_url} alt={`${agent.name} private profile`} className="h-20 w-20 rounded-full border border-green-100 object-cover" />
                          : <p className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-xs text-gray-500">No photo</p>}
                        <dl className="grid min-w-0 flex-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                          <div><dt className="text-xs text-gray-500">Date of birth</dt><dd className="font-medium">{agent.date_of_birth || "Not provided"}</dd></div>
                          <div><dt className="text-xs text-gray-500">Emergency contact</dt><dd className="font-medium">{agent.emergency_contact_name || "Not provided"}{agent.emergency_contact_phone ? ` · ${agent.emergency_contact_phone}` : ""}</dd></div>
                          <div><dt className="text-xs text-gray-500">Bank</dt><dd className="font-medium">{agent.bank_name || "Not provided"}</dd></div>
                          <div><dt className="text-xs text-gray-500">Account name</dt><dd className="font-medium">{agent.bank_account_name || "Not provided"}</dd></div>
                          <div><dt className="text-xs text-gray-500">Account number</dt><dd className="font-medium">{agent.bank_account_number || "Not provided"}</dd></div>
                        </dl>
                      </div>
                    </details>
                    <label className="mt-3 block max-w-xs text-sm font-semibold text-green-900">Commission per completed delivery (₦)
                      <input type="number" min="0" step="0.01" value={agent.commission_per_delivery} onChange={(event) => setAgentAccounts((current) => current.map((item) => item.id === agent.id ? { ...item, commission_per_delivery: Number(event.target.value) } : item))} className="mt-1 block min-h-10 w-full rounded-lg border border-green-200 px-3 py-2 font-normal" />
                    </label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={savingAgentId === agent.id} onClick={() => saveAgentCommission(agent)} className="rounded-full border border-green-200 px-4 py-2 text-sm font-semibold text-green-800 disabled:opacity-50">
                        {savingAgentId === agent.id ? "Saving..." : "Save commission"}
                      </button>
                      {agent.account_status !== "approved" && (
                        <button type="button" disabled={savingAgentId === agent.id || !agent.email_verified_at} onClick={() => updateAgentAccountStatus(agent, "approved")} className="rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                          {savingAgentId === agent.id ? "Saving..." : "Approve access"}
                        </button>
                      )}
                      {agent.account_status !== "suspended" && (
                        <button type="button" disabled={savingAgentId === agent.id} onClick={() => updateAgentAccountStatus(agent, "suspended")} className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">
                          Suspend access
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeSection === "ledger" && (
            <section className="pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-green-900">Earnings ledger</h2>
                  <p className="mt-1 text-sm text-gray-600">Vendor balances use confirmed vendor charges, not customer item prices. Record a payout only after the bank transfer has actually been sent.</p>
                </div>
                <button type="button" onClick={() => void loadAdminLedger()} disabled={ledgerLoading} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 disabled:opacity-50">{ledgerLoading ? "Refreshing..." : "Refresh ledger"}</button>
              </div>
              {ledgerError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{ledgerError}</p>}
              {ledgerNotice && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{ledgerNotice}</p>}
              {ledgerLoading && !ledger ? <p className="py-8 text-sm text-gray-500">Loading earnings ledger...</p> : ledger && (
                <>
                  <div className="mt-5 grid gap-4">
                    <section className="rounded-xl border border-green-100 p-4">
                      <h3 className="font-semibold text-green-900">Record an actual payout</h3>
                      <p className="mt-1 text-sm text-gray-600">For vendors, enter the end-of-day amount actually transferred and its bank reference. This records the transfer; it does not send money.</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <select aria-label="Payout recipient" value={payoutDraft.recipient} onChange={(event) => setPayoutDraft((current) => ({ ...current, recipient: event.target.value }))} className="min-h-10 rounded-lg border border-green-200 bg-white px-3 text-sm">
                          <option value="">Select recipient with a balance</option>
                          {ledger.balances.filter((balance) => balance.available > 0).map((balance) => {
                            const source = balance.recipientType === "vendor" ? ledger.vendors : balance.recipientType === "rider" ? ledger.riders : ledger.agents;
                            const recipient = source.find((item) => item.id === balance.recipientId);
                            return <option key={`${balance.recipientType}:${balance.recipientId}`} value={`${balance.recipientType}:${balance.recipientId}`}>{balance.recipientType} · {recipient?.name || `#${balance.recipientId}`} · ₦{balance.available.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</option>;
                          })}
                        </select>
                        <input aria-label="Payout amount" type="number" min="0.01" step="0.01" placeholder="Amount (₦)" value={payoutDraft.amount} onChange={(event) => setPayoutDraft((current) => ({ ...current, amount: event.target.value }))} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm" />
                        <input aria-label="Bank transfer reference" maxLength={120} placeholder="Bank transfer reference" value={payoutDraft.reference} onChange={(event) => setPayoutDraft((current) => ({ ...current, reference: event.target.value }))} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm" />
                        <input aria-label="Payout note" maxLength={500} placeholder="Note (optional)" value={payoutDraft.note} onChange={(event) => setPayoutDraft((current) => ({ ...current, note: event.target.value }))} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm" />
                      </div>
                      <button type="button" onClick={() => void recordLedgerPayout()} disabled={savingPayout || !payoutDraft.recipient || !payoutDraft.amount || !payoutDraft.reference.trim()} className="mt-3 min-h-10 rounded-lg bg-green-700 px-4 text-sm font-semibold text-white disabled:opacity-50">{savingPayout ? "Recording..." : "Record actual transfer"}</button>
                    </section>
                  </div>

                  <section className="mt-5">
                    <h3 className="font-semibold text-green-900">Current balances</h3>
                    <div className="mt-2 overflow-x-auto rounded-xl border border-green-100">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-green-50 text-xs uppercase text-green-900"><tr><th className="px-3 py-2">Recipient</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Earned / charged</th><th className="px-3 py-2">Paid</th><th className="px-3 py-2">Still owed</th></tr></thead>
                        <tbody className="divide-y divide-green-100">
                          {ledger.balances.map((balance) => {
                            const source = balance.recipientType === "vendor" ? ledger.vendors : balance.recipientType === "rider" ? ledger.riders : ledger.agents;
                            const recipient = source.find((item) => item.id === balance.recipientId);
                            return <tr key={`${balance.recipientType}:${balance.recipientId}`}><td className="px-3 py-2 font-medium">{recipient?.name || `#${balance.recipientId}`}</td><td className="px-3 py-2 capitalize">{balance.recipientType}</td><td className="px-3 py-2">₦{balance.totalEarned.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td><td className="px-3 py-2">₦{balance.totalPaid.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td><td className="px-3 py-2 font-semibold">₦{balance.available.toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td></tr>;
                          })}
                          {ledger.balances.length === 0 && <tr><td colSpan={5} className="px-3 py-5 text-center text-gray-500">No earnings have been recorded yet.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="mt-6">
                    <h3 className="font-semibold text-green-900">Vendor portal access</h3>
                    <p className="mt-1 text-sm text-gray-600">Send a one-time setup link to let a vendor create their own password.</p>
                    {vendorInviteError && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">{vendorInviteError}</p>}
                    {vendorInviteNotice && <p role="status" className="mt-2 rounded-lg bg-green-50 p-3 text-sm text-green-800">{vendorInviteNotice}</p>}
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {ledger.vendors.map((vendor) => (
                        <article key={vendor.id} className="rounded-xl border border-green-100 p-4">
                          <h4 className="font-semibold text-green-900">{vendor.name} {vendor.active ? "" : "(inactive)"}</h4>
                          <p className="mt-1 text-xs text-gray-500">{vendor.portalSetupComplete ? "Portal password set" : vendor.portalAccountStatus ? "Setup link issued; password not set" : "No portal account yet"}</p>
                          <p className="mt-1 text-xs text-gray-600">{[vendor.bankName, vendor.accountName, vendor.accountNumber ? `Account ${vendor.accountNumber}` : ""].filter(Boolean).join(" · ") || "No payout bank details on file"}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <input type="email" aria-label={`Portal email for ${vendor.name}`} value={vendorPortalEmails[vendor.id] ?? vendor.email} onChange={(event) => setVendorPortalEmails((current) => ({ ...current, [vendor.id]: event.target.value }))} placeholder="Vendor portal email" className="min-h-10 min-w-0 flex-1 rounded-lg border border-green-200 px-3 text-sm" />
                            <button type="button" onClick={() => void inviteVendorPortal(vendor.id)} disabled={invitingVendorId === vendor.id} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm font-semibold text-green-800 disabled:opacity-50">{invitingVendorId === vendor.id ? "Sending..." : "Send setup link"}</button>
                          </div>
                        </article>
                      ))}
                      {ledger.vendors.length === 0 && <p className="text-sm text-gray-500">No vendors are available yet.</p>}
                    </div>
                  </section>

                  <section className="mt-6 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-green-100 p-4">
                      <h3 className="font-semibold text-green-900">Recent ledger activity</h3>
                      <ul className="mt-2 divide-y divide-green-50">
                        {ledger.entries.slice(0, 20).map((entry) => <li key={entry.id} className="flex justify-between gap-3 py-2 text-sm"><div><p className="font-medium">{entry.recipient_name} · {entry.metadata?.legacy_customer_price_model ? "Legacy estimate (excluded)" : entry.entry_type === "vendor_charge" ? "Vendor charge" : entry.entry_type.replaceAll("_", " ")}</p><p className="text-xs text-gray-500">{entry.description}</p></div><span className="shrink-0">₦{Number(entry.amount).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span></li>)}
                        {ledger.entries.length === 0 && <li className="py-3 text-sm text-gray-500">No ledger entries yet.</li>}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-green-100 p-4">
                      <h3 className="font-semibold text-green-900">Recent payouts</h3>
                      <ul className="mt-2 divide-y divide-green-50">
                        {ledger.payouts.slice(0, 20).map((payout) => <li key={payout.id} className="flex justify-between gap-3 py-2 text-sm"><div><p className="font-medium">{payout.recipient_name} · {payout.recipient_type}</p><p className="text-xs text-gray-500">Ref {payout.payment_reference} · {new Date(payout.paid_at).toLocaleString()}</p></div><span className="shrink-0">₦{Number(payout.amount).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span></li>)}
                        {ledger.payouts.length === 0 && <li className="py-3 text-sm text-gray-500">No manual payouts have been recorded.</li>}
                      </ul>
                    </div>
                  </section>
                </>
              )}
            </section>
          )}

          {/* =========================
              AVAILABILITY
          ========================= */}

          {activeSection === "availability" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">
                Availability
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Toggle an item off when it is temporarily
                unavailable. This setting is saved in
                Supabase and applies across devices.
              </p>

              {isLoadingMeals && (
                <p className="mt-4 text-sm text-gray-600">
                  Loading meals...
                </p>
              )}

              {mealError && (
                <p className="mt-4 text-sm text-red-600">
                  {mealError}
                </p>
              )}

              <div className="mt-4 space-y-2">
                {meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="flex items-center justify-between rounded-xl border border-green-100 p-3"
                  >
                    <span className="font-medium text-green-900">
                      {meal.name}
                    </span>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Availability for ${meal.name}`}
                        value={String(
                          pendingAvailability[
                            meal.id
                          ] ?? meal.available
                        )}
                        onChange={(event) =>
                          setPendingAvailability(
                            (current) => ({
                              ...current,
                              [meal.id]:
                                event.target.value ===
                                "true",
                            })
                          )
                        }
                        className="rounded-lg border border-green-200 px-2 py-1.5 text-xs font-semibold"
                      >
                        <option value="true">
                          Available
                        </option>

                        <option value="false">
                          Unavailable
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          saveAvailability(meal)
                        }
                        disabled={
                          savingMealId === meal.id ||
                          pendingAvailability[
                            meal.id
                          ] === undefined
                        }
                        className="rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {savingMealId === meal.id
                          ? "Saving..."
                          : "Save"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =========================
              ORDERS
          ========================= */}

          {activeSection === "orders" && (
            <div className="pt-5">
              <h2 className="text-xl font-bold text-green-900">ChopHub Operations</h2>
              <p className="mt-1 text-gray-600">Track what must happen next for every customer order. Vendor and rider coordination stays with the ChopHub team by phone.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{[["new", "New orders"], ["vendor_confirmation", "Awaiting vendor calls"], ["pickup_in_progress", "Preparing pickup"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"]].map(([status, label]) => <div key={status} className="rounded-xl border border-green-100 bg-green-50/50 p-4"><p className="text-2xl font-bold text-green-800">{orders.filter((order) => order.status === status).length}</p><p className="mt-1 text-sm text-gray-600">{label}</p></div>)}</div>
              {orderOperationError && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{orderOperationError}</p>}

              <div className="mt-5 flex flex-wrap gap-2 border-b border-green-100">
                <button type="button" onClick={() => { setOrderView("active"); setExpandedOrderId(null); }} aria-pressed={orderView === "active"} className={`border-b-2 px-3 py-2 text-sm font-semibold ${orderView === "active" ? "border-green-600 text-green-800" : "border-transparent text-gray-500 hover:text-green-700"}`}>Active Orders</button>
                <button type="button" onClick={() => { setOrderView("history"); setExpandedOrderId(null); }} aria-pressed={orderView === "history"} className={`border-b-2 px-3 py-2 text-sm font-semibold ${orderView === "history" ? "border-green-600 text-green-800" : "border-transparent text-gray-500 hover:text-green-700"}`}>History / cancelled ({orders.filter((order) => order.status === "delivered" || order.status === "cancelled").length})</button>
                <button type="button" onClick={() => { setOrderView("review"); setExpandedOrderId(null); }} aria-pressed={orderView === "review"} className={`border-b-2 px-3 py-2 text-sm font-semibold ${orderView === "review" ? "border-amber-600 text-amber-800" : "border-transparent text-gray-500 hover:text-amber-700"}`}>Needs review ({flaggedOrders.length})</button>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(12rem,1fr)_auto_auto_auto]">
                <input type="search" aria-label="Search orders" placeholder="Search order, customer, area, rider..." value={orderSearchQuery} onChange={(event) => setOrderSearchQuery(event.target.value)} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm" />
                <select aria-label="Filter by order status" value={orderStatusFilter} onChange={(event) => setOrderStatusFilter(event.target.value)} className="min-h-10 rounded-lg border border-green-200 bg-white px-3 text-sm">
                  <option value="all">All statuses</option>
                  {orderStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <select aria-label="Filter by payment status" value={orderPaymentFilter} onChange={(event) => setOrderPaymentFilter(event.target.value)} className="min-h-10 rounded-lg border border-green-200 bg-white px-3 text-sm">
                  <option value="all">All payments</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="unpaid">Unpaid / legacy</option>
                </select>
                <button type="button" onClick={() => { setOrderSearchQuery(""); setOrderStatusFilter("all"); setOrderPaymentFilter("all"); }} disabled={!orderSearchQuery && orderStatusFilter === "all" && orderPaymentFilter === "all"} className="min-h-10 rounded-lg border border-green-200 px-3 text-sm font-semibold text-green-800 disabled:opacity-45">Clear filters</button>
              </div>
              <p className="mt-2 text-xs text-gray-500">Showing {filteredVisibleOrders.length} of {visibleOrders.length} orders. Expand an order to view details and actions; only one order opens at a time.</p>

              {orderDeleteError && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{orderDeleteError}</p>}

              {filteredVisibleOrders.some((order) => order.status === "exception" || order.attention_reason) && <details className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4"><summary className="cursor-pointer font-bold text-red-800">Needs attention ({filteredVisibleOrders.filter((order) => order.status === "exception" || order.attention_reason).length})</summary><div className="mt-3 space-y-2">{filteredVisibleOrders.filter((order) => order.status === "exception" || order.attention_reason).map((order) => <p key={order.id} className="text-sm text-red-800">Order #{order.id}: {order.attention_reason || "Operations issue needs follow-up"}</p>)}</div></details>}

              <div className="mt-4 space-y-2">
                {filteredVisibleOrders.length === 0 && (
                  <p className="text-sm text-gray-500">
                    {normalizedOrderSearch || orderStatusFilter !== "all" || orderPaymentFilter !== "all"
                      ? "No orders match the current search and filters."
                      : orderView === "history"
                      ? "No delivered or cancelled orders yet."
                      : orderView === "review"
                        ? "No orders need review."
                        : orders.length === 0
                        ? "No stored orders yet."
                        : "No active orders."}
                  </p>
                )}

                {filteredVisibleOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const paymentStatus = order.payment_status?.trim().toLowerCase();
                  const paymentLabel = paymentStatus === "paid"
                    ? "Paid"
                    : paymentStatus === "pending"
                      ? "Pending payment"
                      : paymentStatus === "failed"
                        ? "Payment failed"
                        : "Unpaid / legacy";
                  return (
                  <article key={order.id} className="overflow-hidden rounded-xl border border-green-100 bg-white">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`order-details-${order.id}`}
                      onClick={() => {
                        if (isExpanded) {
                          setExpandedOrderId(null);
                        } else {
                          setExpandedOrderId(order.id);
                          void loadVendorCharges(order.id);
                        }
                      }}
                      className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-green-50/50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-green-900">Order #{order.id}</span>
                          <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-800">{getOrderStatusLabel(order.status)}</span>
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${paymentStatus === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{paymentLabel}</span>
                        </span>
                        <span className="mt-1 block truncate text-sm font-medium text-slate-800">{order.customer_name || "Customer"} · {order.delivery_area || "Area not set"}</span>
                        <span className="mt-1 block text-xs text-slate-500">{new Date(order.created_at).toLocaleString()} · Rider: {order.rider_name || "Not assigned"} · Agent: {order.assigned_agent_name || "Unassigned"}</span>
                      </span>
                      <span className="shrink-0 rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800">{isExpanded ? "Hide details" : "Manage order"}</span>
                    </button>
                    {isExpanded && <div id={`order-details-${order.id}`} className="border-t border-green-100 p-4">
                  {orderView === "review" && (
                    <section className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <h3 className="font-semibold text-amber-900">Flagged for manual review</h3>
                      <ul className="mt-1 list-inside list-disc text-sm text-amber-900">
                        {getOrderReviewReasons(order).map((reason) => <li key={reason}>{reason}</li>)}
                      </ul>
                      {order.payment_status?.trim().toLowerCase() === "paid" ? (
                        <p className="mt-2 text-sm font-semibold text-red-800">Paid orders are protected and cannot be deleted.</p>
                      ) : canDeleteReviewedOrder(order) ? (
                        orderDeleteConfirmation?.orderId === order.id ? (
                          <div className="mt-3 rounded-lg border border-red-200 bg-white p-3">
                            <label htmlFor={`delete-order-confirmation-${order.id}`} className="block text-sm font-semibold text-red-900">
                              This permanently deletes the order and linked items/activity. Type {order.id} to confirm.
                            </label>
                            <input
                              id={`delete-order-confirmation-${order.id}`}
                              type="text"
                              inputMode="numeric"
                              value={orderDeleteConfirmation.text}
                              onChange={(event) => setOrderDeleteConfirmation({ orderId: order.id, text: event.target.value })}
                              className="mt-2 w-full rounded-lg border border-red-200 px-3 py-2 text-sm"
                            />
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={savingOrderId === order.id || orderDeleteConfirmation.text.trim() !== String(order.id)}
                                onClick={() => deleteReviewedOrder(order)}
                                className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                              >
                                {savingOrderId === order.id ? "Deleting..." : "Confirm permanent deletion"}
                              </button>
                              <button
                                type="button"
                                disabled={savingOrderId === order.id}
                                onClick={() => setOrderDeleteConfirmation(null)}
                                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-60"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={savingOrderId === order.id}
                            onClick={() => {
                              setOrderDeleteError("");
                              setOrderDeleteConfirmation({ orderId: order.id, text: "" });
                            }}
                            className="mt-3 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            Permanently delete after review
                          </button>
                        )
                      ) : (
                        <p className="mt-2 text-sm text-gray-700">This order no longer meets the deletion review rules. Refresh the page before taking action.</p>
                      )}
                    </section>
                  )}
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="font-semibold text-green-900">
                        Order #{order.id}
                      </p>

                      <select
                        value={order.status}
                        disabled={Boolean(order.payment_status && order.payment_status !== "paid")}
                        onChange={(event) =>
                          updateOrderStatus(
                            order,
                            event.target
                              .value as OrderStatus
                          )
                        }
                        className="rounded-lg border border-green-200 px-2 py-1 text-sm font-semibold text-green-800 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        {orderStatuses.map(
                          ([value, label]) => (
                            <option
                              key={value}
                              value={value}
                            >
                              {label}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div className="mt-3 rounded-lg border border-green-100 bg-green-50/60 p-3 text-sm">
                      <p className="font-semibold text-green-900">
                        Payment: {order.payment_status === "paid" ? "Paid" : order.payment_status === "pending" ? "Awaiting confirmation" : order.payment_status === "failed" ? "Failed" : "Legacy order"}
                        {order.payment_method ? ` · ${order.payment_method === "paystack" ? "Paystack" : "Bank transfer"}` : ""}
                      </p>
                      {order.payment_status === "paid" && <p className="mt-1 text-xs text-green-900">Customer received: {order.amount_received != null ? `₦${Number(order.amount_received).toLocaleString("en-NG", { minimumFractionDigits: 2 })}` : "Not recorded separately for this older payment"}</p>}
                      {order.payment_status === "pending" && order.payment_method === "bank_transfer" && (
                        <div className="mt-2 flex flex-wrap items-end gap-2">
                          <label className="text-xs font-semibold text-green-900">Amount actually received (₦)
                            <input type="number" min="0.01" step="0.01" value={receivedAmountDrafts[order.id] ?? ""} onChange={(event) => setReceivedAmountDrafts((current) => ({ ...current, [order.id]: event.target.value }))} className="mt-1 block min-h-10 w-48 rounded-lg border border-green-200 bg-white px-3 text-sm font-normal" />
                          </label>
                          <button
                            type="button"
                            disabled={savingOrderId === order.id || !receivedAmountDrafts[order.id]}
                            onClick={() => saveOrderOperation(order, { paymentStatus: "paid", receivedAmount: Number(receivedAmountDrafts[order.id]), status: "new" }, "payment_confirmed", "ChopHub manually confirmed the full bank transfer.")}
                            className="min-h-10 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            Confirm full amount received
                          </button>
                          <p className="w-full text-xs text-gray-600">Must match the full order total of ₦{Number(order.total_amount || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}; partial and overpayments are not supported here.</p>
                        </div>
                      )}
                      {order.payment_status && order.payment_status !== "paid" && <p className="mt-1 text-xs text-amber-800">Do not contact vendors or assign a rider until payment is confirmed.</p>}
                    </div>
                    {typeof order.total_amount === "number" && <div className="mt-3 grid gap-1 rounded-lg bg-gray-50 p-3 text-xs text-gray-700 sm:grid-cols-2">
                      <span>Food: ₦{Number(order.food_subtotal ?? order.subtotal).toLocaleString()}</span>
                      <span>Route ({Number(order.delivery_distance_km || 0).toLocaleString()} km): ₦{Number(order.delivery_fee || 0).toLocaleString()}</span>
                      {Number(order.extra_pickup_fee) > 0 && <span>Extra vendor pickups: ₦{Number(order.extra_pickup_fee).toLocaleString()}</span>}
                      {Number(order.evening_driver_fee) > 0 && <span>Evening driver: ₦{Number(order.evening_driver_fee).toLocaleString()}</span>}
                      <span className="font-bold text-green-900">Order total: ₦{Number(order.total_amount).toLocaleString()}</span>
                      {order.pickup_vendors?.length ? <span>Selected nearest vendors: {order.pickup_vendors.map((vendor) => vendor.name).join(", ")}</span> : null}
                    </div>}
                    <section className="mt-3 rounded-lg border border-emerald-100 bg-white p-3">
                      <h3 className="text-sm font-semibold text-emerald-900">Vendor charges (actual vendor costs)</h3>
                      <p className="mt-1 text-xs text-gray-600">Enter the amount each vendor confirmed for this order. These charges, not the customer item prices, build the vendor&apos;s outstanding balance.</p>
                      {vendorChargeError && <p role="alert" className="mt-2 rounded bg-red-50 p-2 text-xs text-red-800">{vendorChargeError}</p>}
                      {vendorChargesLoadingOrder === order.id ? <p className="mt-2 text-xs text-gray-500">Loading vendor charges...</p> : (
                        vendorListsByOrder[order.id]?.length ? (
                          <div className="mt-3 space-y-2">
                            {vendorListsByOrder[order.id].map((vendor) => {
                              const key = `${order.id}:${vendor.id}`;
                              const savedCharge = vendorChargesByOrder[order.id]?.find((charge) => charge.recipient_id === vendor.id);
                              return (
                                <div key={vendor.id} className="grid gap-2 rounded border border-emerald-50 p-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
                                  <div>
                                    <p className="text-sm font-medium text-gray-800">{vendor.name}</p>
                                    {savedCharge && <p className="text-xs text-emerald-800">Recorded: ₦{Number(savedCharge.amount).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</p>}
                                  </div>
                                  <label className="text-xs font-medium text-gray-700">Confirmed charge (₦)
                                    <input type="number" min="0.01" step="0.01" value={vendorChargeDrafts[key] ?? ""} onChange={(event) => setVendorChargeDrafts((current) => ({ ...current, [key]: event.target.value }))} disabled={order.payment_status !== "paid"} className="mt-1 min-h-10 w-full rounded border border-emerald-100 px-2 text-sm" />
                                  </label>
                                  <button type="button" onClick={() => void saveVendorCharge(order.id, vendor.id)} disabled={order.payment_status !== "paid" || savingVendorChargeKey === key || !vendorChargeDrafts[key]} className="min-h-10 rounded bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{savingVendorChargeKey === key ? "Saving..." : savedCharge ? "Update charge" : "Record charge"}</button>
                                </div>
                              );
                            })}
                          </div>
                        ) : <p className="mt-2 text-xs text-gray-500">No vendor has been attributed to this order.</p>
                      )}
                      {order.payment_status !== "paid" && <p className="mt-2 text-xs text-amber-800">Confirm customer payment before recording vendor charges.</p>}
                    </section>

                    <p className="mt-1 text-sm text-gray-600">
                      {order.customer_name} ·{" "}
                      {order.customer_phone} ·{" "}
                      {order.delivery_area}
                    </p>

                    {order.delivery_address && <p className="mt-1 text-sm text-gray-600">Delivery: {order.delivery_address}</p>}

                    <p className="mt-1 font-semibold text-green-700">
                      ₦
                      {Number(
                        order.subtotal
                      ).toLocaleString()}
                    </p>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2"><a href={`tel:${order.customer_phone}`} className="rounded-lg border border-green-200 px-3 py-2 text-center text-sm font-semibold text-green-800 hover:bg-green-50">Call customer</a><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "vendor_confirmation", "vendor_call_needed", "Vendor confirmation required")} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Call vendors</button><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "vendors_confirmed", "vendors_confirmed", "All required items confirmed by vendors")} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50">Confirm vendors</button><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "pickup_in_progress", "pickup_started", "Rider started vendor pickups")} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50">Start pickup</button><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "items_collected", "items_collected", "All items collected from vendors")} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50">Items collected</button><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "out_for_delivery", "out_for_delivery", "Rider is heading to the customer")} className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50">Out for delivery</button><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => updateOrderStatus(order, "delivered", "delivered", "Order delivered to customer")} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Mark delivered</button></div>
                    <div className="mt-4 grid gap-2 rounded-xl bg-green-50/60 p-3 sm:grid-cols-3"><input disabled={Boolean(order.payment_status && order.payment_status !== "paid")} placeholder="Rider name" value={riderDrafts[order.id]?.name ?? order.rider_name ?? ""} onChange={(event) => setRiderDrafts((current) => ({ ...current, [order.id]: { name: event.target.value, phone: current[order.id]?.phone ?? order.rider_phone ?? "" } }))} className="rounded-lg border border-green-200 bg-white px-3 py-2 text-sm" /><input disabled={Boolean(order.payment_status && order.payment_status !== "paid")} placeholder="Rider phone" value={riderDrafts[order.id]?.phone ?? order.rider_phone ?? ""} onChange={(event) => setRiderDrafts((current) => ({ ...current, [order.id]: { name: current[order.id]?.name ?? order.rider_name ?? "", phone: event.target.value } }))} className="rounded-lg border border-green-200 bg-white px-3 py-2 text-sm" /><button type="button" disabled={savingOrderId === order.id || Boolean(order.payment_status && order.payment_status !== "paid")} onClick={() => { const rider = riderDrafts[order.id] || { name: order.rider_name || "", phone: order.rider_phone || "" }; saveOrderOperation(order, { riderName: rider.name, riderPhone: rider.phone, status: "rider_assigned" }, "rider_assigned", `Rider assigned: ${rider.name || "Unspecified"}`); }} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Assign rider</button></div>
                    <label className="mt-3 block text-sm font-semibold text-green-900">Assign from rider directory<select value={order.rider_id ?? ""} disabled={Boolean(order.payment_status && order.payment_status !== "paid")} onChange={(event) => { const rider = riders.find((item) => item.id === Number(event.target.value)); if (rider) saveOrderOperation(order, { riderId: rider.id, riderName: rider.name, riderPhone: rider.phone, status: "rider_assigned" }, "rider_assigned", `Rider assigned: ${rider.name}`); }} className="mt-1 w-full rounded-lg border border-green-200 px-3 py-2 text-sm font-normal text-gray-800"><option value="">Select available rider</option>{riders.filter((rider) => rider.availability === "available" || rider.id === order.rider_id).map((rider) => <option key={rider.id} value={rider.id}>{rider.name} · {rider.base_area || "No base area"}</option>)}</select></label>
                    <label className="mt-3 block text-sm font-semibold text-green-900">Responsible agent
                      <select value={order.assigned_agent_id ?? ""} disabled={savingOrderId === order.id} onChange={(event) => {
                        const nextAgentId = event.target.value ? Number(event.target.value) : null;
                        const agent = agentAccounts.find((item) => item.id === nextAgentId);
                        void saveOrderOperation(order, { assignedAgentId: nextAgentId }, "agent_reassigned", agent ? `Order responsibility assigned to ${agent.name}.` : "Order responsibility cleared by admin.");
                      }} className="mt-1 w-full rounded-lg border border-green-200 px-3 py-2 text-sm font-normal text-gray-800">
                        <option value="">Unassigned</option>
                        {agentAccounts.filter((agent) => agent.account_status === "approved").map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
                      </select>
                    </label>
                    <div className="mt-3 flex gap-2"><input placeholder="Issue or callback note" value={attentionDrafts[order.id] ?? order.attention_reason ?? ""} onChange={(event) => setAttentionDrafts((current) => ({ ...current, [order.id]: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-red-100 px-3 py-2 text-sm" /><button type="button" disabled={savingOrderId === order.id} onClick={() => { const note = attentionDrafts[order.id] ?? order.attention_reason ?? "Operations issue needs follow-up"; saveOrderOperation(order, { attentionReason: note, status: "exception" }, "attention_needed", note); }} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Flag issue</button></div>
                    {(order.events || []).length > 0 && <div className="mt-4 border-t border-green-100 pt-3"><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Activity</p><div className="mt-2 space-y-1">{order.events?.slice(0, 4).map((event) => <p key={event.id} className="text-xs text-gray-600">{new Date(event.created_at).toLocaleString()} · {event.actor_type ? `${event.actor_type}${event.actor_name ? ` · ${event.actor_name}` : ""}` : "Recorded activity"}{event.from_status && event.to_status ? ` · ${getOrderStatusLabel(event.from_status)} → ${getOrderStatusLabel(event.to_status)}` : ""} · {event.note || event.event_type}{event.reason ? ` · Reason: ${event.reason}` : ""}</p>)}</div></div>}
                    </div>}
                  </article>
                  );
                })}
              </div>

              <a
                href="https://wa.me/2348081688937"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
              >
                Open ChopHub WhatsApp
              </a>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function VendorFields({ vendor, products, meals, onChange }: { vendor: Omit<Vendor, "id">; products: Product[]; meals: Meal[]; onChange: (vendor: Omit<Vendor, "id">) => void }) {
  const assignedMealIds = Array.isArray(vendor.mealIds) ? vendor.mealIds : [];
  const assignedProductIds = Array.isArray(vendor.productIds) ? vendor.productIds : [];
  const assignedMealPrices = vendor.mealPrices && typeof vendor.mealPrices === "object" ? vendor.mealPrices : {};
  const assignedMealAddonPrices = vendor.mealAddonPrices && typeof vendor.mealAddonPrices === "object" ? vendor.mealAddonPrices : {};
  const assignedMealDays = vendor.mealDays && typeof vendor.mealDays === "object" ? vendor.mealDays : {};
  const mealAddonNames = ["Chicken", "Goat Meat", "Beef", "Fish", "Fried Plantain", "Salad"];
  const defaultMealDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const toggleMeal = (mealId: number) => {
    const mealIds = assignedMealIds.includes(mealId) ? assignedMealIds.filter((id) => id !== mealId) : [...assignedMealIds, mealId];
    onChange({ ...vendor, mealIds });
  };
  const toggleProduct = (productId: string) => {
    const productIds = assignedProductIds.includes(productId) ? assignedProductIds.filter((id) => id !== productId) : [...assignedProductIds, productId];
    onChange({ ...vendor, productIds });
  };

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      <input placeholder="Vendor name" value={vendor.name} onChange={(event) => onChange({ ...vendor, name: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2" />
      <input placeholder="Phone number" value={vendor.phone} onChange={(event) => onChange({ ...vendor, phone: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2" />
      <input placeholder="Pickup address" value={vendor.address} onChange={(event) => onChange({ ...vendor, address: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2 sm:col-span-2" />
      <p className="text-xs text-gray-600 sm:col-span-2">Required for delivery-charge calculation. Enter the pickup pin coordinates (latitude and longitude) from the vendor’s map location.</p>
      <input type="number" step="any" min="-90" max="90" placeholder="Pickup latitude" value={vendor.latitude ?? ""} onChange={(event) => onChange({ ...vendor, latitude: event.target.value === "" ? null : Number(event.target.value) })} className="rounded-lg border border-green-200 px-3 py-2" />
      <input type="number" step="any" min="-180" max="180" placeholder="Pickup longitude" value={vendor.longitude ?? ""} onChange={(event) => onChange({ ...vendor, longitude: event.target.value === "" ? null : Number(event.target.value) })} className="rounded-lg border border-green-200 px-3 py-2" />
      <textarea placeholder="Internal notes" value={vendor.notes} onChange={(event) => onChange({ ...vendor, notes: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2 text-sm sm:col-span-2" />
      <VendorOnboardingEditor value={normalizeVendorOnboarding(vendor.onboardingData)} onChange={(onboardingData) => onChange({ ...vendor, onboardingData })} />
      <fieldset className="rounded-lg border border-green-200 p-3 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold text-green-900">Cooked Food this vendor offers ({assignedMealIds.length} selected)</legend>
        <div className="max-h-40 space-y-1 overflow-y-auto">
          {meals.length ? meals.map((meal) => (
            <div key={meal.id} className="grid grid-cols-[minmax(0,1fr)_9rem] items-center gap-2 rounded px-2 py-1 hover:bg-green-50">
              <label className="flex cursor-pointer items-start gap-2 text-sm font-normal text-gray-800">
                <input type="checkbox" checked={assignedMealIds.includes(meal.id)} onChange={() => toggleMeal(meal.id)} className="mt-0.5" />
                <span>{meal.category} · {meal.name}</span>
              </label>
              {assignedMealIds.includes(meal.id) && (
                <div className="space-y-2 text-xs text-gray-600">
                  <label className="block">Vendor price (₦)
                    <input type="number" min={meal.price > 0 ? 0 : 0.01} step="0.01" aria-label={`${meal.name} vendor price`} placeholder={meal.price > 0 ? `Base ₦${meal.price.toLocaleString()}` : "Required vendor price"} value={assignedMealPrices[meal.id] ?? ""} onChange={(event) => onChange({ ...vendor, mealPrices: { ...assignedMealPrices, [meal.id]: event.target.value === "" ? null : Number(event.target.value) } })} className="mt-1 w-full rounded border border-green-200 px-2 py-1.5 text-sm text-gray-900" />
                  </label>
                  {meal.category === "rice" && (
                    <fieldset className="rounded border border-green-100 p-2">
                      <legend className="font-semibold">Protein &amp; side prices</legend>
                      <div className="grid grid-cols-2 gap-1">
                        {mealAddonNames.map((name) => {
                          const currentPrices = assignedMealAddonPrices[meal.id] ?? {};
                          const defaults: Record<string, number> = { Chicken: 3500, "Goat Meat": 2500, Beef: 2500, Fish: 2000, "Fried Plantain": 500, Salad: 700 };
                          return (
                            <label key={name} className="block">{name}
                              <input type="number" min="0" step="0.01" value={currentPrices[name] ?? ""} placeholder={`₦${defaults[name].toLocaleString()}`} onChange={(event) => onChange({
                                ...vendor,
                                mealAddonPrices: {
                                  ...assignedMealAddonPrices,
                                  [meal.id]: {
                                    ...currentPrices,
                                    [name]: event.target.value === "" ? 0 : Number(event.target.value),
                                  },
                                },
                              })} className="mt-1 w-full rounded border border-green-200 px-2 py-1 text-xs text-gray-900" />
                            </label>
                          );
                        })}
                        {meal.name === "Rice & Stew" && (() => {
                          const currentPrices = assignedMealAddonPrices[meal.id] ?? {};
                          return (
                            <label className="block">Parboiled Beans
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={currentPrices["Parboiled Beans"] ?? ""}
                                placeholder="₦500 default"
                                aria-label="Parboiled Beans vendor price for Rice & Stew"
                                onChange={(event) => {
                                  const nextPrices = { ...currentPrices };
                                  if (event.target.value === "") delete nextPrices["Parboiled Beans"];
                                  else nextPrices["Parboiled Beans"] = Number(event.target.value);
                                  onChange({
                                    ...vendor,
                                    mealAddonPrices: {
                                      ...assignedMealAddonPrices,
                                      [meal.id]: nextPrices,
                                    },
                                  });
                                }}
                                className="mt-1 w-full rounded border border-green-200 px-2 py-1 text-xs text-gray-900"
                              />
                            </label>
                          );
                        })()}
                      </div>
                    </fieldset>
                  )}
                  <fieldset><legend className="font-semibold">Available days</legend><div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">{onboardingDays.map((day) => {
                    const days = Array.isArray(assignedMealDays[meal.id]) ? assignedMealDays[meal.id] : defaultMealDays;
                    return <label key={day} className="flex items-center gap-1"><input type="checkbox" checked={days.includes(day)} onChange={(event) => onChange({ ...vendor, mealDays: { ...assignedMealDays, [meal.id]: event.target.checked ? [...days, day] : days.filter((entry) => entry !== day) } })} />{day.slice(0, 3)}</label>;
                  })}</div></fieldset>
                </div>
              )}
            </div>
          )) : <p className="text-sm text-gray-500">No cooked meals are available to assign.</p>}
        </div>
        <p className="mt-2 text-xs text-gray-500">A blank vendor price uses the base menu price, when one exists. Meals with a ₦0 base price need a positive vendor price and must also be marked available before customers can order them.</p>
      </fieldset>
      <fieldset className="rounded-lg border border-green-200 p-3 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold text-green-900">Groceries & Fresh Food this vendor offers ({assignedProductIds.length} selected)</legend>
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {products.length ? products.map((product) => (
            <label key={product.id} className="flex cursor-pointer items-start gap-2 rounded px-2 py-1 text-sm font-normal text-gray-800 hover:bg-green-50">
              <input type="checkbox" checked={assignedProductIds.includes(product.id)} onChange={() => toggleProduct(product.id)} className="mt-0.5" />
              <span>{product.section === "foodstuff" ? "Groceries" : "Fresh Food"} · {product.name}</span>
            </label>
          )) : <p className="text-sm text-gray-500">No grocery or fresh food products are available to assign.</p>}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm font-semibold text-green-900 sm:col-span-2"><input type="checkbox" checked={vendor.active} onChange={(event) => onChange({ ...vendor, active: event.target.checked })} /> Available for assignments</label>
    </div>
  );
}

function VendorOnboardingEditor({ value, onChange }: { value: VendorOnboarding; onChange: (value: VendorOnboarding) => void }) {
  const update = <K extends keyof VendorOnboarding>(key: K, next: VendorOnboarding[K]) => onChange({ ...value, [key]: next });
  const toggleValue = (list: string[], item: string) => list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
  const inputClass = "mt-1 w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm text-gray-900";
  const labelClass = "text-xs font-semibold text-gray-600";

  return (
    <div className="sm:col-span-2">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-sm font-bold text-green-900">Onboarding application</h3><p className="text-xs text-gray-500">Complete the sections from the paper form. Application details are saved with this vendor.</p></div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">3-page checklist</span>
      </div>
      <div className="space-y-2">
        <details open className="rounded-xl border border-green-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-green-900">Page 1 · Business &amp; contact information</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Owner / contact person<input className={inputClass} value={value.ownerName} onChange={(event) => update("ownerName", event.target.value)} /></label>
            <label className={labelClass}>Email address<input type="email" className={inputClass} value={value.email} onChange={(event) => update("email", event.target.value)} /></label>
            <label className={labelClass}>WhatsApp number<input className={inputClass} value={value.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} /></label>
            <label className={labelClass}>Years in business<input className={inputClass} value={value.yearsInBusiness} onChange={(event) => update("yearsInBusiness", event.target.value)} /></label>
            <label className={labelClass}>Area / neighbourhood<input className={inputClass} value={value.area} onChange={(event) => update("area", event.target.value)} /></label>
            <label className={labelClass}>Nearest landmark<input className={inputClass} value={value.landmark} onChange={(event) => update("landmark", event.target.value)} /></label>
            <fieldset className="rounded-lg border border-green-100 p-3 sm:col-span-2"><legend className="px-1 text-xs font-semibold text-gray-600">Type of business</legend><div className="grid gap-2 sm:grid-cols-2">{["Restaurant / Food Seller", "Meat / Poultry / Fish", "Grocery / Supermarket", "Bakery / Confectionery", "Fresh Food / Produce", "Other"].map((type) => <label key={type} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={value.businessTypes.includes(type)} onChange={() => update("businessTypes", toggleValue(value.businessTypes, type))} />{type}</label>)}</div></fieldset>
            <label className={labelClass}>Primary contact name &amp; phone<input className={inputClass} value={value.primaryContact} onChange={(event) => update("primaryContact", event.target.value)} /></label>
            <label className={labelClass}>Backup contact name &amp; phone<input className={inputClass} value={value.backupContact} onChange={(event) => update("backupContact", event.target.value)} /></label>
            <fieldset className="rounded-lg border border-green-100 p-3 sm:col-span-2"><legend className="px-1 text-xs font-semibold text-gray-600">Preferred contact method</legend><div className="flex flex-wrap gap-4">{["Phone Call", "WhatsApp", "SMS", "Other"].map((method) => <label key={method} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={value.preferredContact.includes(method)} onChange={() => update("preferredContact", toggleValue(value.preferredContact, method))} />{method}</label>)}</div></fieldset>
            <label className={labelClass + " sm:col-span-2"}>Business description<textarea className={inputClass} rows={3} value={value.description} onChange={(event) => update("description", event.target.value)} placeholder="What would the business like to supply through ChopHub?" /></label>
          </div>
        </details>

        <details className="rounded-xl border border-green-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-green-900">Page 2 · Products &amp; operation</summary>
          <div className="mt-3 space-y-3">
            <fieldset className="rounded-lg border border-green-100 p-3"><legend className="px-1 text-xs font-semibold text-gray-600">Products / items to supply</legend><p className="mb-2 text-xs text-gray-500">Record the vendor&apos;s quoted unit and typical price; assign live ChopHub catalog items below.</p><div className="space-y-2">{value.supplyItems.map((item, index) => <div key={index} className="grid gap-2 sm:grid-cols-[1.2fr_1fr_0.8fr_1.2fr_auto]"><input aria-label={`Supply item ${index + 1}`} placeholder="Product / item" value={item.name} onChange={(event) => update("supplyItems", value.supplyItems.map((row, rowIndex) => rowIndex === index ? { ...row, name: event.target.value } : row))} className="rounded-lg border border-green-200 px-3 py-2 text-sm" /><input aria-label={`Unit or size for item ${index + 1}`} placeholder="Unit / size" value={item.unit} onChange={(event) => update("supplyItems", value.supplyItems.map((row, rowIndex) => rowIndex === index ? { ...row, unit: event.target.value } : row))} className="rounded-lg border border-green-200 px-3 py-2 text-sm" /><input aria-label={`Typical price for item ${index + 1}`} type="number" min="0" placeholder="Price ₦" value={item.price} onChange={(event) => update("supplyItems", value.supplyItems.map((row, rowIndex) => rowIndex === index ? { ...row, price: event.target.value } : row))} className="rounded-lg border border-green-200 px-3 py-2 text-sm" /><input aria-label={`Notes for item ${index + 1}`} placeholder="Notes" value={item.notes} onChange={(event) => update("supplyItems", value.supplyItems.map((row, rowIndex) => rowIndex === index ? { ...row, notes: event.target.value } : row))} className="rounded-lg border border-green-200 px-3 py-2 text-sm" /><button type="button" onClick={() => update("supplyItems", value.supplyItems.filter((_, rowIndex) => rowIndex !== index))} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Remove</button></div>)}</div><button type="button" onClick={() => update("supplyItems", [...value.supplyItems, { name: "", unit: "", price: "", notes: "" }])} className="mt-2 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-50">+ Add supply item</button></fieldset>
            <fieldset className="rounded-lg border border-green-100 p-3"><legend className="px-1 text-xs font-semibold text-gray-600">Operating schedule</legend><div className="space-y-2">{onboardingDays.map((day) => { const hours = value.schedule[day] ?? { opening: "", closing: "", available: false }; return <div key={day} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"><span className="text-sm font-medium text-gray-700">{day}</span><input aria-label={`${day} opening time`} type="time" value={hours.opening} onChange={(event) => update("schedule", { ...value.schedule, [day]: { ...hours, opening: event.target.value } })} className="min-w-0 rounded-lg border border-green-200 px-2 py-2 text-xs" /><input aria-label={`${day} closing time`} type="time" value={hours.closing} onChange={(event) => update("schedule", { ...value.schedule, [day]: { ...hours, closing: event.target.value } })} className="min-w-0 rounded-lg border border-green-200 px-2 py-2 text-xs" /><label className="flex items-center gap-1 text-xs text-gray-600"><input type="checkbox" checked={hours.available} onChange={(event) => update("schedule", { ...value.schedule, [day]: { ...hours, available: event.target.checked } })} />For ChopHub</label></div>; })}</div></fieldset>
            <div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Typical preparation / fulfilment time<input className={inputClass} value={value.fulfilmentTime} onChange={(event) => update("fulfilmentTime", event.target.value)} placeholder="e.g. 30–45 minutes" /></label><label className={labelClass}>Notice required for large orders<input className={inputClass} value={value.largeOrderNotice} onChange={(event) => update("largeOrderNotice", event.target.value)} /></label><label className={labelClass}>Minimum order (if applicable)<input className={inputClass} value={value.minimumOrder} onChange={(event) => update("minimumOrder", event.target.value)} /></label><label className={labelClass}>Can handle urgent orders?<select className={inputClass} value={value.urgentOrders} onChange={(event) => update("urgentOrders", event.target.value)}><option value="">Select...</option><option>Yes</option><option>No</option><option>Sometimes</option></select></label></div>
            <fieldset className="rounded-lg border border-green-100 p-3"><legend className="px-1 text-xs font-semibold text-gray-600">How should ChopHub confirm orders?</legend><div className="flex flex-wrap gap-4">{["Phone Call", "WhatsApp", "SMS"].map((method) => <label key={method} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={value.orderConfirmation.includes(method)} onChange={() => update("orderConfirmation", toggleValue(value.orderConfirmation, method))} />{method}</label>)}</div></fieldset>
            <label className={labelClass}>Special notes / restrictions<textarea className={inputClass} rows={2} value={value.restrictions} onChange={(event) => update("restrictions", event.target.value)} placeholder="Blackout periods, minimum quantities, substitutions..." /></label>
          </div>
        </details>

        <details className="rounded-xl border border-green-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-green-900">Page 3 · Payment, documents &amp; approval</summary>
          <div className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Account name<input className={inputClass} value={value.accountName} onChange={(event) => update("accountName", event.target.value)} /></label><label className={labelClass}>Bank name<input className={inputClass} value={value.bankName} onChange={(event) => update("bankName", event.target.value)} /></label><label className={labelClass}>Account number<input inputMode="numeric" className={inputClass} value={value.accountNumber} onChange={(event) => update("accountNumber", event.target.value)} /></label><label className={labelClass}>Payment contact (if different)<input className={inputClass} value={value.paymentContact} onChange={(event) => update("paymentContact", event.target.value)} /></label></div>
            <fieldset className="rounded-lg border border-green-100 p-3"><legend className="px-1 text-xs font-semibold text-gray-600">Document checklist · mark items received</legend><div className="grid gap-2 sm:grid-cols-2">{onboardingDocumentNames.map((document) => <label key={document} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={value.documents[document] ?? false} onChange={(event) => update("documents", { ...value.documents, [document]: event.target.checked })} />{document}</label>)}<label className="flex items-center gap-2 text-sm font-medium text-amber-900 sm:col-span-2"><input type="checkbox" checked={value.noDocuments} onChange={(event) => update("noDocuments", event.target.checked)} />No document currently available</label></div><p className="mt-2 text-xs text-gray-500">This is a receipt checklist only. Store sensitive identity and bank documents securely outside this form.</p></fieldset>
            <div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Vendor / owner declaration name<input className={inputClass} value={value.declarationName} onChange={(event) => update("declarationName", event.target.value)} /></label><label className={labelClass}>Declaration date<input type="date" className={inputClass} value={value.declarationDate} onChange={(event) => update("declarationDate", event.target.value)} /></label></div>
            <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3"><h4 className="text-xs font-bold uppercase tracking-wide text-emerald-900">ChopHub office use</h4><div className="mt-2 grid gap-3 sm:grid-cols-2"><label className={labelClass}>Verification status<select className={inputClass} value={value.verificationStatus} onChange={(event) => update("verificationStatus", event.target.value as VendorOnboarding["verificationStatus"])}><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected / follow-up needed</option></select></label><label className={labelClass}>Date received<input type="date" className={inputClass} value={value.dateReceived} onChange={(event) => update("dateReceived", event.target.value)} /></label><label className={labelClass}>Approved by<input className={inputClass} value={value.approvedBy} onChange={(event) => update("approvedBy", event.target.value)} /></label><label className={labelClass}>Assigned category<input className={inputClass} value={value.assignedCategory} onChange={(event) => update("assignedCategory", event.target.value)} placeholder="e.g. Restaurant / Fresh produce" /></label><label className={labelClass}>Approval date<input type="date" className={inputClass} value={value.approvalDate} onChange={(event) => update("approvalDate", event.target.value)} /></label><label className={labelClass + " sm:col-span-2"}>Internal notes<textarea className={inputClass} rows={2} value={value.internalNotes} onChange={(event) => update("internalNotes", event.target.value)} placeholder="Staff-only review notes" /></label></div></div>
          </div>
        </details>
      </div>
    </div>
  );
}

function RiderFields({ rider, onChange }: { rider: Omit<Rider, "id" | "last_location_at">; onChange: (rider: Omit<Rider, "id" | "last_location_at">) => void }) {
  return <div className="mt-3 grid gap-2 sm:grid-cols-2"><input placeholder="Rider name" value={rider.name} onChange={(event) => onChange({ ...rider, name: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2" /><input placeholder="Phone number" value={rider.phone} onChange={(event) => onChange({ ...rider, phone: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2" /><input placeholder="Base area" value={rider.base_area} onChange={(event) => onChange({ ...rider, base_area: event.target.value })} className="rounded-lg border border-green-200 px-3 py-2" /><select aria-label="Rider availability" value={rider.availability} onChange={(event) => onChange({ ...rider, availability: event.target.value as Rider["availability"] })} className="rounded-lg border border-green-200 px-3 py-2"><option value="available">Available</option><option value="busy">Busy</option><option value="offline">Offline</option></select><label className="text-sm font-semibold text-slate-700 sm:col-span-2">Account access<select aria-label="Rider account access" value={rider.account_status} onChange={(event) => onChange({ ...rider, account_status: event.target.value as Rider["account_status"] })} className="mt-1 w-full rounded-lg border border-green-200 px-3 py-2"><option value="pending">Pending approval</option><option value="approved">Approved — can sign in</option><option value="suspended">Suspended</option></select></label></div>;
}

function ProductVariantEditor({ variants, onChange }: { variants: ProductVariant[]; onChange: (variants: ProductVariant[]) => void }) {
  const updateVariant = (index: number, patch: Partial<ProductVariant>) => onChange(variants.map((variant, variantIndex) => variantIndex === index ? { ...variant, ...patch } : variant));
  return (
    <fieldset className="rounded-lg border border-green-100 p-3 sm:col-span-2">
      <legend className="px-1 text-sm font-semibold text-green-900">Sizes or varieties</legend>
      <p className="mb-2 text-xs text-gray-600">Optional. Add labels such as 500 g, Large, or Red with the price for that option. Custom options replace automatic size suggestions.</p>
      <div className="space-y-2">
        {variants.map((variant, index) => (
          <div key={index} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] gap-2">
            <input aria-label={`Option ${index + 1} name`} placeholder="Size or variety" value={variant.name} onChange={(event) => updateVariant(index, { name: event.target.value })} />
            <input aria-label={`Option ${index + 1} price in naira`} type="number" min="0" step="0.01" placeholder="Price (₦)" value={variant.price} onChange={(event) => updateVariant(index, { price: Number(event.target.value) })} />
            <button type="button" onClick={() => onChange(variants.filter((_, variantIndex) => variantIndex !== index))} aria-label={`Remove option ${index + 1}`} className="border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50">Remove</button>
          </div>
        ))}
      </div>
      <button type="button" disabled={variants.length >= 20} onClick={() => onChange([...variants, { name: "", price: 0 }])} className="mt-2 border border-green-200 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 disabled:opacity-50">Add size or variety</button>
    </fieldset>
  );
}
