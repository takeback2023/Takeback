const PartnerApplication = require('../models/PartnerApplication');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @route   POST /api/partners
 * @access  Public
 * @desc    Submit a café / brand partnership application
 */
const submitPartnerForm = async (req, res) => {
  try {
    const {
      contactName,
      brandTitle,
      city,
      outlets,
      contactEmail,
      acceptedTerms,
    } = req.body;

    // ── 1. Required field validation ───────────────────────────────────────────
    if (
      !contactName || typeof contactName !== 'string' || !contactName.trim() ||
      !brandTitle  || typeof brandTitle  !== 'string' || !brandTitle.trim()  ||
      !contactEmail || typeof contactEmail !== 'string' || !contactEmail.trim()
    ) {
      return errorResponse(
        res,
        'Contact name, brand title, and contact email are required',
        400
      );
    }

    // ── 2. Terms acceptance ────────────────────────────────────────────────────
    if (acceptedTerms !== true) {
      return errorResponse(
        res,
        'You must accept the terms to submit a partnership application',
        400
      );
    }

    // ── 3. Basic email format check ────────────────────────────────────────────
    if (!contactEmail.includes('@')) {
      return errorResponse(res, 'Invalid email address', 400);
    }

    // ── 4. Duplicate check ─────────────────────────────────────────────────────
    const existing = await PartnerApplication.findOne({
      contactEmail: contactEmail.trim().toLowerCase(),
    });
    if (existing) {
      return errorResponse(
        res,
        'An application with this email has already been submitted',
        400
      );
    }

    // ── 5. Create application ─────────────────────────────────────────────────
    const newApp = await PartnerApplication.create({
      contactName:   contactName.trim(),
      brandTitle:    brandTitle.trim(),
      city:          city          || 'Bangalore',
      outlets:       outlets       || '1',
      contactEmail:  contactEmail.trim().toLowerCase(),
      acceptedTerms: true,
    });

    return successResponse(
      res,
      {
        message:       'Partnership application received! Our team will be in touch within 48 hours. 🌱',
        applicationId: newApp._id,
      },
      'Application submitted successfully',
      201
    );
  } catch (err) {
    console.error('submitPartnerForm error:', err);
    return errorResponse(res, err.message || 'Failed to submit application', 500);
  }
};

module.exports = { submitPartnerForm };
