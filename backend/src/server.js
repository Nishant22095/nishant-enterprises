const deployment = require('./config/deployment');
const app = require('./app');

const {
    startNotificationWorker,
    stopNotificationWorker
} = require('./services/notificationService');

const PORT = Number(process.env.PORT || 5000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('Invalid PORT');

const server = app.listen(PORT, deployment.bindHost, () => {
    console.log('Nishant Enterprises Backend Started');
    console.log(`Server listening on ${deployment.bindHost}:${PORT}`);

    // Start automatic notification retry worker
    if (deployment.workerEnabled) startNotificationWorker();
});

// Stop retry worker when server closes
server.on('close', () => {
    stopNotificationWorker();
});