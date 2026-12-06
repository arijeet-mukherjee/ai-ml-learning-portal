"use client";

import { useMemo, useState } from "react";
import { LabFrame, Readout, Slider, Stage } from "./LabKit";
import { LABS } from "@/lib/labs";

/**
 * m9 · The output-size formula, made turnable.
 *
 *   out = floor((in − K + 2P) / S) + 1
 *
 * and alongside it the two numbers people forget to check: how large a region of
 * the original image one output pixel can see (the receptive field), and how the
 * parameter count depends on channels but not on image size.
 */
export default function ConvShapeCalculator() {
  const [input, setInput] = useState(28);
  const [kernel, setKernel] = useState(3);
  const [stride, setStride] = useState(1);
  const [pad, setPad] = useState(1);
  const [layers, setLayers] = useState(2);
  const [cin, setCin] = useState(1);
  const [cout, setCout] = useState(32);
  const [pool, setPool] = useState(true);

  /** Walk the stack layer by layer, optionally halving with 2×2 max-pool. */
  const stack = useMemo(() => {
    const rows: {
      layer: string;
      size: number;
      receptive: number;
      params: number;
    }[] = [];
    let size = input;
    let receptive = 1;
    let jump = 1; // how many input pixels one step at this depth covers
    let inCh = cin;
    for (let l = 1; l <= layers; l++) {
      const next = Math.floor((size - kernel + 2 * pad) / stride) + 1;
      if (next < 1) break;
      receptive += (kernel - 1) * jump;
      jump *= stride;
      const params = cout * (inCh * kernel * kernel) + cout; // weights + biases
      rows.push({ layer: `conv ${l}`, size: next, receptive, params });
      size = next;
      inCh = cout;
      if (pool) {
        const pooled = Math.floor(size / 2);
        if (pooled >= 1) {
          receptive += jump; // the 2x2 window adds one more step of reach
          jump *= 2;
          size = pooled;
          rows.push({ layer: `pool ${l}`, size, receptive, params: 0 });
        }
      }
    }
    return rows;
  }, [input, kernel, stride, pad, layers, cin, cout, pool]);

  const final = stack.length ? stack[stack.length - 1] : null;
  const convParams = stack.reduce((a, r) => a + r.params, 0);
  /** The classifier head that a flatten feeds, for the usual 1024-unit layer. */
  const flatten = final ? final.size * final.size * cout : 0;
  const headParams = flatten * 1024 + 1024;

  const sameSize =
    Math.floor((input - kernel + 2 * pad) / stride) + 1 === input;

  const W = 620;
  const H = 150;

  return (
    <LabFrame
      title={LABS.convshape.title}
      how={LABS.convshape.how}
      notice="Set kernel 3, stride 1, padding 1 and the size never changes — that is why almost every modern architecture uses exactly those numbers and leaves the shrinking to the pooling layers. Then watch the receptive field: two stacked 3×3 layers see a 5×5 patch for 18 weights, where one 5×5 layer would need 25."
      onReset={() => {
        setInput(28);
        setKernel(3);
        setStride(1);
        setPad(1);
        setLayers(2);
        setCin(1);
        setCout(32);
        setPool(true);
      }}
      stage={
        <div className="space-y-3">
          <Stage
            viewBox={`0 0 ${W} ${H}`}
            label="How the feature-map size shrinks through the stack"
          >
            {(() => {
              const items = [
                { layer: "input", size: input, receptive: 1, params: 0 },
                ...stack,
              ];
              const maxSize = Math.max(...items.map((i) => i.size));
              const slotW = (W - 40) / items.length;
              return items.map((it, i) => {
                const px = Math.max(8, (it.size / maxSize) * 84);
                const cx = 20 + slotW * i + slotW / 2;
                return (
                  <g key={i}>
                    <rect
                      x={cx - px / 2}
                      y={H / 2 - px / 2 - 8}
                      width={px}
                      height={px}
                      rx="3"
                      fill={
                        it.layer.startsWith("pool")
                          ? "var(--warn-soft)"
                          : "var(--accent-soft)"
                      }
                      stroke={
                        it.layer.startsWith("pool")
                          ? "var(--warn)"
                          : "var(--accent)"
                      }
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={H - 26}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontFamily="monospace"
                      fill="var(--muted)"
                    >
                      {it.size}×{it.size}
                    </text>
                    <text
                      x={cx}
                      y={H - 12}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="monospace"
                      fill="var(--muted-2)"
                    >
                      {it.layer}
                    </text>
                  </g>
                );
              });
            })()}
          </Stage>

          <div
            className="overflow-x-auto rounded-[var(--radius-sm)] border"
            style={{ borderColor: "var(--line)" }}
          >
            <table className="w-full border-collapse font-mono text-[12.5px]">
              <thead>
                <tr style={{ background: "var(--panel)" }}>
                  {["layer", "output", "receptive field", "params"].map((h) => (
                    <th
                      key={h}
                      className="border-b px-3 py-1.5 text-left font-normal"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--muted-2)",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stack.map((r, i) => (
                  <tr key={i}>
                    <td
                      className="border-t px-3 py-1.5"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {r.layer}
                    </td>
                    <td
                      className="border-t px-3 py-1.5"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {r.size}×{r.size}
                    </td>
                    <td
                      className="border-t px-3 py-1.5"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--accent-2)",
                      }}
                    >
                      {r.receptive}×{r.receptive}
                    </td>
                    <td
                      className="border-t px-3 py-1.5"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {r.params ? r.params.toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Input size"
            value={input}
            min={8}
            max={64}
            step={4}
            onChange={setInput}
            display={`${input}×${input}`}
          />
          <Slider
            label="Kernel K"
            value={kernel}
            min={1}
            max={7}
            step={2}
            onChange={setKernel}
            display={`${kernel}×${kernel}`}
          />
          <Slider
            label="Stride S"
            value={stride}
            min={1}
            max={3}
            step={1}
            onChange={setStride}
            display={`${stride}`}
          />
          <Slider
            label="Padding P"
            value={pad}
            min={0}
            max={3}
            step={1}
            onChange={setPad}
            display={`${pad}`}
            hint="K=3, P=1, S=1 keeps the size."
          />
          <Slider
            label="Conv layers"
            value={layers}
            min={1}
            max={5}
            step={1}
            onChange={setLayers}
            display={`${layers}`}
          />
          <Slider
            label="Input channels"
            value={cin}
            min={1}
            max={3}
            step={1}
            onChange={setCin}
            display={cin === 1 ? "1 (grayscale)" : `${cin}`}
          />
          <Slider
            label="Output channels"
            value={cout}
            min={4}
            max={128}
            step={4}
            onChange={setCout}
            display={`${cout} filters`}
          />
          <Slider
            label="2×2 max-pool after each conv"
            value={pool ? 1 : 0}
            min={0}
            max={1}
            step={1}
            onChange={(v) => setPool(v === 1)}
            display={pool ? "on" : "off"}
          />
        </>
      }
      readout={
        <Readout
          items={[
            {
              label: "out = ⌊(in − K + 2P)/S⌋ + 1",
              value: `${Math.floor((input - kernel + 2 * pad) / stride) + 1}`,
              tone: "accent",
            },
            {
              label: "Size preserved?",
              value: sameSize ? "yes" : "no",
              tone: sameSize ? "good" : "warn",
            },
            {
              label: "Final feature map",
              value: final ? `${final.size}×${final.size}×${cout}` : "—",
            },
            {
              label: "Receptive field",
              value: final ? `${final.receptive}×${final.receptive}` : "—",
              tone: "good",
            },
            { label: "Conv parameters", value: convParams.toLocaleString() },
            {
              label: "Flatten → 1024 head",
              value: headParams.toLocaleString(),
              tone: headParams > convParams * 4 ? "danger" : "warn",
            },
          ]}
        />
      }
    />
  );
}
