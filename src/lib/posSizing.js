/**
 * Sizes of the till's product cards, category tiles and cart rows (Settings → Products and
 * Settings → Cart). The menu, the cart and the live preview in Settings all read these, so the
 * preview shows exactly what the till will show.
 *
 * "standard" is how the till looked before these settings existed, so a till that never changes
 * them looks the same. Class names are written out in full (not built from pieces) so Tailwind
 * keeps them, and sizes are in rem so they follow Content scale.
 */

export const PRODUCT_CARD_SIZES = {
  small: {
    label: 'Small',
    grid: 'grid-cols-[repeat(auto-fill,minmax(7.25rem,1fr))]',
    image: 'w-8 h-8 sm:w-9 sm:h-9',
    price: 'text-xs sm:text-sm',
  },
  standard: {
    label: 'Standard',
    grid: 'grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]',
    image: 'w-10 h-10 sm:w-12 sm:h-12',
    price: 'text-sm sm:text-base',
  },
  large: {
    label: 'Large',
    grid: 'grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]',
    image: 'w-12 h-12 sm:w-16 sm:h-16',
    price: 'text-base sm:text-lg',
  },
  'extra-large': {
    label: 'Extra large',
    grid: 'grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))]',
    image: 'w-16 h-16 sm:w-20 sm:h-20',
    price: 'text-lg sm:text-xl',
  },
};

// Space between cards and between category tiles
export const CARD_GAPS = {
  tight: { label: 'Tight', products: 'gap-1', categories: 'gap-1 sm:gap-1.5' },
  standard: { label: 'Standard', products: 'gap-2', categories: 'gap-1.5 sm:gap-3' },
  roomy: { label: 'Roomy', products: 'gap-3 sm:gap-4', categories: 'gap-3 sm:gap-4' },
};

export const CATEGORY_TILE_SIZES = {
  small: {
    label: 'Small',
    grid: 'grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]',
    tile: 'h-16 sm:h-20',
    text: 'text-[0.68rem] sm:text-xs',
    icon: 'w-5 h-5 sm:w-6 sm:h-6',
  },
  standard: {
    label: 'Standard',
    grid: 'grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]',
    tile: 'h-20 sm:h-28',
    text: 'text-sm sm:text-base',
    icon: 'w-6 h-6 sm:w-8 sm:h-8',
  },
  large: {
    label: 'Large',
    grid: 'grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]',
    tile: 'h-24 sm:h-32',
    text: 'text-base sm:text-lg',
    icon: 'w-8 h-8 sm:w-10 sm:h-10',
  },
};

// Product name sizes on the cards (Settings → Products → Product name size)
export const PRODUCT_NAME_SIZES = {
  small: 'text-[0.62rem] sm:text-[0.68rem]',
  standard: 'text-[0.72rem] sm:text-xs',
  large: 'text-sm sm:text-base',
  'extra-large': 'text-base sm:text-lg',
};

// Rows in the cart (Settings → Cart → Row size)
export const CART_ROW_SIZES = {
  compact: { label: 'Compact', row: 'py-1', name: 'text-xs', number: 'text-xs sm:text-sm', price: 'text-xs sm:text-sm' },
  standard: { label: 'Standard', row: 'py-2', name: 'text-xs sm:text-sm', number: 'text-xs sm:text-sm', price: 'text-sm sm:text-base' },
  large: { label: 'Large', row: 'py-3', name: 'text-sm sm:text-base', number: 'text-sm sm:text-base', price: 'text-base sm:text-lg' },
};

const pick = (table, key) => table[key] || table.standard;

/** Everything the menu and the cart need from the settings, with standard for anything unset. */
export const posSizing = (settings) => {
  const layout = settings?.layout || {};
  return {
    card: pick(PRODUCT_CARD_SIZES, layout.productCardSize),
    gap: pick(CARD_GAPS, layout.productCardGap),
    category: pick(CATEGORY_TILE_SIZES, layout.categoryTileSize),
    name: PRODUCT_NAME_SIZES[layout.productCardTextSize] || PRODUCT_NAME_SIZES.standard,
    cartRow: pick(CART_ROW_SIZES, layout.cartRowSize),
    showImages: layout.showProductImages !== false,
  };
};
