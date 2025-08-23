// Content script that adds a side panel and intercepts images from network
let capturedImages = new Map(); // Store image data
let imageCounter = 0;

function createSidePanel() {
    // Create the side panel
    const sidePanel = document.createElement('div');
    sidePanel.id = 'archive-side-panel';
    sidePanel.innerHTML = `
    <div class="panel-header">
      <h3>Archive.org Tools</h3>
      <button class="close-btn" id="close-panel">×</button>
    </div>
    <div class="panel-content">
      <p>Welcome to archive.org!</p>
      
      <div class="tool-section">
        <h4>📸 Captured Images</h4>
        <div id="image-list">
          <p class="no-images">No images captured yet. Browse the book to capture images.</p>
        </div>
        <button class="tool-btn" id="download-all-btn">Download All Images</button>
        <button class="tool-btn" id="clear-all-btn">Clear All Images</button>
      </div>
      
      <div class="tool-section">
        <h4>Quick Actions</h4>
        <button class="tool-btn" id="scan-current-btn">Scan Current Page</button>
        <button class="tool-btn" id="scan-all-btn">Scan All Visible Images</button>
        <button class="tool-btn" id="intercept-network-btn">Intercept Network Images</button>
      </div>
    </div>
  `;

    // Add the panel to the page
    document.body.appendChild(sidePanel);

    // Add toggle button to show/hide panel
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'panel-toggle';
    toggleBtn.innerHTML = '📚';
    toggleBtn.title = 'Toggle Archive Tools Panel';
    toggleBtn.onclick = function () {
        const panel = document.getElementById('archive-side-panel');
        if (panel.style.display === 'none') {
            panel.style.display = 'block';
        } else {
            panel.style.display = 'none';
        }
    };

    document.body.appendChild(toggleBtn);

    // Add event listeners to buttons
    addEventListeners();

    // Start intercepting images
    startImageInterception();
}

function addEventListeners() {
    // Close panel button
    const closeBtn = document.getElementById('close-panel');
    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            document.getElementById('archive-side-panel').style.display = 'none';
        });
    }

    // Download all images button
    const downloadAllBtn = document.getElementById('download-all-btn');
    if (downloadAllBtn) {
        downloadAllBtn.addEventListener('click', downloadAllImages);
    }

    // Clear all images button
    const clearAllBtn = document.getElementById('clear-all-btn');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllImages);
    }

    // Scan current page button
    const scanCurrentBtn = document.getElementById('scan-current-btn');
    if (scanCurrentBtn) {
        scanCurrentBtn.addEventListener('click', scanCurrentPage);
    }

    // Scan all visible images button
    const scanAllBtn = document.getElementById('scan-all-btn');
    if (scanAllBtn) {
        scanAllBtn.addEventListener('click', scanAllVisibleImages);
    }

    // Intercept network images button
    const interceptNetworkBtn = document.getElementById('intercept-network-btn');
    if (interceptNetworkBtn) {
        interceptNetworkBtn.addEventListener('click', interceptNetworkImages);
    }
}

function startImageInterception() {
    console.log('Starting image interception...');

    // Method 1: Intercept fetch requests
    const originalFetch = window.fetch;
    window.fetch = function (...args) {
        const url = args[0];
        if (typeof url === 'string' && url.includes('archive.org') && (url.includes('image') || url.includes('jpg') || url.includes('png') || url.includes('jpeg'))) {
            console.log('Intercepted image fetch:', url);

            return originalFetch.apply(this, args).then(response => {
                const clonedResponse = response.clone();

                clonedResponse.blob().then(blob => {
                    if (blob.type.startsWith('image/')) {
                        captureImage(blob, url, 'fetch');
                    }
                });

                return response;
            });
        }
        return originalFetch.apply(this, args);
    };

    // Method 2: Intercept XMLHttpRequest
    const originalXHROpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...args) {
        if (typeof url === 'string' && url.includes('archive.org') && (url.includes('image') || url.includes('jpg') || url.includes('png') || url.includes('jpeg'))) {
            console.log('Intercepted XHR image request:', url);

            this.addEventListener('load', function () {
                if (this.responseType === 'blob' || this.responseType === 'arraybuffer') {
                    const blob = new Blob([this.response], { type: 'image/jpeg' });
                    if (blob.type.startsWith('image/')) {
                        captureImage(blob, url, 'xhr');
                    }
                }
            });
        }
        return originalXHROpen.apply(this, [method, url, ...args]);
    };

    // Method 3: Monitor DOM for new images
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Check for new images
                    const images = node.querySelectorAll ? node.querySelectorAll('img') : [];
                    images.forEach(img => {
                        if (img.src && (img.src.startsWith('blob:') || img.src.includes('archive.org'))) {
                            console.log('New image detected:', img.src);
                            setTimeout(() => captureImageFromElement(img), 500);
                        }
                    });

                    // Check if the node itself is an image
                    if (node.tagName === 'IMG' && node.src && (node.src.startsWith('blob:') || node.src.includes('archive.org'))) {
                        console.log('New image node detected:', node.src);
                        setTimeout(() => captureImageFromElement(node), 500);
                    }
                }
            });
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Method 4: Scan existing images
    setTimeout(() => {
        scanAllVisibleImages();
    }, 3000);
}

function scanCurrentPage() {
    console.log('Scanning current page for images...');

    // Look for BookReader images specifically
    const bookImages = document.querySelectorAll('.BRpageimage img, .BRpageimage');
    console.log(`Found ${bookImages.length} BookReader images`);

    bookImages.forEach((img, index) => {
        setTimeout(() => {
            if (img.tagName === 'IMG') {
                captureImageFromElement(img);
            } else if (img.querySelector) {
                const imgElement = img.querySelector('img');
                if (imgElement) {
                    captureImageFromElement(imgElement);
                }
            }
        }, index * 200);
    });

    // Also scan for any other images
    const allImages = document.querySelectorAll('img[src*="archive.org"], img[src^="blob:"]');
    console.log(`Found ${allImages.length} total archive.org images`);

    allImages.forEach((img, index) => {
        setTimeout(() => captureImageFromElement(img), index * 100);
    });
}

function scanAllVisibleImages() {
    console.log('Scanning all visible images...');

    // Get all images on the page
    const allImages = document.querySelectorAll('img');
    console.log(`Found ${allImages.length} total images`);

    let capturedCount = 0;
    allImages.forEach((img, index) => {
        setTimeout(() => {
            if (img.src && (img.src.includes('archive.org') || img.src.startsWith('blob:'))) {
                if (captureImageFromElement(img)) {
                    capturedCount++;
                }
            }
        }, index * 100);
    });

    console.log(`Attempted to capture ${capturedCount} images`);
}

function interceptNetworkImages() {
    console.log('Setting up network image interception...');

    // Create a more aggressive network interceptor
    const originalFetch = window.fetch;
    window.fetch = function (...args) {
        const url = args[0];
        if (typeof url === 'string' && url.includes('archive.org')) {
            console.log('Intercepted archive.org request:', url);

            return originalFetch.apply(this, args).then(response => {
                const clonedResponse = response.clone();

                // Check if it's an image response
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.startsWith('image/')) {
                    console.log('Image response detected:', url, contentType);

                    clonedResponse.blob().then(blob => {
                        captureImage(blob, url, 'network');
                    });
                }

                return response;
            });
        }
        return originalFetch.apply(this, args);
    };

    // Also intercept any image requests via script tags
    const originalCreateElement = document.createElement;
    document.createElement = function (tagName) {
        const element = originalCreateElement.call(document, tagName);

        if (tagName.toLowerCase() === 'img') {
            const originalSetAttribute = element.setAttribute;
            element.setAttribute = function (name, value) {
                if (name === 'src' && value && (value.includes('archive.org') || value.startsWith('blob:'))) {
                    console.log('Image src set:', value);
                    setTimeout(() => captureImageFromElement(element), 100);
                }
                return originalSetAttribute.call(this, name, value);
            };
        }

        return element;
    };
}

function captureImageFromElement(imgElement) {
    try {
        if (imgElement.complete && imgElement.naturalWidth > 0 && imgElement.naturalHeight > 0) {
            console.log('Capturing image from element:', imgElement.src);

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            canvas.width = imgElement.naturalWidth;
            canvas.height = imgElement.naturalHeight;

            ctx.drawImage(imgElement, 0, 0);

            canvas.toBlob((blob) => {
                if (blob) {
                    captureImage(blob, imgElement.src, 'dom');
                }
            }, 'image/jpeg', 0.9);

            return true;
        } else {
            console.log('Image not ready yet:', imgElement.src);
            return false;
        }
    } catch (error) {
        console.error('Error capturing image from element:', error);
        return false;
    }
}

function captureImage(blob, source, method) {
    imageCounter++;
    const imageId = `img_${imageCounter}`;

    // Create thumbnail
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = function () {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Create thumbnail (100x100)
        const size = 100;
        canvas.width = size;
        canvas.height = size;

        // Calculate aspect ratio
        const ratio = Math.min(size / img.width, size / img.height);
        const centerX = (size - img.width * ratio) / 2;
        const centerY = (size - img.height * ratio) / 2;

        ctx.drawImage(img, centerX, centerY, img.width * ratio, img.height * ratio);

        const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.8);

        // Store image data
        capturedImages.set(imageId, {
            blob: blob,
            source: source,
            method: method,
            thumbnail: thumbnailUrl,
            timestamp: Date.now(),
            size: blob.size
        });

        // Update UI
        updateImageList();

        console.log(`Captured image ${imageId} via ${method}:`, source);
    };
    img.src = url;
}

function updateImageList() {
    const imageList = document.getElementById('image-list');
    if (!imageList) return;

    if (capturedImages.size === 0) {
        imageList.innerHTML = '<p class="no-images">No images captured yet. Browse the book to capture images.</p>';
        return;
    }

    let html = '';
    capturedImages.forEach((data, id) => {
        const sizeKB = Math.round(data.size / 1024);
        const time = new Date(data.timestamp).toLocaleTimeString();

        html += `
      <div class="captured-image" data-id="${id}">
        <div class="image-thumbnail">
          <img src="${data.thumbnail}" alt="Thumbnail" />
        </div>
        <div class="image-info">
          <div class="image-details">
            <span class="image-size">${sizeKB} KB</span>
            <span class="image-time">${time}</span>
            <span class="image-method">${data.method}</span>
          </div>
          <div class="image-actions">
            <button class="download-btn" data-image-id="${id}">Download</button>
            <button class="clear-btn" data-image-id="${id}">Clear</button>
          </div>
        </div>
      </div>
    `;
    });

    imageList.innerHTML = html;

    // Add event listeners to download and clear buttons
    addDownloadButtonListeners();
    addClearButtonListeners();
}

function addDownloadButtonListeners() {
    const downloadButtons = document.querySelectorAll('.download-btn');
    downloadButtons.forEach(button => {
        button.addEventListener('click', function () {
            const imageId = this.getAttribute('data-image-id');
            if (imageId) {
                downloadImage(imageId);
            }
        });
    });
}

function addClearButtonListeners() {
    const clearButtons = document.querySelectorAll('.clear-btn');
    clearButtons.forEach(button => {
        button.addEventListener('click', function () {
            const imageId = this.getAttribute('data-image-id');
            if (imageId) {
                clearImage(imageId);
            }
        });
    });
}

function clearImage(imageId) {
    if (capturedImages.has(imageId)) {
        capturedImages.delete(imageId);
        updateImageList();
        console.log(`Cleared image ${imageId}`);
    }
}

function downloadImage(imageId) {
    const imageData = capturedImages.get(imageId);
    if (imageData) {
        const url = URL.createObjectURL(imageData.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `archive_${imageId}.jpg`;
        link.style.display = 'none';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        console.log(`Downloaded image ${imageId}`);

        // Remove the downloaded image from the list
        capturedImages.delete(imageId);

        // Update the UI to reflect the removal
        updateImageList();

        console.log(`Removed image ${imageId} from list after download`);
    }
}

function downloadAllImages() {
    if (capturedImages.size === 0) {
        alert('No images to download!');
        return;
    }

    // Convert Map to Array for easier processing
    const imagesArray = Array.from(capturedImages.entries());
    let downloadIndex = 0;

    function downloadNext() {
        if (downloadIndex >= imagesArray.length) {
            console.log('All images downloaded and removed from list');
            return;
        }

        const [imageId, imageData] = imagesArray[downloadIndex];

        // Download the image
        const url = URL.createObjectURL(imageData.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `archive_${imageId}.jpg`;
        link.style.display = 'none';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        console.log(`Downloaded image ${imageId} (${downloadIndex + 1}/${imagesArray.length})`);

        // Remove the downloaded image from the list
        capturedImages.delete(imageId);

        // Update the UI to show progress
        updateImageList();

        console.log(`Removed image ${imageId} from list after download`);

        // Move to next image
        downloadIndex++;

        // Download next image after a short delay
        setTimeout(downloadNext, 200);
    }

    // Start the progressive download
    downloadNext();

    console.log(`Starting progressive download of ${capturedImages.size} images`);
}

function clearAllImages() {
    if (capturedImages.size === 0) {
        alert('No images to clear!');
        return;
    }

    if (confirm(`Are you sure you want to clear all ${capturedImages.size} captured images?`)) {
        capturedImages.clear();
        updateImageList();
        console.log('All images cleared');
    }
}

// Create the side panel when the page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createSidePanel);
} else {
    createSidePanel();
}
