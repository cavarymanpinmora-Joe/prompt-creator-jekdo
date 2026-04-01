const { spawn } = require('child_process');
const path = require('path');

// Run "next start" directly via node — no CMD window on Windows
const nextBin = path.join(__dirname, 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, 'start'], {
    cwd: __dirname,
    stdio: 'pipe',
    windowsHide: true
});

child.stdout.on('data', d => process.stdout.write(d));
child.stderr.on('data', d => process.stderr.write(d));

child.on('close', (code) => {
    process.exit(code);
});
