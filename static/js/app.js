// State Management
let appState = {
    allNotes: [],
    filteredNotes: [],
    selectedId: null,
    selectedNote: null,
    searchQuery: '',
    selectedCategory: 'all',
    activeTemplate: 'dynamic',
    theme: 'dark'
};

// SVG Icons Constants
const ICONS = {
    feature: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    breaking: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    issue: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    change: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 9.58A10 10 0 1 0 22 12"/><path d="M22 2v6h-6"/></svg>`,
    announcement: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`
};

// Document Elements
const el = {
    timeline: document.getElementById('timeline'),
    feedLoading: document.getElementById('feed-loading'),
    feedEmpty: document.getElementById('feed-empty'),
    feedError: document.getElementById('feed-error'),
    errorMessage: document.getElementById('error-message'),
    btnRefresh: document.getElementById('btn-refresh'),
    btnRetry: document.getElementById('btn-retry'),
    syncText: document.getElementById('sync-text'),
    themeToggle: document.getElementById('theme-toggle'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    categoryTabs: document.getElementById('category-tabs'),
    tweetSidebar: document.getElementById('tweet-sidebar'),
    btnCloseSidebar: document.getElementById('btn-close-sidebar'),
    tweetEmptyState: document.getElementById('tweet-empty-state'),
    tweetComposerState: document.getElementById('tweet-composer-state'),
    composerBadge: document.getElementById('composer-item-badge'),
    composerDate: document.getElementById('composer-item-date'),
    composerPreview: document.getElementById('composer-item-preview'),
    tweetTextarea: document.getElementById('tweet-text'),
    charCount: document.getElementById('char-count'),
    progressIndicator: document.getElementById('progress-ring-indicator'),
    btnCopyTweet: document.getElementById('btn-copy-tweet'),
    btnPublishTweet: document.getElementById('btn-publish-tweet'),
    btnClearSelection: document.getElementById('btn-clear-selection'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchReleases();
    setupEventListeners();
});

// Theme Setup
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
}

function setTheme(theme) {
    appState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
}

function toggleTheme() {
    const nextTheme = appState.theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
}

// Event Listeners
function setupEventListeners() {
    // Theme Switcher
    el.themeToggle.addEventListener('click', toggleTheme);

    // Refresh controls
    el.btnRefresh.addEventListener('click', () => fetchReleases(true));
    el.btnRetry.addEventListener('click', () => fetchReleases(true));

    // Search input
    el.searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value.trim();
        toggleClearButton();
        filterAndRender();
    });

    el.searchClear.addEventListener('click', () => {
        el.searchInput.value = '';
        appState.searchQuery = '';
        toggleClearButton();
        filterAndRender();
        el.searchInput.focus();
    });

    // Category Tabs filtering
    el.categoryTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.tab-btn');
        if (!btn) return;

        // Reset active tab
        document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');

        appState.selectedCategory = btn.dataset.category;
        filterAndRender();
    });

    // Close mobile sidebar
    el.btnCloseSidebar.addEventListener('click', closeSidebar);

    // Tweet Style Templates
    document.querySelectorAll('.btn-template').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const templateBtn = e.target.closest('.btn-template');
            if (!templateBtn) return;
            
            document.querySelectorAll('.btn-template').forEach(b => b.classList.remove('active'));
            templateBtn.classList.add('active');

            appState.activeTemplate = templateBtn.dataset.style;
            generateDraftTweet();
        });
    });

    // Textarea input monitoring
    el.tweetTextarea.addEventListener('input', () => {
        updateCharacterCounter(el.tweetTextarea.value.length);
    });

    // Clipboard and Broadcast Action
    el.btnCopyTweet.addEventListener('click', copyTweetToClipboard);
    el.btnPublishTweet.addEventListener('click', publishTweetToX);
    el.btnClearSelection.addEventListener('click', clearSelection);
}

// Fetch Release Notes
async function fetchReleases(force = false) {
    showLoadingState();
    
    try {
        const url = `/api/releases${force ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP Error ${response.status}`);
        }
        const result = await response.json();
        
        if (result.success) {
            appState.allNotes = result.data;
            updateSyncStatus(result.last_fetched, result.status);
            updateCategoryBadgesCount();
            filterAndRender();
        } else {
            throw new Error(result.error || 'Parsing failed');
        }
    } catch (err) {
        showErrorState(err.message);
    }
}

// State display management
function showLoadingState() {
    el.feedLoading.classList.remove('hidden');
    el.timeline.classList.add('hidden');
    el.feedEmpty.classList.add('hidden');
    el.feedError.classList.add('hidden');
    el.btnRefresh.classList.add('sync-loading');
    el.syncText.innerText = "Syncing with Google Cloud...";
    
    const statusDot = document.querySelector('.status-indicator');
    statusDot.className = 'status-indicator loading';
}

function updateSyncStatus(timestamp, status) {
    const date = new Date(timestamp * 1000);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    
    let label = "Synced at " + dateStr + " " + timeStr;
    if (status.startsWith('failed_using_cache')) {
        label = "Offline. Loaded " + dateStr + " " + timeStr;
    }
    el.syncText.innerText = label;
    
    const statusDot = document.querySelector('.status-indicator');
    if (status.startsWith('failed_using_cache') || status.startsWith('parsing_failed_using_cache')) {
        statusDot.className = 'status-indicator';
        statusDot.style.backgroundColor = 'var(--color-issue)';
        statusDot.style.boxShadow = '0 0 8px var(--color-issue)';
    } else {
        statusDot.className = 'status-indicator fresh';
        statusDot.style.backgroundColor = '';
        statusDot.style.boxShadow = '';
    }
}

function showErrorState(errorMsg) {
    el.feedLoading.classList.add('hidden');
    el.timeline.classList.add('hidden');
    el.feedEmpty.classList.add('hidden');
    el.feedError.classList.remove('hidden');
    el.errorMessage.innerText = errorMsg;
    el.btnRefresh.classList.remove('sync-loading');
    
    const statusDot = document.querySelector('.status-indicator');
    statusDot.className = 'status-indicator';
    statusDot.style.backgroundColor = 'var(--color-breaking)';
    statusDot.style.boxShadow = '0 0 8px var(--color-breaking)';
    el.syncText.innerText = "Sync Error";
}

// Search bar utility
function toggleClearButton() {
    if (appState.searchQuery.length > 0) {
        el.searchClear.style.display = 'flex';
    } else {
        el.searchClear.style.display = 'none';
    }
}

// Badge counters calculation
function updateCategoryBadgesCount() {
    const categories = {
        all: appState.allNotes.length,
        feature: 0,
        breaking: 0,
        issue: 0,
        change: 0,
        announcement: 0
    };

    appState.allNotes.forEach(note => {
        const cat = note.category.toLowerCase();
        if (categories.hasOwnProperty(cat)) {
            categories[cat]++;
        }
    });

    // Populate DOM badges
    el.categoryTabs.querySelector('#badge-all').innerText = categories.all;
    el.categoryTabs.querySelector('#badge-feature').innerText = categories.feature;
    el.categoryTabs.querySelector('#badge-breaking').innerText = categories.breaking;
    el.categoryTabs.querySelector('#badge-issue').innerText = categories.issue;
    el.categoryTabs.querySelector('#badge-change').innerText = categories.change;
    el.categoryTabs.querySelector('#badge-announcement').innerText = categories.announcement;
}

// Filters & Rendering
function filterAndRender() {
    el.btnRefresh.classList.remove('sync-loading');
    
    // 1. Filter by category
    let notes = appState.allNotes;
    if (appState.selectedCategory !== 'all') {
        notes = notes.filter(n => n.category.toLowerCase() === appState.selectedCategory);
    }

    // 2. Filter by search query
    if (appState.searchQuery) {
        const query = appState.searchQuery.toLowerCase();
        notes = notes.filter(n => 
            n.text.toLowerCase().includes(query) || 
            n.category.toLowerCase().includes(query) || 
            n.date.toLowerCase().includes(query)
        );
    }

    appState.filteredNotes = notes;

    // 3. Render
    if (notes.length === 0) {
        el.timeline.classList.add('hidden');
        el.feedLoading.classList.add('hidden');
        el.feedEmpty.classList.remove('hidden');
    } else {
        el.feedEmpty.classList.add('hidden');
        el.feedLoading.classList.add('hidden');
        el.timeline.classList.remove('hidden');
        
        renderTimeline();
    }
}

// Chronological timeline grouping
function renderTimeline() {
    // Group updates by date
    const groups = {};
    appState.filteredNotes.forEach(note => {
        if (!groups[note.date]) {
            groups[note.date] = [];
        }
        groups[note.date].push(note);
    });

    el.timeline.innerHTML = '';

    // Create cards structures
    Object.keys(groups).forEach(date => {
        const groupEl = document.createElement('div');
        groupEl.className = 'timeline-group';

        const headerEl = document.createElement('div');
        headerEl.className = 'timeline-date-header';
        headerEl.innerHTML = `
            <div class="timeline-date-dot"></div>
            <span>${date}</span>
        `;
        groupEl.appendChild(headerEl);

        const cardsEl = document.createElement('div');
        cardsEl.className = 'timeline-cards';

        groups[date].forEach(note => {
            const cardEl = document.createElement('div');
            cardEl.className = `update-card ${appState.selectedId === note.id ? 'selected' : ''}`;
            cardEl.id = `card-${note.id}`;

            const badgeClass = `badge-${note.category.toLowerCase()}`;
            const dotClass = note.category.toLowerCase();
            const iconSvg = ICONS[note.category.toLowerCase()] || '';

            cardEl.innerHTML = `
                <div class="card-header">
                    <div class="card-header-left">
                        <span class="badge ${badgeClass}">${note.category}</span>
                    </div>
                    <button class="btn-select-tweet ${appState.selectedId === note.id ? 'active' : ''}" data-id="${note.id}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="m22 2-7 20-4-9-9-4Z"/>
                            <path d="M22 2 11 13"/>
                        </svg>
                        <span>${appState.selectedId === note.id ? 'Selected' : 'Select to Tweet'}</span>
                    </button>
                </div>
                <div class="card-body">
                    ${note.html}
                </div>
                <div class="card-footer">
                    <a href="${note.link}" target="_blank" class="card-link" rel="noopener noreferrer">
                        <span>Original Release Notes</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>
                        </svg>
                    </a>
                </div>
            `;

            // Setup select action listener
            cardEl.querySelector('.btn-select-tweet').addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSelectNote(note);
            });

            cardsEl.appendChild(cardEl);
        });

        groupEl.appendChild(cardsEl);
        el.timeline.appendChild(groupEl);
    });
}

// Card Selection Operations
function toggleSelectNote(note) {
    if (appState.selectedId === note.id) {
        // Deselect
        clearSelection();
    } else {
        // Select
        appState.selectedId = note.id;
        appState.selectedNote = note;
        
        // Render timeline highlights
        document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
        document.querySelectorAll('.btn-select-tweet').forEach(b => {
            b.classList.remove('active');
            b.querySelector('span').innerText = 'Select to Tweet';
        });

        const selectedCard = document.getElementById(`card-${note.id}`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
            const btn = selectedCard.querySelector('.btn-select-tweet');
            btn.classList.add('active');
            btn.querySelector('span').innerText = 'Selected';
        }

        // Show sidebar with composer content
        el.tweetEmptyState.classList.add('hidden');
        el.tweetComposerState.classList.remove('hidden');
        
        // Fill composer preview info
        el.composerBadge.className = `badge badge-${note.category.toLowerCase()}`;
        el.composerBadge.innerText = note.category;
        el.composerDate.innerText = note.date;
        el.composerPreview.innerText = note.text;
        
        // Generate automatic draft tweet content
        generateDraftTweet();
        
        // Open sidebar on mobile
        el.tweetSidebar.classList.add('open');
    }
}

function clearSelection() {
    appState.selectedId = null;
    appState.selectedNote = null;

    // Remove classes
    document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.btn-select-tweet').forEach(b => {
        b.classList.remove('active');
        b.querySelector('span').innerText = 'Select to Tweet';
    });

    el.tweetEmptyState.classList.remove('hidden');
    el.tweetComposerState.classList.add('hidden');
    closeSidebar();
}

function closeSidebar() {
    el.tweetSidebar.classList.remove('open');
}

// Tweet Content Generation & Processing
function generateDraftTweet() {
    const note = appState.selectedNote;
    if (!note) return;

    let textDraft = "";
    
    // Clean description text for tweets (truncate to fit, remove extra spaces)
    let cleanedText = note.text.replace(/\s+/g, ' ').trim();
    
    // Cut down content details to prevent overflows in X limits
    const maxSnippetLength = 160;
    if (cleanedText.length > maxSnippetLength) {
        cleanedText = cleanedText.slice(0, maxSnippetLength) + '...';
    }

    switch (appState.activeTemplate) {
        case 'professional':
            textDraft = `📢 [${note.category}] Release for Google Cloud BigQuery (${note.date}):\n\n"${cleanedText}"\n\nRead here: ${note.link}\n\n#BigQuery #GoogleCloud #GCP`;
            break;
        case 'short':
            textDraft = `⚡ BigQuery ${note.category} (${note.date}): ${cleanedText} ${note.link} #BigQuery`;
            break;
        case 'dynamic':
        default:
            textDraft = `🚀 BigQuery Update (${note.date}):\n\n${cleanedText}\n\nCheck it out: ${note.link}\n\n#BigQuery #GCP`;
            break;
    }

    el.tweetTextarea.value = textDraft;
    updateCharacterCounter(textDraft.length);
}

// Helper utility for quick insertions (hashtags/emojis)
window.insertText = function(text) {
    if (!appState.selectedNote) return;
    
    const textarea = el.tweetTextarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = textarea.value;
    
    textarea.value = currentText.substring(0, start) + text + currentText.substring(end);
    textarea.focus();
    
    // Move cursor after the inserted text
    const cursorPosition = start + text.length;
    textarea.setSelectionRange(cursorPosition, cursorPosition);
    
    updateCharacterCounter(textarea.value.length);
};

// UI Circular Character Count updates
function updateCharacterCounter(length) {
    el.charCount.innerText = `${length} / 280`;

    // Calculate ring percentage (Max 280 characters)
    const circumference = 69.11; // 2 * PI * r (r = 11)
    const percentage = Math.min(length / 280, 1.0);
    const strokeDashoffset = circumference - (percentage * circumference);
    
    el.progressIndicator.style.strokeDashoffset = strokeDashoffset;
    el.progressIndicator.setAttribute('stroke-dasharray', circumference);

    // Color code indicators
    if (length > 280) {
        // Red limit exceeded
        el.charCount.style.color = 'var(--color-breaking)';
        el.progressIndicator.style.stroke = 'var(--color-breaking)';
        el.btnPublishTweet.disabled = true;
        el.btnPublishTweet.style.opacity = '0.5';
        el.btnPublishTweet.style.pointerEvents = 'none';
    } else if (length > 240) {
        // Amber warning
        el.charCount.style.color = 'var(--color-issue)';
        el.progressIndicator.style.stroke = 'var(--color-issue)';
        el.btnPublishTweet.disabled = false;
        el.btnPublishTweet.style.opacity = '1';
        el.btnPublishTweet.style.pointerEvents = 'auto';
    } else {
        // Safe green/primary range
        el.charCount.style.color = 'var(--text-muted)';
        el.progressIndicator.style.stroke = 'var(--primary-color)';
        el.btnPublishTweet.disabled = false;
        el.btnPublishTweet.style.opacity = '1';
        el.btnPublishTweet.style.pointerEvents = 'auto';
    }
}

// Actions Execution
function copyTweetToClipboard() {
    const tweetText = el.tweetTextarea.value;
    if (!tweetText) return;

    navigator.clipboard.writeText(tweetText).then(() => {
        showToast("Tweet text copied to clipboard!");
    }).catch(err => {
        console.error("Failed to copy text: ", err);
        showToast("Failed to copy. Please manually copy text.");
    });
}

function publishTweetToX() {
    const tweetText = el.tweetTextarea.value;
    if (!tweetText) return;
    
    if (tweetText.length > 280) {
        if (!confirm("Your post exceeds X (Twitter) character limit of 280. Do you still want to proceed?")) {
            return;
        }
    }

    const encodedText = encodeURIComponent(tweetText);
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
    
    // Open intent in a popup window centered
    const width = 550;
    const height = 420;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;
    
    window.open(
        intentUrl, 
        'twitter-intent', 
        `width=${width},height=${height},left=${left},top=${top},status=0,menubar=0,toolbar=0,personalbar=0`
    );
}

function showToast(message) {
    el.toastMessage.innerText = message;
    el.toast.classList.remove('hidden');
    
    // Auto hide after 3 seconds
    setTimeout(() => {
        el.toast.classList.add('hidden');
    }, 3000);
}
