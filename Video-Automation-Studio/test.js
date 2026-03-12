const { app } = require('electron');
console.log('typeof app:', typeof app);
if (app) {
    app.whenReady().then(() => {
        console.log('App is ready');
        app.quit();
    }).catch(console.error);
} else {
    console.log('App is undefined. Process args:', process.argv);
}
