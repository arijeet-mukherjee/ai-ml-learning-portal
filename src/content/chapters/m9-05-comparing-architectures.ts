import type { Chapter } from "@/types/content";

export const comparingArchitectures: Chapter = {
  slug: "comparing-architectures",
  title: "Comparing architectures: Simple, Deep and ResNet18 on CIFAR-10",
  description:
    "Five real runs with accuracy and wall-clock time, why the biggest model lost, what a wrong learning rate costs, and the residual connection that makes depth trainable.",
  icon: "⫵",
  order: 5,
  moduleId: "m9",
  estimatedMinutes: 24,
  prerequisites: ["training-a-cnn"],
  sourceRefs: [
    "CNN/Convolutional_neural_networks_resources/cnn_comparisons_v01.ipynb",
    "He et al. 2016, Deep Residual Learning for Image Recognition",
  ],
  islpChapters: ["Ch 10.3"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "A harder dataset, and a fair fight",
      blocks: [
        {
          type: "prose",
          html: "MNIST is saturated, so it cannot tell you whether one architecture is better than another. CIFAR-10 can: 32×32 colour photographs in ten classes — aeroplane, car, bird, cat, deer, dog, frog, horse, ship, truck — where the object can be any size, at any angle, against any background. Models that reach 99% on MNIST land in the 60s and 70s here.",
        },
        {
          type: "prose",
          html: "The lecture runs five experiments on it and reports accuracy <i>and</i> training time for each. The results are more interesting than a clean ranking, and the two surprises in them are the real content of this chapter.",
        },
        {
          type: "bigIdea",
          content:
            "Capacity is not performance. The largest model in this comparison came third, and the same model at the wrong learning rate came last.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "The five runs",
      blocks: [
        {
          type: "result",
          headers: [
            "Experiment",
            "Batch",
            "Learning rate",
            "Test accuracy",
            "Training time",
          ],
          rows: [
            ["SimpleCNN", "128", "1e-3", "66.01%", "331.81s"],
            ["DeepCNN", "128", "1e-3", "<b>77.43%</b>", "376.65s"],
            ["ResNet18", "128", "1e-3", "71.15%", "457.35s"],
            ["ResNet18", "128", "1e-5", "48.72%", "461.11s"],
            ["ResNet18", "8", "1e-5", "57.45%", "1084.74s"],
          ],
          caption:
            "CIFAR-10, 10 epochs each, Adam, 40,000 train / 10,000 validation / 10,000 test. From cnn_comparisons_v01.ipynb.",
        },
        {
          type: "prose",
          html: "<b>Surprise one: DeepCNN beats ResNet18.</b> ResNet18 has roughly 11 million parameters against DeepCNN's four or so, and it is a far more sophisticated design — yet it finishes 6.3 points behind, having taken 80 seconds longer. The reason is not that ResNet is worse. It is that ResNet18 was designed for 224×224 ImageNet photographs: its first layer is a 7×7 convolution with stride 2, immediately followed by a stride-2 max-pool. On a 32×32 input, those two layers reduce the image to 8×8 before any real feature extraction has happened. The architecture is throwing away most of the picture in its first two operations.",
        },
        {
          type: "prose",
          html: "<b>Surprise two: the learning rate costs more than the architecture.</b> The same ResNet18, same batch size, same ten epochs — only <code>lr</code> changed from 1e-3 to 1e-5 — falls from 71.15% to <b>48.72%</b>. That is a 22-point drop from a single number. No architectural choice in this table moves the result nearly as much.",
        },
        {
          type: "prose",
          html: "The fifth row is the consolation prize that proves the diagnosis. Keeping the bad learning rate but dropping the batch size from 128 to 8 recovers some ground — 48.72% → 57.45% — because a smaller batch means sixteen times as many updates per epoch, which partly compensates for each update being too small. It costs <b>1,084 seconds</b>, more than double any other run, to still finish last but one. A bad learning rate can be brute-forced, expensively and incompletely; it is much cheaper to fix the learning rate.",
        },
        {
          type: "memoryHook",
          content: "Tune the learning rate before you shop for architectures.",
          detail:
            "22 points from one hyperparameter, 6 points from swapping a hand-built CNN for a published ResNet. The ordering of effort follows.",
        },
        {
          type: "notebookRef",
          slug: "cnn-comparisons",
          cells: "the experiments list and the results table",
          note: "All five runs with their loss curves, plus the train_entirely() harness that produced the numbers above.",
        },
        {
          type: "notebookCells",
          slug: "cnn-comparisons",
          cells: [6, 7],
          note: "All five runs with their validation curves, then the results table printed at the end.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "The three architectures",
      blocks: [
        {
          type: "heading",
          level: 3,
          content: "SimpleCNN — one conv per block",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "66.01%",
            code: `self.features = nn.Sequential(
    nn.Conv2d(3, 8, kernel_size=3, padding=1),
    nn.BatchNorm2d(8), nn.ReLU(), nn.MaxPool2d(2, 2),      # 32 -> 16

    nn.Conv2d(8, 16, kernel_size=3, padding=1),
    nn.BatchNorm2d(16), nn.ReLU(), nn.MaxPool2d(2, 2),     # 16 -> 8
)
self.classifier = nn.Sequential(
    nn.Flatten(),
    nn.Linear(16 * 8 * 8, 512), nn.ReLU(), nn.Dropout(p=0.5),
    nn.Linear(512, num_classes),
)`,
            caption:
              "Eight and sixteen channels, one convolution per block. Its receptive field after two 3×3 layers with pooling is small — it can see edges and little else.",
          },
        },
        {
          type: "heading",
          level: 3,
          content: "DeepCNN — two convs per block, four times the channels",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "77.43% — the winner",
            code: `self.features = nn.Sequential(
    nn.Conv2d(3, 32, kernel_size=3, padding=1),
    nn.BatchNorm2d(32), nn.ReLU(),
    nn.Conv2d(32, 32, kernel_size=3, padding=1),
    nn.BatchNorm2d(32), nn.ReLU(), nn.MaxPool2d(2, 2),     # 32 -> 16

    nn.Conv2d(32, 64, kernel_size=3, padding=1),
    nn.BatchNorm2d(64), nn.ReLU(),
    nn.Conv2d(64, 64, kernel_size=3, padding=1),
    nn.BatchNorm2d(64), nn.ReLU(), nn.MaxPool2d(2, 2),     # 16 -> 8
)`,
            caption:
              "The same skeleton as the MNIST tutorial, with 3 input channels instead of 1. Two convolutions before each pool, so the receptive field reaches 5×5 before any resolution is given up.",
          },
        },
        {
          type: "prose",
          html: "The difference between 66% and 77% is entirely in this block structure: four convolutions instead of two, 32 and 64 channels instead of 8 and 16, and critically <i>two</i> convolutions before each pool rather than one. That is the stacking argument from earlier in the module, paying off by eleven accuracy points.",
        },
        {
          type: "heading",
          level: 3,
          content: "ResNet18 — and what a residual connection is for",
        },
        {
          type: "prose",
          html: "Stacking more layers should help, and up to a point it does — but past roughly twenty layers, plain stacks get <i>worse</i>, and worse on the <b>training</b> set, which rules out overfitting as the explanation. The problem is optimisation: the gradient has to travel back through every layer, and each one attenuates it.",
        },
        {
          type: "formula",
          title: "The residual block",
          lines: `plain:     y = F(x)             the block must learn the whole mapping

residual:  y = F(x) + x         the block learns only the DIFFERENCE

so if F(x) = 0, the block is the identity — a deep network can
always fall back to "pass it through unchanged", and the gradient
has a path home that skips F entirely.`,
        },
        {
          type: "prose",
          html: "That single <code>+ x</code> is the whole idea. It makes the identity mapping the <i>easy</i> thing for a block to represent rather than something it must laboriously learn, and it gives gradients a shortcut back to earlier layers. It is what made 50- and 100-layer networks trainable, and it is why almost every architecture since 2015 has skip connections somewhere.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "using a published architecture",
            code: `import torchvision.models as models

model_architectures = {
    "SimpleCNN": lambda: SimpleClassifierCNN(num_classes=10),
    "DeepCNN":   lambda: DeepClassifierCNN(num_classes=10),
    "ResNet18":  lambda: models.resnet18(weights=None, num_classes=10),
}`,
            caption:
              "`weights=None` means the architecture only, trained from scratch. Passing pretrained ImageNet weights instead would be transfer learning — and on CIFAR-10 would beat every row of the table.",
          },
        },
        {
          type: "trap",
          html: "<code>weights=None</code> is the choice that makes this a fair architecture comparison and also the reason ResNet18 underperforms. Trained from scratch on 40,000 small images for 10 epochs, an 11-million-parameter network has nowhere near enough signal. Its advantage only appears with pretrained weights, a bigger dataset, or many more epochs.",
        },
        {
          type: "prose",
          html: "There is a second, quieter lesson in the harness itself: <code>train_entirely()</code> takes the architecture, the learning rate and the batch size as arguments and returns accuracy, timings and loss curves. Writing the experiment as a function is what makes five runs a loop instead of five copies of a notebook — and it is why the comparison is trustworthy, because every run went through identical code.",
        },
      ],
    },
    {
      id: "when",
      kind: "when",
      title: "How to choose, in practice",
      blocks: [
        {
          type: "table",
          headers: ["Situation", "Start with", "Why"],
          rows: [
            [
              "Small images, small dataset, from scratch",
              "A DeepCNN-style stack",
              "Enough capacity to matter, few enough parameters to train — this table's winner",
            ],
            [
              "Natural photographs, any real task",
              "A pretrained ResNet, fine-tuned",
              "Transfer learning beats architecture search almost every time",
            ],
            [
              "Edge or mobile deployment",
              "MobileNet-style depthwise separable",
              "8× fewer weights for comparable accuracy",
            ],
            [
              "Very large dataset and compute",
              "Vision Transformer",
              "Needs the data to make up for having no convolutional prior",
            ],
            [
              "Anything, before you compare models",
              "<b>Tune the learning rate</b>",
              "It moved the result by 22 points here",
            ],
          ],
        },
        {
          type: "list",
          items: [
            "<b>Comparing architectures at one learning rate.</b> This table does exactly that for its first three rows, and the result is partly a statement about 1e-3. A fair comparison tunes the rate per model.",
            "<b>Reading training time as model cost.</b> ResNet18 at batch 8 took 1,084s mostly because of the batch size, not the architecture. Report what you changed.",
            "<b>Using an ImageNet architecture on tiny images unmodified.</b> ResNet's 7×7 stride-2 stem plus stride-2 pool destroys a 32×32 input. CIFAR variants replace the stem with a 3×3 stride-1 convolution and drop the max-pool.",
            "<b>Ten epochs and a verdict.</b> None of these runs has converged. The ranking could change with thirty.",
            "<b>Forgetting transfer learning exists.</b> It is usually the first thing to try and it is absent from this comparison by design.",
          ],
        },
        {
          type: "citation",
          source: "He et al. 2016",
          detail:
            "Deep Residual Learning for Image Recognition — the ResNet paper, linked from the notebook. Its opening figure, showing a 56-layer plain network with higher training error than a 20-layer one, is the clearest statement of the problem residual connections solve.",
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
            "Reproduce the three architectures at lr = 1e-3, batch 128, 10 epochs. <b>Success:</b> accuracies within a couple of points of 66 / 77 / 71, and you can explain the ordering.",
            "Re-run ResNet18 at 1e-3, 1e-4 and 1e-5 and plot accuracy against learning rate. <b>Success:</b> a curve, not a table, and you can point at the best rate.",
            "Give ResNet18 a CIFAR stem — replace <code>conv1</code> with a 3×3 stride-1 convolution and <code>maxpool</code> with <code>nn.Identity()</code> — and re-run. <b>Success:</b> it should now beat DeepCNN, and you can say why.",
            "Load <code>resnet18(weights='DEFAULT')</code> and fine-tune it instead. <b>Success:</b> you beat 77.43% in fewer epochs, and you can state what the pretrained weights contributed.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Implement a residual block by hand and insert it into DeepCNN. Verify the shortcut by printing the shapes, then confirm that setting the block's weights to zero makes it an identity.",
            "Extend <code>train_entirely()</code> to log parameter count and peak memory alongside accuracy and time, then plot accuracy against parameters. That chart is how architectures are actually compared.",
            "Train DeepCNN for 50 epochs with cosine annealing and see where it plateaus. Ten epochs was never convergence.",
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
            "Capacity is not performance — DeepCNN (77.43%) beat ResNet18 (71.15%) on CIFAR-10.",
            "Tune the learning rate before you shop for architectures: 1e-3 → 1e-5 cost 22 points.",
            "A smaller batch partly rescues a bad learning rate, at double the training time.",
            "An ImageNet stem destroys a 32×32 image in its first two layers.",
            "y = F(x) + x makes the identity easy to learn and gives the gradient a path home.",
            "Write the experiment as a function; then five runs are a loop, not five notebooks.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "Why did ResNet18 lose to a hand-built DeepCNN on CIFAR-10?",
              a: "Its ImageNet stem — a 7×7 stride-2 convolution followed by a stride-2 max-pool — reduces a 32×32 input to 8×8 before any real feature extraction, and 11 million parameters trained from scratch on 40,000 small images for 10 epochs have far too little signal.",
            },
            {
              q: "What did changing the learning rate from 1e-3 to 1e-5 cost?",
              a: "22.4 points — 71.15% down to 48.72% — with everything else held fixed. More than any architectural difference in the comparison.",
            },
            {
              q: "Why did dropping the batch size from 128 to 8 help the bad-learning-rate run?",
              a: "Sixteen times as many parameter updates per epoch, which partly compensates for each one being too small. It recovered about 9 points and took more than twice as long — brute force, not a fix.",
            },
            {
              q: "What problem does a residual connection solve?",
              a: "Optimisation, not overfitting. Past about twenty layers a plain stack gets worse on the training set because the gradient attenuates through every layer. y = F(x) + x makes the identity trivial to represent and gives gradients a shortcut back.",
            },
            {
              q: "What would you try before comparing architectures at all?",
              a: "Tune the learning rate, and try a pretrained model. Both are cheaper than an architecture search and usually move the result more.",
            },
          ],
        },
      ],
    },
  ],
};
