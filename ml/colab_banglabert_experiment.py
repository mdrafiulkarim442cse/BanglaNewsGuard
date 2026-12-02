"""Optional GPU / Google Colab Transformer Benchmark (BanglaBERT / XLM-RoBERTa).

Honest Hardware Note:
    This local development host runs Windows 11 with 7.68 GB RAM and an Intel
    Core i5 CPU without GPU acceleration, and `torch` / `transformers` are not
    installed in the local lightweight virtualenv. Rather than forcing brittle
    CPU installs or fabricating transformer numbers, this standalone script
    provides a reproducible experimental protocol for Google Colab (T4 GPU) on
    the unmodified BanglaFakeNews2025 v3 dataset in `data/raw/`.

Important Rules Preserved:
    - Uses ONLY Headline + Content (never Domain, Source, F-Type, Relation, Article ID).
    - Evaluates across random stratified, near-duplicate-grouped, source-grouped
      (Domain_norm disjoint), and time-based (excluding Article ID 1417 anomaly) splits.
    - Never fakes or substitutes hardcoded transformer scores.
"""
from __future__ import annotations

import importlib.util
import sys


def check_runtime_dependencies() -> tuple[bool, list[str]]:
    missing = [pkg for pkg in ("torch", "transformers", "datasets", "accelerate") if importlib.util.find_spec(pkg) is None]
    return len(missing) == 0, missing


def run_experiment() -> int:
    ok, missing = check_runtime_dependencies()
    if not ok:
        print(
            "Optional GPU transformer benchmark cannot run locally because required "
            f"packages are not installed: {', '.join(missing)}.\n"
            "Run in Google Colab (GPU T4) after installing:\n"
            "  pip install torch transformers datasets accelerate scikit-learn pandas openpyxl\n"
            "Core local BanglaNewsGuard inference & CPU TF-IDF + LSA benchmarks require zero GPU."
        )
        return 1

    import argparse
    import numpy as np
    import pandas as pd
    import torch
    from sklearn.metrics import accuracy_score, balanced_accuracy_score, f1_score
    from torch.utils.data import DataLoader, Dataset
    from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

    from ml import experiments as exp

    parser = argparse.ArgumentParser(description="BanglaBERT / XLM-R holdout benchmark")
    parser.add_argument("--model-name", default="csebuetnlp/banglabert", help="HuggingFace backbone")
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--max-length", type=int, default=384)
    parser.add_argument("--lr", type=float, default=2e-5)
    args = parser.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    df_raw = exp.load_dataset()
    df, _ = exp.dedup(df_raw)
    y = df["Label"].to_numpy()
    texts = df["combined"].tolist()

    tokenizer = AutoTokenizer.from_pretrained(args.model_name)

    class NewsDS(Dataset):
        def __init__(self, xs, ys):
            self.xs = xs
            self.ys = ys

        def __len__(self):
            return len(self.xs)

        def __getitem__(self, idx):
            return self.xs[idx], int(self.ys[idx])

    def collate(batch):
        bx, by = zip(*batch)
        enc = tokenizer(list(bx), truncation=True, padding=True, max_length=args.max_length, return_tensors="pt")
        enc["labels"] = torch.tensor(by, dtype=torch.long)
        return enc

    for split_name, tr, te in exp.splits(df, y, groups=df["Domain_norm"], near_dup_groups=df["near_dup_group"]):
        model = AutoModelForSequenceClassification.from_pretrained(args.model_name, num_labels=2).to(device)
        tr_loader = DataLoader(NewsDS([texts[i] for i in tr], y[tr]), batch_size=args.batch_size, shuffle=True, collate_fn=collate)
        te_loader = DataLoader(NewsDS([texts[i] for i in te], y[te]), batch_size=args.batch_size, shuffle=False, collate_fn=collate)

        opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)
        sched = get_linear_schedule_with_warmup(opt, 0, len(tr_loader) * args.epochs)
        model.train()
        for _ in range(args.epochs):
            for batch in tr_loader:
                batch = {k: v.to(device) for k, v in batch.items()}
                loss = model(**batch).loss
                loss.backward()
                opt.step()
                sched.step()
                opt.zero_grad()

        model.eval()
        preds = []
        with torch.no_grad():
            for batch in te_loader:
                labels = batch.pop("labels")
                del labels
                batch = {k: v.to(device) for k, v in batch.items()}
                logits = model(**batch).logits
                preds.extend(torch.argmax(logits, dim=-1).cpu().tolist())
        yp = np.asarray(preds)
        yt = y[te]
        print(
            f"[{args.model_name} | {split_name}] "
            f"n={len(yt)} Acc={accuracy_score(yt, yp):.4f} "
            f"BalAcc={balanced_accuracy_score(yt, yp):.4f} "
            f"MacroF1={f1_score(yt, yp, average='macro'):.4f}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(run_experiment())
