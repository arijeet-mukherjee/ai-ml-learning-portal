"use client";

import { useMemo, useState } from "react";
import { Choice, LabFrame, Readout, Slider } from "./LabKit";
import { LABS } from "@/lib/labs";
import { fmt } from "@/lib/stats";

/**
 * m9 · One kernel, slid across one image, with the arithmetic shown.
 *
 * The whole of a convolution layer is here: a window of pixels is multiplied
 * element-by-element with a small grid of weights and summed into one number of
 * the feature map. The presets are the classical fixed filters so the reader can
 * see what a kernel *is* before being told the network learns its own.
 */
type ShapeId = "seven" | "cross" | "diagonal" | "square";
type KernelId = "identity" | "vedge" | "hedge" | "blur" | "sharpen" | "emboss";

const N = 9; // input is N x N

/** Small binary-ish images drawn by hand, as 0..1 intensities. */
const SHAPES: Record<ShapeId, { label: string; rows: string[] }> = {
  seven: {
    label: "a 7",
    rows: [
      ".........",
      ".#######.",
      ".......#.",
      "......#..",
      ".....#...",
      "....#....",
      "....#....",
      "....#....",
      ".........",
    ],
  },
  cross: {
    label: "a cross",
    rows: [
      ".........",
      "....#....",
      "....#....",
      "....#....",
      ".#######.",
      "....#....",
      "....#....",
      "....#....",
      ".........",
    ],
  },
  diagonal: {
    label: "a diagonal",
    rows: [
      "#........",
      ".#.......",
      "..#......",
      "...#.....",
      "....#....",
      ".....#...",
      "......#..",
      ".......#.",
      "........#",
    ],
  },
  square: {
    label: "a square",
    rows: [
      ".........",
      ".#######.",
      ".#.....#.",
      ".#.....#.",
      ".#.....#.",
      ".#.....#.",
      ".#.....#.",
      ".#######.",
      ".........",
    ],
  },
};

const KERNELS: Record<
  KernelId,
  { label: string; k: number[][]; note: string }
> = {
  identity: {
    label: "identity",
    k: [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ],
    note: "Copies the centre pixel. The control case: nothing is detected.",
  },
  vedge: {
    label: "vertical edge",
    k: [
      [1, 0, -1],
      [2, 0, -2],
      [1, 0, -1],
    ],
    note: "Sobel. Fires where intensity changes left-to-right, so it finds vertical strokes.",
  },
  hedge: {
    label: "horizontal edge",
    k: [
      [1, 2, 1],
      [0, 0, 0],
      [-1, -2, -1],
    ],
    note: "The same filter turned 90°, so it finds horizontal strokes.",
  },
  blur: {
    label: "blur (box)",
    k: [
      [1 / 9, 1 / 9, 1 / 9],
      [1 / 9, 1 / 9, 1 / 9],
      [1 / 9, 1 / 9, 1 / 9],
    ],
    note: "A plain average. Weights sum to 1, so brightness is preserved and detail is lost.",
  },
  sharpen: {
    label: "sharpen",
    k: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
    note: "Centre boosted, neighbours subtracted — exaggerates whatever the blur would smooth.",
  },
  emboss: {
    label: "emboss",
    k: [
      [-2, -1, 0],
      [-1, 1, 1],
      [0, 1, 2],
    ],
    note: "Asymmetric, so it responds to one diagonal direction and not the other.",
  },
};

const CELL = 20;

const shade = (v: number, lo: number, hi: number) => {
  const t = hi === lo ? 0 : (v - lo) / (hi - lo);
  return `color-mix(in srgb, var(--accent) ${Math.round(t * 85)}%, transparent)`;
};

/** One grid of values, optionally with a window outlined. */
function Grid({
  data,
  highlight,
  lo,
  hi,
  label,
}: {
  data: number[][];
  highlight?: { r: number; c: number; size: number };
  lo: number;
  hi: number;
  label: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${data.length * CELL + 2} ${data.length * CELL + 2}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      {data.map((row, r) =>
        row.map((v, c) => (
          <rect
            key={`${r}-${c}`}
            x={c * CELL + 1}
            y={r * CELL + 1}
            width={CELL - 1}
            height={CELL - 1}
            fill={shade(v, lo, hi)}
            stroke="var(--line)"
            strokeWidth="0.5"
          />
        )),
      )}
      {highlight ? (
        <rect
          x={highlight.c * CELL + 1}
          y={highlight.r * CELL + 1}
          width={highlight.size * CELL - 1}
          height={highlight.size * CELL - 1}
          fill="none"
          stroke="var(--warn)"
          strokeWidth="2"
        />
      ) : null}
    </svg>
  );
}

const parse = (rows: string[]) =>
  rows.map((r) => [...r].map((c) => (c === "#" ? 1 : 0)));

export default function ConvolutionExplorer() {
  const [shape, setShape] = useState<ShapeId>("seven");
  const [kernelId, setKernelId] = useState<KernelId>("vedge");
  const [pad, setPad] = useState(0);
  const [step, setStep] = useState(0);
  const [relu, setRelu] = useState(false);

  const kernel = KERNELS[kernelId].k;
  const img = useMemo(() => parse(SHAPES[shape].rows), [shape]);

  /** Zero padding, exactly as nn.Conv2d(padding=p) applies it. */
  const padded = useMemo(() => {
    if (pad === 0) return img;
    const size = N + 2 * pad;
    const out = Array.from({ length: size }, () =>
      new Array<number>(size).fill(0),
    );
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) out[r + pad][c + pad] = img[r][c];
    return out;
  }, [img, pad]);

  const outSize = padded.length - 3 + 1; // stride 1, kernel 3

  /** The feature map, and the per-window products for the highlighted step. */
  const { featureMap, windowSum } = useMemo(() => {
    const map: number[][] = [];
    for (let r = 0; r < outSize; r++) {
      const row: number[] = [];
      for (let c = 0; c < outSize; c++) {
        let acc = 0;
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++)
            acc += padded[r + i][c + j] * kernel[i][j];
        row.push(relu ? Math.max(0, acc) : acc);
      }
      map.push(row);
    }
    const total = outSize * outSize;
    const idx = Math.min(step, total - 1);
    const wr = Math.floor(idx / outSize);
    const wc = idx % outSize;
    const prod: { px: number; w: number }[] = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        prod.push({ px: padded[wr + i][wc + j], w: kernel[i][j] });
    return {
      featureMap: map,
      products: prod,
      windowSum: prod.reduce((a, p) => a + p.px * p.w, 0),
    };
  }, [padded, kernel, outSize, step, relu]);

  const total = outSize * outSize;
  const idx = Math.min(step, total - 1);
  const winR = Math.floor(idx / outSize);
  const winC = idx % outSize;

  const range = useMemo(() => {
    const flat = featureMap.flat();
    return { lo: Math.min(...flat, 0), hi: Math.max(...flat, 1) };
  }, [featureMap]);

  return (
    <LabFrame
      title={LABS.convolve.title}
      how={LABS.convolve.how}
      notice="Switch to the vertical-edge kernel on the square: the left and right sides light up and the top and bottom go dark. The same kernel on the diagonal responds only weakly. That selectivity — one small grid of weights answering one question about a patch — is the entire idea a CNN scales up."
      onReset={() => {
        setShape("seven");
        setKernelId("vedge");
        setPad(0);
        setStep(0);
        setRelu(false);
      }}
      stage={
        <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr]">
          <div
            className="rounded-[var(--radius-sm)] border p-3"
            style={{ borderColor: "var(--line)", background: "var(--ink-2)" }}
          >
            <div
              className="mb-2 font-mono text-[11px]"
              style={{ color: "var(--muted-2)" }}
            >
              input {padded.length}×{padded.length}
              {pad ? ` (${pad} zero pad)` : ""}
            </div>
            <Grid
              data={padded}
              highlight={{ r: winR, c: winC, size: 3 }}
              lo={0}
              hi={1}
              label={`The input image, with the current ${3}×${3} window outlined`}
            />
          </div>

          <div
            className="flex flex-col justify-center gap-2 rounded-[var(--radius-sm)] border p-3"
            style={{ borderColor: "var(--line)", background: "var(--ink-2)" }}
          >
            <div
              className="font-mono text-[11px]"
              style={{ color: "var(--muted-2)" }}
            >
              kernel 3×3
            </div>
            <table className="border-collapse font-mono text-[12px]">
              <tbody>
                {kernel.map((row, r) => (
                  <tr key={r}>
                    {row.map((w, c) => (
                      <td
                        key={c}
                        className="border px-2 py-1 text-center tabular-nums"
                        style={{
                          borderColor: "var(--line)",
                          color:
                            w > 0
                              ? "var(--good)"
                              : w < 0
                                ? "var(--danger)"
                                : "var(--muted-2)",
                        }}
                      >
                        {Number.isInteger(w) ? w : fmt(w, 2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div
              className="font-mono text-[11px]"
              style={{ color: "var(--accent-2)" }}
            >
              Σ = {fmt(windowSum, 2)}
            </div>
          </div>

          <div
            className="rounded-[var(--radius-sm)] border p-3"
            style={{ borderColor: "var(--line)", background: "var(--ink-2)" }}
          >
            <div
              className="mb-2 font-mono text-[11px]"
              style={{ color: "var(--muted-2)" }}
            >
              feature map {outSize}×{outSize}
            </div>
            <Grid
              data={featureMap}
              highlight={{ r: winR, c: winC, size: 1 }}
              lo={range.lo}
              hi={range.hi}
              label="The feature map this kernel produces"
            />
          </div>
        </div>
      }
      controls={
        <>
          <Choice<ShapeId>
            label="Input image"
            value={shape}
            onChange={(v) => {
              setShape(v);
              setStep(0);
            }}
            options={(Object.keys(SHAPES) as ShapeId[]).map((k) => ({
              value: k,
              label: SHAPES[k].label,
            }))}
          />
          <Choice<KernelId>
            label="Kernel"
            value={kernelId}
            onChange={setKernelId}
            options={(Object.keys(KERNELS) as KernelId[]).map((k) => ({
              value: k,
              label: KERNELS[k].label,
            }))}
          />
          <Slider
            label="Window position"
            value={idx}
            min={0}
            max={Math.max(0, total - 1)}
            step={1}
            onChange={setStep}
            display={`row ${winR}, col ${winC}`}
            hint="Step the kernel across the image one position at a time."
          />
          <Slider
            label="Zero padding"
            value={pad}
            min={0}
            max={2}
            step={1}
            onChange={(v) => {
              setPad(v);
              setStep(0);
            }}
            display={`padding = ${pad}`}
            hint="padding=1 keeps the feature map the same size as the input."
          />
          <Choice<"off" | "on">
            label="ReLU on the output"
            value={relu ? "on" : "off"}
            onChange={(v) => setRelu(v === "on")}
            options={[
              { value: "off", label: "raw" },
              { value: "on", label: "ReLU" },
            ]}
          />
          <p className="text-[13.5px]" style={{ color: "var(--muted)" }}>
            {KERNELS[kernelId].note}
          </p>
        </>
      }
      readout={
        <Readout
          items={[
            { label: "Output size", value: `${outSize} × ${outSize}` },
            {
              label: "Window Σ (this position)",
              value: fmt(windowSum, 2),
              tone: "accent",
            },
            {
              label: "Multiply–adds per position",
              value: "9",
            },
            {
              label: "Multiply–adds total",
              value: `${(outSize * outSize * 9).toLocaleString()}`,
            },
            {
              label: "Weights in this kernel",
              value: "9 (+1 bias)",
              tone: "good",
            },
            {
              label: "Weights if fully connected",
              value: `${(N * N * outSize * outSize).toLocaleString()}`,
              tone: "danger",
            },
          ]}
        />
      }
    />
  );
}
