const STORAGE_KEY = "hk-law-practice-progress-v3";
const LETTERS = ["A", "B", "C", "D"];
const DEFAULT_TEST_QUESTION_COUNT = 70;
const TEST_QUESTION_STEP = 10;
const MIN_QUESTION_SECONDS = 20;
const MAX_QUESTION_SECONDS = 60;

const elements = {
  loading: document.querySelector("#loading"),
  error: document.querySelector("#error"),
  quiz: document.querySelector("#quiz"),
  results: document.querySelector("#results"),
  bankTotal: document.querySelector("#bank-total"),
  countAll: document.querySelector("#count-all"),
  countBasic: document.querySelector("#count-basic"),
  countNsl: document.querySelector("#count-nsl"),
  search: document.querySelector("#search"),
  position: document.querySelector("#position"),
  visibleTotal: document.querySelector("#visible-total"),
  progressTrack: document.querySelector("#progress-track"),
  progress: document.querySelector("#progress-bar"),
  progressCompleted: document.querySelector("#progress-completed"),
  progressTotal: document.querySelector("#progress-total"),
  correctRate: document.querySelector("#correct-rate-value"),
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
  testQuestionCount: document.querySelector("#test-question-count"),
  testToggle: document.querySelector("#test-toggle"),
  generateBank: document.querySelector("#generate-bank"),
  generateStatus: document.querySelector("#generate-status"),
  testClock: document.querySelector("#test-clock"),
  questionTime: document.querySelector("#question-time"),
  testTimeLeft: document.querySelector("#test-time-left"),
  timerBar: document.querySelector("#timer-bar"),
  testStatus: document.querySelector("#test-status"),
  resultsMessage: document.querySelector("#results-message"),
  resultScore: document.querySelector("#result-score"),
  resultAnswered: document.querySelector("#result-answered"),
  resultTime: document.querySelector("#result-time"),
  reviewCount: document.querySelector("#review-count"),
  reviewList: document.querySelector("#review-list"),
  retake: document.querySelector("#retake"),
  returnPractice: document.querySelector("#return-practice"),
};

let bank = [];
let currentLaw = "all";
let visibleQuestions = [];
let currentIndex = 0;
let progress = {};
let viewMode = "practice";
let testQuestionCount = DEFAULT_TEST_QUESTION_COUNT;
let testQuestions = [];
let testAnswers = [];
let questionDeadline = 0;
let questionDuration = 0;
let testStartedAt = 0;
let timerInterval = 0;
let advanceTimeout = 0;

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

function formatTime(seconds) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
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

function configureTestQuestionCounts(availableArticleCount) {
  const maximum = Math.floor(availableArticleCount / TEST_QUESTION_STEP) * TEST_QUESTION_STEP;
  if (maximum < TEST_QUESTION_STEP) {
    throw new Error(`The question bank needs at least ${TEST_QUESTION_STEP} distinct law/article pairs.`);
  }

  elements.testQuestionCount.replaceChildren();
  for (let count = TEST_QUESTION_STEP; count <= maximum; count += TEST_QUESTION_STEP) {
    const option = document.createElement("option");
    option.value = String(count);
    option.textContent = `${count} 題`;
    elements.testQuestionCount.append(option);
  }

  testQuestionCount = Math.min(DEFAULT_TEST_QUESTION_COUNT, maximum);
  elements.testQuestionCount.value = String(testQuestionCount);
  elements.testToggle.textContent = `開始 ${testQuestionCount} 題測驗`;
}

function renderScore() {
  const isTest = viewMode === "test";
  const answers = isTest
    ? testAnswers.filter((answer) => answer?.selectedIndex != null)
    : visibleQuestions.map((question) => progress[question.id]).filter(Boolean);
  const completedCount = isTest
    ? testAnswers.filter(Boolean).length
    : answers.length;
  const questionCount = isTest ? testQuestions.length : visibleQuestions.length;
  const correctCount = answers.filter((answer) => answer.correct).length;
  elements.answered.textContent = answers.length.toLocaleString("zh-HK");
  elements.score.textContent = correctCount.toLocaleString("zh-HK");
  elements.progressCompleted.textContent = completedCount.toLocaleString("zh-HK");
  elements.progressTotal.textContent = questionCount.toLocaleString("zh-HK");
  elements.progressTrack.setAttribute("aria-valuemax", String(Math.max(questionCount, 1)));
  elements.progressTrack.setAttribute("aria-valuenow", String(completedCount));
  elements.progressTrack.setAttribute(
    "aria-valuetext",
    `${completedCount} / ${questionCount} 題已完成`,
  );
  elements.progress.style.width = `${questionCount ? (completedCount / questionCount) * 100 : 0}%`;
  elements.correctRate.textContent = answers.length
    ? `${Math.round((correctCount / answers.length) * 100)}%`
    : "—";
}

function setStudyControlsDisabled(disabled) {
  document.querySelectorAll(".filter-button").forEach((button) => {
    button.disabled = disabled;
  });
  elements.search.disabled = disabled;
  elements.testQuestionCount.disabled = disabled;
  elements.generateBank.disabled = disabled;
}

function currentQuestion() {
  return viewMode === "test" ? testQuestions[currentIndex] : visibleQuestions[currentIndex];
}

function render() {
  if (viewMode === "results") {
    elements.quiz.hidden = true;
    elements.results.hidden = false;
    elements.noResults?.remove();
    return;
  }

  const question = currentQuestion();
  if (!question) {
    elements.quiz.hidden = true;
    elements.results.hidden = true;
    elements.error.hidden = true;
    elements.loading.hidden = true;
    elements.noResults?.remove();
    const empty = document.createElement("div");
    empty.id = "no-results";
    empty.className = "loading-state";
    empty.textContent = "找不到符合條件的題目，試試其他關鍵字或題庫。";
    elements.quiz.parentElement.append(empty);
    elements.noResults = empty;
    renderScore();
    return;
  }

  elements.noResults?.remove();
  elements.results.hidden = true;
  elements.quiz.hidden = false;
  elements.position.textContent = String(currentIndex + 1).padStart(2, "0");
  const questionCount = viewMode === "test" ? testQuestionCount : visibleQuestions.length;
  elements.visibleTotal.textContent = questionCount.toLocaleString("zh-HK");
  elements.lawBadge.textContent = question.law === "basic" ? "基本法" : "香港國安法";
  elements.lawBadge.classList.toggle("is-nsl", question.law === "nsl");
  elements.article.textContent = `第 ${question.article} 條`;
  elements.topic.textContent = question.topic;
  elements.prompt.textContent = question.prompt;
  elements.options.replaceChildren();

  const isTest = viewMode === "test";
  const savedAnswer = isTest ? testAnswers[currentIndex] : progress[question.id];
  const hasResponse = typeof savedAnswer?.selectedIndex === "number";
  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "option-button";
    button.type = "button";
    button.disabled = Boolean(savedAnswer);
    if (savedAnswer?.selectedIndex === index) button.classList.add("is-selected");
    if (!isTest && savedAnswer && index === question.answerIndex) button.classList.add("is-correct");
    if (!isTest && savedAnswer?.selectedIndex === index && !savedAnswer.correct) button.classList.add("is-wrong");
    const trailingMark = !isTest && savedAnswer
      ? index === question.answerIndex
        ? "✓"
        : savedAnswer.selectedIndex === index
          ? "×"
          : ""
      : "";
    button.innerHTML = `<span class="option-letter">${LETTERS[index]}</span><span class="option-text"></span><span class="option-trailing" aria-hidden="true">${trailingMark}</span>`;
    button.querySelector(".option-text").textContent = option;
    button.setAttribute("aria-label", `${LETTERS[index]}：${option}`);
    button.addEventListener("click", () => {
      if (isTest) submitTestAnswer(index);
      else submitPracticeAnswer(question, index);
    });
    elements.options.append(button);
  });

  if (isTest) {
    elements.feedback.hidden = true;
    elements.testClock.hidden = false;
    elements.shuffle.hidden = true;
    elements.reset.hidden = true;
    elements.previous.disabled = true;
    elements.testToggle.textContent = "結束測驗";
    elements.testToggle.classList.add("is-ending");
    elements.next.hidden = false;
    elements.next.innerHTML = currentIndex === testQuestionCount - 1
      ? "交卷 <span aria-hidden=\"true\">✓</span>"
      : "略過本題 <span aria-hidden=\"true\">→</span>";
    elements.testStatus.textContent = hasResponse
      ? "答案已記錄，準備下一題…"
      : "";
    updateTimerDisplay();
  } else {
    elements.testClock.hidden = true;
    elements.shuffle.hidden = false;
    elements.reset.hidden = false;
    elements.previous.disabled = currentIndex === 0;
    elements.testToggle.textContent = `開始 ${testQuestionCount} 題測驗`;
    elements.testToggle.classList.remove("is-ending");
    elements.next.hidden = false;
    elements.next.innerHTML = currentIndex === visibleQuestions.length - 1
      ? "回到第一題 <span aria-hidden=\"true\">↶</span>"
      : "下一題 <span aria-hidden=\"true\">→</span>";
    if (savedAnswer) showFeedback(question, savedAnswer.correct);
    else elements.feedback.hidden = true;
  }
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

function submitPracticeAnswer(question, selectedIndex) {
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

function startQuestionTimer() {
  window.clearInterval(timerInterval);
  questionDuration = testQuestions[currentIndex].timeLimit;
  questionDeadline = Date.now() + questionDuration * 1000;
  elements.testStatus.textContent = "每題限時隨機分配 20–60 秒。";
  updateTimerDisplay();
  timerInterval = window.setInterval(updateTimerDisplay, 200);
}

function stopQuestionTimer() {
  window.clearInterval(timerInterval);
  timerInterval = 0;
}

function updateTimerDisplay() {
  if (viewMode !== "test" || !questionDeadline) return;
  const remaining = Math.max(0, Math.ceil((questionDeadline - Date.now()) / 1000));
  const futureSeconds = testQuestions
    .slice(currentIndex + 1)
    .reduce((total, question) => total + question.timeLimit, 0);
  elements.questionTime.textContent = formatTime(remaining);
  elements.questionTime.classList.toggle("is-low", remaining <= 10);
  elements.testTimeLeft.textContent = formatTime(remaining + futureSeconds);
  elements.timerBar.style.width = `${(remaining / questionDuration) * 100}%`;
  elements.timerBar.classList.toggle("is-low", remaining <= 10);
  if (remaining === 0) handleTimeout();
}

function buildTestQuestions() {
  const articles = new Map();
  for (const question of bank) {
    const key = `${question.law}:${question.article}`;
    if (!articles.has(key)) articles.set(key, []);
    articles.get(key).push(question);
  }
  if (articles.size < testQuestionCount) {
    throw new Error(`A test needs ${testQuestionCount} distinct law/article pairs; only ${articles.size} are available.`);
  }

  return shuffle(
    [...articles.values()].map((questions) => {
      const question = questions[Math.floor(Math.random() * questions.length)];
      const timeLimit = MIN_QUESTION_SECONDS
        + Math.floor(Math.random() * (MAX_QUESTION_SECONDS - MIN_QUESTION_SECONDS + 1));
      return { ...question, timeLimit };
    }),
  ).slice(0, testQuestionCount);
}

function startTest() {
  try {
    stopQuestionTimer();
    window.clearTimeout(advanceTimeout);
    questionDeadline = 0;
    questionDuration = 0;
    testQuestions = buildTestQuestions();
    testAnswers = Array(testQuestionCount).fill(null);
    currentIndex = 0;
    viewMode = "test";
    testStartedAt = Date.now();
    setStudyControlsDisabled(true);
    render();
    startQuestionTimer();
  } catch (error) {
    console.error(error);
    window.alert(`無法建立 ${testQuestionCount} 題測驗，請確認題庫有足夠的不同法條。`);
  }
}

function advanceTest() {
  stopQuestionTimer();
  window.clearTimeout(advanceTimeout);
  questionDeadline = 0;
  questionDuration = 0;
  currentIndex += 1;
  if (currentIndex >= testQuestionCount) {
    finishTest();
    return;
  }
  render();
  startQuestionTimer();
}

function submitTestAnswer(selectedIndex) {
  if (viewMode !== "test" || testAnswers[currentIndex]) return;
  if (Date.now() >= questionDeadline) {
    handleTimeout();
    return;
  }
  const question = testQuestions[currentIndex];
  testAnswers[currentIndex] = {
    selectedIndex,
    correct: selectedIndex === question.answerIndex,
    timedOut: false,
  };
  stopQuestionTimer();
  render();
  advanceTimeout = window.setTimeout(advanceTest, 450);
}

function skipTestQuestion() {
  if (viewMode !== "test" || testAnswers[currentIndex]) return;
  testAnswers[currentIndex] = { selectedIndex: null, correct: false, timedOut: false };
  advanceTest();
}

function handleTimeout() {
  if (viewMode !== "test" || testAnswers[currentIndex]) return;
  testAnswers[currentIndex] = { selectedIndex: null, correct: false, timedOut: true };
  stopQuestionTimer();
  advanceTest();
}

function appendReviewItem(question, answer, index) {
  const item = document.createElement("article");
  item.className = `review-item${answer?.timedOut ? " is-unanswered" : ""}`;

  const heading = document.createElement("div");
  heading.className = "review-item-heading";
  const reference = document.createElement("span");
  reference.textContent = `${String(index + 1).padStart(2, "0")} · ${question.law === "basic" ? "基本法" : "香港國安法"} 第 ${question.article} 條`;
  const outcome = document.createElement("span");
  outcome.className = "review-outcome";
  outcome.textContent = answer?.selectedIndex == null
    ? answer?.timedOut ? "時間到" : "未作答"
    : "答錯";
  heading.append(reference, outcome);

  const prompt = document.createElement("p");
  prompt.className = "review-prompt";
  prompt.textContent = question.prompt;
  const correctAnswer = document.createElement("p");
  correctAnswer.className = "review-answer";
  correctAnswer.textContent = `正確答案：${question.answer}`;
  const explanation = document.createElement("p");
  explanation.className = "review-explanation";
  explanation.textContent = question.explanation;
  const source = document.createElement("a");
  source.className = "source-link";
  source.href = question.source;
  source.target = "_blank";
  source.rel = "noreferrer";
  source.textContent = "查看條文原文 ↗";
  item.append(heading, prompt, correctAnswer, explanation, source);
  elements.reviewList.append(item);
}

function finishTest() {
  stopQuestionTimer();
  window.clearTimeout(advanceTimeout);
  questionDeadline = 0;
  questionDuration = 0;
  const correctCount = testAnswers.filter((answer) => answer?.correct).length;
  const answeredCount = testAnswers.filter((answer) => answer?.selectedIndex != null).length;
  const elapsed = Math.floor((Date.now() - testStartedAt) / 1000);
  const reviewItems = testQuestions
    .map((question, index) => ({ question, answer: testAnswers[index], index }))
    .filter(({ answer }) => !answer?.correct);

  elements.resultScore.textContent = `${correctCount} / ${testQuestionCount}`;
  elements.resultAnswered.textContent = `${answeredCount} / ${testQuestionCount}`;
  elements.resultTime.textContent = formatTime(elapsed);
  elements.resultsMessage.textContent = correctCount === testQuestionCount
    ? "全數答對，你已掌握這次抽中的法條。"
    : `你答對 ${correctCount} 題；以下整理錯題和未作答題目，方便複習。`;
  elements.reviewCount.textContent = `${reviewItems.length} 題`;
  elements.reviewList.replaceChildren();
  if (reviewItems.length === 0) {
    const success = document.createElement("p");
    success.className = "review-empty";
    success.textContent = "沒有錯題，全部答對！";
    elements.reviewList.append(success);
  } else {
    for (const { question, answer, index } of reviewItems) {
      appendReviewItem(question, answer, index);
    }
  }

  viewMode = "results";
  elements.testClock.hidden = true;
  elements.testToggle.classList.remove("is-ending");
  setStudyControlsDisabled(false);
  render();
}

function returnToPractice() {
  stopQuestionTimer();
  window.clearTimeout(advanceTimeout);
  viewMode = "practice";
  currentIndex = 0;
  filterQuestions();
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
elements.testQuestionCount.addEventListener("change", () => {
  testQuestionCount = Number(elements.testQuestionCount.value);
  elements.testToggle.textContent = `開始 ${testQuestionCount} 題測驗`;
});
elements.previous.addEventListener("click", () => goTo(-1));
elements.next.addEventListener("click", () => {
  if (viewMode === "test") {
    if (currentIndex === testQuestionCount - 1) finishTest();
    else skipTestQuestion();
  } else if (currentIndex === visibleQuestions.length - 1) {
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
elements.testToggle.addEventListener("click", () => {
  if (viewMode !== "test") {
    startTest();
    return;
  }
  if (window.confirm("現在結束測驗並查看成績嗎？未作答的題目會計為未作答。")) {
    finishTest();
  }
});
elements.generateBank.addEventListener("click", async () => {
  elements.generateBank.disabled = true;
  elements.generateBank.textContent = "正在生成…";
  elements.generateStatus.classList.remove("is-error");
  elements.generateStatus.textContent = "正在完成資料檢查並生成題庫…";

  try {
    const response = await fetch("/api/generate", { method: "POST" });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || `題庫生成失敗 (${response.status})。`);
    }

    await loadBank();
    elements.generateStatus.textContent = "題庫已生成並載入。";
  } catch (error) {
    console.error(error);
    elements.generateStatus.classList.add("is-error");
    elements.generateStatus.textContent = `生成失敗：${error.message}`;
  } finally {
    elements.generateBank.disabled = viewMode === "test";
    elements.generateBank.textContent = "生成題庫";
  }
});
elements.retake.addEventListener("click", startTest);
elements.returnPractice.addEventListener("click", returnToPractice);

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== elements.search && viewMode === "practice") {
    event.preventDefault();
    elements.search.focus();
  } else if (event.key === "ArrowRight" && viewMode === "test") {
    elements.next.click();
  } else if (event.key === "ArrowRight" && !elements.next.disabled) {
    elements.next.click();
  } else if (event.key === "ArrowLeft" && viewMode === "practice" && !elements.previous.disabled) {
    goTo(-1);
  } else if (/^[1-4]$/.test(event.key) && !elements.quiz.hidden) {
    elements.options.querySelectorAll(".option-button")[Number(event.key) - 1]?.click();
  }
});

async function loadBank() {
  const response = await fetch("./data/questions.json", { cache: "no-store" });
  if (!response.ok) throw new Error(`Question bank request failed (${response.status}).`);
  const questions = await response.json();
  if (!Array.isArray(questions)) {
    throw new Error("Question bank must be an array.");
  }

  const articleKeys = new Set(questions.map((question) => `${question.law}:${question.article}`));
  configureTestQuestionCounts(articleKeys.size);
  bank = questions;
  updateCounts();
  elements.loading.hidden = true;
  filterQuestions();
}

async function checkGeneratorAvailability() {
  if (!["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return;

  const response = await fetch("/api/generate", { cache: "no-store" });
  if (response.status === 404) return;
  if (!response.ok) {
    throw new Error(`Generator availability request failed (${response.status}).`);
  }

  const capabilities = await response.json();
  if (capabilities.canGenerateBank === true) {
    elements.generateBank.hidden = false;
    elements.generateStatus.hidden = false;
  }
}

async function start() {
  progress = readProgress();
  try {
    await loadBank();
  } catch (error) {
    console.error(error);
    elements.loading.hidden = true;
    elements.error.hidden = false;
  }
}

checkGeneratorAvailability().catch((error) => {
  console.error(error);
});
start();
