// ============================================
// MULTI-LANGUAGE SPEECH TO TEXT
// ============================================

// Supported languages
const SUPPORTED_LANGUAGES = [
    { code: 'hi-IN', name: 'हिंदी' },
    { code: 'mr-IN', name: 'मराठी' },
    { code: 'bn-IN', name: 'বাংলা' },
    { code: 'te-IN', name: 'తెలుగు' },
    { code: 'ta-IN', name: 'தமிழ்' },
    { code: 'gu-IN', name: 'ગુજરાતી' },
    { code: 'kn-IN', name: 'ಕನ್ನಡ' },
    { code: 'ml-IN', name: 'മലയാളം' },
    { code: 'pa-IN', name: 'ਪੰਜਾਬੀ' },
    { code: 'en-IN', name: 'English' }
];

let currentLanguage = 'hi-IN';
let recognition = null;
let isListening = false;
let currentCallback = null;

// ============================================
// INITIALIZE SPEECH RECOGNITION
// ============================================
function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        console.log("❌ Speech recognition not supported in this browser");
        return null;
    }
    
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = currentLanguage;
    
    return recognition;
}

// ============================================
// SHOW LANGUAGE SELECTOR
// ============================================
function showLanguageSelector(callback) {
    if (document.getElementById('speech-modal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'speech-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
    `;
    
    modal.innerHTML = `
        <div style="
            background: white;
            padding: 25px;
            border-radius: 30px;
            max-width: 350px;
            width: 90%;
            box-shadow: 0 20px 30px rgba(0,0,0,0.2);
        ">
            <h3 style="color: #1f541f; margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid fa-language"></i> भाषा चुनें
            </h3>
            <select id="lang-select" style="
                width: 100%;
                padding: 15px;
                font-size: 16px;
                border: 3px solid #7db161;
                border-radius: 50px;
                margin-bottom: 20px;
                outline: none;
            ">
                ${SUPPORTED_LANGUAGES.map(lang => 
                    `<option value="${lang.code}" ${lang.code === currentLanguage ? 'selected' : ''}>${lang.name}</option>`
                ).join('')}
            </select>
            <div style="display: flex; gap: 10px;">
                <button onclick="document.getElementById('speech-modal').remove()" style="
                    flex: 1;
                    padding: 12px;
                    background: #ccc;
                    border: none;
                    border-radius: 50px;
                    font-size: 16px;
                    cursor: pointer;
                ">Cancel</button>
                <button id="confirm-lang" style="
                    flex: 1;
                    padding: 12px;
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 50px;
                    font-size: 16px;
                    cursor: pointer;
                ">OK</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    document.getElementById('confirm-lang').onclick = () => {
        const select = document.getElementById('lang-select');
        currentLanguage = select.value;
        modal.remove();
        
        if (recognition) {
            recognition.lang = currentLanguage;
        }
        
        if (callback) callback();
    };
}

// ============================================
// START SPEECH RECOGNITION
// ============================================
function startSpeechRecognition(inputElement, callback) {
    if (!recognition) {
        recognition = initSpeechRecognition();
        if (!recognition) {
            alert('Speech recognition not supported. Please use Chrome or Edge browser.');
            return;
        }
    }
    
    // Show language selector first
    showLanguageSelector(() => {
        try {
            recognition.start();
            isListening = true;
            
            // Visual feedback
            if (inputElement) {
                inputElement.style.borderColor = '#ff9800';
                inputElement.placeholder = '🎤 Listening... Speak now';
            }
            
            if (callback) callback('listening');
            
        } catch (error) {
            console.error('Speech start error:', error);
            alert('Error starting speech recognition');
        }
    });
    
    // Handle results
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        
        if (inputElement) {
            inputElement.value = transcript;
            inputElement.style.borderColor = '#4CAF50';
            inputElement.placeholder = '';
        }
        
        isListening = false;
        
        if (callback) callback('success', transcript);
        
        // Reset border after 2 seconds
        setTimeout(() => {
            if (inputElement) {
                inputElement.style.borderColor = '#7db161';
            }
        }, 2000);
    };
    
    // Handle errors
    recognition.onerror = (event) => {
        console.error('Speech error:', event.error);
        
        if (inputElement) {
            inputElement.style.borderColor = '#f44336';
            inputElement.placeholder = '❌ Error, try again';
        }
        
        isListening = false;
        
        if (callback) callback('error', event.error);
        
        setTimeout(() => {
            if (inputElement) {
                inputElement.style.borderColor = '#7db161';
            }
        }, 2000);
    };
    
    // Handle end
    recognition.onend = () => {
        isListening = false;
        if (inputElement) {
            inputElement.style.borderColor = '#7db161';
        }
    };
}

// ============================================
// STOP SPEECH RECOGNITION
// ============================================
function stopSpeechRecognition() {
    if (recognition && isListening) {
        recognition.stop();
        isListening = false;
    }
}

// ============================================
// ADD SPEECH BUTTON TO INPUT FIELD
// ============================================
function addSpeechButtonToField(inputElement) {
    if (!inputElement) return;
    
    // Check if button already exists
    if (inputElement.parentNode.querySelector('.speech-btn')) return;
    
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position: relative; width: 100%;';
    
    inputElement.parentNode.insertBefore(wrapper, inputElement);
    wrapper.appendChild(inputElement);
    
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'speech-btn';
    button.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    button.style.cssText = `
        position: absolute;
        right: 15px;
        top: 50%;
        transform: translateY(-50%);
        background: #4CAF50;
        color: white;
        border: none;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        transition: all 0.2s;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 10;
    `;
    
    button.onmouseover = () => {
        button.style.background = '#45a049';
        button.style.transform = 'translateY(-50%) scale(1.1)';
    };
    
    button.onmouseout = () => {
        button.style.background = '#4CAF50';
        button.style.transform = 'translateY(-50%) scale(1)';
    };
    
    button.onclick = (e) => {
        e.preventDefault();
        startSpeechRecognition(inputElement, (status, result) => {
            if (status === 'listening') {
                button.style.background = '#ff9800';
                button.innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
            } else if (status === 'success') {
                button.style.background = '#4CAF50';
                button.innerHTML = '<i class="fa-solid fa-microphone"></i>';
            } else if (status === 'error') {
                button.style.background = '#f44336';
                button.innerHTML = '<i class="fa-solid fa-microphone-slash"></i>';
                setTimeout(() => {
                    button.style.background = '#4CAF50';
                    button.innerHTML = '<i class="fa-solid fa-microphone"></i>';
                }, 2000);
            }
        });
    };
    
    wrapper.appendChild(button);
}

// ============================================
// ADD SPEECH BUTTONS TO ALL INPUTS
// ============================================
function addSpeechButtonsToAllInputs() {
    // Add to text inputs
    document.querySelectorAll('input[type="text"], input[type="search"], textarea').forEach(addSpeechButtonToField);
    
    // Watch for dynamically added inputs
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === 1) { // Element node
                    if (node.matches && node.matches('input[type="text"], input[type="search"], textarea')) {
                        addSpeechButtonToField(node);
                    }
                    if (node.querySelectorAll) {
                        node.querySelectorAll('input[type="text"], input[type="search"], textarea').forEach(addSpeechButtonToField);
                    }
                }
            });
        });
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
}

// ============================================
// GET CURRENT LANGUAGE
// ============================================
function getCurrentLanguage() {
    return currentLanguage;
}

// ============================================
// SET LANGUAGE
// ============================================
function setLanguage(langCode) {
    if (SUPPORTED_LANGUAGES.some(l => l.code === langCode)) {
        currentLanguage = langCode;
        if (recognition) {
            recognition.lang = currentLanguage;
        }
        return true;
    }
    return false;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initSpeechRecognition();
    addSpeechButtonsToAllInputs();
});

// Export functions
window.startSpeechRecognition = startSpeechRecognition;
window.stopSpeechRecognition = stopSpeechRecognition;
window.getCurrentLanguage = getCurrentLanguage;
window.setLanguage = setLanguage;