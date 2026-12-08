# 港法練習

A dependency-free static practice site for the Hong Kong Basic Law and Hong Kong National Security Law.

## Run locally

```powershell
npm run dev
```

Open `http://localhost:4173`. Use the **生成題庫** button in the practice-range panel to validate the fact notes and regenerate the bank from the page. Generation is available only through this local development server.

## Question bank

`data/facts.json` contains concise summaries for all 160 Basic Law articles and all 66 National Security Law articles. `data/questions.json` is a static bank with one four-option question per article and 20 additional, same-article true/false checks. Around 30% of article questions use manually curated full-statement distractors; the remaining questions use a focused fill-in prompt and short keyword or number choices. Article-specific alternatives are selected to match the answer category. Each item includes its answer, explanation, source link, and article provenance.

Regenerate the bank after changing the fact notes:

```powershell
npm run generate
```

This first completes and validates the 226 article summaries, then regenerates and validates the question bank. The bank size follows article coverage instead of a fixed item quota.

The original law texts are linked at [Basic Law](https://www.basiclaw.hk/) and [Hong Kong National Security Law](https://www.basiclaw.hk/nsl). This site is for study only; consult the latest official text for authoritative wording.

## Timed test

Choose a test size in steps of 10 (10–220 for the current bank) before selecting **開始測驗**. Each test samples the selected number of distinct law/article pairs without repeating a provision, chooses one item per provision, and assigns each question an independent random time limit from 20 to 60 seconds. Unanswered questions advance automatically when their timer expires. The results page shows the score and explanations for missed or unanswered questions.
