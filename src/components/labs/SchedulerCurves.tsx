"use client";

import { useMemo, useState } from "react";
import { Choice, LabFrame, Readout, Slider, Stage } from "./LabKit";
import { LABS } from "@/lib/labs";
import { fmt } from "@/lib/stats";

/**
 * m8 · The four learning-rate schedules the lecture compares, drawn together.
 *
 * Formulas follow torch.optim.lr_scheduler exactly:
 *   StepLR            lr₀ · γ^⌊epoch/step_size⌋
 *   ExponentialLR     lr₀ · γ^epoch
 *   CosineAnnealingLR η_min + ½(lr₀ − η_min)(1 + cos(π·epoch/T_max))
 */
type SchedId = "constant" | "step" | "cosine" | "exponential";

const COLOURS: Record<SchedId, string> = {
  constant: "var(--muted-2)",
  step: "var(--accent)",
  cosine: "var(--accent-2)",
  exponential: "var(--warn)",
};

const LABEL: Record<SchedId, string> = {
  constant: "Constant",
  step: "StepLR",
  cosine: "CosineAnnealingLR",
  exponential: "ExponentialLR",
};

export default function SchedulerCurves() {
  const [epochs, setEpochs] = useState(30);
  const [lr0, setLr0] = useState(0.1);
  const [stepSize, setStepSize] = useState(10);
  const [gammaStep, setGammaStep] = useState(0.2);
  const [gammaExp, setGammaExp] = useState(0.9);
  const [focus, setFocus] = useState<SchedId>("step");

  const series = useMemo(() => {
    const out: Record<SchedId, number[]> = {
      constant: [],
      step: [],
      cosine: [],
      exponential: [],
    };
    for (let e = 0; e < epochs; e++) {
      out.constant.push(lr0);
      out.step.push(lr0 * gammaStep ** Math.floor(e / stepSize));
      out.cosine.push(0.5 * lr0 * (1 + Math.cos((Math.PI * e) / epochs)));
      out.exponential.push(lr0 * gammaExp ** e);
    }
    return out;
  }, [epochs, lr0, stepSize, gammaStep, gammaExp]);

  const W = 620;
  const H = 260;
  const PAD = 44;

  const x = (e: number) =>
    PAD + (e / Math.max(1, epochs - 1)) * (W - PAD * 1.4);
  const y = (lr: number) => H - 30 - (lr / lr0) * (H - 60);

  const path = (vals: number[]) =>
    vals
      .map(
        (v, e) => `${e === 0 ? "M" : "L"}${x(e).toFixed(1)},${y(v).toFixed(1)}`,
      )
      .join(" ");

  const finals = (Object.keys(series) as SchedId[]).map((k) => ({
    id: k,
    final: series[k][epochs - 1],
    /** Sum of the learning rates — how much total travel the schedule allows. */
    total: series[k].reduce((a, b) => a + b, 0),
  }));
  const focused = finals.find((f) => f.id === focus)!;

  return (
    <LabFrame
      title={LABS.schedulers.title}
      how={LABS.schedulers.how}
      notice="All four start at the same learning rate and differ only in how they give it up. StepLR holds still then drops off a cliff; cosine eases down and flattens at the end, which is why it so often wins; exponential at γ=0.9 has thrown away 95% of the rate by epoch 30 — check the final column before trusting it."
      onReset={() => {
        setEpochs(30);
        setLr0(0.1);
        setStepSize(10);
        setGammaStep(0.2);
        setGammaExp(0.9);
        setFocus("step");
      }}
      stage={
        <Stage
          viewBox={`0 0 ${W} ${H}`}
          label="Learning-rate schedules compared over the training run"
        >
          <line
            x1={PAD}
            x2={W - 20}
            y1={H - 30}
            y2={H - 30}
            stroke="var(--line-strong)"
          />
          <line
            x1={PAD}
            x2={PAD}
            y1={20}
            y2={H - 30}
            stroke="var(--line-strong)"
          />
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line
                x1={PAD}
                x2={W - 20}
                y1={y(lr0 * f)}
                y2={y(lr0 * f)}
                stroke="var(--line)"
                strokeDasharray="3 5"
              />
              <text
                x={PAD - 6}
                y={y(lr0 * f) + 4}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill="var(--muted-2)"
              >
                {fmt(lr0 * f, 3)}
              </text>
            </g>
          ))}

          {(Object.keys(series) as SchedId[]).map((k) => (
            <path
              key={k}
              d={path(series[k])}
              fill="none"
              stroke={COLOURS[k]}
              strokeWidth={k === focus ? 2.8 : 1.4}
              opacity={k === focus ? 1 : 0.45}
              strokeDasharray={k === "constant" ? "6 4" : undefined}
            />
          ))}

          <text
            x={PAD}
            y={16}
            fontSize="11"
            fontFamily="monospace"
            fill="var(--muted-2)"
          >
            learning rate
          </text>
          <text
            x={W - 20}
            y={H - 10}
            textAnchor="end"
            fontSize="10.5"
            fontFamily="monospace"
            fill="var(--muted-2)"
          >
            epoch {epochs}
          </text>
        </Stage>
      }
      controls={
        <>
          <Choice<SchedId>
            label="Highlight"
            value={focus}
            onChange={setFocus}
            options={(Object.keys(LABEL) as SchedId[]).map((k) => ({
              value: k,
              label: LABEL[k],
            }))}
          />
          <Slider
            label="Epochs"
            value={epochs}
            min={10}
            max={60}
            step={5}
            onChange={setEpochs}
            display={`${epochs}`}
          />
          <Slider
            label="Initial learning rate"
            value={lr0}
            min={0.01}
            max={0.5}
            step={0.01}
            onChange={setLr0}
            display={fmt(lr0, 2)}
          />
          <Slider
            label="StepLR · step_size"
            value={stepSize}
            min={2}
            max={20}
            step={1}
            onChange={setStepSize}
            display={`every ${stepSize} epochs`}
          />
          <Slider
            label="StepLR · gamma"
            value={gammaStep}
            min={0.1}
            max={0.9}
            step={0.05}
            onChange={setGammaStep}
            display={fmt(gammaStep, 2)}
          />
          <Slider
            label="ExponentialLR · gamma"
            value={gammaExp}
            min={0.8}
            max={0.99}
            step={0.01}
            onChange={setGammaExp}
            display={fmt(gammaExp, 2)}
          />
        </>
      }
      readout={
        <Readout
          items={[
            {
              label: LABEL[focus],
              value: `starts ${fmt(lr0, 3)}`,
              tone: "accent",
            },
            {
              label: "Final learning rate",
              value: fmt(focused.final, 5),
              tone: "warn",
            },
            {
              label: "Fraction remaining",
              value: `${fmt((focused.final / lr0) * 100, 1)}%`,
            },
            {
              label: "Total travel (Σ lr)",
              value: fmt(focused.total, 2),
              tone: "good",
            },
            { label: "StepLR final", value: fmt(series.step[epochs - 1], 5) },
            { label: "Cosine final", value: fmt(series.cosine[epochs - 1], 5) },
          ]}
        />
      }
    />
  );
}
