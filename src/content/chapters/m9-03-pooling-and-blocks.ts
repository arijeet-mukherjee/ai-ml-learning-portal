import type { Chapter } from "@/types/content";

export const poolingAndBlocks: Chapter = {
  slug: "pooling-and-architecture",
  title: "Pooling, batch norm, and the shape of a CNN",
  description:
    "What pooling buys and what it destroys, why BatchNorm sits between every conv and its ReLU, and the conv → norm → ReLU → pool skeleton every architecture in this module uses.",
  icon: "⊟",
  order: 3,
  moduleId: "m9",
  estimatedMinutes: 22,
  prerequisites: ["the-convolution-layer"],
  sourceRefs: [
    "CNN/Convolutional_neural_networks_resources/cnn_tutorial_v01.ipynb § Model",
    "CNN/Convolutional_neural_networks_resources/Q-A-29th-Nov.pdf",
  ],
  islpChapters: ["Ch 10.3"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "Why a convolution is not enough on its own",
      blocks: [
        {
          type: "prose",
          html: "A stack of convolutions keeps the image at full resolution forever. That is expensive, and it never produces the thing a classifier needs: a verdict that does not depend on exactly where the evidence was.<br><br>Pooling solves both. And once the network is more than a few layers deep, a third component becomes necessary too — normalisation, without which the distribution of activations drifts layer by layer and training slows to a crawl.",
        },
        {
          type: "bigIdea",
          content:
            "Convolution finds the evidence. Pooling forgets exactly where it was. Normalisation keeps the numbers in a range the next layer can work with.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "How it works",
      blocks: [
        { type: "heading", level: 3, content: "Pooling" },
        {
          type: "formula",
          title: "Max pooling, 2×2, stride 2",
          lines: `take each non-overlapping 2x2 window  →  keep its largest value

  [ 3  1 ]                              out = ⌊in / 2⌋   per dimension
  [ 0  2 ]  →  3                        parameters = 0

28x28 → 14x14 → 7x7   (the tutorial's two pooling layers)`,
        },
        {
          type: "table",
          headers: ["", "Max pooling", "Average pooling"],
          rows: [
            [
              "Keeps",
              "The strongest response in the window",
              "The mean response",
            ],
            [
              "Reads as",
              '"was this feature present anywhere here?"',
              '"how much of this feature was here?"',
            ],
            [
              "Typical use",
              "Between convolution blocks",
              "Global pooling at the very end",
            ],
            ["Effect on sharp features", "Preserves them", "Blurs them"],
          ],
        },
        {
          type: "prose",
          html: "Max pooling is the default inside a network because of how it reads: a feature detector fires strongly somewhere in the window, and max pooling records <i>that it fired</i> while discarding exactly where. That is the step that converts the convolution's equivariance into the invariance a classifier wants.",
        },
        {
          type: "trap",
          html: 'A student asked directly: "pooling — doesn\'t it reduce the detail?" It does, and the answer from the Q&amp;A is honest about it: yes, information is lost, and the network compensates by learning weights such that the most informative components are the ones passed down. Pooling is a deliberate trade — resolution for position-tolerance and cheaper computation — not a free lunch.',
        },
        {
          type: "prose",
          html: "Two details worth knowing. Pooling has <b>no parameters</b>, so it costs nothing to train and nothing to store; the designer chooses the operation and its window, and that is the whole configuration. And the windows do <i>not</i> have to be non-overlapping — the Q&amp;A confirms there is no such restriction — but <code>MaxPool2d(2, 2)</code>, where kernel equals stride, is overwhelmingly the convention.",
        },
        {
          type: "prose",
          html: "Modern architectures increasingly replace pooling with <b>stride-2 convolutions</b>, which downsample and learn at the same time, and end with <b>global average pooling</b> instead of a flatten — collapsing each channel to a single number, which removes the millions of parameters in the first dense layer and makes the network independent of input size.",
        },
        { type: "heading", level: 3, content: "Batch normalisation" },
        {
          type: "formula",
          title: "What BatchNorm2d does, per channel",
          lines: `for each channel c, over the current mini-batch:
    μ_c, σ²_c = mean and variance of that channel's activations
    x̂ = (x − μ_c) / √(σ²_c + ε)          ← normalise
    y  = γ_c · x̂ + β_c                   ← then let the network undo it

γ and β are LEARNED, two per channel.
BatchNorm2d(32) → 64 parameters, which is the "64" in the summary table.`,
        },
        {
          type: "prose",
          html: 'The last line of the formula is the part that makes it click. Normalising to zero mean and unit variance would be a straitjacket — some layers genuinely want a shifted or scaled distribution — so BatchNorm immediately gives the network two learnable parameters per channel to move it back wherever it likes. The net effect is not "force this distribution" but "make the distribution something the network controls directly, instead of something that drifts as the weights below it change".',
        },
        {
          type: "prose",
          html: "What it buys in practice: noticeably faster convergence, tolerance of larger learning rates, less sensitivity to how the weights were initialised, and a mild regularising effect, because each example's normalisation depends on whichever other examples happened to share its batch.",
        },
        {
          type: "trap",
          html: "BatchNorm behaves <b>differently in train and eval mode</b>. In training it normalises with the current batch's statistics; in evaluation it uses running averages accumulated during training. This is the second reason <code>model.eval()</code> is not optional — and with very small batches the batch statistics are so noisy that BatchNorm can hurt, which is why GroupNorm and LayerNorm exist.",
        },
        {
          type: "heading",
          level: 3,
          content: "The block, and why it is ordered that way",
        },
        {
          type: "formula",
          title: "The skeleton every architecture in this module uses",
          lines: `[ Conv2d → BatchNorm2d → ReLU ] × n
         ↓
     MaxPool2d(2, 2)
         ↓
   ... repeat, with more channels and less resolution ...
         ↓
      Flatten
         ↓
[ Linear → ReLU → Dropout ] × m
         ↓
   Linear(→ num_classes)      ← logits, no softmax`,
        },
        {
          type: "prose",
          html: "Three ordering decisions in that skeleton are worth justifying rather than copying.<br><br><b>BatchNorm before ReLU.</b> Normalising first means the values arriving at ReLU are centred, so roughly half of them are positive and the unit is in its useful range. Normalise after ReLU and you are normalising a distribution that has already been truncated at zero.<br><br><b>Two convolutions before each pool.</b> This is the stacking argument from the previous chapter: two 3×3 layers give a 5×5 receptive field for fewer weights and an extra non-linearity, so you get reach before paying for resolution.<br><br><b>Channels up as resolution comes down.</b> 1 → 32 → 64 while 28 → 14 → 7. Each pooling step throws away three quarters of the spatial positions, and doubling the channels keeps the layer's representational budget roughly level while the features it holds become more abstract.",
        },
        {
          type: "memoryHook",
          content: "Squeeze the picture, widen the description.",
          detail:
            "Resolution halves at each pool; channel count doubles. Fewer places, more things to say about each place.",
        },
        {
          type: "trap",
          html: "The final layer outputs <b>logits</b>, with no softmax. <code>nn.CrossEntropyLoss</code> applies log-softmax internally, and doing it yourself as well applies it twice — the model still trains, badly, with no error message. The rule: softmax at <i>inference</i> if you want probabilities, never before <code>CrossEntropyLoss</code>.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "the tutorial's model in full",
            code: `class ClassifierCNN(nn.Module):
    def __init__(self, num_classes):
        super(ClassifierCNN, self).__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.Conv2d(32, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),                       # 28 -> 14

            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.Conv2d(64, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),                       # 14 -> 7
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(64 * 7 * 7, 1024),              # 3136 -> 1024
            nn.ReLU(),
            nn.Dropout(p=0.5),
            nn.Linear(1024, 1024),
            nn.ReLU(),
            nn.Dropout(p=0.5),
            nn.Linear(1024, num_classes)              # logits
        )

    def forward(self, x):
        x = self.features(x)
        x = self.classifier(x)
        return x`,
            caption:
              "Splitting the model into `features` and `classifier` is a convention worth adopting: it names the two jobs, and it makes transfer learning a matter of replacing one attribute.",
          },
        },
        {
          type: "notebookRef",
          slug: "cnn-tutorial",
          cells: "Model: Architecture, Initialization and Summary",
          note: "The class above, plus the layer-by-layer summary showing every output shape and parameter count.",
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
            "<b>Pooling too early or too often.</b> Each pool quarters the positions. Three pools take 28×28 down to 3×3, and there is not much structure left to convolve over.",
            "<b>Softmax before CrossEntropyLoss.</b> Applied twice. Trains badly, silently.",
            "<b>Forgetting <code>model.eval()</code>.</b> BatchNorm then normalises with the current batch's statistics at test time, so your predictions depend on which other examples were in the batch — including the batch size.",
            "<b>BatchNorm with tiny batches.</b> With a batch of 2 or 4 the per-batch statistics are mostly noise. Use GroupNorm, or raise the batch size.",
            "<b>BatchNorm and bias together.</b> <code>nn.Conv2d(..., bias=True)</code> straight into BatchNorm wastes a parameter per channel — the normalisation subtracts the mean, which removes any constant the bias added. Set <code>bias=False</code> on a convolution that feeds a norm layer.",
            "<b>Dropout in the convolutional stack.</b> Standard dropout zeroes individual pixels, which neighbouring pixels largely reconstruct. Put dropout in the classifier head, as the tutorial does, or use <code>Dropout2d</code>, which drops whole channels.",
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.3",
          detail:
            "ISLP sets out the convolution-and-pooling block structure; the original batch-normalisation paper (Ioffe & Szegedy, 2015) is short and worth reading for the γ and β argument, even though its 'internal covariate shift' explanation is now disputed.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "Where the parameters actually sit",
      blocks: [
        {
          type: "result",
          headers: ["Part of the network", "Parameters", "Share"],
          rows: [
            ["Four convolutions", "65,056", "1.5%"],
            ["Four BatchNorm layers", "384", "~0%"],
            ["Two MaxPool layers", "0", "0%"],
            ["Linear 3136 → 1024", "<b>3,212,288</b>", "74.8%"],
            ["Linear 1024 → 1024", "1,049,600", "24.4%"],
            ["Linear 1024 → 10", "10,250", "0.2%"],
            ["<b>Total</b>", "<b>≈ 4,337,578</b>", "100%"],
          ],
          caption:
            "Derived from summary(model, (1, 28, 28)) in the CNN tutorial.",
        },
        {
          type: "prose",
          html: "Over 99% of this network's parameters are in the classifier head, and all of its perceptual ability is in the 1.5% that does the convolution. Stated that way, two design choices stop looking arbitrary: the dropout layers are in the head because that is where the capacity — and therefore the overfitting risk — lives, and global average pooling became popular because it deletes the 3.2-million-parameter layer outright.",
        },
        { type: "widget", lab: "convshape" },
        {
          type: "notebookCells",
          slug: "cnn-tutorial",
          cells: [9],
          note: "The layer-by-layer table showing where the parameters actually sit.",
        },
      ],
    },
    {
      id: "practice",
      kind: "practice",
      title: "Practice",
      blocks: [
        {
          type: "list",
          ordered: true,
          items: [
            "Trace a 28×28 input through the tutorial's <code>features</code> block and write the shape after every layer. <b>Success:</b> you reach [64, 7, 7] and can say which two layers caused the halvings.",
            "Explain why <code>BatchNorm2d(32)</code> has 64 parameters. <b>Success:</b> a γ and a β per channel, and you can say what each one does.",
            "Replace both pooling layers with <code>nn.Conv2d(..., stride=2)</code> and recount the parameters. <b>Success:</b> you can state what you paid and what you gained.",
            "Add a <code>softmax</code> before the loss and observe what happens to training. <b>Success:</b> it degrades, no error is raised, and you can explain why.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Swap the flatten and both 1024-unit layers for <code>AdaptiveAvgPool2d(1)</code> + <code>Linear(64, 10)</code>. Compare parameter count, accuracy and training time — this is the single biggest architectural saving available here.",
            "Remove every BatchNorm and retrain with the same learning rate. Then find the largest learning rate the un-normalised network tolerates, and compare it with the normalised one's.",
            "Replace max pooling with average pooling throughout and compare. Then argue which suits digit strokes better, and why.",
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
            "Convolution finds the evidence; pooling forgets where it was; normalisation keeps the numbers usable.",
            "Max pooling has no parameters and halves each spatial dimension.",
            "BatchNorm normalises per channel, then hands the network γ and β to move it back.",
            "Conv → BatchNorm → ReLU → (repeat) → Pool, with channels up as resolution comes down.",
            "Squeeze the picture, widen the description.",
            "The last layer emits logits. CrossEntropyLoss does the softmax.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "What does max pooling cost, and what does it buy?",
              a: "It discards detail — three quarters of the positions in a 2×2 window. In exchange it gives position-tolerance, a cheaper network and a larger effective receptive field. The network compensates by learning weights that push the most informative responses through.",
            },
            {
              q: "Why is BatchNorm placed before the ReLU?",
              a: "So the values reaching the ReLU are centred and roughly half are positive, keeping the unit in its useful range. Normalising after ReLU would normalise an already-truncated distribution.",
            },
            {
              q: "Why does BatchNorm2d(32) have 64 parameters?",
              a: "A learned scale γ and shift β per channel — 32 of each. They let the network undo the normalisation wherever a different distribution would serve it better.",
            },
            {
              q: "Why no softmax on the final layer?",
              a: "nn.CrossEntropyLoss applies log-softmax internally. Adding your own applies it twice, which degrades training without raising an error.",
            },
            {
              q: "Where are this network's parameters, and why does that matter?",
              a: "Over 99% are in the dense classifier head; the convolutions hold about 1.5%. That is why the dropout sits in the head, and why global average pooling — which removes the 3.2-million-parameter flatten layer — became standard.",
            },
          ],
        },
      ],
    },
  ],
};
