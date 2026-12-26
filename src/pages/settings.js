/**
 * Settings Page
 *
 * This till's screen and till setup: text and content size, product cards, category tiles and
 * cart rows, the payment screen, till cash controls, the sidebar, receipts and the sign-in screen.
 *
 * Laid out for a touch till: a menu of sections (down the side on a wide screen), switches and
 * rows of buttons instead of check boxes and drop-downs, a live preview of the product cards, and
 * a bar at the top that says when there are unsaved changes. Saving works as before: on this
 * computer first, then (outside the desktop app) for the store.
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faBoxes,
  faCashRegister,
  faChevronRight,
  faClock,
  faCoins,
  faDisplay,
  faFloppyDisk,
  faGripHorizontal,
  faImage,
  faMapMarkerAlt,
  faMoneyBillWave,
  faPiggyBank,
  faPrint,
  faReceipt,
  faRotateLeft,
  faShoppingCart,
  faSignOutAlt,
  faSlidersH,
  faSync,
  faTableCellsLarge,
  faUserClock,
} from '@fortawesome/free-solid-svg-icons';
import {
  getUiSettings,
  saveUiSettings,
  defaultUiSettings,
  uiSettingsAreLocal,
} from '@/src/lib/uiSettings';
import { posSizing, PRODUCT_CARD_SIZES, CARD_GAPS, CATEGORY_TILE_SIZES, CART_ROW_SIZES } from '@/src/lib/posSizing';
import { useStaff } from '@/src/context/StaffContext';
import { showConfirm } from '@/src/components/common/ConfirmDialog';
import { showToast } from '@/src/components/common/Toast';
import {
  ChipToggle,
  SaveState,
  Segmented,
  SettingRow,
  SettingsSection,
  Stepper,
  ToggleRow,
} from '@/src/components/settings/SettingsControls';

const DENSITY_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
];

const WIDTH_OPTIONS = [
  { value: 'compact', label: 'Narrow' },
  { value: 'standard', label: 'Standard' },
  { value: 'wide', label: 'Wide' },
];

const SCALE_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
];

const RADIUS_OPTIONS = [
  { value: 'none', label: 'Square' },
  { value: 'small', label: 'Slight' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Round' },
];

const NAME_SIZE_OPTIONS = [
  { value: 'small', label: 'Small' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
  { value: 'extra-large', label: 'Extra large' },
];

const PREVIEW_SIZE_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
  { value: 'extra-large', label: 'Extra large' },
];

const optionsOf = (table) => Object.entries(table).map(([value, entry]) => ({ value, label: entry.label }));

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000, 50000];

const CART_BUTTONS = [
  { key: 'print', label: 'Print', desc: 'Print the current order' },
  { key: 'pettyCash', label: 'Petty Cash', desc: 'Record petty cash taken from the till' },
  { key: 'adjust', label: 'Adjust Float', desc: 'Add or remove cash from the till' },
  { key: 'delete', label: 'Delete', desc: 'Clear the current cart' },
  { key: 'hold', label: 'Hold', desc: 'Hold the order for later' },
  { key: 'pay', label: 'Pay', desc: 'Go to payment' },
];

const SECTIONS = [
  { id: 'screen', label: 'Screen & text', icon: faDisplay },
  { id: 'products', label: 'Products', icon: faTableCellsLarge },
  { id: 'cart', label: 'Cart', icon: faShoppingCart },
  { id: 'payment', label: 'Payment', icon: faMoneyBillWave },
  { id: 'till', label: 'Till cash', icon: faCoins },
  { id: 'sidebar', label: 'Sidebar', icon: faSlidersH },
  { id: 'printing', label: 'Receipts & printing', icon: faPrint },
  { id: 'login', label: 'Sign-in screen', icon: faMapMarkerAlt },
];

const CONTENT_SCALE_MIN = 60;
const CONTENT_SCALE_MAX = 150;
const CONTENT_SCALE_PRESETS = [80, 90, 100, 110, 125];

// What the product cards, category tiles and cart rows will look like, from the settings on the
// page (before saving). Uses the same sizes as the till itself (lib/posSizing.js).
const PREVIEW_PRODUCTS = [
  { name: 'Veggie Fresh Greek Yoghurt 320ml', price: '₦4,000', stock: 18 },
  { name: 'Arizona Fruit Juice Cocktail Can', price: '₦2,100', stock: 4 },
  { name: 'Ceres Mini Wine 275ml', price: '₦2,500', stock: 36 },
  { name: 'Goldberg Can 50cl (Single)', price: '₦1,050', stock: 0 },
  { name: 'Lucozade Boost 330ml (Pack of 12)', price: '₦7,780', stock: 9 },
];
const PREVIEW_CATEGORIES = [
  { name: 'Drinks', color: 'from-sky-500 to-sky-600' },
  { name: 'Groceries', color: 'from-emerald-500 to-emerald-600' },
  { name: 'Bakery', color: 'from-amber-500 to-amber-600' },
  { name: 'Personal care', color: 'from-rose-500 to-rose-600' },
];

function TillPreview({ settings }) {
  const sizing = posSizing(settings);
  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Categories</div>
        <div className={`grid ${sizing.category.grid} ${sizing.gap.categories}`}>
          {PREVIEW_CATEGORIES.map((category) => (
            <div key={category.name} className={`relative ${sizing.category.tile} rounded-lg overflow-hidden`}>
              <div className={`absolute inset-0 bg-gradient-to-br ${category.color}`} />
              <div className="relative h-full flex flex-col items-center justify-center text-white text-center p-2">
                <FontAwesomeIcon icon={faBoxes} className={`${sizing.category.icon} mb-1.5`} />
                <div className={`${sizing.category.text} font-bold leading-tight line-clamp-2 break-words max-w-full`}>{category.name}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Products</div>
        <div className={`grid ${sizing.card.grid} ${sizing.gap.products}`}>
          {PREVIEW_PRODUCTS.map((product) => (
            <div key={product.name} className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden flex flex-col">
              <div className={`px-1.5 pt-1.5 font-bold text-gray-800 leading-tight line-clamp-2 min-h-[2.4em] break-words ${sizing.name}`}>
                {product.name}
              </div>
              <div className="flex items-center gap-1.5 px-1.5 py-1">
                {sizing.showImages && (
                  <div className={`${sizing.card.image} rounded bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center flex-shrink-0`}>
                    <FontAwesomeIcon icon={faImage} className="w-1/2 h-1/2 text-gray-300" />
                  </div>
                )}
                <span className={`ml-auto px-1.5 py-0.5 rounded text-[0.65rem] sm:text-xs font-bold whitespace-nowrap ${
                  product.stock <= 0 ? 'bg-red-100 text-red-700' : product.stock <= 5 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                }`}>
                  {product.stock <= 0 ? 'Out' : product.stock}
                </span>
              </div>
              <div className="mt-auto bg-gradient-to-r from-cyan-500 to-cyan-600 px-2 py-1">
                <div className={`${sizing.card.price} font-black text-white text-center`}>{product.price}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Cart rows</div>
        <div className="rounded-lg border border-neutral-200 overflow-hidden divide-y divide-neutral-200 bg-white">
          {PREVIEW_PRODUCTS.slice(0, 2).map((product, index) => (
            <div key={product.name} className={`grid grid-cols-12 gap-1 px-2 ${sizing.cartRow.row} items-center`}>
              <div className={`col-span-5 ${sizing.cartRow.name} font-medium text-neutral-700 line-clamp-1`}>{product.name}</div>
              <div className={`col-span-2 text-center ${sizing.cartRow.number} font-semibold text-neutral-900`}>{index + 1}</div>
              <div className={`col-span-2 text-right ${sizing.cartRow.price} text-neutral-600`}>{product.price}</div>
              <div className={`col-span-3 text-right ${sizing.cartRow.price} font-semibold text-neutral-900`}>{product.price}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { staff } = useStaff();
  const [settings, setSettings] = useState(getUiSettings());
  // What was last loaded or saved, to tell when there are unsaved changes
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(getUiSettings()));
  const [allLocations, setAllLocations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const dirty = useMemo(() => JSON.stringify(settings) !== savedJson, [settings, savedJson]);
  // Known only in the browser, so it is read after the first render (the server can't tell)
  const [tillOnly, setTillOnly] = useState(false);
  useEffect(() => setTillOnly(uiSettingsAreLocal()), []);

  // Track online/offline status
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    const current = getUiSettings();
    setSettings(current);
    setSavedJson(JSON.stringify(current));
  }, []);

  useEffect(() => {
    const fetchServerSettings = async () => {
      if (!staff?.storeId || !isOnline || uiSettingsAreLocal()) return;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`/api/ui-settings?storeId=${staff.storeId}`, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.settings) {
          const merged = saveUiSettings(data.settings);
          setSettings(merged);
          setSavedJson(JSON.stringify(merged));
        }
      } catch (err) {
        // fallback to local settings
      }
    };

    fetchServerSettings();
  }, [staff?.storeId, isOnline]);

  // Fetch all locations for the location selector
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        // Try cached first
        const cached = localStorage.getItem('cachedLocations');
        if (cached) {
          setAllLocations(JSON.parse(cached));
        }
        // Then try API only if online
        if (!isOnline) return;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch('/api/store/init-locations', { signal: controller.signal });
        clearTimeout(timeoutId);
        if (res.ok) {
          const data = await res.json();
          if (data.store?.locations) {
            const active = data.store.locations.filter(loc => loc.isActive !== false);
            setAllLocations(active);
          }
        }
      } catch (err) {
        console.warn('Could not fetch locations for settings:', err);
      }
    };
    fetchLocations();
  }, [isOnline]);

  // One updater per group of settings
  const updateIn = (group) => (key, value) => {
    setSettings((prev) => ({ ...prev, [group]: { ...(prev[group] || {}), [key]: value } }));
  };
  const updateSidebarSection = updateIn('sidebarSections');
  const updateAdminControl = updateIn('adminControls');
  const updateCartPanelButton = updateIn('cartPanelButtons');
  const updateLayoutSetting = updateIn('layout');
  const updatePaymentSetting = updateIn('payment');
  const updateSystemSetting = updateIn('system');
  const updateLoginSetting = updateIn('login');

  const toggleLocationVisibility = (locationId) => {
    setSettings((prev) => {
      const current = prev.login?.visibleLocationIds || [];
      const next = current.includes(locationId)
        ? current.filter((id) => id !== locationId)
        : [...current, locationId];
      return {
        ...prev,
        login: {
          ...prev.login,
          visibleLocationIds: next,
        },
      };
    });
  };

  const updateQuickAmount = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      payment: {
        ...prev.payment,
        quickAmounts: {
          ...(prev.payment?.quickAmounts || {}),
          [key]: value,
        },
      },
    }));
  };

  // Saves on this till first, then (outside the desktop app) for the store. Returns what was saved.
  const persist = async (next) => {
    // Always save locally first
    let saved = saveUiSettings(next);

    // Desktop app: settings stay on this computer; every till keeps its own screen and till setup
    if (staff?.storeId && isOnline && !uiSettingsAreLocal()) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch('/api/ui-settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ storeId: staff.storeId, settings: next }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const data = await res.json();
          if (data?.settings) saved = saveUiSettings(data.settings);
        }
      } catch (syncErr) {
        // Server save failed (offline or timeout) — local save already done
        console.warn('Settings saved locally only (server unreachable)');
      }
    }
    return saved;
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const saved = await persist(settings);
      setSettings(saved);
      setSavedJson(JSON.stringify(saved));
      showToast('Settings saved', 'success');
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const ok = await showConfirm('Put every setting on this page back to its default?', {
      title: 'Reset Settings',
      confirmLabel: 'Reset',
      variant: 'danger',
    });
    if (ok) {
      // Saved like any other change, so the store's copy is reset too (the Save button is off
      // while nothing has changed, so it could not be pressed afterwards to do that)
      setSaving(true);
      try {
        const saved = await persist(defaultUiSettings);
        setSettings(saved);
        setSavedJson(JSON.stringify(saved));
        showToast('Settings reset to defaults', 'success');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleBack = async () => {
    if (dirty) {
      const leave = await showConfirm('You have changes that are not saved. Leave without saving them?', {
        title: 'Unsaved changes',
        confirmLabel: 'Leave without saving',
        variant: 'danger',
      });
      if (!leave) return;
    }
    router.back();
  };

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  };

  const layout = settings.layout || {};
  const payment = settings.payment || {};
  const system = settings.system || {};
  const login = settings.login || {};
  const contentScale = Number(system.contentScale || defaultUiSettings.system?.contentScale || 100);

  return (
    <div className="min-h-full bg-neutral-50">
      {/* Top bar: back, title, unsaved changes, save */}
      <div className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 flex-wrap">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-4 h-11 bg-neutral-100 text-neutral-700 rounded-lg hover:bg-neutral-200 font-semibold"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0 mr-auto">
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 leading-tight">System Settings</h1>
            <p className="text-sm text-neutral-500 hidden md:block">
              {tillOnly ? 'Saved on this till only' : 'Saved on this till and for the store'}
            </p>
          </div>
          {!isOnline && (
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1.5 rounded-full">Offline — saved on this till</span>
          )}
          <SaveState dirty={dirty} />
          <button
            onClick={handleReset}
            className="hidden sm:flex items-center gap-2 px-4 h-11 text-neutral-600 rounded-lg hover:bg-neutral-100 font-semibold"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex items-center gap-2 px-6 h-11 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-bold"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
        {error && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-3">
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{error}</div>
          </div>
        )}
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5">
        {/* Section menu: a row of buttons, so the settings keep the full width beside the cart panel */}
        <nav className="flex flex-wrap gap-2 mb-5">
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollTo(section.id)}
              className="flex items-center gap-2 px-3.5 h-10 rounded-full bg-white border border-neutral-200 text-sm font-semibold text-neutral-700 hover:border-primary-300 hover:text-primary-700"
            >
              <FontAwesomeIcon icon={section.icon} className="w-3.5 h-3.5 text-primary-600" />
              <span className="whitespace-nowrap">{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="space-y-5 min-w-0">
          {/* Screen & text */}
          <SettingsSection
            id="screen"
            icon={faDisplay}
            title="Screen & text"
            description="How big everything is on this till. Use Content scale when the screen's resolution can't be changed."
          >
            <SettingRow label="Content scale" hint="Makes the whole till bigger or smaller." stack>
              <div className="flex flex-wrap items-center gap-4">
                <Stepper
                  value={contentScale}
                  min={CONTENT_SCALE_MIN}
                  max={CONTENT_SCALE_MAX}
                  step={5}
                  format={(v) => `${v}%`}
                  onChange={(v) => updateSystemSetting('contentScale', v)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {CONTENT_SCALE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateSystemSetting('contentScale', preset)}
                      className={`px-3 h-9 rounded-lg text-sm font-semibold border ${
                        contentScale === preset ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={CONTENT_SCALE_MIN}
                max={CONTENT_SCALE_MAX}
                step={5}
                value={contentScale}
                onChange={(e) => updateSystemSetting('contentScale', Number(e.target.value))}
                className="w-full accent-primary-600"
                aria-label="Content scale"
              />
            </SettingRow>
            <SettingRow label="Text size" hint="The base text size across the till." stack>
              <Segmented value={layout.contentDensity || 'comfortable'} onChange={(v) => updateLayoutSetting('contentDensity', v)} options={DENSITY_OPTIONS} />
            </SettingRow>
            <SettingRow label="Corners" hint="How rounded buttons, cards and boxes are." stack>
              <Segmented value={layout.borderRadius || 'standard'} onChange={(v) => updateLayoutSetting('borderRadius', v)} options={RADIUS_OPTIONS} />
            </SettingRow>
          </SettingsSection>

          {/* Products */}
          <SettingsSection
            id="products"
            icon={faTableCellsLarge}
            title="Products & categories"
            description="The size of the product cards and category tiles, and the space between them. The preview shows the change before you save."
          >
            <SettingRow label="Product card size" hint="Bigger cards are easier to tap; smaller cards fit more on the screen." stack>
              <Segmented value={layout.productCardSize || 'standard'} onChange={(v) => updateLayoutSetting('productCardSize', v)} options={optionsOf(PRODUCT_CARD_SIZES)} />
            </SettingRow>
            <SettingRow label="Product name size" stack>
              <Segmented value={layout.productCardTextSize || 'standard'} onChange={(v) => updateLayoutSetting('productCardTextSize', v)} options={NAME_SIZE_OPTIONS} />
            </SettingRow>
            <SettingRow label="Space between cards" hint="Also the space between category tiles." stack>
              <Segmented value={layout.productCardGap || 'standard'} onChange={(v) => updateLayoutSetting('productCardGap', v)} options={optionsOf(CARD_GAPS)} />
            </SettingRow>
            <SettingRow label="Category tile size" stack>
              <Segmented value={layout.categoryTileSize || 'standard'} onChange={(v) => updateLayoutSetting('categoryTileSize', v)} options={optionsOf(CATEGORY_TILE_SIZES)} />
            </SettingRow>
            <ToggleRow
              icon={faImage}
              iconClass="text-sky-600"
              label="Show product photos"
              hint="Off leaves more room for names and is lighter on a slow till computer."
              checked={layout.showProductImages !== false}
              onChange={(v) => updateLayoutSetting('showProductImages', v)}
            />
            <ToggleRow
              icon={faSync}
              iconClass="text-green-600"
              label="Refresh stock counts after each sale"
              hint="When online, product quantities refresh after every sale. Offline, they update once the connection returns."
              checked={system.autoRefreshProducts !== false}
              onChange={(v) => updateSystemSetting('autoRefreshProducts', v)}
            />
            <div className="px-5 py-4 bg-neutral-50">
              <div className="text-sm font-bold text-neutral-700 mb-3">Preview</div>
              <TillPreview settings={settings} />
            </div>
          </SettingsSection>

          {/* Cart */}
          <SettingsSection
            id="cart"
            icon={faShoppingCart}
            iconClass="text-cyan-700 bg-cyan-50"
            title="Cart"
            description="The cart panel beside the products: its width, its rows and its buttons."
          >
            <SettingRow label="Cart panel width" stack>
              <Segmented value={layout.cartPanelWidth || 'standard'} onChange={(v) => updateLayoutSetting('cartPanelWidth', v)} options={WIDTH_OPTIONS} />
            </SettingRow>
            <SettingRow label="Row size" hint="How tall each item in the cart is, and its text size." stack>
              <Segmented value={layout.cartRowSize || 'standard'} onChange={(v) => updateLayoutSetting('cartRowSize', v)} options={optionsOf(CART_ROW_SIZES)} />
            </SettingRow>
            <div className="px-5 pt-3.5 pb-1 text-sm font-semibold text-neutral-800">
              Buttons under the cart
              <span className="block font-normal text-neutral-500">Hidden buttons give their space to the ones still showing.</span>
            </div>
            {CART_BUTTONS.map((btn) => (
              <ToggleRow
                key={btn.key}
                label={btn.label}
                hint={btn.desc}
                checked={settings.cartPanelButtons?.[btn.key] !== false}
                onChange={(v) => updateCartPanelButton(btn.key, v)}
              />
            ))}
          </SettingsSection>

          {/* Payment */}
          <SettingsSection
            id="payment"
            icon={faMoneyBillWave}
            iconClass="text-emerald-700 bg-emerald-50"
            title="Payment screen"
            description="The Complete Payment screen: its size, the keypad and the quick amount buttons."
          >
            <SettingRow label="Screen size" stack>
              <Segmented value={payment.scale || 'standard'} onChange={(v) => updatePaymentSetting('scale', v)} options={SCALE_OPTIONS} />
            </SettingRow>
            <SettingRow label="Text size" stack>
              <Segmented value={payment.contentSize || 'standard'} onChange={(v) => updatePaymentSetting('contentSize', v)} options={SCALE_OPTIONS} />
            </SettingRow>
            <SettingRow label="Keypad size" stack>
              <Segmented value={payment.keypadSize || 'standard'} onChange={(v) => updatePaymentSetting('keypadSize', v)} options={SCALE_OPTIONS} />
            </SettingRow>
            <ToggleRow
              label="Fit to screen"
              hint="Complete Payment fills the screen and never scrolls; the keypad and quick amounts stretch to fit."
              checked={payment.fitScreen === true}
              onChange={(v) => updatePaymentSetting('fitScreen', v)}
            />
            <SettingRow label="Quick amount buttons" hint="Tap to show or hide each one." stack>
              <div className="flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((amount) => (
                  <ChipToggle key={amount} checked={payment.quickAmounts?.[amount] !== false} onChange={(v) => updateQuickAmount(amount, v)}>
                    ₦{amount >= 1000 ? `${amount / 1000}K` : amount}
                  </ChipToggle>
                ))}
                <ChipToggle checked={payment.quickAmounts?.exact !== false} onChange={(v) => updateQuickAmount('exact', v)}>
                  Exact
                </ChipToggle>
              </div>
            </SettingRow>
          </SettingsSection>

          {/* Till cash */}
          <SettingsSection
            id="till"
            icon={faCashRegister}
            iconClass="text-amber-700 bg-amber-50"
            title="Till cash & float"
            description="The cash actions staff can use from the till."
          >
            <ToggleRow
              icon={faClock}
              iconClass="text-blue-600"
              label="Open Till cash entry"
              hint="Count the cash in the drawer when opening the till."
              checked={settings.adminControls?.openTillCashEntry !== false}
              onChange={(v) => updateAdminControl('openTillCashEntry', v)}
            />
            <ToggleRow
              icon={faCoins}
              iconClass="text-emerald-600"
              label="Adjust Float"
              hint="Add cash to or remove cash from the till."
              checked={settings.adminControls?.adjustFloat !== false}
              onChange={(v) => updateAdminControl('adjustFloat', v)}
            />
            <ToggleRow
              icon={faPiggyBank}
              iconClass="text-amber-600"
              label="Petty Cash"
              hint="Record cash taken from the till for small expenses."
              checked={settings.adminControls?.pettyCash !== false}
              onChange={(v) => updateAdminControl('pettyCash', v)}
            />
          </SettingsSection>

          {/* Sidebar */}
          <SettingsSection
            id="sidebar"
            icon={faSlidersH}
            title="Sidebar"
            description="The menu down the left of the till."
          >
            <SettingRow label="Sidebar width" stack>
              <Segmented value={layout.sidebarWidth || 'standard'} onChange={(v) => updateLayoutSetting('sidebarWidth', v)} options={WIDTH_OPTIONS} />
            </SettingRow>
            <ToggleRow
              icon={faPrint}
              iconClass="text-purple-600"
              label="Print section"
              checked={settings.sidebarSections?.print !== false}
              onChange={(v) => updateSidebarSection('print', v)}
            />
            <ToggleRow
              icon={faBoxes}
              iconClass="text-orange-600"
              label="Stock section"
              checked={settings.sidebarSections?.stock !== false}
              onChange={(v) => updateSidebarSection('stock', v)}
            />
            <ToggleRow
              icon={faGripHorizontal}
              iconClass="text-green-600"
              label="Apps section"
              checked={settings.sidebarSections?.apps !== false}
              onChange={(v) => updateSidebarSection('apps', v)}
            />
          </SettingsSection>

          {/* Receipts & printing */}
          <SettingsSection
            id="printing"
            icon={faReceipt}
            iconClass="text-purple-700 bg-purple-50"
            title="Receipts & printing"
            description="The receipt preview on this till. The printer itself is set up in Printer Settings."
          >
            <SettingRow
              label="Receipt preview size"
              hint="How big the preview opens before printing. Bigger shows more of the receipt without scrolling."
              stack
            >
              <Segmented value={system.receiptPreviewSize || 'standard'} onChange={(v) => updateSystemSetting('receiptPreviewSize', v)} options={PREVIEW_SIZE_OPTIONS} />
            </SettingRow>
            <button
              type="button"
              onClick={() => router.push('/printer-settings')}
              className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-neutral-50"
            >
              <span className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
                <FontAwesomeIcon icon={faPrint} className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-neutral-800">Printer Settings</span>
                <span className="block text-sm text-neutral-500">How receipts print: the printer, paper size, margins and a test receipt.</span>
              </span>
              <FontAwesomeIcon icon={faChevronRight} className="w-4 h-4 text-neutral-400" />
            </button>
          </SettingsSection>

          {/* Sign-in screen */}
          <SettingsSection
            id="login"
            icon={faMapMarkerAlt}
            iconClass="text-teal-700 bg-teal-50"
            title="Sign-in screen"
            description="What staff see before they sign in."
          >
            <SettingRow
              label="Locations shown"
              hint="Choose the locations that appear on the sign-in screen. With none chosen, all of them show."
              stack
            >
              {allLocations.length === 0 ? (
                <p className="text-sm text-neutral-500 italic">No locations found. Connect to the server to load them.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {allLocations.map((loc) => {
                    const isSelected = (login.visibleLocationIds || []).includes(loc._id);
                    return (
                      <button
                        key={loc._id}
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        onClick={() => toggleLocationVisibility(loc._id)}
                        className={`flex items-center gap-3 p-3 rounded-lg border-2 text-left ${
                          isSelected ? 'border-teal-500 bg-teal-50' : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <span className={`w-5 h-5 rounded flex-shrink-0 border-2 flex items-center justify-center ${isSelected ? 'border-teal-600 bg-teal-600' : 'border-neutral-300'}`}>
                          {isSelected && <span className="text-white text-xs font-bold leading-none">✓</span>}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-neutral-800">{loc.name}</span>
                          {loc.address && <span className="block text-xs text-neutral-500">{loc.address}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {(login.visibleLocationIds || []).length > 0 && (
                <button
                  type="button"
                  onClick={() => updateLoginSetting('visibleLocationIds', [])}
                  className="text-sm font-semibold text-teal-700 hover:text-teal-800 underline"
                >
                  Clear the choice (show all)
                </button>
              )}
            </SettingRow>
            <ToggleRow
              icon={faSignOutAlt}
              iconClass="text-red-500"
              label="Exit button"
              hint="The EXIT button on the sign-in screen."
              checked={login.showExitButton !== false}
              onChange={(v) => updateLoginSetting('showExitButton', v)}
            />
            <ToggleRow
              icon={faUserClock}
              iconClass="text-blue-500"
              label="Clock In/Out button"
              hint="The Clock In/Out button on the sign-in screen."
              checked={login.showClockInOut !== false}
              onChange={(v) => updateLoginSetting('showClockInOut', v)}
            />
          </SettingsSection>

          {/* Bottom actions, for when the top bar has scrolled away on a short screen */}
          <div className="flex flex-wrap gap-3 pt-2 pb-6">
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="flex-1 min-w-[10rem] flex items-center justify-center gap-2 px-6 h-12 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-bold"
            >
              <FontAwesomeIcon icon={faFloppyDisk} className="w-4 h-4" />
              {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-6 h-12 bg-white border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 font-semibold"
            >
              <FontAwesomeIcon icon={faRotateLeft} className="w-4 h-4" />
              Reset defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
