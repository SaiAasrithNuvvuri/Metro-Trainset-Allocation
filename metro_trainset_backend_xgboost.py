import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
import json

df = pd.read_csv("metro_trainset_data.csv")

features = ["Fitness_Valid", "JobCard_Open", "Mileage",
            "Branding_Priority", "Cleaning_Slot", "Stabling_Space"]
target = "Inducted"

X = df[features]
y = df[target].astype(int)

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

model = xgb.XGBClassifier(
    n_estimators=100,
    max_depth=5,
    learning_rate=0.1,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42,
    eval_metric='logloss'
)

model.fit(X_train, y_train)

y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
precision = precision_score(y_test, y_pred)
recall = recall_score(y_test, y_pred)
f1 = f1_score(y_test, y_pred)

print(f"Accuracy: {accuracy:.3f}, Precision: {precision:.3f}, Recall: {recall:.3f}, F1-Score: {f1:.3f}")

feature_importance = {k: float(v) for k, v in zip(features, model.feature_importances_)}


latest_date = df["Date"].max()
current_data = df[df["Date"] == latest_date].copy()

current_data["Predicted"] = model.predict(current_data[features]).astype(int)
current_data["Confidence"] = model.predict_proba(current_data[features])[:, 1]

def calculate_health_score(row):
    score = 0
    score += row["Predicted"] * 0.4
    score += (1 - row["JobCard_Open"]) * 0.2
    score += row["Cleaning_Slot"] * 0.15
    score += (1 - row["Mileage"] / 1500) * 0.15
    score += (row["Branding_Priority"] / 3) * 0.1
    return round(score * 100, 1)

current_data["Health_Score"] = current_data.apply(calculate_health_score, axis=1)

inducted = current_data[current_data["Predicted"] == 1]
maintenance = current_data[current_data["Predicted"] == 0]

def convert_np_types(obj):
    """
    Recursively convert numpy types to native Python types.
    """
    if isinstance(obj, dict):
        return {k: convert_np_types(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_np_types(i) for i in obj]
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    else:
        return obj

output = {
    "metadata": {
        "date": str(latest_date),
        "total_trainsets": int(len(current_data)),
        "inducted_count": int(len(inducted)),
        "maintenance_count": int(len(maintenance)),
    },
    "model_performance": {
        "accuracy": float(accuracy),
        "precision": float(precision),
        "recall": float(recall),
        "f1_score": float(f1),
        "algorithm": "XGBoost Classifier"
    },
    "feature_importance": feature_importance,
    "inducted_trainsets": inducted[["Trainset", "Mileage", "Health_Score", "Confidence"]].to_dict(orient="records"),
    "maintenance_trainsets": maintenance[["Trainset", "Mileage", "Health_Score", "Confidence"]].to_dict(orient="records"),
}

output_serializable = convert_np_types(output)

with open("allocation_output.json", "w") as f:
    json.dump(output_serializable, f, indent=2)

print("\n✅ allocation_output.json saved successfully!")

from sklearn.metrics import classification_report

print("\n--- Classification Report on Test Data ---\n")
print(classification_report(y_test, y_pred))
print("--- Feature Importances ---\n")
for k, v in sorted(feature_importance.items(), key=lambda x: -x[1]):
    print(f"{k}: {v:.2f}")
