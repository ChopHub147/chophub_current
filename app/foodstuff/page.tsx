"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { groceryCatalogProducts, mergeCatalogProducts, type GroceryCatalogProduct } from "@/lib/catalog-defaults";
import { getGrocerySizeOptions, type GrocerySizeOption } from "@/lib/grocery-size-options";

type Product = GroceryCatalogProduct;

type CartItem = {
  id: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  randomColour?: boolean;
};

const cartStorageKey = "chophub-cart";
const bicMaxiJ6LighterId = "foodstuff-bic-j6maxi-lighter";

const products = groceryCatalogProducts;

const groceryPhotos = {
  yam: "https://www.surulerefoods.com/cdn/shop/files/Yam_Collection.jpg?v=1762123362&width=900",
} as const;

function photoForGrocery(product: Product) {
  const name = `${product.id} ${product.name}`.toLowerCase();
  if (/^(https?:\/\/|\/)/i.test(product.icon)) return product.icon;
  // Prefer an exact product photo from the public folder over category fallbacks.
  if (/garri/.test(name)) return "/garri.jpeg";
  if (/wheat meal/.test(name)) return "/WHEATMEAL.jpg";
  if (/semolina/.test(name)) return "/semolina.jpg";
  if (/oats/.test(name)) return "/oats.jpg";
  if (/nigerian rice/.test(name)) return "/nigerian_rice.jpeg";
  if (/ofada|abakaliki|brown-rice|local rice/.test(name)) return "/nigerian_rice.jpeg";
  if (/basmati/.test(name)) return "/basmati_rice.jpg";
  if (/rice/.test(name)) return "/Long-grain_rice.webp";
  if (/black.?eyed beans/.test(name)) return "/blackeyedpeas-.jpg";
  if (/spaghetti/.test(name)) return "/Spaghetti.png";
  if (/macaroni/.test(name)) return "/macaroni.jpg";
  if (/baked beans/.test(name)) return "/canned_beans.webp";
  if (/canned peas/.test(name)) return "/canned_peas.jpg";
  if (/honey beans/.test(name)) return "/honey-beans.webp";
  if (/white beans/.test(name)) return "/white-beans.webp";
  if (/yam/.test(name)) return groceryPhotos.yam;
  if (/corn flour/.test(name)) return "/corn-flour.webp";
  if (/plain flour/.test(name)) return "/plain_flour.webp";
  if (/wheat flour|self-raising flour/.test(name)) return "/wheat_flour.jpg";
  if (/custard/.test(name)) return "/custard-powder.jpeg";
  if (/baking powder/.test(name)) return "/baking-powder.jpg";
  if (/baking soda/.test(name)) return "/baking-soda.avif";
  if (/cocoa/.test(name)) return "/cocoa-powder.avif";
  if (/vanilla/.test(name)) return "/flavour.jpg";
  if (/pancake/.test(name)) return "/flour-.jpg";
  if (/icing sugar/.test(name)) return "/flour-.jpg";
  if (/yeast/.test(name)) return "/yeast.jpg";
  if (/tomato paste/.test(name)) return "/tomato_paste.webp";
  if (/canned tomatoes/.test(name)) return "/canned_tomatoes.webp";
  if (/sweet corn/.test(name)) return "/sweet_corn.jpg";
  if (/coconut milk/.test(name)) return "/coconut_milk.jpg";
  if (/evaporated milk/.test(name)) return "/evaporated_milk.jpg";
  if (/sardine/.test(name)) return "/Sardines-.jpg";
  if (/mackerel/.test(name)) return "/mackerel_groceries.webp";
  if (/tuna/.test(name)) return "/tuna.avif";
  if (/ketchup/.test(name)) return "/ketchup.webp";
  if (/mayonnaise/.test(name)) return "/mayonnaise.webp";
  if (/maggi/.test(name)) return "/Maggi-Seasoning.webp";
  if (/knorr/.test(name)) return "/knorr-seasoning.jpg";
  if (/soy sauce/.test(name)) return "/Soy-Sauce.jpg";
  if (/canola oil/.test(name)) return "/canola-oil.jpeg";
  if (/coconut oil/.test(name)) return "/coconut-oil.jpg";
  if (/olive oil/.test(name)) return "/olive-oil.jpg";
  if (/sesame oil/.test(name)) return "/sesame-oil.avif";
  if (/soybean oil/.test(name)) return "/soybean-oil.webp";
  if (/sunflower oil/.test(name)) return "/sunflower_oil.png";
  if (/vegetable oil/.test(name)) return "/Vegetable-Oil.webp";
  if (/palm oil/.test(name)) return "/palm_oil.jpg";
  if (/bay leaves/.test(name)) return "/Bay_Leaves.jpg";
  if (/black pepper/.test(name)) return "/black_pepper.avif";
  if (/white pepper/.test(name)) return "/white_pepper.jpg";
  if (/cameroon pepper/.test(name)) return "/cameroon_pepper.jpg";
  if (/curry/.test(name)) return "/curry_powder.avif";
  if (/thyme/.test(name)) return "/thyme.avif";
  if (/paprika/.test(name)) return "/paprika.avif";
  if (/ginger powder/.test(name)) return "/ginger_powder.avif";
  if (/garlic powder/.test(name)) return "/garlic_powder.avif";
  if (/salt/.test(name)) return "/Salt.jpg";
  if (/milo/.test(name)) return "/milo-food.webp";
  if (/bournvita/.test(name)) return "/bournvita.jpg";
  if (/horlicks/.test(name)) return "/horlicks.png";
  if (/coffee/.test(name)) return "/Coffee.jpg";
  if (/tea/.test(name)) return "/tea_bags.avif";
  if (/hot chocolate|drinking chocolate/.test(name)) return "/hot_chocolate.webp";
  if (/powdered milk/.test(name)) return "/peak_.webp";
  if (/white sugar/.test(name)) return "/white%20sugar.jpg";
  if (/fruit juice/.test(name)) return "/fruit_juice.jpg";
  if (/malt drink/.test(name)) return "/malta-guinness.jpg";
  if (/soft drink/.test(name)) return "/soft_drinks.jpeg";
  if (/bottled water/.test(name)) return "/bottled_water.jpg";
  if (/popcorn/.test(name)) return "/popcorn.jpeg";
  if (/plantain chips/.test(name)) return "/plantain_chips.jpg";
  if (/potato chips/.test(name)) return "/chips.webp";
  if (/chin chin/.test(name)) return "/Chin-Chin.png";
  if (/crackers/.test(name)) return "/crackers.jpeg";
  if (/groundnuts/.test(name)) return "/groundnut.webp";
  if (/cashew/.test(name)) return "/cashew.jpg";
  if (/coconut chips/.test(name)) return "/coconut_chips.png";
  if (/gala sausage/.test(name)) return "/sausage_roll.jpg";
  if (/biscuits/.test(name)) return "/assorted_biscuits.png";
  if (/granola/.test(name)) return "/granola.jpg";
  if (/baby rice cereal/.test(name)) return "/Rice-Infant-Cereal.png.webp";
  if (/baby multigrain cereal/.test(name)) return "/Multigrain-Infant-Cereal.jpg";
  if (/baby oat cereal/.test(name)) return "/baby_oats_cereal.webp";
  if (/apple and banana baby puree|mixed fruit baby puree/.test(name)) return "/baby-Mixed-fruits.png";
  if (/carrot and sweet potato puree/.test(name)) return "/carrot_baby_puree.jpeg.avif";
  if (/baby snack puffs/.test(name)) return "/baby_snacks_puffs.webp";
  if (/teething biscuits/.test(name)) return "/teething_biscuits.jpeg";
  if (/ensure/.test(name)) return "/ensure.png";
  if (/adult dog food/.test(name)) return "/adult-dog-food.webp";
  if (/puppy food/.test(name)) return "/Puppy-Dry-Food.jpg";
  if (/dry cat food/.test(name)) return "/Dry-Cat-Food.avif";
  if (/wet cat food/.test(name)) return "/wet_cat_food.jpeg";
  if (/wet dog food/.test(name)) return "/wet_dog_food.webp";
  if (/cat treats/.test(name)) return "/cat_treats.webp";
  if (/dishwashing liquid/.test(name)) return "/dishwashing-liquid.jpg";
  if (/liquid laundry detergent/.test(name)) return "/liquid_laundry_detergent.png";
  if (/bar soap/.test(name)) return "/bar_soap.jpg";
  if (/toilet cleaner/.test(name)) return "/toilet_cleaner.jpg";
  if (/bleach/.test(name)) return "/bleach.jpeg";
  if (/disinfectant/.test(name)) return "/disinfectant.jpg";
  if (/floor cleaner/.test(name)) return "/floor_cleaner.jpeg";
  if (/glass cleaner/.test(name)) return "/glass_cleaner.jpg";
  if (/kitchen sponge/.test(name)) return "/Kitchen-sponge.webp";
  if (/scouring pad/.test(name)) return "/scouring_pad.webp";
  if (/aluminum foil/.test(name)) return "/aluminum-foil.jpg";
  if (/cling film/.test(name)) return "/Cling-film.webp";
  if (/food storage bags/.test(name)) return "/food_storage_bags.avif";
  if (/garbage bags/.test(name)) return "/garbage_bags.jpg";
  if (/paper towels/.test(name)) return "/paper_towel.webp";
  if (/toilet tissue/.test(name)) return "/toilet_tissue.jpg";
  if (/facial tissues/.test(name)) return "/facial_tissue.jpeg";
  if (/air freshener/.test(name)) return "/air-freshener.jpg";
  return null;
}

export default function FoodstuffPage() {
  const [catalogProducts, setCatalogProducts] = useState(products);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const categories = useMemo(() => ["All", ...Array.from(new Set(catalogProducts.map((product) => product.category.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))], [catalogProducts]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSubcategory, setSelectedSubcategory] = useState("All");
  const subcategories = useMemo(() => ["All", ...Array.from(new Set(catalogProducts.filter((product) => product.category === selectedCategory).map((product) => product.subcategory.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))], [catalogProducts, selectedCategory]);
  const [showCategories, setShowCategories] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const filteredProducts = useMemo(
    () => {
      const query = searchQuery.trim().toLowerCase();
      return catalogProducts.filter((product) => {
        const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
        const matchesSubcategory = selectedSubcategory === "All" || product.subcategory === selectedSubcategory;
        const matchesSearch = !query || `${product.name} ${product.category} ${product.subcategory} ${product.description}`.toLowerCase().includes(query);
        return matchesCategory && matchesSubcategory && matchesSearch;
      });
    },
    [catalogProducts, searchQuery, selectedCategory, selectedSubcategory]
  );

  useEffect(() => {
    fetch("/api/products?section=foodstuff", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load Groceries products");
        return response.json();
      })
      .then((databaseProducts: Array<Record<string, unknown>>) => {
        if (databaseProducts.length > 0) {
          const removedCatalog = databaseProducts.filter((product) => product.is_deleted === true).map((product) => ({ id: String(product.id), name: String(product.name) }));
          const databaseCatalog = databaseProducts.filter((product) => product.is_deleted !== true).map((product) => ({
            id: String(product.id),
            name: String(product.name),
            category: String(product.category),
            subcategory: String(product.subcategory || ""),
            pack: String(product.unit),
            price: Number(product.price),
            description: String(product.description),
            icon: String(product.image || "🛒"),
            available: product.stock_status !== "unavailable",
            variant_options: Array.isArray(product.variant_options) ? product.variant_options as Product["variant_options"] : [],
            ...(String(product.id) === bicMaxiJ6LighterId ? { randomColour: true } : {}),
          }));
          setCatalogProducts(mergeCatalogProducts(products, databaseCatalog, removedCatalog));
        }
      })
      .catch(() => undefined);
  }, []);

  const addToCart = (product: Product, selectedSize: GrocerySizeOption) => {
    const stored = window.localStorage.getItem(cartStorageKey);
    const cart: CartItem[] = stored ? JSON.parse(stored) : [];
    const sizeOptions = product.variant_options.length ? product.variant_options : getGrocerySizeOptions(product.name, product.pack, product.price).map((option) => ({ name: option.unit, price: option.price }));
    const cartId = sizeOptions.length > 1 ? `${product.id}::option-${encodeURIComponent(selectedSize.unit)}` : product.id;
    const itemName = `${product.name} (${selectedSize.unit})`;
    const existing = cart.find((item) => item.id === cartId);
    const nextCart = existing
      ? cart.map((item) => item.id === cartId ? { ...item, quantity: item.quantity + 1, ...(product.randomColour ? { randomColour: true } : {}) } : item)
      : [...cart, { id: cartId, productId: product.id, name: itemName, price: selectedSize.price, quantity: 1, image: photoForGrocery(product) || product.icon, ...(product.randomColour ? { randomColour: true } : {}) }];
    window.localStorage.setItem(cartStorageKey, JSON.stringify(nextCart));
    window.dispatchEvent(new Event("chophub-cart-updated"));
    setCartCount(nextCart.reduce((total, item) => total + item.quantity, 0));
    setAddedProductId(product.id);
    window.setTimeout(() => setAddedProductId(null), 1600);
  };

  return (
    <main className="min-h-screen bg-amber-50 text-gray-900">
      <header className="border-b border-amber-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <Link href="/" className="text-xl font-extrabold text-green-800">ChopHub</Link>
          <Link href="/" className="text-sm font-semibold text-green-700 hover:text-green-900">Change section</Link>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">ChopHub Groceries</p>
          <h1 className="mt-3 text-4xl font-bold text-amber-950">Stock up for home</h1>
          <p className="mx-auto mt-3 max-w-2xl text-gray-700">Packaged groceries and household essentials delivered with your ChopHub order.</p>
        </div>
        <form onSubmit={(event) => event.preventDefault()} className="mx-auto mt-8 flex max-w-2xl gap-2 rounded-2xl border border-amber-100 bg-white p-2 shadow-sm">
          <label htmlFor="groceries-search" className="sr-only">Search groceries</label>
          <span className="flex items-center px-2 text-xl text-amber-700" aria-hidden="true">⌕</span>
          <input id="groceries-search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search groceries..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none" />
          <button type="submit" className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">Search</button>
        </form>
        <div className="mt-8">
          <button type="button" onClick={() => setShowCategories((open) => !open)} aria-expanded={showCategories} className="flex w-full items-center justify-between rounded-2xl border border-amber-100 bg-white px-4 py-3 text-left text-sm font-semibold text-amber-900 shadow-sm hover:bg-amber-50">
            <span>{selectedCategory === "All" ? "Browse grocery categories" : selectedSubcategory === "All" ? selectedCategory : `${selectedCategory} · ${selectedSubcategory}`}</span>
            <span aria-hidden="true">{showCategories ? "⌃" : "⌄"}</span>
          </button>
          {showCategories && <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-amber-100 bg-white p-3 shadow-sm sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => (
              <button key={category} type="button" onClick={() => { setSelectedCategory(category); setSelectedSubcategory("All"); }} className={`rounded-xl px-3 py-2 text-left text-sm font-semibold ${selectedCategory === category ? "bg-amber-600 text-white" : "text-amber-900 hover:bg-amber-50"}`}>
                {category}
              </button>
            ))}
            {selectedCategory !== "All" && subcategories.length > 1 && <div className="col-span-full flex flex-wrap gap-2 border-t border-amber-100 pt-3">{subcategories.map((subcategory) => <button key={subcategory} type="button" onClick={() => { setSelectedSubcategory(subcategory); setShowCategories(false); }} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${selectedSubcategory === subcategory ? "border-amber-600 bg-amber-600 text-white" : "border-amber-200 text-amber-900 hover:bg-amber-50"}`}>{subcategory === "All" ? `All ${selectedCategory}` : subcategory}</button>)}</div>}
          </div>}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => {
            const sizeOptions = product.variant_options.length ? product.variant_options.map((option) => ({ unit: option.name, price: option.price })) : getGrocerySizeOptions(product.name, product.pack, product.price);
            const selectedSize = sizeOptions.find((option) => option.unit === selectedSizes[product.id]) ?? sizeOptions.find((option) => option.unit === product.pack) ?? sizeOptions[0];
            return (
              <article key={product.id} className={`rounded-2xl border border-amber-100 bg-white p-4 shadow-sm ${product.available ? "" : "opacity-70"}`}>
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-amber-50 text-5xl sm:h-40">
                  {photoForGrocery(product)
                    ? <img src={photoForGrocery(product)!} alt={`${product.name} grocery photo`} loading="lazy" className="h-full w-full object-cover" />
                    : product.icon}
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-amber-700">{product.category}</p>
                {product.subcategory && <p className="mt-0.5 text-xs font-medium text-amber-600">{product.subcategory}</p>}
                <h2 className="mt-1 font-bold text-amber-950">{product.name}</h2>
                {sizeOptions.length > 1 ? (
                  <label className="mt-2 flex items-center justify-between gap-2 text-xs font-medium text-gray-600">
                    <span>{product.variant_options.length ? "Option" : "Size"}</span>
                    <select value={selectedSize.unit} onChange={(event) => setSelectedSizes((current) => ({ ...current, [product.id]: event.target.value }))} aria-label={`Choose size for ${product.name}`} className="rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-sm text-amber-950">
                      {sizeOptions.map((option) => <option key={option.unit} value={option.unit}>{option.unit}</option>)}
                    </select>
                  </label>
                ) : <p className="mt-1 text-xs text-gray-500">{product.pack}</p>}
                <p className="mt-2 text-sm text-gray-600">{product.description}</p>
                {!product.available && <p className="mt-2 text-xs font-semibold text-red-600">Currently unavailable</p>}
                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-800">₦{selectedSize.price.toLocaleString()}</span>
                  <button type="button" disabled={!product.available} onClick={() => addToCart(product, selectedSize)} className="rounded-full bg-amber-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500">
                    {product.available ? (addedProductId === product.id ? "Added ✓" : "Add") : "Unavailable"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <p className="text-sm text-gray-600">{cartCount > 0 ? `${cartCount} item${cartCount === 1 ? "" : "s"} added to your ChopHub cart.` : "Select products to add them to your ChopHub cart."}</p>
          <Link href="/cooked-food#cart" className="mt-4 inline-block rounded-full bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700">Continue to checkout</Link>
        </div>
      </section>
    </main>
  );
}
