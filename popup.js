document.addEventListener("DOMContentLoaded", () => {
    const output = document.getElementById("output");
    const copyBtn = document.getElementById("copy");
    const downloadBtn = document.getElementById("download");
    const scrapeBtn = document.getElementById("scrape");
    const viewSummariesBtn = document.getElementById("viewSummaries");
    const status = document.getElementById("status");
    
    let scrapedLinks = [];
    let summaries = [];
    
    // Backend server configuration
    const BACKEND_URL = "http://localhost:5000";
    
    // Add scrape button functionality
    scrapeBtn.addEventListener("click", async () => {
        // Show loading state
        scrapeBtn.textContent = "Processing...";
        scrapeBtn.disabled = true;
        status.textContent = "Extracting TikTok links...";
        output.value = "Searching for TikTok videos...";
        
        try {
            // Get links from current page
            const links = await getTikTokLinks();
            if (!links || links.length === 0) {
                status.textContent = "No TikTok videos found on this page";
                output.value = "No video links found. Make sure you're on a TikTok page with videos.";
                return;
            }
            
            scrapedLinks = links;
            status.textContent = `Found ${links.length} videos. Processing summaries...`;
            output.value = `Found ${links.length} TikTok videos:\n\n${links.join('\n')}`;
            
            // Process each video for summarization
            await processVideos(links);
            
        } catch (error) {
            status.textContent = "Error processing videos";
            output.value = `Error: ${error.message}`;
        } finally {
            scrapeBtn.textContent = "Summarize Videos";
            scrapeBtn.disabled = false;
        }
    });

    // Get TikTok links from current page
    function getTikTokLinks() {
        return new Promise((resolve) => {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                chrome.tabs.sendMessage(tabs[0].id, { action: "getLinks" }, (res) => {
                    if (!res) {
                        resolve([]);
                        return;
                    }
                    resolve(res.links || []);
                });
            });
        });
    }

    // Process videos for summarization
    async function processVideos(links) {
        summaries = [];
        
        for (let i = 0; i < links.length; i++) {
            const link = links[i];
            status.textContent = `Processing video ${i + 1}/${links.length}...`;
            
            try {
                // Call backend to process video
                const summary = await processVideoWithBackend(link);
                summaries.push({
                    url: link,
                    summary: summary,
                    timestamp: new Date().toISOString()
                });
                
                // Update output with progress
                const progressText = `Processing video ${i + 1}/${links.length}...\n\n`;
                const linksText = scrapedLinks.join('\n');
                const summariesText = summaries.map(s => `[COMPLETED] ${s.url}\n${s.summary}\n`).join('\n');
                output.value = progressText + linksText + '\n\n' + summariesText;
                
            } catch (error) {
                console.error(`Error processing ${link}:`, error);
                summaries.push({
                    url: link,
                    summary: `Error: ${error.message}`,
                    timestamp: new Date().toISOString()
                });
            }
        }
        
        status.textContent = `Completed! ${summaries.length} videos processed`;
        viewSummariesBtn.disabled = false;
    }

    // Call backend to process video
    async function processVideoWithBackend(url) {
        try {
            // Start processing
            const startResponse = await fetch(`${BACKEND_URL}/process_video`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url: url })
            });
            
            if (!startResponse.ok) {
                throw new Error(`Backend error: ${startResponse.statusText}`);
            }
            
            const startData = await startResponse.json();
            const requestId = startData.request_id;
            
            // Poll for status
            let attempts = 0;
            const maxAttempts = 60; // 5 minutes max
            
            while (attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
                
                const statusResponse = await fetch(`${BACKEND_URL}/status/${requestId}`);
                if (!statusResponse.ok) {
                    throw new Error(`Status check failed: ${statusResponse.statusText}`);
                }
                
                const statusData = await statusResponse.json();
                
                if (statusData.status === 'completed') {
                    return statusData.summary;
                } else if (statusData.status === 'error') {
                    throw new Error(statusData.message);
                }
                
                attempts++;
            }
            
            throw new Error('Processing timeout - video took too long to process');
            
        } catch (error) {
            console.error('Backend processing error:', error);
            throw error;
        }
    }

    // View summaries in new tab
    viewSummariesBtn.addEventListener("click", () => {
        if (summaries.length === 0) {
            alert("No summaries available. Please process videos first.");
            return;
        }
        
        // Create HTML content for the summaries
        const summariesHtml = createSummariesHtml();
        
        // Open in new tab
        const newTab = window.open("", "_blank");
        newTab.document.write(summariesHtml);
        newTab.document.close();
    });

    // Create HTML for summaries page
    function createSummariesHtml() {
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>TikTok Video Summaries</title>
                <style>
                    body { 
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        max-width: 800px;
                        margin: 0 auto;
                        padding: 20px;
                        background: #f5f5f5;
                    }
                    .header {
                        text-align: center;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 30px;
                        border-radius: 12px;
                        margin-bottom: 30px;
                    }
                    .summary-card {
                        background: white;
                        border-radius: 12px;
                        padding: 20px;
                        margin-bottom: 20px;
                        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                        border-left: 4px solid #667eea;
                    }
                    .video-url {
                        color: #667eea;
                        text-decoration: none;
                        font-weight: 500;
                        word-break: break-all;
                    }
                    .video-url:hover {
                        text-decoration: underline;
                    }
                    .summary-text {
                        margin-top: 15px;
                        line-height: 1.6;
                        color: #333;
                    }
                    .timestamp {
                        font-size: 12px;
                        color: #666;
                        margin-top: 10px;
                    }
                    .stats {
                        background: white;
                        border-radius: 12px;
                        padding: 20px;
                        margin-bottom: 20px;
                        text-align: center;
                        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>TikTok Video Summaries</h1>
                    <p>Generated on ${new Date().toLocaleString()}</p>
                </div>
                
                <div class="stats">
                    <h2>Summary Statistics</h2>
                    <p><strong>Total Videos Processed:</strong> ${summaries.length}</p>
                    <p><strong>Generation Time:</strong> ${new Date().toLocaleString()}</p>
                </div>
                
                ${summaries.map(s => `
                    <div class="summary-card">
                        <a href="${s.url}" target="_blank" class="video-url">${s.url}</a>
                        <div class="summary-text">${s.summary}</div>
                        <div class="timestamp">Processed: ${new Date(s.timestamp).toLocaleString()}</div>
                    </div>
                `).join('')}
            </body>
            </html>
        `;
        
        return html;
    }

    // Copy to clipboard
    copyBtn.addEventListener("click", () => {
        if (output.value && output.value !== "Click 'Summarize Videos' to extract and summarize TikTok videos from this page...") {
            navigator.clipboard.writeText(output.value);
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
                copyBtn.textContent = "Copy";
            }, 1500);
        }
    });

    // Download as TXT
    downloadBtn.addEventListener("click", () => {
        if (output.value && output.value !== "Click 'Summarize Videos' to extract and summarize TikTok videos from this page...") {
            let blob = new Blob([output.value], { type: "text/plain" });
            let a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "tiktok_summaries.txt";
            a.click();
            downloadBtn.textContent = "Downloaded!";
            setTimeout(() => {
                downloadBtn.textContent = "Download";
            }, 1500);
        }
    });

    // Initialize button states
    viewSummariesBtn.disabled = true;
    
    // Check backend connection on load
    checkBackendConnection();
    
    async function checkBackendConnection() {
        try {
            const response = await fetch(`${BACKEND_URL}/health`);
            if (response.ok) {
                status.textContent = "Backend connected. Ready to summarize videos.";
            } else {
                status.textContent = "Backend connection failed. Please start the server.";
            }
        } catch (error) {
            status.textContent = "Backend not running. Please start the server first.";
        }
    }
});
  