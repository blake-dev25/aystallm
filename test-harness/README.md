# Test harness

A standalone page for benchmarking the game's models in the browser. It runs a model over questions from the game's question pool and reports load time, accuracy, response time, and answer-letter bias.

The harness uses the game's own inference worker, model cache, prompt, and answer scoring, so its results match what players see. The models it tests are defined in `src/lib/inference/candidate-models.ts`.

## Running

```sh
bun run test-harness
```

This starts a Vite development server at `http://localhost:5180`. The port is fixed so the harness always runs on the same origin and reuses the same model cache. The server sends the cross-origin isolation headers that multithreaded WebAssembly requires.

## Usage

1. Choose a model, an execution path (WebGPU or WebAssembly), and the number of questions.
2. Optionally check **Ask each question in all 4 answer orders**.
3. Click **Run selected model**, or **Run every model** to run each model in turn.

Each run adds a row to the results table. **Download results as JSON** exports every run, including each answer and its letter scores. **Stop** ends the current run and any models still queued. A stopped or failed run keeps a row with the answers it completed.

The **Downloaded models** section shows which models are cached and deletes them. Browsers keep caches per origin, so the harness's cache is separate from the game's.

## Question selection

Questions come from `static/question-pool.json`. The harness cycles through easy, medium, hard, and expert, taking each difficulty's questions in pool order, so a given question count always selects the same questions. The default is 20, and any count from 1 to the size of the pool is accepted.

By default each question is asked once. Within each difficulty, the correct answer's position rotates through A, B, C, and D, and each difficulty starts the rotation on a different letter. Every difficulty, and the run as a whole, then has its correct answers spread across the four letters as evenly as the question count allows. With **Ask each question in all 4 answer orders** checked, each question is asked four times, once with the correct answer in each position. Use this mode to measure letter bias: it separates what a model knows from the letter it prefers, and a model that always picks the same letter scores exactly 25%.

## Results

| Column                              | Meaning                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------- |
| Initialization                      | Time from the last model file finishing its download or cache read until the model is ready |
| Threads                             | WebAssembly threads configured for ONNX Runtime                                             |
| Answer orders                       | Whether each question was asked once or in all 4 answer orders                              |
| Overall, Easy, Medium, Hard, Expert | Accuracy as a percentage and a count                                                        |
| Median response, Slowest response   | Seconds to answer one question, measured inside the worker                                  |
| Over 10 s                           | Answers that took longer than the 10-second target                                          |
| Picked A, B, C, D                   | How often the model chose each letter                                                       |

The JSON export also records the browser environment: user agent, WebGPU adapter, cross-origin isolation, logical processor count, and reported device memory.

## Scoring

Each question is sent as a single user message through the model's chat template, with thinking mode disabled where the template supports it:

```
Question: {question}
A. {choice}
B. {choice}
C. {choice}
D. {choice}
Answer with the letter of the correct choice.
```

The model runs one forward pass, and its answer is whichever of the tokens A, B, C, and D scores highest as the next token. No text is generated. Loading fails if any of the four letters is not a single token in the model's tokenizer, and a question fails if its prompt exceeds 512 tokens.

## Measuring memory

Browsers do not report a page's total memory use, including GPU memory, so the harness does not measure it. To measure it on Windows:

1. Restart Chrome, so the GPU process's peak reflects only this run.
2. Open the harness, then open Chrome's Task Manager (Shift+Esc) and note the process IDs of the harness tab and the GPU process.
3. Run the model, then run:

```powershell
Get-Process -Id <tab pid>, <gpu process pid> | Select-Object Id, @{n='PeakGB';e={[math]::Round($_.PeakWorkingSet64/1GB,2)}}
```

On the WebGPU path, add the two values. On a discrete GPU, the model's weights live in video memory, which the working set does not include. Read the **Dedicated GPU memory** column in the Details tab of Windows Task Manager instead.
