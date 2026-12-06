"use client";

import { useMemo, useState } from "react";
import { Choice, LabButton, LabFrame, Readout, Slider } from "./LabKit";
import { LABS } from "@/lib/labs";
import { fmt, mean } from "@/lib/stats";
import { mulberry32 } from "@/lib/rng";

/**
 * m8 · Dropout on a 128-unit hidden layer, in train mode and eval mode.
 *
 * The part that surprises people is the rescaling: PyTorch divides the surviving
 * activations by (1 − p) during training so the layer's expected output is
 * unchanged, which is why nothing has to be adjusted at evaluation time. Both
 * numbers are on the readout.
 */
const UNITS = 128;
const COLS = 16;

export default function DropoutGrid() {
  const [p, setP] = useState(0.5);
  const [mode, setMode] = useState<"train" | "eval">("train");
  const [seed, setSeed] = useState(1);

  /** A fixed set of activations, so only the mask changes as p moves. */
  const activations = useMemo(() => {
    const rand = mulberry32(20241122);
    return Array.from({ length: UNITS }, () => rand() * 1.6);
  }, []);

  const { kept, out } = useMemo(() => {
    const rand = mulberry32(777 + seed);
    const keep: boolean[] = [];
    const values: number[] = [];
    for (let i = 0; i < UNITS; i++) {
      if (mode === "eval") {
        keep.push(true);
        values.push(activations[i]);
        continue;
      }
      const survive = rand() >= p;
      keep.push(survive);
      // Inverted dropout: scale the survivors up by 1/(1 − p).
      values.push(survive ? activations[i] / Math.max(1e-6, 1 - p) : 0);
    }
    return { kept: keep, out: values };
  }, [activations, p, mode, seed]);

  const droppedCount = kept.filter((k) => !k).length;
  const cell = 22;
  const rows = UNITS / COLS;

  return (
    <LabFrame
      title={LABS.dropout.title}
      how={LABS.dropout.how}
      notice="Raise p and watch the mean activation stay put: that is the 1/(1−p) rescaling doing its job, and it is why you never change anything at evaluation time. Then switch to eval — every unit is back, nothing is scaled, and the layer behaves deterministically."
      onReset={() => {
        setP(0.5);
        setMode("train");
        setSeed(1);
      }}
      stage={
        <div
          className="rounded-[var(--radius-sm)] border p-3"
          style={{ borderColor: "var(--line)", background: "var(--ink-2)" }}
        >
          <div
            className="mb-2 font-mono text-[11px]"
            style={{ color: "var(--muted-2)" }}
          >
            hidden layer · {UNITS} units · {mode} mode
          </div>
          <svg
            viewBox={`0 0 ${COLS * cell + 2} ${rows * cell + 2}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`A 128-unit hidden layer with ${droppedCount} units dropped`}
          >
            {out.map((v, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const alive = kept[i];
              const t = Math.min(1, v / 3.2);
              return (
                <rect
                  key={i}
                  x={c * cell + 1}
                  y={r * cell + 1}
                  width={cell - 2}
                  height={cell - 2}
                  rx="3"
                  fill={
                    alive
                      ? `color-mix(in srgb, var(--accent) ${Math.round(18 + t * 80)}%, transparent)`
                      : "transparent"
                  }
                  stroke={alive ? "var(--accent)" : "var(--danger)"}
                  strokeWidth={alive ? 0.8 : 1.4}
                  strokeDasharray={alive ? undefined : "3 2"}
                />
              );
            })}
          </svg>
          <div
            className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]"
            style={{ color: "var(--muted)" }}
          >
            <span>
              <span
                className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: "var(--accent)" }}
                aria-hidden
              />
              kept and rescaled — {UNITS - droppedCount}
            </span>
            <span>
              <span
                className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm border border-dashed"
                style={{ borderColor: "var(--danger)" }}
                aria-hidden
              />
              zeroed this pass — {droppedCount}
            </span>
          </div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Dropout probability p"
            value={p}
            min={0}
            max={0.9}
            step={0.05}
            onChange={setP}
            display={`p = ${fmt(p, 2)}`}
            hint="0.2–0.5 is the usual range. The lecture compares 0.0, 0.2, 0.5 and 0.8."
          />
          <Choice<"train" | "eval">
            label="Mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "train", label: "model.train()" },
              { value: "eval", label: "model.eval()" },
            ]}
          />
          <LabButton onClick={() => setSeed((s) => s + 1)}>
            New dropout mask
          </LabButton>
          <p className="text-[13.5px]" style={{ color: "var(--muted)" }}>
            Every forward pass draws a fresh mask, so a unit cannot rely on any
            particular neighbour being there. Press the button a few times at p
            = 0.5.
          </p>
        </>
      }
      readout={
        <Readout
          items={[
            {
              label: "Units zeroed",
              value: `${droppedCount} of ${UNITS}`,
              tone: "danger",
            },
            {
              label: "Observed drop rate",
              value: `${fmt((droppedCount / UNITS) * 100, 1)}%`,
            },
            {
              label: "Scale applied to survivors",
              value:
                mode === "train"
                  ? `×${fmt(1 / Math.max(1e-6, 1 - p), 2)}`
                  : "×1.00",
              tone: "accent",
            },
            {
              label: "Mean activation before",
              value: fmt(mean(activations), 3),
            },
            {
              label: "Mean activation after",
              value: fmt(mean(out), 3),
              tone: "good",
            },
            {
              label: "Expectation preserved?",
              value:
                Math.abs(mean(out) - mean(activations)) <
                0.25 * mean(activations)
                  ? "yes, within noise"
                  : "drifted — try a new mask",
              tone: "good",
            },
          ]}
        />
      }
    />
  );
}
