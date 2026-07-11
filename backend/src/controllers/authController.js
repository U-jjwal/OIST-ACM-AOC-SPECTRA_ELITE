import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

// In-memory user store (replace with DB in production)
const users = new Map();

// Seed demo user
users.set('demo@marketing.ai', {
  id: uuidv4(),
  email: 'demo@marketing.ai',
  password: bcrypt.hashSync('demo123', 10),
  companyId: 'demo_company',
  companyName: 'Demo Brand',
  plan: 'professional',
  createdAt: new Date()
});

export const register = async (req, res) => {
  try {
    const { email, password, companyName } = req.body;
    
    if (!email || !password || !companyName) {
      return res.status(400).json({ error: 'Email, password, and company name are required' });
    }
    
    if (users.has(email)) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const companyId = uuidv4();
    
    const user = {
      id: uuidv4(),
      email,
      password: hashedPassword,
      companyId,
      companyName,
      plan: process.env.DEFAULT_PLAN || 'professional',
      createdAt: new Date()
    };
    
    users.set(email, user);
    
    const token = jwt.sign(
      { id: user.id, email, companyId, companyName, plan: user.plan },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: { email, companyName, plan: user.plan, companyId }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = users.get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: user.id, email, companyId: user.companyId, companyName: user.companyName, plan: user.plan },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: { email, companyName: user.companyName, plan: user.plan, companyId: user.companyId }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    res.json({
      success: true,
      user: {
        email: req.user.email || 'demo@marketing.ai',
        companyName: req.user.companyName || 'Demo Brand',
        companyId: req.user.companyId,
        plan: req.user.plan || 'professional'
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
