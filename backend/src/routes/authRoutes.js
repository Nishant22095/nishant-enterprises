const express = require('express');

const {
    requireAdmin
} = require('../middleware/authMiddleware');

const {
    getCurrentUser
} = require('../controllers/authController');

const router = express.Router();

// Prevent authenticated profile responses from being cached
function disableCache(req, res, next) {
    res.setHeader('Cache-Control', 'no-store');
    next();
}

// Return the current authenticated admin profile
router.get(
    '/me',
    disableCache,
    requireAdmin,
    getCurrentUser
);

// Edit only the authenticated account's display name.
router.patch('/me', disableCache, requireAdmin, async (req,res)=>{
    const body=req.body;
    if(!body || typeof body!=='object' || Array.isArray(body) ||
       Object.keys(body).length!==1 || !Object.hasOwn(body,'full_name') ||
       typeof body.full_name!=='string' || body.full_name.trim().length<2 ||
       body.full_name.trim().length>100 || /[\x00-\x1f\x7f]/.test(body.full_name)){
        return res.status(400).json({success:false,message:'Enter a name of 2 to 100 characters.'});
    }
    const pool=require('../config/db');
    const {logActivity}=require('../services/activityLogService');
    const name=body.full_name.trim();
    let db,discard;
    try {
        db=await pool.connect();
        await db.query('BEGIN');
        await db.query('SELECT pg_advisory_xact_lock(61942, 901)');
        const result=await db.query(
            'UPDATE public.admin_profiles SET full_name=$1 WHERE id=$2 AND auth_user_id=$3 AND is_active=TRUE AND role=$4 AND full_name=$5 RETURNING id, full_name, role',
            [name,req.admin.id,req.admin.auth_user_id,req.admin.role,req.admin.full_name]
        );
        if(result.rows.length!==1){
            await db.query('ROLLBACK');
            return res.status(409).json({success:false,message:'Profile changed. Reload and retry.'});
        }
        if(name!==req.admin.full_name)await logActivity({
            adminId:req.admin.id,action:'update',resourceType:'employee',
            resourceId:req.admin.id,metadata:{field:'full_name'}
        },db);
        await db.query('COMMIT');
        return res.json({success:true,data:result.rows[0]});
    } catch(error){
        if(db)try{await db.query('ROLLBACK');}catch(e){discard=e;}
        return res.status(503).json({success:false,message:'Profile update unavailable.'});
    } finally { if(db)db.release(discard); }
});
module.exports = router;
/* NE Compact v1 */
