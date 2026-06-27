const QRCode = require('qrcode');

/**
 * @desc  Generate a QR code data URL that encodes the cup's borrow page URL.
 * @param {string} cupId  - e.g. "CUP-001"
 * @returns {Promise<string>} Base64 PNG data URL  (data:image/png;base64,...)
 */
const generateQRCodeDataURL = async (cupId) => {
  try {
    const baseUrl = process.env.BASE_URL || 'http://localhost:5173';
    const url     = `${baseUrl}/cup/${cupId}`;

    const dataURL = await QRCode.toDataURL(url, {
      width:                400,
      margin:               2,
      color:                { dark: '#000000', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    });

    return dataURL;
  } catch (err) {
    throw new Error(`QR code generation failed for ${cupId}: ${err.message}`);
  }
};

module.exports = { generateQRCodeDataURL };
