/**
 * Controls shared by System Settings and Printer Settings.
 *
 * Built for a touch till: every control is a large tap target. Small option lists are rows of
 * buttons rather than drop-downs, on/off settings are switches, and numbers have − / + buttons.
 * They use plain colours and borders, with no blur or heavy shadows, so they stay quick on the
 * older till computers.
 */

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';

/** A card holding one group of settings, with an icon, a title and a line saying what it covers. */
export function SettingsSection({ id, icon, iconClass = 'text-primary-600 bg-primary-50', title, description, children, aside }) {
  return (
    <section id={id} className="scroll-mt-24 bg-white border border-neutral-200 rounded-xl">
      <header className="flex items-start gap-3 px-5 pt-4 pb-3 border-b border-neutral-100">
        {icon && (
          <span className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${iconClass}`}>
            <FontAwesomeIcon icon={icon} className="w-5 h-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-neutral-900 leading-tight">{title}</h2>
          {description && <p className="text-sm text-neutral-500 mt-0.5">{description}</p>}
        </div>
        {aside}
      </header>
      <div className="divide-y divide-neutral-100">{children}</div>
    </section>
  );
}

/**
 * One setting: its name and what it does on the left, the control on the right. With `stack` the
 * control goes under the text, for wide controls such as a row of options.
 */
export function SettingRow({ icon, iconClass = 'text-neutral-500', label, hint, children, stack = false }) {
  return (
    <div className={`px-5 py-3.5 ${stack ? 'space-y-2.5' : 'flex items-center gap-4'}`}>
      <div className={`flex items-start gap-3 ${stack ? '' : 'min-w-0 flex-1'}`}>
        {icon && <FontAwesomeIcon icon={icon} className={`w-4 h-4 mt-1 flex-shrink-0 ${iconClass}`} />}
        <div className="min-w-0">
          <div className="font-semibold text-neutral-800">{label}</div>
          {hint && <div className="text-sm text-neutral-500 mt-0.5">{hint}</div>}
        </div>
      </div>
      <div className={stack ? '' : 'flex-shrink-0'}>{children}</div>
    </div>
  );
}

/** An on/off switch. */
export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center flex-shrink-0 w-14 h-8 rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-50 ${
        checked ? 'bg-primary-600' : 'bg-neutral-300'
      }`}
    >
      <span
        className={`inline-block w-6 h-6 bg-white rounded-full shadow transition-transform duration-150 ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
      <span className="sr-only">{checked ? 'On' : 'Off'}</span>
    </button>
  );
}

/** A switch on a whole row, so tapping anywhere on the row flips it. */
export function ToggleRow({ icon, iconClass, label, hint, checked, onChange, disabled }) {
  return (
    <div
      className={`px-5 py-3.5 flex items-center gap-4 ${disabled ? 'opacity-60' : 'cursor-pointer hover:bg-neutral-50'}`}
      onClick={() => !disabled && onChange(!checked)}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {icon && <FontAwesomeIcon icon={icon} className={`w-4 h-4 mt-1 flex-shrink-0 ${iconClass || 'text-neutral-500'}`} />}
        <div className="min-w-0">
          <div className="font-semibold text-neutral-800">{label}</div>
          {hint && <div className="text-sm text-neutral-500 mt-0.5">{hint}</div>}
        </div>
      </div>
      {/* the row already flips it; stop the switch's own click from flipping it back */}
      <span onClick={(event) => event.stopPropagation()}>
        <Toggle checked={checked} onChange={onChange} label={typeof label === 'string' ? label : undefined} disabled={disabled} />
      </span>
    </div>
  );
}

/**
 * A row of options, one of which is chosen. options: [{ value, label, hint? }].
 * `fill` stretches the buttons across the row.
 */
export function Segmented({ value, onChange, options, fill = true, size = 'md' }) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm sm:text-base';
  return (
    <div role="radiogroup" className={`${fill ? 'flex' : 'inline-flex'} flex-wrap gap-1 p-1 bg-neutral-100 rounded-lg`}>
      {options.map((option) => {
        const active = String(value) === String(option.value);
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            title={option.hint}
            className={`${fill ? 'flex-1' : ''} min-w-[4.5rem] ${pad} rounded-md font-semibold transition-colors duration-150 ${
              active ? 'bg-white text-primary-700 shadow-sm ring-1 ring-primary-200' : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/60'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A number with − / + buttons, kept between min and max. With `editable` the number can also be
 * typed, for values far from where they start.
 */
export function Stepper({ value, onChange, min, max, step = 1, unit = '', format, editable = false, label }) {
  const number = Number(value);
  const safe = Number.isFinite(number) ? number : min;
  const set = (next) => onChange(Math.min(max, Math.max(min, Math.round(next / step) * step)));
  const shown = format ? format(safe) : `${Number.isInteger(step) ? safe : safe.toFixed(1)}${unit}`;
  const btn = 'w-11 h-11 flex items-center justify-center rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 disabled:opacity-40 disabled:hover:bg-neutral-100';
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className={btn} onClick={() => set(safe - step)} disabled={safe <= min} aria-label={label ? `${label}: less` : 'Less'}>
        <FontAwesomeIcon icon={faMinus} className="w-4 h-4" />
      </button>
      {editable ? (
        <span className="inline-flex items-center gap-1">
          <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-label={label}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => set(safe)}
            className="w-20 h-11 text-center text-lg font-bold text-neutral-900 tabular-nums border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
          {unit && <span className="text-sm font-semibold text-neutral-500">{unit.trim()}</span>}
        </span>
      ) : (
        <div className="min-w-[5rem] text-center text-lg font-bold text-neutral-900 tabular-nums" aria-label={label}>{shown}</div>
      )}
      <button type="button" className={btn} onClick={() => set(safe + step)} disabled={safe >= max} aria-label={label ? `${label}: more` : 'More'}>
        <FontAwesomeIcon icon={faPlus} className="w-4 h-4" />
      </button>
    </div>
  );
}

/** A pill that is either on or off, for picking several things from a set. */
export function ChipToggle({ checked, onChange, children }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`px-4 py-2.5 rounded-full border-2 font-semibold text-sm transition-colors duration-150 ${
        checked ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-300'
      }`}
    >
      {children}
    </button>
  );
}

/** A large selectable card, for choosing one of a few options that each need a line of explanation. */
export function OptionCard({ checked, onSelect, icon, title, description, badge }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={`w-full text-left flex items-start gap-3 p-4 rounded-xl border-2 transition-colors duration-150 ${
        checked ? 'border-primary-500 bg-primary-50' : 'border-neutral-200 bg-white hover:border-neutral-300'
      }`}
    >
      <span className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${checked ? 'border-primary-600' : 'border-neutral-300'}`}>
        {checked && <span className="w-2.5 h-2.5 rounded-full bg-primary-600" />}
      </span>
      {icon && <FontAwesomeIcon icon={icon} className={`w-5 h-5 mt-0.5 flex-shrink-0 ${checked ? 'text-primary-600' : 'text-neutral-400'}`} />}
      <span className="min-w-0">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-neutral-900">{title}</span>
          {badge && <span className="text-[0.7rem] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{badge}</span>}
        </span>
        {description && <span className="block text-sm text-neutral-500 mt-0.5">{description}</span>}
      </span>
    </button>
  );
}

/** "Unsaved changes" / "All changes saved" next to the Save button. */
export function SaveState({ dirty, savedLabel = 'All changes saved' }) {
  return dirty ? (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
      <span className="w-2 h-2 rounded-full bg-amber-500" />
      Unsaved changes
    </span>
  ) : (
    <span className="hidden sm:inline-flex items-center gap-2 text-sm text-neutral-500">
      <span className="w-2 h-2 rounded-full bg-emerald-500" />
      {savedLabel}
    </span>
  );
}
