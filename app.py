from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import nltk
from textblob import TextBlob
import re
import json
from datetime import datetime
import math


nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)
nltk.download('vader_lexicon', quiet=True)

from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.sentiment.vader import SentimentIntensityAnalyzer

app = Flask(__name__)
CORS(app)


sid = SentimentIntensityAnalyzer()


BURNOUT_KEYWORDS = {
    'exhausted': 0.9, 'drained': 0.9, 'overwhelmed': 0.8, 'stressed': 0.7,
    'tired': 0.6, 'fatigue': 0.8, 'burnout': 1.0, 'burned out': 1.0,
    'anxious': 0.7, 'depressed': 0.8, 'hopeless': 0.9, 'helpless': 0.8,
    'isolated': 0.7, 'lonely': 0.6, 'pressure': 0.6, 'deadline': 0.5,
    'workload': 0.5, 'unmanageable': 0.8, 'impossible': 0.7, 'struggling': 0.6,
    'coping': 0.4, 'surviving': 0.7, 'drowning': 0.9, 'suffocating': 0.9,
    'numb': 0.7, 'empty': 0.8, 'lost': 0.6, 'confused': 0.5,
    'frustrated': 0.6, 'irritable': 0.6, 'angry': 0.5, 'resentful': 0.7,
    'cynical': 0.6, 'detached': 0.7, 'apathetic': 0.8, 'unmotivated': 0.7,
    'procrastinating': 0.5, 'avoiding': 0.5, 'withdrawing': 0.6
}

POSITIVE_KEYWORDS = {
    'energetic': -0.6, 'motivated': -0.5, 'excited': -0.5, 'happy': -0.4,
    'confident': -0.4, 'accomplished': -0.5, 'proud': -0.4, 'satisfied': -0.4,
    'balanced': -0.5, 'relaxed': -0.4, 'calm': -0.3, 'peaceful': -0.4,
    'grateful': -0.3, 'optimistic': -0.4, 'hopeful': -0.3, 'enthusiastic': -0.5,
    'refreshed': -0.5, 'recharged': -0.5, 'focused': -0.3, 'productive': -0.4
}

EMOTION_KEYWORDS = {
    'happy': ['happy', 'joy', 'excited', 'enthusiastic', 'pleased', 'delighted', 'cheerful'],
    'sad': ['sad', 'depressed', 'down', 'blue', 'melancholy', 'gloomy', 'miserable'],
    'angry': ['angry', 'frustrated', 'irritated', 'annoyed', 'furious', 'resentful', 'mad'],
    'stressed': ['stressed', 'overwhelmed', 'pressured', 'tense', 'anxious', 'worried'],
    'anxious': ['anxious', 'nervous', 'worried', 'apprehensive', 'uneasy', 'restless'],
    'neutral': ['okay', 'fine', 'normal', 'average', 'typical', 'usual']
}

class EmotionAnalyzer:
    def __init__(self):
        self.stop_words = set(stopwords.words('english'))
    
    def preprocess_text(self, text):
        """Clean and preprocess text"""
        
        text = text.lower()
        
        text = re.sub(r'[^a-zA-Z\s]', '', text)
       
        tokens = word_tokenize(text)
        
        tokens = [word for word in tokens if word not in self.stop_words]
        return ' '.join(tokens)
    
    def calculate_sentiment_score(self, text):
        """Calculate sentiment score using VADER"""
        scores = sid.polarity_scores(text)
        return scores['compound']
    
    def detect_emotions(self, text):
        """Detect emotion distribution"""
        emotions = {'happy': 0, 'sad': 0, 'angry': 0, 'stressed': 0, 'anxious': 0, 'neutral': 0}
        text_lower = text.lower()
        
        for emotion, keywords in EMOTION_KEYWORDS.items():
            count = sum(1 for keyword in keywords if keyword in text_lower)
            emotions[emotion] = count
        
        total = sum(emotions.values())
        if total == 0:
            return {'neutral': 1.0}
        
        
        for emotion in emotions:
            emotions[emotion] = (emotions[emotion] / total) * 100
        
        return emotions
    
    def calculate_burnout_score(self, text):
        """Calculate burnout score (0-100)"""
        processed_text = self.preprocess_text(text)
        
       
        sentiment_score = self.calculate_sentiment_score(text)
        
       
        burnout_score = 0
        word_count = len(processed_text.split())
        
        
        for keyword, weight in BURNOUT_KEYWORDS.items():
            if keyword in processed_text:
                burnout_score += weight * 10
        
        
        for keyword, weight in POSITIVE_KEYWORDS.items():
            if keyword in processed_text:
                burnout_score += weight * 10
        
       
        if sentiment_score < -0.5:
            burnout_score += 20
        elif sentiment_score < -0.2:
            burnout_score += 10
        elif sentiment_score > 0.5:
            burnout_score -= 15
        elif sentiment_score > 0.2:
            burnout_score -= 5
        
        
        if word_count > 100:
            burnout_score += 5
        elif word_count < 20:
            burnout_score += 2
        
        
        burnout_score = max(0, min(100, burnout_score))
        
        return round(burnout_score, 1)
    
    def get_risk_level(self, score):
        """Determine risk level based on score"""
        if score < 30:
            return "Low", "#10b981"  
        elif score < 60:
            return "Moderate", "#f59e0b"  
        else:
            return "High", "#ef4444"  
    
    def generate_recommendations(self, score, emotions):
        """Generate personalized recommendations"""
        recommendations = []
        
        if score >= 60:
            recommendations.extend([
                "Consider taking a mental health day",
                "Practice deep breathing exercises",
                "Reach out to a trusted friend or professional",
                "Reduce workload if possible"
            ])
        elif score >= 30:
            recommendations.extend([
                "Take regular breaks during work",
                "Practice mindfulness meditation",
                "Engage in physical activity",
                "Maintain a consistent sleep schedule"
            ])
        else:
            recommendations.extend([
                "Continue your current self-care practices",
                "Stay connected with supportive relationships",
                "Maintain work-life balance",
                "Regular physical activity"
            ])
        
        
        dominant_emotion = max(emotions, key=emotions.get) if emotions else 'neutral'
        
        if dominant_emotion == 'stressed':
            recommendations.append("Try progressive muscle relaxation")
        elif dominant_emotion == 'anxious':
            recommendations.append("Practice grounding techniques")
        elif dominant_emotion == 'sad':
            recommendations.append("Engage in activities you enjoy")
        elif dominant_emotion == 'angry':
            recommendations.append("Practice anger management techniques")
        
        return recommendations[:4]  
    
    def generate_summary(self, score, emotions, text):
        """Generate AI summary of emotional state"""
        risk_level, _ = self.get_risk_level(score)
        dominant_emotion = max(emotions, key=emotions.get) if emotions else 'neutral'
        
        summaries = {
            "Low": f"You appear to be in a good emotional state with a low burnout risk ({score}/100). Your primary emotion seems to be {dominant_emotion}. Keep maintaining your current self-care practices.",
            "Moderate": f"You're showing moderate signs of burnout ({score}/100) with {dominant_emotion} being the dominant emotion. Consider implementing stress management techniques and taking regular breaks.",
            "High": f"You're experiencing high levels of burnout ({score}/100) with significant {dominant_emotion} feelings. It's important to prioritize self-care and consider seeking support."
        }
        
        return summaries.get(risk_level, summaries["Moderate"])


analyzer = EmotionAnalyzer()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/analyze', methods=['POST'])
def analyze_text():
    try:
        data = request.get_json()
        text = data.get('text', '')
        
        if not text:
            return jsonify({'error': 'No text provided'}), 400
        
       
        burnout_score = analyzer.calculate_burnout_score(text)
        emotions = analyzer.detect_emotions(text)
        risk_level, risk_color = analyzer.get_risk_level(burnout_score)
        recommendations = analyzer.generate_recommendations(burnout_score, emotions)
        summary = analyzer.generate_summary(burnout_score, emotions, text)
        
       
        response = {
            'burnout_score': burnout_score,
            'emotions': emotions,
            'risk_level': risk_level,
            'risk_color': risk_color,
            'recommendations': recommendations,
            'summary': summary,
            'timestamp': datetime.now().isoformat()
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health')
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
