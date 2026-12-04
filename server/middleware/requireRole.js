const requireRole = (role) => (req, res, next) => {
  if (req.user?.role !== role) {
    return res.status(403).json({
      success: false,
      message: `A ${role} account is required for this action.`,
    });
  }

  return next();
};

module.exports = requireRole;
