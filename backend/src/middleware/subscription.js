// Subscription tier checking middleware
const PLAN_LIMITS = {
  starter: {
    maxMonths: 3,
    maxCampaigns: 50,
    ragEnabled: false,
    chatEnabled: true,
    maxQuestionsPerDay: 20,
    exportEnabled: false
  },
  professional: {
    maxMonths: 12,
    maxCampaigns: 500,
    ragEnabled: true,
    chatEnabled: true,
    maxQuestionsPerDay: 100,
    exportEnabled: true
  },
  enterprise: {
    maxMonths: 24,
    maxCampaigns: Infinity,
    ragEnabled: true,
    chatEnabled: true,
    maxQuestionsPerDay: Infinity,
    exportEnabled: true
  }
};

export const checkSubscription = (requiredFeature) => {
  return (req, res, next) => {
    const plan = req.user?.plan || process.env.DEFAULT_PLAN || 'professional';
    const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.professional;
    
    if (requiredFeature && !limits[requiredFeature]) {
      return res.status(403).json({
        error: 'Feature not available on your plan',
        feature: requiredFeature,
        currentPlan: plan,
        upgrade: 'Please upgrade to access this feature'
      });
    }
    
    req.planLimits = limits;
    req.currentPlan = plan;
    next();
  };
};

export const checkMonthLimit = (req, res, next) => {
  const plan = req.user?.plan || process.env.DEFAULT_PLAN || 'professional';
  const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.professional;
  
  const fileCount = req.files?.length || 0;
  if (fileCount > limits.maxMonths) {
    return res.status(403).json({
      error: `Your ${plan} plan allows up to ${limits.maxMonths} months. You uploaded ${fileCount}.`,
      currentPlan: plan,
      limit: limits.maxMonths
    });
  }
  
  next();
};

export { PLAN_LIMITS };
