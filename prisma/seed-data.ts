// Demo data for the seed script. Source: docs/design/06-assets-and-seed-plan.md.
// Product names are generic (no brands) and the fit lists are illustrative, not real compatibility data.

export type Category = "covers" | "lights" | "mats" | "phone_mounts"

export const DEMO_USER_PASSWORD = "Demo@1234"
export const DEMO_ADMIN_PASSWORD = "Admin@1234"

// Vehicles. The code is only used in this file to keep the fit lists short.
export const vehicles = [
  { id: 1, code: "V1", type: "car", brand: "Maruti Suzuki", model: "Swift", year: 2022 },
  { id: 2, code: "V2", type: "car", brand: "Maruti Suzuki", model: "Swift", year: 2019 },
  { id: 3, code: "V3", type: "car", brand: "Hyundai", model: "i20", year: 2021 },
  { id: 4, code: "V4", type: "car", brand: "Tata", model: "Nexon", year: 2022 },
  { id: 5, code: "V5", type: "car", brand: "Honda", model: "City", year: 2021 },
  { id: 6, code: "V6", type: "car", brand: "Mahindra", model: "Thar", year: 2022 },
  { id: 7, code: "V7", type: "car", brand: "Toyota", model: "Innova Crysta", year: 2020 },
  { id: 8, code: "V8", type: "car", brand: "Maruti Suzuki", model: "Baleno", year: 2022 },
  { id: 9, code: "B1", type: "bike", brand: "Bajaj", model: "Pulsar 150", year: 2021 },
  { id: 10, code: "B2", type: "bike", brand: "Honda", model: "Activa 6G", year: 2022 },
  { id: 11, code: "B3", type: "bike", brand: "Royal Enfield", model: "Classic 350", year: 2022 },
  { id: 12, code: "B4", type: "bike", brand: "TVS", model: "Apache RTR 160", year: 2021 },
  { id: 13, code: "B5", type: "bike", brand: "Hero", model: "Splendor Plus", year: 2022 },
  { id: 14, code: "B6", type: "bike", brand: "Yamaha", model: "FZ-S", year: 2021 },
] as const

const ALL_CARS = ["V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8"]
const ALL_BIKES = ["B1", "B2", "B3", "B4", "B5", "B6"]

export type SeedProduct = {
  id: number
  name: string
  category: Category
  price: number
  stock: number
  image: string // file under public/products/
  description: string
  universal?: boolean
  fits: string[] // vehicle codes; empty for universal products
}

export const products: SeedProduct[] = [
  // Covers
  { id: 1, name: "Swift Body Cover", category: "covers", price: 1499, stock: 25, image: "p01-swift-body-cover.jpg", fits: ["V1", "V2"],
    description: "Tailored water-resistant cover for the Maruti Suzuki Swift. Elastic hem and tie-down straps keep it in place on windy days. Folds into the included pouch." },
  { id: 2, name: "Hatchback Body Cover", category: "covers", price: 1299, stock: 40, image: "p02-hatchback-body-cover.jpg", fits: ["V1", "V2", "V3", "V8"],
    description: "Dust and UV protective cover sized for compact hatchbacks. Soft inner lining protects the paint. Includes a mirror pocket for a snug fit." },
  { id: 3, name: "SUV Body Cover", category: "covers", price: 1899, stock: 18, image: "p03-suv-body-cover.jpg", fits: ["V4", "V6", "V7"],
    description: "Heavy-duty cover for compact and full-size SUVs. Layered fabric sheds rain and blocks sunlight. Reinforced seams hold up to regular use." },
  { id: 4, name: "Sedan Body Cover", category: "covers", price: 1599, stock: 15, image: "p04-sedan-body-cover.jpg", fits: ["V5"],
    description: "Breathable cover cut for mid-size sedans. Stops dust, bird droppings and light rain from reaching the paint. Comes with a storage bag." },
  { id: 5, name: "Sport Bike Body Cover", category: "covers", price: 599, stock: 3, image: "p05-sport-bike-body-cover.jpg", fits: ["B1", "B4", "B6"],
    description: "Fitted cover for sporty 150 to 160 cc motorcycles. Water-resistant outer layer with a lock-loop at the wheel. Packs down small for travel." },
  { id: 6, name: "Scooter Body Cover (Activa)", category: "covers", price: 449, stock: 30, image: "p06-scooter-body-cover.jpg", fits: ["B2"],
    description: "Made for the Honda Activa 6G body shape. Protects the panels and seat from sun and dust. Light enough to put on in seconds." },
  { id: 7, name: "Cruiser Bike Cover (Classic 350)", category: "covers", price: 749, stock: 12, image: "p07-cruiser-bike-cover.jpg", fits: ["B3"],
    description: "Roomy cover for the Royal Enfield Classic 350 and similar cruisers. Thick fabric with a soft lining against scratches. Has vents to limit moisture build-up." },
  { id: 8, name: "Commuter Bike Cover", category: "covers", price: 549, stock: 35, image: "p08-commuter-bike-cover.jpg", fits: ["B1", "B5", "B6"],
    description: "Everyday cover for commuter motorcycles. Water-resistant and easy to fold. Elastic bottom edge keeps it from lifting in wind." },

  // Lights
  { id: 9, name: "LED Headlight Bulb (H4) for Bikes", category: "lights", price: 899, stock: 22, image: "p09-led-headlight-bulb-bike.jpg", fits: ["B1", "B3", "B4", "B5", "B6"],
    description: "Bright white H4 LED bulb for motorcycle headlights. Plug-in fitting with a built-in cooling fin. Gives a wider, clearer beam at night." },
  { id: 10, name: "LED Headlight Kit for Cars", category: "lights", price: 2499, stock: 14, image: "p10-led-headlight-kit-car.jpg", fits: ["V1", "V2", "V3", "V8"],
    description: "Pair of LED headlight bulbs with driver units for hatchbacks. Cool white light with a clean cut-off. Installation takes about twenty minutes." },
  { id: 11, name: "Fog Lamp Set (Swift)", category: "lights", price: 1699, stock: 2, image: "p11-fog-lamp-swift.jpg", fits: ["V1", "V2"],
    description: "Fog lamp pair shaped for the Swift front bumper. Yellow-tinted lens cuts glare in mist and rain. Wiring harness included." },
  { id: 12, name: "Fog Lamp Set (Nexon)", category: "lights", price: 1899, stock: 10, image: "p12-fog-lamp-nexon.jpg", fits: ["V4"],
    description: "Replacement fog lamps for the Tata Nexon. Sealed housing keeps water out. Plug-and-play connectors." },
  { id: 13, name: "LED Ambient Interior Strip Kit", category: "lights", price: 799, stock: 50, image: "p13-led-ambient-strip-kit.jpg", universal: true, fits: [],
    description: "Four flexible LED strips that light up the footwells and dashboard edge. Works with any car and runs from the cigarette lighter. Colour changes with the supplied remote." },
  { id: 14, name: "Flexible LED DRL Strip", category: "lights", price: 649, stock: 28, image: "p14-flexible-led-drl-strip.jpg", universal: true, fits: [],
    description: "Slim daytime-running light strip you can cut to length. Waterproof and self-adhesive. Fits cars and bikes alike." },
  { id: 15, name: "Bike Auxiliary Fog Light Pair", category: "lights", price: 1499, stock: 16, image: "p15-bike-auxiliary-fog-light.jpg", fits: ["B1", "B3", "B4", "B6"],
    description: "Compact auxiliary lights that bolt to the crash guard. Extra reach on dark roads and in fog. Handlebar switch included." },
  { id: 16, name: "LED Tail Light Bulb Set (Activa)", category: "lights", price: 349, stock: 0, image: "p16-led-tail-light-activa.jpg", fits: ["B2"],
    description: "Red LED tail light bulbs for the Honda Activa 6G. Brighter and longer lasting than the standard bulb. Direct replacement, no wiring changes." },

  // Mats
  { id: 17, name: "All-Weather Floor Mats (Swift 2022)", category: "mats", price: 1199, stock: 20, image: "p17-floor-mats-swift-2022.jpg", fits: ["V1"],
    description: "Moulded floor mats cut for the 2022 Swift. Raised edges hold water and mud. Anti-slip backing keeps them from sliding under the pedals." },
  { id: 18, name: "All-Weather Floor Mats (Swift 2019)", category: "mats", price: 1099, stock: 15, image: "p18-floor-mats-swift-2019.jpg", fits: ["V2"],
    description: "Moulded floor mats cut for the 2019 Swift. Easy to hose clean. Grip studs on the underside hold them in place." },
  { id: 19, name: "Floor Mats (i20)", category: "mats", price: 1249, stock: 12, image: "p19-floor-mats-i20.jpg", fits: ["V3"],
    description: "Full set of floor mats for the Hyundai i20. Hard-wearing rubber with a deep-grooved surface. Wipes clean in seconds." },
  { id: 20, name: "Floor Mats (Nexon)", category: "mats", price: 1399, stock: 14, image: "p20-floor-mats-nexon.jpg", fits: ["V4"],
    description: "Custom-fit mats for the Tata Nexon. Thick rubber protects the carpet below. Clips fit the original floor hooks." },
  { id: 21, name: "Floor Mats (City)", category: "mats", price: 1349, stock: 10, image: "p21-floor-mats-city.jpg", fits: ["V5"],
    description: "Floor mat set for the Honda City. Edge walls catch spills and dirt. Anti-slip backing." },
  { id: 22, name: "Floor Mats (Thar)", category: "mats", price: 1599, stock: 8, image: "p22-floor-mats-thar.jpg", fits: ["V6"],
    description: "Rugged mats for the Mahindra Thar, made for mud and water. Drains easily and rinses off in the open. Cut to the Thar footwell shape." },
  { id: 23, name: "7-Seater Floor Mats (Innova Crysta)", category: "mats", price: 2199, stock: 6, image: "p23-floor-mats-innova.jpg", fits: ["V7"],
    description: "Three-row mat set for the Toyota Innova Crysta. Covers the front, middle and rear rows. Heavy rubber with an anti-slip base." },
  { id: 24, name: "Anti-Slip Dashboard Mat", category: "mats", price: 299, stock: 60, image: "p24-anti-slip-dashboard-mat.jpg", universal: true, fits: [],
    description: "Sticky-surface pad that keeps phones, keys and coins from sliding on the dashboard. Trim it to size. Works in any car and leaves no residue." },
  { id: 33, name: "Scooter Foot Mat (Activa)", category: "mats", price: 599, stock: 22, image: "p33-scooter-foot-mat-activa.jpg", fits: ["B2"],
    description: "Foot mat for the Honda Activa 6G floorboard. Textured rubber for grip in wet weather. Fits without drilling." },

  // Phone mounts
  { id: 25, name: "Magnetic Phone Mount (adhesive plate)", category: "phone_mounts", price: 499, stock: 45, image: "p25-magnetic-phone-mount.jpg", universal: true, fits: [],
    description: "Strong magnet holder with a metal plate that sticks to your phone case. Mounts on a dashboard or panel with adhesive. One-hand attach and release." },
  { id: 26, name: "Universal Phone Gripper", category: "phone_mounts", price: 399, stock: 55, image: "p26-universal-phone-gripper.jpg", universal: true, fits: [],
    description: "Spring-loaded gripper that holds most phones. Adjustable arms and a flexible neck. Can be used on cars, bikes or a desk." },
  { id: 27, name: "Air-Vent Phone Mount for Cars", category: "phone_mounts", price: 749, stock: 30, image: "p27-air-vent-phone-mount.jpg", fits: ALL_CARS,
    description: "Clips onto the air-conditioning vent, so the phone sits at eye level. Rotates for portrait or landscape. Rubber pads protect the vent slats." },
  { id: 28, name: "Handlebar Phone Mount for Bikes", category: "phone_mounts", price: 449, stock: 40, image: "p28-handlebar-phone-mount.jpg", fits: ALL_BIKES,
    description: "Clamps onto the handlebar with a rubber strap. Holds phones up to 6.7 inches. Shock-absorbing grip for bumpy roads." },
  { id: 29, name: "Waterproof Bike Mount with USB Charger", category: "phone_mounts", price: 1299, stock: 18, image: "p29-waterproof-bike-mount-usb.jpg", fits: ["B1", "B3", "B4", "B6"],
    description: "Weather-sealed case that keeps the phone dry. Built-in USB port charges from the bike battery. Touch-through window for navigation." },
  { id: 30, name: "Scooter Phone Holder (Activa)", category: "phone_mounts", price: 379, stock: 20, image: "p30-scooter-phone-holder-activa.jpg", fits: ["B2"],
    description: "Phone holder that fixes to the Activa mirror stalk. Adjustable angle. Stays steady at city speeds." },
  { id: 31, name: "Wireless Charging Car Mount", category: "phone_mounts", price: 1799, stock: 4, image: "p31-wireless-charging-car-mount.jpg", fits: ["V1", "V2", "V3", "V4", "V5", "V8"],
    description: "Holds the phone and charges it wirelessly at the same time. Auto-clamping arms close when the phone touches the sensor. Plugs into the car socket." },
  { id: 32, name: "Mirror-Mount Phone Holder", category: "phone_mounts", price: 399, stock: 25, image: "p32-mirror-mount-phone-holder.jpg", fits: ["B2", "B5", "B6"],
    description: "Attaches to the mirror stalk of scooters and commuter bikes. Quick release and a tilt joint. Metal bracket with rubber padding." },
]

export const bundles = [
  { id: 1, name: "Swift Starter Pack", price: 2999, items: [1, 17, 27] },
  { id: 2, name: "Pulsar Ride Pack", price: 2199, items: [5, 28, 15] },
  { id: 3, name: "Universal Cabin Pack", price: 1299, items: [13, 25, 24] },
]

// Role comes from the table, never from the browser. Passwords are hashed by the seed script.
export const users = [
  { id: 1, name: "Rohan", email: "rohan@example.com", role: "user", garage: ["V1", "B1"] },
  { id: 2, name: "Meera", email: "meera.admin@example.com", role: "admin", garage: [] },
  { id: 3, name: "Anita", email: "anita@example.com", role: "user", garage: ["V3"] },
  { id: 4, name: "Vikram", email: "vikram@example.com", role: "user", garage: ["B1"] },
  { id: 5, name: "Sneha", email: "sneha@example.com", role: "user", garage: ["V1"] },
  // Extra buyers so every review has a matching order (see docs/design/06, section 5)
  { id: 6, name: "Karan", email: "karan@example.com", role: "user", garage: [] },
  { id: 7, name: "Divya", email: "divya@example.com", role: "user", garage: [] },
] as const

// Fictional addresses, one per buyer.
export const addresses: Record<number, { phone: string; address: string; city: string; pincode: string }> = {
  1: { phone: "9876500001", address: "12 Lake View Road, Indiranagar", city: "Bengaluru", pincode: "560038" },
  3: { phone: "9876500003", address: "45 Park Street, Sector 7", city: "Pune", pincode: "411001" },
  4: { phone: "9876500004", address: "8 Station Road, Andheri East", city: "Mumbai", pincode: "400069" },
  5: { phone: "9876500005", address: "22 Rose Avenue, Salt Lake", city: "Kolkata", pincode: "700091" },
  6: { phone: "9876500006", address: "301 Green Heights, Banjara Hills", city: "Hyderabad", pincode: "500034" },
  7: { phone: "9876500007", address: "17 Temple Lane, Adyar", city: "Chennai", pincode: "600020" },
}

export const INSTALLATION_FEE = 299
export const INSTALL_DAYS_AHEAD = 14

export type SeedOrder = {
  id: number
  userId: number
  status: "placed" | "shipped" | "delivered"
  daysAgo: number
  items: { productId: number; quantity: number }[]
  installation?: boolean
}

export const orders: SeedOrder[] = [
  { id: 1, userId: 3, status: "delivered", daysAgo: 40, items: [{ productId: 17, quantity: 1 }, { productId: 1, quantity: 1 }] },
  { id: 2, userId: 4, status: "delivered", daysAgo: 36, items: [{ productId: 17, quantity: 1 }, { productId: 28, quantity: 1 }] },
  { id: 3, userId: 5, status: "delivered", daysAgo: 32, items: [{ productId: 17, quantity: 1 }, { productId: 1, quantity: 1 }, { productId: 28, quantity: 1 }] },
  { id: 4, userId: 1, status: "delivered", daysAgo: 28, items: [{ productId: 28, quantity: 1 }] },
  { id: 5, userId: 1, status: "shipped", daysAgo: 4, items: [{ productId: 17, quantity: 1 }] },
  { id: 6, userId: 3, status: "placed", daysAgo: 1, items: [{ productId: 9, quantity: 1 }] },
  { id: 7, userId: 4, status: "placed", daysAgo: 2, items: [{ productId: 5, quantity: 1 }], installation: true },
  { id: 8, userId: 6, status: "delivered", daysAgo: 30, items: [{ productId: 17, quantity: 1 }, { productId: 1, quantity: 1 }, { productId: 9, quantity: 1 }] },
  { id: 9, userId: 7, status: "delivered", daysAgo: 26, items: [{ productId: 17, quantity: 1 }, { productId: 9, quantity: 1 }] },
]

export const reviews = [
  { id: 1, productId: 17, userId: 3, rating: 5, daysAgo: 30, text: "Perfect fit for my Swift. The edges catch all the mud and the mats stay put under the pedals." },
  { id: 2, productId: 17, userId: 4, rating: 4, daysAgo: 28, text: "Good quality rubber and easy to wash. Smells a little at first but it fades in a few days." },
  { id: 3, productId: 17, userId: 5, rating: 5, daysAgo: 24, text: "Fits like the original mats but sturdier. Worth the price." },
  { id: 4, productId: 17, userId: 6, rating: 3, daysAgo: 22, text: "Fit is fine, but the driver mat slid a little until I clipped it down. Does the job otherwise." },
  { id: 5, productId: 17, userId: 7, rating: 4, daysAgo: 18, text: "Solid mats. Delivery was quick and they look good in the car." },
  { id: 6, productId: 1, userId: 3, rating: 5, daysAgo: 30, text: "Snug fit and the water just runs off. Strap keeps it on in the wind." },
  { id: 7, productId: 1, userId: 5, rating: 4, daysAgo: 24, text: "Does what it should. A little tight to pull on when the car is dusty." },
  { id: 8, productId: 1, userId: 6, rating: 4, daysAgo: 20, text: "Good cover for the price. Folds up small." },
  { id: 9, productId: 28, userId: 4, rating: 4, daysAgo: 30, text: "Holds my phone firmly even on rough roads. Easy to fit on the handlebar." },
  { id: 10, productId: 28, userId: 5, rating: 5, daysAgo: 26, text: "Very secure grip and the strap is strong. Great for navigation on the bike." },
  { id: 11, productId: 9, userId: 6, rating: 4, daysAgo: 22, text: "Much brighter than the old bulb. Fitting took five minutes." },
  { id: 12, productId: 9, userId: 7, rating: 5, daysAgo: 18, text: "Wide, clear beam at night. Big improvement." },
]

// Cached AI-style summaries written by hand, so the demo works even if the AI key fails.
export const reviewSummaries = [
  {
    productId: 17,
    reviewCount: 5,
    summary: "Buyers like the fit and the easy-to-clean rubber, and say the edges hold mud and water well. A couple of people mention a slight smell at first and a driver mat that needed clipping down.",
    tags: ["Good fit", "Easy to clean", "Slight smell at first"],
  },
  {
    productId: 1,
    reviewCount: 3,
    summary: "Customers find the cover snug and water-resistant, and the strap helps in wind. One buyer found it a little tight to pull on over a dusty car.",
    tags: ["Snug fit", "Water-resistant", "Packs small"],
  },
]

export const coupons = [
  { id: 1, code: "WELCOME10", percentOff: 10, amountOff: null, minOrder: 999, expiresInDays: 365 },
  { id: 2, code: "GEAR200", percentOff: null, amountOff: 200, minOrder: 1500, expiresInDays: 365 },
  { id: 3, code: "EXPIRED50", percentOff: 50, amountOff: null, minOrder: 0, expiresInDays: -30 },
]

export { ALL_CARS, ALL_BIKES }
