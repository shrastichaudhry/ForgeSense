import os
import joblib
import pandas as pd

from ucimlrepo import fetch_ucirepo
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    average_precision_score,
    classification_report,
    confusion_matrix
)
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

# 1. Create model directory
os.makedirs("models", exist_ok=True)

print("\nDownloading AI4I Predictive Maintenance Dataset...")

# 2. Download dataset
dataset = fetch_ucirepo(id=601)

X = dataset.data.features.copy()
y = dataset.data.targets["Machine failure"].astype(int)

# 3. Remove identifiers and failure-mode leakage columns
columns_to_drop = [
    "UDI", "Product ID", "TWF", "HDF", "PWF", "OSF", "RNF"
]

X.drop(
    columns=[c for c in columns_to_drop if c in X.columns],
    inplace=True
)

print("Dataset shape:", X.shape)
print("Failure cases:", int(y.sum()))
print("Normal cases:", int((y == 0).sum()))

# 4. Identify numerical and categorical columns
numeric_features = X.select_dtypes(include=["number"]).columns.tolist()
categorical_features = X.select_dtypes(exclude=["number"]).columns.tolist()

numeric_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="median"))
])

categorical_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("encoder", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer([
    ("num", numeric_pipeline, numeric_features),
    ("cat", categorical_pipeline, categorical_features)
])

# 5. Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# 6. Calculate imbalance ratio for XGBoost
negative = int((y_train == 0).sum())
positive = int((y_train == 1).sum())
scale_weight = negative / positive

# 7. Define models
models = {
    "Random Forest": RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    ),

    "XGBoost": XGBClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.05,
        scale_pos_weight=scale_weight,
        eval_metric="logloss",
        random_state=42,
        n_jobs=-1
    )
}

results = {}
best_f1 = -1
best_name = None
best_pipeline = None

# 8. Train and evaluate
for name, classifier in models.items():

    print(f"\nTraining {name}...")

    pipeline = Pipeline([
        ("preprocessor", preprocessor),
        ("classifier", classifier)
    ])

    pipeline.fit(X_train, y_train)

    predictions = pipeline.predict(X_test)
    probabilities = pipeline.predict_proba(X_test)[:, 1]

    precision = precision_score(y_test, predictions, zero_division=0)
    recall = recall_score(y_test, predictions, zero_division=0)
    f1 = f1_score(y_test, predictions, zero_division=0)
    pr_auc = average_precision_score(y_test, probabilities)
    accuracy = accuracy_score(y_test, predictions)

    results[name] = {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "pr_auc": pr_auc
    }

    print("\n", name)
    print("Accuracy:", round(accuracy, 4))
    print("Precision:", round(precision, 4))
    print("Recall:", round(recall, 4))
    print("F1 Score:", round(f1, 4))
    print("PR-AUC:", round(pr_auc, 4))
    print("\nConfusion Matrix:\n", confusion_matrix(y_test, predictions))
    print("\nClassification Report:\n",
          classification_report(y_test, predictions, zero_division=0))

    if f1 > best_f1:
        best_f1 = f1
        best_name = name
        best_pipeline = pipeline

# 9. Save best model
model_bundle = {
    "model": best_pipeline,
    "model_name": best_name,
    "feature_columns": X.columns.tolist(),
    "metrics": results[best_name]
}

joblib.dump(model_bundle, "models/best_model.joblib")

print("\n===================================")
print("MODEL TRAINING COMPLETED")
print("Best Model:", best_name)
print("Best F1 Score:", round(best_f1, 4))
print("Saved: models/best_model.joblib")
print("===================================")