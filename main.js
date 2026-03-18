/**
 * Premium Image Map Generator Logic
 */

const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('canvas-wrapper');
const imageInput = document.getElementById('imageInput');
const outputCode = document.getElementById('outputCode');
const zoomIndicator = document.getElementById('zoom-level');
const areasList = document.getElementById('areasList');
const closeBtn = document.getElementById('closeBtn');
const clearBtn = document.getElementById('clearBtn');
const undoBtn = document.getElementById('undoBtn');
const resetBtn = document.getElementById('resetBtn');
const copyBtn = document.getElementById('copyBtn');
const importBtn = document.getElementById('importBtn');
const saveProjectBtn = document.getElementById('saveProjectBtn');
const openProjectBtn = document.getElementById('openProjectBtn');
const projectInput = document.getElementById('projectInput');
const projectNameInput = document.getElementById('projectNameInput');
const imagePickerBtn = document.getElementById('imagePickerBtn');
const importImageBtn = document.getElementById('importImageBtn');
const imagePathLabel = document.getElementById('imagePathLabel');
const imageSrcInput = document.getElementById('imageSrcInput');

const appModal = document.getElementById('appModal');
const appModalTitle = document.getElementById('appModalTitle');
const appModalBody = document.getElementById('appModalBody');
const appModalActions = document.getElementById('appModalActions');
const appModalClose = document.getElementById('appModalClose');

let state = {
    image: null,
    imageFileName: null,
    imageSource: null, // 'data' | 'path' | null
    imagePath: null,   // if imageSource === 'path'
    imageSrcOverride: '',
    codeDirty: false,
    zoom: 1,
    panX: 0,
    panY: 0,
    areas: [], // { id, points: [[x,y],...], shape: 'poly' }
    currentPoints: [],
    isDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    // Advanced Editing State
    draggingPoint: null, // { areaId: null for current, index }
    hoveredPoint: null,
    selectedAreaId: null
};

// --- Initialization ---

function init() {
    setupEventListeners();
    loadFromLocalStorage();
    updateUI();
    animate();
}

function setupEventListeners() {
    // Image Handling
    imageInput.addEventListener('change', handleImageUpload);
    if (imagePickerBtn) imagePickerBtn.addEventListener('click', () => imageInput.click());
    if (importImageBtn) importImageBtn.addEventListener('click', () => imageInput.click());

    // Canvas Mouse Events
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', handleKeyDown);

    // Buttons
    closeBtn.addEventListener('click', closeCurrentShape);
    clearBtn.addEventListener('click', clearAll);
    undoBtn.addEventListener('click', undoLastPoint);
    resetBtn.addEventListener('click', resetView);
    copyBtn.addEventListener('click', copyToClipboard);
    importBtn.addEventListener('click', importFromCode);
    saveProjectBtn.addEventListener('click', downloadProject);
    openProjectBtn.addEventListener('click', () => projectInput.click());
    projectInput.addEventListener('change', handleProjectUpload);

    // Generated code: if user types, do not auto-overwrite
    if (outputCode) {
        outputCode.addEventListener('input', () => {
            state.codeDirty = true;
        });
    }

    // Image URL/path used in generated code
    if (imageSrcInput) {
        imageSrcInput.addEventListener('input', () => {
            state.imageSrcOverride = imageSrcInput.value || '';
            // If user is editing code manually, don't override their textarea.
            updateCode();
        });
    }

    if (appModalClose) appModalClose.addEventListener('click', hideAppModal);
    window.addEventListener('click', (e) => { if (e.target === appModal) hideAppModal(); });
}

// --- Image Handling ---

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            state.image = img;
            state.imageFileName = file.name || 'image';
            state.imageSource = 'data';
            state.imagePath = null;
            state.zoom = 1;
            state.panX = 0;
            state.panY = 0;
            // Keep regions and generated code when importing an image later.
            state.currentPoints = [];
            state.selectedAreaId = null;
            resizeCanvas();
            updateUI({ skipCode: true });
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function updateUI({ skipCode = false } = {}) {
    updateZoomUI();
    if (!skipCode) updateCode();
    updateAreasUI();
    updateTransform();
    updateButtonStates();
    updateImageUI();
}

function updateButtonStates() {
    const hasImage = !!state.image;
    const hasAreas = state.areas.length > 0;
    const hasPoints = state.currentPoints.length > 0;
    const hasSelection = state.selectedAreaId !== null;

    clearBtn.disabled = !hasImage && !hasAreas && !hasPoints;
    undoBtn.disabled = !hasPoints;
    resetBtn.disabled = !hasImage;
    closeBtn.disabled = state.currentPoints.length < 3;
    copyBtn.disabled = !hasAreas;
    saveProjectBtn.disabled = !hasAreas && !hasPoints;
    
    // Also handle the delete button in the sidebar if it exists
    const deleteBtn = document.getElementById('deleteBtn');
    if (deleteBtn) deleteBtn.disabled = !hasSelection;
}

function notifyStateChanged() {
    // Keep button states in sync after any state mutation.
    updateButtonStates();
    updateImageUI();
}

function updateImageUI() {
    if (!imagePathLabel || !importImageBtn) return;

    if (!state.image) {
        imagePathLabel.textContent = '(none)';
        imagePathLabel.title = '';
        importImageBtn.style.display = 'flex';
        if (imageSrcInput && !imageSrcInput.value) imageSrcInput.value = state.imageSrcOverride || '';
        return;
    }

    const label = state.imageSource === 'path'
        ? (state.imagePath || state.imageFileName || '(image)')
        : (state.imageFileName || '(embedded image)');

    imagePathLabel.textContent = label;
    imagePathLabel.title = label;
    importImageBtn.style.display = 'none';
    if (imageSrcInput && imageSrcInput.value !== (state.imageSrcOverride || '')) {
        imageSrcInput.value = state.imageSrcOverride || '';
    }
}

function showAppModal({ title, message, actions }) {
    if (!appModal) return;
    appModalTitle.textContent = title || 'Notice';
    appModalBody.textContent = message || '';
    appModalActions.innerHTML = '';

    const acts = Array.isArray(actions) ? actions : [];
    if (acts.length === 0) {
        const ok = document.createElement('button');
        ok.textContent = 'OK';
        ok.addEventListener('click', hideAppModal);
        appModalActions.appendChild(ok);
    } else {
        acts.forEach(a => {
            const btn = document.createElement('button');
            btn.className = a.variant === 'secondary' ? 'secondary' : '';
            btn.textContent = a.label || 'OK';
            btn.addEventListener('click', () => {
                hideAppModal();
                if (typeof a.onClick === 'function') a.onClick();
            });
            appModalActions.appendChild(btn);
        });
    }

    appModal.style.display = 'flex';
}

function hideAppModal() {
    if (!appModal) return;
    appModal.style.display = 'none';
}

function showMessage(title, message) {
    showAppModal({ title, message, actions: [{ label: 'OK' }] });
}

function confirmDialog(title, message, { confirmText = 'Confirm', cancelText = 'Cancel' } = {}) {
    return new Promise(resolve => {
        showAppModal({
            title,
            message,
            actions: [
                { label: cancelText, variant: 'secondary', onClick: () => resolve(false) },
                { label: confirmText, onClick: () => resolve(true) }
            ]
        });
    });
}

function resizeCanvas() {
    if (!state.image) return;
    canvas.width = state.image.width;
    canvas.height = state.image.height;
    updateTransform();
}

function updateTransform() {
    wrapper.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
}

// --- Coordinate Helpers ---

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / state.zoom;
    const ry = (e.clientY - rect.top) / state.zoom;
    return { x: Math.round(rx), y: Math.round(ry) };
}

// --- Event Handlers ---

function handleWheel(e) {
    if (!state.image) return;
    e.preventDefault();

    const zoomSpeed = 0.1;
    const delta = -Math.sign(e.deltaY);
    const oldZoom = state.zoom;
    const newZoom = Math.min(Math.max(oldZoom + delta * zoomSpeed, 0.1), 10);

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    state.panX -= (mouseX / oldZoom) * (newZoom - oldZoom);
    state.panY -= (mouseY / oldZoom) * (newZoom - oldZoom);
    
    state.zoom = newZoom;
    updateTransform();
    updateZoomUI();
}

function handleKeyDown(e) {
    if (e.ctrlKey && e.key === 'z') {
        undoLastPoint();
    }
    if (e.key === 'Delete' && state.selectedAreaId) {
        deleteArea(state.selectedAreaId);
        state.selectedAreaId = null;
    }
}

function handleMouseDown(e) {
    if (!state.image) return;
    const pos = getMousePos(e);

    if (e.button === 2) { // Right click for panning
        state.isDragging = true;
        state.lastMouseX = e.clientX;
        state.lastMouseY = e.clientY;
        canvas.style.cursor = 'grabbing';
    } else if (e.button === 0) { // Left click
        const hit = findPointAt(pos.x, pos.y);
        if (hit) {
            state.draggingPoint = hit;
            return;
        }

        const areaHit = findAreaAt(pos.x, pos.y);
        state.selectedAreaId = areaHit ? areaHit.id : null;
        updateAreasUI();

        if (!areaHit) {
            state.currentPoints.push([pos.x, pos.y]);
            closeBtn.disabled = state.currentPoints.length < 3;
            updateCode();
            notifyStateChanged();
        }
    }
}

function handleMouseMove(e) {
    const pos = getMousePos(e);

    if (state.isDragging) {
        const dx = e.clientX - state.lastMouseX;
        const dy = e.clientY - state.lastMouseY;
        state.panX += dx;
        state.panY += dy;
        state.lastMouseX = e.clientX;
        state.lastMouseY = e.clientY;
        updateTransform();
        return;
    }

    if (state.draggingPoint) {
        const { areaId, index } = state.draggingPoint;
        if (areaId === null) {
            state.currentPoints[index] = [pos.x, pos.y];
        } else {
            const area = state.areas.find(a => a.id === areaId);
            if (area) {
                area.points[index] = [pos.x, pos.y];
            }
        }
        updateCode();
        notifyStateChanged();
        return;
    }

    state.hoveredPoint = findPointAt(pos.x, pos.y);
    canvas.style.cursor = state.hoveredPoint ? 'pointer' : (state.isDragging ? 'grabbing' : 'crosshair');
}

function handleMouseUp(e) {
    if (e.button === 2) {
        state.isDragging = false;
        canvas.style.cursor = 'crosshair';
    }
    state.draggingPoint = null;
}

// --- Helpers ---

function findPointAt(x, y) {
    const threshold = 10 / state.zoom;
    
    for (let i = 0; i < state.currentPoints.length; i++) {
        const [px, py] = state.currentPoints[i];
        if (Math.hypot(px - x, py - y) < threshold) {
            return { areaId: null, index: i };
        }
    }

    for (const area of state.areas) {
        for (let i = 0; i < area.points.length; i++) {
            const [px, py] = area.points[i];
            if (Math.hypot(px - x, py - y) < threshold) {
                return { areaId: area.id, index: i };
            }
        }
    }
    return null;
}

function findAreaAt(x, y) {
    return state.areas.find(area => isPointInPoly(x, y, area.points));
}

function isPointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

// --- State Management ---

function undoLastPoint() {
    if (state.currentPoints.length > 0) {
        state.currentPoints.pop();
        closeBtn.disabled = state.currentPoints.length < 3;
        updateCode();
        notifyStateChanged();
    }
}

function closeCurrentShape() {
    if (state.currentPoints.length < 3) return;
    state.areas.push({
        id: Date.now(),
        points: [...state.currentPoints],
        shape: 'poly',
        title: `Region ${state.areas.length + 1}`,
        href: ''
    });
    state.currentPoints = [];
    state.selectedAreaId = null;
    closeBtn.disabled = true;
    updateAreasUI();
    updateCode();
    notifyStateChanged();
}

async function clearAll() {
    const ok = await confirmDialog(
        'Clear all?',
        'Clear all regions? This cannot be undone.',
        { confirmText: 'Clear', cancelText: 'Cancel' }
    );
    if (!ok) return;

    state.areas = [];
    state.currentPoints = [];
    state.selectedAreaId = null;
    updateAreasUI();
    updateCode();
    notifyStateChanged();
}

function resetView() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    updateTransform();
    updateZoomUI();
}

function updateZoomUI() {
    zoomIndicator.textContent = `Zoom: ${Math.round(state.zoom * 100)}%`;
}

function updateAreasUI() {
    areasList.innerHTML = '';
    state.areas.forEach((area, index) => {
        const div = document.createElement('div');
        div.className = `area-item ${state.selectedAreaId === area.id ? 'selected' : ''}`;
        div.style.flexDirection = 'column';
        div.style.alignItems = 'stretch';
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-weight: 600;">#${index + 1}: ${area.title || 'No Title'}</span>
                <button class="secondary" style="padding: 2px 8px; font-size: 10px;" onclick="deleteArea(${area.id})">Delete</button>
            </div>
            <div style="display: grid; grid-template-columns: 50px 1fr; gap: 8px; font-size: 12px;">
                <label>Title:</label>
                <input type="text" value="${area.title}" onchange="updateAreaProp(${area.id}, 'title', this.value)" style="background: rgba(0,0,0,0.2); border: 1px solid var(--border); color: white; border-radius: 4px; padding: 2px 4px;">
                <label>Href:</label>
                <input type="text" value="${area.href}" onchange="updateAreaProp(${area.id}, 'href', this.value)" style="background: rgba(0,0,0,0.2); border: 1px solid var(--border); color: white; border-radius: 4px; padding: 2px 4px;">
            </div>
        `;
        areasList.appendChild(div);
    });
    saveToLocalStorage();
}

function saveToLocalStorage() {
    localStorage.setItem('imagemap_areas', JSON.stringify(state.areas));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('imagemap_areas');
    if (saved) {
        try {
            state.areas = JSON.parse(saved);
            updateUI();
        } catch (e) {
            console.error('Failed to load from local storage', e);
        }
    }
}

function downloadProject() {
    // Save enough info to reopen without re-uploading the image.
    // If the image was loaded from server, keep its relative URL path.
    // If the image was uploaded locally, store a data URL (can be large, but works reliably offline).
    const imageFileName = state.image ? (state.imageFileName || 'image.jpg') : null;
    const imageSrc = state.image ? state.image.src : null;

    const data = {
        version: '1.0',
        name: projectNameInput.value.trim() || 'project',
        areas: state.areas,
        timestamp: Date.now(),
        imageFileName,
        imageSrcOverride: state.imageSrcOverride || '',
        // Prefer saving a path if this is a server-hosted image, otherwise fall back to data URL.
        imagePath: (state.imageSource === 'path' && state.imagePath) ? state.imagePath : ((imageSrc && !imageSrc.startsWith('data:')) ? imageSrc : null),
        imageData: (imageSrc && imageSrc.startsWith('data:')) ? imageSrc : null
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imagemap_project_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function handleProjectUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            if (data.name && typeof data.name === 'string') {
                projectNameInput.value = data.name;
            }
            if (typeof data.imageSrcOverride === 'string') {
                state.imageSrcOverride = data.imageSrcOverride;
                if (imageSrcInput) imageSrcInput.value = state.imageSrcOverride;
            } else {
                state.imageSrcOverride = state.imageSrcOverride || '';
            }

            if (Array.isArray(data.areas)) {
                state.areas = data.areas;
            } else {
                state.areas = [];
            }
            state.currentPoints = [];
            state.selectedAreaId = null;

            const srcToLoad = data.imageData || data.imagePath;
            if (srcToLoad) {
                const img = new Image();
                img.onload = () => {
                    state.image = img;
                    state.imageFileName = data.imageFileName || state.imageFileName;
                    state.imageSource = data.imageData ? 'data' : 'path';
                    state.imagePath = data.imagePath || null;
                    state.zoom = 1;
                    state.panX = 0;
                    state.panY = 0;
                    resizeCanvas();
                    updateUI();
                    showMessage('Loaded', 'Project loaded successfully.');
                };
                img.onerror = () => {
                    state.image = null;
                    state.imageFileName = data.imageFileName || state.imageFileName;
                    state.imageSource = null;
                    state.imagePath = null;
                    updateUI();
                    showMessage('Loaded (image missing)', 'Project loaded, but could not load image. Please import it manually.');
                };
                img.src = srcToLoad;
            } else {
                // Load areas even if no image is available yet.
                updateAreasUI();
                updateCode();
                notifyStateChanged();
                showMessage('Loaded', 'Project loaded successfully.');
            }
        } catch (e) {
            showMessage('Load failed', 'Error loading project file.');
            console.error(e);
        }
    };
    reader.readAsText(file);
}

// (Server save/load removed for local-only usage.)

function updateAreaProp(id, prop, value) {
    const area = state.areas.find(a => a.id === id);
    if (area) {
        area[prop] = value;
        updateCode();
        if (prop === 'title') updateAreasUI();
        notifyStateChanged();
    }
}
window.updateAreaProp = updateAreaProp;

function deleteArea(id) {
    state.areas = state.areas.filter(a => a.id !== id);
    if (state.selectedAreaId === id) state.selectedAreaId = null;
    updateAreasUI();
    updateCode();
    notifyStateChanged();
}
window.deleteArea = deleteArea;

// --- Code Logic ---

function updateCode({ force = false } = {}) {
    if (!force && state.codeDirty) return;

    const imageSrc =
        (state.imageSrcOverride && state.imageSrcOverride.trim())
            ? state.imageSrcOverride.trim()
            : (state.image ? (state.imageFileName || "image.jpg") : "your-image.jpg");
    let code = `<img src="${imageSrc}" usemap="#image-map">\n\n`;
    code += `<map name="image-map">\n`;
    
    state.areas.forEach(area => {
        const coords = area.points.flat().join(',');
        code += `    <area target="_blank" alt="${area.title}" title="${area.title}" href="${area.href}" coords="${coords}" shape="${area.shape}">\n`;
    });
    
    code += `</map>`;
    outputCode.value = code;
}

function copyToClipboard() {
    outputCode.select();
    document.execCommand('copy');
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    setTimeout(() => copyBtn.textContent = originalText, 2000);
}

function importFromCode() {
    const code = outputCode.value;
    const areaRegex = /<area.*?coords="([^"]+)".*?shape="([^"]+)"/g;
    let match;
    const newAreas = [];
    
    while ((match = areaRegex.exec(code)) !== null) {
        const coordsStr = match[1];
        const shape = match[2];
        const coords = coordsStr.split(',').map(Number);
        const points = [];
        
        for (let i = 0; i < coords.length; i += 2) {
            if (!isNaN(coords[i]) && !isNaN(coords[i+1])) {
                points.push([coords[i], coords[i+1]]);
            }
        }
        
        if (points.length >= 3) {
            const titleMatch = /title="([^"]*)"/.exec(match[0]);
            const hrefMatch = /href="([^"]*)"/.exec(match[0]);
            newAreas.push({
                id: Date.now() + Math.random(),
                points: points,
                shape: shape === '0' ? 'poly' : shape,
                title: titleMatch ? titleMatch[1] : `Imported ${newAreas.length + 1}`,
                href: hrefMatch ? hrefMatch[1] : ''
            });
        }
    }
    
    if (newAreas.length > 0) {
        state.areas = newAreas;
        updateAreasUI();
        updateCode();
        notifyStateChanged();
        if (!state.image && importImageBtn) {
            importImageBtn.style.display = 'flex';
        }
        showMessage('Imported', `Imported ${newAreas.length} regions.`);
    } else {
        showMessage('Import', 'No valid regions found in code.');
    }
}

// --- Rendering ---

function draw() {
    if (!state.image) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(state.image, 0, 0);

    state.areas.forEach((area, index) => {
        const isSelected = state.selectedAreaId === area.id;
        drawPolygon(area.points, 
            isSelected ? 'rgba(99, 102, 241, 0.5)' : 'rgba(99, 102, 241, 0.3)', 
            isSelected ? '#818cf8' : '#6366f1', 
            true
        );
        
        if (area.points.length > 0) {
            const center = getCentroid(area.points);
            ctx.fillStyle = 'white';
            ctx.font = `bold ${16 / state.zoom}px Inter`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 3 / state.zoom;
            ctx.strokeText(index + 1, center.x, center.y);
            ctx.fillText(index + 1, center.x, center.y);
        }
    });

    if (state.currentPoints.length > 0) {
        drawPolygon(state.currentPoints, 'rgba(244, 63, 94, 0.2)', '#f43f5e', false);
        
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#f43f5e';
        ctx.moveTo(state.currentPoints[0][0], state.currentPoints[0][1]);
        for(let i=1; i<state.currentPoints.length; i++) {
            ctx.lineTo(state.currentPoints[i][0], state.currentPoints[i][1]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
    }

    if (state.hoveredPoint) {
        const { areaId, index } = state.hoveredPoint;
        const p = areaId === null ? state.currentPoints[index] : state.areas.find(a => a.id === areaId).points[index];
        ctx.beginPath();
        ctx.arc(p[0], p[1], 8 / state.zoom, 0, Math.PI * 2);
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2 / state.zoom;
        ctx.stroke();
    }
}

function drawPolygon(points, fill, stroke, closed) {
    if (points.length === 0) return;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2 / state.zoom;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
    }
    if (closed) {
        ctx.closePath();
        ctx.fill();
    }
    ctx.stroke();
    points.forEach(p => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 4 / state.zoom, 0, Math.PI * 2);
        ctx.fillStyle = stroke;
        ctx.fill();
    });
}

function getCentroid(points) {
    let x = 0, y = 0;
    points.forEach(p => { x += p[0]; y += p[1]; });
    return { x: x / points.length, y: y / points.length };
}

function animate() {
    requestAnimationFrame(animate);
    draw();
}

init();


