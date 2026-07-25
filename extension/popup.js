document.addEventListener('DOMContentLoaded', () => {
    // DOM elements
    const settingsView = document.getElementById('settings-view');
    const errorView = document.getElementById('error-view');
    
    const btnDirDown = document.getElementById('btn-dir-down');
    const btnDirUp = document.getElementById('btn-dir-up');
    const inputDistance = document.getElementById('input-distance');
    const inputInterval = document.getElementById('input-interval');
    const checkboxSmooth = document.getElementById('checkbox-smooth');
    const btnStartStop = document.getElementById('btn-start-stop');
    const txtAction = document.getElementById('txt-action');
    const iconActionStart = document.getElementById('icon-action-start');
    const iconActionStop = document.getElementById('icon-action-stop');
    const statusDot = document.getElementById('status-dot');
    const txtStatus = document.getElementById('txt-status');

    let activeTabId = null;
    let isScrollingState = false;
    let currentDirection = 'down';

    // Helper to check if url is restricted
    function isRestrictedUrl(url) {
        if (!url) return true;
        return url.startsWith('chrome://') || 
               url.startsWith('chrome-extension://') || 
               url.startsWith('edge://') || 
               url.startsWith('about:') || 
               url.includes('chrome.google.com/webstore') ||
               url.includes('chromewebstore.google.com');
    }

    // Initialize Popup
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        
        if (!activeTab || isRestrictedUrl(activeTab.url)) {
            showError();
            return;
        }

        activeTabId = activeTab.id;

        // Load saved settings first to populate UI
        chrome.storage.local.get(['direction', 'distance', 'interval', 'smooth'], (result) => {
            if (result.direction) {
                setDirectionUI(result.direction);
            }
            if (result.distance) {
                inputDistance.value = result.distance;
            }
            if (result.interval) {
                inputInterval.value = result.interval;
            }
            if (result.smooth !== undefined) {
                checkboxSmooth.checked = result.smooth;
            }

            // Once settings are loaded and UI populated, query content script status
            queryTabStatus();
        });
    });

    function showError() {
        settingsView.classList.add('hidden');
        errorView.classList.remove('hidden');
    }

    function setDirectionUI(dir) {
        currentDirection = dir;
        if (dir === 'down') {
            btnDirDown.classList.add('active');
            btnDirUp.classList.remove('active');
        } else {
            btnDirUp.classList.add('active');
            btnDirDown.classList.remove('active');
        }
    }

    function queryTabStatus() {
        if (!activeTabId) return;

        chrome.tabs.sendMessage(activeTabId, { action: 'GET_STATUS' }, (response) => {
            // Check for communication error (content script not ready or blocked)
            if (chrome.runtime.lastError) {
                // Let's retry injecting or simply show error if it persists
                // For safety, we show error view if script cannot respond
                showError();
                return;
            }

            if (response) {
                isScrollingState = response.isScrolling;
                updateButtonStateUI(isScrollingState);
                
                // If content script has settings, sync popup UI with actual running state settings
                if (response.settings) {
                    if (response.settings.direction) setDirectionUI(response.settings.direction);
                    if (response.settings.distance) inputDistance.value = response.settings.distance;
                    if (response.settings.interval) inputInterval.value = response.settings.interval;
                    if (response.settings.smooth !== undefined) checkboxSmooth.checked = response.settings.smooth;
                }
            }
        });
    }

    function updateButtonStateUI(scrolling) {
        isScrollingState = scrolling;
        if (scrolling) {
            btnStartStop.classList.add('scrolling');
            iconActionStart.style.display = 'none';
            iconActionStop.style.display = '';
            txtAction.textContent = 'Dừng lại';
            statusDot.classList.add('active');
            txtStatus.textContent = 'Đang cuộn...';
        } else {
            btnStartStop.classList.remove('scrolling');
            iconActionStart.style.display = '';
            iconActionStop.style.display = 'none';
            txtAction.textContent = 'Bắt đầu';
            statusDot.classList.remove('active');
            txtStatus.textContent = 'Đã dừng';
        }
    }

    function getFormSettings() {
        return {
            direction: currentDirection,
            distance: parseInt(inputDistance.value) || 50,
            interval: parseInt(inputInterval.value) || 1000,
            smooth: checkboxSmooth.checked
        };
    }

    function saveSettings(settings) {
        chrome.storage.local.set(settings);
    }

    function sendSettingsUpdate() {
        if (!activeTabId) return;
        const settings = getFormSettings();
        saveSettings(settings);

        chrome.tabs.sendMessage(activeTabId, { 
            action: 'UPDATE_SETTINGS', 
            settings: settings 
        }, (response) => {
            if (chrome.runtime.lastError) return;
            if (response) {
                updateButtonStateUI(response.isScrolling);
            }
        });
    }

    // Action Button Click: Start/Stop
    btnStartStop.addEventListener('click', () => {
        if (!activeTabId) return;

        const settings = getFormSettings();
        saveSettings(settings);

        if (isScrollingState) {
            // Send STOP
            chrome.tabs.sendMessage(activeTabId, { action: 'STOP' }, (response) => {
                if (chrome.runtime.lastError) return;
                if (response) {
                    updateButtonStateUI(response.isScrolling);
                }
            });
        } else {
            // Send START
            chrome.tabs.sendMessage(activeTabId, { 
                action: 'START', 
                settings: settings 
            }, (response) => {
                if (chrome.runtime.lastError) return;
                if (response) {
                    updateButtonStateUI(response.isScrolling);
                }
            });
        }
    });

    // Direction changes
    btnDirDown.addEventListener('click', () => {
        if (currentDirection === 'down') return;
        setDirectionUI('down');
        sendSettingsUpdate();
    });

    btnDirUp.addEventListener('click', () => {
        if (currentDirection === 'up') return;
        setDirectionUI('up');
        sendSettingsUpdate();
    });

    // Inputs changes
    inputDistance.addEventListener('change', () => {
        let val = parseInt(inputDistance.value);
        if (isNaN(val) || val < 1) {
            inputDistance.value = 50;
        }
        sendSettingsUpdate();
    });

    inputInterval.addEventListener('change', () => {
        let val = parseInt(inputInterval.value);
        if (isNaN(val) || val < 10) {
            inputInterval.value = 1000;
        }
        sendSettingsUpdate();
    });

    checkboxSmooth.addEventListener('change', () => {
        sendSettingsUpdate();
    });
});
