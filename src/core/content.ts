export interface Lesson {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
  suggestedSources: string[];
  region: string;
  version: number;
  reviewedOn?: string;
  reviewer?: string;
  keywords: string[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'cycle-hormones',
    title: 'The menstrual cycle and hormones',
    summary: 'What happens across a cycle and which hormones are involved.',
    keywords: ['cycle', 'hormone', 'fsh', 'lh', 'estrogen', 'progesterone', 'period', 'menstruation'],
    region: 'global',
    version: 1,
    paragraphs: [
      'A menstrual cycle is counted from the first day of one period to the day before the next. Many adults have cycles somewhere between about 21 and 35 days, and it is common for the length to vary from month to month.',
      'FSH (follicle-stimulating hormone) encourages follicles in the ovary to grow. As they grow they make more estrogen, which helps rebuild the lining of the uterus.',
      'A surge of LH (luteinising hormone) triggers ovulation, the release of an egg. After ovulation the empty follicle makes progesterone, which prepares and maintains the lining.',
      "If pregnancy does not occur, progesterone and estrogen fall, the lining is shed, and that is the period. Everybody's pattern is different, and this is a simplified description.",
    ],
    suggestedSources: ['World Health Organization', 'National health service of your country', 'ACOG / RCOG patient information'],
  },
  {
    id: 'ovarian-uterine',
    title: 'The ovarian and uterine cycles',
    summary: 'Two linked cycles: what the ovary does and what the uterine lining does.',
    keywords: ['ovary', 'uterus', 'lining', 'follicle', 'endometrium', 'luteal', 'follicular'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Ovary: the follicular phase (follicles develop), ovulation (an egg is released) and the luteal phase (the follicle that released the egg makes progesterone).',
      'Uterus: during the period the lining is shed; afterwards it thickens under the influence of estrogen; after ovulation progesterone makes it ready for a possible pregnancy.',
      'The luteal phase is often more consistent in length than the follicular phase, but it still differs between people and between cycles.',
    ],
    suggestedSources: ['World Health Organization', 'Peer-reviewed physiology textbooks (reviewer to select edition)'],
  },
  {
    id: 'ovulation-fertile',
    title: 'Ovulation and the fertile window',
    summary: 'Why the fertile window is a range, not a single day.',
    keywords: ['ovulation', 'fertile', 'conceive', 'trying', 'window', 'egg'],
    region: 'global',
    version: 1,
    paragraphs: [
      'An egg can be fertilised for roughly a day after it is released, while sperm can survive in the reproductive tract for several days. That is why the fertile window spans several days ending around ovulation.',
      'The timing of ovulation can change from cycle to cycle, even in people with fairly regular periods. Stress, illness, travel and many other factors can shift it.',
      'Calendar-based estimates are only estimates. LH tests, cervical mucus and temperature patterns can add information, but none of them guarantees when ovulation will or did happen.',
    ],
    suggestedSources: ['World Health Organization', 'ACOG / RCOG patient information', 'National health service of your country'],
  },
  {
    id: 'mucus-bbt',
    title: 'Cervical mucus and basal body temperature',
    summary: 'Two body signs some people observe, and their limits.',
    keywords: ['mucus', 'bbt', 'temperature', 'basal', 'discharge'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Cervical mucus tends to become clearer, wetter and more slippery around the fertile window, and drier or stickier at other times. Patterns vary widely between people.',
      'Basal body temperature (BBT) is your temperature at rest, measured at the same time each morning. After ovulation it often rises by a few tenths of a degree Celsius and stays higher until the next period.',
      'BBT can only show that ovulation probably already happened, so it is not useful for predicting the fertile window in the current cycle. Illness, alcohol, poor sleep and measuring at different times can all change readings.',
    ],
    suggestedSources: ['National health service of your country', 'Recognised obstetrics and gynaecology organisations'],
  },
  {
    id: 'puberty-variability',
    title: 'Puberty and cycle variability',
    summary: 'Why cycles can be irregular at the start and change over life.',
    keywords: ['puberty', 'first period', 'menarche', 'irregular', 'teen', 'variab'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Periods most often begin in the early-to-mid teens, though the normal range is wider. In the first few years cycles are often irregular as the hormone system matures.',
      'Across life, cycle length can change with stress, illness, weight change, intense exercise, travel, some medicines and health conditions.',
      'Irregular does not automatically mean unhealthy, but if you are worried, periods stop for several months when they were regular, or bleeding is very heavy or very painful, it is worth talking to a clinician.',
    ],
    suggestedSources: ['World Health Organization', 'Paediatric/adolescent gynaecology organisations'],
  },
  {
    id: 'pms-symptoms',
    title: 'PMS and common cycle symptoms',
    summary: 'Cramps, mood and body changes people commonly notice.',
    keywords: ['pms', 'cramp', 'mood', 'bloating', 'headache', 'symptom', 'pain'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Many people notice cramps, bloating, breast tenderness, headaches, tiredness or mood changes in the days before or during a period.',
      'Tracking symptoms over a few cycles can help you see whether they follow a pattern and can give a clinician useful information.',
      'If symptoms seriously interfere with work, school or relationships, or you have thoughts of harming yourself, please seek care promptly. Effective help exists.',
    ],
    suggestedSources: ['National health service of your country', 'ACOG / RCOG patient information'],
  },
  {
    id: 'conditions',
    title: 'PCOS, endometriosis, fibroids and others',
    summary: 'Conditions that can affect cycles. Education only, not self-diagnosis.',
    keywords: ['pcos', 'endometriosis', 'fibroid', 'condition', 'polycystic'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Polycystic ovary syndrome (PCOS) is a common hormonal condition that can involve irregular or infrequent periods, among other features.',
      'Endometriosis is a condition where tissue similar to the uterine lining grows elsewhere, and can cause pelvic pain and heavy periods. Fibroids are non-cancerous growths in the uterus that can cause heavy bleeding or pressure.',
      'These descriptions are simplified. Symptoms overlap with many other things and only a clinician can diagnose a condition. An app, a symptom list or a pattern in your logs cannot.',
    ],
    suggestedSources: ['National health service of your country', 'ACOG / RCOG patient information', 'ESHRE guidance (reviewer to confirm current edition)'],
  },
  {
    id: 'contraception',
    title: 'Contraception methods and their limits',
    summary: 'Methods differ a lot in effectiveness; tracking apps are not contraception.',
    keywords: ['contracept', 'birth control', 'condom', 'pill', 'iud', 'implant', 'prevent pregnancy', 'emergency'],
    region: 'global',
    version: 1,
    paragraphs: [
      'There are many options, including hormonal methods, intrauterine devices, implants, barrier methods such as condoms, sterilisation and fertility-awareness methods. They differ in how well they work in real-life use, side effects, and whether they protect against infections.',
      'Estimating fertile days from a calendar or an app is less reliable than most other methods. FEMITIENO is not a contraceptive and should not be your only protection if you want to avoid pregnancy.',
      'Condoms are the main method that also reduces the risk of many sexually transmitted infections. Emergency contraception exists; a pharmacist or clinic can explain options and timing in your area.',
    ],
    suggestedSources: ['World Health Organization family planning fact sheets', 'National health service of your country', 'Local family-planning association'],
  },
  {
    id: 'sti',
    title: 'STI prevention and testing',
    summary: 'How infections are prevented, why testing matters, and where to go.',
    keywords: ['sti', 'std', 'infection', 'hiv', 'hpv', 'chlamydia', 'testing', 'condom'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Many sexually transmitted infections cause no symptoms, so testing is the only way to know. Regular testing is sensible if you have new or multiple partners, or if a partner has been tested positive.',
      'Prevention includes condoms, vaccination where available (for example against HPV and hepatitis B), and open conversations with partners. Some infections are curable and others can be managed with treatment.',
      'Being tested or treated is a normal part of health care. A local clinic or sexual-health service can advise confidentially.',
    ],
    suggestedSources: ['World Health Organization', 'National health service of your country', 'CDC / ECDC (reviewer to select region)'],
  },
  {
    id: 'pregnancy-postpartum',
    title: 'Pregnancy, postpartum and miscarriage',
    summary: 'Dating, prenatal care, the postpartum period and pregnancy loss.',
    keywords: ['pregnan', 'due date', 'prenatal', 'antenatal', 'postpartum', 'miscarriage', 'breastfeed', 'birth', 'loss'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Pregnancy is dated from the first day of the last period, which is why a pregnancy is counted as about 40 weeks even though conception happens roughly two weeks later. An early ultrasound can refine the due date.',
      'Regular antenatal care checks the health of both the pregnant person and the baby. Your local guidelines on timing and tests apply.',
      'After birth, ovulation can return before the first period, and breastfeeding does not guarantee protection from pregnancy.',
      'Miscarriage is common and is very rarely caused by anything the person did. It can be a deeply painful loss; support from clinicians, friends and counsellors can help.',
    ],
    suggestedSources: ['World Health Organization', 'National health service of your country', 'RCOG / ACOG patient information'],
  },
  {
    id: 'perimenopause',
    title: 'Perimenopause and menopause',
    summary: 'The transition when periods change and eventually stop.',
    keywords: ['menopause', 'perimenopause', 'hot flush', 'hot flash', 'midlife'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Perimenopause is the transition before menopause, often starting in the 40s. Cycles can become shorter, longer or unpredictable, and some people notice hot flushes, sleep changes or mood changes.',
      'Menopause is confirmed after 12 months without a period. Pregnancy is still possible during perimenopause until menopause is reached.',
      'Bleeding after menopause should always be checked by a clinician.',
    ],
    suggestedSources: ['National health service of your country', 'International Menopause Society', 'NAMS (reviewer to confirm current edition)'],
  },
  {
    id: 'seek-care',
    title: 'When and how to seek professional care',
    summary: 'Signs that deserve prompt or urgent attention.',
    keywords: ['seek care', 'doctor', 'emergency', 'urgent', 'heavy bleeding', 'severe pain', 'fever', 'faint', 'when to'],
    region: 'global',
    version: 1,
    paragraphs: [
      'Seek urgent local medical care for: very heavy bleeding (for example soaking through pads or tampons every hour for several hours) or bleeding with faintness; sudden severe pelvic or abdominal pain; fever with pelvic pain; or severe pain or bleeding during pregnancy.',
      'Book an appointment soon for: periods that stop for several months when they were regular and you are not pregnant; new bleeding between periods or after sex; pain that disrupts daily life; or anything that worries you.',
      'This app cannot assess an emergency. If in doubt, contact your local emergency number or nearest health facility.',
    ],
    suggestedSources: ['National health service of your country', 'WHO', 'Local clinical guidelines'],
  },
];

export interface MythFact {
  myth: string;
  fact: string;
}

export const MYTH_FACTS: MythFact[] = [
  { myth: 'Every cycle is 28 days.', fact: 'Cycle length varies between people and from month to month. FEMITIENO never assumes 28 days.' },
  { myth: 'You can only get pregnant on one day of the cycle.', fact: 'The fertile window spans several days because sperm can survive for days.' },
  { myth: 'You cannot get pregnant during your period.', fact: 'It is less likely but possible, especially with short cycles or long bleeding.' },
  { myth: 'Breastfeeding always prevents pregnancy.', fact: 'It does not guarantee protection, and ovulation can come before the first postpartum period.' },
  { myth: 'A late period means you are pregnant.', fact: 'Many things can delay a period. Only a pregnancy test and a clinician can confirm pregnancy.' },
  { myth: 'Period tracking apps work as contraception.', fact: 'Predictions can be wrong. Apps, including this one, should not be your only method of preventing pregnancy.' },
];

export const GLOSSARY: Record<string, string> = {
  Ovulation: 'The release of an egg from an ovary.',
  Follicle: 'A small fluid-filled sac in the ovary that holds a developing egg.',
  'Luteal phase': 'The time between ovulation and the next period.',
  'Follicular phase': 'The time from the start of a period until ovulation.',
  'Fertile window': 'The days in a cycle when pregnancy is possible, usually several days ending around ovulation.',
  BBT: 'Basal body temperature: your resting temperature, taken at the same time each morning.',
  LH: 'Luteinising hormone. A surge triggers ovulation; urine LH tests look for it.',
  Spotting: 'Light bleeding that does not need a pad or tampon.',
  Amenorrhoea: 'Absence of periods.',
  'Gestational age': 'How far along a pregnancy is, counted from the first day of the last period.',
  Postpartum: 'The period after giving birth.',
  Perimenopause: 'The transition before menopause, when cycles often change.',
};

export type QType = 'choice' | 'trueFalse' | 'scenario' | 'matching';

export interface QuizQuestion {
  lessonId: string;
  type: QType;
  prompt: string;
  options?: string[];
  answer?: number;
  pairs?: Record<string, string>;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    lessonId: 'cycle-hormones',
    type: 'choice',
    prompt: 'Which hormone surge triggers ovulation?',
    options: ['FSH', 'LH', 'Progesterone', 'Estrogen'],
    answer: 1,
    explanation: 'A surge of luteinising hormone (LH) triggers the release of an egg. FSH helps follicles grow; progesterone rises after ovulation.',
  },
  {
    lessonId: 'cycle-hormones',
    type: 'matching',
    prompt: 'Match each hormone to its main role.',
    pairs: {
      FSH: 'Helps follicles grow',
      LH: 'Triggers ovulation',
      Progesterone: 'Maintains the lining after ovulation',
    },
    explanation: 'These are simplified roles; the hormones interact and each does more than one thing.',
  },
  {
    lessonId: 'cycle-hormones',
    type: 'trueFalse',
    prompt: 'A normal cycle is always exactly 28 days.',
    options: ['True', 'False'],
    answer: 1,
    explanation: 'False. Cycle length varies between people and between cycles.',
  },
  {
    lessonId: 'ovulation-fertile',
    type: 'choice',
    prompt: 'Why is the fertile window several days long?',
    options: ['The egg lives for a week', 'Sperm can survive for several days', 'Ovulation lasts a week', 'Hormones stay constant'],
    answer: 1,
    explanation: 'Sperm can survive for several days, so intercourse before ovulation can lead to pregnancy.',
  },
  {
    lessonId: 'ovulation-fertile',
    type: 'scenario',
    prompt: 'Your app estimates ovulation on day 14, but your LH test is still negative on day 14. What is the most reasonable reading?',
    options: [
      'The app is exact, so the test is wrong',
      'The estimate is only an estimate, and ovulation may be later or earlier',
      'You will never ovulate',
      'Nothing can be learned from either',
    ],
    answer: 1,
    explanation: 'Estimates are ranges based on past cycles. Ovulation timing varies, so observations like LH tests can add useful information.',
  },
  {
    lessonId: 'mucus-bbt',
    type: 'choice',
    prompt: 'What can a sustained rise in basal body temperature tell you?',
    options: ['Ovulation will happen tomorrow', 'Ovulation has probably already happened', 'You are pregnant', 'You have a condition'],
    answer: 1,
    explanation: 'A sustained rise usually follows ovulation, so it shows it probably already occurred. It does not confirm pregnancy or any condition.',
  },
  {
    lessonId: 'contraception',
    type: 'trueFalse',
    prompt: 'Tracking your cycle with an app is a reliable way to prevent pregnancy on its own.',
    options: ['True', 'False'],
    answer: 1,
    explanation: 'False. Calendar-based predictions can be wrong. Apps should not be the only method if you want to avoid pregnancy.',
  },
  {
    lessonId: 'contraception',
    type: 'choice',
    prompt: 'Which method also reduces the risk of many sexually transmitted infections?',
    options: ['Calendar tracking', 'Condoms', 'Temperature charting', 'The pill alone'],
    answer: 1,
    explanation: 'Condoms are the main contraceptive method that also lowers the risk of many STIs.',
  },
  {
    lessonId: 'pregnancy-postpartum',
    type: 'scenario',
    prompt: 'A person has just given birth and is breastfeeding, and has not had a period yet. Which statement is accurate?',
    options: [
      'Pregnancy is impossible until the first period',
      'Ovulation can happen before the first period, so pregnancy is still possible',
      'Breastfeeding is a guaranteed contraceptive',
      'They should stop all medical follow-up',
    ],
    answer: 1,
    explanation: 'Ovulation can return before the first postpartum period, and breastfeeding alone does not guarantee protection.',
  },
  {
    lessonId: 'pregnancy-postpartum',
    type: 'choice',
    prompt: 'Pregnancy dating usually counts from:',
    options: ['The day of conception', 'The first day of the last period', 'The day of a positive test', 'The first ultrasound'],
    answer: 1,
    explanation: 'It is counted from the first day of the last menstrual period, unless an ultrasound or clinician revises the date.',
  },
  {
    lessonId: 'seek-care',
    type: 'scenario',
    prompt: 'You are soaking through a pad every hour for several hours and feel faint. What should you do?',
    options: ['Log it and wait a week', 'Seek urgent local medical care', 'Ask the app to diagnose', 'Take extra supplements'],
    answer: 1,
    explanation: 'Very heavy bleeding with faintness needs urgent care. The app cannot assess emergencies.',
  },
  {
    lessonId: 'conditions',
    type: 'trueFalse',
    prompt: 'A pattern in your logs can diagnose PCOS or endometriosis.',
    options: ['True', 'False'],
    answer: 1,
    explanation: 'False. Only a clinician can diagnose these conditions. Logs can help you describe your experience to them.',
  },
  {
    lessonId: 'sti',
    type: 'trueFalse',
    prompt: 'Many STIs can have no symptoms.',
    options: ['True', 'False'],
    answer: 0,
    explanation: 'True. That is why testing matters even when you feel well.',
  },
  {
    lessonId: 'perimenopause',
    type: 'choice',
    prompt: 'Menopause is confirmed after how long without a period?',
    options: ['3 months', '6 months', '12 months', '24 months'],
    answer: 2,
    explanation: 'Menopause is confirmed after 12 consecutive months without a period.',
  },
];
