import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '@lingui/react';
import { i18n } from '@/i18n';
import { DEFAULT_MATERIAL_ANTI_ALIASING_SETTINGS } from '@/features/profiles/profileStore';
import { getProfileLocalMaterialSettingsAdapter } from '@/features/plugins/pluginRegistry';
import { createCtbTimingConfig } from '@/features/slicing/ctbTiming';
import {
  MaterialProfileIdentitySection,
  ReplacementMaterialEditorShell,
  type MaterialDraft,
} from './profileFormAtoms';
import { CtbTimingEditor } from './CtbTimingEditor';

const config = createCtbTimingConfig({ lightOffDelaySec: 20 }, { lightOffDelaySec: 30 });
config.enabled = true;
config.overrides = [{ id: 'slow-lift', name: 'Slow lift', startLayer: 7, endLayer: 40, values: { lightOffDelaySec: 38.4 }, motion: { liftSpeedMmMin: 60 }, pwmPercent: 0 }];

const baseDraft: MaterialDraft = {
  name: 'Rapid',
  brand: 'Acme',
  currencyCode: 'USD',
  bottlePrice: 35,
  bottleCapacityMl: 1000,
  resinFamily: 'standard',
  scaleCompensationPct: { x: 0, y: 0, z: 0 },
  layerHeightMm: 0.05,
  normalExposureSec: 2,
  bottomExposureSec: 25,
  bottomLayerCount: 6,
  liftDistanceMm: 6,
  liftSpeedMmMin: 60,
  retractSpeedMmMin: 150,
  minimumAaAlphaPercent: 35,
  antiAliasingSettings: DEFAULT_MATERIAL_ANTI_ALIASING_SETTINGS,
  ctbTimingV1: config,
};

function render(view: 'defaults' | 'overrides') {
  return renderToStaticMarkup(<I18nProvider i18n={i18n}>
    <CtbTimingEditor draft={baseDraft} onDraftChange={() => {}} outputValues={{ '.ctb': {} }} adapter={null}
      settingsMode="simple" formatVersion="v5" view={view} />
  </I18nProvider>);
}

test('CTB defaults and range controls stay in separate tabs', () => {
  const defaults = render('defaults');
  assert.match(defaults, /Burn-in/);
  assert.match(defaults, /Startup dummy layer/);
  assert.doesNotMatch(defaults, /Slow lift/);

  const overrides = render('overrides');
  assert.match(overrides, /Slow lift/);
  assert.match(overrides, /Layer override ranges/);
  assert.match(overrides, /Calculate raw LOD/);
  assert.doesNotMatch(overrides, /Startup dummy layer/);
});

test('ReplacementMaterialEditorShell renders Light Settings PWM on simple tab across CTB modes and hides Wait Before Cure when CTB Timing is enabled', () => {
  for (const mode of ['simple', 'twostage', 'allfields', 'tilting'] as const) {
    const adapter = getProfileLocalMaterialSettingsAdapter('.ctb', mode);
    assert.ok(adapter, `adapter should exist for .ctb (${mode})`);
    for (const timingEnabled of [false, true]) {
      const html = renderToStaticMarkup(
        <I18nProvider i18n={i18n}>
          <ReplacementMaterialEditorShell
            tabs={[{ id: 'simple', title: 'Simple', order: 10 }, { id: 'meta', title: 'Meta', order: 1000 }]}
            activeTabId="simple"
            onActiveTabChange={() => {}}
            draft={{ ...baseDraft, ctbTimingV1: { ...config, enabled: timingEnabled } }}
            onDraftChange={() => {}}
            outputFormat=".ctb"
            settingsMode={mode}
            formatVersion="v5"
            adapter={adapter}
            localSettingsByOutput={{ '.ctb': {} }}
            onLocalSettingsByOutputChange={() => {}}
          />
        </I18nProvider>,
      );
      assert.match(html, /Light Settings/);
      assert.match(html, /Projector PWM \(%\)/);
      assert.match(html, /Burn-in Projector PWM \(%\)/);
      if (timingEnabled) {
        assert.doesNotMatch(html, /Wait Before Cure/);
      } else {
        assert.match(html, /Wait Before Cure/);
      }
    }
  }
});

test('MaterialProfileIdentitySection renders color preset selector, color name input, bottle fields, and compatible machines', () => {
  const html = renderToStaticMarkup(
    <I18nProvider i18n={i18n}>
      <MaterialProfileIdentitySection
        draft={baseDraft}
        onChange={() => {}}
        ownerPrinterId="p1"
        printerProfiles={[{ id: 'p1', name: 'Printer 1' }, { id: 'p2', name: 'Printer 2' }]}
      />
    </I18nProvider>,
  );
  assert.equal(html.match(/>Color</g)?.length, 1);
  assert.equal(html.match(/>Color name</g)?.length, 1);
  assert.ok(!/Color swatch/.test(html));
  assert.ok(!/Set swatch/.test(html));
  assert.match(html, /Bottle quantity/);
  assert.match(html, /Uncured density/);
  assert.match(html, /Compatible Machines/);
});
