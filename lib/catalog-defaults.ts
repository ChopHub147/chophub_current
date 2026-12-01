import { flourBakingProductSeeds, type GroceryProductSeed } from "@/lib/flour-baking-products";

export type GroceryCatalogProduct = {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  pack: string;
  price: number;
  description: string;
  icon: string;
  available: boolean;
  variant_options: Array<{ name: string; price: number }>;
  randomColour?: boolean;
};

const groceryProductSeeds: readonly GroceryProductSeed[] = [
  ["garri", "Garri", "Grains & Staples", "1 kg", 1800, "Crispy cassava flakes for drinks, soaking, and meals.", "🌾"],
  ["long-rice", "Long-grain rice", "Grains & Staples", "5 kg", 12500, "Everyday rice for family meals and special dishes.", "🍚"],
  ["ofada-rice", "Local Rice", "Grains & Staples", "1 kg", 4200, "Locally grown aromatic rice, perfect with traditional sauces.", "🍚"],
  ["abakaliki-rice", "Local Rice", "Grains & Staples", "5 kg", 11000, "Locally grown rice with a hearty texture for everyday meals.", "🍚"],
  ["basmati-rice", "Basmati rice", "Grains & Staples", "1 kg", 4500, "Fragrant long-grain rice for jollof, fried rice, and special meals.", "🍚"],
  ["brown-rice", "Local Rice", "Grains & Staples", "1 kg", 3500, "Whole-grain rice with a naturally nutty taste and texture.", "🍚"],
  ["parboiled-rice", "Parboiled rice", "Grains & Staples", "5 kg", 12000, "Firm, fluffy rice that works well for everyday cooking.", "🍚"],
  ["white-beans", "White beans", "Grains & Staples", "1 kg", 2800, "Clean, sorted beans for soups, stews, and bean dishes.", "🫘"],
  ["honey-beans", "Honey beans (Oloyin)", "Grains & Staples", "1 kg", 3200, "Naturally sweet beans ideal for porridge, moi moi, and akara.", "🫘"],
  ["yam", "Yam", "Grains & Staples", "1 tuber", 3500, "Fresh yam for pounded yam, boiled yam, fries, and other meals.", "🍠"],
  ["semolina", "Semolina", "Grains & Staples", "1 kg", 2800, "Smooth staple flour for preparing swallow and hearty meals.", "🥣"],
  ["wheat-meal", "Wheat meal", "Grains & Staples", "1 kg", 2500, "Wheat-based swallow option for traditional Nigerian soups.", "🥣"],
  ["oats", "Oats", "Grains & Staples", "500 g", 2800, "Easy-to-prepare oats for breakfast and healthy meals.", "🥣"],
  ["spaghetti", "Spaghetti", "Grains & Staples", "500 g", 1800, "Versatile pasta for quick family meals and side dishes.", "🍝"],
  ["macaroni", "Macaroni", "Grains & Staples", "500 g", 1800, "Short pasta ideal for quick meals, sauces, and salads.", "🍝"],
  ...flourBakingProductSeeds,
  ["vegetable-oil", "Vegetable oil", "Cooking Oils", "1 litre", 4200, "Everyday cooking oil for frying, stews, and sauces.", "🫗"],
  ["palm-oil", "Palm oil", "Cooking Oils", "1 litre", 3500, "Traditional red oil for soups, stews, and Nigerian dishes.", "🫗"],
  ["sunflower-oil", "Sunflower oil", "Cooking Oils", "1 litre", 5000, "Light cooking oil suitable for frying and everyday meals.", "🫗"],
  ["soybean-oil", "Soybean oil", "Cooking Oils", "1 litre", 4000, "Versatile cooking oil for frying and meal preparation.", "🫗"],
  ["canola-oil", "Canola oil", "Cooking Oils", "1 litre", 5500, "Mild-flavoured oil for cooking, frying, and baking.", "🫗"],
  ["coconut-oil", "Coconut oil", "Cooking Oils", "500 ml", 3500, "Aromatic oil for cooking, baking, and selected recipes.", "🥥"],
  ["olive-oil", "Olive oil", "Cooking Oils", "500 ml", 7000, "Premium oil for salads, cooking, marinades, and dressings.", "🫒"],
  ["sesame-oil", "Sesame oil", "Cooking Oils", "250 ml", 3500, "Fragrant oil that adds flavour to stir-fries and sauces.", "🫗"],
  ["tomato-paste", "Tomato paste", "Canned & Packaged", "400 g", 1800, "Rich tomato concentrate for stews, jollof, and sauces.", "🥫"],
  ["canned-tomatoes", "Canned tomatoes", "Canned & Packaged", "400 g", 2200, "Convenient tomatoes for sauces, soups, and stews.", "🥫"],
  ["baked-beans", "Baked beans", "Canned & Packaged", "400 g", 2000, "Ready-to-eat beans in a rich tomato sauce.", "🥫"],
  ["sweet-corn", "Canned sweet corn", "Canned & Packaged", "400 g", 1800, "Sweet corn for salads, rice dishes, and side meals.", "🌽"],
  ["canned-peas", "Canned peas", "Canned & Packaged", "400 g", 1800, "Tender peas for rice, sauces, salads, and side dishes.", "🫛"],
  ["sardines", "Sardines", "Canned & Packaged", "125 g", 2200, "Ready-to-eat canned fish for bread, rice, and quick meals.", "🐟"],
  ["canned-mackerel", "Canned mackerel", "Canned & Packaged", "155 g", 2500, "Convenient fish for stews, sauces, and quick meals.", "🐟"],
  ["tuna", "Tuna", "Canned & Packaged", "185 g", 3000, "Ready-to-use canned fish for sandwiches, salads, and meals.", "🐟"],
  ["coconut-milk", "Coconut milk", "Canned & Packaged", "400 ml", 2200, "Creamy coconut milk for sauces, curries, and desserts.", "🥥"],
  ["evaporated-milk", "Evaporated milk", "Canned & Packaged", "170 g", 1200, "Creamy canned milk for drinks, cooking, and desserts.", "🥛"],
  ["ketchup", "Tomato ketchup", "Canned & Packaged", "500 g", 2500, "Classic tomato sauce for snacks, fries, and meals.", "🍅"],
  ["mayonnaise", "Mayonnaise", "Canned & Packaged", "500 g", 3000, "Creamy spread for sandwiches, salads, and snacks.", "🥫"],
  ["maggi", "Maggi seasoning cubes", "Seasonings", "Pack", 1200, "Classic seasoning cubes for soups, stews, and everyday cooking.", "🧂"],
  ["knorr", "Knorr seasoning cubes", "Seasonings", "Pack", 1200, "Convenient seasoning for adding savoury flavour to meals.", "🧂"],
  ["curry", "Curry powder", "Seasonings", "100 g", 1000, "Aromatic spice blend for rice, chicken, stews, and sauces.", "🌿"],
  ["thyme", "Thyme", "Seasonings", "50 g", 800, "Fragrant herb for rice, meat, chicken, and stews.", "🌿"],
  ["bay-leaves", "Bay leaves", "Seasonings", "Pack", 700, "Aromatic leaves that add depth to rice, soups, and stews.", "🌿"],
  ["black-pepper", "Black pepper", "Seasonings", "50 g", 900, "Warm, peppery spice for meat, sauces, and everyday cooking.", "🌶️"],
  ["white-pepper", "White pepper", "Seasonings", "50 g", 900, "Mildly spicy seasoning for soups, sauces, and meat dishes.", "🌶️"],
  ["paprika", "Paprika", "Seasonings", "100 g", 1000, "Mild red spice that adds colour and flavour to meals.", "🌶️"],
  ["ginger-powder", "Ginger powder", "Seasonings", "100 g", 1000, "Warm, aromatic spice for cooking, baking, and drinks.", "🫚"],
  ["garlic-powder", "Garlic powder", "Seasonings", "100 g", 1000, "Convenient garlic seasoning for meat, sauces, and cooking.", "🧄"],
  ["cameroon-pepper", "Cameroon pepper", "Seasonings", "50 g", 900, "Hot, aromatic pepper for soups, stews, and traditional dishes.", "🌶️"],
  ["salt", "Salt", "Seasonings", "1 kg", 700, "Everyday kitchen essential for seasoning and cooking.", "🧂"],
  ["milo", "Milo", "Beverages", "500 g", 3500, "Chocolate malt drink powder for breakfast and hot drinks.", "🥤"],
  ["bournvita", "Bournvita", "Beverages", "500 g", 3500, "Malted chocolate drink mix for a rich breakfast beverage.", "🥤"],
  ["horlicks", "Horlicks", "Beverages", "500 g", 4500, "Malted drink mix for warm, comforting beverages.", "🥤"],
  ["tea", "Tea bags", "Beverages", "25 bags", 1800, "Convenient tea bags for a quick cup of tea.", "🍵"],
  ["coffee", "Coffee", "Beverages", "100 g", 2500, "Rich coffee for a quick morning or anytime drink.", "☕"],
  ["hot-chocolate", "Hot chocolate", "Beverages", "250 g", 2500, "Smooth chocolate drink mix for warm beverages.", "🍫"],
  ["powdered-milk", "Powdered milk", "Beverages", "500 g", 3500, "Convenient milk powder for tea, cereal, drinks, and cooking.", "🥛"],
  ["drinking-chocolate", "Drinking chocolate", "Beverages", "250 g", 2500, "Chocolate drink powder for a rich and comforting beverage.", "🍫"],
  ["fruit-juice", "Fruit juice", "Beverages", "1 litre", 2500, "Refreshing fruit drink for meals and everyday occasions.", "🧃"],
  ["malt-drink", "Malt drink", "Beverages", "330 ml", 900, "Refreshing malt beverage served chilled or with meals.", "🥤"],
  ["soft-drink", "Soft drink", "Beverages", "50 cl", 700, "Carbonated drink for meals, gatherings, and refreshments.", "🥤"],
  ["water", "Bottled water", "Beverages", "1.5 litre", 500, "Convenient drinking water for home and everyday use.", "💧"],
  ["gala", "Gala sausage roll", "Snacks", "1 pack", 800, "Convenient savoury snack filled with seasoned sausage.", "🌭"],
  ["chin-chin", "Chin chin", "Snacks", "500 g", 2500, "Crunchy Nigerian snack made from lightly sweetened dough.", "🍪"],
  ["plantain-chips", "Plantain chips", "Snacks", "100 g", 1000, "Crispy plantain slices for a tasty everyday snack.", "🍌"],
  ["potato-chips", "Potato chips", "Snacks", "100 g", 1000, "Crunchy potato snack perfect for quick bites.", "🍟"],
  ["biscuits", "Biscuits", "Snacks", "Pack", 1500, "Assorted crunchy biscuits for snacks and tea time.", "🍪"],
  ["crackers", "Crackers", "Snacks", "Pack", 1500, "Light, crispy crackers for quick snacks and spreads.", "🍘"],
  ["popcorn", "Popcorn", "Snacks", "100 g", 700, "Easy-to-prepare snack for movie nights and family time.", "🍿"],
  ["groundnuts", "Groundnuts", "Snacks", "250 g", 1500, "Crunchy roasted peanuts for a simple protein-rich snack.", "🥜"],
  ["cashews", "Cashew nuts", "Snacks", "250 g", 3500, "Crunchy nuts with a naturally rich and buttery flavour.", "🥜"],
  ["coconut-chips", "Coconut chips", "Snacks", "100 g", 1200, "Crisp coconut slices for a naturally sweet snack.", "🥥"],
  ["granola", "Granola", "Snacks", "500 g", 3500, "Crunchy oat-based mix for breakfast, yoghurt, and snacking.", "🥣"],
  ["baby-rice-cereal", "Baby rice cereal", "Baby Food", "300 g", 3500, "Packaged baby cereal; follow the age and preparation guidance on the label.", "🥣"],
  ["baby-multigrain-cereal", "Baby multigrain cereal", "Baby Food", "300 g", 3800, "Packaged multigrain baby cereal; follow the age and preparation guidance on the label.", "🥣"],
  ["baby-oat-cereal", "Baby oat cereal", "Baby Food", "300 g", 3200, "Packaged oat cereal for babies; follow the age and preparation guidance on the label.", "🥣"],
  ["apple-banana-puree", "Apple and banana baby puree", "Baby Food", "90 g pouch", 1500, "Fruit puree pouch; check the product label for age guidance and ingredients.", "🍎"],
  ["carrot-sweet-potato-puree", "Carrot and sweet potato puree", "Baby Food", "90 g pouch", 1500, "Vegetable puree pouch; check the product label for age guidance and ingredients.", "🥕"],
  ["baby-fruit-puree-jar", "Mixed fruit baby puree", "Baby Food", "125 g jar", 1800, "Ready-to-serve fruit puree; check the product label for age guidance and ingredients.", "🍐"],
  ["baby-puffs", "Baby snack puffs", "Baby Food", "50 g pack", 2200, "Packaged baby snack; follow the age and serving guidance on the label.", "🍼"],
  ["teething-biscuits", "Teething biscuits", "Baby Food", "100 g pack", 2500, "Packaged teething biscuits; follow the age and serving guidance on the label.", "🍪"],
  ["adult-dog-food", "Adult dog food", "Pet Food", "1 kg bag", 6500, "Packaged dog food; follow the feeding guide on the product label.", "🐕"],
  ["puppy-food", "Puppy food", "Pet Food", "1 kg bag", 7000, "Packaged puppy food; follow the feeding guide on the product label.", "🐶"],
  ["dry-cat-food", "Dry cat food", "Pet Food", "1 kg bag", 7500, "Packaged cat food; follow the feeding guide on the product label.", "🐈"],
  ["wet-cat-food", "Wet cat food", "Pet Food", "85 g pouch", 1500, "Single-serve wet cat food pouch; check the product label for feeding guidance.", "🐈"],
  ["wet-dog-food", "Wet dog food", "Pet Food", "400 g tin", 2500, "Packaged wet dog food; check the product label for feeding guidance.", "🐕"],
  ["dog-treats", "Dog treats", "Pet Food", "100 g pack", 2500, "Packaged dog treats; follow the serving guidance on the product label.", "🦴"],
  ["cat-treats", "Cat treats", "Pet Food", "60 g pack", 2000, "Packaged cat treats; follow the serving guidance on the product label.", "🐟"],
  ["fish-food-flakes", "Fish food flakes", "Pet Food", "50 g pack", 1800, "Packaged ornamental fish food; follow the feeding instructions on the label.", "🐠"],
  ["dishwashing-liquid", "Dishwashing liquid", "Household", "500 ml", 1800, "Cuts through grease and keeps dishes clean and fresh.", "🧼"],
  ["liquid-laundry-detergent", "Liquid laundry detergent", "Household", "1 litre", 3500, "Laundry aid that softens clothes, reduces static, and adds a fresh scent.", "🧴"],
  ["bar-soap", "Bar soap", "Household", "1 bar", 700, "Multipurpose soap for household washing and cleaning.", "🧼"],
  ["toilet-cleaner", "Toilet cleaner", "Household", "500 ml", 1800, "Cleaning solution for keeping toilets fresh and hygienic.", "🧴"],
  ["bleach", "Bleach", "Household", "1 litre", 1800, "Household bleach for cleaning, whitening, and disinfection.", "🧴"],
  ["disinfectant", "Disinfectant", "Household", "500 ml", 2200, "Helps clean household surfaces and maintain freshness.", "🧴"],
  ["floor-cleaner", "Floor cleaner", "Household", "1 litre", 2500, "Fresh-scented cleaner for everyday floor cleaning.", "🧴"],
  ["glass-cleaner", "Glass cleaner", "Household", "500 ml", 1800, "Helps remove dirt and marks from glass and mirrors.", "🧴"],
  ["kitchen-sponge", "Kitchen sponge", "Household", "Pack", 800, "Handy sponges for washing dishes and cleaning kitchen surfaces.", "🧽"],
  ["scouring-pad", "Scouring pad", "Household", "Pack", 700, "Durable cleaning pads for pots, pans, and tough surfaces.", "🧽"],
  ["aluminum-foil", "Aluminum foil", "Household", "10 m", 2500, "Useful for food storage, cooking, and covering dishes.", "📦"],
  ["cling-film", "Cling film", "Household", "30 m", 2500, "Convenient wrap for keeping food fresh and covered.", "📦"],
  ["storage-bags", "Food storage bags", "Household", "Pack", 1500, "Handy bags for storing snacks, ingredients, and leftovers.", "🛍️"],
  ["garbage-bags", "Garbage bags", "Household", "Pack", 1800, "Strong disposable bags for everyday household waste.", "🛍️"],
  ["paper-towels", "Paper towels", "Household", "Roll", 1800, "Absorbent towels for kitchen spills and everyday cleaning.", "🧻"],
  ["toilet-tissue", "Toilet tissue", "Household", "4 rolls", 2500, "Soft everyday tissue for household bathroom use.", "🧻"],
  ["facial-tissues", "Facial tissues", "Household", "Box", 1500, "Soft tissues for everyday personal and household use.", "🧻"],
  ["mosquito-coils", "Mosquito coils", "Household", "Pack", 1000, "Convenient household mosquito protection for outdoor and indoor use.", "🌀"],
  ["air-freshener", "Air freshener", "Household", "300 ml", 1800, "Helps keep rooms smelling fresh and pleasant.", "🌿"],
  ["laundry-pegs", "Laundry pegs", "Household", "Pack", 900, "Reusable pegs for hanging and drying clothes.", "📌"],
  ["bic-j6maxi-lighter", "BIC Maxi J6 lighter", "Household", "1 piece", 1000, "Colour is selected at random for each piece; customers cannot choose the colour.", "/bic_j6maxi.webp"],
];

export const groceryCatalogProducts: GroceryCatalogProduct[] = [
  ...groceryProductSeeds.map(([id, name, category, pack, price, description, icon]) => ({
    id: `foodstuff-${id}`,
    name,
    category,
    subcategory: "",
    pack,
    price,
    description,
    icon,
    available: true,
    variant_options: [],
    ...(id === "bic-j6maxi-lighter" ? { randomColour: true } : {}),
  })),
  {
    id: "foodstuff-ensure",
    name: "Ensure",
    category: "Beverages",
    subcategory: "",
    pack: "Various sizes",
    price: 0,
    description: "American brand of complete, balanced nutrition drinks, meal replacements, and powders, owned by Abbott Laboratories.",
    icon: "🥤",
    available: false,
    variant_options: [],
  },
];

export type FreshCatalogProduct = {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  unit: string;
  price: number;
  description: string;
  icon: string;
  stock: "In stock" | "Limited" | "Unavailable";
  variant_options?: Array<{ name: string; price: number }>;
};

export const freshFoodCatalogProducts: FreshCatalogProduct[] = [
  { id: "fresh-bananas", name: "Bananas", category: "Fruits", unit: "1 bunch", price: 2500, description: "Ripe, sweet bananas for home or office.", icon: "🍌", stock: "In stock" },
  { id: "fresh-oranges", name: "Oranges", category: "Fruits", unit: "1 dozen", price: 3500, description: "Juicy seasonal oranges.", icon: "🍊", stock: "In stock" },
  { id: "fresh-pawpaw", name: "Pawpaw", category: "Fruits", unit: "1 piece", price: 2500, description: "Fresh ripe pawpaw selected for you.", icon: "🥭", stock: "Limited" },
  { id: "fresh-mango", name: "Mango", category: "Fruits", unit: "1 kg", price: 2200, description: "Sweet, juicy seasonal tropical fruit, best fresh or blended.", icon: "🥭", stock: "In stock" },
  { id: "fresh-pineapple", name: "Pineapple", category: "Fruits", unit: "1 piece", price: 2000, description: "Sweet-tart tropical fruit, great fresh or for juice.", icon: "🍍", stock: "In stock" },
  { id: "fresh-watermelon", name: "Watermelon", category: "Fruits", unit: "1 piece", price: 3500, description: "Large, juicy, hydrating fruit popular in the hot season.", icon: "🍉", stock: "In stock" },
  { id: "fresh-agbalumo", name: "African Star Apple (Agbalumo / Udara)", category: "Fruits", unit: "1 basket", price: 2500, description: "Seasonal orange-skinned fruit with sweet-tart pulp and chewy skin.", icon: "🟠", stock: "In stock" },
  { id: "fresh-ube", name: "African Pear (Ube)", category: "Fruits", unit: "1 basket", price: 2800, description: "Soft, oily fruit usually softened in hot water or roasted before eating.", icon: "🟤", stock: "In stock" },
  { id: "fresh-guava", name: "Guava", category: "Fruits", unit: "1 kg", price: 2000, description: "Fragrant, slightly grainy fruit with pink or white flesh, rich in vitamin C.", icon: "🍈", stock: "In stock" },
  { id: "fresh-soursop", name: "Soursop", category: "Fruits", unit: "1 piece", price: 3000, description: "Large, spiky green fruit with creamy, tangy-sweet flesh, great for juices and smoothies.", icon: "🥝", stock: "In stock" },
  { id: "fresh-coconut", name: "Coconut", category: "Fruits", unit: "1 piece", price: 1500, description: "Hard-shelled tropical fruit with refreshing water and rich white flesh.", icon: "🥥", stock: "In stock" },
  { id: "fresh-icheku", name: "Velvet Tamarind (Icheku / Awin)", category: "Fruits", unit: "1 pack", price: 1000, description: "Small, dark, sticky-sweet fruit sold in packs; a popular snack.", icon: "🟤", stock: "In stock" },
  { id: "fresh-tigernut", name: "Tiger Nut (Aya / Ofio)", category: "Fruits", unit: "1 pack", price: 1200, description: "Small, chewy, nut-like tuber with a sweet taste, popular for snacks and drinks.", icon: "🌰", stock: "In stock" },
  { id: "fresh-cashew-apple", name: "Cashew Apple", category: "Fruits", unit: "1 pack", price: 1500, description: "Juicy, tart-sweet fruit attached to the cashew nut; highly seasonal.", icon: "🍎", stock: "In stock" },
  { id: "fresh-lime", name: "Lime", category: "Fruits", unit: "1 pack", price: 1000, description: "Small, very sour citrus used for drinks, seasoning, and freshness.", icon: "🍋", stock: "In stock" },
  { id: "fresh-tangerine", name: "Tangerine / Mandarin", category: "Fruits", unit: "1 dozen", price: 3000, description: "Easy-to-peel sweet citrus, often preferred over regular oranges.", icon: "🍊", stock: "In stock" },
  { id: "fresh-grapefruit", name: "Grapefruit", category: "Fruits", unit: "1 kg", price: 2500, description: "Larger citrus with a bittersweet taste, available in white and red varieties.", icon: "🍊", stock: "In stock" },
  { id: "fresh-avocado", name: "Avocado", category: "Fruits", unit: "1 kg", price: 3000, description: "Creamy, nutrient-dense fruit (also called \"pear\"), popular for smoothies and spreads.", icon: "🥑", stock: "In stock" },
  { id: "fresh-breadfruit", name: "Breadfruit", category: "Fruits", unit: "1 piece", price: 2500, description: "Large, starchy fruit usually cooked; more common in certain regions.", icon: "🟤", stock: "In stock" },
  { id: "fresh-apple", name: "Apple (Red / Green)", category: "Fruits", unit: "1 kg", price: 3500, description: "Crisp, imported fruit available in most urban markets and stores.", icon: "🍎", stock: "In stock" },
  { id: "fresh-grapes", name: "Grapes", category: "Fruits", unit: "1 pack", price: 4000, description: "Sweet or slightly tart clusters, usually imported and sold in packs.", icon: "🍇", stock: "In stock" },
  { id: "fresh-strawberry", name: "Strawberry", category: "Fruits", unit: "1 pack", price: 3500, description: "Soft, sweet red berries sold in small packs (mostly imported or greenhouse-grown).", icon: "🍓", stock: "In stock" },
  { id: "fresh-kiwi", name: "Kiwi", category: "Fruits", unit: "1 pack", price: 3000, description: "Fuzzy-skinned fruit with bright green, tangy flesh.", icon: "🥝", stock: "In stock" },
  { id: "fresh-pomegranate", name: "Pomegranate", category: "Fruits", unit: "1 piece", price: 4500, description: "Seedy fruit with juicy, sweet-tart arils; often sold as a premium item.", icon: "🟣", stock: "In stock" },
  { id: "fresh-lemon", name: "Lemon", category: "Fruits", unit: "1 pack", price: 2000, description: "Sour citrus, usually imported; used mainly for drinks and cooking.", icon: "🍋", stock: "In stock" },
  { id: "fresh-plum", name: "Plum", category: "Fruits", unit: "1 pack", price: 3500, description: "Soft, sweet stone fruit available seasonally in better markets.", icon: "🟣", stock: "In stock" },
  { id: "fresh-tomatoes", name: "Tomatoes", category: "Tomatoes", unit: "1 kg", price: 3500, description: "Fresh tomatoes for sauces, stews, and salads.", icon: "🍅", stock: "In stock" },
  { id: "fresh-cherry-tomatoes", name: "Cherry Tomatoes", category: "Tomatoes", unit: "1 pack", price: 2500, description: "Small, sweet tomatoes for salads and snacking.", icon: "🍅", stock: "In stock" },
  { id: "fresh-onions", name: "Onions", category: "Onions & Aromatics", unit: "1 kg", price: 2800, description: "Crisp onions for everyday cooking.", icon: "🧅", stock: "In stock" },
  { id: "fresh-red-onion", name: "Red Onion", category: "Onions & Aromatics", unit: "1 kg", price: 3000, description: "Sharp, colourful onion for salads and stews.", icon: "🧅", stock: "In stock" },
  { id: "fresh-spring-onion", name: "Spring Onion", category: "Onions & Aromatics", unit: "1 bunch", price: 800, description: "Mild, fresh onion greens for garnish and stir-fry.", icon: "🧅", stock: "In stock" },
  { id: "fresh-shallots", name: "Shallots", category: "Onions & Aromatics", unit: "1 pack", price: 1500, description: "Small, mild onions with a delicate flavour.", icon: "🧅", stock: "In stock" },
  { id: "fresh-ginger", name: "Fresh Ginger", category: "Onions & Aromatics", unit: "1 kg", price: 2000, description: "Aromatic root for seasoning, drinks, and cooking.", icon: "🫚", stock: "In stock" },
  { id: "fresh-garlic", name: "Fresh Garlic", category: "Onions & Aromatics", unit: "1 kg", price: 2500, description: "Everyday aromatic used in most Nigerian dishes.", icon: "🧄", stock: "In stock" },
  { id: "fresh-ugu", name: "Ugu Leaves (Ugwu)", category: "Nigerian Local Greens", unit: "1 bunch", price: 1200, description: "Fresh fluted pumpkin leaves for soups.", icon: "🌿", stock: "In stock" },
  { id: "fresh-waterleaf", name: "Waterleaf", category: "Nigerian Local Greens", unit: "1 bunch", price: 1000, description: "Soft, leafy green used in soups and stews.", icon: "🌿", stock: "In stock" },
  { id: "fresh-bitterleaf", name: "Bitter Leaf", category: "Nigerian Local Greens", unit: "1 bunch", price: 1200, description: "Traditional bitter leaf, washed or unwashed, for soup.", icon: "🌿", stock: "In stock" },
  { id: "fresh-ewedu", name: "Ewedu", category: "Nigerian Local Greens", unit: "1 bunch", price: 1000, description: "Jute leaves for the classic ewedu soup.", icon: "🌿", stock: "In stock" },
  { id: "fresh-uziza", name: "Uziza Leaves", category: "Nigerian Local Greens", unit: "1 bunch", price: 1000, description: "Peppery leaves used to season soups.", icon: "🌿", stock: "In stock" },
  { id: "fresh-oha-leaves", name: "Oha Leaves", category: "Nigerian Local Greens", unit: "1 bunch", price: 1500, description: "Traditional leaves for Oha soup.", icon: "🌿", stock: "In stock" },
  { id: "fresh-afang-leaves", name: "Afang Leaves", category: "Nigerian Local Greens", unit: "1 bunch", price: 2000, description: "Shredded afang leaves for Afang soup.", icon: "🌿", stock: "In stock" },
  { id: "fresh-plantain", name: "Ripe Plantain", category: "Plantain & Cooking Banana", unit: "1 kg", price: 3000, description: "Sweet ripe plantain for frying and cooking.", icon: "🍌", stock: "In stock" },
  { id: "fresh-unripe-plantain", name: "Unripe Plantain", category: "Plantain & Cooking Banana", unit: "1 kg", price: 2800, description: "Firm, green plantain for boiling and porridge.", icon: "🍌", stock: "In stock" },
  { id: "fresh-cooking-banana", name: "Cooking Banana", category: "Plantain & Cooking Banana", unit: "1 kg", price: 2000, description: "Starchy banana variety used for cooking.", icon: "🍌", stock: "In stock" },
  { id: "fresh-carrot", name: "Carrots", category: "Roots & Tubers", unit: "1 kg", price: 1500, description: "Crisp, sweet carrots for cooking and salads.", icon: "🥕", stock: "In stock" },
  { id: "fresh-beetroot", name: "Beetroot", category: "Roots & Tubers", unit: "1 kg", price: 2000, description: "Earthy root vegetable for salads and juice.", icon: "🥔", stock: "In stock" },
  { id: "fresh-radish", name: "Radish", category: "Roots & Tubers", unit: "1 kg", price: 1500, description: "Crunchy, peppery root for salads.", icon: "🥔", stock: "In stock" },
  { id: "fresh-turnip", name: "Turnip", category: "Roots & Tubers", unit: "1 kg", price: 1500, description: "Mild root vegetable for soups and stews.", icon: "🥔", stock: "In stock" },
  { id: "fresh-sweet-potato", name: "Sweet Potato", category: "Roots & Tubers", unit: "1 kg", price: 1800, description: "Naturally sweet tuber, boiled, fried, or roasted.", icon: "🍠", stock: "In stock" },
  { id: "fresh-green-cabbage", name: "Green Cabbage", category: "Leafy Greens", unit: "1 piece", price: 1200, description: "Crisp cabbage for salads, stir-fry, and stews.", icon: "🥬", stock: "In stock" },
  { id: "fresh-red-cabbage", name: "Red Cabbage", category: "Leafy Greens", unit: "1 piece", price: 1500, description: "Colourful cabbage for salads and slaw.", icon: "🥬", stock: "In stock" },
  { id: "fresh-spinach", name: "Spinach", category: "Leafy Greens", unit: "1 bunch", price: 1200, description: "Tender spinach leaves for soups and side dishes.", icon: "🥬", stock: "In stock" },
  { id: "fresh-green-bell-pepper", name: "Green Bell Pepper", category: "Peppers", unit: "1 kg", price: 2000, description: "Mild, crisp pepper for stews and stir-fry.", icon: "🫑", stock: "In stock" },
  { id: "fresh-red-bell-pepper", name: "Red Bell Pepper", category: "Peppers", unit: "1 kg", price: 2500, description: "Sweet, colourful pepper for sauces and stews.", icon: "🫑", stock: "In stock" },
  { id: "fresh-yellow-bell-pepper", name: "Yellow Bell Pepper", category: "Peppers", unit: "1 kg", price: 2500, description: "Bright, sweet pepper for cooking and salads.", icon: "🫑", stock: "In stock" },
  { id: "fresh-scotch-bonnet", name: "Scotch Bonnet (Ata Rodo)", category: "Peppers", unit: "1 kg", price: 3000, description: "Hot pepper essential for Nigerian stews and sauces.", icon: "🌶️", stock: "In stock" },
  { id: "fresh-chili-pepper", name: "Fresh Chili Pepper", category: "Peppers", unit: "1 kg", price: 2500, description: "Small, spicy peppers for seasoning.", icon: "🌶️", stock: "In stock" },
  { id: "fresh-tatashe", name: "Tatashe", category: "Peppers", unit: "1 kg", price: 2500, description: "Sweet red pepper used as the base for stews.", icon: "🌶️", stock: "In stock" },
  { id: "fresh-cucumber", name: "Cucumber", category: "Salad Vegetables", unit: "1 kg", price: 1500, description: "Cool, crisp cucumber for salads and snacking.", icon: "🥒", stock: "In stock" },
  { id: "fresh-lettuce", name: "Lettuce", category: "Salad Vegetables", unit: "1 piece", price: 1500, description: "Fresh, crisp lettuce for salads and sandwiches.", icon: "🥬", stock: "In stock" },
  { id: "fresh-garden-egg", name: "Garden Egg (Eggplant)", category: "Fresh Vegetables", unit: "1 kg", price: 1800, description: "Traditional garden egg for snacking or sauce.", icon: "🍆", stock: "In stock" },
  { id: "fresh-okra", name: "Okra", category: "Fresh Vegetables", unit: "1 kg", price: 2000, description: "Fresh okra for soups and stews.", icon: "🫛", stock: "In stock" },
  { id: "fresh-green-beans", name: "Green Beans", category: "Fresh Vegetables", unit: "1 kg", price: 2000, description: "Crisp green beans for stir-fry and sides.", icon: "🫛", stock: "In stock" },
  { id: "fresh-peas", name: "Peas", category: "Fresh Vegetables", unit: "1 kg", price: 2500, description: "Sweet, tender peas for rice and stews.", icon: "🫛", stock: "In stock" },
  { id: "fresh-zucchini", name: "Zucchini", category: "Fresh Vegetables", unit: "1 kg", price: 2500, description: "Mild summer squash for grilling and stews.", icon: "🥒", stock: "In stock" },
  { id: "fresh-broccoli", name: "Broccoli", category: "Fresh Vegetables", unit: "1 kg", price: 3000, description: "Nutrient-rich vegetable for steaming and stir-fry.", icon: "🥦", stock: "In stock" },
  { id: "fresh-cauliflower", name: "Cauliflower", category: "Fresh Vegetables", unit: "1 piece", price: 2500, description: "Versatile vegetable for rice, soups, and roasting.", icon: "🥦", stock: "In stock" },
  { id: "fresh-sweet-corn", name: "Sweet Corn", category: "Fresh Vegetables", unit: "1 pack", price: 1500, description: "Sweet corn for boiling, roasting, or salads.", icon: "🌽", stock: "In stock" },
  { id: "fresh-parsley", name: "Parsley", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Fresh herb for garnish and seasoning.", icon: "🌿", stock: "In stock" },
  { id: "fresh-coriander", name: "Coriander / Cilantro", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Fragrant herb for garnish and sauces.", icon: "🌿", stock: "In stock" },
  { id: "fresh-mint", name: "Mint", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Refreshing herb for drinks and garnish.", icon: "🌿", stock: "In stock" },
  { id: "fresh-basil", name: "Basil", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Aromatic herb for cooking and garnish.", icon: "🌿", stock: "In stock" },
  { id: "fresh-rosemary", name: "Rosemary", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Fragrant herb for roasts and seasoning.", icon: "🌿", stock: "In stock" },
  { id: "fresh-celery", name: "Celery", category: "Fresh Herbs", unit: "1 bunch", price: 1200, description: "Crisp stalks for soups, juice, and seasoning.", icon: "🌿", stock: "In stock" },
  { id: "fresh-scent-leaf", name: "Scent Leaf", category: "Fresh Herbs", unit: "1 bunch", price: 1000, description: "Aromatic Nigerian herb used in soups and pepper soup.", icon: "🌿", stock: "In stock" },
  { id: "fresh-chicken", name: "Chicken", category: "Meat & Poultry", unit: "1 kg", price: 6500, description: "Cleaned chicken prepared for cooking.", icon: "🍗", stock: "Limited" },
  { id: "fresh-beef", name: "Beef", category: "Meat & Poultry", unit: "1 kg", price: 8500, description: "Fresh beef cuts for soups and stews.", icon: "🥩", stock: "In stock" },
  { id: "fresh-catfish", name: "Catfish", category: "Fish & Seafood", unit: "1 kg", price: 7500, description: "Fresh catfish cleaned to order.", icon: "🐟", stock: "In stock" },
  { id: "fresh-mackerel", name: "Mackerel", category: "Fish & Seafood", unit: "1 kg", price: 6500, description: "Fresh or frozen mackerel for family meals.", icon: "🐠", stock: "Limited" },
  { id: "fresh-prawns", name: "Prawns", category: "Fish & Seafood", unit: "1 kg", price: 10000, description: "Fresh prawns for soups, stews, and seafood dishes.", icon: "🦐", stock: "In stock" },
  { id: "fresh-crabs", name: "Crabs", category: "Fish & Seafood", unit: "1 kg", price: 10000, description: "Fresh crabs for soups, stews, and seafood dishes.", icon: "🦀", stock: "In stock" },
  { id: "fresh-snails", name: "Fresh snails", category: "Fish & Seafood", unit: "by weight", price: 0, description: "Fresh snails for soups and other seafood dishes.", icon: "🐌", stock: "Unavailable" },
  { id: "fresh-eggs", name: "Chicken eggs", category: "Eggs & Dairy", unit: "1 crate", price: 5500, description: "Fresh eggs for breakfast and baking.", icon: "🥚", stock: "In stock" },
];

export function mergeCatalogProducts<T extends { id: string; name: string }>(defaults: readonly T[], persisted: readonly T[], removed: readonly Pick<T, "id" | "name">[] = []): T[] {
  const removedIds = new Set(removed.map((product) => product.id));
  const removedNames = new Set(removed.map((product) => product.name.trim().toLowerCase() || product.id));
  const productsByName = new Map(defaults
    .filter((product) => !removedIds.has(product.id) && !removedNames.has(product.name.trim().toLowerCase() || product.id))
    .map((product) => [product.name.trim().toLowerCase() || product.id, product]));
  for (const product of persisted) {
    const key = product.name.trim().toLowerCase() || product.id;
    for (const [existingKey, existingProduct] of productsByName) {
      if (existingKey === key || existingProduct.id === product.id) productsByName.delete(existingKey);
    }
    productsByName.set(key, product);
  }
  return [...productsByName.values()];
}