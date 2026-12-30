// Current authenticated admin profile

function getCurrentUser(req, res) {

    const { id, full_name, role } = req.admin;

    return res.status(200).json({
        success: true,
        data: {
            id: String(id),
            full_name,
            role
        }
    });

}

module.exports = {
    getCurrentUser
};
