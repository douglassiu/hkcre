import { readFile, writeFile } from "node:fs/promises";

const facts = JSON.parse(await readFile(new URL("../data/facts.json", import.meta.url), "utf8"));
const lawNames = { basic: "基本法", nsl: "香港國安法" };
const sources = {
  basic: "https://www.basiclaw.hk/",
  nsl: "https://www.basiclaw.hk/nsl",
};

const contrastQuestions = [
  ["bl-02", "香港特別行政區的高度自治權由中央人民政府授權。", false],
  ["bl-05", "香港特別行政區保持原有資本主義制度和生活方式五十年不變。", true],
  ["bl-07", "香港特別行政區境內的土地和自然資源屬於國家所有，收入全歸特區政府支配。", true],
  ["bl-08", "普通法、衡平法、條例、附屬立法和習慣法等原有法律繼續保留，但有條文列明的例外。", true],
  ["bl-09", "中文和英文均可由特區的行政、立法和司法機關使用，英文也是正式語文。", true],
  ["bl-11", "特區立法機關制定的法律可以與《基本法》相抵觸。", false],
  ["bl-12", "香港特別行政區直轄於中央人民政府。", true],
  ["bl-19", "特區法院對國防、外交等國家行為有管轄權。", false],
  ["bl-22", "全國性法律除列於《基本法》附件三者外，不在香港特別行政區實施。", true],
  ["bl-26", "香港特別行政區永久性居民依法享有選舉權和被選舉權。", true],
  ["bl-27", "香港居民沒有組織或參加工會及罷工的權利和自由。", false],
  ["bl-30", "通訊自由和通訊秘密受法律保護，但法律容許因公共安全或追查刑事犯罪而檢查通訊。", true],
  ["bl-31", "香港居民享有在香港境內遷徙、移居其他國家和地區、旅行和出入境的自由。", true],
  ["bl-36", "香港居民享有社會福利的權利不受法律規定所限。", false],
  ["bl-43", "行政長官代表特區，並依照《基本法》對中央人民政府和香港特別行政區負責。", true],
  ["nsl-02", "《基本法》第一條和第十二條不是關於香港特別行政區法律地位的根本性條款。", false],
  ["nsl-05", "維護國家安全須堅持法治原則，並保障無罪推定和辯護權等。", true],
  ["nsl-11", "行政長官只須每年向立法會提交維護國家安全事務報告。", false],
  ["nsl-12", "維護國家安全委員會負責特區維護國家安全事務，並接受中央人民政府監督和問責。", true],
  ["nsl-16", "警務處國安部門負責人由警務處處長任命，無須徵求指定中央機構意見。", false],
];

const contrastByFact = new Map(contrastQuestions.map(([factId, statement, accurate]) => [
  factId,
  { statement, accurate },
]));

const curatedDistractors = new Map([
  ["bl-01", [
    "香港特別行政區是中華人民共和國以外的獨立政治實體。",
    "香港特別行政區可與中華人民共和國分離。",
    "香港特別行政區雖屬中華人民共和國，但不屬於國家不可分離的部分。",
  ]],
  ["bl-03", [
    "特區的行政機關和立法機關由中央人民政府委任組成。",
    "特區的行政機關和立法機關由非香港永久性居民組成。",
    "特區的行政機關和立法機關不受《基本法》有關規定約束。",
  ]],
  ["bl-04", [
    "特區只保障香港居民，不保障在香港的其他人。",
    "特區保障香港居民的權利，但不保障其自由。",
    "特區毋須依法保障香港居民和其他人的權利和自由。",
  ]],
  ["bl-06", [
    "特區依法保護公有財產權。",
    "特區不依法保護私有財產權。",
    "私有財產權不受特區法律保護。",
  ]],
  ["bl-18", [
    "全國性法律除列於《基本法》附件三者外，均在香港特別行政區實施。",
    "列於《基本法》附件三的全國性法律也不得在香港特別行政區實施。",
    "所有全國性法律毋須列入《基本法》附件三，即可在香港特別行政區實施。",
  ]],
  ["bl-27", [
    "香港居民沒有言論、新聞、出版、結社、集會、遊行或示威自由。",
    "香港居民可結社和集會，但不可組織或參加工會及罷工。",
    "組織、參加工會和罷工的權利只屬非香港居民。",
  ]],
  ["bl-30", [
    "香港居民的通訊自由和通訊秘密不受法律保護，通訊可被任意檢查。",
    "公共安全或追查刑事犯罪均不構成依法檢查通訊的例外。",
    "即使依法因公共安全或追查刑事犯罪，亦不得檢查通訊。",
  ]],
  ["bl-37", [
    "香港居民的婚姻自由不受法律保護。",
    "香港居民只享有非自願生育的權利。",
    "婚姻自由及自願生育權利只屬永久性居民，其他香港居民不享有。",
  ]],
  ["bl-41", [
    "在香港的其他人不享有《基本法》第三章所列的香港居民權利和自由。",
    "只有香港永久性居民可享有《基本法》第三章所列的權利和自由。",
    "在香港的其他人須為中國公民，才可享有《基本法》第三章所列的權利和自由。",
  ]],
  ["bl-42", [
    "只有香港居民有遵守特區法律的義務，在香港的其他人不受此限。",
    "遵守特區法律的義務只適用於香港永久性居民。",
    "在香港的其他人無須遵守特區法律。",
  ]],
  ["bl-122", [
    "符合歷史和繼承條件的舊批約及丁屋地租金須隨差餉租值調整。",
    "條文所列鄉村土地的原定租金只適用於新批土地。",
    "不論是否符合歷史和繼承條件，所有土地契約均維持原定租金。",
  ]],
  ["bl-127", [
    "特區的私營航運、相關企業及私營集裝箱碼頭不得繼續經營。",
    "只有公營航運企業和公營集裝箱碼頭可在特區經營。",
    "私營集裝箱碼頭須經中央人民政府逐一批准才可經營。",
  ]],
  ["bl-68", [
    "立法會由行政長官委任產生，並無選舉產生的安排。",
    "《基本法》規定立法會所有議員現時均由普選產生。",
    "《基本法》沒有提出立法會議員最終由普選產生的目標。",
  ]],
  ["bl-73", [
    "行政長官依法制定、修改和廢除法律，並審核預算及批准稅收和公共開支。",
    "立法會不得質詢政府或辯論公共利益事項。",
    "立法會只負責辯論公共利益事項，無權制定法律或審核預算。",
  ]],
  ["bl-75", [
    "立法會開會的法定人數為全體議員不少於三分之一。",
    "立法會開會的法定人數為全體議員不少於三分之二。",
    "立法會開會的法定人數只按出席議員計算，不按全體議員人數計算。",
  ]],
  ["bl-77", [
    "立法會議員在立法會會議上的發言須受法律追究。",
    "立法會議員在所有公開場合的發言一概不受法律追究。",
    "只有行政會議成員在立法會會議上的發言不受法律追究。",
  ]],
  ["bl-160", [
    "特區成立時，所有原有法律均採用為特區法律，包括被宣布抵觸《基本法》的法律。",
    "特區成立時，香港原有法律一律不採用為特區法律。",
    "只有特區成立後制定的法律才可成為特區法律。",
  ]],
  ["bl-79", [
    "議員出現條文列明的情況時，由行政長官宣告喪失議員資格。",
    "議員出現條文列明的情況時，由終審法院宣告喪失議員資格。",
    "議員出現條文列明的情況時只會暫停職務，不會喪失議員資格。",
  ]],
  ["nsl-24", [
    "為脅迫政府或威嚇公眾以圖實現經濟主張，並造成嚴重社會危害的法定行為，屬恐怖活動罪。",
    "為實現政治主張而造成輕微社會危害的法定行為，屬恐怖活動罪。",
    "符合本條所列行為及目的的行為屬一般刑事罪，而非恐怖活動罪。",
  ]],
  ["bl-80", [
    "特區各級法院是特區行政機關，行使行政管理權。",
    "特區各級法院是特區司法機關，但不行使特區的審判權。",
    "特區各級法院只提供法律諮詢，不審理案件。",
  ]],
  ["bl-83", [
    "特區各級法院的組織和職權由行政長官決定。",
    "特區各級法院的組織和職權由中央人民政府規定。",
    "法院組織和職權由各級法院自行決定，無須法律規定。",
  ]],
  ["nsl-58", [
    "特區管轄案件的犯罪嫌疑人自首次訊問或被採取強制措施起，有權委託律師辯護。",
    "中央管轄案件的犯罪嫌疑人只有在被判刑後才有權委託律師辯護。",
    "中央管轄案件的犯罪嫌疑人自首次訊問或被採取強制措施起，無權委託律師辯護。",
  ]],
  ["bl-86", [
    "原在香港實行的陪審制度原則上予以廢除。",
    "陪審制度是否保留由行政長官逐案決定。",
    "特區成立後只採用新設立的陪審制度，原有制度不予保留。",
  ]],
  ["bl-93", [
    "特區成立前在香港任職的法官及其他司法人員一律不得留任。",
    "原有司法人員的年資和待遇在特區成立後全部取消。",
    "原有司法人員須按全新聘用條件重新任用。",
  ]],
  ["bl-94", [
    "特區政府不得制定外來律師在特區工作及執業的規定。",
    "外來律師一律不得在特區工作或執業。",
    "相關規定只能由中央人民政府制定，特區政府不可參照原有辦法。",
  ]],
  ["bl-98", [
    "區域組織的職權和組成方法由行政長官決定。",
    "區域組織的職權和組成方法由中央人民政府規定。",
    "區域組織的職權和組成方法由組織自行決定，無須法律規定。",
  ]],
  ["bl-101", [
    "特區不得任用外籍人士擔任任何公務人員。",
    "所有主要官員職位均可由具有外國居留權的外籍人士擔任。",
    "主要官員職位不受國籍及永久居民資格限制。",
  ]],
  ["bl-103", [
    "公務人員只按年資任用及提升，毋須考慮資格、經驗和才能。",
    "原有招聘、僱用、考核、紀律、培訓和管理制度須全部廢除。",
    "公務人員制度不保留任何原有管理安排。",
  ]],
  ["bl-105", [
    "特區不保障私人和法人財產的取得、使用、處置和繼承。",
    "財產被依法徵用時，特區無須給予補償。",
    "只有自然人財產受保障，法人財產不包括在內。",
  ]],
  ["bl-108", [
    "香港特別行政區實行與內地統一的稅收制度。",
    "稅種、稅率和稅收寬免由中央人民政府立法規定。",
    "香港特別行政區以高稅政策取代原有低稅政策。",
  ]],
  ["bl-113", [
    "香港特別行政區的外匯基金由中央人民政府管理和支配。",
    "外匯基金主要用於調節人民幣匯價。",
    "外匯基金主要用於支付中央政府開支。",
  ]],
  ["bl-114", [
    "香港特別行政區不保持自由港地位。",
    "香港對所有貨物一律徵收關稅，法律沒有例外。",
    "香港保持自由港地位，因此任何情況下都不得徵收關稅。",
  ]],
  ["bl-115", [
    "特區實行保護主義政策，限制貨物、無形財產和資本自由流動。",
    "特區雖實行自由貿易政策，但資本不得自由流動。",
    "特區只保障貨物流動，不保障無形財產和資本流動。",
  ]],
  ["bl-117", [
    "特區不得為產品簽發產地來源證。",
    "產品產地來源證只能由中央人民政府簽發。",
    "特區簽發產地來源證時不按產地規則辦理。",
  ]],
  ["bl-118", [
    "特區政府採取措施限制投資、技術進步及新興產業發展。",
    "特區政府只鼓勵傳統產業，不鼓勵新興產業。",
    "特區政府只提供經濟環境，不提供法律環境。",
  ]],
  ["bl-119", [
    "特區政府不制定促進各行業發展的政策。",
    "特區政府只協調單一行業，並不注意環境保護。",
    "特區政府促進行業發展時無須考慮環境保護。",
  ]],
  ["bl-121", [
    "相關土地契約一律延至二零五七年六月三十日。",
    "相關土地契約的地租不隨差餉租值調整。",
    "相關土地契約期滿後均自動續期，不受條文條件限制。",
  ]],
  ["bl-135", [
    "特區成立前在香港註冊的航空公司及相關民航行業不得繼續經營。",
    "相關航空公司須把主要營業地遷離香港才可繼續經營。",
    "只有特區成立後新註冊的航空公司才可在香港經營。",
  ]],
  ["bl-139", [
    "特區政府不得自行制定科技政策，科技政策須由中央統一制定。",
    "科研成果、專利和發明創造均不受法律保護。",
    "法律只保護科研成果，不保護專利或發明創造。",
  ]],
  ["bl-140", [
    "特區政府不得自行制定文化政策，文化政策須由中央統一制定。",
    "文學藝術創作成果及作者合法權益不受法律保護。",
    "法律只保護文學藝術作品，不保障作者的合法權益。",
  ]],
  ["bl-141", [
    "特區政府限制居民的宗教信仰自由。",
    "特區政府可以干預宗教組織的內部事務。",
    "即使抵觸本地法律，宗教活動仍一律受保障。",
  ]],
  ["bl-144", [
    "特區政府終止對教育、醫療、文化、體育和社會服務等民間機構的資助。",
    "特區政府只資助教育和醫療機構，不資助文化、體育或社會服務團體。",
    "特區政府須以全新制度取代原有民間機構資助政策。",
  ]],
  ["bl-145", [
    "特區政府不再以原有社會福利制度為基礎制定政策。",
    "特區政府制定社會福利政策時無須考慮經濟條件或社會需要。",
    "特區政府不得改進社會福利政策。",
  ]],
  ["bl-146", [
    "特區社會服務志願團體不得自行決定服務方式。",
    "特區社會服務志願團體的服務方式一律由政府指定。",
    "即使服務方式抵觸法律，志願團體仍可自行決定並照常實行。",
  ]],
  ["bl-147", [
    "特區不自行制定勞工法律和政策，須完全依照中央統一規定。",
    "特區只制定勞工政策，不制定有關勞工的法律。",
    "香港的勞工法律和政策由私人企業自行制定。",
  ]],
  ["bl-149", [
    "特區民間團體及宗教組織不得與世界各地或國際團體發展關係。",
    "特區民間團體及宗教組織只能以中華人民共和國名義參與國際活動。",
    "特區宗教組織不得參與任何國際交流活動。",
  ]],
  ["bl-151", [
    "特區不得在任何指定領域單獨發展對外關係。",
    "特區在指定領域不得以「中國香港」名義簽訂或履行協議。",
    "涉及特區的所有對外關係和協議均只能由中央人民政府處理。",
  ]],
  ["nsl-06", [
    "維護國家主權、統一和領土完整的共同義務不包括香港同胞。",
    "居民參選或就任公職時無須確認擁護《基本法》或效忠特區。",
    "維護國家主權和領土完整只是香港居民的個人選擇，並非共同義務。",
  ]],
  ["nsl-02", [
    "《基本法》第一條和第十二條不是關於香港特別行政區法律地位的根本性條款。",
    "行使權利和自由可以違背《基本法》第一條和第十二條的規定。",
    "只有《基本法》第一條是根本性條款，第十二條不包括在內。",
  ]],
  ["nsl-14", [
    "委員會無須分析國家安全形勢或制定相關政策。",
    "委員會的決定可以接受司法覆核。",
    "委員會只協調日常行政工作，不協調重點工作或重大行動。",
  ]],
  ["nsl-21", [
    "煽動、協助、教唆或資助他人實施第二十二條罪行才屬本條所指犯罪。",
    "只有直接實施第二十條罪行的人才可能犯罪，協助或資助他人不包括在內。",
    "以金錢等財物資助他人實施第二十條罪行不屬犯罪。",
  ]],
  ["nsl-23", [
    "煽動、協助、教唆或資助他人實施第二十條罪行才屬本條所指犯罪。",
    "本條不包括煽動、協助或教唆他人實施第二十二條罪行。",
    "以金錢等財物資助他人實施第二十二條罪行不屬犯罪。",
  ]],
  ["nsl-25", [
    "組織或領導恐怖活動組織不屬犯罪。",
    "只有組織或領導者負刑事責任，參加者一概不負責任。",
    "條文不區分積極參加者和其他參加者的責任。",
  ]],
  ["nsl-26", [
    "只有直接參與恐怖活動的人才犯罪，提供支援或便利不包括在內。",
    "向恐怖活動組織提供培訓、運輸或技術支援不屬犯罪。",
    "只有提供資金才屬支援恐怖活動，其他物資或服務不包括在內。",
  ]],
  ["nsl-27", [
    "宣揚恐怖主義或煽動實施恐怖活動不屬犯罪。",
    "本條只處罰實際實施恐怖活動的人，不包括宣揚或煽動行為。",
    "只有向恐怖活動提供資金才屬犯罪，宣揚恐怖主義不包括在內。",
  ]],
  ["nsl-28", [
    "本節規定排除依特區法律追究其他形式恐怖活動犯罪。",
    "本節規定不准採取凍結財產等措施。",
    "本節規定只適用於追究其他形式恐怖活動犯罪，不涉及凍結財產等措施。",
  ]],
  ["nsl-31", [
    "公司、團體等法人或非法人組織不會因實施國安法犯罪而被判處罰金。",
    "國安法只規定自然人的刑責，不涉及組織責任。",
    "法人或非法人組織只會被警告，不會被判處罰金。",
  ]],
  ["nsl-32", [
    "國安法犯罪所得及相關資金和工具應歸還犯罪人，不予追繳或沒收。",
    "用於或意圖用於犯罪的資金和工具不屬追繳或沒收範圍。",
    "只有犯罪所得須追繳，犯罪工具和相關資金不包括在內。",
  ]],
  ["nsl-35", [
    "經法院判決犯國安罪行者仍保留參選及出任公職的資格。",
    "定罪只影響被告的投票權，不影響其出任公職或擔任選委會委員。",
    "相關現任公職在定罪後一律不受影響。",
  ]],
  ["nsl-36", [
    "只有犯罪行為和犯罪結果均在香港發生，本法才適用。",
    "任何人在香港實施國安法規定的犯罪均不適用本法。",
    "本法只適用於香港永久性居民在香港實施的犯罪。",
  ]],
  ["nsl-39", [
    "香港國安法適用於本法施行以前的行為。",
    "香港國安法只適用於本法施行以前已開始的行為。",
    "本法施行前的行為一律按本法追溯處理。",
  ]],
  ["nsl-45", [
    "除國安法另有規定外，法院依照香港國安法而非特區其他法律處理國安犯罪案件的刑事檢控程序。",
    "除國安法另有規定外，國安犯罪案件的刑事檢控程序由行政長官處理，而非由法院依照特區法律處理。",
    "除特區其他法律另有規定外，法院依照國安法處理國安犯罪案件的刑事檢控程序。",
  ]],
  ["nsl-49", [
    "駐港國安公署只協助香港法院審理案件，不分析形勢或提出建議。",
    "駐港國安公署不得監督指導特區履行維護國家安全的職責。",
    "特區政府負責監督指導駐港國安公署履行本條所列職責。",
  ]],
  ["nsl-61", [
    "特區政府有關部門須阻止駐港國安公署依法履職。",
    "特區政府部門可自行選擇是否為國安公署提供必要便利和配合。",
    "本條要求駐港國安公署配合特區政府部門，而非特區部門配合公署。",
  ]],
  ["nsl-62", [
    "特區本地法律與香港國安法不一致時，適用特區本地法律。",
    "香港國安法與本地法律衝突時，法院可任意選擇適用其中一項。",
    "香港國安法只有在不抵觸本地法律時才適用。",
  ]],
  ["nsl-64", [
    "香港適用國安法時，若干刑罰及法律用語按本條規定對應為內地法律用語。",
    "本條規定香港適用國安法時，所有刑罰和法律用語均須改用香港法律用語，不設例外。",
    "本條沒有規定香港適用國安法時刑罰或法律用語的對應方式。",
  ]],
  ["nsl-66", [
    "香港國安法自二〇二〇年六月二十九日起施行。",
    "香港國安法自二〇二〇年七月一日起施行。",
    "香港國安法自二〇二〇年六月三十日起停止施行。",
  ]],
]);

const curatedEligibleFactIds = facts
  .filter((fact) => curatedDistractors.has(fact.id))
  .map((fact) => fact.id);
const curatedQuestionCount = Math.min(
  Math.round(facts.length * 0.30),
  curatedEligibleFactIds.length,
);
const curatedQuestionIds = new Set(curatedEligibleFactIds.slice(0, curatedQuestionCount));

const guessSwaps = {
  scopeAndAuthority: [
    ["全國人民代表大會常務委員會", "中央人民政府"],
    ["全國人民代表大會", "中央人民政府"],
    ["中央人民政府", "香港特別行政區政府"],
    ["香港特別行政區政府", "中央人民政府"],
    ["香港特別行政區維護國家安全委員會", "駐港國安公署"],
    ["駐港國安公署", "香港特別行政區政府"],
    ["警務處", "律政司"],
    ["律政司", "警務處"],
    ["行政長官", "立法會主席"],
    ["立法會主席", "行政長官"],
    ["立法會", "行政長官"],
    ["終審法院", "高等法院"],
    ["法院", "行政長官"],
    ["香港永久性居民", "非香港永久性居民"],
    ["香港居民", "非香港居民"],
    ["香港居民中的中國公民", "香港居民中的外國公民"],
    ["香港特別行政區", "中華人民共和國"],
    ["中央", "特區"],
    ["國家所有", "特區政府所有"],
    ["私有財產權", "公有財產權"],
    ["高度自治", "完全獨立"],
    ["不可分離", "可以分離"],
    ["普通法", "大陸法"],
    ["自由港", "關稅區"],
    ["自由貿易", "保護主義"],
    ["國家安全", "公共安全"],
    ["行政機關", "立法機關"],
    ["立法機關", "司法機關"],
    ["司法機關", "行政機關"],
    ["法律面前", "行政長官面前"],
    ["選擇職業", "選擇居所"],
    ["學術研究", "行政管理"],
    ["文學藝術創作", "行政管理"],
    ["文化活動", "政治活動"],
    ["合法傳統權益", "一般政治權利"],
    ["遵守特區法律", "不受特區法律約束"],
    ["行政長官決策", "立法會主席決策"],
    ["行政機關", "司法機關"],
    ["政府架構", "法院架構"],
    ["政府職權", "法院職權"],
    ["國家事務管理", "特區行政管理"],
    ["職權和組成方法", "收入和財政來源"],
    ["特區行政機關", "特區司法機關"],
    ["立法會", "行政長官"],
    ["行政長官", "全國人民代表大會常務委員會"],
    ["土地契約", "航空公司"],
    ["民用航空", "航運"],
    ["教育發展", "司法發展"],
    ["各行業發展", "刑事檢控"],
    ["社會福利", "刑事責任"],
    ["國際組織", "本地政府部門"],
    ["國際會議", "立法會會議"],
    ["基本法的修改權", "基本法的解釋權"],
    ["修改權", "解釋權"],
    ["管轄", "監督"],
    ["協商", "單方面決定"],
    ["互相提供協助", "互相追究責任"],
    ["協調和支持", "取代和指揮"],
    ["收集分析國安情報", "公開國安情報"],
    ["執法、司法機關", "行政、立法機關"],
    ["國家秘密", "公開資料"],
    ["區旗", "國旗"],
    ["紫荊花", "梅花"],
    ["顛覆國家政權", "維護國家政權"],
    ["分裂國家", "維護國家統一"],
    ["恐怖活動", "一般刑事活動"],
    ["刑事訴訟法", "民事訴訟法"],
    ["社會主義", "資本主義"],
    ["資本主義", "社會主義"],
    ["行政管理權", "外交權"],
    ["立法權", "司法權"],
    ["司法權", "行政管理權"],
    ["終審權", "上訴權"],
    ["法律面前", "行政長官面前"],
    ["法定行為", "非刑事行為"],
    ["中央人民政府", "全國人民代表大會"],
    ["特區政府", "中央人民政府"],
    ["國安法", "《基本法》"],
    ["根本性條款", "一般條款"],
    ["香港法律用語", "內地法律用語"],
    ["中國香港", "中國內地"],
    ["指定領域", "所有領域"],
    ["共同義務", "個人權利"],
    ["原有法律", "新制定法律"],
    ["日常業務和技術管理", "國際航線談判"],
  ],
  legalEffect: [
    ["不受法律追究", "受法律追究"],
    ["不受逮捕", "可被逮捕"],
    ["不可分離", "可以分離"],
    ["不實行", "實行"],
    ["不相抵觸", "相抵觸"],
    ["不得", "可以"],
    ["不受", "受"],
    ["不在", "在"],
    ["不適用", "適用"],
    ["不享有", "享有"],
    ["不屬於", "屬於"],
    ["沒有", "有"],
    ["無權", "有權"],
    ["必須", "無須"],
    ["不得", "可以"],
    ["可以", "不可以"],
    ["須", "毋須"],
    ["應", "不應"],
    ["可", "不可"],
    ["享有", "不享有"],
    ["受法律保護", "不受法律保護"],
    ["依法保護", "依法不保護"],
    ["受香港特別行政區保護", "不受香港特別行政區保護"],
    ["保障", "不保障"],
    ["保持", "不保持"],
    ["繼續", "不再繼續"],
    ["保留", "廢除"],
    ["屬於", "不屬於"],
    ["授權", "未授權"],
    ["負責", "不負責"],
    ["適用", "不適用"],
    ["設立", "不設立"],
    ["包括", "不包括"],
    ["選擇職業的自由", "選擇職業受限制"],
    ["獨立", "非獨立"],
    ["提供", "不提供"],
    ["採取", "不採取"],
    ["完成", "毋須完成"],
    ["以法律規定", "由行政長官自行決定"],
    ["由法律規定", "由行政長官自行決定"],
    ["可使用", "不可使用"],
    ["可與", "不可與"],
    ["可按", "不可按"],
    ["可依法", "不可依法"],
    ["可任用", "不可任用"],
    ["可連任", "不可連任"],
    ["可繼續", "不可繼續"],
    ["被採取", "未被採取"],
    ["繼續有效", "不再有效"],
    ["須遵守", "毋須遵守"],
    ["須量入為出", "毋須量入為出"],
    ["應儘早", "毋須儘早"],
    ["應提交", "毋須提交"],
    ["一律平等", "按身分區別"],
    ["由香港永久性居民", "由非永久性居民"],
    ["由議員互選", "由行政長官委任"],
    ["原則予以保留", "原則予以廢除"],
    ["原有", "新訂"],
    ["制定和執行政策", "審核司法判決"],
    ["管理行政事務", "審理刑事案件"],
    ["提出法案", "否決法案"],
    ["協助行政長官", "取代行政長官"],
    ["收支平衡", "財政赤字"],
    ["量入為出", "量出為入"],
    ["避免赤字", "容許赤字"],
    ["不低於", "低於"],
    ["五年", "六年"],
    ["一次", "兩次"],
    ["兩年", "三年"],
    ["四年", "五年"],
    ["實施以後", "實施以前"],
    ["施行以後", "施行以前"],
    ["自動放棄", "繼續實施"],
    ["有效防止", "促成"],
    ["互不干涉", "相互干涉"],
    ["互不隸屬", "上下級隸屬"],
    ["為產品簽發產地來源證", "為產品簽發香港居民身分證"],
    ["由中央人民政府批准", "由立法會批准"],
    ["主要用於調節港元匯價", "主要用於支付中央政府開支"],
    ["依法提供", "無須依法提供"],
  ],
  details: [
    ["五十年", "三十年"],
    ["十五年", "十年"],
    ["六個月", "三個月"],
    ["三個月", "六個月"],
    ["二分之一", "三分之一"],
    ["一九九七年", "一九九八年"],
    ["二零四七年", "二零五七年"],
    ["所有", "部分"],
    ["任何", "部分"],
    ["永久性居民", "非永久性居民"],
    ["境外", "境內"],
    ["境內", "境外"],
    ["以外", "以內"],
    ["任何", "無人"],
    ["所有", "沒有任何"],
    ["自行", "由中央"],
    ["互不隸屬", "上下級隸屬"],
    ["互不干涉", "相互干涉"],
    ["互相尊重", "單方面服從"],
    ["國家所有", "特區所有"],
    ["國際", "本地"],
    ["中央", "地方"],
    ["嚴重", "輕微"],
    ["武力", "和平方式"],
    ["無罪推定", "有罪推定"],
    ["從輕", "從重"],
    ["減輕", "加重"],
    ["免除", "加處"],
    ["解凍", "凍結"],
  ],
};

const keywordPools = {
  authority: [
    "中央人民政府", "全國人民代表大會", "全國人民代表大會常務委員會",
    "香港特別行政區政府", "行政長官", "立法會", "立法會主席", "行政會議",
    "終審法院", "高等法院", "警務處", "律政司", "律政司司長", "駐港國安公署",
  ],
  resident: [
    "香港居民", "香港永久性居民", "非香港居民", "非香港永久性居民",
    "在香港的其他人", "香港居民中的中國公民",
  ],
  jurisdiction: [
    "香港特別行政區", "中華人民共和國", "中央", "特區", "內地", "外國", "境內", "境外",
  ],
  law: [
    "普通法", "大陸法", "衡平法", "習慣法", "附屬立法", "條例",
    "刑事訴訟法", "民事訴訟法",
  ],
  power: [
    "行政管理權", "立法權", "司法權", "獨立司法權", "終審權", "解釋權",
    "修改權", "外交權", "選舉權", "被選舉權", "私有財產權", "言論自由", "宗教自由",
  ],
  concept: [
    "高度自治", "完全獨立", "不可分離", "可以分離", "自由港", "關稅區",
    "自由貿易", "保護主義", "國家安全", "公共安全", "互不干涉", "相互干涉",
  ],
  effect: [
    "繼續", "停止", "暫停", "廢除", "保留", "撤銷", "適用", "不適用",
    "有效", "失效", "保障", "不保障",
  ],
  profession: ["律師", "法官", "檢控官", "公務人員", "醫生", "教師", "專業團體"],
  legalTerm: ["香港法律用語", "內地法律用語", "國際法用語", "普通法用語"],
  duration: [
    "五十年", "三十年", "十五年", "十年", "五年", "六年",
    "六個月", "三個月", "一個月", "十二個月",
    "一次", "兩次", "三次", "四次", "二分之一", "三分之一", "四分之一", "三分之二",
  ],
  calendarYear: ["一九九七年", "一九九八年", "二零四七年", "二零五七年"],
  action: ["煽動", "協助", "教唆", "資助", "組織", "領導", "參與", "策劃", "隱瞞", "威脅"],
};

const targetedKeywordPools = {
  "五年": ["四年", "六年", "七年"],
  "十五年": ["十年", "二十年", "三十年"],
  "五十年": ["三十年", "四十年", "六十年"],
  "四年": ["三年", "五年", "六年"],
  "六年": ["五年", "七年", "八年"],
  "一九九七年": ["一九九八年", "二零四七年", "二零五七年"],
  "一九九八年": ["一九九七年", "二零四七年", "二零五七年"],
  "二零四七年": ["二零五七年", "二零四八年", "二零五八年"],
  "二零五七年": ["二零四七年", "二零五八年", "二零四六年"],
  "不可分離": ["可以分離", "完全獨立", "獨立政治實體"],
  "國家安全": ["公共安全", "國防安全", "社會秩序"],
  "根本性條款": ["一般性條款", "附屬條款", "補充條款"],
  "分裂國家": ["顛覆國家政權", "恐怖活動", "維護國家統一"],
  "恐怖活動罪": ["分裂國家罪", "顛覆國家政權罪", "煽動罪"],
  "恐怖活動組織": ["分裂國家組織", "顛覆國家政權組織", "非法社會組織"],
  "恐怖活動": ["一般刑事活動", "分裂國家行為", "顛覆國家政權行為"],
  "宣揚恐怖主義": ["宣揚分裂主義", "煽動顛覆政權", "支持一般刑事活動"],
  "中央管轄案件": ["特區管轄案件", "香港本地案件", "普通刑事案件"],
  "中央管轄": ["特區管轄", "司法管轄", "地方管轄"],
  "從輕": ["從重", "加重", "不予減免"],
  "減輕": ["加重", "從重", "不予減免"],
  "免除": ["加處", "加重", "不予減免"],
  "共同義務": ["共同權利", "個人義務", "政府責任"],
  "煽動": ["組織", "領導", "策劃", "隱瞞", "威脅"],
  "繼續有效": ["停止生效", "暫停生效", "失去效力"],
  "繼續": ["停止", "暫停", "中止"],
  "保留": ["廢除", "取代", "中止"],
  "享有": ["不享有", "不得享有", "部分享有"],
  "保障": ["不保障", "限制", "取消"],
  "保持": ["不保持", "改變", "放棄"],
  "適用": ["不適用", "暫停適用", "追溯適用"],
  "負責": ["不負責", "由中央負責", "由其他機構負責"],
  "獨立": ["受干預", "受隸屬", "由他方管轄"],
  "自由港": ["單獨關稅區", "自由貿易區", "保護主義港口"],
  "區域組織": ["政府部門", "法院", "政權性機關"],
  "土地契約": ["土地契約租金", "土地批約", "土地使用權"],
  "船舶": ["航空公司", "民用航空器", "飛機"],
  "民用航空": ["航運", "民用航空公司", "航空運輸協定"],
  "志願團體": ["政黨", "商會", "政府部門"],
  "中國香港": ["中國內地", "中國特區", "香港中國"],
  "指定領域": ["所有領域", "指定國家", "本地事務"],
  "互不隸屬": ["上下級隸屬", "相互隸屬", "單方面隸屬"],
  "原有法律": ["新制定法律", "全國性法律", "附件三法律"],
  "日常業務和技術管理": ["國際航線談判", "飛機登記冊管理", "航運業務管理"],
  "國際組織": ["本地政府部門", "國際會議", "香港法例"],
  "產地來源證": ["香港居民身分證", "船舶證件", "旅行證件"],
  "鄉村": ["市區", "郊野", "海外"],
  "國安法": ["《基本法》", "《刑事訴訟法》", "《民事訴訟法》"],
  "香港法律用語": ["內地法律用語", "國際法用語", "普通法用語"],
};

const keywordAliases = [
  ["香港特別行政區", "特區"],
  ["香港特別行政區政府", "特區政府"],
  ["全國人民代表大會", "全國人大"],
  ["全國人民代表大會常務委員會", "全國人大常委會"],
  ["香港永久性居民", "永久性居民"],
  ["律政司司長", "律政司長"],
];

function isNumberKeyword(text) {
  return /^(?:[零〇一二三四五六七八九十百千0-9]+)(?:年(?:[零〇一二三四五六七八九十百千0-9]+月(?:[零〇一二三四五六七八九十百千0-9]+日)?)?|個月|月|日|次|人|名|分之[一二三四])$/.test(text);
}

function isWholeNumberKeyword(answer, keyword) {
  const index = answer.indexOf(keyword);
  if (index < 0 || !isNumberKeyword(keyword)) return true;
  const numeral = /[零〇一二三四五六七八九十百千0-9]/;
  return !numeral.test(answer[index - 1] || "");
}

function numberUnit(text) {
  if (/^(?:一九九|二零|二〇)/.test(text)) return "calendarYear";
  if (/(?:年[零〇一二三四五六七八九十百千0-9]+月|月[零〇一二三四五六七八九十百千0-9]+日)$/.test(text)) return "calendar";
  if (/年$/.test(text)) return "year";
  if (/個月$/.test(text)) return "month";
  if (/分之[一二三四]$/.test(text)) return "fraction";
  if (/次$/.test(text)) return "times";
  if (/(?:人|名)$/.test(text)) return "people";
  return "date";
}

function keywordKind(text) {
  if (isNumberKeyword(text)) return "duration";
  if (/(?:居民|公民|其他人|人士)$/.test(text)) return "resident";
  if (/(?:政府|人民代表大會|常委會|行政長官|立法會|法院|警務處|律政司|公署|機關|部隊|司法人員)$/.test(text)) {
    return "authority";
  }
  if (["香港特別行政區", "中華人民共和國", "中央", "特區", "內地", "外國", "境內", "境外"].includes(text)) {
    return "jurisdiction";
  }
  if (["中國香港", "中國內地"].includes(text)) return "jurisdiction";
  if (/(?:權|自由)$/.test(text)) return "power";
  if (/(?:繼續|停止|暫停|廢除|保留|撤銷|適用|有效|失效|保障|負責|享有|從輕|減輕|免除)$/.test(text)) return "effect";
  if (["煽動", "協助", "教唆", "資助", "組織", "領導", "參與", "策劃", "隱瞞", "威脅"].includes(text)) return "action";
  if (/(?:律師|法官|檢控官|公務人員|醫生|教師|專業團體)/.test(text)) return "profession";
  if (/法律用語$/.test(text)) return "legalTerm";
  if (/法$/.test(text)) return "law";
  return "concept";
}

function isKeywordFocus(candidate, answer) {
  const { from, method } = candidate;
  if (from.length > 18 || /[，；。！？]/.test(from) || /^(?:不得|不受|可以|不可|須|應|所有|任何|中央|特區)$/.test(from)) {
    return false;
  }
  if (isNumberKeyword(from)) return isWholeNumberKeyword(answer, from);
  if (keywordKind(from) !== "concept") return true;
  return ((method === "scopeAndAuthority" || method === "details")
    && /(?:制度|地位|原則|法律|法|權|自由|安全|財產權|自治|分離|貿易|港|條款|用語|義務|契約|船舶|航空|領域|隸屬|團體|管理)$/.test(from))
    || (method === "legalEffect"
      && /^(?:繼續|繼續有效|保留|適用|有效|保障|獨立|保持|享有|負責)$/.test(from));
}

function focusScore(candidate, answer) {
  if (isNumberKeyword(candidate.from)) return 120;
  const index = answer.indexOf(candidate.from);
  const before = answer.slice(Math.max(0, index - 3), index);
  const after = answer.slice(index + candidate.from.length, index + candidate.from.length + 8);
  if (candidate.from === "繼續有效") return 125;
  if (candidate.from === "日常業務和技術管理") return 125;
  if (before.endsWith("由") || before.endsWith("屬於") || /^(?:授權|委任|管理|支配|負責|批准|簽發|制定|任命)/.test(after)) {
    return 110;
  }
  const kind = keywordKind(candidate.from);
  if (kind === "legalTerm") return 105;
  if (kind === "jurisdiction") return 45;
  if (kind !== "concept") return 90;
  return 60;
}

function findTopicKeyword(topic, answer) {
  const segments = topic.split(/[和及與、]/).filter(Boolean);
  for (const segment of segments) {
    if (segment.length >= 2 && answer.includes(segment)) return segment;
    for (let length = Math.min(segment.length, 6); length >= 2; length -= 1) {
      for (let start = 0; start + length <= segment.length; start += 1) {
        const keyword = segment.slice(start, start + length);
        if (answer.includes(keyword)) return keyword;
      }
    }
  }
  return "";
}

function makeCuratedChoiceQuestion(fact, answer) {
  const distractors = curatedDistractors.get(fact.id);
  if (!distractors || distractors.length !== 3
    || new Set(distractors).size !== 3 || distractors.includes(answer)) {
    throw new Error(`Invalid curated distractors for ${fact.id}.`);
  }
  const correctIndex = (fact.article + (fact.law === "nsl" ? 1 : 0)) % 4;
  const options = [...distractors];
  options.splice(correctIndex, 0, answer);
  return {
    options,
    prompt: `根據《${lawNames[fact.law]}》第${fact.article}條，關於「${fact.topic}」，選出正確的陳述：`,
    distractorMethods: distractors.map(() => "curated-misguess"),
  };
}

function keywordClozeNeedsFullAnswer(answer, keyword) {
  const parts = answer.split(/([，；。])/).filter(Boolean);
  let clauseStart = 0;
  for (let index = 0; index < parts.length; index += 2) {
    if (!parts[index].includes(keyword)) continue;
    clauseStart = index;
    break;
  }

  const context = parts[clauseStart] || answer;
  const previousClause = clauseStart > 0 ? parts[clauseStart - 2]?.trim() || "" : "";
  const isContinuation = /^(?:並|亦|而|在|對|每任|每屆|出缺|年資|須經|經)/.test(context.trimStart());
  const followsCondition = /時$/.test(previousClause);
  const endsBeforePredicate = /(?:和需要|及其家屬|基礎上)$/.test(context.trimEnd());
  return isContinuation || followsCondition || endsBeforePredicate;
}

function makeKeywordCloze(answer, keyword) {
  const parts = answer.split(/([，；。])/).filter(Boolean);
  let context = answer;
  if (!keywordClozeNeedsFullAnswer(answer, keyword)) {
    let clauseStart = 0;
    for (let index = 0; index < parts.length; index += 2) {
      if (!parts[index].includes(keyword)) continue;
      clauseStart = index;
      context = parts[index];
      break;
    }
    if (/^(?:由|直轄於|適用於)/.test(context.trimStart()) && clauseStart > 0) {
      const previous = parts[clauseStart - 2]?.trim() || "";
      const subjectMarker = ["屬於", "是", "享有", "負責", "由", "可", "應", "須"]
        .map((marker) => ({ marker, index: previous.indexOf(marker) }))
        .filter(({ index }) => index >= 0)
        .sort((left, right) => left.index - right.index)[0];
      const subject = subjectMarker
        ? previous.slice(0, subjectMarker.index).trim()
        : previous;
      if (subject) context = `${subject}${context.trim()}`;
    }
  }
  return context.replace(keyword, "＿＿");
}

function makeKeywordQuestion(fact, answer) {
  const candidates = Object.entries(guessSwaps).flatMap(([method, swaps]) =>
    makeMutations(answer, swaps, method))
    .filter((candidate) => isKeywordFocus(candidate, answer));
  candidates.sort((left, right) => focusScore(right, answer) - focusScore(left, answer));
  const focus = candidates[0] || {
    from: findTopicKeyword(fact.topic, answer),
    method: "topic",
  };
  if (!focus) throw new Error(`Could not find a concise keyword focus for ${fact.id}.`);

  const kind = keywordKind(focus.from);
  const categoryPool = keywordPools[kind];
  const compatible = (option) => kind !== "duration" || numberUnit(option) === numberUnit(focus.from);
  const mappedAlternatives = Object.values(guessSwaps)
    .flatMap((swaps) => swaps.filter(([from]) => from === focus.from).map(([, to]) => to));
  const relatedAlternatives = candidates
    .filter((candidate) => keywordKind(candidate.to) === kind && compatible(candidate.to))
    .map((candidate) => candidate.to);
  const options = [];
  const targetedPool = targetedKeywordPools[focus.from] || [];
  const fallbackPool = kind === "duration"
    ? [...categoryPool, ...(keywordPools[numberUnit(focus.from)] || [])].filter(compatible)
    : categoryPool;
  for (const option of [...targetedPool, ...mappedAlternatives, ...relatedAlternatives, ...fallbackPool]) {
    const equivalent = keywordAliases.some((aliases) =>
      aliases.includes(focus.from) && aliases.includes(option));
    if (option === focus.from || equivalent || answer.includes(option) || options.includes(option)
      || option.length > 18 || /[，；。！？]/.test(option) || /(?:予以|條文所列|有關規定)/.test(option)
      || !compatible(option)) continue;
    options.push(option);
    if (options.length === 3) break;
  }
  if (options.length !== 3) {
    throw new Error(`Could not create three concise ${kind} guesses for ${fact.id}.`);
  }
  const correctIndex = (fact.article + (fact.law === "nsl" ? 1 : 0)) % 4;
  const choices = [...options];
  choices.splice(correctIndex, 0, focus.from);
  const cloze = makeKeywordCloze(answer, focus.from);

  return {
    answerKeyword: focus.from,
    options: choices,
    prompt: `根據《${lawNames[fact.law]}》第${fact.article}條，關於「${fact.topic}」，完成以下陳述：\n${cloze}`,
    distractorMethods: options.map((option) => `keyword-${kind}:${focus.from}→${option}`),
  };
}

function makeMutations(answer, swaps, group) {
  const mutations = [];
  for (const [from, to] of swaps) {
    const index = answer.indexOf(from);
    if (index < 0 || from === to) continue;
    const previous = answer[index - 1];
    if ((previous === "不" && to.startsWith("不"))
      || (from === "應" && ["相", "適"].includes(previous))
      || (from === "須" && previous === "必")
      || (from === "採取" && previous === "被")) continue;
    const text = `${answer.slice(0, index)}${to}${answer.slice(index + from.length)}`;
    if (text !== answer) mutations.push({ text, method: group, changed: `${from}→${to}`, from, to });
  }
  return mutations;
}

function makeDistractors(fact, answer) {
  const curated = curatedDistractors.get(fact.id);
  if (curated) {
    if (curated.length !== 3 || new Set(curated).size !== 3 || curated.includes(answer)) {
      throw new Error(`Invalid curated distractors for ${fact.id}.`);
    }
    return curated.map((text) => ({
      text,
      method: "curated-misguess",
      changed: "manually checked against the article summary",
    }));
  }

  const groups = Object.entries(guessSwaps).map(([group, swaps]) =>
    makeMutations(answer, swaps, group));
  const candidates = [];
  const seen = new Set([answer]);
  const maxLength = Math.max(...groups.map((group) => group.length));

  for (let index = 0; index < maxLength; index += 1) {
    for (const group of groups) {
      const candidate = group[index];
      if (!candidate || seen.has(candidate.text)) continue;
      seen.add(candidate.text);
      candidates.push(candidate);
      if (candidates.length === 3) return candidates;
    }
  }

  throw new Error(`Could not create three distinct wrong guesses for ${fact.id}.`);
}

const bank = [];

for (const fact of facts) {
  const lawName = lawNames[fact.law];
  const answer = fact.summary || fact.answer;
  const shared = {
    law: fact.law,
    article: fact.article,
    topic: fact.topic,
    answer,
    explanation: fact.explanation,
    source: sources[fact.law],
    sourceFactId: fact.id,
  };
  const useCurated = curatedQuestionIds.has(fact.id);
  const articleQuestion = useCurated
    ? makeCuratedChoiceQuestion(fact, answer)
    : makeKeywordQuestion(fact, answer);
  const options = articleQuestion.options;
  const correctIndex = useCurated
    ? options.indexOf(answer)
    : options.indexOf(articleQuestion.answerKeyword);

  bank.push({
    ...shared,
    id: `${fact.id}-mc`,
    type: "choice",
    prompt: articleQuestion.prompt,
    options,
    ...(useCurated ? {} : { answerKeyword: articleQuestion.answerKeyword }),
    answerIndex: correctIndex,
    distractorSourceIds: [fact.id, fact.id, fact.id],
    distractorMethods: articleQuestion.distractorMethods,
  });

  const contrast = contrastByFact.get(fact.id);
  if (!contrast) continue;
  const answerIndex = contrast.accurate ? 0 : 1;
  bank.push({
    ...shared,
    id: `${fact.id}-contrast`,
    type: "choice",
    prompt: `以下陳述是否符合《${lawName}》第${fact.article}條？\n${contrast.statement}`,
    options: ["符合", "不符合"],
    answerIndex,
    propositionAccurate: contrast.accurate,
    distractorSourceIds: [fact.id],
  });
}

const articleKeys = new Set(facts.map((fact) => `${fact.law}:${fact.article}`));
const coveredArticleKeys = new Set(bank.map((question) => `${question.law}:${question.article}`));
const expectedArticleKeys = new Set([
  ...Array.from({ length: 160 }, (_, index) => `basic:${index + 1}`),
  ...Array.from({ length: 66 }, (_, index) => `nsl:${index + 1}`),
]);

if (articleKeys.size !== 226 || expectedArticleKeys.size !== articleKeys.size
  || [...expectedArticleKeys].some((key) => !articleKeys.has(key))) {
  throw new Error(`Expected facts for all 226 law articles; found ${articleKeys.size}.`);
}
if (coveredArticleKeys.size !== 226 || bank.filter((question) => question.id.endsWith("-mc")).length !== 226) {
  throw new Error("Expected one four-option question for each article.");
}

const curatedCount = bank.filter((question) =>
  question.distractorMethods?.every((method) => method === "curated-misguess")).length;
if (curatedCount !== curatedQuestionCount) {
  throw new Error(`Expected ${curatedQuestionCount} curated-distractor questions; found ${curatedCount}.`);
}

const ids = new Set();
const prompts = new Set();
for (const question of bank) {
  if (!question.prompt || !question.answer || !question.explanation || !question.source) {
    throw new Error(`Question ${question.id} is missing required content.`);
  }
  if (ids.has(question.id) || prompts.has(question.prompt)) {
    throw new Error(`Duplicate question ID or prompt: ${question.id}`);
  }
  ids.add(question.id);
  prompts.add(question.prompt);

  const sourceFact = facts.find((fact) => fact.id === question.sourceFactId);
  if (!sourceFact || question.answer !== (sourceFact.summary || sourceFact.answer)) {
    throw new Error(`Question answer is not grounded in its source article: ${question.id}`);
  }
  if (question.id.endsWith("-mc")) {
    const distractors = question.options.filter((option) => option !== question.answerKeyword);
    const isCurated = question.distractorMethods.every((method) => method === "curated-misguess");
    if (question.options.length !== 4 || new Set(question.options).size !== 4
      || question.distractorSourceIds.length !== 3
      || question.distractorSourceIds.some((sourceId) => sourceId !== sourceFact.id)
      || question.distractorMethods.length !== 3) {
      throw new Error(`Invalid options or distractor provenance: ${question.id}`);
    }
    if (isCurated) {
      if (question.options[question.answerIndex] !== question.answer) {
        throw new Error(`Invalid curated answer placement: ${question.id}`);
      }
    } else {
      const hasEquivalentChoices = keywordAliases.some((aliases) =>
        question.options.filter((option) => aliases.includes(option)).length > 1);
      const clozePrompt = question.prompt.split("\n").pop() || "";
      if (distractors.length !== 3
        || clozePrompt.split("＿＿").length !== 2
        || (keywordClozeNeedsFullAnswer(question.answer, question.answerKeyword)
          && clozePrompt !== question.answer.replace(question.answerKeyword, "＿＿"))
        || question.prompt.includes("…")
        || /^(?:由|直轄於)＿＿/.test(clozePrompt)
        || question.options.some((option) => option.length > 18 || /[，；。！？]/.test(option))
        || hasEquivalentChoices
        || question.options[question.answerIndex] !== question.answerKeyword
        || !question.answer.includes(question.answerKeyword)) {
        throw new Error(`Invalid keyword options: ${question.id}`);
      }
    }
  } else if (question.options.length !== 2
    || ![0, 1].includes(question.answerIndex)
    || question.answerIndex !== (question.propositionAccurate ? 0 : 1)) {
    throw new Error(`Invalid same-article contrast question: ${question.id}`);
  }
}

await writeFile(
  new URL("../data/questions.json", import.meta.url),
  `${JSON.stringify(bank, null, 2)}\n`,
  "utf8",
);
console.log(`Generated ${bank.length} questions, including 226 four-option article questions.`);
