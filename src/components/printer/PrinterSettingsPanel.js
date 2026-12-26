/**
 * This till's receipt printer: how receipts print, paper size / print area, the Windows printer
 * (desktop app) and the direct (thermal) printer connection. Receipt design comes from the
 * management app's Receipt Settings.
 *
 * Used by the Printer Settings page and, in the desktop app, by SYSTEM → Printer settings on the
 * login screen.
 *
 * Laid out for a touch till, like System Settings: large option cards for how receipts print,
 * rows of buttons and − / + steppers instead of drop-downs and number boxes, and a bar at the
 * bottom that stays in view, says when there are unsaved changes, and holds Save and Test print.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBolt,
  faCircleCheck,
  faDesktop,
  faFileLines,
  faFloppyDisk,
  faNetworkWired,
  faPlug,
  faReceipt,
  faRotate,
  faRotateLeft,
  faTriangleExclamation,
  faWindowMaximize,
} from '@fortawesome/free-solid-svg-icons';
import { showConfirm } from '@/src/components/common/ConfirmDialog';
import { showToast } from '@/src/components/common/Toast';
import {
  MAX_SIDE_MARGIN,
  MIN_PAGE_WIDTH,
  MAX_PAGE_WIDTH,
  PAPER_PROFILES,
  describeDesktopPrintTarget,
  getDefaultPrinterSettings,
  getPrinterSettings,
  getPrinterStatus,
  getWindowsPrinterStatus,
  loadDesktopPrinterSettings,
  normalizePrinterSettings,
  setPrinterSettings,
} from '@/src/lib/printerConfig';
import { printTransactionReceipt } from '@/src/lib/receiptPrinting';
import { getUiSettings, saveUiSettings } from '@/src/lib/uiSettings';
import { isDesktopApp } from '@/src/lib/desktopClient';
import {
  OptionCard,
  SaveState,
  Segmented,
  SettingRow,
  SettingsSection,
  Stepper,
  ToggleRow,
} from '@/src/components/settings/SettingsControls';

const WEB_METHOD_OPTIONS = [
  {
    value: 'browser',
    label: 'Browser printing',
    icon: faWindowMaximize,
    description: 'Prints through the browser print dialog. Works when the POS is opened online or run on the till computer.',
  },
  {
    value: 'direct',
    label: 'Direct to thermal printer',
    icon: faBolt,
    description: 'Sends the receipt straight to the printer with no dialog. The POS must be running on the till computer.',
  },
  {
    value: 'both',
    label: 'Direct, with browser fallback',
    icon: faRotate,
    description: 'Tries direct printing first and uses browser printing if the printer can\'t be reached (e.g. when opened online).',
  },
];

const DESKTOP_METHOD_OPTIONS = [
  {
    value: 'windows',
    label: 'Windows printer',
    badge: 'Recommended',
    icon: faDesktop,
    description: 'Prints the full receipt design (logo, fonts, QR code) to the chosen printer with no dialog. Works with any printer installed in Windows, thermal or A4.',
  },
  {
    value: 'direct',
    label: 'Thermal printer — direct (ESC/POS)',
    icon: faBolt,
    description: 'Sends printer commands straight to a thermal printer by USB or network, with no dialog. Fastest; uses the printer\'s built-in font, without the logo.',
  },
  {
    value: 'both',
    label: 'Thermal direct, Windows printer if it fails',
    icon: faRotate,
    description: 'Tries the thermal printer directly and prints through Windows if it can\'t be reached.',
  },
  {
    value: 'browser',
    label: 'Print dialog',
    icon: faWindowMaximize,
    description: 'Opens the Windows print dialog for every receipt, to pick the printer and copies each time.',
  },
];

const PAPER_OPTIONS = [
  { value: 80, label: '80 mm roll' },
  { value: 58, label: '58 mm roll' },
];

const THERMAL_TEXT_OPTIONS = [
  { value: 'auto', label: 'Follow Receipt Settings' },
  { value: 'standard', label: 'Standard' },
  { value: 'small', label: 'Small' },
];

const CONNECTION_OPTIONS = [
  { value: 'usb', label: 'USB' },
  { value: 'network', label: 'Network' },
];

function buildTestTransaction(staff, location) {
  const items = [
    { name: 'Test item with a long product name to check wrapping', quantity: 2, price: 1500 },
    { name: 'Second item', quantity: 1, price: 12500 },
  ];
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return {
    _id: `TEST${Date.now().toString().slice(-8)}`,
    createdAt: new Date().toISOString(),
    staffName: staff?.name || 'Test',
    locationName: location?.name || '',
    locationAddress: location?.address || '',
    items,
    subtotal,
    total: subtotal,
    amountPaid: 20000,
    change: 20000 - subtotal,
    tenderPayments: [{ tenderName: 'CASH', amount: 20000 }],
    status: 'completed',
  };
}

function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`text-sm px-3 py-2 rounded-lg border inline-flex items-center gap-2 ${
      status.available ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'
    }`}>
      <FontAwesomeIcon icon={status.available ? faCircleCheck : faTriangleExclamation} className="w-4 h-4 flex-shrink-0" />
      {status.message}
    </span>
  );
}

// What decides whether there are unsaved changes: the settings as they would be saved
const snapshotOf = (settings, showPreview) => JSON.stringify({ settings: normalizePrinterSettings(settings), showPreview });

export default function PrinterSettingsPanel({ staff = null, location = null, onSaved }) {
  const [desktop, setDesktop] = useState(false);
  const [settings, setSettings] = useState(getDefaultPrinterSettings());
  const [showPreview, setShowPreview] = useState(true);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [status, setStatus] = useState(null);
  const [checking, setChecking] = useState(false);
  const [windowsPrinters, setWindowsPrinters] = useState([]);
  const [windowsStatus, setWindowsStatus] = useState(null);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testPrinting, setTestPrinting] = useState(false);

  const method = settings.printMethod;
  const usesDirect = method === 'direct' || method === 'both';
  const usesDesignedPrintout = method !== 'direct';
  // Desktop: where designed printouts (receipts, end-of-day report) go without a dialog
  const showWindowsPrinter = desktop && (method === 'windows' || method === 'both' || (method === 'direct' && settings.connectionMode === 'network'));
  const dirty = useMemo(
    () => savedSnapshot !== null && snapshotOf(settings, showPreview) !== savedSnapshot,
    [settings, showPreview, savedSnapshot]
  );

  const checkPrinter = useCallback(async (printerSettings) => {
    setChecking(true);
    try {
      setStatus(await getPrinterStatus(printerSettings));
    } finally {
      setChecking(false);
    }
  }, []);

  const refreshWindowsPrinters = useCallback(async (printerSettings) => {
    setLoadingPrinters(true);
    try {
      const result = await getWindowsPrinterStatus(printerSettings);
      setWindowsPrinters(result.printers);
      setWindowsStatus(result);
    } finally {
      setLoadingPrinters(false);
    }
  }, []);

  useEffect(() => {
    const onDesktop = isDesktopApp();
    setDesktop(onDesktop);
    (async () => {
      const saved = onDesktop ? await loadDesktopPrinterSettings() : getPrinterSettings();
      const preview = getUiSettings().system?.showPrintPreview !== false;
      setSettings(saved);
      setShowPreview(preview);
      setSavedSnapshot(snapshotOf(saved, preview));
      if (onDesktop) refreshWindowsPrinters(saved);
      if (saved.printMethod === 'direct' || saved.printMethod === 'both') checkPrinter(saved);
    })();
  }, [checkPrinter, refreshWindowsPrinters]);

  const update = (changes) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    if (desktop && ('windowsPrinterName' in changes || 'printMethod' in changes)) refreshWindowsPrinters(next);
  };

  const handlePaperChange = (paperWidth) => {
    const { sideMargin } = PAPER_PROFILES[paperWidth];
    update({ paperWidth, marginLeft: sideMargin, marginRight: sideMargin });
  };

  const handleMethodChange = (printMethod) => {
    update({ printMethod });
    if ((printMethod === 'direct' || printMethod === 'both') && !status) checkPrinter({ ...settings, printMethod });
  };

  const handleSave = () => {
    setSaving(true);
    try {
      const normalized = normalizePrinterSettings(settings);
      const saved = setPrinterSettings(normalized);
      const ui = getUiSettings();
      saveUiSettings({ ...ui, system: { ...ui.system, showPrintPreview: showPreview } });
      setSettings(normalized);
      if (saved) {
        setSavedSnapshot(snapshotOf(normalized, showPreview));
        showToast('Printer settings saved', 'success');
        onSaved?.(normalized);
      } else {
        showToast('Could not save printer settings', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestPrint = async () => {
    setTestPrinting(true);
    try {
      const result = await printTransactionReceipt(buildTestTransaction(staff, location), null, {
        printerSettings: normalizePrinterSettings(settings),
        showPreview,
        // A test print ends with a bar across the page, so it is obvious whether the printout
        // reaches both edges of the paper
        widthRuler: true,
      });
      if (result.success) {
        showToast(
          result.method === 'direct' || (result.method === 'windows' && !showPreview) ? 'Test receipt sent to the printer' : 'Test receipt ready to print',
          'success'
        );
      } else if (result.method === 'none') {
        showToast(result.message || 'Test print failed', 'error');
      }
    } finally {
      setTestPrinting(false);
    }
  };

  const handleResetDefaults = async () => {
    const ok = await showConfirm('Reset this till\'s printer settings to the defaults?', {
      title: 'Reset Printer Settings',
      confirmLabel: 'Reset',
      variant: 'danger',
    });
    if (!ok) return;
    const defaults = getDefaultPrinterSettings();
    setSettings(defaults);
    setPrinterSettings(defaults);
    setSavedSnapshot(snapshotOf(defaults, showPreview));
    setStatus(null);
    if (desktop) refreshWindowsPrinters(defaults);
    showToast('Printer settings reset', 'success');
  };

  const fieldClass = 'w-full h-12 border border-neutral-300 rounded-lg px-3 bg-white focus:ring-2 focus:ring-primary-500';
  const methodOptions = desktop ? DESKTOP_METHOD_OPTIONS : WEB_METHOD_OPTIONS;
  const currentMethod = methodOptions.find((option) => option.value === method);
  // USB thermal printer names: straight from Windows in the desktop app, else from the server check
  const usbPrinterOptions = desktop && windowsPrinters.length > 0 ? windowsPrinters.map((printer) => printer.name) : status?.printers || [];
  const windowsPrinterLabel = method === 'both'
    ? 'Printer to use when the thermal printer can\'t be reached'
    : method === 'direct'
      ? 'Printer for the end-of-day report (network thermal printers have no Windows printer)'
      : 'Printer';
  const defaultMargin = PAPER_PROFILES[settings.paperWidth]?.sideMargin ?? 4;
  const marginsAreDefault = Number(settings.marginLeft) === defaultMargin && Number(settings.marginRight) === defaultMargin;

  return (
    <div className="p-4 sm:p-6 space-y-5 bg-neutral-50">
      {/* Where receipts go now */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-wrap items-center gap-4">
        <span className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
          <FontAwesomeIcon icon={faReceipt} className="w-6 h-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-neutral-500">Receipts print with</div>
          <div className="font-bold text-neutral-900">
            {currentMethod?.label || 'Browser printing'}
            {desktop && <span className="font-semibold text-neutral-600"> · {describeDesktopPrintTarget(settings)}</span>}
          </div>
          <div className="text-sm text-neutral-500">{settings.paperWidth} mm paper</div>
        </div>
        <StatusBadge status={usesDirect ? status : showWindowsPrinter ? windowsStatus : null} />
      </div>

      {/* Print method */}
      <SettingsSection id="print-method" icon={faReceipt} title="How receipts print">
        <div role="radiogroup" className="p-4 grid gap-2">
          {methodOptions.map((option) => (
            <OptionCard
              key={option.value}
              checked={method === option.value}
              onSelect={() => handleMethodChange(option.value)}
              icon={option.icon}
              title={option.label}
              badge={option.badge}
              description={option.description}
            />
          ))}
        </div>
      </SettingsSection>

      {/* Windows printer (desktop app) */}
      {showWindowsPrinter && (
        <SettingsSection id="windows-printer" icon={faDesktop} title="Windows printer">
          <SettingRow
            label={windowsPrinterLabel}
            hint="Printers installed in Windows Settings → Bluetooth & devices → Printers & scanners. Install the printer's driver first."
            stack
          >
            <div className="flex gap-2">
              <select
                value={settings.windowsPrinterName}
                onChange={(e) => update({ windowsPrinterName: e.target.value })}
                className={fieldClass}
              >
                <option value="">Windows default printer{windowsPrinters.find((p) => p.isDefault) ? ` (${windowsPrinters.find((p) => p.isDefault).displayName})` : ''}</option>
                {windowsPrinters.map((printer) => (
                  <option key={printer.name} value={printer.name}>
                    {printer.displayName}{printer.isDefault ? ' — default' : ''}
                  </option>
                ))}
                {settings.windowsPrinterName && !windowsPrinters.some((p) => p.name === settings.windowsPrinterName) && (
                  <option value={settings.windowsPrinterName}>{settings.windowsPrinterName} (not installed)</option>
                )}
              </select>
              <button
                type="button"
                onClick={() => refreshWindowsPrinters(settings)}
                disabled={loadingPrinters}
                title="Refresh the printer list"
                aria-label="Refresh the printer list"
                className="w-12 h-12 flex-shrink-0 flex items-center justify-center border border-neutral-300 rounded-lg bg-white hover:bg-neutral-50 disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faRotate} className={`w-4 h-4 text-neutral-600 ${loadingPrinters ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </SettingRow>
          <ToggleRow
            label="Receipt roll: page length follows the receipt"
            hint="On for thermal roll printers (no blank paper after the receipt). Off for A4 or Letter printers."
            checked={settings.fitToReceipt}
            onChange={(v) => update({ fitToReceipt: v })}
          />
          <SettingRow
            label="Printed page width"
            hint={
              settings.pageWidthMode === 'auto'
                ? 'Uses the exact paper size the driver reports, which can fill more of the roll. A printer with no form that size may print an error slip instead of a receipt.'
                : settings.pageWidthMode === 'custom'
                  ? 'Only if the other two print wrongly. Print a test receipt: it ends with a bar that should just reach both edges of the paper.'
                  : 'The roll width the printer driver already has, and what every till used before this setting existed. Leave it here unless printing is wrong.'
            }
            stack
          >
            <Segmented
              value={settings.pageWidthMode || 'auto'}
              onChange={(v) => update({ pageWidthMode: v })}
              options={[
                { value: 'roll', label: `Roll width (${settings.paperWidth} mm)` },
                { value: 'auto', label: 'Ask the printer' },
                { value: 'custom', label: 'Set it myself' },
              ]}
            />
            {settings.pageWidthMode === 'custom' && (
              <Stepper
                value={settings.pageWidthMm}
                onChange={(v) => update({ pageWidthMm: v })}
                min={MIN_PAGE_WIDTH}
                max={MAX_PAGE_WIDTH}
                step={0.5}
                unit=" mm"
                editable
                label="Page width"
              />
            )}
          </SettingRow>
          {windowsStatus && (
            <div className="px-5 py-3.5">
              <StatusBadge status={windowsStatus} />
            </div>
          )}
        </SettingsSection>
      )}

      {/* Paper */}
      <SettingsSection id="paper" icon={faFileLines} title="Paper">
        <SettingRow label="Paper roll" stack>
          <Segmented value={settings.paperWidth} onChange={(v) => handlePaperChange(Number(v))} options={PAPER_OPTIONS} />
        </SettingRow>
        {usesDesignedPrintout && (
          <SettingRow
            label="Side margins"
            hint={`Blank space kept on each side of ${desktop ? 'the printed receipt design' : 'browser printouts'}. The default of ${defaultMargin} mm keeps the printout inside what the print head can reach. If text is cut off on one side, raise that side by 1–2 mm and print a test receipt; lower it if there is too much blank space.`}
            stack
          >
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {[
                { key: 'marginLeft', label: 'Left' },
                { key: 'marginRight', label: 'Right' },
              ].map((field) => (
                <div key={field.key} className="flex items-center gap-3">
                  <span className="w-12 text-sm font-semibold text-neutral-600">{field.label}</span>
                  <Stepper
                    value={settings[field.key]}
                    onChange={(v) => update({ [field.key]: v })}
                    min={0}
                    max={MAX_SIDE_MARGIN}
                    step={0.5}
                    unit=" mm"
                    label={`${field.label} margin`}
                  />
                </div>
              ))}
              {!marginsAreDefault && (
                <button
                  type="button"
                  onClick={() => update({ marginLeft: defaultMargin, marginRight: defaultMargin })}
                  className="text-sm font-semibold text-primary-700 hover:text-primary-800 underline"
                >
                  Back to {defaultMargin} mm
                </button>
              )}
            </div>
          </SettingRow>
        )}
      </SettingsSection>

      {/* Preview */}
      {usesDesignedPrintout && (
        <SettingsSection id="preview" icon={faWindowMaximize} title={desktop ? 'Receipt preview' : 'Browser printing'}>
          <ToggleRow
            label="Show the receipt before printing"
            hint={desktop
              ? 'Off: receipts print as soon as a sale completes. On: a preview opens first; its Print button uses the printer above, and "Choose printer" opens the Windows print dialog.'
              : 'Browsers always show their print dialog. In it, choose the receipt printer and leave Margins and Scale on Default; the browser remembers these for next time.'}
            checked={showPreview}
            onChange={setShowPreview}
          />
        </SettingsSection>
      )}

      {/* Direct printer */}
      {usesDirect && (
        <SettingsSection id="thermal" icon={faPlug} title="Thermal printer connection">
          <SettingRow
            label="Text size on direct printouts"
            hint={'A thermal printer has two built-in fonts, so direct printing cannot use every size. "Follow Receipt Settings" uses the small font when the font size in the management app (Setup → Receipts) is under 7pt. The store logo prints above the name on direct printouts as well.'}
            stack
          >
            <Segmented value={settings.thermalTextSize || 'auto'} onChange={(v) => update({ thermalTextSize: v })} options={THERMAL_TEXT_OPTIONS} />
          </SettingRow>

          <SettingRow label="Connection" hint={settings.connectionMode === 'network' ? 'A printer on the network, by its IP address.' : 'A printer installed on this computer.'} stack>
            <Segmented
              value={settings.connectionMode}
              onChange={(v) => { update({ connectionMode: v }); setStatus(null); }}
              options={CONNECTION_OPTIONS.map((option) => ({
                ...option,
                label: (
                  <span className="inline-flex items-center gap-2">
                    <FontAwesomeIcon icon={option.value === 'usb' ? faPlug : faNetworkWired} className="w-4 h-4" />
                    {option.label}
                  </span>
                ),
              }))}
            />
          </SettingRow>

          {settings.connectionMode === 'usb' ? (
            <SettingRow
              label="Windows printer"
              hint="The printer's name as shown in Windows Settings → Printers & scanners. Install the printer's driver first."
              stack
            >
              {usbPrinterOptions.length > 0 ? (
                <select
                  value={usbPrinterOptions.includes(settings.printerName) ? settings.printerName : ''}
                  onChange={(e) => update({ printerName: e.target.value })}
                  className={fieldClass}
                >
                  <option value="" disabled>Select the receipt printer</option>
                  {usbPrinterOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={settings.printerName}
                  onChange={(e) => update({ printerName: e.target.value })}
                  placeholder="XP-80C"
                  className={fieldClass}
                />
              )}
            </SettingRow>
          ) : (
            <SettingRow label="Printer address" stack>
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-2">
                  <span className="block text-sm font-semibold text-neutral-600 mb-1">IP address</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={settings.ip}
                    onChange={(e) => update({ ip: e.target.value })}
                    placeholder="192.168.1.100"
                    className={fieldClass}
                  />
                </label>
                <label>
                  <span className="block text-sm font-semibold text-neutral-600 mb-1">Port</span>
                  <input
                    type="number"
                    value={settings.port}
                    onChange={(e) => update({ port: e.target.value })}
                    placeholder="9100"
                    className={fieldClass}
                  />
                </label>
              </div>
            </SettingRow>
          )}

          <div className="px-5 py-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => checkPrinter(settings)}
              disabled={checking}
              className="h-11 px-5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-semibold"
            >
              {checking ? 'Checking…' : 'Check printer'}
            </button>
            <StatusBadge status={status} />
          </div>

          <p className="px-5 py-3.5 text-sm text-neutral-500">
            Direct printing uses the printer&apos;s built-in font. The logo and the font family chosen in Receipt Settings
            appear on {desktop ? 'Windows printer' : 'browser'} printouts only; font size and bold text are applied on direct printouts too.
          </p>
        </SettingsSection>
      )}

      {/* Actions: stays at the bottom of the screen while scrolling */}
      <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 px-4 sm:px-6 py-3 bg-white border-t border-neutral-200">
        <div className="flex flex-wrap items-center gap-3">
          <SaveState dirty={dirty} />
          <span className="text-xs text-neutral-500 hidden md:inline">The test receipt uses the settings on this page, even before you save.</span>
          <div className="flex flex-wrap gap-2 ml-auto">
            <button
              onClick={handleResetDefaults}
              className="h-11 px-4 text-neutral-600 rounded-lg hover:bg-neutral-100 flex items-center gap-2 font-semibold"
            >
              <FontAwesomeIcon icon={faRotateLeft} className="w-4 h-4" />
              Reset
            </button>
            <button
              onClick={handleTestPrint}
              disabled={testPrinting}
              className="h-11 px-5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-semibold flex items-center gap-2"
            >
              <FontAwesomeIcon icon={faReceipt} className="w-4 h-4" />
              {testPrinting ? 'Printing…' : 'Print test receipt'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="h-11 px-6 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-bold flex items-center gap-2"
            >
              <FontAwesomeIcon icon={faFloppyDisk} className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
