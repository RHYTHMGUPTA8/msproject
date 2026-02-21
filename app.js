let emotionChart = null;
let trendChart = null;
let breathingInterval = null;
let detoxInterval = null;
let currentAnalysis = null;

document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    loadHistory();
    loadProfile();
    initializeCharts();
    setupSmoothScroll();
    setupRealTimeTyping();
});

function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.getElementById('themeIcon');
    icon.textContent = theme === 'light' ? '☀️' : '🌙';
}

function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            scrollToSection(targetId);
        });
    });
}

async function analyzeText() {
    const input = document.getElementById('journalInput');
    const text = input.value.trim();
    
    if (!text) {
        showNotification('Please enter your thoughts before analyzing.', 'warning');
        return;
    }
    
    showLoading(true);
    hideResults();
    
    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: text })
        });
        
        if (!response.ok) {
            throw new Error('Analysis failed');
        }
        
        const data = await response.json();
        currentAnalysis = data;
        
        displayResults(data);
        saveToHistory(data, text);
        updateCharts(data);
        
    } catch (error) {
        console.error('Analysis error:', error);
        showNotification('Analysis failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

function displayResults(data) {
    document.getElementById('burnoutScore').textContent = data.burnout_score;
    
    const riskIndicator = document.getElementById('riskIndicator');
    riskIndicator.textContent = data.risk_level;
    riskIndicator.className = `risk-indicator risk-${data.risk_level.toLowerCase()}`;
    
    const progressFill = document.getElementById('progressFill');
    progressFill.style.width = `${data.burnout_score}%`;
    
    document.getElementById('aiSummary').textContent = data.summary;
    updateRecommendations(data.recommendations);
    
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.classList.add('show');
}

function updateRecommendations(recommendations) {
    const list = document.getElementById('recommendationsList');
    list.innerHTML = '';
    
    recommendations.forEach((rec, index) => {
        const li = document.createElement('li');
        li.className = 'recommendation-item';
        li.innerHTML = `
            <span class="recommendation-icon">${index + 1}.</span>
            <span>${rec}</span>
        `;
        list.appendChild(li);
    });
}

function showLoading(show) {
    const loadingState = document.getElementById('loadingState');
    const analyzeBtn = document.getElementById('analyzeBtn');
    
    if (show) {
        loadingState.classList.remove('hidden');
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<span class="loading"></span> Analyzing...';
    } else {
        loadingState.classList.add('hidden');
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = 'Analyze My Mental State';
    }
}

function hideResults() {
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.classList.remove('show');
}

function initializeCharts() {
    const emotionCtx = document.getElementById('emotionChart');
    if (emotionCtx) {
        emotionChart = new Chart(emotionCtx, {
            type: 'doughnut',
            data: {
                labels: ['Happy', 'Sad', 'Angry', 'Stressed', 'Anxious', 'Neutral'],
                datasets: [{
                    data: [0, 0, 0, 0, 0, 100],
                    backgroundColor: [
                        '#10b981',
                        '#3b82f6',
                        '#ef4444',
                        '#f59e0b',
                        '#8b5cf6',
                        '#6b7280'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'),
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    }
                }
            }
        });
    }
    
    const trendCtx = document.getElementById('trendChart');
    if (trendCtx) {
        trendChart = new Chart(trendCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Burnout Score',
                    data: [],
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary')
                        },
                        grid: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--glass-border')
                        }
                    },
                    x: {
                        ticks: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary')
                        },
                        grid: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--glass-border')
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary')
                        }
                    }
                }
            }
        });
    }
}

function updateCharts(data) {
    if (emotionChart && data.emotions) {
        const emotions = data.emotions;
        emotionChart.data.datasets[0].data = [
            emotions.happy || 0,
            emotions.sad || 0,
            emotions.angry || 0,
            emotions.stressed || 0,
            emotions.anxious || 0,
            emotions.neutral || 0
        ];
        emotionChart.update();
    }
    
    updateTrendChart();
}

function updateTrendChart() {
    const history = getHistory();
    if (trendChart && history.length > 0) {
        const last7Days = history.slice(-7);
        trendChart.data.labels = last7Days.map(item => 
            new Date(item.timestamp).toLocaleDateString()
        );
        trendChart.data.datasets[0].data = last7Days.map(item => item.score);
        trendChart.update();
    }
}

function startBoxBreathing() {
    stopBoxBreathing();
    const breathingText = document.getElementById('breathingText');
    const phases = ['Inhale (4s)', 'Hold (4s)', 'Exhale (4s)', 'Hold (4s)'];
    let currentPhase = 0;
    
    breathingInterval = setInterval(() => {
        breathingText.textContent = phases[currentPhase];
        currentPhase = (currentPhase + 1) % phases.length;
    }, 4000);
    
    breathingText.textContent = phases[0];
}

function stopBoxBreathing() {
    if (breathingInterval) {
        clearInterval(breathingInterval);
        breathingInterval = null;
        document.getElementById('breathingText').textContent = 'Ready';
    }
}

function start478Breathing() {
    const instructions = document.getElementById('478Instructions');
    const timer = document.getElementById('478Timer');
    instructions.classList.remove('hidden');
    
    let count = 0;
    const interval = setInterval(() => {
        count++;
        timer.textContent = count;
        
        if (count >= 19) {
            clearInterval(interval);
            setTimeout(() => {
                instructions.classList.add('hidden');
                timer.textContent = '0';
            }, 2000);
        }
    }, 1000);
}

function startDetoxTimer() {
    stopDetoxTimer();
    const timerDisplay = document.getElementById('detoxTimer');
    let timeLeft = 300;
    
    detoxInterval = setInterval(() => {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        if (timeLeft <= 0) {
            stopDetoxTimer();
            showNotification('Digital detox complete! Take a moment to notice how you feel.', 'success');
            timerDisplay.textContent = '5:00';
        }
        
        timeLeft--;
    }, 1000);
}

function stopDetoxTimer() {
    if (detoxInterval) {
        clearInterval(detoxInterval);
        detoxInterval = null;
    }
}

function saveToHistory(data, text) {
    const history = getHistory();
    const entry = {
        id: Date.now(),
        timestamp: data.timestamp,
        score: data.burnout_score,
        riskLevel: data.risk_level,
        emotions: data.emotions,
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        summary: data.summary
    };
    
    history.unshift(entry);
    
    if (history.length > 30) {
        history.pop();
    }
    
    localStorage.setItem('neuracare_history', JSON.stringify(history));
    displayHistory();
}

function getHistory() {
    const history = localStorage.getItem('neuracare_history');
    return history ? JSON.parse(history) : [];
}

function loadHistory() {
    displayHistory();
    updateTrendChart();
}

function displayHistory() {
    const history = getHistory();
    const historyList = document.getElementById('historyList');
    
    if (history.length === 0) {
        historyList.innerHTML = '<p class="text-center text-secondary">No analysis history yet. Start your first analysis above!</p>';
        return;
    }
    
    historyList.innerHTML = '';
    history.forEach(entry => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="history-date">${new Date(entry.timestamp).toLocaleString()}</div>
            <div class="history-score">Score: ${entry.score}/100 - ${entry.riskLevel}</div>
            <p class="text-secondary mt-1">${entry.text}</p>
            <p class="text-secondary mt-2">${entry.summary}</p>
        `;
        historyList.appendChild(historyItem);
    });
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all analysis history? This cannot be undone.')) {
        localStorage.removeItem('neuracare_history');
        displayHistory();
        updateTrendChart();
        showNotification('History cleared successfully.', 'success');
    }
}

function exportHistory() {
    const history = getHistory();
    if (history.length === 0) {
        showNotification('No history to export.', 'warning');
        return;
    }
    
    let csvContent = 'Date,Score,Risk Level,Summary\n';
    history.forEach(entry => {
        csvContent += `"${new Date(entry.timestamp).toLocaleString()}","${entry.score}","${entry.riskLevel}","${entry.summary.replace(/"/g, '""')}"\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuracare_history_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showNotification('History exported successfully!', 'success');
}

function saveProfile(event) {
    event.preventDefault();
    
    const profile = {
        stressTriggers: Array.from(document.getElementById('stressTriggers').selectedOptions).map(option => option.value),
        sleepHours: document.getElementById('sleepHours').value,
        workHours: document.getElementById('workHours').value,
        exerciseFreq: document.getElementById('exerciseFreq').value
    };
    
    localStorage.setItem('neuracare_profile', JSON.stringify(profile));
    generatePersonalizedSuggestions(profile);
    showNotification('Profile saved successfully!', 'success');
}

function loadProfile() {
    const profile = localStorage.getItem('neuracare_profile');
    if (profile) {
        const data = JSON.parse(profile);
        
        const triggersSelect = document.getElementById('stressTriggers');
        data.stressTriggers.forEach(trigger => {
            const option = triggersSelect.querySelector(`option[value="${trigger}"]`);
            if (option) option.selected = true;
        });
        
        document.getElementById('sleepHours').value = data.sleepHours || '';
        document.getElementById('workHours').value = data.workHours || '';
        document.getElementById('exerciseFreq').value = data.exerciseFreq || 'sometimes';
        
        generatePersonalizedSuggestions(data);
    }
}

function generatePersonalizedSuggestions(profile) {
    const suggestions = [];
    
    if (profile.sleepHours && parseFloat(profile.sleepHours) < 7) {
        suggestions.push('💤 Consider getting more sleep - aim for 7-9 hours per night for optimal mental health.');
    } else if (profile.sleepHours && parseFloat(profile.sleepHours) > 9) {
        suggestions.push('⏰ You might be oversleeping - try to maintain a consistent sleep schedule.');
    }
    
    if (profile.workHours && parseFloat(profile.workHours) > 10) {
        suggestions.push('💼 Your work hours are quite high - consider setting boundaries and taking regular breaks.');
    }
    
    if (profile.exerciseFreq === 'never' || profile.exerciseFreq === 'rarely') {
        suggestions.push('🏃‍♂️ Regular exercise can significantly reduce stress - try starting with 15-20 minutes of walking daily.');
    }
    
    if (profile.stressTriggers.includes('work') || profile.stressTriggers.includes('deadlines')) {
        suggestions.push('📋 Try time management techniques like the Pomodoro method to handle work stress.');
    }
    
    if (profile.stressTriggers.includes('relationships')) {
        suggestions.push('💬 Consider practicing open communication and setting healthy boundaries in relationships.');
    }
    
    if (profile.stressTriggers.includes('financial')) {
        suggestions.push('💰 Financial stress is common - consider creating a budget or speaking with a financial advisor.');
    }
    
    const suggestionsDiv = document.getElementById('personalizedSuggestions');
    if (suggestions.length > 0) {
        suggestionsDiv.innerHTML = suggestions.map(suggestion => `<p class="mb-2">${suggestion}</p>`).join('');
    } else {
        suggestionsDiv.innerHTML = '<p>Your profile looks balanced! Keep maintaining your current healthy habits.</p>';
    }
}

function setupRealTimeTyping() {
    const input = document.getElementById('journalInput');
    let typingTimer;
    
    input.addEventListener('input', function() {
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
            if (this.value.trim().length > 50) {
            }
        }, 1000);
    });
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: var(--glass-bg);
        backdrop-filter: blur(10px);
        border: 1px solid var(--glass-border);
        border-radius: 12px;
        color: var(--text-primary);
        z-index: 10000;
        max-width: 300px;
        animation: slideIn 0.3s ease-out;
    `;
    
    const icons = {
        success: '✅',
        warning: '⚠️',
        error: '❌',
        info: 'ℹ️'
    };
    
    notification.innerHTML = `${icons[type]} ${message}`;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function getRiskColor(score) {
    if (score < 30) return '#10b981';
    if (score < 60) return '#f59e0b';
    return '#ef4444';
}

document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const input = document.getElementById('journalInput');
        if (input.value.trim()) {
            analyzeText();
        }
    }
    
    if (e.key === 'Escape') {
        stopBoxBreathing();
        stopDetoxTimer();
    }
});

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

window.addEventListener('resize', debounce(() => {
    if (emotionChart) emotionChart.resize();
    if (trendChart) trendChart.resize();
}, 250));