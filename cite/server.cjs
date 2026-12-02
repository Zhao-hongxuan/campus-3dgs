// ==============================================
// 教学楼虚拟导览 · 本地静态服务器
// 无需任何第三方依赖，只用 Node.js 内置模块
// 启动后自动打开浏览器
// ==============================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const PORT = 8080;
const ENTRY = '/campus/tour.html';

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.ply': 'application/octet-stream',
    '.spx': 'application/octet-stream',
    '.spz': 'application/octet-stream',
    '.splat': 'application/octet-stream',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.wasm': 'application/wasm',
    '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.map': 'application/json',
};

function send404(res) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
}

const server = http.createServer((req, res) => {
    let urlPath;
    try {
        urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    } catch (_) {
        return send404(res);
    }
    if (urlPath === '/' || urlPath === '') urlPath = '/index.html';

    const filePath = path.join(ROOT, urlPath);

    // 防目录穿越
    if (!filePath.startsWith(ROOT)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 Forbidden');
        return;
    }

    fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) return send404(res);

        const ext = path.extname(filePath).toLowerCase();
        const mime = MIME[ext] || 'application/octet-stream';
        const total = stat.size;

        // 支持 Range（大模型文件下载更稳）
        const range = req.headers.range;
        if (range) {
            const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
            if (m) {
                let start = m[1] === '' ? null : parseInt(m[1], 10);
                let end = m[2] === '' ? null : parseInt(m[2], 10);
                if (start === null && end !== null) {
                    // 后缀范围：最后 N 字节
                    start = Math.max(0, total - end);
                    end = total - 1;
                }
                if (start === null) start = 0;
                if (end === null || end >= total) end = total - 1;
                if (start > end || start >= total) {
                    res.writeHead(416, { 'Content-Range': `bytes */${total}` });
                    res.end();
                    return;
                }
                res.writeHead(206, {
                    'Content-Range': `bytes ${start}-${end}/${total}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': end - start + 1,
                    'Content-Type': mime,
                    'Cache-Control': 'no-cache',
                });
                const stream = fs.createReadStream(filePath, { start, end });
                stream.on('error', () => res.end());
                stream.pipe(res);
                return;
            }
        }

        res.writeHead(200, {
            'Content-Type': mime,
            'Content-Length': total,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache',
        });
        const stream = fs.createReadStream(filePath);
        stream.on('error', () => res.end());
        stream.pipe(res);
    });
});

server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error('');
        console.error('  ✗ 端口 ' + PORT + ' 已被占用');
        console.error('    请关闭占用该端口的程序，或修改本文件顶部的 PORT 变量');
        console.error('');
    } else {
        console.error('  ✗ 服务器启动失败:', e.message);
    }
    process.exit(1);
});

server.listen(PORT, () => {
    const url = 'http://localhost:' + PORT + ENTRY;
    console.log('');
    console.log('  ============================================');
    console.log('    教学楼虚拟导览');
    console.log('  ============================================');
    console.log('');
    console.log('    地址: ' + url);
    console.log('');
    console.log('    浏览器会自动打开，若未打开请手动访问上面的地址');
    console.log('    停止服务: 关闭本窗口 或 按 Ctrl+C');
    console.log('');
    console.log('  ============================================');
    console.log('');

    // 延迟 1 秒再打开浏览器，确保服务就绪
    setTimeout(() => {
        try {
            exec('start "" "' + url + '"');
        } catch (_) {
            /* 忽略打开失败 */
        }
    }, 1000);
});
