const crypto = require('crypto');

function generateCompositeKey(requestText, senderInfo, timestamp, sourceType = 'manual') {
  const minuteTimestamp = Math.floor(new Date(timestamp).getTime() / 60000);
  const input = `${requestText}|${senderInfo}|${minuteTimestamp}|${sourceType}`;
  return crypto.createHash('sha256').update(input).digest('hex');
}

module.exports = { generateCompositeKey };