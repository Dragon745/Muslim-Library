# Archive.org Side Panel Extension

A Chrome extension that adds a side panel to archive.org pages for capturing and downloading book page images.

## Features

- **Side Panel Interface**: Clean, organized panel that appears on archive.org pages
- **Image Interception**: Automatically captures images from network requests and DOM changes
- **Individual Controls**: Download or clear individual images
- **Bulk Operations**: Download all images or clear all at once
- **Auto-removal**: Downloaded images automatically disappear from the list
- **Multiple Capture Methods**: Network interception, DOM monitoring, and manual scanning

## Installation

1. **Download the extension files** to a folder on your computer
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer mode** (toggle in top right)
4. **Click "Load unpacked"** and select the folder with your extension files
5. **Navigate to any archive.org page** - you'll see a blue 📚 button in the top right

## Usage

### Basic Operation

- **Toggle Panel**: Click the blue 📚 button to show/hide the side panel
- **Close Panel**: Click the × button in the panel header
- **Capture Images**: Images are automatically captured as you browse the book

### Image Management

- **View Captured Images**: All captured images appear in the panel with thumbnails
- **Download Individual**: Click the green "Download" button for any image
- **Clear Individual**: Click the red "Clear" button to remove an image from the list
- **Download All**: Use "Download All Images" to download everything at once
- **Clear All**: Use "Clear All Images" to remove all captured images

### Manual Actions

- **Scan Current Page**: Manually scan the current page for images
- **Scan All Visible**: Scan all images currently visible on the page
- **Intercept Network**: Set up additional network image interception

## How It Works

The extension uses multiple methods to capture images:

1. **Network Interception**: Hooks into fetch and XMLHttpRequest to capture image responses
2. **DOM Monitoring**: Watches for new image elements added to the page
3. **Canvas Conversion**: Converts blob URLs and DOM images to downloadable formats
4. **Progressive Download**: Downloads images one by one with automatic removal

## File Structure

- `manifest.json` - Extension configuration and permissions
- `content.js` - Main functionality and image capture logic
- `styles.css` - Visual styling for the side panel
- `README.md` - This documentation file

## Permissions

- `activeTab` - Access to the current tab
- `https://archive.org/*` - Access to archive.org pages

## Troubleshooting

- **Images not capturing**: Try clicking "Scan Current Page" or "Intercept Network Images"
- **Download not working**: Check browser download settings and permissions
- **Panel not showing**: Refresh the page and look for the blue 📚 button
- **Extension not loading**: Verify all files are in the same folder and reload the extension

## Notes

- Images are automatically removed from the list after download
- The extension works best with BookReader pages on archive.org
- Captured images are stored in memory and will be lost on page refresh
- For best results, browse through the book pages to capture images progressively
