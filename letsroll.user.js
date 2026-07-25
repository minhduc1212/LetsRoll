// ==UserScript==
// @name         LetsRoll - Auto Scroll
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Tự động cuộn trang web lên hoặc xuống với các cài đặt linh hoạt và giao diện hiện đại.
// @author       Antigravity
// @match        *://*/*
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // Fallback for GM functions if running in an environment without them
    const getValue = (key, defaultValue) => {
        try {
            if (typeof GM_getValue !== 'undefined') {
                const val = GM_getValue(key, undefined);
                if (val !== undefined) return val;
            }
        } catch (e) {}
        const val = localStorage.getItem('letsroll_' + key);
        return val !== null ? JSON.parse(val) : defaultValue;
    };

    const setValue = (key, value) => {
        try {
            if (typeof GM_setValue !== 'undefined') {
                GM_setValue(key, value);
                return;
            }
        } catch (e) {}
        localStorage.setItem('letsroll_' + key, JSON.stringify(value));
    };

    // Load saved settings
    const settings = {
        direction: getValue('direction', 'down'), // 'up' or 'down'
        distance: parseInt(getValue('distance', 50)), // pixels
        interval: parseInt(getValue('interval', 1000)), // ms
        smooth: getValue('smooth', true), // smooth scroll
        posX: getValue('posX', '20px'),
        posY: getValue('posY', '20px'),
        isMinimized: getValue('isMinimized', false)
    };

    let scrollIntervalId = null;
    let isScrolling = false;

    // Create container
    const container = document.createElement('div');
    container.id = 'letsroll-root';
    container.style.position = 'fixed';
    container.style.zIndex = '2147483647'; // Maximum possible z-index
    
    // Apply initial position
    if (settings.posX.startsWith('left:')) {
        container.style.left = settings.posX.replace('left:', '');
        container.style.right = 'auto';
    } else {
        container.style.right = settings.posX;
        container.style.left = 'auto';
    }
    if (settings.posY.startsWith('top:')) {
        container.style.top = settings.posY.replace('top:', '');
        container.style.bottom = 'auto';
    } else {
        container.style.bottom = settings.posY;
        container.style.top = 'auto';
    }

    // Shadow Root for style isolation
    const shadow = container.attachShadow({ mode: 'open' });

    // Stylesheet
    const style = document.createElement('style');
    style.textContent = `
        :host {
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #f8fafc;
            user-select: none;
        }

        /* Glassmorphism panel */
        .panel {
            width: 280px;
            background: rgba(15, 23, 42, 0.85);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 16px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.1);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            transition: opacity 0.3s, transform 0.3s;
        }

        .panel.hidden {
            display: none;
        }

        /* Header */
        .header {
            padding: 12px 16px;
            background: rgba(30, 41, 59, 0.5);
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: grab;
        }
        .header:active {
            cursor: grabbing;
        }

        .title {
            font-weight: 700;
            font-size: 14px;
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 6px;
            background: linear-gradient(135deg, #a855f7, #6366f1);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .btn-minimize {
            background: transparent;
            border: none;
            color: #94a3b8;
            cursor: pointer;
            padding: 4px;
            border-radius: 4px;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background 0.2s, color 0.2s;
        }
        .btn-minimize:hover {
            background: rgba(255, 255, 255, 0.1);
            color: #f8fafc;
        }

        /* Body & settings */
        .body {
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .label {
            font-size: 11px;
            font-weight: 600;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* Direction Segmented Control */
        .segmented-control {
            display: flex;
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 8px;
            padding: 2px;
            position: relative;
        }

        .segment-btn {
            flex: 1;
            background: transparent;
            border: none;
            color: #94a3b8;
            padding: 6px 12px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            border-radius: 6px;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
        }

        .segment-btn.active {
            background: linear-gradient(135deg, #a855f7, #6366f1);
            color: #ffffff;
            box-shadow: 0 2px 8px rgba(99, 102, 241, 0.4);
        }

        /* Input Controls */
        .inputs-row {
            display: flex;
            gap: 12px;
        }

        .input-wrapper {
            flex: 1;
            position: relative;
        }

        .input-field {
            width: 100%;
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 8px;
            padding: 8px 10px;
            box-sizing: border-box;
            color: #f8fafc;
            font-size: 13px;
            font-weight: 500;
            outline: none;
            transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input-field:focus {
            border-color: #6366f1;
            box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.25);
        }

        /* Switch toggler */
        .switch-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 4px 0;
        }

        .switch-label {
            font-size: 13px;
            font-weight: 500;
            color: #cbd5e1;
        }

        .switch {
            position: relative;
            display: inline-block;
            width: 40px;
            height: 22px;
        }

        .switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }

        .slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: rgba(255, 255, 255, 0.1);
            transition: .3s;
            border-radius: 34px;
        }

        .slider:before {
            position: absolute;
            content: "";
            height: 16px;
            width: 16px;
            left: 3px;
            bottom: 3px;
            background-color: white;
            transition: .3s;
            border-radius: 50%;
        }

        input:checked + .slider {
            background-color: #6366f1;
        }

        input:focus + .slider {
            box-shadow: 0 0 1px #6366f1;
        }

        input:checked + .slider:before {
            transform: translateX(18px);
        }

        /* Main action button */
        .btn-action {
            margin-top: 6px;
            padding: 10px 16px;
            background: linear-gradient(135deg, #a855f7, #6366f1);
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }

        .btn-action:hover {
            transform: translateY(-1px);
            box-shadow: 0 6px 16px rgba(99, 102, 241, 0.4);
        }

        .btn-action:active {
            transform: translateY(1px);
        }

        .btn-action.scrolling {
            background: linear-gradient(135deg, #ef4444, #f97316);
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
        }
        .btn-action.scrolling:hover {
            box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
        }

        /* Status & info footer */
        .status-container {
            font-size: 11px;
            text-align: center;
            color: #64748b;
            padding-top: 4px;
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .status-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background-color: #64748b;
            display: inline-block;
            margin-right: 4px;
        }

        .status-dot.active {
            background-color: #10b981;
            box-shadow: 0 0 8px #10b981;
            animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
            0% { opacity: 0.4; }
            50% { opacity: 1; }
            100% { opacity: 0.4; }
        }

        /* Minimized Trigger Button */
        .trigger-btn {
            width: 44px;
            height: 44px;
            background: linear-gradient(135deg, #a855f7, #6366f1);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3), 0 0 10px rgba(99, 102, 241, 0.3);
            transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .trigger-btn:hover {
            transform: scale(1.1) rotate(15deg);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4), 0 0 15px rgba(99, 102, 241, 0.5);
        }

        .trigger-btn.hidden {
            display: none;
        }

        .trigger-icon {
            width: 22px;
            height: 22px;
            fill: white;
            transition: transform 0.3s;
        }

        .trigger-btn.scrolling-active {
            animation: bounce-scroll 2s infinite ease-in-out;
            background: linear-gradient(135deg, #10b981, #06b6d4);
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3), 0 0 10px rgba(16, 185, 129, 0.4);
        }

        @keyframes bounce-scroll {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
        }
    `;

    // Panel HTML
    const panel = document.createElement('div');
    panel.className = `panel ${settings.isMinimized ? 'hidden' : ''}`;

    panel.innerHTML = `
        <div class="header" id="letsroll-header">
            <span class="title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(90deg)">
                    <path d="m21 16-4 4-4-4"/>
                    <path d="M17 20V4"/>
                    <path d="m3 8 4-4 4 4"/>
                    <path d="M7 4v16"/>
                </svg>
                LetsRoll
            </span>
            <button class="btn-minimize" id="letsroll-minimize-btn" title="Thu nhỏ">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
            </button>
        </div>
        <div class="body">
            <div class="form-group">
                <span class="label">Hướng cuộn</span>
                <div class="segmented-control">
                    <button class="segment-btn ${settings.direction === 'down' ? 'active' : ''}" id="btn-dir-down" data-dir="down">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
                        Xuống
                    </button>
                    <button class="segment-btn ${settings.direction === 'up' ? 'active' : ''}" id="btn-dir-up" data-dir="up">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                        Lên
                    </button>
                </div>
            </div>

            <div class="inputs-row">
                <div class="form-group input-wrapper">
                    <span class="label">Khoảng cách (px)</span>
                    <input type="number" class="input-field" id="input-distance" min="1" value="${settings.distance}">
                </div>
                <div class="form-group input-wrapper">
                    <span class="label">Thời gian chờ (ms)</span>
                    <input type="number" class="input-field" id="input-interval" min="10" step="50" value="${settings.interval}">
                </div>
            </div>

            <div class="switch-row">
                <span class="switch-label">Cuộn mượt mà</span>
                <label class="switch">
                    <input type="checkbox" id="checkbox-smooth" ${settings.smooth ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>

            <button class="btn-action" id="btn-start-stop">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" id="icon-action-start">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" id="icon-action-stop" style="display:none">
                    <rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect>
                </svg>
                <span id="txt-action">Bắt đầu</span>
            </button>

            <div class="status-container">
                <div>
                    <span class="status-dot" id="status-dot"></span>
                    <span id="txt-status">Sẵn sàng</span>
                </div>
                <span style="font-size: 9px; opacity: 0.6">v1.0</span>
            </div>
        </div>
    `;

    // Minimized Floating Button HTML
    const trigger = document.createElement('div');
    trigger.className = `trigger-btn ${settings.isMinimized ? '' : 'hidden'}`;
    trigger.id = 'letsroll-trigger';
    trigger.title = 'Mở bảng điều khiển LetsRoll';
    trigger.innerHTML = `
        <svg class="trigger-icon" viewBox="0 0 24 24">
            <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4M12,6A6,6 0 0,0 6,12A6,6 0 0,0 12,18A6,6 0 0,0 18,12A6,6 0 0,0 12,6M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10Z" />
        </svg>
    `;

    shadow.appendChild(style);
    shadow.appendChild(panel);
    shadow.appendChild(trigger);
    document.body.appendChild(container);

    // DOM Elements queries in Shadow Root
    const btnDirDown = shadow.getElementById('btn-dir-down');
    const btnDirUp = shadow.getElementById('btn-dir-up');
    const inputDistance = shadow.getElementById('input-distance');
    const inputInterval = shadow.getElementById('input-interval');
    const checkboxSmooth = shadow.getElementById('checkbox-smooth');
    const btnStartStop = shadow.getElementById('btn-start-stop');
    const txtAction = shadow.getElementById('txt-action');
    const iconActionStart = shadow.getElementById('icon-action-start');
    const iconActionStop = shadow.getElementById('icon-action-stop');
    const statusDot = shadow.getElementById('status-dot');
    const txtStatus = shadow.getElementById('txt-status');
    const panelHeader = shadow.getElementById('letsroll-header');
    const minimizeBtn = shadow.getElementById('letsroll-minimize-btn');

    // UI Logic Functions
    function updateScrollStateUI() {
        if (isScrolling) {
            btnStartStop.classList.add('scrolling');
            iconActionStart.style.display = 'none';
            iconActionStop.style.display = '';
            txtAction.textContent = 'Dừng lại';
            statusDot.className = 'status-dot active';
            txtStatus.textContent = 'Đang cuộn...';
            trigger.classList.add('scrolling-active');
        } else {
            btnStartStop.classList.remove('scrolling');
            iconActionStart.style.display = '';
            iconActionStop.style.display = 'none';
            txtAction.textContent = 'Bắt đầu';
            statusDot.className = 'status-dot';
            txtStatus.textContent = 'Đã dừng';
            trigger.classList.remove('scrolling-active');
        }
    }

    // Scroll Implementation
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
        
        // Validate settings
        const distVal = parseInt(inputDistance.value);
        const intVal = parseInt(inputInterval.value);
        
        settings.distance = isNaN(distVal) || distVal < 1 ? 50 : distVal;
        settings.interval = isNaN(intVal) || intVal < 10 ? 1000 : intVal;
        settings.smooth = checkboxSmooth.checked;

        // Save settings
        setValue('distance', settings.distance);
        setValue('interval', settings.interval);
        setValue('smooth', settings.smooth);
        
        isScrolling = true;
        updateScrollStateUI();

        scrollIntervalId = setInterval(performScroll, settings.interval);
    }

    function stopScrolling() {
        if (!isScrolling) return;
        
        clearInterval(scrollIntervalId);
        scrollIntervalId = null;
        isScrolling = false;
        updateScrollStateUI();
    }

    // Event Handlers
    btnStartStop.addEventListener('click', () => {
        if (isScrolling) {
            stopScrolling();
        } else {
            startScrolling();
        }
    });

    btnDirDown.addEventListener('click', () => {
        settings.direction = 'down';
        setValue('direction', 'down');
        btnDirDown.classList.add('active');
        btnDirUp.classList.remove('active');
        if (isScrolling) {
            stopScrolling();
            startScrolling();
        }
    });

    btnDirUp.addEventListener('click', () => {
        settings.direction = 'up';
        setValue('direction', 'up');
        btnDirUp.classList.add('active');
        btnDirDown.classList.remove('active');
        if (isScrolling) {
            stopScrolling();
            startScrolling();
        }
    });

    // Save inputs on change
    inputDistance.addEventListener('change', () => {
        const val = parseInt(inputDistance.value);
        if (!isNaN(val) && val >= 1) {
            settings.distance = val;
            setValue('distance', val);
        }
    });

    inputInterval.addEventListener('change', () => {
        const val = parseInt(inputInterval.value);
        if (!isNaN(val) && val >= 10) {
            settings.interval = val;
            setValue('interval', val);
            if (isScrolling) {
                stopScrolling();
                startScrolling();
            }
        }
    });

    checkboxSmooth.addEventListener('change', () => {
        settings.smooth = checkboxSmooth.checked;
        setValue('smooth', settings.smooth);
    });

    // Minimize / Restore Handlers
    minimizeBtn.addEventListener('click', () => {
        panel.classList.add('hidden');
        trigger.classList.remove('hidden');
        settings.isMinimized = true;
        setValue('isMinimized', true);
    });

    trigger.addEventListener('click', () => {
        trigger.classList.add('hidden');
        panel.classList.remove('hidden');
        settings.isMinimized = false;
        setValue('isMinimized', false);
    });

    // Draggable Functionality
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let initialContainerX = 0;
    let initialContainerY = 0;

    panelHeader.addEventListener('mousedown', (e) => {
        // Only trigger drag if clicking the header or title (not the minimize button)
        if (e.target.closest('#letsroll-minimize-btn')) return;

        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        
        const rect = container.getBoundingClientRect();
        initialContainerX = rect.left;
        initialContainerY = rect.top;
        
        e.preventDefault();
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });

    function onMouseMove(e) {
        if (!isDragging) return;
        
        const deltaX = e.clientX - dragStartX;
        const deltaY = e.clientY - dragStartY;
        
        let newX = initialContainerX + deltaX;
        let newY = initialContainerY + deltaY;
        
        // Boundaries checks to prevent dragging off screen
        const padding = 10;
        const panelWidth = 280;
        const panelHeight = panel.offsetHeight || 290;
        
        newX = Math.max(padding, Math.min(window.innerWidth - panelWidth - padding, newX));
        newY = Math.max(padding, Math.min(window.innerHeight - panelHeight - padding, newY));

        container.style.left = newX + 'px';
        container.style.top = newY + 'px';
        container.style.right = 'auto';
        container.style.bottom = 'auto';
    }

    function onMouseUp(e) {
        if (!isDragging) return;
        isDragging = false;
        
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        
        // Save position as left/top values
        const rect = container.getBoundingClientRect();
        setValue('posX', 'left:' + rect.left + 'px');
        setValue('posY', 'top:' + rect.top + 'px');
    }
})();
