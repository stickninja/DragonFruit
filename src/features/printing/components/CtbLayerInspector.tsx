'use client';

import { useEffect, useState } from 'react';
import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import type { SliceExportArtifact } from '@/features/slicing/sliceExportOrchestrator';
import { readCtbLayerSettings, type CtbStoredLayerSettings } from '../ctbLayerSettingsBridge';
import { Card, CardHeader, IconButton } from '@/components/atoms';
import { useFloatingPanelCollapse } from '@/components/layout/FloatingPanelStack';

type Translate = (descriptor: MessageDescriptor) => string;

function formatFileLayerHeader(translate: Translate, layerNumber: number): string {
  return translate(msg`File layer ${layerNumber}`);
}

function formatModelLayerSuffix(translate: Translate, modelLayerNumber: number): string {
  return translate(msg` · Model layer ${modelLayerNumber}`);
}

function formatCtbHeaderSummary(translate: Translate, version: number, layerCount: number, perLayerSettings: boolean): string {
  return perLayerSettings
    ? translate(msg`CTB V${version} · ${layerCount} file layers · Stored layer record · Per-layer mode flag`)
    : translate(msg`CTB V${version} · ${layerCount} file layers · Stored layer record · Global mode flag`);
}

function formatInspectError(translate: Translate, error: string): string {
  return translate(msg`Unable to inspect this file: ${error}`);
}

export function CtbLayerInspector({ artifact, layerNumber, bodyMaxHeight = '22rem' }: { artifact: SliceExportArtifact; layerNumber: number; bodyMaxHeight?: string }) {
  const { _ } = useLingui();
  const [expanded, setExpanded] = useFloatingPanelCollapse(true);
  const path = artifact.nativeTempPath;
  const [result, setResult] = useState<{ artifact: SliceExportArtifact; path: string; layer: number; data?: CtbStoredLayerSettings; error?: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    void readCtbLayerSettings(path, layerNumber).then(
      (data) => { if (!cancelled) setResult({ artifact, path, layer: layerNumber, data }); },
      (error: unknown) => { if (!cancelled) setResult({ artifact, path, layer: layerNumber, error: String(error) }); },
    );
    return () => { cancelled = true; };
  }, [path, layerNumber, artifact]);
  // Never show the previous request's values while a new layer/file is loading.
  const current = result?.artifact === artifact && result.path === path && result.layer === layerNumber ? result : null;
  const layer = current?.data;
  const planned = artifact.ctbLayerPlan?.layers[layerNumber - 1];
  const number = (value: number) => Number(value.toFixed(4)).toString();
  return (
    <Card className="w-full">
      <CardHeader left={<>
        <IconButton onClick={() => setExpanded((previous) => !previous)} className="!p-0.5" title={expanded ? _(msg`Collapse layer settings`) : _(msg`Expand layer settings`)}>
          <svg className="w-3 h-3" style={{ color: expanded ? 'var(--accent)' : 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={expanded ? 'M19 9l-7 7-7-7' : 'M9 5l7 7-7 7'} />
          </svg>
        </IconButton>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-strong)' }}><Trans>Encoded layer settings</Trans></h3>
      </>} />
      {expanded && <section className="px-3 pb-3 space-y-2 text-xs overflow-y-auto custom-scrollbar" style={{ maxHeight: bodyMaxHeight, color: 'var(--text-strong)' }} aria-label={_(msg`Encoded CTB layer settings`)}>
      <p>
        {formatFileLayerHeader(_, layerNumber)}
        {planned ? (planned.isDummy || planned.modelLayerNumber == null ? <Trans> · Startup dummy (no model layer)</Trans> : formatModelLayerSuffix(_, planned.modelLayerNumber)) : null}
      </p>
      {!path && <p><Trans>Generated file path unavailable.</Trans></p>}
      {path && current?.error && <p role="alert">{formatInspectError(_, current.error)}</p>}
      {path && !current?.error && !layer && <p role="status"><Trans>Reading settings from generated file…</Trans></p>}
      {path && !current?.error && layer && <>
        <p style={{ color: 'var(--text-muted)' }}>{formatCtbHeaderSummary(_, layer.version, layer.layerCount, layer.perLayerSettings)}</p>
        {!layer.perLayerSettings && <p style={{ color: 'var(--text-muted)' }}><Trans>The file selects global settings mode; firmware may use global defaults instead of these stored layer values.</Trans></p>}
        <dl className="grid grid-cols-2 gap-x-2 gap-y-1">
          {([
            ['z', _(msg`Z`), `${number(layer.positionZMm)} mm`],
            ['exposure', _(msg`Exposure`), `${number(layer.exposureSec)} s`],
            ['light-off', _(msg`Light-off delay`), `${number(layer.lightOffDelaySec)} s`],
            ['wait-before', _(msg`Wait before cure`), `${number(layer.waitTimeBeforeCureSec)} s`],
            ['wait-after-cure', _(msg`Wait after cure`), `${number(layer.waitTimeAfterCureSec)} s`],
            ['wait-after-lift', _(msg`Wait after lift`), `${number(layer.waitTimeAfterLiftSec)} s`],
            ['lift-dist', _(msg`Lift distance 1 / 2`), `${number(layer.liftDistanceMm)} / ${number(layer.liftDistance2Mm)} mm`],
            ['lift-speed', _(msg`Lift speed 1 / 2`), `${number(layer.liftSpeedMmMin)} / ${number(layer.liftSpeed2MmMin)} mm/min`],
            ['retract-dist', _(msg`Retract distance 1 / 2`), `${number(Math.max(0, layer.liftDistanceMm + layer.liftDistance2Mm - layer.retractDistance2Mm))} / ${number(layer.retractDistance2Mm)} mm`],
            ['retract-speed', _(msg`Retract speed 1 / 2`), `${number(layer.retractSpeedMmMin)} / ${number(layer.retractSpeed2MmMin)} mm/min`],
            ['pwm', _(msg`PWM`), `${layer.pwm} / 255 (${(layer.pwm / 255 * 100).toFixed(1)}%)`],
          ] as const).map(([key, label, value]) => <div key={key} className="contents"><dt style={{ color: 'var(--text-muted)' }}>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p style={{ color: 'var(--text-muted)' }}><Trans>Values read from the generated file. Retract distance 1 is total lift minus retract distance 2.</Trans></p>
      </>}
      {artifact.ctbLayerPlan && <p style={{ color: 'var(--text-muted)' }}><Trans>CTB estimate uses exposure + all waits + the greater of motion time or light-off delay. Actual printer time depends on firmware.</Trans></p>}
      </section>}
    </Card>
  );
}
