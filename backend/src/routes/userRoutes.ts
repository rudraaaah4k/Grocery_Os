import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getAddresses, addAddress, setDefaultAddress, deleteAddress } from '../controllers/addressController';

const router = Router();

router.use(requireAuth);

router.get('/me/addresses', getAddresses);
router.post('/me/addresses', addAddress);
router.put('/me/addresses/:id/default', setDefaultAddress);
router.delete('/me/addresses/:id', deleteAddress);

export default router;
