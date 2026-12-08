const STORAGE_KEY = "hk-law-practice-progress-v1";
const LETTERS = ["A", "B", "C", "D"];

const elements = {
  loading: document.querySelector("#loading"),
  error: document.querySelector("#error"),
  quiz: document.querySelector("#quiz"),
  bankTotal: document.querySelector("#bank-total"),
  countAll: document.querySelector("#count-all"),
  countBasic: document.querySelector("#count-basic"),
  countNsl: document.querySelector("#count-nsl"),
  search: document.querySelector("#search"),
  position: document.querySelector("#position"),
  visibleTotal: document.querySelector("#visible-total"),
  progress: document.querySelector("#progress-bar"),
  lawBadge: document.querySelector("#law-badge"),
  article: document.querySelector("#article-label"),
  topic: document.querySelector("#topic-label"),
  prompt: document.querySelector("#prompt"),
  options: document.querySelector("#options"),
  feedback: document.querySelector("#feedback"),
  feedbackIcon: document.querySelector("#feedback-icon"),
  feedbackHeading: document.querySelector("#feedback-heading"),
  feedbackAnswer: document.querySelector("#feedback-answer"),
  feedbackExplanation: document.querySelector("#feedback-explanation"),
  sourceLink: document.querySelector("#source-link"),
  score: document.querySelector("#score-value"),
  answered: document.querySelector("#answered-value"),
  previous: document.querySelector("#previous"),
  next: document.querySelector("#next"),
  shuffle: document.querySelector("#shuffle"),
  reset: document.querySelector("#reset"),
};

let bank = [];
let currentLaw = "all";
let visibleQuestions = [];
let currentIndex = 0;
let progress = {};

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // The practice session remains usable when browser storage is unavailable.
  }
}

function filterQuestions() {
  const query = elements.search.value.trim().toLocaleLowerCase();
  visibleQuestions = bank.filter((question) => {
    const matchesLaw = currentLaw === "all" || question.law === currentLaw;
    const searchable = `${question.prompt} ${question.topic} 第${question.article}條 ${question.law}`.toLocaleLowerCase();
    return matchesLaw && (!query || searchable.includes(query));
  });
  currentIndex = Math.min(currentIndex, Math.max(visibleQuestions.length - 1, 0));
  render();
}

function updateCounts() {
  const basic = bank.filter((question) => question.law === "basic").length;
  const nsl = bank.length - basic;
  elements.bankTotal.textContent = bank.length.toLocaleString("zh-HK");
  elements.countAll.textContent = bank.length.toLocaleString("zh-HK");
  elements.countBasic.textContent = basic.toLocaleString("zh-HK");
  elements.countNsl.textContent = nsl.toLocaleString("zh-HK");
}

function renderScore() {
  const answers = Object.values(progress);
  elements.answered.textContent = answers.length.toLocaleString("zh-HK");
  elements.score.textContent = answers.filter((answer) => answer.correct).length.toLocaleString("zh-HK");
}

function render() {
  const question = visibleQuestions[currentIndex];
  if (!question) {
    elements.quiz.hidden = true;
    elements.error.hidden = true;
    elements.loading.hidden = true;
    elements.noResults?.remove();
    const empty = document.createElement("div");
    empty.id = "no-results";
    empty.className = "loading-state";
    empty.textContent = bank.length ? "找不到符合條件的題目，試試其他關鍵字或題庫。" : "目前沒有可用題目。";
    elements.quiz.parentElement.append(empty);
    elements.noResults = empty;
    renderScore();
    return;
  }

  elements.noResults?.remove();
  elements.quiz.hidden = false;
  elements.position.textContent = String(currentIndex + 1).padStart(2, "0");
  elements.visibleTotal.textContent = visibleQuestions.length.toLocaleString("zh-HK");
  elements.progress.style.width = `${((currentIndex + 1) / visibleQuestions.length) * 100}%`;
  elements.lawBadge.textContent = question.law === "basic" ? "基本法" : "香港國安法";
  elements.lawBadge.classList.toggle("is-nsl", question.law === "nsl");
  elements.article.textContent = `第 ${question.article} 條`;
  elements.topic.textContent = question.topic;
  elements.prompt.textContent = question.prompt;
  elements.options.replaceChildren();

  const savedAnswer = progress[question.id];
  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "option-button";
    button.type = "button";
    button.disabled = Boolean(savedAnswer);
    if (savedAnswer?.selectedIndex === index) button.classList.add("is-selected");
    if (savedAnswer && index === question.answerIndex) button.classList.add("is-correct");
    if (savedAnswer?.selectedIndex === index && !savedAnswer.correct) button.classList.add("is-wrong");
    const trailingMark = savedAnswer
      ? index === question.answerIndex
        ? "✓"
        : savedAnswer.selectedIndex === index
          ? "×"
          : ""
      : "";
    button.innerHTML = `<span class="option-letter">${LETTERS[index]}</span><span class="option-text"></span><span class="option-trailing" aria-hidden="true">${trailingMark}</span>`;
    button.querySelector(".option-text").textContent = option;
    button.setAttribute("aria-label", `${LETTERS[index]}：${option}`);
    button.addEventListener("click", () => submitAnswer(question, index));
    elements.options.append(button);
  });

  if (savedAnswer) showFeedback(question, savedAnswer.correct);
  else elements.feedback.hidden = true;

  elements.previous.disabled = currentIndex === 0;
  elements.next.innerHTML = currentIndex === visibleQuestions.length - 1
    ? "回到第一題 <span aria-hidden=\"true\">↶</span>"
    : "下一題 <span aria-hidden=\"true\">→</span>";
  renderScore();
}

function showFeedback(question, correct) {
  elements.feedback.hidden = false;
  elements.feedback.classList.toggle("is-wrong", !correct);
  elements.feedbackIcon.textContent = correct ? "✓" : "!";
  elements.feedbackHeading.textContent = correct ? "答對了，做得好！" : "再記住這個法條重點";
  elements.feedbackAnswer.textContent = `參考答案：${question.answer}`;
  elements.feedbackExplanation.textContent = question.explanation;
  elements.sourceLink.href = question.source;
}

function submitAnswer(question, selectedIndex) {
  if (progress[question.id]) return;
  const correct = selectedIndex === question.answerIndex;
  progress[question.id] = { selectedIndex, correct };
  saveProgress();
  showFeedback(question, correct);
  render();
}

function goTo(offset) {
  currentIndex = Math.min(Math.max(currentIndex + offset, 0), visibleQuestions.length - 1);
  render();
}

function chooseLaw(law) {
  currentLaw = law;
  document.querySelectorAll(".filter-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.law === law);
  });
  currentIndex = 0;
  filterQuestions();
}

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => chooseLaw(button.dataset.law));
});
elements.search.addEventListener("input", () => {
  currentIndex = 0;
  filterQuestions();
});
elements.previous.addEventListener("click", () => goTo(-1));
elements.next.addEventListener("click", () => {
  if (currentIndex === visibleQuestions.length - 1) {
    currentIndex = 0;
    render();
  } else {
    goTo(1);
  }
});
elements.shuffle.addEventListener("click", () => {
  if (visibleQuestions.length < 2) return;
  const nextIndex = Math.floor(Math.random() * (visibleQuestions.length - 1));
  currentIndex = nextIndex >= currentIndex ? nextIndex + 1 : nextIndex;
  render();
});
elements.reset.addEventListener("click", () => {
  const confirmed = window.confirm("要清除這部裝置已保存的答題進度嗎？");
  if (!confirmed) return;
  progress = {};
  saveProgress();
  render();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== elements.search) {
    event.preventDefault();
    elements.search.focus();
  } else if (event.key === "ArrowRight" && !elements.next.disabled) {
    elements.next.click();
  } else if (event.key === "ArrowLeft" && !elements.previous.disabled) {
    goTo(-1);
  } else if (/^[1-4]$/.test(event.key) && !elements.quiz.hidden) {
    elements.options.querySelectorAll(".option-button")[Number(event.key) - 1]?.click();
  }
});

async function start() {
  progress = readProgress();
  try {
    const response = await fetch("./data/questions.json");
    if (!response.ok) throw new Error(`Question bank request failed (${response.status}).`);
    bank = await response.json();
    if (!Array.isArray(bank) || bank.length !== 2000) {
      throw new Error("Question bank must contain exactly 2,000 items.");
    }
    updateCounts();
    elements.loading.hidden = true;
    filterQuestions();
  } catch (error) {
    console.error(error);
    elements.loading.hidden = true;
    elements.error.hidden = false;
  }
}

start();
