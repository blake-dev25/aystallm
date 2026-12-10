# Are You Smarter Than a Large Language Model?

[areyousmarterthanalargelanguagemodel.com](https://areyousmarterthanalargelanguagemodel.com)

A browser-based quiz where a person and a language model running on their own device answer the same questions in real time.

## How it plays

A quiz is 20 multiple-choice questions. The player first picks an AI (Easy or Normal) and a question set (Mix, Easy, Medium, or Hard). The player and the model answer each question at the same time, side by side. Once both have answered, both picks are graded on screen. At the end, the player sees both scores, finds out whether they are smarter than a large language model, and can look back over the graded quiz.

The model picks its answer in a single inference pass. It reads the question and the four lettered choices, and its highest-scoring letter is its answer. It never sees the answer key or the player's pick.

## Stack

| Area              | Technology           |
| ----------------- | -------------------- |
| Frontend          | Svelte and SvelteKit |
| Language          | TypeScript           |
| Browser inference | Transformers.js      |
| GPU execution     | WebGPU               |
| CPU execution     | WebAssembly          |

## Models

Each AI difficulty uses one of IBM's Granite 4.0 models.

| Property                | Easy                                     | Normal                                 |
| ----------------------- | ---------------------------------------- | -------------------------------------- |
| Model                   | Granite 4.0 H 350M (q4)                  | Granite 4.0 H 1B (q4)                  |
| Hugging Face repository | `onnx-community/granite-4.0-h-350m-ONNX` | `onnx-community/granite-4.0-h-1b-ONNX` |
| Download size           | 249 MiB (261 MB)                         | 974 MiB (1,021 MB)                     |

The models are defined in `src/lib/inference/candidate-models.ts`, each pinned to a Hugging Face revision. The [test harness](test-harness/README.md) benchmarks them in the browser.

## Local development

```sh
bun install
bun run dev
```

| Command                | What it does                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `bun run check`        | Type-checks the project                                                            |
| `bun run lint`         | Runs Prettier and ESLint                                                           |
| `bun run build`        | Builds the static site                                                             |
| `bun run test-harness` | Starts the model test harness site                                                 |
| `bun run licenses`     | Generates the third-party license files                                            |
| `bun run brand-images` | Generates the social card and icon images from `static/favicon.svg` (needs Chrome) |
| `bun run deploy`       | Builds the site and deploys it to AWS with the CDK app in `infra/`                 |

Deploying reads the AWS CLI profile, AWS account ID, and Route 53 hosted zone ID from `infra/.env`. Copy `infra/.env.example` to `infra/.env` and fill it in.

## Licensing

The project is licensed under Apache 2.0. Dependencies, fonts, and the models use permissive licenses such as Apache 2.0, MIT, or ISC. The desk texture is Teak Veneer by Jenelle van Heerden for Poly Haven, released under CC0.
