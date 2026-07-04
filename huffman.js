// ==================== 哈夫曼编码核心算法 ====================

// 哈夫曼树节点
class HuffmanNode {
    constructor(data, freq) {
        this.data = data;
        this.freq = freq;
        this.left = null;
        this.right = null;
    }
}

// 优先队列（最小堆）
class PriorityQueue {
    constructor() {
        this.heap = [];
    }
    push(node) {
        this.heap.push(node);
        this._bubbleUp(this.heap.length - 1);
    }
    pop() {
        if (this.heap.length === 1) return this.heap.pop();
        const top = this.heap[0];
        this.heap[0] = this.heap.pop();
        this._sinkDown(0);
        return top;
    }
    size() {
        return this.heap.length;
    }
    _bubbleUp(i) {
        while (i > 0) {
            const parent = Math.floor((i - 1) / 2);
            if (this.heap[parent].freq <= this.heap[i].freq) break;
            [this.heap[parent], this.heap[i]] = [this.heap[i], this.heap[parent]];
            i = parent;
        }
    }
    _sinkDown(i) {
        while (true) {
            let left = 2 * i + 1;
            let right = 2 * i + 2;
            let smallest = i;
            if (left < this.heap.length && this.heap[left].freq < this.heap[smallest].freq) {
                smallest = left;
            }
            if (right < this.heap.length && this.heap[right].freq < this.heap[smallest].freq) {
                smallest = right;
            }
            if (smallest === i) break;
            [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
            i = smallest;
        }
    }
}

// 构建哈夫曼树
function buildHuffmanTree(freqMap) {
    const pq = new PriorityQueue();
    for (const [data, freq] of freqMap) {
        pq.push(new HuffmanNode(data, freq));
    }
    if (pq.size() === 0) return null;
    while (pq.size() > 1) {
        const left = pq.pop();
        const right = pq.pop();
        const parent = new HuffmanNode(null, left.freq + right.freq);
        parent.left = left;
        parent.right = right;
        pq.push(parent);
    }
    return pq.pop();
}

// 生成哈夫曼编码
function generateCodes(node, code = '', codes = new Map()) {
    if (!node) return codes;
    if (node.data !== null) {
        codes.set(node.data, code || '0');
        return codes;
    }
    generateCodes(node.left, code + '0', codes);
    generateCodes(node.right, code + '1', codes);
    return codes;
}

// 压缩数据
function huffmanCompress(data) {
    // 1. 统计频率
    const freqMap = new Map();
    for (let i = 0; i < data.length; i++) {
        const byte = data[i];
        freqMap.set(byte, (freqMap.get(byte) || 0) + 1);
    }

    // 2. 构建哈夫曼树
    const root = buildHuffmanTree(freqMap);
    if (!root) return null;

    // 3. 生成编码表
    const codes = generateCodes(root);

    // 4. 编码数据
    let bitString = '';
    for (let i = 0; i < data.length; i++) {
        bitString += codes.get(data[i]);
    }

    // 5. 转换为字节数组
    const compressed = [];
    for (let i = 0; i < bitString.length; i += 8) {
        let byte = 0;
        for (let j = 0; j < 8 && i + j < bitString.length; j++) {
            if (bitString[i + j] === '1') {
                byte |= (1 << (7 - j));
            }
        }
        compressed.push(byte);
    }

    // 6. 保存元数据（频率表和原始大小）
    const metadata = {
        freqMap: Array.from(freqMap.entries()),
        originalSize: data.length,
        padding: (8 - bitString.length % 8) % 8
    };

    return {
        compressed,
        metadata,
        codes,
        originalSize: data.length,
        compressedSize: compressed.length
    };
}

// 解压数据
function huffmanDecompress(compressed, freqMap, originalSize) {
    // 重建哈夫曼树
    const map = new Map(freqMap);
    const root = buildHuffmanTree(map);
    if (!root) return null;

    // 解压
    const result = [];
    let current = root;
    for (let i = 0; i < compressed.length; i++) {
        const byte = compressed[i];
        for (let j = 7; j >= 0; j--) {
            if (result.length >= originalSize) break;
            const bit = (byte >> j) & 1;
            if (bit === 0) {
                current = current.left;
            } else {
                current = current.right;
            }
            if (current && current.data !== null) {
                result.push(current.data);
                current = root;
            }
        }
        if (result.length >= originalSize) break;
    }

    return new Uint8Array(result);
}

// ==================== 导出 ====================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { huffmanCompress, huffmanDecompress };
}