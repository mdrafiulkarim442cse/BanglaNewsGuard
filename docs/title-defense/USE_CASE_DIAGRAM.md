# Use Case Diagram

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Diagram (Mermaid)

```mermaid
flowchart TB
    User([Reader / User])
    Dev([Developer])
    System{{BanglaNewsGuard System}}

    User --> UC1[UC1 Submit headline + article\nfor analysis]
    User --> UC2[UC2 View fake/real verdict\n+ consistency verdict]
    User --> UC3[UC3 View word-level\nexplanation]
    User --> UC4[UC4 See uncertainty warning]
    User --> UC5[UC5 View analysis history]
    User --> UC6[UC6 Delete history record /\nclear all history]
    User --> UC7[UC7 View dashboard\nstatistics]
    User --> UC8[UC8 Read methodology\n+ model information]
    User --> UC9[UC9 Try a sample article]

    UC1 -. include .-> UC10[UC10 Validate input\n(422 on empty/invalid)]
    UC1 -. include .-> UC11[UC11 Run Module A\nfake/real model]
    UC1 -. include .-> UC12[UC12 Run Module B\nconsistency model]
    UC2 -. include .-> UC3
    UC2 -. include .-> UC4
    UC5 -. extend .-> UC6

    Dev --> UC13[UC13 Train / retrain models\n(Milestone 2)]
    Dev --> UC14[UC14 View model metrics\nGET /api/model/metrics]
    Dev --> UC15[UC15 Audit dataset]
```

## 2. Plain-text description

There are two actors. The **Reader/User** is the primary actor: any
person who opens the web application. The **Developer** is a secondary
actor who trains models and audits data (not a runtime user role — the
deployed system has no login and no admin panel).

The user can: submit a headline and article for analysis (UC1); view
the two verdicts (UC2); view the word-level explanation (UC3); see an
uncertainty warning when applicable (UC4); browse analysis history
(UC5) and delete records or clear it (UC6); view dashboard statistics
(UC7); read methodology and model information (UC8); and load a sample
article (UC9). Submitting an analysis always includes input validation
(UC10), the fake/real model (UC11) and the consistency model (UC12).
Viewing a verdict always includes the explanation and, when triggered,
the warning. The developer trains/retrains models (UC13), views model
metrics (UC14) and audits the dataset (UC15).

## 3. Use case specifications

### UC1 — Submit headline + article for analysis

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Precondition | Backend is running; model loaded (else the form is disabled with an honest "model not loaded" banner) |
| Main flow | 1. User opens Analyzer. 2. User pastes headline (≤ 500 chars) and content (≤ 20,000 chars). 3. User clicks "Analyze News". 4. System validates, analyses, stores the record, shows the Result page. |
| Alternate flows | A1. Both fields empty → inline error, no request sent. A2. Model not loaded → Analyze disabled; banner explains training is needed. A3. Backend unreachable → connection-error banner. A4. Over-long input → 422 with a clear message. |
| Postcondition | Analysis record stored (unless history disabled); Result page shown. |

### UC2 — View fake/real verdict + consistency verdict

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Precondition | UC1 completed |
| Main flow | Result page shows two separate cards: Fake/Real Assessment (Fake-like / Real-like + model score) and Headline–Content Consistency (Related / Unrelated + model score), each with the disclaimer notice. |
| Alternate flows | A1. Low confidence → uncertainty warning banner appears with the verdicts (UC4). |
| Postcondition | User understands both judgements and their limits. |

### UC3 — View word-level explanation

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Precondition | UC2 |
| Main flow | The Explanation section lists the words that pushed each model toward its verdict, grouped by direction, with the note that influential words are model evidence, not factual proof. |
| Alternate flows | A1. No strongly influential words (very short input) → section states that no clear influential words were found. |

### UC4 — See uncertainty warning

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Trigger | Top-class probability below the documented threshold, or input unlike training data (very short / almost no Bangla characters). |
| Main flow | Amber warning banner on the Result page explains the uncertainty in plain Bangla/English and advises verification from trusted sources. |

### UC5 / UC6 — View and manage history

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Main flow | History page lists past analyses (headline, verdicts, score, date). Opening one reloads its Result page. A delete button removes one record; "Clear all" removes everything after confirmation. |
| Alternate flows | A1. History disabled (`BNG_HISTORY_ENABLED=0`) → page explains history is off. A2. No records → empty state with a link to the Analyzer. |

### UC7 — View dashboard statistics

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Main flow | Dashboard shows total analyses, fake-like count, real-like count, average model score, a prediction-split donut chart and recent analyses — all read live from `GET /api/statistics` and `GET /api/history`. No number is hardcoded. |

### UC8 — Read methodology and model information

| Field | Detail |
|---|---|
| Actor | Reader/User |
| Main flow | About / Methodology pages explain the models, the dataset (with CC BY 4.0 attribution), the evaluation approach and the limitations, including the current model status. |

### UC13 — Train / retrain models (developer)

| Field | Detail |
|---|---|
| Actor | Developer |
| Main flow | Developer places the dataset files in `data/raw/` and runs `python -m ml.train` (Module A) and the relation-training script (Module B). Artifacts and reports are written to `ml/artifacts/` and `ml/reports/`. The existing baseline is not overwritten until the replacement is trained and evaluated successfully. |

---

*All use cases are implemented except where the requirements table
marks them Planned (M2/M3): UC11/UC12 model execution exists as
pipeline + API, and becomes live when Milestone 2 produces trained
artifacts; UC14 (`GET /api/model/metrics`) is added in Milestone 3.*
