from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

KNOWLEDGE = [
    {
        "title": "High temperature",
        "text": "High air or process temperature can indicate overheating. Inspect cooling fans, ventilation, heat exchangers, lubrication and temperature sensors. Check for blocked airflow."
    },
    {
        "title": "High torque",
        "text": "High torque may indicate excessive mechanical load, friction, worn bearings, misalignment or a jammed component. Inspect bearings, shafts, belts and lubrication."
    },
    {
        "title": "High tool wear",
        "text": "Increasing tool wear can reduce machining quality and increase failure risk. Inspect cutting tools, replace worn tools, check tool alignment and follow preventive replacement intervals."
    },
    {
        "title": "Low rotational speed",
        "text": "Unexpectedly low rotational speed can indicate motor problems, excessive load, belt slippage or mechanical resistance. Inspect the motor, drive system and bearings."
    },
    {
        "title": "Preventive maintenance",
        "text": "Schedule regular inspections, lubrication, cleaning, vibration checks, temperature monitoring and component replacement. Record maintenance activities and monitor sensor trends."
    }
]

vectorizer = TfidfVectorizer(stop_words="english")
documents = [item["text"] for item in KNOWLEDGE]
knowledge_vectors = vectorizer.fit_transform(documents)


def generate_recommendation(query):
    query_vector = vectorizer.transform([query])
    scores = cosine_similarity(query_vector, knowledge_vectors)[0]

    best_indices = scores.argsort()[-2:][::-1]

    results = []
    for index in best_indices:
        results.append({
            "title": KNOWLEDGE[index]["title"],
            "advice": KNOWLEDGE[index]["text"],
            "similarity": round(float(scores[index]), 3)
        })

    return results