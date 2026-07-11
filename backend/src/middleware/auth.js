import jwt from 'jsonwebtoken';

export const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    // For development, allow demo access
    req.user = { 
      companyId: 'demo_company', 
      companyName: 'Demo Brand',
      plan: 'professional'
    };
    return next();
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    // Fallback for demo
    req.user = { companyId: 'demo_company', companyName: 'Demo Brand', plan: 'professional' };
    next();
  }
};
