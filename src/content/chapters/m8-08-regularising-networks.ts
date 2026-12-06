import type { Chapter } from "@/types/content";

export const regularisingNetworks: Chapter = {
  slug: "regularising-neural-networks",
  title: "Regularising a neural network",
  description:
    "Weight initialisation and symmetry breaking, L1 and L2 on a network's weights, dropout and the 1/(1−p) rescaling, data augmentation, and early stopping.",
  icon: "◫",
  order: 8,
  moduleId: "m8",
  estimatedMinutes: 28,
  prerequisites: ["landscapes-and-schedules", "overfitting-and-regularisation"],
  sourceRefs: [
    "MODULE_2/Optimization_and_Regularization_Reorganized_final.ipynb §§ 5, 6, 13–16",
    "Gradient_based_optimizers_and_regularization_for_neural_networks_resources/Q-A-22nd-Nov.pdf",
  ],
  islpChapters: ["Ch 10.7", "Ch 6"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "Why a network needs more help than a linear model",
      blocks: [
        {
          type: "bigIdea",
          content:
            "Regularisation is any change to the learning algorithm meant to reduce generalisation error without reducing training error. A network has enough capacity to memorise its training set, so it needs several of them at once.",
        },
        {
          type: "prose",
          html: "Module 4 regularised a linear model with one knob: α on the weights. A network has three structural reasons to need more than that.<br><br><b>It has far more parameters than examples.</b> The lecture's small network has 101,970 weights and is trained on 2,000 samples. Nothing stops it fitting the training set exactly.<br><br><b>Its loss is non-convex</b>, so where it ends up depends on where it started — which makes <i>initialisation</i> a form of regularisation.<br><br><b>Its units can collude.</b> Two neurons can learn to depend on each other in a way that works on the training set and nowhere else, which is the specific failure dropout was invented to break.",
        },
        {
          type: "formula",
          title: "The general form",
          lines: `J_reg(w, b) = Loss(y, ŷ)  +  λ · R(w)

R(w) = Σ|wⱼ|   → L1, sparse weights
R(w) = Σwⱼ²    → L2, small weights (weight decay)

and the ones with no λ at all: dropout, augmentation, early stopping`,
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
          content: "1 · Initialisation, and why symmetry must break",
        },
        {
          type: "prose",
          html: "Before the first forward pass the weights have to be <i>something</i>. The choice is not about getting the first predictions right — it is about letting signal and gradient travel through the network at all, and about making sure the neurons do not all learn the same thing.",
        },
        {
          type: "trap",
          html: "<b>Initialise every weight to zero and the network cannot learn.</b> Every neuron in a layer then computes the same output, receives the same gradient, and updates identically — forever. A hundred identical neurons have the capacity of one. This is the symmetry that random initialisation exists to break, and it is primarily symmetry <i>within</i> a layer.",
        },
        {
          type: "table",
          headers: ["Strategy", "What it does", "Use when"],
          rows: [
            ["Zeros", "All weights 0", "Biases only — never weights"],
            [
              "Random (uniform / normal)",
              "Small random values, symmetry broken",
              "The baseline; the scale still matters",
            ],
            [
              "Xavier / Glorot",
              "Variance scaled by fan-in + fan-out",
              "tanh or sigmoid activations",
            ],
            [
              "He / Kaiming",
              "Variance scaled by fan-in, tuned for ReLU",
              "ReLU networks — the default today",
            ],
            [
              "Orthogonal",
              "Rows kept mutually perpendicular",
              "Deep or recurrent stacks",
            ],
            [
              "Pre-trained",
              "Weights from another trained model",
              "Transfer learning",
            ],
          ],
        },
        {
          type: "prose",
          html: "The scale is the part people skip. Too small and the signal shrinks layer by layer until the gradient vanishes; too large and it grows until the loss becomes <code>nan</code>. He initialisation sets the variance to <code>2/fan_in</code> precisely so that a ReLU layer passes variance through roughly unchanged. PyTorch applies a sensible default to every <code>nn.Linear</code> and <code>nn.Conv2d</code> for you, which is why this usually only becomes visible when something is wrong.",
        },
        {
          type: "heading",
          level: 3,
          content: "2 · L1 and L2 on a network's weights",
        },
        {
          type: "prose",
          html: "The geometry is identical to Module 4's — L1's diamond has corners on the axes and produces exact zeros; L2's circle has none and shrinks everything a little. What changes is how you apply it.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "the two penalties, as the lecture writes them",
            code: `# L2 — built in, as weight_decay on the optimizer
optimizer_l2 = optim.Adam(model_l2.parameters(), lr=0.005, weight_decay=0.01)

# L1 — no built-in option, so add the penalty to the loss by hand
optimizer_l1 = optim.Adam(model_l1.parameters(), lr=0.005)
l1_lambda = 0.002
for epoch in range(20):
    for bx, by in loader:
        optimizer_l1.zero_grad()
        loss = criterion(model_l1(bx.view(bx.size(0), -1)), by)
        l1_penalty = sum(p.abs().sum() for p in model_l1.parameters())
        loss = loss + l1_lambda * l1_penalty
        loss.backward()
        optimizer_l1.step()`,
            caption:
              "L2 is one argument; L1 needs three extra lines because PyTorch has no `l1_decay`. That asymmetry is the whole reason weight decay is the one you see everywhere.",
          },
        },
        {
          type: "trap",
          html: "<code>weight_decay</code> applies to <b>every</b> parameter the optimizer was given, biases and normalisation scales included. Shrinking a bias towards zero biases the predictions for no benefit. Production code passes two parameter groups — one with decay for the weights, one without for biases and norm layers.",
        },
        {
          type: "prose",
          html: "The lecture trains three identical networks — no penalty, L1 at λ = 0.002, L2 at weight_decay = 0.01 — and plots the histogram of the first layer's weights. The shapes are the lesson: no penalty gives a broad spread; L2 gives the same shape squeezed towards zero; <b>L1 gives a spike at exactly zero</b> with a few survivors out in the tails. You can read which penalty was used from the histogram alone.",
        },
        { type: "heading", level: 3, content: "3 · Dropout" },
        {
          type: "prose",
          html: "Dropout randomly zeroes a fraction of the units in a layer on every training pass. A unit cannot learn to rely on a particular neighbour being present, because that neighbour disappears half the time — so the layer is pushed towards robust, redundant features instead of brittle co-adapted ones.",
        },
        { type: "widget", lab: "dropout" },
        {
          type: "formula",
          title: "Inverted dropout — what PyTorch actually does",
          lines: `training:    mask ~ Bernoulli(1 − p),   a ← a · mask / (1 − p)
evaluation:  a ← a                      (no mask, no scaling)

The 1/(1 − p) rescaling keeps E[a] unchanged, which is why nothing
has to be adjusted at test time.`,
        },
        {
          type: "memoryHook",
          content:
            "Dropout trains an ensemble of thinned networks and averages them for free.",
          detail:
            "Each forward pass uses a different random subnetwork; at evaluation, using all the units with no scaling approximates averaging over all of them.",
        },
        {
          type: "trap",
          html: "<b><code>model.eval()</code> is not optional.</b> Forget it and dropout stays active during validation and testing, so your metrics are computed on a randomly crippled network and come out worse — and noisier — than the model deserves. The same call also switches batch-norm from batch statistics to running statistics. <code>model.train()</code> switches both back.",
        },
        { type: "heading", level: 3, content: "4 · Data augmentation" },
        {
          type: "prose",
          html: "The other way to close the gap between capacity and data is to add data. Augmentation manufactures it: apply label-preserving transformations to the training inputs so the model sees more variation than you collected.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "augmentation as a transform",
            code: `from torchvision import transforms as T

aug = T.Compose([
    T.RandomRotation(degrees=10),           # a 7 rotated 10° is still a 7
    # T.RandomAffine(degrees=0, translate=(0.1, 0.1)),
])

# Applied to the TRAINING set only — the validation set must stay fixed,
# or you are measuring against a moving target.
train_dataset_aug = AugmentedMNISTDataset(train_subset, augment=True)
val_dataset       = AugmentedMNISTDataset(test_subset,  augment=False)`,
            caption:
              "The commented-out line is the professor's: translation is the obvious next augmentation for digits, and leaving it off is a deliberate simplification.",
          },
        },
        {
          type: "trap",
          html: "The transformation must <b>preserve the label</b>. Rotating a handwritten 7 by 10° leaves a 7; rotating it by 180° does not, and flipping a 6 horizontally gives something that is not a digit at all. For MNIST, horizontal flips are actively harmful — 2 and 5 become each other's mirror images. Augmentation encodes what you believe should not change the answer.",
        },
        { type: "heading", level: 3, content: "5 · Early stopping" },
        {
          type: "prose",
          html: "The cheapest regulariser of all: watch the validation loss and stop when it turns upward. Training loss almost always keeps falling; the epoch at which validation loss bottoms out is the model you want, and everything after it is memorisation.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "the checkpoint pattern from the CNN notebook",
            code: `val_losses = []
for epoch in range(num_epochs):
    train_one_epoch(...)
    epoch_val_loss = validate(...)
    val_losses.append(epoch_val_loss)

    # Keep the weights from the best epoch, not the last one.
    if epoch_val_loss == min(val_losses):
        torch.save(model.state_dict(), "cnn_model.pth")

# Evaluate the BEST checkpoint, not whatever the last epoch left behind.
model.load_state_dict(torch.load("cnn_model.pth"))`,
            caption:
              "This is early stopping without stopping early: train the full schedule, but only ever keep and evaluate the best epoch. It costs one file and removes the need to guess the epoch count.",
          },
        },
        {
          type: "notebookRef",
          slug: "optimization-and-regularization",
          cells: "sections 5, 6 and 13–16",
          note: "The L1/L2 weight histograms, the dropout activation grids at p = 0, 0.2, 0.5 and 0.8, the augmentation comparison and the bias–variance dartboards.",
        },
      ],
    },
    {
      id: "when",
      kind: "when",
      title: "Which one to reach for",
      blocks: [
        {
          type: "table",
          headers: ["Symptom", "Reach for", "Why"],
          rows: [
            [
              "Train ≫ validation, lots of parameters",
              "Weight decay, then dropout",
              "Both reduce effective capacity; decay is one argument",
            ],
            [
              "Train ≫ validation, little data",
              "Augmentation first",
              "More data beats a bigger penalty",
            ],
            [
              "Validation loss turns upward mid-run",
              "Early stopping / best-epoch checkpoint",
              "The best model already happened; just keep it",
            ],
            [
              "You need to know which features matter",
              "L1",
              "Exact zeros are a readable answer",
            ],
            [
              "Loss becomes nan in the first steps",
              "Initialisation and learning rate",
              "Not a regularisation problem at all",
            ],
            [
              "All neurons in a layer behave identically",
              "Non-zero random initialisation",
              "Symmetry was never broken",
            ],
          ],
        },
        {
          type: "list",
          items: [
            "<b>Stacking every regulariser at once.</b> Dropout 0.5 plus heavy weight decay plus aggressive augmentation on a small network underfits. Add one at a time and watch the gap.",
            "<b>Dropout on a small network.</b> Below a few hundred units per layer there may not be enough redundancy to spare; p = 0.5 then removes capacity you needed. The lecture's p = 0.8 run shows what that looks like.",
            "<b>Augmenting the validation set.</b> Then the metric moves for reasons that have nothing to do with the model.",
            "<b>Tuning λ or p on the test set.</b> They are hyperparameters like any other — validation only.",
            '<b>Forgetting <code>model.eval()</code>.</b> Worth repeating; it is the single most common cause of "my validation score is mysteriously bad".',
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.7 and Ch 6",
          detail:
            "ISLP's deep-learning chapter covers dropout and augmentation; chapter 6 is still the better treatment of why an L1 or L2 penalty shrinks a model's effective degrees of freedom. The Deep Learning Book's chapter 7 is the complete catalogue.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "On the real notebook",
      blocks: [
        {
          type: "result",
          headers: ["Experiment", "Settings", "What it shows"],
          rows: [
            [
              "Weight histograms (20 epochs, Adam 0.005)",
              "none · L1 λ=0.002 · L2 decay=0.01",
              "L1 spikes at exactly zero; L2 narrows around zero; none is broad",
            ],
            [
              "Dropout (20 epochs, Adam 0.001)",
              "p = 0.0 · 0.2 · 0.5 · 0.8",
              "Validation loss by epoch, plus the activation grid at each p",
            ],
            [
              "Augmentation (30 epochs, Adam 0.001)",
              "RandomRotation(10°) vs none",
              "Train and validation curves together — the gap narrows with augmentation",
            ],
            [
              "Bias–variance",
              "Four dartboards + a train/validation curve",
              "The generalisation-gap picture from Module 5, restated for networks",
            ],
          ],
          caption:
            "Optimization_and_Regularization_Reorganized_final.ipynb, sections 13–16.",
        },
        {
          type: "prose",
          html: "The augmentation figure is the one to show a class. Both models reach a similar <i>training</i> loss, but the un-augmented one's validation curve separates from its training curve and starts climbing, while the augmented one's two curves stay together. Same architecture, same optimiser, same epochs — the only difference is that one of them saw each digit at a slightly different angle every epoch.",
        },
        { type: "widget", lab: "darts" },
        {
          type: "notebookCells",
          slug: "optimization-and-regularization",
          cells: [19, 20, 21],
          note: "The L1/L2 weight histograms, the dropout sweep with its activation grids, and the augmentation curves.",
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
            "Train three identical networks with no penalty, L1 and L2, then plot the three first-layer weight histograms on one axis. <b>Success:</b> you can identify which is which from the shapes alone, without the legend.",
            "Count how many first-layer weights are exactly zero under L1. <b>Success:</b> a non-trivial fraction, and you can state what L2's count is (zero).",
            "Sweep dropout over 0.0, 0.2, 0.5 and 0.8 and plot validation loss. <b>Success:</b> you can name the best p for this network and explain why 0.8 is worse than 0.0.",
            "Deliberately remove <code>model.eval()</code> from the validation loop and re-measure. <b>Success:</b> the score drops and becomes noisy, and you can explain both effects.",
            "Train with and without <code>RandomRotation(10)</code> and plot all four curves. <b>Success:</b> the generalisation gap is visibly narrower with augmentation.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Initialise every weight to zero and train. Confirm the network never beats chance, then print the first layer's weights and show that all 128 rows are identical.",
            "Split the optimizer into two parameter groups — weights with <code>weight_decay</code>, biases and norm layers without — and compare against decaying everything.",
            "Add horizontal flips to the MNIST augmentation and watch accuracy fall. Then explain, in one sentence, what belief the augmentation encoded and why it was wrong.",
            "Implement early stopping with a patience of 3 epochs and compare the chosen epoch against the best-checkpoint approach.",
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
            "Zero weights never break symmetry — every neuron in the layer stays identical forever.",
            "L2 is one argument (weight_decay); L1 is three lines, because PyTorch has no built-in.",
            "Inverted dropout scales survivors by 1/(1−p), which is why eval needs no adjustment.",
            "model.eval() switches dropout and batch-norm off. Forgetting it is the classic silent bug.",
            "Augmentation encodes what you believe should not change the label — flips break MNIST.",
            "Keep the best epoch's checkpoint and you get early stopping without guessing the epoch count.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "What happens if you initialise all weights to zero?",
              a: "Every neuron in a layer computes the same output and receives the same gradient, so they update identically and never differentiate. The layer has the capacity of a single unit. Random initialisation exists to break that symmetry.",
            },
            {
              q: "What exactly does dropout do at training time versus evaluation time?",
              a: "At training time it zeroes each unit with probability p and divides the survivors by (1 − p) so the expected activation is unchanged. At evaluation it does nothing at all — no mask, no scaling — which is only correct because of that rescaling.",
            },
            {
              q: "Why is L2 available as weight_decay but L1 is not?",
              a: "L2's gradient is simply 2w, which folds into the update rule as a multiplicative shrink and costs nothing. L1's gradient is sign(w), which does not, so you add the penalty to the loss by hand.",
            },
            {
              q: "Which augmentations are wrong for MNIST, and why?",
              a: "Horizontal and vertical flips, and large rotations. They do not preserve the label — a flipped 2 reads as a 5, and a 180° rotated 6 is a 9. An augmentation is a statement about what should not change the answer.",
            },
            {
              q: "Your validation score is worse than training and oddly noisy. First thing to check?",
              a: "That the validation loop calls model.eval(). Without it, dropout is still sampling masks and batch-norm is still using batch statistics, so you are scoring a randomly crippled model.",
            },
          ],
        },
      ],
    },
  ],
};
