// ==================== DOM 元素 ====================
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const actionBtn = document.getElementById('actionBtn');
const clearBtn = document.getElementById('clearBtn');
const switchModeBtn = document.getElementById('switchModeBtn');
const passwordInput = document.getElementById('passwordInput');
const previewCheck = document.getElementById('previewCheck');
const progressArea = document.getElementById('progressArea');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const resultArea = document.getElementById('resultArea');
const resultContent = document.getElementById('resultContent');
const resultTitle = document.getElementById('resultTitle');
const modeSubtitle = document.getElementById('modeSubtitle');
const modeBadge = document.getElementById('modeBadge');
const dropText = document.getElementById('dropText');
const dropHint = document.getElementById('dropHint');

let selectedFiles = [];
let isDecompressMode = false;  // false=压缩模式, true=解压模式

// ==================== 文件拖拽 ====================
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        addFiles(e.dataTransfer.files);
    }
});

dropZone.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        addFiles(e.target.files);
        fileInput.value = '';
    }
});

// ==================== 添加文件 ====================
function addFiles(fileListObj) {
    for (const file of fileListObj) {
        // 检查是否已存在
        if (selectedFiles.some(f => f.name === file.name && f.size === file.size)) {
            continue;
        }
        // 解压模式只允许 .huf 文件
        if (isDecompressMode) {
            const isHUF = file.name.endsWith('.huf') || file.type === 'application/octet-stream';
            if (!isHUF && !file.name.includes('.huf')) {
                alert('解压模式只能选择 .huf 文件！');
                continue;
            }
        }
        selectedFiles.push(file);
    }
    renderFileList();
}

// ==================== 渲染文件列表 ====================
function renderFileList() {
    if (selectedFiles.length === 0) {
        fileList.innerHTML = '<div class="empty-hint">还没有添加文件</div>';
        return;
    }
    let html = '';
    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const size = file.size > 1024 * 1024 
            ? (file.size / 1024 / 1024).toFixed(1) + ' MB'
            : (file.size / 1024).toFixed(1) + ' KB';
        html += `
            <div class="file-item">
                <span class="name">📄 ${file.name}</span>
                <span class="size">${size}</span>
                <span class="remove" data-index="${i}">✕</span>
            </div>
        `;
    }
    fileList.innerHTML = html;

    // 删除事件
    document.querySelectorAll('.file-item .remove').forEach(el => {
        el.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            selectedFiles.splice(index, 1);
            renderFileList();
        });
    });
}

// ==================== 清空 ====================
clearBtn.addEventListener('click', () => {
    selectedFiles = [];
    renderFileList();
    resultArea.style.display = 'none';
    progressArea.style.display = 'none';
});

// ==================== 模式切换 ====================
switchModeBtn.addEventListener('click', () => {
    isDecompressMode = !isDecompressMode;
    updateModeUI();
    // 清空文件列表
    selectedFiles = [];
    renderFileList();
    resultArea.style.display = 'none';
    progressArea.style.display = 'none';
});

function updateModeUI() {
    if (isDecompressMode) {
        // 解压模式
        actionBtn.textContent = '📂 开始解压';
        actionBtn.className = 'btn-primary decompress-mode';
        switchModeBtn.textContent = '🔄 切换到压缩';
        modeSubtitle.innerHTML = '🔓 解压模式 · 选择 .huf 文件还原原始文件 <span class="mode-badge decompress" id="modeBadge">解压</span>';
        dropText.textContent = '拖拽 .huf 文件到这里，或点击选择文件';
        dropHint.textContent = '只支持 .huf 格式的压缩文件';
        document.title = '哈夫曼解压工具 · 在线版';
    } else {
        // 压缩模式
        actionBtn.textContent = '⚡ 开始压缩';
        actionBtn.className = 'btn-primary';
        switchModeBtn.textContent = '🔄 切换到解压';
        modeSubtitle.innerHTML = '📦 压缩模式 · 拖拽图片压缩为 .huf 文件 <span class="mode-badge compress" id="modeBadge">压缩</span>';
        dropText.textContent = '拖拽文件到这里，或点击选择文件';
        dropHint.textContent = '支持 JPG / PNG / BMP / GIF / TXT 等';
        document.title = '哈夫曼压缩工具 · 在线版';
    }
}

// ==================== 执行操作 ====================
actionBtn.addEventListener('click', async () => {
    if (selectedFiles.length === 0) {
        alert('请先添加文件！');
        return;
    }

    if (isDecompressMode) {
        await doDecompress();
    } else {
        await doCompress();
    }
});

// ==================== 压缩功能 ====================
async function doCompress() {
    actionBtn.disabled = true;
    actionBtn.textContent = '⏳ 压缩中...';
    progressArea.style.display = 'block';
    resultArea.style.display = 'none';

    let totalOriginal = 0;
    let totalCompressed = 0;
    let successCount = 0;
    const results = [];

    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const progress = ((i + 1) / selectedFiles.length * 100);
        progressBar.style.width = progress + '%';
        progressText.textContent = `压缩 ${i+1}/${selectedFiles.length}: ${file.name}`;

        try {
            const result = await compressFile(file);
            if (result) {
                successCount++;
                totalOriginal += result.originalSize;
                totalCompressed += result.compressedSize;
                results.push(result);
                if (previewCheck.checked && file.type.startsWith('image/')) {
                    previewImage(result.decompressedData, file.name);
                }
            }
        } catch (err) {
            console.error('压缩失败:', err);
        }
    }

    progressBar.style.width = '100%';
    progressText.textContent = '✅ 压缩完成！';
    actionBtn.disabled = false;
    actionBtn.textContent = '⚡ 开始压缩';

    showCompressResults(results, totalOriginal, totalCompressed, successCount);
}

// ==================== 解压功能 ====================
async function doDecompress() {
    actionBtn.disabled = true;
    actionBtn.textContent = '⏳ 解压中...';
    progressArea.style.display = 'block';
    resultArea.style.display = 'none';

    let successCount = 0;
    const results = [];

    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const progress = ((i + 1) / selectedFiles.length * 100);
        progressBar.style.width = progress + '%';
        progressText.textContent = `解压 ${i+1}/${selectedFiles.length}: ${file.name}`;

        try {
            const result = await decompressFile(file);
            if (result && result.success) {
                successCount++;
                results.push(result);
            } else if (result && !result.success) {
                alert('解压失败: ' + result.error);
            }
        } catch (err) {
            console.error('解压失败:', err);
            alert('解压失败: ' + err.message);
        }
    }

    progressBar.style.width = '100%';
    progressText.textContent = '✅ 解压完成！';
    actionBtn.disabled = false;
    actionBtn.textContent = '📂 开始解压';

    showDecompressResults(results, successCount);
}

// ==================== 压缩单个文件 ====================
function compressFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const password = passwordInput.value;
                const result = huffmanCompress(data);

                const compressedData = result.compressed;
                const metadata = result.metadata;

                const encoder = new TextEncoder();
                const magic = encoder.encode('HUFM');

                const sizeBuf = new ArrayBuffer(8);
                const dv = new DataView(sizeBuf);
                dv.setBigUint64(0, BigInt(result.originalSize));
                const sizeBytes = new Uint8Array(sizeBuf);

                const freqBytes = [];
                for (const [key, value] of metadata.freqMap) {
                    freqBytes.push(key);
                    freqBytes.push(value >> 24, (value >> 16) & 0xFF, (value >> 8) & 0xFF, value & 0xFF);
                }

                const pwdBytes = password ? encoder.encode(password) : new Uint8Array(0);
                const hasPwd = pwdBytes.length > 0 ? 1 : 0;

                const totalSize = 4 + 8 + freqBytes.length + 1 + pwdBytes.length + compressedData.length;
                const finalData = new Uint8Array(totalSize);
                let offset = 0;
                finalData.set(magic, offset);
                offset += 4;
                finalData.set(sizeBytes, offset);
                offset += 8;
                finalData.set(freqBytes, offset);
                offset += freqBytes.length;
                finalData[offset] = hasPwd;
                offset += 1;
                if (hasPwd) {
                    finalData.set(pwdBytes, offset);
                    offset += pwdBytes.length;
                }
                finalData.set(compressedData, offset);

                const decompressed = huffmanDecompress(compressedData, metadata.freqMap, result.originalSize);

                resolve({
                    filename: file.name,
                    originalSize: result.originalSize,
                    compressedSize: finalData.length,
                    ratio: (finalData.length / result.originalSize * 100),
                    data: finalData,
                    decompressedData: decompressed,
                    filenameBase: file.name.replace(/\.[^.]+$/, '')
                });
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}

// ==================== 解压单个文件 ====================
function decompressFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const password = passwordInput.value;
                const result = huffmanDecompressHUF(data, password);

                if (result.success) {
                    const ext = guessFileExtension(result.data);
                    const baseName = file.name.replace(/\.huf$/, '');
                    const outputName = baseName + '_decompressed.' + ext;

                    resolve({
                        success: true,
                        filename: outputName,
                        originalSize: result.originalSize,
                        decompressedSize: result.data.length,
                        data: result.data,
                        metadata: result.metadata
                    });
                } else {
                    resolve({ success: false, error: result.error });
                }
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}

// ==================== 辅助函数 ====================
function guessFileExtension(data) {
    if (data.length < 4) return 'bin';
    if (data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) return 'jpg';
    if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47) return 'png';
    if (data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) return 'gif';
    if (data[0] === 0x42 && data[1] === 0x4D) return 'bmp';
    if (data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46) return 'pdf';
    if (data[0] === 0x50 && data[1] === 0x4B && data[2] === 0x03 && data[3] === 0x04) return 'zip';
    return 'bin';
}

function previewImage(data, name) {
    const blob = new Blob([data], { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    const win = window.open('', '_blank');
    if (win) {
        win.document.write(`
            <html><head><title>预览: ${name}</title></head>
            <body style="margin:0;display:flex;justify-content:center;align-items:center;height:100vh;background:#1a1a2e;">
                <img src="${url}" style="max-width:90%;max-height:90%;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,0.5);" />
                <p style="position:fixed;bottom:20px;color:#888;font-family:sans-serif;font-size:13px;">${name} · 点击关闭</p>
                <script>document.addEventListener('click',()=>window.close())</script>
            </body></html>
        `);
        win.document.close();
    }
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

// ==================== 显示压缩结果 ====================
function showCompressResults(results, totalOriginal, totalCompressed, successCount) {
    resultArea.style.display = 'block';
    resultTitle.textContent = '📊 压缩报告';
    let html = '';
    for (const r of results) {
        const ratioColor = r.ratio < 80 ? '#2ecc71' : r.ratio < 100 ? '#f39c12' : '#ff6b6b';
        html += `
            <div class="row">
                <span>${r.filename}</span>
                <span>${formatSize(r.originalSize)} → ${formatSize(r.compressedSize)}</span>
                <span style="color:${ratioColor};font-weight:600;">${r.ratio.toFixed(1)}%</span>
                <button class="download-btn" onclick="downloadFile(${JSON.stringify(r.filenameBase)}, ${JSON.stringify(Array.from(r.data))})">下载</button>
            </div>
        `;
    }
    const overallRatio = totalOriginal > 0 ? (totalCompressed / totalOriginal * 100) : 0;
    html += `
        <div style="border-top:1px solid #ddd;margin-top:8px;padding-top:8px;">
            <div class="row"><span>📊 总计</span><span>${formatSize(totalOriginal)} → ${formatSize(totalCompressed)}</span>
            <span style="color:${overallRatio < 80 ? '#2ecc71' : '#f39c12'};font-weight:600;">${overallRatio.toFixed(1)}%</span></div>
            <div class="row"><span>✅ 成功</span><span>${successCount}/${results.length} 个文件</span></div>
        </div>
    `;
    resultContent.innerHTML = html;
}

// ==================== 显示解压结果 ====================
function showDecompressResults(results, successCount) {
    if (!results.length) return;
    resultArea.style.display = 'block';
    resultTitle.textContent = '📂 解压报告';
    let html = '';
    for (const r of results) {
        if (r.success) {
            html += `
                <div class="row">
                    <span>📄 ${r.filename}</span>
                    <span>${formatSize(r.originalSize)} → ${formatSize(r.decompressedSize)}</span>
                    <button class="download-btn" onclick="downloadDecompressed(${JSON.stringify(r.filename)}, ${JSON.stringify(Array.from(r.data))})">下载</button>
                </div>
            `;
        }
    }
    html += `
        <div style="border-top:1px solid #ddd;margin-top:8px;padding-top:8px;">
            <div class="row"><span>✅ 成功</span><span>${successCount}/${results.length} 个文件</span></div>
        </div>
    `;
    resultContent.innerHTML = html;
}

// ==================== 下载函数 ====================
function downloadFile(baseName, dataArray) {
    const data = new Uint8Array(dataArray);
    const blob = new Blob([data], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = baseName + '.huf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
window.downloadFile = downloadFile;

function downloadDecompressed(filename, dataArray) {
    const data = new Uint8Array(dataArray);
    const blob = new Blob([data]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
window.downloadDecompressed = downloadDecompressed;