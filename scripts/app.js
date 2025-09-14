/**
 * MCP GovDocs - Professional Web Interface
 * Main Application Logic and State Management
 */

// Application State Management
class MCPApp {
    constructor() {
        this.state = {
            current_section: 'dashboard',
            user: {
                name: 'Administrator',
                avatar: 'https://via.placeholder.com/32x32/6366f1/ffffff?text=U',
                role: 'admin',
                org: 'US Government'
            },
            system: {
                documents: 0,
                searches: 0,
                avgResponseTime: '0ms',
                health: 'healthy',
                processing: {}
            },
            search: {
                query: '',
                results: [],
                pagination: { page: 1, total: 0, perPage: 10 },
                filters: {}
            },
            documents: {
                uploading: [],
                processing: [],
                recent: []
            },
            settings: {
                ai: {
                    provider: 'openai',
                    apiKey: '',
                    model: 'gpt-4',
                    ollamaHost: 'http://localhost:11434',
                    ollamaModel: 'llama2:7b'
                },
                database: {
                    connection: '',
                    poolSize: 10,
                    timeout: 30000
                },
                processing: {
                    chunkSize: 1000,
                    overlap: 200,
                    batchSize: 50,
                    autoProcess: true,
                    enableRAG: true
                }
            }
        };

        this.init();
    }

    init() {
        this.loadSavedSettings();
        this.setupEventListeners();
        this.render();
        this.updateSystemStats();

        // Initialize with simulated data for demo
        this.loadDemoData();

        // Auto-refresh every 30 seconds
        setInterval(() => this.updateSystemStats(), 30000);
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.getAttribute('data-section'));
            });
        });

        // User menu
        const userMenuTrigger = document.getElementById('userMenuTrigger');
        const userDropdown = document.getElementById('userDropdown');

        userMenuTrigger.addEventListener('click', () => {
            userDropdown.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!userMenuTrigger.contains(e.target) && !userDropdown.contains(e.target)) {
                userDropdown.classList.remove('show');
            }
        });

        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.addEventListener('click', () => this.toggleTheme());
    }

    navigateTo(section) {
        // Update UI
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        document.querySelectorAll('.section').forEach(div => {
            div.classList.remove('active');
        });
        document.getElementById(`${section}-section`).classList.add('active');

        // Update state
        this.state.current_section = section;

        // Load section-specific data
        this.loadSectionData(section);
    }

    loadSectionData(section) {
        switch(section) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'search':
                this.renderSearchInterface();
                break;
            case 'documents':
                this.renderDocumentsInterface();
                break;
            case 'settings':
                this.renderSettingsInterface();
                break;
        }
    }

    renderDashboard() {
        // Update stats
        document.getElementById('totalDocs').textContent = this.state.system.documents;
        document.getElementById('aiSearches').textContent = this.state.system.searches;
        document.getElementById('avgResponseTime').textContent = this.state.system.avgResponseTime;
        document.getElementById('systemHealth').textContent = this.state.system.health;
    }

    renderSearchInterface() {
        // Initialize search functionality
        const searchInput = document.getElementById('searchInput');
        const searchForm = document.querySelector('.search-form');

        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.performSearch(searchInput.value);
        });
    }

    renderDocumentsInterface() {
        // Initialize drag & drop for file uploads
        this.setupDragDrop();
    }

    renderSettingsInterface() {
        // Load current settings into the form
        this.populateSettingsForm();
    }

    populateSettingsForm() {
        // AI Settings
        document.getElementById('openai-api-key').value = this.state.settings.ai.apiKey;
        document.getElementById('openai-model').value = this.state.settings.ai.model;
        document.getElementById('openai-max-tokens').value = this.state.settings.ai.maxTokens || 2000;
        document.getElementById('ollama-host').value = this.state.settings.ai.ollamaHost;
        document.getElementById('ollama-model').value = this.state.settings.ai.ollamaModel;
        document.getElementById('ollama-context').value = this.state.settings.ai.ollamaContext || 2048;

        // Database Settings
        document.getElementById('db-connection').value = this.state.settings.database.connection;
        document.getElementById('db-pool-size').value = this.state.settings.database.poolSize;
        document.getElementById('db-timeout').value = this.state.settings.database.timeout;

        // Processing Settings
        document.getElementById('chunk-size').value = this.state.settings.processing.chunkSize;
        document.getElementById('chunk-overlap').value = this.state.settings.processing.overlap;
        document.getElementById('batch-size').value = this.state.settings.processing.batchSize;
        document.getElementById('auto-process').checked = this.state.settings.processing.autoProcess;
        document.getElementById('enable-rag').checked = this.state.settings.processing.enableRAG;

        // Provider tabs
        this.showProviderSettings(this.state.settings.ai.provider);
    }

    showProviderSettings(provider) {
        // Hide all provider settings
        document.querySelectorAll('.provider-settings').forEach(div => {
            div.style.display = 'none';
        });

        // Show selected provider
        document.getElementById(`${provider}-settings`).style.display = 'block';

        // Update tab styling
        document.querySelectorAll('.provider-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-provider="${provider}"]`).classList.add('active');
    }

    setupDragDrop() {
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');

        // Drag & drop functionality
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            uploadZone.addEventListener(eventName, () => {
                uploadZone.classList.add('drag-over');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadZone.addEventListener(eventName, () => {
                uploadZone.classList.remove('drag-over');
            });
        });

        uploadZone.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            this.handleFileUpload(files);
        });

        fileInput.addEventListener('change', (e) => {
            const files = e.target.files;
            this.handleFileUpload(files);
        });
    }

    handleFileUpload(files) {
        this.showLoadingOverlay();

        for (let file of files) {
            const uploadId = Date.now() + Math.random();
            this.state.documents.uploading.push({
                id: uploadId,
                name: file.name,
                size: file.size,
                progress: 0,
                status: 'uploading'
            });

            // Simulate file upload
            this.simulateFileUpload(uploadId, file);
        }

        this.renderUploadProgress();
    }

    simulateFileUpload(uploadId, file) {
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);

                // Update file status
                const upload = this.state.documents.uploading.find(u => u.id === uploadId);
                if (upload) {
                    upload.progress = 100;
                    upload.status = 'processing';

                    // Simulate processing
                    setTimeout(() => {
                        upload.status = 'completed';
                        this.state.documents.recent.unshift({
                            name: file.name,
                            size: file.size,
                            type: 'AI processed',
                            time: 'Just now'
                        });
                        this.renderDocumentGrid();
                    }, 2000);
                }
            }

            // Update progress
            const upload = this.state.documents.uploading.find(u => u.id === uploadId);
            if (upload) {
                upload.progress = Math.round(progress);
            }

            this.renderUploadProgress();
        }, 200);
    }

    renderUploadProgress() {
        const uploadProgress = document.getElementById('uploadProgress');
        const uploadQueue = document.getElementById('uploadQueue');

        if (this.state.documents.uploading.length === 0) {
            uploadProgress.style.display = 'none';
            return;
        }

        uploadProgress.style.display = 'block';
        uploadQueue.innerHTML = '';

        this.state.documents.uploading.forEach(upload => {
            const item = document.createElement('div');
            item.className = 'upload-item';
            item.innerHTML = `
                <div class="upload-info">
                    <span class="upload-name">${upload.name}</span>
                    <span class="upload-size">${this.formatFileSize(upload.size)}</span>
                </div>
                <div class="upload-progress-bar">
                    <div class="progress-fill" style="width: ${upload.progress}%"></div>
                </div>
                <div class="upload-status">
                    <span class="status-text">${upload.status}: ${upload.progress}%</span>
                    ${upload.status === 'uploading' ? '<button class="cancel-btn" onclick="cancelUpload(\'' + upload.id + '\')">Cancel</button>' : ''}
                </div>
            `;
            uploadQueue.appendChild(item);
        });

        document.getElementById('progressFill').style.width = '0%';
        document.getElementById('progressText').textContent = '0 of 0 files uploaded';
        document.getElementById('progressPercent').textContent = '0%';
    }

    renderDocumentGrid() {
        const documentGrid = document.getElementById('documentGrid');
        // Render recent documents
        // Implementation would go here
    }

    performSearch(query) {
        this.showLoadingOverlay();

        // Simulate AI search
        setTimeout(() => {
            this.hideLoadingOverlay();

            // Show search results
            const searchResults = document.getElementById('searchResults');
            const resultsList = document.getElementById('resultsList');

            searchResults.style.display = 'block';
            resultsList.innerHTML = `
                <div class="result-item">
                    <div class="result-header">
                        <h4>Climate Change Policy Framework 2024</h4>
                        <span class="relevance">Similarity: 92%</span>
                    </div>
                    <p>This comprehensive framework establishes the United States approach to addressing climate change through greenhouse gas emissions reduction...</p>
                    <div class="result-meta">
                        <span>Document Type: Policy</span>
                        <span>Agency: EPA</span>
                        <span>Publication Date: Jan 2024</span>
                    </div>
                    <div class="result-actions">
                        <button class="action-btn">📖 Read Full Document</button>
                        <button class="action-btn">🔗 View Related</button>
                        <button class="action-btn">⬇️ Download</button>
                    </div>
                </div>
                <div class="result-item">
                    <div class="result-header">
                        <h4>Infrastructure Investment and Jobs Act</h4>
                        <span class="relevance">Similarity: 78%</span>
                    </div>
                    <p>The Infrastructure Investment and Jobs Act allocates $1.2 trillion for comprehensive infrastructure modernization including broadband expansion...</p>
                    <div class="result-meta">
                        <span>Document Type: Legislation</span>
                        <span>Agency: Congress</span>
                        <span>Publication Date: Nov 2021</span>
                    </div>
                    <div class="result-actions">
                        <button class="action-btn">📖 Read Full Document</button>
                        <button class="action-btn">🔗 View Related</button>
                        <button class="action-btn">⬇️ Download</button>
                    </div>
                </div>
            `;

            document.getElementById('resultsCount').textContent = '2';
            document.getElementById('searchTime').textContent = '234ms';

            // Update nav to show search badge
            this.updateNavBadge('search', 2);

            this.showToast('Search completed successfully!', 'success');
        }, 1500);
    }

    updateSystemStats() {
        // Simulate real-time updates
        this.state.system.documents = Math.floor(Math.random() * 50) + 100;
        this.state.system.searches = Math.floor(Math.random() * 100) + 500;
        this.state.system.avgResponseTime = Math.floor(Math.random() * 50) + 150 + 'ms';

        this.renderDashboard();
    }

    loadDemoData() {
        // Load demo data for demonstration
        this.state.system.documents = 147;
        this.state.system.searches = 623;
        this.state.system.avgResponseTime = '234ms';

        this.renderDashboard();
        this.renderDemoDocuments();
    }

    renderDemoDocuments() {
        const documentGrid = document.getElementById('documentGrid');
        documentGrid.innerHTML = `
            <div class="document-card">
                <div class="document-icon">
                    <i class="fas fa-file-pdf"></i>
                </div>
                <div class="document-info">
                    <h4>Climate Change Policy Framework</h4>
                    <p>Comprehensive environmental policy guidance</p>
                    <small>12 pages • AI processed • Last modified: 2 hours ago</small>
                </div>
                <div class="document-actions">
                    <button class="action-btn" title="View document">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn" title="Download">
                        <i class="fas fa-download"></i>
                    </button>
                </div>
            </div>
            <div class="document-card">
                <div class="document-icon">
                    <i class="fas fa-file-word"></i>
                </div>
                <div class="document-info">
                    <h4>Infrastructure Investment Bill</h4>
                    <p>Major transportation and broadband legislation</p>
                    <small>45 pages • AI processed • Last modified: 1 day ago</small>
                </div>
                <div class="document-actions">
                    <button class="action-btn" title="View document">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn" title="Download">
                        <i class="fas fa-download"></i>
                    </button>
                </div>
            </div>
        `;
    }

    showLoadingOverlay() {
        document.getElementById('loadingOverlay').classList.add('show');
    }

    hideLoadingOverlay() {
        document.getElementById('loadingOverlay').classList.remove('show');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">
                ${type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️'}
            </span>
            <div class="toast-content">
                <h4>${message}</h4>
            </div>
        `;

        const toastContainer = document.getElementById('toastContainer');
        toastContainer.appendChild(toast);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    updateNavBadge(section, count) {
        // Implementation for nav badges
        // This would update notification counts on navigation items
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    toggleTheme() {
        document.body.classList.toggle('dark-mode');
        // Implementation for theme switching
    }

    loadSavedSettings() {
        // Load settings from localStorage
        const savedSettings = localStorage.getItem('mcp-settings');
        if (savedSettings) {
            try {
                this.state.settings = { ...this.state.settings, ...JSON.parse(savedSettings) };
            } catch (error) {
                console.error('Error loading saved settings:', error);
            }
        }
    }

    saveSettings() {
        try {
            localStorage.setItem('mcp-settings', JSON.stringify(this.state.settings));
            this.showToast('Settings saved successfully!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showToast('Failed to save settings', 'error');
        }
    }

    render() {
        // Initial render
        this.navigateTo('dashboard');
    }
}

// Global functions for HTML event handlers
function navigateToSearch() { window.mcpApp.navigateTo('search'); }
function navigateToUpload() { window.mcpApp.navigateTo('documents'); }
function openAnalytics() { window.mcpApp.navigateTo('search'); }
function openSettings() { window.mcpApp.navigateTo('settings'); }
function performSearch(event) { event.preventDefault(); return false; }
function testAIConnection(provider) { window.mcpApp.showToast(`Testing ${provider} connection...`, 'info'); }
function testDBConnection() { window.mcpApp.showToast('Testing database connection...', 'info'); }
function saveSettings() { window.mcpApp.saveSettings(); }
function resetSettings() { window.mcpApp.showToast('Resetting to default settings...', 'warning'); }
function refreshActivity() { window.mcpApp.updateSystemStats(); }

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.mcpApp = new MCPApp();
    console.log('🌟 MCP GovDocs Web Interface initialized successfully!');
});
