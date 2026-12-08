# 港法練習

A dependency-free static practice site for the Hong Kong Basic Law and Hong Kong National Security Law.

## Run locally

```powershell
npm run dev
```

Open `http://localhost:4173`.

## Question bank

`data/questions.json` is the static, pre-generated bank consumed by the page. It contains exactly 2,000 question records, each with four options, a stored answer, a short explanation, and a source link. The bank is composed from 103 curated article notes in `data/facts.json`, with varied question stems and distractor ordering.

Regenerate the bank after changing the fact notes:

```powershell
npm run generate
```

The original law texts are linked at [Basic Law](https://www.basiclaw.hk/) and [Hong Kong National Security Law](https://www.basiclaw.hk/nsl). This site is for study only; consult the latest official text for authoritative wording.
