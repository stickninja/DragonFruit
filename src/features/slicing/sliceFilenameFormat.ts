/** The template is stored separately from printer and material profiles. */
export const SLICE_FILENAME_FORMAT_STORAGE_KEY = 'dragonfruit:slice-filename-format:v1';
export const DEFAULT_SLICE_FILENAME_FORMAT = '{printer_name}_{timestamp}_{material_name}_{layer_height}mm';

export type SliceFilenameContext = {
  printerName: string;
  materialName: string;
  layerHeightMm: number;
  timestamp: Date;
  /** One-based index. Supplying it guarantees a distinct output for each plate. */
  plateIndex?: number;
  plateName?: string;
  /** Output extension, used to place an implicit plate suffix before it. */
  extension?: string;
  /** When true (e.g. colliding multi-plate batch export), appends `_plateNN` if `{plate_index}` is omitted or truncated. */
  ensurePlateSuffix?: boolean;
};

export type SliceFilenameResult = {
  basename: string | null;
  error: string | null;
  warning: string | null;
};

export const SLICE_FILENAME_TOKENS = ['printer_name', 'timestamp', 'material_name', 'layer_height', 'layer_height_um', 'plate_index', 'plate_name'] as const;
const TOKENS = SLICE_FILENAME_TOKENS;
type Token = typeof TOKENS[number];
const TOKEN_SET = new Set<string>(TOKENS);
const UNSAFE_LITERAL_RE = /[<>:"/\\|?*\u0000-\u001f\u007f]/;
const MAX_BASENAME_BYTES = 220;
const MAX_BASENAME_UTF16_UNITS = 220;
const SLICE_FILENAME_FORMAT_EVENT = 'dragonfruit:slice-filename-format-changed';

export type SliceFilenameHeightUnit = 'mm' | 'um';

export function inferSliceFilenameHeightUnit(format: string): SliceFilenameHeightUnit {
  return format.includes('{layer_height_um}') ? 'um' : 'mm';
}

/** Keeps a saved pattern and the unit selector in sync, including legacy `um` suffixes. */
export function convertSliceFilenameHeightUnit(format: string, unit: SliceFilenameHeightUnit): string {
  return unit === 'mm'
    ? format.replace(/\{layer_height_um\}(?:µm|um)?/g, '{layer_height}mm')
    : format.replace(/\{layer_height\}(?:mm|µm|um)?/g, '{layer_height_um}µm')
      .replace(/\{layer_height_um\}um/g, '{layer_height_um}µm');
}

export function subscribeSliceFilenameFormat(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SLICE_FILENAME_FORMAT_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(SLICE_FILENAME_FORMAT_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function getSavedSliceFilenameFormat(): string {
  if (typeof window === 'undefined') return DEFAULT_SLICE_FILENAME_FORMAT;
  try {
    return window.localStorage.getItem(SLICE_FILENAME_FORMAT_STORAGE_KEY) ?? DEFAULT_SLICE_FILENAME_FORMAT;
  } catch {
    return DEFAULT_SLICE_FILENAME_FORMAT;
  }
}

export function saveSliceFilenameFormat(format: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SLICE_FILENAME_FORMAT_STORAGE_KEY, format);
    window.dispatchEvent(new Event(SLICE_FILENAME_FORMAT_EVENT));
  } catch {
    // Slicing still works for this session when storage is unavailable.
  }
}

export function formatSliceTimestamp(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}-${two(date.getHours())}${two(date.getMinutes())}${two(date.getSeconds())}`;
}

function formatMillimeters(value: number): string {
  // At least three fractional places keeps common resin heights readable;
  // more precise heights retain their significant decimal digits.
  const precise = value.toFixed(6).replace(/0+$/g, '').replace(/\.$/, '');
  const [whole, fraction = ''] = precise.split('.');
  return `${whole}.${fraction.padEnd(3, '0')}`;
}

/** Removes path syntax while preserving letters from international profile names. */
export function sanitizeSliceFilenameBase(raw: string, reservedSuffix = ''): string {
  const cleaned = raw.normalize('NFC')
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[. _]+|[. _]+$/g, '');
  const deviceSafe = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(cleaned)
    ? `_${cleaned}`
    : cleaned;
  const encoder = new TextEncoder();
  let shortened = '';
  let byteCount = 0;
  for (const character of deviceSafe) {
    const characterBytes = encoder.encode(character).length;
    if (byteCount + characterBytes + encoder.encode(reservedSuffix).length > MAX_BASENAME_BYTES
      || shortened.length + character.length + reservedSuffix.length > MAX_BASENAME_UTF16_UNITS) break;
    shortened += character;
    byteCount += characterBytes;
  }
  shortened = shortened.replace(/[. _]+$/g, '');
  if (!shortened) return `slice_export${reservedSuffix}`;
  return `${shortened}${reservedSuffix}`;
}

export function resolveSliceOutputExtension(printerOutputFormat: string | null | undefined, selectedOutputFormat: string | null | undefined): string {
  return printerOutputFormat?.trim() || selectedOutputFormat?.trim() || 'slice';
}

/** The exporter owns the extension; a template ending in it is not doubled. */
export function appendSliceExtension(basename: string, rawExtension: string): string {
  const extension = rawExtension.replace(/^\.+/, '').replace(/[^a-z0-9]/gi, '').slice(0, 20).toLowerCase() || 'slice';
  const suffix = `.${extension}`;
  const withoutExtension = basename.toLowerCase().endsWith(suffix.toLowerCase())
    ? basename.slice(0, -suffix.length)
    : basename;
  return `${sanitizeSliceFilenameBase(withoutExtension)}${suffix}`;
}

export function resolveSliceFilenameFormat(format: string, context: SliceFilenameContext): SliceFilenameResult {
  if (!format.trim()) return { basename: null, error: 'Enter a filename format.', warning: null };
  if (format.length > 500) return { basename: null, error: 'Filename format is too long (500 characters maximum).', warning: null };

  const plateIndex = Number.isInteger(context.plateIndex) && (context.plateIndex ?? 0) > 0
    ? context.plateIndex!
    : undefined;
  const values: Record<Token, string> = {
    printer_name: context.printerName || 'Printer',
    material_name: context.materialName || 'Material',
    timestamp: formatSliceTimestamp(context.timestamp),
    layer_height: Number.isFinite(context.layerHeightMm) && context.layerHeightMm > 0
      ? formatMillimeters(context.layerHeightMm)
      : '0.050',
    layer_height_um: Number.isFinite(context.layerHeightMm) && context.layerHeightMm > 0
      ? String(Number((context.layerHeightMm * 1000).toFixed(6)))
      : '50',
    plate_index: plateIndex != null
      ? String(plateIndex).padStart(2, '0')
      : '01',
    plate_name: context.plateName || `Plate_${plateIndex ?? 1}`,
  };
  let expanded = '';
  let adjustedProfileName = false;
  for (let index = 0; index < format.length;) {
    const char = format[index];
    if (char === '}') return { basename: null, error: 'Unexpected “}” in filename format.', warning: null };
    if (char !== '{') {
      if (UNSAFE_LITERAL_RE.test(char)) {
        return { basename: null, error: 'The format contains a path separator or a character that cannot be used in a filename.', warning: null };
      }
      expanded += char;
      index += 1;
      continue;
    }
    const close = format.indexOf('}', index + 1);
    if (close < 0) return { basename: null, error: 'A placeholder is missing its closing “}”.', warning: null };
    const token = format.slice(index + 1, close);
    if (!TOKEN_SET.has(token)) {
      return { basename: null, error: `Unknown placeholder {${token}}. Use one of the listed placeholders.`, warning: null };
    }
    const value = values[token as Token];
    const safeValue = sanitizeSliceFilenameBase(value);
    adjustedProfileName ||= value !== safeValue;
    expanded += safeValue;
    index = close + 1;
  }
  if (!expanded.replace(/[. _]/g, '')) {
    return { basename: null, error: 'The format does not produce a usable filename.', warning: null };
  }
  const hasPlateIndex = format.includes('{plate_index}');
  const indexMayBeTruncated = expanded.length > MAX_BASENAME_UTF16_UNITS
    || new TextEncoder().encode(expanded).length > MAX_BASENAME_BYTES;
  const plateSuffix = context.ensurePlateSuffix === true && plateIndex != null && (!hasPlateIndex || indexMayBeTruncated)
    ? `_plate${String(plateIndex).padStart(2, '0')}`
    : '';
  const extension = context.extension?.trim().replace(/^\.+/, '').toLowerCase() ?? '';
  const extensionSuffix = extension && expanded.toLowerCase().endsWith(`.${extension}`) ? `.${extension}` : '';
  const baseWithoutExtension = extensionSuffix ? expanded.slice(0, -extensionSuffix.length) : expanded;
  const reservedSuffix = `${plateSuffix}${extensionSuffix}`;
  const basename = sanitizeSliceFilenameBase(baseWithoutExtension, reservedSuffix);
  return {
    basename,
    error: null,
    warning: adjustedProfileName || basename !== `${baseWithoutExtension}${reservedSuffix}`
      ? 'Unsafe characters or excess length were adjusted for the filename.'
      : null,
  };
}

/** Resolves a multi-plate batch and appends plate indices only when the formatted outputs collide. */
export function resolveBatchSliceFilenames(
  format: string,
  contexts: readonly SliceFilenameContext[],
  rawExtension: string,
): { results: SliceFilenameResult[]; ensurePlateSuffix: boolean } {
  const results = contexts.map((ctx) => resolveSliceFilenameFormat(format, { ...ctx, ensurePlateSuffix: false }));
  if (results.some((entry) => !entry.basename)) {
    return { results, ensurePlateSuffix: false };
  }
  const names = results.map((entry) => appendSliceExtension(entry.basename!, rawExtension).toLowerCase());
  if (new Set(names).size < names.length) {
    const disambiguated = contexts.map((ctx) => resolveSliceFilenameFormat(format, { ...ctx, ensurePlateSuffix: true }));
    return { results: disambiguated, ensurePlateSuffix: true };
  }
  return { results, ensurePlateSuffix: false };
}
