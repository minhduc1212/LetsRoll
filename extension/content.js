let scrollIntervalId = null;
let isScrolling = false;
let settings = {
    direction: 'down',
    distance: 50,
    interval: 1000,
    smooth: true
};

// Load initial settings
chrome.storage.local.get(['direction', 'distance', 'interval', 'smooth'], (result) => {
    if (result.direction) settings.direction = result.direction;
    if (result.distance) settings.distance = parseInt(result.distance);
    if (result.interval) settings.interval = parseInt(result.interval);
    if (result.smooth !== undefined) settings.smooth = result.smooth;
});

// Scroll executor
function performScroll() {
    const factor = settings.direction === 'up' ? -1 : 1;
    const amount = settings.distance * factor;
    
    window.scrollBy({
        top: amount,
        behavior: settings.smooth ? 'smooth' : 'auto'
    });
}

function startScrolling() {
    if (isScrolling) return;
    isScrolling = true;
    scrollIntervalId = setInterval(performScroll, settings.interval);
}

function stopScrolling() {
    if (!isScrolling) return;
    clearInterval(scrollIntervalId);
    scrollIntervalId = null;
    isScrolling = false;
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'GET_STATUS') {
        sendResponse({
            isScrolling: isScrolling,
            settings: settings
        });
    } else if (request.action === 'START') {
        // Update local settings from popup
        if (request.settings) {
            settings = { ...settings, ...request.settings };
        }
        startScrolling();
        sendResponse({ success: true, isScrolling: isScrolling });
    } else if (request.action === 'STOP') {
        stopScrolling();
        sendResponse({ success: true, isScrolling: isScrolling });
    } else if (request.action === 'UPDATE_SETTINGS') {
        if (request.settings) {
            settings = { ...settings, ...request.settings };
            
            // If already scrolling, reset the interval to apply the new speed immediately
            if (isScrolling) {
                stopScrolling();
                startScrolling();
            }
        }
        sendResponse({ success: true, isScrolling: isScrolling });
    }
    return true; // Keep message channel open for asynchronous responses
});
