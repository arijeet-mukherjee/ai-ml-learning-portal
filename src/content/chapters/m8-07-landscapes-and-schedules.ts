import type { Chapter } from "@/types/content";

export const landscapesAndSchedules: Chapter = {
  slug: "landscapes-and-schedules",
  title: "Loss landscapes, batch size and learning-rate schedules",
  description:
    "Convex versus non-convex surfaces, why the starting point matters, what batch size really buys you, RMSProp alongside Momentum and Adam, and the four schedulers compared on one axis.",
  icon: "⌇",
  order: 7,
  moduleId: "m8",
  estimatedMinutes: 26,
  prerequisites: ["training-and-optimizers"],
  sourceRefs: [
    "MODULE_2/Optimization_and_Regularization_Reorganized_final.ipynb §§ 1–4, 8–12",
    "Gradient_based_optimizers_and_regularization_for_neural_networks_resources/Q-A-22nd-Nov.pdf",
  ],
  islpChapters: ["Ch 10.7"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "Why the same network gives two different answers",
      blocks: [
        {
          type: "bigIdea",
          content:
            "In a convex bowl, where you start does not matter. Once the surface has more than one dip, the starting point and the step size stop being details and become part of the answer.",
        },
        {
          type: "prose",
          html: "Every optimiser in the previous chapter assumed one thing quietly: that walking downhill gets you somewhere worth being. For linear and logistic regression that is a theorem — the loss is convex, there is one minimum, and any sensible learning rate finds it.<br><br>A neural network's loss is not convex. It has many local minima, long narrow valleys and wide flat plateaus, and the particular one you land in depends on where you started and how big your steps were. That is why two runs of the same architecture on the same data give different numbers, and why <code>torch.manual_seed(0)</code> is the first line of the lecture notebook.",
        },
        {
          type: "table",
          headers: ["", "Convex (Modules 4–5)", "Non-convex (a network)"],
          rows: [
            [
              "Minima",
              "Exactly one, and it is global",
              "Many local minima and saddle points",
            ],
            [
              "Starting point",
              "Irrelevant — all roads lead there",
              "Decides which minimum you reach",
            ],
            [
              "Reproducibility",
              "Same weights every run",
              "Same weights only with a fixed seed",
            ],
            [
              "Learning rate",
              "Too big diverges, otherwise fine",
              "Too big diverges, too small gets stuck in the first dip",
            ],
          ],
        },
        {
          type: "memoryHook",
          content:
            "A convex loss has one valley, so the walk is a formality. A network's loss is a mountain range, so the walk is the method.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "How it works",
      blocks: [
        {
          type: "heading",
          level: 3,
          content: "Starting point and step size, on one surface",
        },
        {
          type: "prose",
          html: "The lecture's playground uses <code>x² + y² + 10·sin(x)·cos(y)</code> — a bowl with ripples cut into it, which is the smallest honest model of a network's loss. Start at (4, 4) with a learning rate of 0.1 and plain SGD settles into whichever ripple it happens to fall into. Start somewhere else and it settles elsewhere. Neither run is wrong; they are different answers to the same question.",
        },
        {
          type: "prose",
          html: "That is the setting in which the optimisers of the previous chapter earn their keep. Momentum carries speed across a shallow ripple instead of stopping in it. Adam scales each coordinate separately, so a direction that has seen small gradients still gets a usable step. Neither <i>guarantees</i> the global minimum — nothing does — but both make the result depend less on luck.",
        },
        { type: "widget", lab: "optimizers" },
        {
          type: "heading",
          level: 3,
          content: "RMSProp, the one between Momentum and Adam",
        },
        {
          type: "prose",
          html: "The previous chapter covered SGD, Momentum and Adam. The missing middle is RMSProp, and it is worth knowing because Adam is literally RMSProp plus Momentum.",
        },
        {
          type: "formula",
          title: "The four update rules, side by side",
          lines: `SGD        w ← w − η·g

Momentum   v ← γv + η·g                      (γ = 0.9)
           w ← w − v

RMSProp    s ← βs + (1 − β)·g²                (β = 0.9)
           w ← w − η·g / (√s + ε)

Adam       m ← β₁m + (1 − β₁)·g               (β₁ = 0.9)
           s ← β₂s + (1 − β₂)·g²              (β₂ = 0.999)
           m̂ = m/(1 − β₁ᵗ),  ŝ = s/(1 − β₂ᵗ)   ← bias correction
           w ← w − η·m̂ / (√ŝ + ε)`,
        },
        {
          type: "prose",
          html: "Read RMSProp's second line carefully: the step is divided by the square root of a running average of <i>squared</i> gradients. A weight whose gradient has been consistently large gets a smaller step; one that has barely moved gets a larger one. That is per-parameter adaptation, and it is what rescues directions that plain SGD would crawl along.<br><br>Adam's bias correction exists because <code>m</code> and <code>s</code> both start at zero, which biases the first few steps towards zero. Dividing by <code>1 − βᵗ</code> undoes that, and since β₂ = 0.999, the correction matters for the first few hundred steps and then fades.",
        },
        {
          type: "memoryHook",
          content:
            "Momentum remembers direction. RMSProp remembers magnitude. Adam remembers both.",
          detail:
            "Which is exactly why Adam's defaults (β₁ = 0.9, β₂ = 0.999, ε = 1e-8) are the two other algorithms' defaults bolted together.",
        },
        {
          type: "heading",
          level: 3,
          content: "Batch size: what it actually trades",
        },
        {
          type: "table",
          headers: [
            "Variant",
            "Data per step",
            "Update frequency",
            "Gradient noise",
            "Memory",
          ],
          rows: [
            ["Batch GD", "Full dataset", "Once per epoch", "Low", "High"],
            [
              "Mini-batch GD",
              "A subset (e.g. 64)",
              "Many per epoch",
              "Medium",
              "Medium — the sweet spot",
            ],
            ["SGD", "A single sample", "Many per epoch", "High", "Low"],
          ],
          caption:
            "The update rule never changes; only the quality of the gradient estimate does.",
        },
        {
          type: "formula",
          title: "The same rule, a different estimate",
          lines: `w ← w − η · (1/|B|) Σ_{i ∈ B} ∇Lᵢ(w)

|B| = N  → batch GD      (one exact step per epoch)
|B| = 1  → SGD           (N noisy steps per epoch)
|B| = 64 → mini-batch    (N/64 reasonably good steps per epoch)`,
        },
        {
          type: "prose",
          html: "The lecture trains the same network on 2,000 MNIST samples at batch sizes 16, 64 and 256 and compares the loss curves. The pattern is the one to carry away: <b>larger batches give smoother curves and slower progress per epoch</b>, because an epoch contains fewer updates. Smaller batches are noisier and often arrive sooner — and the noise itself is mildly regularising, because a gradient estimated from 16 samples never points exactly at the training set's minimum.",
        },
        {
          type: "trap",
          html: 'A student asked: "how is SGD faster when it uses a single data point per iteration?" The honest answer from the Q&amp;A is that it often is not. Speed depends on the data, the batch size, the optimiser and the hardware — one sample per step means many more steps and no vectorisation, so a GPU sits idle. Mini-batch is the default because it uses the hardware <i>and</i> keeps some noise.',
        },
        { type: "heading", level: 3, content: "Learning-rate schedules" },
        {
          type: "prose",
          html: "One learning rate has to do two incompatible jobs: cover ground early, and settle precisely late. A schedule lets it do one and then the other.",
        },
        {
          type: "formula",
          title: "The four the lecture compares",
          lines: `Constant          lr = lr₀

StepLR            lr = lr₀ · γ^⌊epoch / step_size⌋      (γ = 0.2, every 10 epochs)

ExponentialLR     lr = lr₀ · γ^epoch                    (γ = 0.9)

CosineAnnealingLR lr = ½·lr₀·(1 + cos(π · epoch / T_max))`,
        },
        { type: "widget", lab: "schedulers" },
        {
          type: "prose",
          html: "Cosine annealing is the one to reach for by default, and the lab shows why: it spends its early epochs near the full learning rate, decays smoothly rather than in cliffs, and <i>flattens near zero at the end</i> — which is exactly the behaviour you want when the model is close and needs to stop moving. StepLR's cliffs show up as visible kinks in the loss curve. ExponentialLR at γ = 0.9 has given away 95% of its rate by epoch 30, which is often more than you meant.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "a scheduler in the training loop",
            code: `optimizer = optim.SGD(model.parameters(), lr=0.1)
scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

for epoch in range(epochs):
    for batch_x, batch_y in loader:
        optimizer.zero_grad()
        loss = criterion(model(batch_x), batch_y)
        loss.backward()
        optimizer.step()          # step the WEIGHTS, once per batch
    scheduler.step()              # step the LEARNING RATE, once per epoch
    print(epoch, optimizer.param_groups[0]["lr"])`,
            caption:
              "The two `.step()` calls are at different levels: the optimiser steps per batch, the scheduler per epoch. Calling the scheduler inside the batch loop decays the rate hundreds of times faster than you intended — a common and silent bug.",
          },
        },
        {
          type: "notebookRef",
          slug: "optimization-and-regularization",
          cells: "sections 1–4 and 8–12",
          note: "Convex/non-convex playgrounds, the learning-rate sweep, the batch-size comparison, the four optimizers and the four schedulers — every figure in this chapter, runnable.",
        },
      ],
    },
    {
      id: "when",
      kind: "when",
      title: "When it goes wrong",
      blocks: [
        {
          type: "list",
          items: [
            "<b>Stepping the scheduler per batch.</b> As above. Check by printing <code>optimizer.param_groups[0]['lr']</code> once per epoch.",
            "<b>Reading a loss plateau as convergence.</b> The lecture's own run sat at 2.30 — chance level for ten classes — for three epochs before anything happened. A flat start is a symptom of a small learning rate or an unlucky initialisation, not of being finished.",
            "<b>Comparing optimisers at one learning rate.</b> Adam's good range (≈1e-3) and SGD's (≈1e-2 to 1e-1) differ by an order of magnitude. A comparison at a single rate measures which optimiser suited that rate.",
            "<b>Decaying too early.</b> A schedule that has given up most of its rate by the time the model starts learning will never recover. Plot the rate next to the loss, as the notebook does.",
            "<b>Expecting the global minimum.</b> Nothing in this chapter finds it. The question the Q&amp;A puts well is not whether you stopped at a local minimum but <i>how good that solution is for your problem</i>.",
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.7",
          detail:
            "ISLP's deep-learning chapter covers stochastic gradient descent and the role of the learning rate; the Deep Learning Book's optimization chapter (Goodfellow et al., ch. 8) is the fuller treatment of why adaptive methods exist.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "On the real notebook",
      blocks: [
        {
          type: "prose",
          html: "The lecture runs every comparison on the same 2,000-sample MNIST subset with a 784 → 128 → 64 → 10 network, so the only thing changing between curves is the knob under test.",
        },
        {
          type: "result",
          headers: ["Experiment", "Settings compared", "What the curves show"],
          rows: [
            [
              "Learning rate (batch GD, 30 epochs)",
              "0.001 · 0.05 · 0.1 · 0.5",
              "0.001 barely moves; 0.5 is unstable; the middle two work",
            ],
            [
              "GD variant (lr 0.01, 20 epochs)",
              "batch (2000) · mini-batch (64) · SGD (1)",
              "Batch is smoothest and slowest per epoch; SGD is noisiest; mini-batch wins",
            ],
            [
              "Batch size (mini-batch, lr 0.01)",
              "16 · 64 · 256",
              "Smaller batch, noisier curve, faster early progress",
            ],
            [
              "Optimizer (batch 64, lr 0.001, 30 epochs)",
              "SGD · Momentum · RMSProp · Adam",
              "Adam and RMSProp drop fastest at this rate; plain SGD lags",
            ],
            [
              "Scheduler (batch 64, lr₀ 0.1, 30 epochs)",
              "constant · StepLR · cosine · exponential",
              "Loss and learning-rate curves plotted side by side",
            ],
          ],
          caption:
            "From Optimization_and_Regularization_Reorganized_final.ipynb, sections 8–12.",
        },
        {
          type: "prose",
          html: "Note what the optimizer comparison does <i>not</i> show: that Adam is better. It shows that at <code>lr = 0.001</code>, Adam and RMSProp converge faster than SGD — which is what you would expect, because 0.001 is Adam's natural range and an order of magnitude below SGD's. Run the same comparison with each optimiser at its own sensible rate and the gap narrows considerably.",
        },
        {
          type: "notebookCells",
          slug: "optimization-and-regularization",
          cells: [14, 15, 16, 17, 18],
          note: "All five comparisons with their plots: learning rate, GD variant, batch size, optimizer, scheduler.",
        },
      ],
    },
    {
      id: "practice",
      kind: "practice",
      title: "Practice project",
      blocks: [
        {
          type: "list",
          ordered: true,
          items: [
            "Reproduce the learning-rate sweep on the 2,000-sample subset. <b>Success:</b> four curves on one axis, and you can say which rate you would ship and why.",
            "Run the batch-size comparison at 16, 64 and 256. <b>Success:</b> you can state how many updates per epoch each one performs, and the arithmetic matches the curve's smoothness.",
            "Add RMSProp to the optimizer comparison and then re-run it giving each optimiser its own learning rate (SGD 0.05, Momentum 0.01, RMSProp 0.001, Adam 0.001). <b>Success:</b> the ranking changes, and you can explain why the first comparison was unfair.",
            "Train with cosine annealing and plot the loss and the learning rate on twin axes. <b>Success:</b> you can point at the epoch where the decay starts to matter.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Fix every seed and train the same architecture five times, then five more times with the seed left free. The spread of the second group is the non-convexity, measured.",
            "Implement the four update rules from scratch on the 2D surface <code>x² + y² + 10·sin(x)·cos(y)</code> and compare your paths against the lab's. The notebook's <code>optimize_2d</code> helper is the reference.",
            "Add warm-up: hold the learning rate low for the first two epochs, then switch to cosine. This is what large-batch training does in practice, and it is six lines.",
          ],
        },
      ],
    },
    {
      id: "recap",
      kind: "recap",
      title: "Recap",
      blocks: [
        {
          type: "list",
          items: [
            "A convex loss has one valley, so the walk is a formality. A network's loss is a mountain range, so the walk is the method.",
            "Momentum remembers direction. RMSProp remembers magnitude. Adam remembers both.",
            "Batch size changes the quality of the gradient estimate, never the update rule.",
            "optimizer.step() runs per batch; scheduler.step() runs per epoch.",
            "Cosine decays smoothly and flattens at the end, which is why it is the sane default.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "How does Adam relate to Momentum and RMSProp?",
              a: "It is both at once: a first-moment estimate m (Momentum's remembered direction) and a second-moment estimate s (RMSProp's remembered magnitude), each bias-corrected because both start at zero.",
            },
            {
              q: "Why does RMSProp divide by the square root of the squared-gradient average?",
              a: "To give every parameter its own effective step size. A weight with consistently large gradients gets damped; one with small gradients gets amplified, so no direction is left crawling.",
            },
            {
              q: "Is SGD faster than mini-batch because it uses one sample per step?",
              a: "Usually not. One sample means far more steps and no vectorisation, so the hardware idles. Mini-batch is the default because it uses the hardware and still keeps some useful gradient noise.",
            },
            {
              q: "Where does scheduler.step() belong, and what happens if you misplace it?",
              a: "Once per epoch, outside the batch loop. Inside it, the learning rate decays once per batch — hundreds of times faster than intended — and the model stops learning early.",
            },
            {
              q: "Why can two runs of the same network give different accuracies?",
              a: "The loss is non-convex, so the initialisation and the order of the mini-batches decide which local minimum you reach. Fixing the seed makes a run reproducible; it does not make it optimal.",
            },
          ],
        },
      ],
    },
  ],
};
