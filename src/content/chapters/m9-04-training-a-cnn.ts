import type { Chapter } from "@/types/content";

export const trainingACnn: Chapter = {
  slug: "training-a-cnn",
  title: "Training a CNN end to end",
  description:
    "The five-stage skeleton the tutorial follows, augmentation in the transform, checkpointing on best validation loss, and the 99.31% result read properly.",
  icon: "◉",
  order: 4,
  moduleId: "m9",
  estimatedMinutes: 24,
  prerequisites: ["pooling-and-architecture", "regularising-neural-networks"],
  sourceRefs: [
    "CNN/Convolutional_neural_networks_resources/cnn_tutorial_v01.ipynb",
  ],
  islpChapters: ["Ch 10.3", "Ch 10.7"],
  sections: [
    {
      id: "why",
      kind: "why",
      title: "The same five stages, every time",
      blocks: [
        {
          type: "prose",
          html: "The CNN tutorial is organised into five numbered sections, and the numbering is not decoration — it is the order you should build any vision model in, and it maps one-to-one onto the nine-step pipeline from Module 7.",
        },
        {
          type: "table",
          headers: ["Tutorial section", "What it fixes", "Module 7 step"],
          rows: [
            ["1 · Setup", "Imports, seeds, device", "— (hygiene)"],
            [
              "2 · Dataset",
              "Loading, augmentation, the 80/20 split",
              "Load, EDA, Split",
            ],
            ["3 · Model", "Architecture, initialisation, summary", "Design"],
            [
              "4 · Configurations",
              "Loss, optimizer, epochs",
              "Loss and optimiser",
            ],
            [
              "5 · Fitting",
              "Train, validate, checkpoint, test",
              "Model, Evaluate",
            ],
          ],
        },
        {
          type: "bigIdea",
          content:
            "Setup, Dataset, Model, Configurations, Fitting. Decide each one before you write the next, and the training loop becomes boring — which is what you want it to be.",
        },
      ],
    },
    {
      id: "how",
      kind: "how",
      title: "Stage by stage",
      blocks: [
        { type: "heading", level: 3, content: "1 · Setup: seeds and device" },
        {
          type: "code",
          code: {
            language: "python",
            title: "reproducibility and hardware, in four lines",
            code: `torch.manual_seed(42)
np.random.seed(42)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Device in Use: ", device)`,
            caption:
              "Both seeds, because the data split uses NumPy's generator and the weight initialisation uses PyTorch's. Seeding only one leaves the run half-reproducible.",
          },
        },
        {
          type: "prose",
          html: "The <code>device</code> line is the pattern that makes a notebook run anywhere: resolve the device once, then move both the model and every batch onto it. Forgetting to move one of the two gives <code>Expected all tensors to be on the same device</code> — the most common PyTorch error there is.",
        },
        {
          type: "heading",
          level: 3,
          content: "2 · Dataset: augmentation lives in the transform",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "the transform, and the three loaders",
            code: `BATCH_SIZE = 128

transform = transforms.Compose([
    transforms.RandomAffine(degrees=(0, 0), shear=(-15, 15, -5, 5)),  # augmentations
    transforms.ToTensor(),
])

complete_training_data = torchvision.datasets.MNIST(root='./data', train=True,
                                                    download=True, transform=transform)
testset = torchvision.datasets.MNIST(root='./data', train=False,
                                     download=True, transform=transform)

train_size = int(0.8 * len(complete_training_data))
val_size = len(complete_training_data) - train_size
trainset, valset = torch.utils.data.random_split(complete_training_data, [train_size, val_size])

trainloader = torch.utils.data.DataLoader(trainset, batch_size=BATCH_SIZE, shuffle=True)
valloader   = torch.utils.data.DataLoader(valset,   batch_size=BATCH_SIZE, shuffle=True)
testloader  = torch.utils.data.DataLoader(testset,  batch_size=1, shuffle=False)`,
            caption:
              "60,000 training images split 80/20 → 48,000 train and 12,000 validation, which at batch 128 gives the 375 and 94 steps per epoch you see in the progress bars.",
          },
        },
        {
          type: "prose",
          html: "The augmentation is a <b>shear</b>, not a rotation: <code>shear=(-15, 15, -5, 5)</code> slants each digit horizontally by up to ±15° and vertically by up to ±5°, while <code>degrees=(0, 0)</code> explicitly disables rotation. That is a well-chosen transformation for handwriting — people genuinely slant their writing — and it is label-preserving in a way that rotation past a certain angle is not.",
        },
        {
          type: "trap",
          html: "Notice that the same <code>transform</code> is attached to <i>both</i> the training and the test set, so the test images are sheared too. That is unusual — normally you augment training only — and it means the reported 99.31% is measured on augmented test data. It does not invalidate the number, but it is not quite the same number as 'accuracy on clean MNIST', and it is the kind of detail worth spotting when you read someone else's notebook.",
        },
        {
          type: "heading",
          level: 3,
          content: "3 and 4 · Model and configurations",
        },
        {
          type: "code",
          code: {
            language: "python",
            title: "three decisions, three lines",
            code: `model = ClassifierCNN(num_classes=10).to(device)   # 3 · Model
criterion = nn.CrossEntropyLoss()                 # 4a · Loss
optimizer = optim.Adam(model.parameters(), lr=1e-3)  # 4b · Optimizer
num_epochs = 25                                   # 4c · Epochs`,
            caption:
              "Adam at 1e-3 is its canonical learning rate — the one case in this course where the default really is the right starting point.",
          },
        },
        {
          type: "heading",
          level: 3,
          content: "5 · Fitting: the loop that keeps the best epoch",
        },
        {
          type: "prose",
          html: "Five lines carry the whole of training, and they run in this order every batch. <code>optimizer.zero_grad()</code> clears the gradients the previous batch left behind. <code>model(images)</code> is the forward pass. <code>criterion(outputs, labels)</code> measures how wrong it was. <code>loss.backward()</code> walks that error back through every layer. <code>optimizer.step()</code> moves the weights. Everything else in the cell below is bookkeeping: <code>model.train()</code> and <code>model.eval()</code> switch dropout on and off and tell BatchNorm whether to use this batch’s statistics or its running averages; <code>torch.no_grad()</code> stops the validation pass building a graph it will never differentiate; and <code>loss.item() * images.size(0)</code>, divided at the end by the dataset size, gives a true per-sample mean even when the last batch is short.",
        },
        {
          type: "notebookCells",
          slug: "cnn-tutorial",
          cells: [13],
          note: "The lecture’s own loop, with all 25 epochs of output and the loss curve it plots at the end. The if-statement at the bottom is the checkpoint — watch which epochs print “Model weights saved”.",
        },
        {
          type: "memoryHook",
          content: "Zero, forward, loss, backward, step.",
          detail:
            "In that order, every batch. Omit zero_grad() and gradients accumulate across batches, so the model takes a step based on everything it has ever seen — a bug that trains, slowly and wrongly.",
        },
        {
          type: "prose",
          html: "The checkpoint block is early stopping without stopping. The run continues for all 25 epochs, but the file on disk only ever holds the weights from the epoch with the lowest validation loss, and testing reloads that file. You never have to guess the right number of epochs — you just have to run enough of them. What that checkpoint scores on the 10,000 held-out images is the next section.",
        },
        {
          type: "notebookRef",
          slug: "cnn-tutorial",
          cells: "sections 1–5 and the confusion matrix",
          note: "The whole notebook in one place — the cells quoted here plus the ones they skip, each with its real output.",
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
            "<b>Missing <code>optimizer.zero_grad()</code>.</b> PyTorch accumulates gradients by design. Without the reset, each step uses the sum of all gradients so far. It trains; it trains badly.",
            "<b>Missing <code>model.eval()</code> / <code>model.train()</code>.</b> Dropout and BatchNorm both change behaviour. This network has both, so forgetting the switch affects every reported number.",
            "<b>Validating without <code>torch.no_grad()</code>.</b> It still computes the right loss, but builds a graph for every batch and can exhaust GPU memory on a larger model.",
            "<b>Averaging the loss wrongly.</b> <code>sum(losses) / len(loader)</code> averages per batch, which is only correct if every batch is the same size. The last one usually is not.",
            "<b>Testing the last epoch.</b> If you checkpoint but never reload, you have written a file and then ignored it.",
            "<b><code>batch_size=1</code> on the test loader.</b> Correct but slow — 10,000 forward passes one at a time. Fine for a tutorial; raise it in practice.",
          ],
        },
        {
          type: "citation",
          source: "ISLP Ch 10.7",
          detail:
            "ISLP's section on fitting neural networks covers the same loop and the role of the validation set in choosing when to stop.",
        },
      ],
    },
    {
      id: "real",
      kind: "real",
      title: "The result, read properly",
      blocks: [
        {
          type: "result",
          headers: ["Metric", "Value"],
          rows: [
            ["Test accuracy", "<b>99.31%</b>"],
            ["Precision (weighted)", "99.31%"],
            ["Recall (weighted)", "99.31%"],
            ["Errors", "69 of 10,000"],
            ["Feedforward baseline (Module 8)", "93.86% — 614 errors"],
          ],
        },
        {
          type: "result",
          headers: ["Epoch", "Train loss", "Val loss", "Checkpoint?"],
          rows: [
            ["1", "0.2412", "0.0840", "saved"],
            ["2", "0.0831", "0.0530", "saved"],
            ["3", "0.0677", "0.0444", "saved"],
            ["4", "0.0572", "0.0385", "saved"],
            ["5", "0.0512", "0.0359", "saved"],
            ["6", "0.0438", "<b>0.0482</b>", "— worse than epoch 5"],
            ["7", "0.0403", "0.0398", "— still worse"],
          ],
          caption: "The first seven of 25 epochs, from the notebook's output.",
        },
        {
          type: "prose",
          html: "That table is the most instructive thing in the chapter. Training loss falls monotonically — 0.24, 0.083, 0.068, 0.057, 0.051, 0.044, 0.040 — exactly as it should. Validation loss falls for five epochs and then <b>goes back up at epoch 6</b>, and does not beat epoch 5 at epoch 7 either.<br><br>So the model got better at the training set and worse at generalising, starting around epoch 6. Twenty more epochs of that follow. Without the checkpoint, the weights you tested would be whatever epoch 25 left behind; with it, you test epoch 5 or whichever later epoch finally beat it. That single <code>if</code> statement is the difference.",
        },
        {
          type: "trap",
          html: "A word on 99.31% being a weak signal. MNIST is close to saturated — the human error rate is around 0.2% and published models reach 99.8%. At that level, differences of a tenth of a point are noise from the seed and the split, not evidence about architecture. Use MNIST to check that your pipeline is correct, then move to CIFAR-10, which the next chapter does, to find out whether your architecture is any good.",
        },
        {
          type: "notebookCells",
          slug: "cnn-tutorial",
          cells: [14, 15],
          note: "Reloading the best checkpoint, scoring it, and the confusion matrix those numbers come from.",
        },
      ],
    },
    {
      id: "practice",
      kind: "practice",
      title: "Practice project",
      blocks: [
        {
          type: "prose",
          html: "The notebook ends with four take-home exercises. They are well chosen, so here they are with success criteria attached.",
        },
        {
          type: "list",
          ordered: true,
          items: [
            "Add rotation augmentation and see whether performance changes. <b>Success:</b> you report before and after, and you can say why ±10° is safe for digits where ±180° is not.",
            "Train one smaller and one larger model. <b>Success:</b> three accuracies and three parameter counts, and a sentence on whether the extra capacity paid for itself.",
            "Drop the provided test set and re-split the training data 80/10/10. Retrain and compare. <b>Success:</b> you can say why the new test score differs, and which of the two you would quote.",
            "Change the optimizer away from Adam. <b>Success:</b> you tried SGD with momentum at a learning rate appropriate to <i>it</i>, not at Adam's 1e-3.",
          ],
        },
        { type: "heading", level: 3, content: "Stretch goals" },
        {
          type: "list",
          items: [
            "Remove the augmentation from the <i>test</i> transform only, and re-measure. That gives you the clean-MNIST number the 99.31% is usually assumed to be.",
            "Plot train and validation loss for all 25 epochs and mark the checkpointed epoch. Then argue for the epoch count you would actually use.",
            "Look at the 69 misclassified test digits. Most will be genuinely ambiguous — which is what a 99.3% ceiling looks like from the inside.",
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
            "Setup, Dataset, Model, Configurations, Fitting — decide each before writing the next.",
            "Zero, forward, loss, backward, step. In that order, every batch.",
            "model.train() and model.eval() switch dropout and BatchNorm. Both matter here.",
            "Weight the loss by batch size and divide by the dataset size, not the batch count.",
            "Checkpoint on best validation loss, then reload it before testing.",
            "99.31% versus 93.86% — nine times fewer errors, from architecture alone.",
          ],
        },
        {
          type: "vivaQuestions",
          items: [
            {
              q: "Why does the training loop call optimizer.zero_grad() first?",
              a: "PyTorch accumulates gradients into .grad by design, which is useful for things like gradient accumulation across batches. Without the reset, every step uses the running sum of all gradients so far.",
            },
            {
              q: "What does the checkpoint block achieve?",
              a: "Early stopping without stopping: training runs the full schedule but the saved file always holds the lowest-validation-loss epoch, and testing reloads it. You never have to guess the epoch count.",
            },
            {
              q: "The validation loss rose at epoch 6 while training loss fell. What is that?",
              a: "The onset of overfitting. The model is still improving on the training set and starting to generalise worse — which is exactly the signal the checkpoint uses to decide which weights to keep.",
            },
            {
              q: "Why are accuracy, precision and recall all 99.31%?",
              a: "With average='weighted' on a balanced ten-class problem, the per-class scores are averaged by support, and for a single-label multiclass task that reduces to accuracy.",
            },
            {
              q: "Why move on from MNIST?",
              a: "It is nearly saturated — around 99.8% is attainable and human error is about 0.2% — so differences of a tenth of a point are seed noise. It validates a pipeline; it does not discriminate between architectures.",
            },
          ],
        },
      ],
    },
  ],
};
