import type { Chapter } from "@/types/content";

export const whyConvolution: Chapter = {
  slug: "why-convolution",
  title: "Why convolution, when a dense network already works?",
  description:
    "The parameter explosion that kills a dense network on images, the two ideas that fix it — local connectivity and weight sharing — and what equivariance buys you.",
  icon: "▦",
  order: 1,
  moduleId: "m9",
  estimatedMinutes: 22,
  prerequisites: ["feedforward-network", "regularising-neural-networks"],
  sourceRefs: [
    "CNN/Convolutional_neural_networks_resources/cnn_tutorial_v01.ipynb",
    "CNN/Convolutional_neural_networks_resources/Q-A-29th-Nov.pdf",
    "CNN/Convolutional_neural_networks_resources/preread-CNN.pdf",
  ],
  islpChapters: ["Ch 10.3"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "What a dense network throws away",
      blocks: [
        {
          type: "bigIdea",
          content:
            "A dense layer flattens an image into a list and forgets that pixels have neighbours. A convolution keeps the grid, looks at small patches, and reuses the same detector everywhere.",
        },
        {
          type: "prose",
          html: "The feedforward network in Module 8 reached <b>93.86%</b> on MNIST. The convolutional network in this module reaches <b>99.31%</b> on the same data, with the same optimiser and the same number of epochs. The architecture is doing that, not the training.<br><br>Two things go wrong when you hand an image to a dense layer, and they are worth separating.",
        },
        {
          type: "heading",
          level: 3,
          content: "Problem 1 — the parameter explosion",
        },
        {
          type: "prose",
          html: "The first line of the MNIST model is <code>x.flatten(start_dim=1)</code>: a 28×28 image becomes a 784-long vector, and the first <code>nn.Linear(784, 128)</code> needs 784 × 128 = 100,352 weights. That is already 98% of the network's parameters, and MNIST is a <i>tiny</i> greyscale image.",
        },
        {
          type: "result",
          headers: [
            "Image",
            "Flattened length",
            "Weights for one 128-unit dense layer",
          ],
          rows: [
            ["MNIST 28×28×1", "784", "100,352"],
            ["CIFAR-10 32×32×3", "3,072", "393,216"],
            ["A 224×224×3 photo", "150,528", "<b>19,267,584</b>"],
            ["One 3×3 conv kernel, any image size", "—", "<b>9</b>"],
          ],
          caption:
            "The last row is the point: a kernel's parameter count does not depend on the size of the image at all.",
        },
        {
          type: "heading",
          level: 3,
          content: "Problem 2 — the flatten destroys the geometry",
        },
        {
          type: "prose",
          html: "This one is subtler and matters more. After flattening, pixel 0 and pixel 1 are adjacent in the vector and so are pixel 27 and pixel 28 — but pixel 27 and pixel 28 are at opposite ends of neighbouring <i>rows</i>, not next to each other in the picture. The dense layer has no way to know which pairs were neighbours. It must rediscover the 2D layout from data, for every position, independently.<br><br>Concretely: a dense network that has learnt to recognise a stroke in the top-left corner has learnt <i>nothing</i> about the same stroke in the bottom-right. Those are different input pixels, therefore different weights, therefore a separate lesson.",
        },
        {
          type: "world",
          html: "This is why the postcode reader of Module 3 needed to be invariant to translation, rotation, scale, stroke width and noise. A dense network handles that by seeing enough examples of every variation in every position. A convolutional network handles most of it by construction.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "The two ideas",
      blocks: [
        { type: "heading", level: 3, content: "1 · Local connectivity" },
        {
          type: "prose",
          html: "A neuron does not connect to every pixel. It connects to a small square patch — its <b>receptive field</b> — typically 3×3. The justification is a fact about images rather than about networks: the things that identify an edge, a corner or a texture are <i>local</i>. Whether a stroke is present at some point is decided by that point's immediate neighbours, not by a pixel 400 away.",
        },
        {
          type: "prose",
          html: "A student asked a sharp question here: if only local pixels matter, why is the filter <i>dense</i> — weights at every position in the patch — rather than sparse? The answer from the Q&amp;A: <i>we do not know beforehand which pixels in the patch matter</i>. Every pixel in the receptive field contributes, with its contribution controlled by a learned weight, so the model can discover which combinations are useful. Sparsity would be a guess; density lets it learn.",
        },
        { type: "heading", level: 3, content: "2 · Weight sharing" },
        {
          type: "prose",
          html: "The same 3×3 kernel slides across the whole image. One set of nine weights is reused at every position, which is where the parameter saving actually comes from — and it is also what fixes the geometry problem, because a pattern learnt anywhere is now detected everywhere.",
        },
        { type: "widget", lab: "convolve" },
        {
          type: "memoryHook",
          content:
            "Local connectivity says look at a patch. Weight sharing says use the same eyes everywhere.",
          detail:
            "Drop either one and you lose the benefit. The Q&A makes this explicit: a 'partially connected' network with local patches but no weight sharing must learn separate weights for every spatial position — the parameters explode again and translation equivariance is gone.",
        },
        { type: "heading", level: 3, content: "Equivariance and invariance" },
        {
          type: "formula",
          title: "Two words students mix up",
          lines: `Equivariance:  move the input  →  the feature moves with it
               conv layers are translation-EQUIvariant

Invariance:    change the input  →  the output does not change
               pooling and the final classifier add INvariance`,
        },
        {
          type: "prose",
          html: "A convolution is equivariant, not invariant: shift the digit three pixels right and every activation in the feature map shifts three pixels right too. That is the useful property, because the <i>evidence</i> has moved and the network's record of it moves with it. Invariance — the final answer not caring where the digit was — is built on top, by pooling and by the dense classifier at the end.",
        },
        {
          type: "table",
          headers: ["", "Dense network (MLP)", "Convolutional network"],
          rows: [
            [
              "Connectivity",
              "Every neuron sees every pixel; the image is flattened to 1D",
              "Each neuron sees a small local patch; the 2D layout survives",
            ],
            [
              "Parameters",
              "One weight per (pixel, neuron) pair — explodes with image size",
              "One small kernel reused everywhere — independent of image size",
            ],
            [
              "Inductive bias",
              "None about space; must relearn a pattern at every position",
              "Translation equivariance; a pattern learnt anywhere is found everywhere",
            ],
            [
              "Depth",
              "More layers mix features, but never build spatial hierarchy",
              "Stacked layers build edges → textures → parts → objects",
            ],
          ],
          caption: "From the 29 Nov Q&A, which asked this question directly.",
        },
        {
          type: "prose",
          html: "That last row is the one that pays off at depth. Early convolution layers learn edges and blobs; later layers, working on the output of the earlier ones, combine those into textures, then object parts, then objects. Nothing instructs the network to do this — it follows from stacking local operations, and you can see it in the trained filters of any vision model.",
        },
        {
          type: "genai",
          html: "A Vision Transformer drops convolution and goes back to treating an image as a sequence of patches with full attention between them — which means it throws away the convolutional inductive bias and has to learn locality from data instead. That is precisely why ViTs need far more training data than CNNs to reach the same accuracy, and why hybrid designs that keep a convolutional stem remain common.",
        },
      ],
    },
    {
      id: "when",
      kind: "when",
      title: "When convolution is and is not the answer",
      blocks: [
        {
          type: "prose",
          html: "A question from the Q&amp;A worth repeating: <i>are CNNs only for images?</i> No. They suit any data whose structure is <b>local and translation-meaningful</b> — the same pattern can appear anywhere along the axis and still mean the same thing.",
        },
        {
          type: "table",
          headers: ["Data", "Good fit?", "Why"],
          rows: [
            [
              "Images, video frames",
              "Yes",
              "Local patterns, position-independent meaning",
            ],
            [
              "Audio spectrograms",
              "Yes",
              "A formant is a local pattern in time × frequency",
            ],
            [
              "Time series, ECG",
              "Yes (1D conv)",
              "A spike shape means the same wherever it occurs",
            ],
            [
              "Text",
              "Sometimes",
              "1D convs catch n-grams; attention usually wins on long range",
            ],
            [
              "Tabular rows (churn, credit)",
              "No",
              "Columns have no neighbours — reordering them changes nothing, so locality is meaningless",
            ],
          ],
        },
        {
          type: "trap",
          html: "The tabular row is the case to be clear about. In a CSV, <code>tenure</code> sitting next to <code>MonthlyCharges</code> is an accident of column order. There is no reason a 3-wide kernel over adjacent columns should mean anything, and shuffling the columns would change the model's view of the data while changing nothing about the data. For tables, use the trees and ensembles of Module 6.",
        },
        {
          type: "list",
          items: [
            "<b>Expecting rotation invariance for free.</b> Convolution is equivariant to <i>translation</i>, not rotation or scale. A CNN that must recognise rotated digits still needs rotation augmentation.",
            "<b>Reading 'filter' and 'kernel' as different things.</b> The Q&amp;A draws the distinction: a <i>kernel</i> in deep learning holds weights learned by backpropagation; a <i>filter</i> in classical image processing has fixed values hand-designed for a fixed purpose (sharpen, blur). The lab above starts with the classical filters precisely so you can see what the network is learning its own versions of.",
            "<b>Assuming a CNN replaces thinking about data.</b> It encodes one assumption — locality with shared weights. If that assumption is wrong for your data, the architecture is a liability, not a bonus.",
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.3",
          detail:
            "ISLP's chapter 10 introduces convolutional networks with the same two principles, and its figure of a convolution filter sliding over an image is the clearest static version of the lab above.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "The number that makes the case",
      blocks: [
        {
          type: "result",
          headers: ["Model", "Dataset", "Test accuracy", "Where"],
          rows: [
            [
              "Feedforward: 784 → 128 → 10 → 10 → 10",
              "MNIST",
              "93.86%",
              "Module 8, feedforward notebook",
            ],
            [
              "CNN: 2 conv blocks → 1024 → 1024 → 10",
              "MNIST",
              "<b>99.31%</b>",
              "This module, CNN tutorial",
            ],
          ],
          caption:
            "Same dataset, same 25 epochs. The error rate falls from 6.14% to 0.69% — roughly nine times fewer mistakes.",
        },
        {
          type: "prose",
          html: "Nine times fewer mistakes is the whole argument for this module, and it is worth stating what did <i>not</i> cause it. Not more epochs: both ran 25. Not a better optimiser: the CNN uses Adam, and so could the dense network. Not more data: both saw the same 48,000 training images. The architecture changed, and with it what the model was able to assume about its input.",
        },
        {
          type: "notebookRef",
          slug: "cnn-tutorial",
          cells: "the whole notebook",
          note: "The CNN that reaches 99.31% — architecture, training loop, checkpointing and the confusion matrix.",
        },
        {
          type: "notebookRef",
          slug: "feedforward-and-backprop",
          cells: "the training loop and test metrics",
          note: "The dense network that reaches 93.86% on the same data, for the comparison.",
        },
        {
          type: "notebookCells",
          slug: "cnn-tutorial",
          cells: [7],
          note: "The architecture that turns 93.86% into 99.31% — two conv blocks and a dense head.",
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
            "Work out the parameter count of a dense first layer for a 224×224×3 photo into 128 units, by hand. <b>Success:</b> 19,267,584, and you can say what a 3×3 kernel would need instead.",
            "In the lab above, run the vertical-edge kernel on the square and then on the diagonal. <b>Success:</b> you can explain why one responds strongly and the other does not.",
            "Shift a pattern by one pixel and predict what happens to the feature map before you look. <b>Success:</b> you predicted that the activations shift with it — equivariance, not invariance.",
            "For each of the five data types in the table, write one sentence on whether convolution suits it. <b>Success:</b> your tabular answer mentions column order.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Train a dense network and a CNN with roughly the <i>same</i> parameter count on MNIST. The CNN should still win, which separates the architecture's benefit from its efficiency.",
            "Build a 'locally connected' layer — local patches, but no weight sharing — and compare its parameter count and accuracy with a real conv layer. This is the Q&A's question, answered by experiment.",
            "Take a trained CNN's first-layer kernels and plot them as 3×3 images. Compare them with the hand-designed filters in the lab; several will look like edge detectors nobody asked for.",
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
            "Local connectivity says look at a patch. Weight sharing says use the same eyes everywhere.",
            "A kernel's parameter count is independent of the image size — that is the saving.",
            "Flattening destroys the 2D layout, so a dense net must relearn every pattern at every position.",
            "Convolution is translation-equivariant; pooling and the classifier add the invariance.",
            "Kernel = learned weights (deep learning). Filter = fixed values (classical image processing).",
            "93.86% → 99.31% on MNIST, from the architecture alone.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "How does a CNN differ from a fully connected network?",
              a: "Connectivity (local patch versus every pixel, with the 2D layout preserved rather than flattened), parameter sharing (one kernel reused everywhere versus one weight per pixel-neuron pair), the inductive bias of translation equivariance, and hierarchical feature learning from stacked layers.",
            },
            {
              q: "Why is the filter dense rather than sparse, if only local pixels matter?",
              a: "Because we do not know in advance which pixels within the patch matter. Every position gets a learned weight so the model can discover which combinations are informative; weight sharing already provides the parameter saving.",
            },
            {
              q: "Equivariance or invariance — which does a convolution layer have?",
              a: "Equivariance. Move the input and the features move with it. Invariance — the output not changing — comes from pooling and the final classifier.",
            },
            {
              q: "Would you use a CNN on a churn table?",
              a: "No. Columns in a table have no spatial neighbours; their order is arbitrary, so a local kernel over adjacent columns encodes an assumption that is simply false. Trees and ensembles are the right family there.",
            },
            {
              q: "Why do Vision Transformers need more data than CNNs?",
              a: "They discard the convolutional inductive bias — locality with shared weights — and must learn it from examples instead, which costs data.",
            },
          ],
        },
      ],
    },
  ],
};
