import { readFile, writeFile } from "node:fs/promises";

const facts = JSON.parse(await readFile(new URL("../data/facts.json", import.meta.url), "utf8"));
const variants = [
  (f) => `根據《${f.lawName}》第${f.article}條，以下哪項說法正確？`,
  (f) => `《${f.lawName}》第${f.article}條就「${f.topic}」訂明甚麼？`,
  (f) => `以下哪項最準確概括《${f.lawName}》第${f.article}條？`,
  (f) => `若要引用第${f.article}條說明「${f.topic}」，應選哪項？`,
  (f) => `哪一項與《${f.lawName}》第${f.article}條的內容相符？`,
  (f) => `就「${f.topic}」而言，《${f.lawName}》第${f.article}條的規定是甚麼？`,
  (f) => `請選出《${f.lawName}》第${f.article}條所確立的規則。`,
  (f) => `閱讀第${f.article}條後，以下哪個結論最恰當？`,
  (f) => `有關「${f.topic}」的法律安排，哪項符合第${f.article}條？`,
  (f) => `以下哪項可作為《${f.lawName}》第${f.article}條的正確摘要？`,
  (f) => `要完成第${f.article}條的溫習筆記，哪項內容應列入？`,
  (f) => `哪一個答案正確表達第${f.article}條的法律原則？`,
  (f) => `《${f.lawName}》第${f.article}條的重點是哪一項？`,
  (f) => `如考查「${f.topic}」，下列哪項是第${f.article}條的正確答案？`,
  (f) => `選出符合《${f.lawName}》第${f.article}條的陳述。`,
  (f) => `以下哪項是對第${f.article}條的正確概括？`,
  (f) => `就第${f.article}條的內容，哪項表述正確？`,
  (f) => `《${f.lawName}》第${f.article}條所涵蓋的事項應如何描述？`,
  (f) => `哪項說法能正確完成「${f.topic}」的條文摘要？`,
  (f) => `從下列選項中，選出第${f.article}條所反映的安排。`,
];

const lawNames = { basic: "基本法", nsl: "香港國安法" };
const sources = {
  basic: "https://www.basiclaw.hk/",
  nsl: "https://www.basiclaw.hk/nsl",
};
const bank = [];

for (const [factIndex, fact] of facts.entries()) {
  const enriched = { ...fact, lawName: lawNames[fact.law] };
  const variantCount = factIndex < 43 ? 20 : 19;
  for (let variant = 0; variant < variantCount; variant += 1) {
    const peers = facts.filter((candidate) => candidate.law === fact.law && candidate.id !== fact.id);
    const distractors = [];
    for (let step = 0; distractors.length < 3 && step < facts.length; step += 1) {
      const candidate = peers[(factIndex * 3 + variant * 7 + step) % peers.length];
      if (candidate.answer !== fact.answer && !distractors.includes(candidate.answer)) {
        distractors.push(candidate.answer);
      }
    }

    const answerIndex = (factIndex * 7 + variant * 3) % 4;
    const choices = [...distractors];
    choices.splice(answerIndex, 0, fact.answer);
    bank.push({
      id: `${fact.id}-${String(variant + 1).padStart(2, "0")}`,
      law: fact.law,
      article: fact.article,
      topic: fact.topic,
      prompt: `【${enriched.lawName}】${variants[variant](enriched)}`,
      options: choices,
      answerIndex,
      answer: fact.answer,
      explanation: fact.explanation,
      source: sources[fact.law],
    });
  }
}

if (bank.length !== 2000) {
  throw new Error(`Expected exactly 2,000 questions; generated ${bank.length}.`);
}

if (new Set(bank.map((question) => question.prompt)).size !== bank.length) {
  const seenPrompts = new Set();
  const duplicate = bank.find((question) => {
    if (seenPrompts.has(question.prompt)) return true;
    seenPrompts.add(question.prompt);
    return false;
  });
  throw new Error(`Duplicate prompt found: ${duplicate.prompt}`);
}

await writeFile(
  new URL("../data/questions.json", import.meta.url),
  `${JSON.stringify(bank, null, 2)}\n`,
  "utf8",
);
console.log(`Generated ${bank.length} static questions from ${facts.length} curated provision notes.`);
