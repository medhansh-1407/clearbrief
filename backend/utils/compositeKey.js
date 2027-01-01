const crypto = require('crypto');

function generateCompositeKey(requestText, senderInfo, timestamp, sourceType = 'web') {
  const timeRounded = Math.floor(new Date(timestamp).getTime() / 60000) * 60000;
  const data = `${requestText}|${senderInfo}|${timeRounded}|${sourceType}`;
  return crypto.createHash('sha256').update(data).digest('hex');
}

module.exports = { generateCompositeKey };