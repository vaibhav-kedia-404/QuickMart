
const jwt = require("jsonwebtoken");

function authenticate(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    const token = authorization.split(" ")[1];

    try {
        req.user = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        return next();

    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired token"
        });
    }
}

function requireVendor(req, res, next) {
    if (req.user.role !== "Vendor") {
        return res.status(403).json({
            error: "Vendor access required"
        });
    }

    return next();
}

module.exports = {
    authenticate,
    requireVendor
};
