const VideoEngine = require('./engine.js');
const path = require('path');
const fs = require('fs');

const workDir = path.join(__dirname, 'test-dna-render');
if (!fs.existsSync(workDir)) {
    fs.mkdirSync(workDir);
}

// Create mock images
fs.writeFileSync(path.join(workDir, 'cover_dna.png'), 'mock dnamock');
fs.writeFileSync(path.join(workDir, 'scene1.jpg'), 'mock broll');
fs.writeFileSync(path.join(workDir, 'scene2.jpg'), 'mock broll');

const engine = new VideoEngine(workDir);

engine.loadScript({
    projectInfo: { title: 'DNA Test' },
    scenes: [
        {
            duration: 10,
            imageFile: 'scene1.jpg',
            text: 'Hello world',
            onScreenText: { text: 'Title 1' }
        },
        {
            duration: 15,
            imageFile: 'scene2.jpg',
            text: 'Welcome back',
            onScreenText: { text: 'Title 2' }
        }
    ]
});

engine.render(path.join(workDir, 'output.mp4'), null, {
    resolutionHeight: 1080,
    orientation: 'vertical',
    enableZoom: true,
    enableFade: true,
    enableBgm: false,
    enableSubs: true,
    bRollDuration: 5
}).then(() => console.log('Render triggered'))
    .catch(console.error);

// Clean up after 1s
setTimeout(() => {
    engine.kill();
}, 1000);
