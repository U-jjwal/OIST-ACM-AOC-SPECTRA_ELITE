import { PLAN_LIMITS } from '../middleware/subscription.js';

export const getPlans = (req, res) => {
  const plans = {
    starter: {
      name: 'Starter',
      price: 29,
      currency: 'USD',
      interval: 'month',
      features: [
        'Up to 3 months of data',
        'Basic AI insights',
        'AI Chat (20 questions/day)',
        'Single user',
        'Email support'
      ],
      limits: PLAN_LIMITS.starter
    },
    professional: {
      name: 'Professional',
      price: 79,
      currency: 'USD',
      interval: 'month',
      popular: true,
      features: [
        'Up to 12 months of data',
        'Advanced RAG-powered AI',
        'Unlimited AI Chat',
        'Export reports',
        'Priority support',
        'Custom branding'
      ],
      limits: PLAN_LIMITS.professional
    },
    enterprise: {
      name: 'Enterprise',
      price: 199,
      currency: 'USD',
      interval: 'month',
      features: [
        'Unlimited historical data',
        'Custom AI models',
        'API access',
        'Team collaboration',
        'Dedicated account manager',
        'White-label options',
        'SSO integration'
      ],
      limits: PLAN_LIMITS.enterprise
    }
  };
  
  res.json({ success: true, plans });
};

export const getCurrentSubscription = (req, res) => {
  const plan = req.user?.plan || 'professional';
  res.json({
    success: true,
    subscription: {
      plan,
      status: 'active',
      limits: PLAN_LIMITS[plan] || PLAN_LIMITS.professional
    }
  });
};

export const upgradePlan = async (req, res) => {
  // In production, this would integrate with Stripe
  const { plan } = req.body;
  
  if (!PLAN_LIMITS[plan]) {
    return res.status(400).json({ error: 'Invalid plan' });
  }
  
  res.json({
    success: true,
    message: `Upgrade to ${plan} plan initiated`,
    redirectUrl: '/checkout' // Would redirect to Stripe in production
  });
};
