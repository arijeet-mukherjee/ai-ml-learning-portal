import type { Chapter } from "@/types/content";

export const theConvolutionLayer: Chapter = {
  slug: "the-convolution-layer",
  title: "Inside a convolution layer: kernels, stride, padding, channels",
  description:
    "The output-size formula, what stride and padding really control, how channels stack into a filter, how to choose the kernel size, and why two 3×3 layers beat one 5×5.",
  icon: "⊞",
  order: 2,
  moduleId: "m9",
  estimatedMinutes: 26,
  prerequisites: ["why-convolution"],
  sourceRefs: [
    "CNN/Convolutional_neural_networks_resources/cnn_tutorial_v01.ipynb § Model: Architecture",
    "CNN/Convolutional_neural_networks_resources/Q-A-29th-Nov.pdf",
  ],
  islpChapters: ["Ch 10.3"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "Four numbers decide the whole shape",
      blocks: [
        {
          type: "prose",
          html: "Every convolution layer you will ever write is <code>nn.Conv2d(in_channels, out_channels, kernel_size, stride, padding)</code>. Five arguments, and between them they fix the output shape, the parameter count and how much of the original image each output pixel can see.<br><br>Get them wrong and the error arrives much later, as a shape mismatch at the first dense layer — <code>nn.Linear(64 * 7 * 7, 1024)</code> only works if the feature map really is 7×7. This chapter is about computing that 7 before PyTorch tells you.",
        },
        {
          type: "bigIdea",
          content:
            "A kernel asks one question about a patch. The number of filters is how many different questions the layer asks; stride and padding decide where it asks them.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "How it works",
      blocks: [
        { type: "heading", level: 3, content: "The output-size formula" },
        {
          type: "formula",
          title: "The one formula to memorise",
          lines: `out = ⌊ (in − K + 2P) / S ⌋ + 1

  in = input height or width      K = kernel size
  P  = padding (per side)         S = stride

K = 3, P = 1, S = 1  →  out = in      ← the "same" convolution
K = 3, P = 0, S = 1  →  out = in − 2
K = 2, P = 0, S = 2  →  out = in / 2  ← what 2x2 max-pool does`,
        },
        {
          type: "prose",
          html: "The middle line is why nearly every modern architecture uses 3×3 kernels with padding 1 and stride 1: the spatial size comes out unchanged, so you can stack as many convolutions as you like without tracking shapes, and let the pooling layers do all the shrinking at known points. The CNN tutorial does exactly this — four convolutions at 28×28 and 14×14, with the two halvings coming from <code>MaxPool2d</code>.",
        },
        { type: "widget", lab: "convshape" },
        {
          type: "heading",
          level: 3,
          content: "Stride: how far the window jumps",
        },
        {
          type: "prose",
          html: "Stride is the number of pixels the kernel shifts between positions. <b>It does not change the number of weights in the kernel</b> — that is the point the Q&amp;A had to make twice. A stride-2 convolution has exactly as many parameters as a stride-1 one; it simply evaluates them at a quarter as many positions, producing a feature map half the size in each dimension.",
        },
        {
          type: "prose",
          html: "When to raise it: large images with large objects, where neighbouring positions are nearly redundant and you want the cost down. When to leave it at 1: small images, or when fine positional detail matters. Stride-2 convolutions are also the modern alternative to pooling — they downsample <i>and</i> learn, where pooling only downsamples.",
        },
        {
          type: "heading",
          level: 3,
          content: "Padding: what happens at the border",
        },
        {
          type: "prose",
          html: "Without padding, the kernel can only be centred where it fits entirely inside the image, so the output shrinks and the border pixels are visited far less often than the middle ones. A corner pixel participates in exactly one window; a central pixel participates in nine. Information at the edges is quietly under-weighted.",
        },
        {
          type: "table",
          headers: ["Padding", "Effect", "Use when"],
          rows: [
            [
              "0 ('valid')",
              "Output shrinks by K−1; borders under-sampled",
              "You want the shrink, or the border is empty anyway",
            ],
            [
              "(K−1)/2 ('same')",
              "Output size unchanged; borders fully visited",
              "The default for stacked 3×3 convolutions",
            ],
            [
              "More than (K−1)/2",
              "Output grows",
              "Rare — mostly in up-sampling architectures",
            ],
          ],
        },
        {
          type: "prose",
          html: "Zero padding is the usual choice and is what <code>nn.Conv2d(padding=1)</code> does: it surrounds the image with a one-pixel border of zeros. It is not the only option — reflection and replication padding exist, and matter when a hard zero edge would itself look like a strong gradient to an edge detector.",
        },
        { type: "heading", level: 3, content: "Channels: the third dimension" },
        {
          type: "prose",
          html: "This is where most of the confusion lives, so it is worth being very precise about the shapes.",
        },
        {
          type: "formula",
          title: "What one filter actually is",
          lines: `input:   (C_in, H, W)                  e.g. (3, 32, 32) for RGB
filter:  (C_in, K, K)                  one filter spans ALL input channels
layer:   C_out filters                 so the weight tensor is
         (C_out, C_in, K, K)

parameters = C_out × C_in × K × K   +   C_out      (weights + biases)

nn.Conv2d(3, 32, 3) → 32 × 3 × 3 × 3 + 32 = 896`,
        },
        {
          type: "prose",
          html: "A single <i>filter</i> is not a 3×3 grid — it is a 3×3 grid <b>per input channel</b>, and it produces <b>one</b> output channel by summing across them. So an RGB image convolved with one filter gives one feature map, not three. The layer's <code>out_channels</code> is how many such filters it holds, and therefore how many feature maps come out.",
        },
        {
          type: "trap",
          html: 'A student asked whether channels are only for colours. They are not. The third dimension is whatever the data puts there: RGB, YUV, YCbCr or RGBA for images; separate sensor readings for other modalities; and from the second layer onward it is simply "however many filters the previous layer had". After <code>Conv2d(1, 32, 3)</code> the next layer sees 32 channels, none of which is a colour.',
        },
        {
          type: "deepDive",
          summary:
            "Go deeper: depthwise separable convolution, and what it costs",
          blocks: [
            {
              type: "prose",
              html: "A question from the Q&amp;A: could you convolve each colour channel separately with its own 3×3 kernel instead of jointly? Yes — that is <b>depthwise convolution</b>, and the parameter saving is large.",
            },
            {
              type: "formula",
              title:
                "Standard versus depthwise separable (64 in → 128 out, K = 3)",
              lines: `standard:            128 × 64 × 3 × 3        = 73,728 weights

depthwise:           64 × 3 × 3              =    576   (one kernel per input channel)
pointwise (1×1):     128 × 64 × 1 × 1        =  8,192   (remix across channels)
depthwise separable: 576 + 8,192             =  8,768 weights  ← 8.4x fewer`,
            },
            {
              type: "prose",
              html: "The trade-off is real and the Q&amp;A names it: treating the channels independently stops that layer from capturing <i>cross-channel</i> relationships — that yellow is red and green together, for instance. Which is exactly why MobileNet follows every depthwise layer with a 1×1 pointwise convolution whose only job is to remix information across channels. The pair recovers most of the expressiveness at a fraction of the cost.",
            },
          ],
        },
        { type: "heading", level: 3, content: "Choosing the kernel size" },
        {
          type: "table",
          headers: ["Kernel", "Captures", "Note"],
          rows: [
            [
              "3×3",
              "Small local features — edges, corners, textures",
              "<b>By far the most common.</b> Stack them for reach",
            ],
            [
              "5×5",
              "Slightly larger patterns",
              "Used in older architectures and in stems",
            ],
            [
              "7×7",
              "Broader patterns",
              "More computation; usually only the first layer",
            ],
            [
              "1×1",
              "Nothing spatial — mixes channels at a point",
              "Cheap way to change channel count",
            ],
          ],
        },
        {
          type: "formula",
          title: "Why two 3×3 layers beat one 5×5",
          lines: `receptive field after stacking L layers of kernel K (stride 1):
    R = 1 + L·(K − 1)

two 3x3 layers:  R = 1 + 2×2 = 5       params = 2 × 9 = 18 per channel pair
one 5x5 layer:   R = 1 + 1×4 = 5       params =     25 per channel pair

Same reach, 28% fewer weights, and one extra ReLU in between.`,
        },
        {
          type: "memoryHook",
          content:
            "Stack small kernels. Same reach, fewer weights, more non-linearity.",
          detail:
            "This is the single design decision that separates VGG-era architectures from what came before, and it is why 3×3 became the default.",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "the tutorial's first block, with every shape annotated",
            code: `nn.Conv2d(1, 32, kernel_size=3, padding=1),   # (1,28,28) -> (32,28,28)   320 params
nn.BatchNorm2d(32),                           #                            64 params
nn.ReLU(),
nn.Conv2d(32, 32, kernel_size=3, padding=1),  # (32,28,28) -> (32,28,28) 9,248 params
nn.BatchNorm2d(32),
nn.ReLU(),
nn.MaxPool2d(2, 2),                           # (32,28,28) -> (32,14,14)     0 params

# 320   = 32 filters x (1 in-channel x 3 x 3) + 32 biases
# 9,248 = 32 filters x (32 in-channels x 3 x 3) + 32 biases
# padding=1 with K=3, S=1 is why both convolutions keep 28x28.`,
            caption:
              "Check the arithmetic against `summary(model, (1, 28, 28))` in the notebook — it prints exactly these numbers.",
          },
        },
        {
          type: "notebookRef",
          slug: "cnn-tutorial",
          cells: "Model: Architecture and Model: Summary",
          note: "The full ClassifierCNN and the torchsummary table with the per-layer output shapes and parameter counts.",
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
            "<b>The flatten shape is wrong.</b> <code>nn.Linear(64 * 7 * 7, 1024)</code> hard-codes the feature-map size. Change the input size, a stride or a padding anywhere upstream and this breaks at runtime. Compute it with the formula, or use <code>nn.AdaptiveAvgPool2d</code> to make the head size-independent.",
            "<b>Confusing out_channels with 'colours out'.</b> <code>out_channels</code> is the number of filters, i.e. the number of questions the layer asks. It has no relationship to the input's channel count.",
            "<b>Padding 0 on a deep stack.</b> Each layer removes K−1 pixels; ten 3×3 layers with no padding shrink 28×28 to 8×8 and the border information is gone.",
            "<b>Stride &gt; 1 and pooling together.</b> Both downsample. Doing both in the same block quarters the map twice and you run out of spatial extent fast.",
            "<b>Expecting stride to save parameters.</b> It saves computation and output size, not weights.",
            "<b>A 1×1 kernel 'does nothing'.</b> It does nothing <i>spatially</i>, but it is a full linear map across channels at every position — the cheapest way to change channel count, and the second half of a depthwise separable block.",
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.3",
          detail:
            "ISLP covers convolution, pooling and the channel structure with the same conventions; for the receptive-field arithmetic and the 3×3 stacking argument, the VGG paper (Simonyan & Zisserman, 2014) is the original source.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "On the real architecture",
      blocks: [
        {
          type: "result",
          headers: ["Layer", "Output shape", "Params"],
          rows: [
            ["Conv2d-1 (1→32, 3×3, pad 1)", "[32, 28, 28]", "320"],
            ["BatchNorm2d-2", "[32, 28, 28]", "64"],
            ["Conv2d-4 (32→32, 3×3, pad 1)", "[32, 28, 28]", "9,248"],
            ["MaxPool2d-7", "[32, 14, 14]", "0"],
            ["Conv2d-8 (32→64, 3×3, pad 1)", "[64, 14, 14]", "18,496"],
            ["Conv2d-11 (64→64, 3×3, pad 1)", "[64, 14, 14]", "36,928"],
            ["MaxPool2d-14", "[64, 7, 7]", "0"],
            ["Flatten-15", "[3136]", "0"],
            ["Linear-16 (3136→1024)", "[1024]", "<b>3,212,288</b>"],
            ["Linear-19 (1024→1024)", "[1024]", "1,049,600"],
          ],
          caption:
            "From summary(model, (1, 28, 28)) in the CNN tutorial. 3136 = 64 × 7 × 7.",
        },
        {
          type: "prose",
          html: "Read the Params column from top to bottom and notice where the weights actually are. All four convolution layers together come to <b>65,056</b> parameters. The first dense layer alone is <b>3,212,288</b> — roughly fifty times more than the entire convolutional stack.<br><br>So the convolutions are doing the perceptual work almost for free, and the classifier head is where the model's size lives. That is why the head has two dropout layers at p = 0.5 and the convolutions have none: the head is where the overfitting risk is concentrated. It is also why later architectures replaced the big flatten with global average pooling, which removes those three million weights entirely.",
        },
        {
          type: "notebookCells",
          slug: "cnn-tutorial",
          cells: [9],
          note: "torchsummary printing every output shape and parameter count, so you can check the arithmetic.",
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
            "Compute the output size for in=28, K=3, P=1, S=1 and for in=28, K=5, P=0, S=2, by hand. <b>Success:</b> 28 and 12, and your arithmetic matches the lab.",
            "Derive 320 and 9,248 for the tutorial's first two convolutions. <b>Success:</b> both, including the bias terms, and you can say why the second is ~29× the first.",
            "Work out the feature-map size entering the flatten if the input were 32×32 instead of 28×28. <b>Success:</b> 8×8, so the Linear would need 64·8·8 = 4,096 inputs, and you can say what breaks if you leave 3136.",
            "Compare two stacked 3×3 layers against one 5×5 on receptive field and parameter count. <b>Success:</b> 5×5 reach both ways, 18 versus 25 weights.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Replace both <code>MaxPool2d(2,2)</code> layers with stride-2 convolutions and compare parameter count and accuracy. You are trading free downsampling for learned downsampling.",
            "Swap the flatten and first Linear for <code>nn.AdaptiveAvgPool2d(1)</code> followed by <code>nn.Linear(64, 10)</code>. Count the parameters you removed, then check what it cost in accuracy.",
            "Implement a depthwise separable block with <code>groups=in_channels</code> followed by a 1×1 convolution, and verify the parameter arithmetic in the deep-dive above.",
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
            "out = ⌊(in − K + 2P)/S⌋ + 1 — the one formula to memorise.",
            "K=3, P=1, S=1 keeps the size; let pooling do the shrinking.",
            "Stride changes positions and output size, never the weight count.",
            "One filter spans all input channels and produces one output channel.",
            "params = C_out × C_in × K × K + C_out.",
            "Stack small kernels: same reach, fewer weights, more non-linearity.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "Input 28×28, kernel 3, padding 1, stride 1 — what comes out, and why does it matter?",
              a: "28×28, unchanged. It matters because you can then stack convolutions freely without tracking shapes, leaving all the downsampling to the pooling layers at known points.",
            },
            {
              q: "How many parameters does nn.Conv2d(32, 64, kernel_size=3) have?",
              a: "64 × 32 × 3 × 3 + 64 = 18,496. Each of the 64 filters spans all 32 input channels, plus one bias per output channel.",
            },
            {
              q: "Does increasing the stride reduce the number of weights?",
              a: "No. It reduces the number of positions the kernel is applied at, so the output is smaller and the computation cheaper, but the kernel holds exactly the same weights.",
            },
            {
              q: "Why are two 3×3 layers preferred to one 5×5?",
              a: "They have the same 5×5 receptive field but use 18 weights instead of 25, and there is an extra non-linearity between them, so the pair is strictly more expressive and cheaper.",
            },
            {
              q: "Are channels only for colours?",
              a: "No. The third dimension holds whatever the data provides — RGB, YUV, RGBA, separate sensor readings — and from the second layer onwards it is just the previous layer's filter count.",
            },
          ],
        },
      ],
    },
  ],
};
